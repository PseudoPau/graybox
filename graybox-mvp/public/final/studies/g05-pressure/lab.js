import * as THREE from 'three';
import {
  generatePressureMembrane, PRESETS, PRESET_INFO, PARAM_INFO, DEFAULTS, KERNEL_VERSION,
} from '../../toolkit/pressure/kernel.mjs';

// G05 — Pressure Lab adapter.
//
// The kernel is a pure geometry module; this adapter owns every GPU object it
// creates and disposes it on rebuild. The rigid parts in `host` are *study-scale
// proxies* for real G01/G03 output (ladder frame, clamp portal, cradles), not
// those generators' result. Inflation is a geometric volume fraction, not gas
// pressure; contact is a projective geometric constraint, not a physics solve.

const $ = (id) => document.getElementById(id);
const URL_ARGS = new URLSearchParams(location.search);
if (URL_ARGS.get('ui') === '0') document.body.classList.add('hide-ui');

// ---------------------------------------------------------------- stage ----
const hostEl = $('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
hostEl.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const BG = new THREE.Color('#e7e2d4');
scene.background = BG;
scene.fog = new THREE.Fog(BG, 7, 30);

const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 240);

const hemi = new THREE.HemisphereLight('#f6f1e6', '#c2bbab', 0.72);
const key = new THREE.DirectionalLight('#fff0d8', 2.5);
const fill = new THREE.DirectionalLight('#dfe9ee', 0.42);
const rim = new THREE.DirectionalLight('#fff7ea', 0.7);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.02;
scene.add(hemi, key, fill, rim, key.target, fill.target, rim.target);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(240, 240),
  new THREE.MeshStandardMaterial({ color: '#efeade', roughness: 1, metalness: 0 }),
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// Soft plaster backdrop: a plain plane behind the specimen, mostly fogged out.
// It gives the lab a horizon and keeps the object from floating in a vacuum.
// pale plaster cut wall behind the specimen: a real surface that catches the key
// light and fades into the fog, so the object is not floating in a white void.
const backdrop = new THREE.Mesh(
  new THREE.PlaneGeometry(220, 100),
  new THREE.MeshStandardMaterial({ color: '#e0d9c7', roughness: 0.98, metalness: 0, fog: true }),
);
backdrop.position.set(0, 26, -10.5);
backdrop.rotation.set(0, 0, 0);
backdrop.receiveShadow = false;
backdrop.receiveShadow = false;
scene.add(backdrop);

// -------------------------------------------------------------- cloth ------
// Fine woven-weave normal map: the fabric micro-structure, not a substitute for
// the geometric seams/pleats. Tileable, generated once.
function makeWeaveNormalData(size = 256) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      // plain weave: warp/weft threads with irregular spacing and tension, plus
      // fine fibre noise. Deliberately not a regular checker grid.
      const f = 22;
      const warp = Math.sin((u * f + 0.12 * Math.sin(v * 7.3) + 0.05 * Math.sin(v * 23.1)) * Math.PI * 2);
      const weft = Math.sin((v * f + 0.12 * Math.sin(u * 6.1) + 0.05 * Math.sin(u * 19.7)) * Math.PI * 2);
      const over = Math.sin((u * f - v * f) * Math.PI * 2);
      const fibre = Math.sin(u * 331.0) * Math.sin(v * 293.0);
      h[y * size + x] = 0.34 * warp * weft + 0.16 * over * 0.5 + 0.05 * fibre;
    }
  }
  const data = new Uint8Array(size * size * 4);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 1.7;
      const dy = (at(x, y + 1) - at(x, y - 1)) * 1.7;
      const nx = -dx, ny = -dy, nz = 1;
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      const i = (y * size + x) * 4;
      data[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      data[i + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
    }
  }
  return { data, size };
}

function weaveTexture(weave, repeat) {
  const tex = new THREE.DataTexture(weave.data, weave.size, weave.size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.repeat.set(repeat[0], repeat[1]);
  tex.needsUpdate = true;
  return tex;
}
const weaveData = makeWeaveNormalData(256);
const WEAVE_REPEAT = { cushion: [44, 32], membrane: [104, 17], capsule: [150, 124] };
const weaveTextures = {
  cushion: weaveTexture(weaveData, WEAVE_REPEAT.cushion),
  membrane: weaveTexture(weaveData, WEAVE_REPEAT.membrane),
  capsule: weaveTexture(weaveData, WEAVE_REPEAT.capsule),
};

// --------------------------------------------------------- mesh library ----
const materials = new Map();
function material(name) {
  if (materials.has(name)) return materials.get(name);
  let m;
  if (name === 'membrane-orange') {
    m = new THREE.MeshPhysicalMaterial({
      color: '#bd6130', roughness: 0.60, metalness: 0.0, vertexColors: true,
      sheen: 0.72, sheenRoughness: 0.46, sheenColor: new THREE.Color('#ffd0a2'),
      normalMap: weaveTextures.cushion, normalScale: new THREE.Vector2(0.30, 0.30),
    });
  } else if (name === 'membrane-white') {
    m = new THREE.MeshPhysicalMaterial({
      color: '#eee8da', roughness: 0.83, metalness: 0.0, vertexColors: true,
      sheen: 0.30, sheenRoughness: 0.86, sheenColor: new THREE.Color('#fffaf0'),
      normalMap: weaveTextures.membrane, normalScale: new THREE.Vector2(0.36, 0.36),
    });
  } else if (name === 'membrane-shell') {
    m = new THREE.MeshPhysicalMaterial({
      color: '#ebe5d6', roughness: 0.84, metalness: 0.0, vertexColors: true,
      sheen: 0.28, sheenRoughness: 0.88, sheenColor: new THREE.Color('#fffaf0'),
      normalMap: weaveTextures.capsule, normalScale: new THREE.Vector2(0.30, 0.30),
    });
  } else if (name === 'thread-orange') {
    m = new THREE.MeshStandardMaterial({ color: '#8a4522', roughness: 0.88, metalness: 0 });
  } else if (name === 'thread-white') {
    m = new THREE.MeshStandardMaterial({ color: '#b3a894', roughness: 0.9, metalness: 0 });
  } else if (name === 'felt') {
    m = new THREE.MeshStandardMaterial({ color: '#8d8577', roughness: 0.98, metalness: 0 });
  } else if (name === 'plaster') {
    m = new THREE.MeshStandardMaterial({ color: '#d8d0bf', roughness: 0.95, metalness: 0 });
  } else if (name === 'wood') {
    m = new THREE.MeshStandardMaterial({ color: '#cfc1a6', roughness: 0.82, metalness: 0 });
  } else if (name === 'rust') {
    m = new THREE.MeshPhysicalMaterial({
      color: '#8a5645', roughness: 0.62, metalness: 0.16,
      clearcoat: 0.05, clearcoatRoughness: 0.8,
    });
  } else if (name === 'steel') {
    m = new THREE.MeshStandardMaterial({ color: '#77746c', roughness: 0.42, metalness: 0.72 });
  } else {
    m = new THREE.MeshStandardMaterial({ color: '#cccccc', roughness: 0.9 });
  }
  materials.set(name, m);
  return m;
}

function partMaterial(materialKey, part) {
  if (part.role === 'stitch') return material(part.material);
  if (part.material === 'orange-cloth') return material('membrane-orange');
  if (part.material === 'white-shell') return material('membrane-shell');
  return material('membrane-white');
}

// --------------------------------------------------------------- state -----
const state = {
  preset: 'cushion',
  params: { ...PRESETS.cushion },
  cameraMode: 'far',
  theme: 'L0',
  sequence: null,
  buildCount: 0,
};

const CAMS = {
  cushion: {
    far: { pos: [3.35, 2.05, 3.75], target: [0, 0.24, 0], fov: 32 },
    near: { pos: [1.62, 0.98, 1.92], target: [-0.02, 0.27, 0.12], fov: 36 },
    detail: { pos: [1.06, 0.70, 1.30], target: [0.30, 0.27, 0.40], fov: 38 },
  },
  membrane: {
    far: { pos: [3.15, 2.20, 4.35], target: [0, 1.28, 0.12], fov: 32 },
    near: { pos: [1.90, 1.62, 2.45], target: [0.02, 1.34, 0.24], fov: 35 },
    detail: { pos: [0.85, 1.56, 1.42], target: [0.10, 1.42, 0.48], fov: 38 },
  },
  capsule: {
    far: { pos: [5.35, 2.60, 4.30], target: [0.15, 1.22, 0], fov: 32 },
    near: { pos: [4.05, 1.85, 2.55], target: [1.25, 1.45, 0.05], fov: 36 },
    detail: { pos: [3.00, 1.42, 1.55], target: [1.85, 1.48, 0.10], fov: 38 },
  },
};

const LIGHT = {
  cushion: { size: 3.4, target: [0, 0.28, 0], fog: [6, 24] },
  membrane: { size: 3.6, target: [0, 1.35, 0], fog: [7, 26] },
  capsule: { size: 4.6, target: [0, 1.35, 0], fog: [8, 30] },
};

let orbit = { radius: 4.4, theta: 0.72, phi: 0.34 };

function applyLighting() {
  const cfg = LIGHT[state.preset];
  const s = cfg.size;
  const t = new THREE.Vector3(...cfg.target);
  const soft = state.theme === 'L1';
  hemi.intensity = soft ? 1.15 : 0.72;
  key.intensity = soft ? 1.35 : 2.5;
  key.position.set(t.x - 0.52 * s, t.y + 0.95 * s, t.z + 0.62 * s);
  key.target.position.copy(t);
  key.shadow.camera.left = -1.1 * s;
  key.shadow.camera.right = 1.1 * s;
  key.shadow.camera.top = 1.1 * s;
  key.shadow.camera.bottom = -1.1 * s;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 4.2 * s;
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.radius = soft ? 5 : 2;
  fill.position.set(t.x + 0.9 * s, t.y + 0.35 * s, t.z - 0.45 * s);
  fill.target.position.copy(t);
  fill.intensity = soft ? 0.42 : 0.5;
  rim.position.set(t.x + 0.2 * s, t.y + 0.7 * s, t.z - 0.9 * s);
  rim.target.position.copy(t);
  rim.intensity = soft ? 0.55 : 0.75;
  scene.fog = new THREE.Fog(BG, cfg.fog[0], cfg.fog[1]);
  floor.material.color.set(soft ? '#f0ede4' : '#efece3');
}

// --------------------------------------------------------------- build -----
let specimen = null;
let kernelOut = null;

function disposeGroup(group) {
  if (!group) return;
  group.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry?.dispose?.();
  });
  scene.remove(group);
}

function geometryFromPart(part) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(part.positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(part.uvs, 2));
  if (part.ao) {
    // kernel stores a per-vertex scalar AO/occlusion cue; vertex colours need RGB
    const n = part.positions.length / 3;
    const rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = part.ao[i];
      rgb[i * 3] = a; rgb[i * 3 + 1] = a; rgb[i * 3 + 2] = a;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
  }
  geo.setIndex(new THREE.BufferAttribute(part.indices, 1));
  geo.computeVertexNormals();
  return geo;
}

function hostGeometry(part) {
  let geo;
  if (part.kind === 'box') {
    geo = new THREE.BoxGeometry(part.halfSize[0] * 2, part.halfSize[1] * 2, part.halfSize[2] * 2);
    if (part.rotation) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...part.rotation)));
    geo.translate(part.center[0], part.center[1], part.center[2]);
  } else if (part.kind === 'cylinder') {
    geo = new THREE.CylinderGeometry(part.radius, part.radius, part.length, 18, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...part.axis).normalize());
    geo.applyQuaternion(q);
    geo.translate(part.center[0], part.center[1], part.center[2]);
  } else if (part.kind === 'torus') {
    geo = new THREE.TorusGeometry(part.majorRadius, part.minorRadius, 20, 72);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...part.axis).normalize());
    geo.applyQuaternion(q);
    geo.translate(part.center[0], part.center[1], part.center[2]);
  } else {
    geo = new THREE.SphereGeometry(part.radius, 40, 28);
    geo.translate(part.center[0], part.center[1], part.center[2]);
  }
  return geo;
}

function rebuild(fast = false) {
  const opts = { ...state.params, preset: state.preset };
  if (fast) {
    // During the animated sequence the sample + solver budget is reduced so
    // parameter motion stays continuous; stills use the full documented budget.
    opts.samplesU = Math.max(24, Math.min(opts.samplesU, 46));
    opts.samplesV = Math.max(16, Math.min(opts.samplesV, 30));
    opts.solverIterations = 4;
  }
  const out = generatePressureMembrane(opts);
  kernelOut = out;
  disposeGroup(specimen);
  const group = new THREE.Group();
  group.name = 'specimen';

  const membrane = new THREE.Group();
  for (const part of out.parts) {
    const geo = geometryFromPart(part);
    const mesh = new THREE.Mesh(geo, partMaterial(part.material, part));
    mesh.name = part.id;
    mesh.castShadow = part.role !== 'stitch';
    mesh.receiveShadow = true;
    membrane.add(mesh);
  }
  group.add(membrane);

  const rigid = new THREE.Group();
  rigid.name = 'host';
  for (const part of out.host) {
    const geo = hostGeometry(part);
    const mesh = new THREE.Mesh(geo, material(part.material));
    mesh.name = part.id;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rigid.add(mesh);
  }
  group.add(rigid);

  scene.add(group);
  specimen = group;
  state.buildCount++;
  updateStats();
}

// -------------------------------------------------------------- camera -----
function cameraTarget() {
  return new THREE.Vector3(...CAMS[state.preset][state.cameraMode === 'orbit' ? 'far' : state.cameraMode].target);
}

function applyCamera() {
  const presetCams = CAMS[state.preset];
  if (state.cameraMode === 'orbit') {
    const base = presetCams.far;
    const t = new THREE.Vector3(...base.target);
    camera.fov = base.fov;
    camera.position.set(
      t.x + orbit.radius * Math.sin(orbit.theta) * Math.cos(orbit.phi),
      t.y + orbit.radius * Math.sin(orbit.phi),
      t.z + orbit.radius * Math.cos(orbit.theta) * Math.cos(orbit.phi),
    );
    camera.lookAt(t);
  } else {
    const c = presetCams[state.cameraMode];
    camera.fov = c.fov;
    camera.position.set(...c.pos);
    camera.lookAt(new THREE.Vector3(...c.target));
  }
  camera.updateProjectionMatrix();
}

function setCamera(mode) {
  state.cameraMode = mode;
  if (mode === 'orbit') {
    const base = CAMS[state.preset].far;
    const t = new THREE.Vector3(...base.target);
    const p = new THREE.Vector3(...base.pos);
    const d = p.clone().sub(t);
    orbit.radius = d.length();
    orbit.theta = Math.atan2(d.x, d.z);
    orbit.phi = Math.asin(Math.max(-0.95, Math.min(0.95, d.y / d.length())));
  }
  applyCamera();
  syncControls();
}

function cameraState() {
  return {
    mode: state.cameraMode,
    position: camera.position.toArray().map((v) => +v.toFixed(4)),
    fov: camera.fov,
    target: state.cameraMode === 'orbit'
      ? cameraTarget().toArray().map((v) => +v.toFixed(4))
      : CAMS[state.preset][state.cameraMode].target.map((v) => +v.toFixed(4)),
    preset: state.preset,
  };
}

// ------------------------------------------------------------- controls ----
const SPECIFIC = {
  cushion: [
    { key: 'panelsU', label: '分瓣 U', type: 'range' },
    { key: 'panelsV', label: '分瓣 V', type: 'range' },
    { key: 'squareness', label: '边界方/圆', type: 'range' },
  ],
  membrane: [
    { key: 'clamps', label: '夹具数', type: 'range' },
    { key: 'ringRadius', label: '环半径', type: 'range' },
  ],
  capsule: [
    { key: 'segments', label: '壳段数', type: 'range' },
    { key: 'rings', label: '接环数', type: 'range' },
    { key: 'mouth', label: '口部半径', type: 'range' },
  ],
};

function buildSpecificControls() {
  const box = $('specific');
  box.innerHTML = '';
  for (const spec of SPECIFIC[state.preset]) {
    const info = PARAM_INFO[spec.key];
    const label = document.createElement('label');
    label.textContent = spec.label;
    const input = document.createElement('input');
    input.type = 'range';
    input.id = 'p-' + spec.key;
    input.min = String(info.min); input.max = String(info.max); input.step = String(info.step);
    const out = document.createElement('output');
    out.id = 'p-' + spec.key + '-v';
    label.appendChild(input); label.appendChild(out);
    box.appendChild(label);
    const commit = (live) => {
      const raw = Number(input.value);
      state.params[spec.key] = info.integer ? Math.round(raw) : raw;
      out.textContent = info.integer ? String(Math.round(raw)) : raw.toFixed(2);
      requestBuild();
    };
    input.addEventListener('input', () => commit(true));
    input.addEventListener('change', () => commit(false));
  }
}

function syncSliders() {
  const pairs = [['inflation', 'inflation'], ['contact', 'contact'], ['seamDepth', 'seamDepth']];
  for (const [id, key] of pairs) {
    const info = PARAM_INFO[key];
    $(id).min = String(info.min); $(id).max = String(info.max); $(id).step = String(info.step);
    $(id).value = String(state.params[key]);
    $(id + '-v').textContent = Number(state.params[key]).toFixed(2);
  }
  $('seed').value = String(state.params.seed);
  for (const spec of SPECIFIC[state.preset]) {
    const input = $('p-' + spec.key);
    if (!input) continue;
    input.value = String(state.params[spec.key]);
    $('p-' + spec.key + '-v').textContent = Number(state.params[spec.key]).toFixed(2);
  }
  $('threads').setAttribute('aria-pressed', String(!!state.params.threads));
  $('theme').setAttribute('aria-pressed', String(state.theme === 'L1'));
  for (const preset of Object.keys(PRESETS)) {
    const btn = $('preset-' + preset);
    if (btn) btn.setAttribute('aria-pressed', String(state.preset === preset));
  }
  for (const mode of ['far', 'near', 'detail', 'orbit']) {
    $('cam-' + mode)?.setAttribute('aria-pressed', String(state.cameraMode === mode));
  }
}

function syncControls() {
  syncSliders();
  const info = PRESET_INFO[state.preset];
  $('preset-note').textContent = info.form;
  $('note').textContent = '几何近似找形（体积目标 + 接触投影），不是气体压力或膜结构物理求解；刚性构件为 study 代理。';
}

let dirty = false;
let lastBuild = 0;
function requestBuild() { dirty = true; }

function rebuildNow(fast = false) {
  try {
    rebuild(fast);
    $('note').textContent = '几何近似找形（体积目标 + 接触投影），不是气体压力或膜结构物理求解；刚性构件为 study 代理。';
  } catch (err) {
    $('note').textContent = '参数无效：' + err.message;
  }
  dirty = false;
  lastBuild = performance.now();
}

function applyPreset(name) {
  state.preset = name;
  state.params = { ...PRESETS[name] };
  orbit = { radius: 4.4, theta: 0.72, phi: 0.34 };
  buildSpecificControls();
  applyLighting();
  applyCamera();
  syncControls();
  rebuildNow();
}

// ------------------------------------------------------------- sequence ----
function startSequence() {
  state.sequence = { t0: performance.now(), duration: 16000 };
  $('sequence').textContent = '演示中…（再次点击停止）';
}
function stopSequence() {
  state.sequence = null;
  $('sequence').textContent = '演示：松弛 → 膨胀 → 受约束';
}
function sequenceParams(p) {
  const ease = (t) => t * t * (3 - 2 * t);
  if (p < 0.52) return { inflation: ease(Math.min(1, p / 0.52)), contact: 0 };
  if (p < 0.63) return { inflation: 1, contact: 0 };
  return { inflation: 1, contact: ease(Math.min(1, (p - 0.63) / 0.37)) };
}
function sequenceProgress() {
  if (!state.sequence) return null;
  return Math.min(1, (performance.now() - state.sequence.t0) / state.sequence.duration);
}
function stepSequence(now) {
  if (!state.sequence) return;
  const p = sequenceProgress();
  const q = sequenceParams(p);
  const changed = Math.abs(q.inflation - state.params.inflation) > 1e-4 || Math.abs(q.contact - state.params.contact) > 1e-4;
  if (changed) {
    state.params.inflation = q.inflation;
    state.params.contact = q.contact;
    $('inflation').value = String(q.inflation);
    $('inflation-v').textContent = q.inflation.toFixed(2);
    $('contact').value = String(q.contact);
    $('contact-v').textContent = q.contact.toFixed(2);
    if (now - lastBuild > 70) rebuildNow(true);
  }
  if (p >= 1) stopSequence();
}

// ---------------------------------------------------------------- stats ----
let fps = 0;
function fmtStats() {
  if (!kernelOut) return '–';
  const s = kernelOut.stats;
  return [
    `${PRESET_INFO[state.preset].label} · ${s.closed ? 'closed' : 'open'} · vol ${s.volume.toFixed(3)} u³ · amp ${s.inflation.amplitude.toFixed(2)}`,
    `v ${s.vertices.toLocaleString()} · tri ${s.triangles.toLocaleString()} · seams ${s.seams} · stitches ${s.stitches}`,
    `pen ${s.maxPenetration.toFixed(4)} · drift ${s.maxBoundaryDrift.toFixed(4)} · loops ${s.boundaryLoops}`,
    `solver residual ${(s.inflation.residual * 100).toFixed(2)}% · fps ${Math.round(fps)} · draw ${renderer.info.render.calls}`,
  ].join('\n');
}
function updateStats() {
  $('stats').textContent = fmtStats();
}

function exportConfig() {
  return {
    study: 'G05-pressure',
    kernel: KERNEL_VERSION,
    preset: state.preset,
    params: { ...state.params },
    view: { camera: state.cameraMode, cameraState: cameraState(), theme: state.theme },
    kernelStats: kernelOut ? { ...kernelOut.stats } : null,
    contact: kernelOut ? { maxPenetration: kernelOut.contact.maxPenetration, patches: kernelOut.contact.patches } : null,
    host: kernelOut ? kernelOut.host.map((p) => p.id) : [],
    anchors: kernelOut ? kernelOut.anchors : [],
    note: 'geometric approximation: target envelope volume + projective contact constraints; no physical pressure unit claimed',
  };
}

// ---------------------------------------------------------------- init -----
function buildPresetButtons() {
  const row = $('presets');
  for (const name of Object.keys(PRESETS)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'preset-' + name;
    btn.textContent = PRESET_INFO[name].label;
    btn.addEventListener('click', () => applyPreset(name));
    row.appendChild(btn);
  }
}

function bindUi() {
  $('inflation').addEventListener('input', (e) => {
    state.params.inflation = Number(e.target.value);
    $('inflation-v').textContent = Number(e.target.value).toFixed(2);
    requestBuild();
  });
  $('contact').addEventListener('input', (e) => {
    state.params.contact = Number(e.target.value);
    $('contact-v').textContent = Number(e.target.value).toFixed(2);
    requestBuild();
  });
  $('seamDepth').addEventListener('input', (e) => {
    state.params.seamDepth = Number(e.target.value);
    $('seamDepth-v').textContent = Number(e.target.value).toFixed(2);
    requestBuild();
  });
  $('seed').addEventListener('change', (e) => {
    state.params.seed = Math.max(0, Math.min(4294967295, Math.floor(Number(e.target.value) || 0)));
    e.target.value = String(state.params.seed);
    requestBuild();
  });
  $('threads').addEventListener('click', () => {
    state.params.threads = state.params.threads ? 0 : 1;
    syncSliders();
    requestBuild();
  });
  $('theme').addEventListener('click', () => {
    state.theme = state.theme === 'L0' ? 'L1' : 'L0';
    applyLighting();
    syncControls();
  });
  $('sequence').addEventListener('click', () => {
    if (state.sequence) stopSequence(); else startSequence();
  });
  for (const mode of ['far', 'near', 'detail', 'orbit']) {
    $('cam-' + mode).addEventListener('click', () => setCamera(mode));
  }
  $('reset').addEventListener('click', () => {
    stopSequence();
    applyPreset(state.preset);
  });
  $('export').addEventListener('click', () => {
    const el = $('config');
    if (el.style.display === 'block') { el.style.display = 'none'; return; }
    el.value = JSON.stringify(exportConfig(), null, 2);
    el.style.display = 'block';
    el.focus(); el.select();
  });
  // orbit drag
  let dragging = false, lx = 0, ly = 0;
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', (e) => {
    if (state.cameraMode !== 'orbit') return;
    dragging = true; lx = e.clientX; ly = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    orbit.theta -= (e.clientX - lx) * 0.006;
    orbit.phi = Math.max(-0.4, Math.min(1.1, orbit.phi + (e.clientY - ly) * 0.004));
    lx = e.clientX; ly = e.clientY;
    applyCamera();
  });
  const end = () => { dragging = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', (e) => {
    if (state.cameraMode !== 'orbit') return;
    e.preventDefault();
    orbit.radius = Math.max(1.2, Math.min(28, orbit.radius + e.deltaY * 0.004));
    applyCamera();
  }, { passive: false });
  addEventListener('keydown', (e) => {
    if (e.key === 'h') document.body.classList.toggle('hide-ui');
  });
}

function resize() {
  const w = hostEl.clientWidth || innerWidth;
  const h = hostEl.clientHeight || innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  fps = fps ? fps * 0.9 + (1 / Math.max(dt, 1e-4)) * 0.1 : 1 / Math.max(dt, 1e-4);
  stepSequence(now);
  if (dirty && now - lastBuild > 60) rebuildNow();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

function init() {
  $('version').textContent = KERNEL_VERSION;
  buildPresetButtons();
  buildSpecificControls();
  bindUi();
  applyLighting();
  applyCamera();
  syncControls();
  rebuildNow();
  setInterval(updateStats, 400);
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
}
init();

// --------------------------------------------------------- test surface ----
window.pressureLab = {
  KERNEL_VERSION,
  PRESETS,
  PRESET_INFO,
  PARAM_INFO,
  get state() { return { ...state, params: { ...state.params } }; },
  get stats() {
    return {
      kernel: kernelOut ? kernelOut.stats : null,
      calls: renderer.info.render.calls,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      buildCount: state.buildCount,
      bounds: kernelOut ? kernelOut.bounds : null,
      host: kernelOut ? kernelOut.host.map((p) => p.id) : [],
      anchors: kernelOut ? kernelOut.anchors.length : 0,
      sequences: kernelOut ? kernelOut.seams.length : 0,
    };
  },
  get scene() { return scene; },
  get camera() { return camera; },
  get group() { return specimen; },
  get kernelOut() { return kernelOut; },
  setPreset(name) { applyPreset(name); },
  setParam(name, value) {
    if (!(name in state.params)) throw new Error('unknown param ' + name);
    state.params[name] = value;
    syncSliders();
    rebuildNow();
  },
  setParams(patch) {
    Object.assign(state.params, patch);
    syncSliders();
    rebuildNow();
  },
  setCamera,
  cameraState,
  applyCamera,
  startSequence,
  stopSequence,
  sequenceProgress,
  rebuild: rebuildNow,
  exportConfig,
  fmtStats,
  generate: generatePressureMembrane,
  // Offscreen timing helper for the evidence check (real page code path).
  timeRebuild(patch = {}) {
    const t0 = performance.now();
    const out = generatePressureMembrane({ ...state.params, ...patch, preset: state.preset });
    return { ms: performance.now() - t0, stats: out.stats };
  },
};
