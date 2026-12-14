import * as THREE from '../../../exhibition/vendor/three.module.js';
import { generatePaperGeology, DEFAULTS, PRESETS, KERNEL_VERSION } from '../../toolkit/paper-geology/kernel.mjs';
import { RECIPES, RECIPE_VERSION, generateMaps } from '../../toolkit/materials/recipes.mjs';
import { createRecipeTextures, disposeRecipeTextures, createTriplanarMaterial } from '../../toolkit/materials/triplanar-material.js';
import { GLTFLoader } from '../../../exhibition/vendor/addons/loaders/GLTFLoader.js';

// Study 001 / S5–S6 — Visual Lab.
//
// Same geometry, different material recipes, fixed near / mid / far cameras and
// a single deterministic travel rail for motion checks. The lab owns every GPU
// object it creates and disposes it on regeneration; the kernel stays untouched.
//
// M00 is the untextured control. M01/M02 are reusable recipes from
// toolkit/materials/recipes.mjs mapped triplanar in world space, so the kernel's
// degenerate rim UVs are not used and no geometry is modified. Cavity is an
// adapter-side contact/occlusion proxy (inter-layer gap in vertex colours), a
// separate ablation from the material comparison.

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
  specimen: 'kernel',
  preset: 'terraced',
  seed: DEFAULTS.seed,
  thickness: DEFAULTS.thickness,
  overhang: DEFAULTS.overhang,
  tear: DEFAULTS.tear,
  curl: DEFAULTS.curl,
  relief: DEFAULTS.relief,
  recipe: 'M00',
  mapScale: 1.8,
  mapStrength: 0.9,
  cavity: false,
  shading: 'smooth',
  lighting: 'L0',
  cameraMode: 'near',
  travel: 0,
};

const TARGET = new THREE.Vector3(0, 2.25, 0);
const NEAR = new THREE.Vector3(0, 2.7, 9.6);
const FAR = new THREE.Vector3(0, 4.7, 25);
const CAMS = {
  near: { pos: NEAR.clone(), fov: 40 },
  mid: { pos: new THREE.Vector3(0, 3.5, 15.6), fov: 36 },
  far: { pos: FAR.clone(), fov: 32 },
};

// ------------------------------------------------------------- specimen ----
let group = null;
let specimen = null;
let recipeTextures = null;
let recipeTextureKey = '';
let geometryHash = '';
let glbRoot = null;
let glbLoading = null;
const gltfLoader = new GLTFLoader();

function ensureGlb() {
  if (glbRoot) return Promise.resolve(glbRoot);
  if (!glbLoading) {
    glbLoading = new Promise((resolve, reject) => {
      gltfLoader.load('./paper-specimen.glb', (gltf) => {
        glbRoot = gltf.scene;
        glbRoot.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.receiveShadow = true;
          o.userData.keep = true; // cached E4 asset, not owned by a rebuild
        });
        resolve(glbRoot);
      }, undefined, reject);
    });
  }
  return glbLoading;
}

const TRI_POINT_HASH = (() => {
  const seen = new Map();
  return (specimenData) => {
    // FNV-1a over every position and index; deterministic per kernel output.
    let h1 = 2166136261, h2 = 5381;
    const mix = (v) => {
      h1 ^= v | 0; h1 = Math.imul(h1, 16777619);
      h2 = (h2 * 33 + (v & 0xff)) | 0;
    };
    for (const layer of specimenData.layers) {
      const p = layer.positions;
      for (let i = 0; i < p.length; i++) mix(Math.round(p[i] * 1000));
      const idx = layer.indices;
      for (let i = 0; i < idx.length; i += 7) mix(idx[i]);
    }
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  };
})();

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
  $('thickness-v').textContent = Number(state.thickness).toFixed(2);
}

function ensureTextures() {
  const wanted = RECIPES[state.recipe]?.kind === 'maps' ? `${state.recipe}:${state.seed}` : '';
  if (wanted === recipeTextureKey) return;
  disposeRecipeTextures(recipeTextures);
  recipeTextures = null;
  recipeTextureKey = wanted;
  if (!wanted) return;
  const maps = generateMaps(state.recipe, state.seed, 256);
  recipeTextures = createRecipeTextures(maps);
}

// Contact/occlusion proxy: a top vertex is darkened when the next layer sits
// close above it. Adapter-side signal, not kernel geometry.
function cavityColors(layers) {
  const N = layers[0].topVertexCount;
  return layers.map((layer, l) => {
    const above = l + 1 < layers.length ? layers[l + 1].positions : null;
    const out = new Float32Array(2 * N * 3).fill(1);
    const pos = layer.positions;
    for (let k = 0; k < N; k++) {
      const yTop = pos[k * 3 + 1];
      let occl = 0;
      if (above) {
        const gap = above[(k + N) * 3 + 1] - yTop;
        occl = 1 - Math.min(1, Math.max(0, gap / 0.22));
      }
      const s = 1 - 0.38 * occl;
      out[k * 3] = out[k * 3 + 1] = out[k * 3 + 2] = s;
    }
    return out;
  });
}

function disposeGroup(node) {
  if (!node) return;
  node.traverse((o) => {
    if (o.isMesh && !o.userData.keep) {
      o.geometry?.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) m?.dispose();
    }
  });
  scene.remove(node);
}

function materialFor(color, vertexColors) {
  if (RECIPES[state.recipe]?.kind !== 'maps' || !recipeTextures) {
    return new THREE.MeshStandardMaterial({
      color, roughness: 0.88, metalness: 0,
      flatShading: state.shading === 'flat', side: THREE.DoubleSide, vertexColors,
    });
  }
  return createTriplanarMaterial({
    color,
    textures: recipeTextures,
    mapping: state.mapScale,
    strength: state.mapStrength,
    roughStrength: state.mapStrength,
    bump: 0.25,
    vertexColors,
    flatShading: state.shading === 'flat',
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
  geometryHash = TRI_POINT_HASH(specimen);
  ensureTextures();
  const cavity = state.cavity ? cavityColors(specimen.layers) : null;
  const g = new THREE.Group();
  g.name = 'specimen';
  specimen.layers.forEach((layer, l) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(layer.positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(layer.uvs, 2));
    if (cavity) geo.setAttribute('color', new THREE.BufferAttribute(cavity[l], 3));
    geo.setIndex(new THREE.BufferAttribute(layer.indices, 1));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, materialFor(layer.color, !!cavity));
    mesh.name = layer.id;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  });
  g.userData.specimen = specimen;
  return g;
}

// Explicitly an approximation of the D042 smooth colour bands for the same
// camera/light A/B only; never presented as the diorama itself.
function buildBaseline() {
  const colors = ['#dfa0a8', '#9dbcca', '#cfb083'];
  const g = new THREE.Group();
  g.name = 'specimen';
  ensureTextures();
  colors.forEach((color, i) => {
    const geo = new THREE.BoxGeometry(12, 1.15, 4.6, 1, 1, 1);
    const mesh = new THREE.Mesh(geo, materialFor(color, false));
    mesh.position.set(0, 0.85 + i * 1.25, 0);
    mesh.name = 'baseline-' + i;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  });
  specimen = { version: 'baseline-approx', params: { ...state }, layers: g.children.map((m) => ({ id: m.name })) };
  geometryHash = 'baseline-approx';
  g.userData.specimen = specimen;
  return g;
}

function rebuild(fast = false) {
  disposeGroup(group);
  if (state.specimen === 'blender') {
    group = new THREE.Group();
    group.name = 'specimen';
    scene.add(group);
    specimen = { version: 'blender-glb', params: { ...state }, layers: [] };
    geometryHash = 'blender-glb';
    ensureGlb().then((root) => {
      if (state.specimen !== 'blender' || !group) return;
      group.add(root);
      updateStats();
    }).catch((err) => {
      $('note').textContent = 'GLB 加载失败：' + err.message;
    });
    updateStats();
    return;
  }
  try {
    group = state.specimen === 'baseline' ? buildBaseline() : buildKernel(fast);
    $('note').textContent = 'Study 001 WP02/S5–S6：同几何材质 A/B 与 lab 移动轨；不是正式世界入口。';
  } catch (err) {
    $('note').textContent = '参数无效：' + err.message;
    group = new THREE.Group();
    group.name = 'specimen';
  }
  scene.add(group);
  updateStats();
}

// --------------------------------------------------------------- camera ----
let orbit = { radius: 15.6, theta: 0, phi: 0 };

function applyCamera() {
  const mode = state.cameraMode;
  if (mode === 'orbit') {
    camera.fov = 36;
    camera.position.set(
      TARGET.x + orbit.radius * Math.sin(orbit.theta) * Math.cos(orbit.phi),
      TARGET.y + orbit.radius * Math.sin(orbit.phi),
      TARGET.z + orbit.radius * Math.cos(orbit.theta) * Math.cos(orbit.phi),
    );
    camera.lookAt(TARGET);
  } else if (mode === 'travel') {
    camera.fov = 36;
    camera.position.copy(NEAR).lerp(FAR, state.travel);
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

// S6 — one deterministic rail; W/S move along it, stop anywhere, reverse exactly.
const travelKeys = new Set();
function bindTravelKeys() {
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (state.cameraMode !== 'travel' || !['w', 's', 'arrowup', 'arrowdown'].includes(k)) return;
    e.preventDefault();
    travelKeys.add(k);
  });
  addEventListener('keyup', (e) => travelKeys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => travelKeys.clear());
}

function stepTravel(dt) {
  if (state.cameraMode !== 'travel' || !travelKeys.size) return;
  const dir = (travelKeys.has('w') || travelKeys.has('arrowup') ? 1 : 0)
    - (travelKeys.has('s') || travelKeys.has('arrowdown') ? 1 : 0);
  if (!dir) return;
  state.travel = Math.max(0, Math.min(1, state.travel + dir * dt * 0.45));
  $('travel').value = state.travel.toFixed(3);
  $('travel-v').textContent = state.travel.toFixed(2);
  applyCamera();
}

// ---------------------------------------------------------------- light ----
function applyLight() {
  const L1 = state.lighting === 'L1';
  hemi.intensity = L1 ? 1.28 : 1.0;
  key.intensity = L1 ? 1.05 : 1.6;
  key.position.set(L1 ? -6 : -8, L1 ? 16 : 14, L1 ? 8 : 10);
  fill.intensity = L1 ? 0.6 : 0.35;
  fill.position.set(L1 ? 12 : 10, 7, L1 ? -4 : -6);
  key.shadow.radius = L1 ? 4 : 1;
}

// ------------------------------------------------------------------ hud ----
function fmt(v) { return Number(v).toFixed(2); }

function syncControls() {
  $('specimen').value = state.specimen;
  $('preset').value = state.preset;
  $('seed').value = state.seed;
  $('recipe').value = state.recipe;
  $('map-scale').value = state.mapScale;
  $('map-scale-v').textContent = fmt(state.mapScale);
  $('map-strength').value = state.mapStrength;
  $('map-strength-v').textContent = fmt(state.mapStrength);
  for (const k of ['thickness', 'overhang', 'tear', 'curl', 'relief']) {
    $(k).value = state[k];
    $(k + '-v').textContent = fmt(state[k]);
  }
  $('cavity').setAttribute('aria-pressed', String(state.cavity));
  $('shade').setAttribute('aria-pressed', String(state.shading === 'flat'));
  $('light').setAttribute('aria-pressed', String(state.lighting === 'L1'));
  for (const m of ['near', 'mid', 'far', 'travel', 'orbit']) {
    $('cam-' + m).setAttribute('aria-pressed', String(state.cameraMode === m));
  }
  $('travel').value = state.travel.toFixed(3);
  $('travel-v').textContent = state.travel.toFixed(2);
}

function statsNow() {
  let tris = 0, verts = 0, meshes = 0;
  group?.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    const idx = o.geometry.index;
    tris += idx ? idx.count / 3 : o.geometry.attributes.position.count / 3;
    verts += o.geometry.attributes.position.count;
  });
  const info = renderer.info;
  return {
    layers: meshes,
    triangles: Math.round(tris),
    vertices: verts,
    geometries: info.memory.geometries,
    textures: info.memory.textures,
    calls: info.render.calls,
    fps: Math.round(fps),
    recipe: state.recipe,
    recipeVersion: RECIPE_VERSION,
    geometryHash,
    specimen: specimen?.version ?? null,
  };
}

function updateStats() {
  const s = statsNow();
  $('stats').textContent =
    `recipe ${s.recipe}  ·  layers ${s.layers}  ·  triangles ${s.triangles.toLocaleString()}  ·  vertices ${s.vertices.toLocaleString()}\n` +
    `geometries ${s.geometries}  ·  textures ${s.textures}  ·  calls ${s.calls}  ·  fps ${s.fps}\n` +
    `geometry ${s.geometryHash}`;
}

// ------------------------------------------------------------- controls ----
function bindControls() {
  $('specimen').addEventListener('change', (e) => { state.specimen = e.target.value; rebuild(); });
  $('preset').addEventListener('change', (e) => { applyPreset(e.target.value); syncControls(); rebuild(); });
  $('seed').addEventListener('change', (e) => {
    state.seed = Math.max(0, Math.min(4294967295, Math.floor(Number(e.target.value) || 0)));
    $('seed').value = state.seed;
    rebuild();
  });
  $('recipe').addEventListener('change', (e) => { state.recipe = e.target.value; syncControls(); rebuild(); });
  for (const k of ['map-scale', 'map-strength']) {
    $(k).addEventListener('input', (e) => {
      const key = k === 'map-scale' ? 'mapScale' : 'mapStrength';
      state[key] = Number(e.target.value);
      $(k + '-v').textContent = fmt(state[key]);
      rebuild(true);
    });
    $(k).addEventListener('change', (e) => {
      const key = k === 'map-scale' ? 'mapScale' : 'mapStrength';
      state[key] = Number(e.target.value);
      rebuild(false);
    });
  }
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
  $('cavity').addEventListener('click', () => { state.cavity = !state.cavity; syncControls(); rebuild(); });
  $('shade').addEventListener('click', () => { state.shading = state.shading === 'smooth' ? 'flat' : 'smooth'; syncControls(); rebuild(); });
  $('light').addEventListener('click', () => { state.lighting = state.lighting === 'L0' ? 'L1' : 'L0'; applyLight(); syncControls(); });
  for (const m of ['near', 'mid', 'far', 'travel', 'orbit']) {
    $('cam-' + m).addEventListener('click', () => {
      state.cameraMode = m;
      if (m === 'orbit') orbit = { radius: 15.6, theta: 0, phi: 0 };
      if (m === 'travel' && state.travel === 0) state.travel = 0;
      applyCamera(); syncControls();
    });
  }
  $('travel').addEventListener('input', (e) => {
    state.travel = Number(e.target.value);
    $('travel-v').textContent = state.travel.toFixed(2);
    if (state.cameraMode !== 'travel') { state.cameraMode = 'travel'; syncControls(); }
    applyCamera();
  });
  $('reset').addEventListener('click', () => {
    Object.assign(state, {
      specimen: 'kernel', preset: 'terraced', seed: DEFAULTS.seed,
      thickness: DEFAULTS.thickness, overhang: DEFAULTS.overhang,
      tear: DEFAULTS.tear, curl: DEFAULTS.curl, relief: DEFAULTS.relief,
      recipe: 'M00', mapScale: 1.8, mapStrength: 0.9, cavity: false,
      shading: 'smooth', lighting: 'L0', cameraMode: 'near', travel: 0,
    });
    $('config').style.display = 'none';
    limitThickness(); applyLight(); applyCamera(); syncControls(); rebuild();
  });
  $('export').addEventListener('click', () => {
    const el = $('config');
    if (el.style.display === 'block') { el.style.display = 'none'; return; }
    el.value = JSON.stringify(exportConfig(), null, 2);
    el.style.display = 'block';
    el.focus(); el.select();
  });
}

function exportConfig() {
  return {
    study: '001-paper-geology',
    kernel: KERNEL_VERSION,
    recipeVersion: RECIPE_VERSION,
    specimen: state.specimen,
    params: {
      preset: state.preset, seed: state.seed,
      thickness: state.thickness, overhang: state.overhang,
      tear: state.tear, curl: state.curl, relief: state.relief,
    },
    material: {
      recipe: state.recipe,
      label: RECIPES[state.recipe]?.label ?? '',
      mapScale: state.mapScale,
      mapStrength: state.mapStrength,
      mapping: RECIPES[state.recipe]?.kind === 'maps' ? 'triplanar-world' : 'none',
      textureSource: RECIPES[state.recipe]?.kind === 'maps' ? 'procedural (recipes.mjs)' : null,
      textureSize: RECIPES[state.recipe]?.kind === 'maps' ? 256 : null,
      cavity: state.cavity,
    },
    view: {
      camera: state.cameraMode, travel: state.travel,
      lighting: state.lighting, shading: state.shading,
      near: NEAR.toArray(), far: FAR.toArray(), target: TARGET.toArray(),
    },
    geometryHash,
    actual: specimen?.params ?? null,
    stats: statsNow(),
  };
}

function cameraState() {
  return {
    mode: state.cameraMode,
    position: camera.position.toArray().map((n) => +n.toFixed(3)),
    fov: camera.fov,
    target: TARGET.toArray(),
    travel: state.travel,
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
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  fps = fps ? fps * 0.9 + (1 / Math.max(dt, 1e-4)) * 0.1 : 1 / Math.max(dt, 1e-4);
  frames++;
  stepTravel(dt);
  if (frames % 20 === 0) updateStats();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ----------------------------------------------------------------- init ----
function populateControls() {
  for (const name of Object.keys(PRESETS)) {
    const opt = document.createElement('option');
    opt.value = name; opt.textContent = name;
    $('preset').appendChild(opt);
  }
  for (const recipe of Object.values(RECIPES)) {
    const opt = document.createElement('option');
    opt.value = recipe.id;
    opt.textContent = `${recipe.id} · ${recipe.label}`;
    $('recipe').appendChild(opt);
  }
}

function init() {
  $('version').textContent = KERNEL_VERSION;
  $('recipe-version').textContent = RECIPE_VERSION;
  populateControls();
  applyPreset('terraced');
  bindControls();
  bindOrbit();
  bindTravelKeys();
  applyLight();
  syncControls();
  applyCamera();
  rebuild();
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
}

init();

// Test / inspection surface.
window.paperGeologyLab = {
  KERNEL_VERSION,
  RECIPE_VERSION,
  get state() { return { ...state }; },
  get stats() { return statsNow(); },
  get scene() { return scene; },
  get camera() { return camera; },
  get group() { return group; },
  setPreset(name) { applyPreset(name); syncControls(); rebuild(); },
  setSeed(seed) { state.seed = seed; syncControls(); rebuild(); },
  setSpecimen(kind) { state.specimen = kind; syncControls(); rebuild(); },
  setParam(name, value) { if (name in state) { state[name] = value; if (name === 'thickness') limitThickness(); syncControls(); rebuild(); } },
  setRecipe(id) { state.recipe = id; syncControls(); rebuild(); },
  setCavity(on) { state.cavity = !!on; syncControls(); rebuild(); },
  setShading(mode) { state.shading = mode; syncControls(); rebuild(); },
  setLight(mode) { state.lighting = mode; applyLight(); syncControls(); },
  setCamera(mode) { state.cameraMode = mode; if (mode === 'orbit') orbit = { radius: 15.6, theta: 0, phi: 0 }; applyCamera(); syncControls(); },
  setTravel(t) { state.travel = Math.max(0, Math.min(1, t)); if (state.cameraMode !== 'travel') { state.cameraMode = 'travel'; syncControls(); } applyCamera(); },
  stepTravel,
  cameraState,
  travelKeys,
  exportConfig,
};
