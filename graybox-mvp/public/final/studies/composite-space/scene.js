import * as THREE from '../../../exhibition/vendor/three.module.js';
import { GLTFLoader } from '../../../exhibition/vendor/addons/loaders/GLTFLoader.js';
import { generatePaperGeology, DEFAULTS, PRESETS, KERNEL_VERSION } from '../../toolkit/paper-geology/kernel.mjs';

// Composite Space Lab — config-driven assembly of existing capabilities.
//
// One scene, one light/fog/water/background, objects from a reproducible
// layout.json (procedural paper-geology kernels and/or GLB assets), explicit
// object transforms and anchor-to-anchor connections, fixed cameras and a
// single travel rail with stop/reverse. The layout here is a TEST arrangement,
// not the final composition (ChatGPT WB04 will author that).
//
// Reuses: vendored Three r180, vendored official GLTFLoader, the G01
// paper-geology kernel. No editor, no second engine.

const host = document.querySelector('#stage');
const $ = (id) => document.getElementById(id);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 400);

let layout = null;
let layoutText = '';
const objects = new Map();      // id -> { group, meta }
const anchors = new Map();      // id -> THREE.Object3D (world anchor on the object)
let lines = [];
let lightRig = null;

const travel = { t: 0, keys: new Set() };
let camMode = 'near';
const CAM_KEYS = ['near', 'mid', 'far', 'travel'];

// ---------------------------------------------------------------- helpers --
async function sha256(buffer) {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function fnvGeometry(specimen) {
  let h1 = 2166136261;
  for (const layer of specimen.layers) {
    const p = layer.positions;
    for (let i = 0; i < p.length; i += 31) {
      h1 ^= Math.round(p[i] * 1000) | 0;
      h1 = Math.imul(h1, 16777619);
    }
  }
  return (h1 >>> 0).toString(16).padStart(8, '0');
}

function disposeObject(node) {
  node.traverse((o) => {
    if (o.isMesh) {
      o.geometry?.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) m?.dispose();
    }
  });
}

// ------------------------------------------------------------- object types -
function buildPaperGeology(cfg) {
  const specimen = generatePaperGeology({
    preset: cfg.preset ?? 'terraced',
    seed: cfg.seed ?? DEFAULTS.seed,
    ...(cfg.params || {}),
  });
  const group = new THREE.Group();
  group.name = cfg.id;
  for (const layer of specimen.layers) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(layer.positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(layer.uvs, 2));
    geo.setIndex(new THREE.BufferAttribute(layer.indices, 1));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: layer.color, roughness: 0.88, metalness: 0, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = layer.id;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  const b = specimen.bounds;
  return {
    group,
    meta: {
      type: 'paper-geology',
      kernel: KERNEL_VERSION,
      preset: specimen.params.preset,
      seed: specimen.params.seed,
      geometryHash: fnvGeometry(specimen),
      triangles: specimen.stats.triangles,
      bounds: b,
    },
    anchor: new THREE.Vector3((b.min[0] + b.max[0]) / 2, b.max[1], (b.min[2] + b.max[2]) / 2),
    anchorHeight: b.max[1],
  };
}

async function buildGlb(cfg) {
  const res = await fetch(cfg.src);
  const buf = await res.arrayBuffer();
  const hash = await sha256(buf);
  const loader = new GLTFLoader();
  const gltf = await new Promise((resolve, reject) => loader.parse(buf, '', resolve, reject));
  const group = gltf.scene;
  group.name = cfg.id;
  group.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
  });
  const box = new THREE.Box3().setFromObject(group);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  return {
    group,
    meta: {
      type: 'glb',
      src: cfg.src,
      assetSha256: hash,
      bytes: buf.byteLength,
      triangles: (() => {
        let t = 0;
        group.traverse((o) => { if (o.isMesh && o.geometry.index) t += o.geometry.index.count / 3; });
        return t;
      })(),
      bounds: { min: box.min.toArray(), max: box.max.toArray() },
    },
    anchor: new THREE.Vector3(center.x, box.max.y, center.z),
    anchorHeight: size.y,
  };
}

// ---------------------------------------------------------------- assembly --
function clearScene() {
  for (const { group } of objects.values()) { scene.remove(group); disposeObject(group); }
  objects.clear();
  anchors.clear();
  for (const l of lines) { scene.remove(l); l.geometry?.dispose(); l.material?.dispose(); }
  lines = [];
  if (lightRig) {
    for (const l of lightRig) scene.remove(l);
    lightRig = null;
  }
  // keep only the water/floor? rebuild everything from layout
  while (scene.children.length) scene.remove(scene.children[0]);
}

async function applyLayout(cfg) {
  clearScene();
  layout = cfg;
  scene.background = new THREE.Color(cfg.background);
  scene.fog = new THREE.Fog(cfg.fog.color, cfg.fog.near, cfg.fog.far);

  const hemi = new THREE.HemisphereLight(cfg.light.hemi.sky, cfg.light.hemi.ground, cfg.light.hemi.intensity);
  const key = new THREE.DirectionalLight(cfg.light.key.color, cfg.light.key.intensity);
  key.position.set(...cfg.light.key.position);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -18, right: 18, top: 16, bottom: -10, near: 1, far: 60 });
  key.shadow.bias = -0.0007;
  const fill = new THREE.DirectionalLight(cfg.light.fill.color, cfg.light.fill.intensity);
  fill.position.set(...cfg.light.fill.position);
  lightRig = [hemi, key, fill];
  scene.add(hemi, key, fill, key.target);

  if (cfg.floor) {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      new THREE.MeshStandardMaterial({ color: cfg.floor.color, roughness: 1 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = cfg.floor.y;
    floor.receiveShadow = true;
    scene.add(floor);
  }
  if (cfg.water) {
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(cfg.water.size, cfg.water.size),
      new THREE.MeshStandardMaterial({
        color: cfg.water.color, roughness: 0.16, metalness: 0.25,
        transparent: true, opacity: cfg.water.opacity,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = cfg.water.level;
    water.receiveShadow = true;
    water.name = 'water';
    scene.add(water);
  }

  for (const objCfg of cfg.objects) {
    const built = objCfg.type === 'glb' ? await buildGlb(objCfg) : buildPaperGeology(objCfg);
    const { group } = built;
    group.position.set(...(objCfg.position || [0, 0, 0]));
    group.rotation.set(...(objCfg.rotation || [0, 0, 0]));
    group.scale.setScalar(objCfg.scale ?? 1);
    scene.add(group);
    objects.set(objCfg.id, built);
    const anchor = new THREE.Object3D();
    anchor.position.copy(built.anchor);
    group.add(anchor);
    anchors.set(objCfg.id, anchor);
  }

  for (const conn of cfg.connections || []) {
    const a = anchors.get(conn.from);
    const b = anchors.get(conn.to);
    if (!a || !b) continue;
    a.updateWorldMatrix(true, false);
    b.updateWorldMatrix(true, false);
    const geo = new THREE.BufferGeometry().setFromPoints([
      a.getWorldPosition(new THREE.Vector3()),
      b.getWorldPosition(new THREE.Vector3()),
    ]);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: conn.color || '#7a7468' }));
    line.name = 'connection-' + conn.id;
    scene.add(line);
    lines.push(line);
  }

  camMode = 'near';
  travel.t = 0;
  applyCamera();
  updateStats();
}

// ---------------------------------------------------------------- cameras --
function cameraPose(mode) {
  if (mode === 'travel') {
    const a = new THREE.Vector3(...layout.travel.from);
    const b = new THREE.Vector3(...layout.travel.to);
    return { position: a.lerp(b, travel.t), target: new THREE.Vector3(...layout.travel.target), fov: 40 };
  }
  const c = layout.cameras[mode];
  return { position: new THREE.Vector3(...c.position), target: new THREE.Vector3(...c.target), fov: c.fov };
}

function applyCamera() {
  const pose = cameraPose(camMode);
  camera.position.copy(pose.position);
  camera.fov = pose.fov;
  camera.lookAt(pose.target);
  camera.updateProjectionMatrix();
  syncHud();
}

function bindTravelKeys() {
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (!['w', 's', 'arrowup', 'arrowdown'].includes(k)) return;
    if (camMode !== 'travel') return;
    e.preventDefault();
    travel.keys.add(k);
  });
  addEventListener('keyup', (e) => travel.keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => travel.keys.clear());
}

function stepTravel(dt) {
  if (camMode !== 'travel' || !travel.keys.size) return;
  const dir = (travel.keys.has('w') || travel.keys.has('arrowup') ? 1 : 0)
    - (travel.keys.has('s') || travel.keys.has('arrowdown') ? 1 : 0);
  if (!dir) return;
  travel.t = Math.max(0, Math.min(1, travel.t + dir * dt * 0.5));
  applyCamera();
}

// -------------------------------------------------------------------- hud --
function syncHud() {
  for (const m of CAM_KEYS) $('cam-' + m)?.setAttribute('aria-pressed', String(camMode === m));
  $('travel') && ($('travel').value = travel.t.toFixed(3));
  $('travel-v') && ($('travel-v').textContent = travel.t.toFixed(2));
}

function statsNow() {
  let tris = 0, meshes = 0, geoms = 0;
  scene.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    if (o.geometry) {
      geoms++;
      tris += o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3;
    }
  });
  return {
    objects: objects.size,
    meshes,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    calls: renderer.info.render.calls,
    plannedTriangles: Math.round(tris),
    fps: Math.round(fps),
    layoutHash: layout ? layout.layoutVersion : null,
    camera: { mode: camMode, position: camera.position.toArray().map((n) => +n.toFixed(3)), fov: camera.fov, travel: travel.t },
  };
}

function updateStats() {
  const s = statsNow();
  const lines = [
    `layout ${s.layoutHash} · objects ${s.objects} · meshes ${s.meshes}`,
    `triangles ${s.plannedTriangles.toLocaleString()} · calls ${s.calls} · geometries ${s.geometries} · textures ${s.textures}`,
    `camera ${s.camera.mode} · t ${s.camera.travel.toFixed(2)} · fps ${s.fps}`,
  ];
  if ($('stats')) $('stats').textContent = lines.join('\n');
}

// ------------------------------------------------------------------- boot --
let last = performance.now();
let fps = 0;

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
  stepTravel(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

async function boot() {
  const url = new URLSearchParams(location.search).get('layout') || './layout.json';
  const res = await fetch(url);
  layoutText = await res.text();
  await applyLayout(JSON.parse(layoutText));
  bindTravelKeys();
  for (const m of CAM_KEYS) {
    $('cam-' + m)?.addEventListener('click', () => { camMode = m; applyCamera(); });
  }
  $('travel')?.addEventListener('input', (e) => {
    travel.t = Number(e.target.value);
    camMode = 'travel';
    applyCamera();
  });
  $('export')?.addEventListener('click', () => {
    const el = $('config');
    if (el.style.display === 'block') { el.style.display = 'none'; return; }
    el.value = JSON.stringify(exportConfig(), null, 2);
    el.style.display = 'block';
    el.focus(); el.select();
  });
  $('reload')?.addEventListener('click', () => boot());
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
}

async function exportConfig() {
  const objectMeta = {};
  for (const [id, o] of objects) objectMeta[id] = o.meta;
  const bytes = new TextEncoder().encode(layoutText);
  return {
    study: 'composite-space',
    layoutVersion: layout.layoutVersion,
    layoutSha256: await sha256(bytes),
    kernel: KERNEL_VERSION,
    layout,
    objects: objectMeta,
    stats: statsNow(),
  };
}

boot();

// Test / integration surface.
window.compositeSpace = {
  get layout() { return layout; },
  get layoutSha256() { return sha256(new TextEncoder().encode(layoutText)); },
  get stats() { return statsNow(); },
  get scene() { return scene; },
  get camera() { return camera; },
  get objects() { return [...objects.entries()].map(([id, o]) => ({ id, meta: o.meta })); },
  setCamera(mode) { camMode = mode; applyCamera(); },
  setTravel(t) { travel.t = Math.max(0, Math.min(1, t)); camMode = 'travel'; applyCamera(); },
  stepTravel,
  travelKeys: travel.keys,
  exportConfig,
  sha256,
};
