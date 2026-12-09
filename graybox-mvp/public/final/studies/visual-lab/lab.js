import * as THREE from '../../../exhibition/vendor/three.module.js';
import { generatePaperGeology, DEFAULTS, PRESETS, KERNEL_VERSION } from '../../toolkit/paper-geology/kernel.mjs';

// Study 001 / WP02 — Visual Lab.
//
// Renders the dependency-free paper-geology kernel on the same camera and
// lighting as the D042 comparison, so geometry, material and light can be
// judged at fixed near / mid / far distances. The lab owns all GPU objects and
// disposes them on every regeneration; the kernel holds no renderer state.
//
// The D042 "baseline" here is an explicitly labelled approximation (smooth
// colour bands from the current cut face); it is not the diorama scene itself.

const host = document.querySelector('#stage');
const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------- stage ----
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#f2efe7');
scene.fog = new THREE.Fog('#f2efe7', 34, 78);

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);

const hemi = new THREE.HemisphereLight('#ffffff', '#d8d4c8', 1.0);
const key = new THREE.DirectionalLight('#fff7ea', 1.6);
key.position.set(-8, 14, 10);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -11, right: 11, top: 12, bottom: -4, near: 1, far: 48 });
key.shadow.bias = -0.0007;
const fill = new THREE.DirectionalLight('#e8eef0', 0.35);
fill.position.set(10, 6, -6);
scene.add(hemi, key, fill, key.target);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.MeshStandardMaterial({ color: '#f6f4ee', roughness: 1 }),
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// ---------------------------------------------------------------- state ----
const state = {
  specimen: 'kernel',          // 'kernel' | 'baseline'
  preset: 'terraced',
  seed: DEFAULTS.seed,
  thickness: DEFAULTS.thickness,
  overhang: DEFAULTS.overhang,
  tear: DEFAULTS.tear,
  curl: DEFAULTS.curl,
  relief: DEFAULTS.relief,
  materialMode: 'material',    // 'material' | 'raw'
  shading: 'smooth',           // 'smooth' | 'flat'
  lighting: 'studio',          // 'studio' | 'flat'
  cameraMode: 'near',          // 'near' | 'mid' | 'far' | 'orbit'
};

const TARGET = new THREE.Vector3(0, 2.25, 0);
const CAMS = {
  near: { pos: new THREE.Vector3(0, 2.7, 9.6), fov: 40 },
  mid: { pos: new THREE.Vector3(0, 3.5, 15.6), fov: 36 },
  far: { pos: new THREE.Vector3(0, 4.7, 25), fov: 32 },
};

// ------------------------------------------------------------- specimen ----
let group = null;
let specimen = null;

function disposeGroup(node) {
  if (!node) return;
  node.traverse((o) => {
    if (o.isMesh) {
      o.geometry?.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) m?.dispose();
    }
  });
  scene.remove(node);
}

function layerMaterial(color) {
  if (state.materialMode === 'raw') {
    return new THREE.MeshStandardMaterial({
      color: '#cfcdc5', roughness: 1, metalness: 0,
      flatShading: state.shading === 'flat', side: THREE.DoubleSide,
    });
  }
  return new THREE.MeshStandardMaterial({
    color, roughness: 0.88, metalness: 0,
    flatShading: state.shading === 'flat', side: THREE.DoubleSide,
  });
}

function buildKernel(fast) {
  const params = {
    preset: state.preset,
    seed: state.seed,
    thickness: state.thickness,
    overhang: state.overhang,
    tear: state.tear,
    curl: state.curl,
    relief: state.relief,
    samples: fast ? 48 : DEFAULTS.samples,
    rows: fast ? 8 : DEFAULTS.rows,
  };
  specimen = generatePaperGeology(params);
  const g = new THREE.Group();
  g.name = 'specimen';
  for (const layer of specimen.layers) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(layer.positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(layer.uvs, 2));
    geo.setIndex(new THREE.BufferAttribute(layer.indices, 1));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, layerMaterial(layer.color));
    mesh.name = layer.id;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  g.userData.specimen = specimen;
  return g;
}

// Explicitly an approximation of the D042 smooth colour bands, for the same
// camera/light A/B only; never presented as the diorama itself.
function buildBaseline() {
  const colors = ['#dfa0a8', '#9dbcca', '#cfb083'];
  const g = new THREE.Group();
  g.name = 'specimen';
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.BoxGeometry(12, 1.15, 4.6, 1, 1, 1);
    const mesh = new THREE.Mesh(geo, layerMaterial(colors[i]));
    mesh.position.set(0, 0.85 + i * 1.25, 0);
    mesh.name = 'baseline-' + i;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  specimen = { version: 'baseline-approx', params: { ...state }, layers: g.children.map((m) => ({ id: m.name })) };
  g.userData.specimen = specimen;
  return g;
}

function spacingFor(preset) {
  return { ...DEFAULTS, ...(PRESETS[preset] || {}) }.spacing;
}

function applyPreset(name) {
  const p = { ...DEFAULTS, ...(PRESETS[name] || {}) };
  state.preset = name;
  state.seed = p.seed;
  state.thickness = p.thickness;
  state.overhang = p.overhang;
  state.tear = p.tear;
  state.curl = p.curl;
  state.relief = p.relief;
  limitThickness();
}

function limitThickness() {
  const maxT = Math.floor(0.72 * spacingFor(state.preset) * 100) / 100;
  $('thickness').max = String(maxT);
  if (state.thickness > maxT) state.thickness = maxT;
  $('thickness').value = state.thickness;
  $('thickness-v').textContent = fmt(state.thickness);
}

function rebuild(fast = false) {
  disposeGroup(group);
  try {
    group = state.specimen === 'baseline' ? buildBaseline() : buildKernel(fast);
  } catch (err) {
    $('note').textContent = '参数无效：' + err.message;
    group = new THREE.Group();
    group.name = 'specimen';
  }
  scene.add(group);
  updateStats();
}

// --------------------------------------------------------------- camera ----
let orbit = { radius: 15.6, theta: 0.0, phi: 0.0 };

function applyCamera() {
  const mode = state.cameraMode;
  if (mode === 'orbit') {
    const r = orbit.radius;
    const t = orbit.theta, p = orbit.phi;
    camera.fov = 36;
    camera.position.set(
      TARGET.x + r * Math.sin(t) * Math.cos(p),
      TARGET.y + r * Math.sin(p),
      TARGET.z + r * Math.cos(t) * Math.cos(p),
    );
    camera.lookAt(TARGET);
  } else {
    const c = CAMS[mode];
    camera.fov = c.fov;
    camera.position.copy(c.pos);
    camera.lookAt(TARGET);
  }
  camera.updateProjectionMatrix();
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
    orbit.phi = Math.max(-0.7, Math.min(0.9, orbit.phi + (e.clientY - ly) * 0.004));
    lx = e.clientX; ly = e.clientY;
    applyCamera();
  });
  const end = () => { dragging = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', (e) => {
    if (state.cameraMode !== 'orbit') return;
    e.preventDefault();
    orbit.radius = Math.max(6, Math.min(40, orbit.radius + e.deltaY * 0.02));
    applyCamera();
  }, { passive: false });
}

// ---------------------------------------------------------------- light ----
function applyLight() {
  const studio = state.lighting === 'studio';
  hemi.intensity = studio ? 1.0 : 1.85;
  key.intensity = studio ? 1.6 : 0.35;
  fill.intensity = studio ? 0.35 : 0.1;
  key.castShadow = studio;
}

// ------------------------------------------------------------------ hud ----
function fmt(v) { return Number(v).toFixed(2); }

function syncControls() {
  $('specimen').value = state.specimen;
  $('preset').value = state.preset;
  $('seed').value = state.seed;
  for (const k of ['thickness', 'overhang', 'tear', 'curl', 'relief']) {
    $(k).value = state[k];
    $(k + '-v').textContent = fmt(state[k]);
  }
  $('mat').setAttribute('aria-pressed', String(state.materialMode === 'material'));
  $('shade').setAttribute('aria-pressed', String(state.shading === 'flat'));
  $('light').setAttribute('aria-pressed', String(state.lighting === 'studio'));
  for (const m of ['near', 'mid', 'far', 'orbit']) {
    $('cam-' + m).setAttribute('aria-pressed', String(state.cameraMode === m));
  }
}

function updateStats() {
  let tris = 0, verts = 0;
  group?.traverse((o) => {
    if (!o.isMesh) return;
    const idx = o.geometry.index;
    tris += idx ? idx.count / 3 : o.geometry.attributes.position.count / 3;
    verts += o.geometry.attributes.position.count;
  });
  const info = renderer.info;
  $('stats').textContent =
    `layers ${group?.children.length ?? 0}  ·  triangles ${tris.toLocaleString()}  ·  vertices ${verts.toLocaleString()}\n` +
    `geometries ${info.memory.geometries}  ·  calls ${info.render.calls}  ·  fps ${fps.toFixed(0)}`;
}

// ------------------------------------------------------------- controls ----
function bindControls() {
  $('specimen').addEventListener('change', (e) => { state.specimen = e.target.value; rebuild(); });
  $('preset').addEventListener('change', (e) => {
    applyPreset(e.target.value);
    syncControls();
    rebuild();
  });
  $('seed').addEventListener('change', (e) => {
    state.seed = Math.max(0, Math.min(4294967295, Math.floor(Number(e.target.value) || 0)));
    $('seed').value = state.seed;
    rebuild();
  });
  for (const k of ['thickness', 'overhang', 'tear', 'curl', 'relief']) {
    $(k).addEventListener('input', (e) => {
      state[k] = Number(e.target.value);
      if (k === 'thickness') limitThickness();
      $(k + '-v').textContent = fmt(state[k]);
      rebuild(true);
    });
    $(k).addEventListener('change', (e) => {
      state[k] = Number(e.target.value);
      rebuild(false);
    });
  }
  $('reset').addEventListener('click', () => {
    Object.assign(state, {
      specimen: 'kernel', preset: 'terraced', seed: DEFAULTS.seed,
      thickness: DEFAULTS.thickness, overhang: DEFAULTS.overhang,
      tear: DEFAULTS.tear, curl: DEFAULTS.curl, relief: DEFAULTS.relief,
    });
    $('config').style.display = 'none';
    limitThickness();
    syncControls(); rebuild();
  });
  $('export').addEventListener('click', () => {
    const el = $('config');
    if (el.style.display === 'block') { el.style.display = 'none'; return; }
    el.value = JSON.stringify(exportConfig(), null, 2);
    el.style.display = 'block';
    el.focus(); el.select();
  });
  $('mat').addEventListener('click', () => {
    state.materialMode = state.materialMode === 'material' ? 'raw' : 'material';
    rebuild();
  });
  $('shade').addEventListener('click', () => {
    state.shading = state.shading === 'smooth' ? 'flat' : 'smooth';
    rebuild();
  });
  $('light').addEventListener('click', () => {
    state.lighting = state.lighting === 'studio' ? 'flat' : 'studio';
    applyLight(); syncControls(); updateStats();
  });
  for (const m of ['near', 'mid', 'far', 'orbit']) {
    $('cam-' + m).addEventListener('click', () => {
      state.cameraMode = m;
      if (m === 'orbit') { orbit = { radius: 15.6, theta: 0, phi: 0 }; }
      applyCamera(); syncControls();
    });
  }
}

function exportConfig() {
  return {
    study: '001-paper-geology',
    kernel: KERNEL_VERSION,
    specimen: state.specimen,
    params: {
      preset: state.preset, seed: state.seed,
      thickness: state.thickness, overhang: state.overhang,
      tear: state.tear, curl: state.curl, relief: state.relief,
    },
    view: { camera: state.cameraMode, material: state.materialMode, shading: state.shading, lighting: state.lighting },
    actual: specimen?.params ?? null,
    stats: specimen?.stats ?? null,
  };
}

// ----------------------------------------------------------------- loop ----
let last = performance.now();
let fps = 0;
let frames = 0;

function resize() {
  const w = host.clientWidth || innerWidth;
  const h = host.clientHeight || innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

function frame(now) {
  const dt = Math.max(1, now - last);
  last = now;
  fps = fps ? fps * 0.9 + (1000 / dt) * 0.1 : 1000 / dt;
  frames++;
  if (frames % 20 === 0) updateStats();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ----------------------------------------------------------------- init ----
function populatePresets() {
  const sel = $('preset');
  for (const name of Object.keys(PRESETS)) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    sel.appendChild(opt);
  }
}

function init() {
  $('version').textContent = KERNEL_VERSION;
  populatePresets();
  applyPreset('terraced');
  bindControls();
  bindOrbit();
  syncControls();
  applyCamera();
  applyLight();
  rebuild();
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
}

init();

// Test / inspection surface for the headless check and the author's console.
window.paperGeologyLab = {
  KERNEL_VERSION,
  get state() { return { ...state }; },
  get stats() {
    const info = renderer.info;
    return {
      layers: group?.children.length ?? 0,
      triangles: specimen?.stats?.triangles ?? null,
      vertices: specimen?.stats?.vertices ?? null,
      geometries: info.memory.geometries,
      calls: info.render.calls,
      specimen: specimen?.version ?? null,
    };
  },
  get scene() { return scene; },
  get camera() { return camera; },
  get group() { return group; },
  setPreset(name) { applyPreset(name); syncControls(); rebuild(); },
  setSeed(seed) { state.seed = seed; syncControls(); rebuild(); },
  setSpecimen(kind) { state.specimen = kind; syncControls(); rebuild(); },
  setParam(name, value) { if (name in state) { state[name] = value; if (name === 'thickness') limitThickness(); syncControls(); rebuild(); } },
  setMaterialMode(mode) { state.materialMode = mode; rebuild(); },
  setShading(mode) { state.shading = mode; rebuild(); },
  setLight(mode) { state.lighting = mode; applyLight(); syncControls(); },
  setCamera(mode) { state.cameraMode = mode; if (mode === 'orbit') orbit = { radius: 15.6, theta: 0, phi: 0 }; applyCamera(); syncControls(); },
  exportConfig,
};
