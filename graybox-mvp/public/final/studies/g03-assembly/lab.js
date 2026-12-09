import * as THREE from '../../../exhibition/vendor/three.module.js';
import {
  generateAssembly, exportAnchors, PRESETS, DEFAULTS, MATERIALS, KERNEL_VERSION,
  PRESET_INFO, PRESET_LABELS, PARAM_DOMAINS,
} from '../../toolkit/assembly/kernel.mjs';

// G03 Assembly / study adapter.
//
// The kernel is pure data (graph + parts + anchors). This adapter owns every
// GPU object: it converts parts into meshes / InstancedMeshes, frames an
// authored camera per preset, and disposes everything on rebuild. Parts with
// `instanced: true` are batched by (geometry, material) into InstancedMesh;
// unique members stay individual meshes. The host blocks / pads are study
// proxies (part.meta.proxy on hosts) — not G01 output.

const host = document.querySelector('#stage');
const $ = (id) => document.getElementById(id);

// Deterministic micro-detail map: one shared 256 noise texture used as a very
// low-strength roughness/bump modulation so painted steel, pipe coat and
// concrete do not shade like untextured CAD primitives. No UVs are authored in
// the kernel; this is an adapter-side shading aid only.
const DETAIL_TEXTURE = (() => {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const hash = (x, y) => {
    let n = (x * 374761393 + y * 668265263) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const smooth = (t) => t * t * (3 - 2 * t);
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = smooth(x - xi), yf = smooth(y - yi);
    const h = (a, b) => hash(((a % size) + size) % size, ((b % size) + size) % size);
    return (h(xi, yi) * (1 - xf) + h(xi + 1, yi) * xf) * (1 - yf) + (h(xi, yi + 1) * (1 - xf) + h(xi + 1, yi + 1) * xf) * yf;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = 0.5 * noise(x / 16, y / 16) + 0.3 * noise(x / 5.3, y / 5.3) + 0.2 * noise(x / 1.9, y / 1.9);
      const v = Math.round(196 + n * 59);
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.repeat.set(3, 3);
  return tex;
})();

function makeContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
  g.addColorStop(0, 'rgba(76,71,58,0.55)');
  g.addColorStop(0.5, 'rgba(76,71,58,0.26)');
  g.addColorStop(1, 'rgba(76,71,58,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
const CONTACT_TEXTURE = makeContactShadowTexture();

// ---------------------------------------------------------------- renderer --
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.setClearColor(0x000000, 0);
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#f1ece0', 40, 150);

const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 400);

const hemi = new THREE.HemisphereLight('#fff8ec', '#c9c2b1', 0.72);
const ambient = new THREE.AmbientLight('#fff6e8', 0.1);
const key = new THREE.DirectionalLight('#fff5e2', 2.7);
key.castShadow = true;
key.shadow.mapSize.set(3072, 3072);
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.012;
const fill = new THREE.DirectionalLight('#e4edf2', 0.34);
scene.add(hemi, ambient, key, key.target, fill, fill.target);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(900, 900),
  new THREE.MeshStandardMaterial({ color: '#eae5d8', roughness: 0.98, metalness: 0, roughnessMap: DETAIL_TEXTURE, bumpMap: DETAIL_TEXTURE, bumpScale: 0.01 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const materials = new Map();
for (const [name, spec] of Object.entries(MATERIALS)) {
  materials.set(name, new THREE.MeshStandardMaterial({
    color: spec.color,
    roughness: spec.roughness,
    metalness: spec.metalness,
    roughnessMap: DETAIL_TEXTURE,
    bumpMap: DETAIL_TEXTURE,
    bumpScale: name === 'paper' ? 0.03 : name.startsWith('concrete') ? 0.022 : 0.012,
  }));
}



// ------------------------------------------------------------------- state --
const state = {
  preset: 'pipe-assembly',
  seed: DEFAULTS.seed,
  span: DEFAULTS.span,
  levels: DEFAULTS.levels,
  bayHeight: DEFAULTS.bayHeight,
  memberScale: DEFAULTS.memberScale,
  pipeScale: DEFAULTS.pipeScale,
  keySway: DEFAULTS.keySway,
  keyLift: DEFAULTS.keyLift,
  plateScale: DEFAULTS.plateScale,
  flangeScale: DEFAULTS.flangeScale,
  ringBolts: DEFAULTS.ringBolts,
  platform: true,
  railing: true,
  ladder: true,
  bracket: true,
  detail: 'high',
  cameraMode: 'far',
  anchors: false,
  lightSoft: false,
};

const PARAM_KEYS = ['span', 'levels', 'bayHeight', 'memberScale', 'pipeScale', 'keySway', 'keyLift', 'plateScale', 'flangeScale', 'ringBolts'];

let result = null;          // last successful kernel output
let geometryHash = '';
let group = null;
let contextGroup = null;
let anchorGroup = null;
let dirty = false;
let rebuildMs = 0;
const orbit = { theta: 0.6, phi: 0.35, radius: 18 };
const geometries = new Set();

// --------------------------------------------------------------- geometry ---
function geometryFor(g) {
  switch (g.type) {
    case 'box': return new THREE.BoxGeometry(g.w, g.h, g.d);
    case 'cylinder': return new THREE.CylinderGeometry(g.rt ?? g.r, g.r, g.h, g.seg);
    case 'torus': return new THREE.TorusGeometry(g.R, g.r, g.segR, g.segT);
    case 'sphere': return new THREE.SphereGeometry(g.r, g.ws, g.hs);
    default: throw new Error('unknown part geometry ' + g.type);
  }
}
function geoKey(g) {
  switch (g.type) {
    case 'box': return `b:${g.w}:${g.h}:${g.d}`;
    case 'cylinder': return `c:${g.r}:${g.h}:${g.seg}:${g.rt ?? g.r}`;
    case 'torus': return `t:${g.R}:${g.r}:${g.segR}:${g.segT}`;
    case 'sphere': return `s:${g.r}:${g.ws}:${g.hs}`;
    default: return JSON.stringify(g);
  }
}

function computeGeometryHash(res) {
  let h = 2166136261;
  const mix = (n) => { h ^= n | 0; h = Math.imul(h, 16777619); };
  for (const part of res.parts) {
    for (let i = 0; i < 3; i++) mix(Math.round(part.position[i] * 1000));
    for (let i = 0; i < 4; i++) mix(Math.round(part.quaternion[i] * 10000));
    const k = geoKey(part.geometry);
    for (let i = 0; i < k.length; i++) mix(k.charCodeAt(i));
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function disposeSceneObjects() {
  for (const root of [group, contextGroup, anchorGroup]) {
    if (!root) continue;
    scene.remove(root);
  }
  for (const geo of geometries) geo.dispose();
  geometries.clear();
  group = null;
  contextGroup = null;
  anchorGroup = null;
}

// ---------------------------------------------------------------- build -----
function buildStructure(res) {
  const g = new THREE.Group();
  g.name = 'assembly';
  const geoCache = new Map();
  const getGeo = (part) => {
    const key = geoKey(part.geometry);
    let geo = geoCache.get(key);
    if (!geo) {
      geo = geometryFor(part.geometry);
      geometries.add(geo);
      geoCache.set(key, geo);
    }
    return geo;
  };
  const matrix = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const applyTransform = (obj, part) => {
    pos.set(part.position[0], part.position[1], part.position[2]);
    quat.set(part.quaternion[0], part.quaternion[1], part.quaternion[2], part.quaternion[3]);
    obj.position.copy(pos);
    obj.quaternion.copy(quat);
    obj.castShadow = true;
    obj.receiveShadow = true;
  };

  // repeated parts batch into InstancedMesh by (geometry, material)
  const batches = new Map();
  const place = (geometry, material, part) => {
    const key = geoKey(part.geometry) + '|' + part.material;
    if (part.instanced) {
      let b = batches.get(key);
      if (!b) {
        b = { geometry, material: materials.get(part.material), parts: [] };
        batches.set(key, b);
      }
      b.parts.push(part);
    } else {
      const mesh = new THREE.Mesh(geometry, materials.get(part.material));
      applyTransform(mesh, part);
      mesh.name = part.id;
      g.add(mesh);
    }
  };
  for (const part of res.parts) place(getGeo(part), part.material, part);
  for (const batch of batches.values()) {
    if (batch.parts.length === 1) {
      const mesh = new THREE.Mesh(batch.geometry, batch.material);
      applyTransform(mesh, batch.parts[0]);
      mesh.name = batch.parts[0].id;
      g.add(mesh);
      continue;
    }
    const inst = new THREE.InstancedMesh(batch.geometry, batch.material, batch.parts.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.name = 'instanced:' + batch.parts[0].material;
    for (let i = 0; i < batch.parts.length; i++) {
      const part = batch.parts[i];
      pos.set(part.position[0], part.position[1], part.position[2]);
      quat.set(part.quaternion[0], part.quaternion[1], part.quaternion[2], part.quaternion[3]);
      matrix.compose(pos, quat, one);
      inst.setMatrixAt(i, matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    g.add(inst);
  }
  g.userData.result = res;
  return g;
}

// Pale study context: broad contact-darkening plane under the construction.
// Staging/render aid for the study — explicitly not G01 geology or baked AO.
function buildContext(res) {
  const g = new THREE.Group();
  g.name = 'study-context';
  const b = res.bounds;
  const size = [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]];
  const center = [(b.max[0] + b.min[0]) / 2, (b.max[2] + b.min[2]) / 2];
  // broad contact darkening under the construction (render aid, not baked AO)
  const shadowGeo = new THREE.PlaneGeometry(size[0] * 1.5 + 2.0, size[2] * 1.7 + 2.0);
  geometries.add(shadowGeo);
  const shadow = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({
    map: CONTACT_TEXTURE, transparent: true, opacity: 0.45, depthWrite: false,
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(center[0], 0.015, center[1]);
  shadow.renderOrder = 1;
  g.add(shadow);
  return g;
}

// Debug-only diagnostic colours (not the artwork palette).
const ANCHOR_COLORS = {
  node: '#1f6fb3',
  ring: '#c2571f',
  clamp: '#b03a2e',
  surface: '#2f7d5f',
  edge: '#7a4f9e',
};

function buildAnchors(res) {
  const g = new THREE.Group();
  g.name = 'anchors-debug';
  for (const a of res.anchors) {
    const color = ANCHOR_COLORS[a.kind] || '#222222';
    const r = Math.max(0.11, (a.radius || 0.08) * 1.6);
    const torusGeo = new THREE.TorusGeometry(r, Math.max(0.014, r * 0.16), 6, 20);
    geometries.add(torusGeo);
    const ring = new THREE.Mesh(torusGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 }));
    ring.position.set(a.position[0], a.position[1], a.position[2]);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(a.normal[0], a.normal[1], a.normal[2]).normalize());
    g.add(ring);
    const dotGeo = new THREE.SphereGeometry(0.032, 8, 6);
    geometries.add(dotGeo);
    const dot = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color }));
    dot.position.set(a.position[0], a.position[1], a.position[2]);
    g.add(dot);
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(a.position[0], a.position[1], a.position[2]),
      new THREE.Vector3(
        a.position[0] + a.normal[0] * 0.7,
        a.position[1] + a.normal[1] * 0.7,
        a.position[2] + a.normal[2] * 0.7,
      ),
    ]);
    geometries.add(lineGeo);
    g.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color })));
  }
  g.visible = state.anchors;
  return g;
}

// ---------------------------------------------------------------- camera ----
function normalize(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function boundsRadius(res) {
  const b = res.bounds;
  const size = [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]];
  return 0.5 * Math.hypot(size[0], size[1], size[2]);
}
let farFraming = null;
// Fit the actual bounds corners into the frame by distance search: the camera
// keeps the kernel-authored direction/target and the adapter solves how far
// back it must sit. Tighter than a bounding-sphere guess for long or tall work.
function solveFarFraming(res) {
  const view = res.views.far;
  const target = new THREE.Vector3(view.target[0], view.target[1], view.target[2]);
  const dir = new THREE.Vector3(...normalize(view.dir));
  const b = res.bounds;
  const corners = [];
  for (const sx of [b.min[0], b.max[0]]) for (const sy of [b.min[1], b.max[1]]) for (const sz of [b.min[2], b.max[2]]) corners.push(new THREE.Vector3(sx, sy, sz));
  camera.fov = view.fov;
  const fits = (d) => {
    camera.position.copy(target).addScaledVector(dir, d);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for (const c of corners) {
      const v = c.clone().project(camera);
      if (Math.abs(v.x) > 0.93 || Math.abs(v.y) > 0.9) return false;
    }
    return true;
  };
  let lo = 0.2, hi = 60;
  while (!fits(hi) && hi < 4000) hi *= 2;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) hi = mid; else lo = mid;
  }
  farFraming = { target, dir, fov: view.fov, distance: hi };
  return farFraming;
}
function nearDistance(res) {
  const authored = res.views.near && res.views.near.distance;
  if (authored) return authored;
  return Math.max(2.6, Math.min(5.0, boundsRadius(res) * 0.52));
}
function orbitCamera(res) {
  const frame = farFraming || solveFarFraming(res);
  orbit.theta = Math.atan2(frame.dir.x, frame.dir.z);
  orbit.phi = Math.asin(Math.max(-0.99, Math.min(0.99, frame.dir.y)));
  orbit.radius = frame.distance;
  return frame;
}
function applyCamera() {
  if (!result) return;
  const frame = farFraming || solveFarFraming(result);
  const view = state.cameraMode === 'near' ? result.views.near : result.views.far;
  camera.fov = view.fov;
  if (state.cameraMode === 'orbit') {
    const target = frame.target;
    const cp = Math.cos(orbit.phi);
    camera.position.set(
      target.x + orbit.radius * Math.sin(orbit.theta) * cp,
      target.y + orbit.radius * Math.sin(orbit.phi),
      target.z + orbit.radius * Math.cos(orbit.theta) * cp,
    );
    camera.lookAt(target);
  } else if (state.cameraMode === 'near') {
    const target = new THREE.Vector3(view.target[0], view.target[1], view.target[2]);
    const dir = new THREE.Vector3(...normalize(view.dir));
    const dist = nearDistance(result);
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);
  } else {
    camera.position.copy(frame.target).addScaledVector(frame.dir, frame.distance);
    camera.lookAt(frame.target);
  }
  camera.updateProjectionMatrix();
}
function cameraState() {
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  return {
    mode: state.cameraMode,
    position: camera.position.toArray().map((n) => +n.toFixed(3)),
    target: [
      +(camera.position.x + dir.x * 10).toFixed(3),
      +(camera.position.y + dir.y * 10).toFixed(3),
      +(camera.position.z + dir.z * 10).toFixed(3),
    ],
    fov: camera.fov,
    up: camera.up.toArray(),
  };
}

// ------------------------------------------------------------------ light ---
function applyLight() {
  const soft = state.lightSoft;
  hemi.intensity = soft ? 1.15 : 0.72;
  ambient.intensity = soft ? 0.3 : 0.1;
  key.intensity = soft ? 1.45 : 2.7;
  fill.intensity = soft ? 0.7 : 0.34;
  renderer.toneMappingExposure = soft ? 1.02 : 1.07;
  if (!result) return;
  const b = result.bounds;
  const cx = (b.min[0] + b.max[0]) / 2;
  const cy = (b.min[1] + b.max[1]) / 2;
  const cz = (b.min[2] + b.max[2]) / 2;
  const maxDim = Math.max(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]);
  const target = new THREE.Vector3(cx, cy, cz);
  const offset = soft ? [-5.5, 15, 6.5] : [-7.5, 13, 8.5];
  key.position.set(cx + offset[0], cy + offset[1], cz + offset[2]);
  key.target.position.copy(target);
  key.target.updateMatrixWorld();
  fill.position.set(cx + maxDim * 0.9, cy + maxDim * 0.5, cz - maxDim * 0.8);
  fill.target.position.copy(target);
  fill.target.updateMatrixWorld();
  const half = maxDim * 0.9 + 1.2;
  Object.assign(key.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: maxDim * 4 + 30 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.radius = soft ? 3.6 : 2.2;
}

// ------------------------------------------------------------------- loop ---
let lastFrame = performance.now();
let fps = 0;
let frameCount = 0;

function resize() {
  const w = host.clientWidth || innerWidth;
  const h = host.clientHeight || innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

function renderStats() {
  let meshes = 0;
  let instancedMeshes = 0;
  let instances = 0;
  let triangles = 0;
  let vertices = 0;
  group?.traverse((o) => {
    if (!o.isMesh) return;
    const idx = o.geometry.index;
    const tri = idx ? idx.count / 3 : o.geometry.attributes.position.count / 3;
    if (o.isInstancedMesh) {
      instancedMeshes++;
      instances += o.count;
      triangles += tri * o.count;
      vertices += o.geometry.attributes.position.count * o.count;
    } else {
      meshes++;
      triangles += tri;
      vertices += o.geometry.attributes.position.count;
    }
  });
  return {
    meshes, instancedMeshes, instances,
    triangles: Math.round(triangles),
    vertices: Math.round(vertices),
    calls: renderer.info.render.calls,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    fps: Math.round(fps),
  };
}

function updateStats() {
  if (!result) return;
  const k = result.stats;
  const r = renderStats();
  const b = result.bounds;
  const size = [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]];
  const info = PRESET_INFO[result.preset];
  $('stats').textContent =
    `${result.presetLabel}\n` +
    `parts ${k.parts} · instanced ${k.instances} · batches ${k.batches}\n` +
    `nodes ${k.nodes} · edges ${k.edges} · joints ${k.joints} · attach ${k.attachments}\n` +
    `anchors ${k.anchors} · meshes ${r.meshes}+${r.instancedMeshes}i · calls ${r.calls}\n` +
    `tris ${r.triangles.toLocaleString()} · verts ${r.vertices.toLocaleString()}\n` +
    `bounds ${size.map((n) => n.toFixed(2)).join(' × ')}\n` +
    `kernel ${rebuildMs.toFixed(1)}ms · fps ${r.fps} · ${geometryHash}`;
  $('note').innerHTML =
    `<b>${PRESET_LABELS[result.preset]}</b> — ${info.question}.<br>` +
    `span = ${info.span}; key = ${info.keyNode}.<br>` +
    `host blocks / pads are study proxies. No structural analysis; not engineering capacity.`;
}

function rebuild(force = false) {
  const t0 = performance.now();
  const options = { preset: state.preset, seed: state.seed };
  for (const k of PARAM_KEYS) options[k] = state[k];
  for (const k of ['platform', 'railing', 'ladder', 'bracket', 'detail']) options[k] = state[k];
  let next;
  try {
    next = generateAssembly(options);
  } catch (err) {
    $('note').textContent = '参数无效 / invalid input：' + err.message;
    dirty = false;
    return false;
  }
  disposeSceneObjects();
  result = next;
  geometryHash = computeGeometryHash(result);
  group = buildStructure(result);
  scene.add(group);
  contextGroup = buildContext(result);
  scene.add(contextGroup);
  anchorGroup = buildAnchors(result);
  scene.add(anchorGroup);
  applyLight();
  solveFarFraming(result);
  if (state.cameraMode === 'orbit') orbitCamera(result);
  applyCamera();
  rebuildMs = performance.now() - t0;
  dirty = false;
  updateStats();
  return true;
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  fps = fps ? fps * 0.9 + (1 / Math.max(dt, 1e-4)) * 0.1 : 1 / Math.max(dt, 1e-4);
  frameCount++;
  if (dirty) rebuild();
  if (frameCount % 20 === 0) updateStats();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- controls --
const RANGE_KEYS = PARAM_KEYS;
function fmt(v) { return Number.isInteger(v) ? String(v) : Number(v).toFixed(2); }
function setRangeValue(key, value) {
  const el = $(key);
  if (el) el.value = String(value);
  const out = $(key + '-v');
  if (out) out.textContent = fmt(value);
}
function syncControls() {
  $('preset').value = state.preset;
  $('seed').value = state.seed;
  for (const key of RANGE_KEYS) setRangeValue(key, state[key]);
  $('detail').value = state.detail;
  for (const key of ['platform', 'railing', 'ladder', 'bracket']) {
    $(key).setAttribute('aria-pressed', String(!!state[key]));
  }
  for (const mode of ['far', 'near', 'orbit']) {
    $('cam-' + mode).setAttribute('aria-pressed', String(state.cameraMode === mode));
  }
  $('anchors').setAttribute('aria-pressed', String(state.anchors));
  $('light').setAttribute('aria-pressed', String(state.lightSoft));
}
function applyPreset(name) {
  if (!PRESETS[name]) return false;
  const merged = { ...DEFAULTS, ...PRESETS[name] };
  state.preset = name;
  state.seed = merged.seed;
  for (const key of PARAM_KEYS) state[key] = merged[key];
  if (state.cameraMode === 'orbit' && result) orbitCamera(result);
  const ok = rebuild();
  if (ok) orbitCamera(result);
  applyCamera();
  syncControls();
  return ok;
}
function scheduleRebuild() { dirty = true; }
function safeRebuild() {
  const ok = rebuild();
  if (ok) applyCamera();
  syncControls();
  return ok;
}

// ---------------------------------------------------------------- exports ---
function exportConfig() {
  return {
    study: 'g03-assembly',
    kernel: KERNEL_VERSION,
    preset: state.preset,
    presetLabel: PRESET_LABELS[state.preset],
    seed: state.seed,
    params: result ? result.params : null,
    camera: cameraState(),
    views: result ? result.views : null,
    bounds: result ? result.bounds : null,
    stats: result ? result.stats : null,
    anchors: result ? result.anchors.length : 0,
    geometryHash,
    rendered: renderStats(),
    studyContext: 'apron + distant terraces are study staging proxies, not G01 output',
  };
}
function exportAnchorsJSON() {
  if (!result) return null;
  return {
    kernel: 'toolkit/assembly',
    version: KERNEL_VERSION,
    preset: result.preset,
    seed: result.seed,
    anchors: exportAnchors(result),
  };
}
function showJson(obj) {
  const el = $('config');
  if (el.style.display === 'block') { el.style.display = 'none'; return; }
  el.value = JSON.stringify(obj, null, 2);
  el.style.display = 'block';
  el.focus();
  el.select();
}

// ------------------------------------------------------------------- init ---
const URL_PARAMS = new URLSearchParams(location.search);

function bindControls() {
  $('preset').addEventListener('change', (e) => applyPreset(e.target.value));
  $('seed').addEventListener('change', (e) => {
    const v = Math.max(0, Math.min(4294967295, Math.floor(Number(e.target.value) || 0)));
    state.seed = v;
    $('seed').value = v;
    safeRebuild();
  });
  for (const key of RANGE_KEYS) {
    $(key).addEventListener('input', (e) => {
      state[key] = Number(e.target.value);
      setRangeValue(key, state[key]);
      scheduleRebuild();
    });
    $(key).addEventListener('change', () => safeRebuild());
  }
  $('detail').addEventListener('change', (e) => { state.detail = e.target.value; safeRebuild(); });
  for (const key of ['platform', 'railing', 'ladder', 'bracket']) {
    $(key).addEventListener('click', () => { state[key] = !state[key]; safeRebuild(); });
  }
  for (const mode of ['far', 'near', 'orbit']) {
    $('cam-' + mode).addEventListener('click', () => {
      state.cameraMode = mode;
      if (mode === 'orbit' && result) orbitCamera(result);
      applyCamera();
      syncControls();
    });
  }
  $('anchors').addEventListener('click', () => {
    state.anchors = !state.anchors;
    if (anchorGroup) anchorGroup.visible = state.anchors;
    syncControls();
  });
  $('light').addEventListener('click', () => {
    state.lightSoft = !state.lightSoft;
    applyLight();
    syncControls();
  });
  $('reset').addEventListener('click', () => {
    $('config').style.display = 'none';
    state.seed = DEFAULTS.seed;
    for (const key of PARAM_KEYS) state[key] = DEFAULTS[key];
    for (const key of ['platform', 'railing', 'ladder', 'bracket']) state[key] = true;
    state.detail = 'high';
    state.cameraMode = 'far';
    state.anchors = false;
    state.lightSoft = false;
    if (anchorGroup) anchorGroup.visible = false;
    if (applyPreset('pipe-assembly')) orbitCamera(result);
    applyLight();
    applyCamera();
    syncControls();
  });
  $('export').addEventListener('click', () => showJson(exportConfig()));
  $('export-anchors').addEventListener('click', () => showJson(exportAnchorsJSON()));
}

function populatePresets() {
  for (const name of Object.keys(PRESETS)) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = PRESET_LABELS[name];
    $('preset').appendChild(opt);
  }
}

function bindOrbit() {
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
    orbit.phi = Math.max(-0.25, Math.min(1.32, orbit.phi + (e.clientY - ly) * 0.004));
    lx = e.clientX; ly = e.clientY;
    applyCamera();
  });
  const end = () => { dragging = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', (e) => {
    if (state.cameraMode !== 'orbit' || !result) return;
    e.preventDefault();
    const far = (farFraming || solveFarFraming(result)).distance;
    orbit.radius = Math.max(far * 0.3, Math.min(far * 2.4, orbit.radius * (1 + e.deltaY * 0.0012)));
    applyCamera();
  }, { passive: false });
}

function init() {
  $('version').textContent = KERNEL_VERSION;
  populatePresets();
  const presetParam = URL_PARAMS.get('preset');
  if (presetParam && PRESETS[presetParam]) {
    const merged = { ...DEFAULTS, ...PRESETS[presetParam] };
    state.preset = presetParam;
    state.seed = merged.seed;
    for (const key of PARAM_KEYS) state[key] = merged[key];
  }
  bindControls();
  bindOrbit();
  syncControls();
  resize();
  rebuild();
  verifyInitialState();
  if (URL_PARAMS.get('anchors') === '1') {
    state.anchors = true;
    if (anchorGroup) anchorGroup.visible = true;
  }
  if (URL_PARAMS.get('ui') === '0') document.body.classList.add('no-ui');
  const camParam = URL_PARAMS.get('camera');
  if (camParam === 'near') state.cameraMode = 'near';
  else if (camParam === 'orbit') { state.cameraMode = 'orbit'; orbitCamera(result); }
  else state.cameraMode = 'far';
  applyCamera();
  syncControls();
  addEventListener('resize', () => {
    resize();
    if (result) {
      solveFarFraming(result);
      applyCamera();
    }
  });
  requestAnimationFrame(frame);
}

function verifyInitialState() {
  // One self-check at startup so a broken page fails loudly in the console
  // rather than silently rendering an empty scene.
  if (!result || !group) throw new Error('G03 assembly: initial build failed');
  if (!result.parts.length) throw new Error('G03 assembly: no parts generated');
  if (!result.anchors.length) throw new Error('G03 assembly: no anchors generated');
}

// ---------------------------------------------------------------- testing ---
window.g03Assembly = {
  KERNEL_VERSION,
  get ready() { return !!result && !!group; },
  get state() { return { ...state }; },
  get resultSummary() {
    if (!result) return null;
    return {
      version: result.version,
      preset: result.preset,
      seed: result.seed,
      params: { ...result.params },
      bounds: JSON.parse(JSON.stringify(result.bounds)),
      stats: JSON.parse(JSON.stringify(result.stats)),
      views: JSON.parse(JSON.stringify(result.views)),
      anchors: exportAnchors(result),
    };
  },
  get stats() { return result ? { ...result.stats, rendered: renderStats() } : null; },
  get anchors() { return result ? exportAnchors(result) : []; },
  get hash() { return geometryHash; },
  get bounds() { return result ? JSON.parse(JSON.stringify(result.bounds)) : null; },
  setParams(patch) {
    const prev = {};
    const okKeys = [];
    for (const [k, v] of Object.entries(patch || {})) {
      if (!(k in DEFAULTS)) return false;
      prev[k] = state[k];
      state[k] = v;
      okKeys.push(k);
    }
    const ok = rebuild();
    if (ok) {
      syncControls();
      applyCamera();
      return true;
    }
    for (const k of okKeys) state[k] = prev[k];
    rebuild();
    return false;
  },
  nodePosition(id) {
    if (!result) return null;
    const node = result.graph.nodes.find((n) => n.id === id);
    return node ? node.position.slice() : null;
  },
  edgeLength(id) {
    if (!result) return null;
    const edge = result.graph.edges.find((e) => e.id === id);
    return edge ? edge.length : null;
  },
  cameraState,
  setPreset(name) { return applyPreset(name); },
  setParam(name, value) {
    if (!(name in DEFAULTS)) return false;
    const prev = state[name];
    state[name] = value;
    const ok = rebuild();
    if (ok) {
      syncControls();
      applyCamera();
      return true;
    }
    state[name] = prev;
    rebuild();
    return false;
  },
  setSeed(seed) {
    state.seed = seed;
    $('seed').value = seed;
    return rebuild();
  },
  setCamera(mode) {
    state.cameraMode = mode;
    if (mode === 'orbit' && result) orbitCamera(result);
    applyCamera();
    syncControls();
  },
  setAnchors(on) { state.anchors = !!on; if (anchorGroup) anchorGroup.visible = state.anchors; syncControls(); },
  setLight(soft) { state.lightSoft = !!soft; applyLight(); syncControls(); },
  exportConfig,
  exportAnchors: exportAnchorsJSON,
};

init();
document.body.dataset.ready = '1';
