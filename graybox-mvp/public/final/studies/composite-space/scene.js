import * as THREE from '../../../exhibition/vendor/three.module.js';
import { GLTFLoader } from '../../../exhibition/vendor/addons/loaders/GLTFLoader.js';
import { generatePaperGeology, DEFAULTS, PRESETS, KERNEL_VERSION } from '../../toolkit/paper-geology/kernel.mjs';

// Composite Space Lab — config-driven assembly of existing capabilities.
//
// D1 stabilisation: one-time UI/RAF ownership, awaited config export, atomic
// reload that keeps the old scene on failure, explicit named local anchors
// resolved through the full object matrix, connection validity with distance
// logging, complete resource disposal, a single continuous W/S travel trip with
// rail clearance sampling, full SHA-256 geometry identity and actual frame
// intervals separate from the clamped simulation step.
//
// This is a TEST arrangement, not the final composition (ChatGPT WB04 authors
// that). Reuses vendored Three r180, vendored official GLTFLoader and the G01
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

// ------------------------------------------------------------- ownership ---
// Everything the lab creates on scene is tracked here and disposed exactly once.
let owned = null; // { root, objects: Map, connections: [], geoms:Set, mats:Set, texs:Set }

function freshOwned() {
  return {
    root: new THREE.Group(),
    objects: new Map(),      // id -> { cfg, group, meta, anchors: Map<id, Object3D>, synthetic: boolean }
    connections: [],         // { def, line, fromVec, toVec, distance, source }
    geoms: new Set(), mats: new Set(), texs: new Set(), lightShadows: new Set(), lights: [],
  };
}

function disposeOwned(o) {
  if (!o) return;
  for (const g of o.geoms) g?.dispose?.();
  for (const m of o.mats) m?.dispose?.();
  for (const t of o.texs) t?.dispose?.();
  for (const sh of o.lightShadows) sh?.dispose?.();
  for (const l of o.lights) l?.shadow?.map?.dispose?.();
  o.geoms.clear(); o.mats.clear(); o.texs.clear(); o.lightShadows.clear(); o.lights = [];
  o.root.removeFromParent();
  o.objects.clear();
  o.connections = [];
}

function trackMesh(o, mesh) {
  if (!mesh) return;
  if (mesh.geometry) o.geoms.add(mesh.geometry);
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of mats) {
    if (!m) continue;
    o.mats.add(m);
    for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
      const t = m[key];
      if (t && t.isTexture) o.texs.add(t);
    }
  }
}

// ---------------------------------------------------------------- helpers --
async function sha256(buffer) {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function setStatus(text, isError = false) {
  const el = $('status');
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('error', isError);
}

// ------------------------------------------------------------- one-time UI -
let uiBound = false;
let rafId = 0;

function bindUiOnce() {
  if (uiBound) return;
  uiBound = true;
  for (const m of ['near', 'mid', 'far', 'travel']) {
    $('cam-' + m)?.addEventListener('click', () => { camMode = m; applyCamera(); });
  }
  $('travel')?.addEventListener('input', (e) => {
    travel.t = Number(e.target.value);
    camMode = 'travel';
    applyCamera();
  });
  $('export')?.addEventListener('click', async () => {
    const el = $('config');
    if (el.style.display === 'block') { el.style.display = 'none'; return; }
    try {
      const cfg = await exportConfig();
      el.value = JSON.stringify(cfg, null, 2);
      el.style.display = 'block';
      el.focus(); el.select();
      setStatus('config exported · layout ' + (cfg.layoutSha256 || '').slice(0, 12));
    } catch (err) {
      setStatus('export failed: ' + err.message, true);
    }
  });
  $('reload')?.addEventListener('click', () => { reloadLayout().catch((e) => setStatus('reload failed: ' + e.message, true)); });
  addEventListener('resize', resize);
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (!['w', 's', 'arrowup', 'arrowdown'].includes(k)) return;
    if (camMode !== 'travel') return;
    e.preventDefault();
    travel.keys.add(k);
  });
  addEventListener('keyup', (e) => travel.keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => travel.keys.clear());
  resize();
  startLoop();
}

function startLoop() {
  if (rafId) return;
  const loop = (now) => {
    const elapsed = now - last;
    last = now;
    if (elapsed > 0 && elapsed < 2000) {
      frameIntervals.push(elapsed);
      if (frameIntervals.length > 120) frameIntervals.shift();
    }
    const dt = Math.min(0.05, Math.max(0, elapsed / 1000));
    stepTravel(dt);
    renderer.render(scene, camera);
    frames++;
    if (frames % 10 === 0) updateStats();
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ state --
let layout = null;
let layoutText = '';
let layoutUrl = null;
let lastGood = null;
let loadToken = 0;
let camMode = 'near';
const travel = { t: 0, keys: new Set() };
let last = performance.now();
let frames = 0;
let frameIntervals = [];
let errorLog = [];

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
  if (!layout) return;
  const pose = cameraPose(camMode);
  camera.position.copy(pose.position);
  camera.fov = pose.fov;
  camera.lookAt(pose.target);
  camera.updateProjectionMatrix();
  syncHud();
}

function syncHud() {
  for (const m of ['near', 'mid', 'far', 'travel']) $('cam-' + m)?.setAttribute('aria-pressed', String(camMode === m));
  if ($('travel')) $('travel').value = travel.t.toFixed(3);
  if ($('travel-v')) $('travel-v').textContent = travel.t.toFixed(2);
}

function stepTravel(dt) {
  if (camMode !== 'travel' || !travel.keys.size || !layout) return;
  const dir = (travel.keys.has('w') || travel.keys.has('arrowup') ? 1 : 0)
    - (travel.keys.has('s') || travel.keys.has('arrowdown') ? 1 : 0);
  if (!dir) return;
  travel.t = Math.max(0, Math.min(1, travel.t + dir * dt * 0.5));
  applyCamera();
}

// ---------------------------------------------------------------- builders -
async function buildPaperGeology(cfg) {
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
    const mat = new THREE.MeshStandardMaterial({ color: layer.color, roughness: 0.88, metalness: 0, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = layer.id;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  // Full geometry identity: every position and index byte, not a sample.
  let bytes = 0;
  for (const l of specimen.layers) bytes += l.positions.byteLength + l.indices.byteLength;
  const buf = new Uint8Array(bytes);
  let off = 0;
  for (const l of specimen.layers) {
    buf.set(new Uint8Array(l.positions.buffer, l.positions.byteOffset, l.positions.byteLength), off); off += l.positions.byteLength;
    buf.set(new Uint8Array(l.indices.buffer, l.indices.byteOffset, l.indices.byteLength), off); off += l.indices.byteLength;
  }
  const geometrySha256 = await sha256(buf.buffer);
  const b = specimen.bounds;
  return {
    group,
    meta: {
      type: 'paper-geology', kernel: KERNEL_VERSION,
      preset: specimen.params.preset, seed: specimen.params.seed,
      params: specimen.params,
      geometrySha256, geometryBytes: bytes,
      triangles: specimen.stats.triangles,
      bounds: { min: b.min, max: b.max },
    },
    syntheticAnchorLocal: new THREE.Vector3((b.min[0] + b.max[0]) / 2, b.max[1], (b.min[2] + b.max[2]) / 2),
  };
}

async function buildGlb(cfg, baseUrl) {
  const url = new URL(cfg.src, baseUrl);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GLB ${cfg.src}: HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  const hash = await sha256(buf);
  if (cfg.sha256 && cfg.sha256 !== hash) throw new Error(`GLB ${cfg.src}: hash mismatch (expected ${cfg.sha256.slice(0, 12)}, got ${hash.slice(0, 12)})`);
  const loader = new GLTFLoader();
  const gltf = await new Promise((resolve, reject) => loader.parse(buf, '', resolve, reject));
  const group = gltf.scene;
  group.name = cfg.id;
  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const box = new THREE.Box3().setFromObject(group);
  return {
    group,
    meta: {
      type: 'glb', src: String(url),
      assetSha256: hash, bytes: buf.byteLength,
      triangles: (() => { let t = 0; group.traverse((o) => { if (o.isMesh && o.geometry.index) t += o.geometry.index.count / 3; }); return t; })(),
      bounds: { min: box.min.toArray(), max: box.max.toArray() },
    },
    syntheticAnchorLocal: new THREE.Vector3(
      (box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2,
    ),
  };
}

const OBJECT_BUILDERS = {
  'paper-geology': (cfg) => buildPaperGeology(cfg),
  glb: (cfg, baseUrl) => buildGlb(cfg, baseUrl),
};

// ---------------------------------------------------------------- anchors --
function mountAnchors(o, id, entry, cfg) {
  const anchors = new Map();
  const declared = cfg.anchors && typeof cfg.anchors === 'object' ? cfg.anchors : null;
  if (declared) {
    for (const [anchorId, def] of Object.entries(declared)) {
      if (anchors.has(anchorId)) { o.errorLog.push(`duplicate anchor ${id}/${anchorId}`); continue; }
      const p = def?.position;
      if (!Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite)) {
        o.errorLog.push(`invalid anchor position ${id}/${anchorId}`);
        continue;
      }
      const obj = new THREE.Object3D();
      obj.position.set(p[0], p[1], p[2]);
      obj.name = `${id}/${anchorId}`;
      entry.group.add(obj);
      anchors.set(anchorId, { obj, def: { kind: def.kind ?? 'tie', source: def.source ?? 'authored', version: def.version ?? null }, synthetic: false });
    }
  }
  // Synthetic top-center anchor, always available and clearly marked.
  const syn = new THREE.Object3D();
  syn.position.copy(entry.syntheticAnchorLocal);
  syn.name = `${id}/__synthetic_top`;
  entry.group.add(syn);
  if (!anchors.has('top')) {
    anchors.set('top', { obj: syn, def: { kind: 'synthetic', source: 'synthetic', version: null }, synthetic: true });
  }
  return anchors;
}

function resolveAnchorRef(o, ref) {
  // {object, anchor} preferred; a bare string id means the synthetic top anchor.
  if (typeof ref === 'string') {
    const entry = o.objects.get(ref);
    if (!entry) return { error: `unknown object ${ref}` };
    const a = entry.anchors.get('top');
    if (!a) return { error: `no synthetic anchor on ${ref}` };
    return { objectId: ref, anchorId: 'top', anchor: a, synthetic: true };
  }
  if (!ref || typeof ref !== 'object') return { error: 'connection endpoint is not an object reference' };
  const entry = o.objects.get(ref.object);
  if (!entry) return { error: `unknown object ${ref.object}` };
  const a = entry.anchors.get(ref.anchor);
  if (!a) return { error: `unknown anchor ${ref.object}/${ref.anchor}` };
  return { objectId: ref.object, anchorId: ref.anchor, anchor: a, synthetic: a.synthetic };
}

function anchorWorld(o, objectId, anchorId) {
  const entry = o.objects.get(objectId);
  const a = entry?.anchors.get(anchorId);
  if (!a) return null;
  a.obj.updateWorldMatrix(true, false);
  return a.obj.getWorldPosition(new THREE.Vector3());
}

function buildConnection(o, def) {
  const from = resolveAnchorRef(o, def.from);
  const to = resolveAnchorRef(o, def.to);
  if (from.error || to.error) {
    o.errorLog.push(`connection ${def.id}: ${from.error || to.error}`);
    return null;
  }
  const a = anchorWorld(o, from.objectId, from.anchorId);
  const b = anchorWorld(o, to.objectId, to.anchorId);
  const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
  const mat = new THREE.LineBasicMaterial({ color: def.color || '#7a7468' });
  const line = new THREE.Line(geo, mat);
  line.name = 'connection-' + def.id;
  const distance = a.distanceTo(b);
  const source = from.synthetic || to.synthetic ? 'synthetic' : (def.source || 'authored');
  const rec = { def, line, from, to, distance, source };
  o.geoms.add(geo); o.mats.add(mat);
  return rec;
}

function refreshConnections(o) {
  for (const c of o.connections) {
    const a = anchorWorld(o, c.from.objectId, c.from.anchorId);
    const b = anchorWorld(o, c.to.objectId, c.to.anchorId);
    c.line.geometry.setFromPoints([a, b]);
    c.distance = a.distanceTo(b);
  }
}

// -------------------------------------------------------------- lifecycle --
async function stageLayout(cfg, text, baseUrl) {
  const o = freshOwned();
  o.errorLog = [];
  if (!Array.isArray(cfg.objects)) throw new Error('layout.objects must be an array');
  const seen = new Set();
  for (const objCfg of cfg.objects) {
    if (!objCfg || typeof objCfg.id !== 'string') throw new Error('layout object without string id');
    if (seen.has(objCfg.id)) { o.errorLog.push(`duplicate object id ${objCfg.id}`); continue; }
    seen.add(objCfg.id);
    const builder = OBJECT_BUILDERS[objCfg.type];
    if (!builder) { o.errorLog.push(`unsupported object type ${objCfg.type} (${objCfg.id})`); continue; }
    const built = await builder(objCfg, baseUrl);
    built.group.position.set(...(objCfg.position || [0, 0, 0]));
    built.group.rotation.set(...(objCfg.rotation || [0, 0, 0]));
    built.group.scale.setScalar(objCfg.scale ?? 1);
    const entry = { cfg: objCfg, group: built.group, meta: built.meta, syntheticAnchorLocal: built.syntheticAnchorLocal };
    entry.anchors = mountAnchors(o, objCfg.id, entry, objCfg);
    built.group.traverse((mesh) => { if (mesh.isMesh) trackMesh(o, mesh); });
    o.objects.set(objCfg.id, entry);
    o.root.add(built.group);
  }
  for (const conn of cfg.connections || []) {
    const rec = buildConnection(o, conn);
    if (rec) o.connections.push(rec);
  }
  o.root.updateWorldMatrix(true, true);
  return { owned: o, text, cfg };
}

function mountStaged(staged) {
  disposeOwned(owned);
  owned = staged.owned;
  layout = staged.cfg;
  layoutText = staged.text;
  errorLog = owned.errorLog.slice();
  scene.add(owned.root);

  scene.background = new THREE.Color(layout.background);
  scene.fog = new THREE.Fog(layout.fog.color, layout.fog.near, layout.fog.far);
  // lights
  const hemi = new THREE.HemisphereLight(layout.light.hemi.sky, layout.light.hemi.ground, layout.light.hemi.intensity);
  const key = new THREE.DirectionalLight(layout.light.key.color, layout.light.key.intensity);
  key.position.set(...layout.light.key.position);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -18, right: 18, top: 16, bottom: -10, near: 1, far: 60 });
  key.shadow.bias = -0.0007;
  const fill = new THREE.DirectionalLight(layout.light.fill.color, layout.light.fill.intensity);
  fill.position.set(...layout.light.fill.position);
  for (const light of [hemi, key, fill]) { owned.root.add(light); owned.lights.push(light); }
  owned.lightShadows.add(key.shadow.map); // may be null until first render; guarded in dispose
  owned.root.add(key.target);
  // floor + water
  if (layout.floor) {
    const geo = new THREE.PlaneGeometry(160, 160);
    const mat = new THREE.MeshStandardMaterial({ color: layout.floor.color, roughness: 1 });
    const floor = new THREE.Mesh(geo, mat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = layout.floor.y;
    floor.receiveShadow = true;
    owned.root.add(floor);
    owned.geoms.add(geo); owned.mats.add(mat);
  }
  if (layout.water) {
    const geo = new THREE.PlaneGeometry(layout.water.size, layout.water.size);
    const mat = new THREE.MeshStandardMaterial({
      color: layout.water.color, roughness: 0.16, metalness: 0.25,
      transparent: true, opacity: layout.water.opacity,
    });
    const water = new THREE.Mesh(geo, mat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = layout.water.level;
    water.receiveShadow = true;
    water.name = 'water';
    owned.root.add(water);
    owned.geoms.add(geo); owned.mats.add(mat);
  }

  travel.t = 0;
  travel.keys.clear();
  camMode = 'near';
  applyCamera();
  updateStats();
  const errs = errorLog.length ? ` · ${errorLog.length} layout issue(s)` : '';
  setStatus(`layout ${layout.layoutVersion} · ${owned.objects.size} objects · ${owned.connections.length} connections${errs}`, errorLog.length > 0);
}

function disposeScene() {
  disposeOwned(owned);
  owned = null;
  while (scene.children.length) scene.remove(scene.children[0]);
}

async function loadLayout(url) {
  const token = ++loadToken;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`layout ${url}: HTTP ${res.status}`);
  const text = await res.text();
  const cfg = JSON.parse(text);
  const staged = await stageLayout(cfg, text, new URL(url, location.href));
  if (token !== loadToken) return; // superseded by a newer reload
  mountStaged(staged);
  lastGood = staged;
}

async function reloadLayout() {
  const url = layoutUrl || './layout.json';
  try {
    await loadLayout(url);
    setStatus(`reloaded ${url}`);
  } catch (err) {
    setStatus('reload failed: ' + err.message, true);
    if (lastGood) {
      // keep the previous scene usable
      mountStaged(lastGood);
      setStatus('reload failed; previous layout kept (' + err.message + ')', true);
    }
  }
}

// ------------------------------------------------------------------ stats --
function statsNow() {
  let meshes = 0, plannedTriangles = 0;
  owned?.root.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    plannedTriangles += o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3;
  });
  const intervals = frameIntervals.slice(-60);
  const mean = intervals.length ? intervals.reduce((a, b) => a + b, 0) / intervals.length : 0;
  const sorted = intervals.slice().sort((a, b) => a - b);
  const p95 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : 0;
  return {
    objects: owned?.objects.size ?? 0,
    connections: owned?.connections.length ?? 0,
    meshes,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    calls: renderer.info.render.calls,
    plannedTriangles: Math.round(plannedTriangles),
    fps: mean > 0 ? +(1000 / mean).toFixed(1) : null,
    frameTiming: { samples: intervals.length, meanMs: +mean.toFixed(2), p95Ms: +p95.toFixed(2) },
    layoutVersion: layout?.layoutVersion ?? null,
    errors: errorLog.slice(),
    camera: { mode: camMode, position: camera.position.toArray().map((n) => +n.toFixed(3)), fov: camera.fov, travel: travel.t },
  };
}

function updateStats() {
  if (!$('stats')) return;
  const s = statsNow();
  const pad = (v) => (v === null || v === undefined ? '—' : v);
  $('stats').textContent = [
    `layout ${pad(s.layoutVersion)} · objects ${pad(s.objects)} · connections ${pad(s.connections)} · meshes ${pad(s.meshes)}`,
    `triangles ${pad(s.plannedTriangles?.toLocaleString?.() ?? s.plannedTriangles)} · calls ${pad(s.calls)} · geometries ${pad(s.geometries)} · textures ${pad(s.textures)}`,
    `camera ${s.camera.mode} · t ${s.camera.travel.toFixed(2)} · fps ${pad(s.fps)} (${pad(s.frameTiming.meanMs)} ms mean)`,
  ].join('\n');
}

// --------------------------------------------------------------- clearance -
function railClearance() {
  if (!layout) return null;
  const a = new THREE.Vector3(...layout.travel.from);
  const b = new THREE.Vector3(...layout.travel.to);
  const target = new THREE.Vector3(...layout.travel.target);
  const obstacles = [];
  for (const [id, entry] of owned.objects) {
    const box = new THREE.Box3().setFromObject(entry.group);
    obstacles.push({ id, box });
  }
  let min = Infinity, at = 0;
  const samples = 60;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = a.clone().lerp(b, t);
    // ground/water plane
    const planeY = layout.water ? layout.water.level : (layout.floor ? layout.floor.y : 0);
    const dy = Math.abs(p.y - planeY);
    if (dy < min) { min = dy; at = t; }
    for (const o of obstacles) {
      const d = o.box.distanceToPoint(p);
      if (d < min) { min = d; at = t; }
    }
  }
  return { min: +min.toFixed(3), at: +at.toFixed(3), samples: samples + 1, approximation: 'AABB-to-point distance over 61 rail samples; not a swept-volume proof' };
}

// ---------------------------------------------------------------- exports --
async function exportConfig() {
  const layoutBytes = new TextEncoder().encode(layoutText);
  const objects = {};
  for (const [id, entry] of owned?.objects || []) {
    const anchors = {};
    for (const [aid, a] of entry.anchors) {
      anchors[aid] = { local: a.obj.position.toArray().map((n) => +n.toFixed(4)), synthetic: a.synthetic, kind: a.def.kind, source: a.def.source };
    }
    objects[id] = { meta: entry.meta, anchors };
  }
  const conns = (owned?.connections || []).map((c) => ({
    id: c.def.id, from: c.from, to: c.to, kind: c.def.kind || 'tie', source: c.source,
    distance: +c.distance.toFixed(4),
    fromWorld: c.line.geometry.attributes.position.getX(0) !== undefined
      ? [0, 1].map((i) => +c.line.geometry.attributes.position.getX(i).toFixed(3))
      : null,
  }));
  return {
    study: 'composite-space',
    layoutVersion: layout?.layoutVersion ?? null,
    layoutSha256: await sha256(layoutBytes),
    kernel: KERNEL_VERSION,
    view: { camera: camMode, travel: travel.t, viewport: [renderer.domElement.width, renderer.domElement.height] },
    layout,
    objects,
    connections: conns,
    errors: errorLog,
    stats: statsNow(),
    railClearance: railClearance(),
  };
}

// ------------------------------------------------------------------- boot --
async function boot() {
  const url = new URLSearchParams(location.search).get('layout') || './layout.json';
  layoutUrl = url;
  bindUiOnce();
  try {
    await loadLayout(url);
  } catch (err) {
    setStatus('initial layout failed: ' + err.message, true);
  }
  resize();
}

function resize() {
  const w = host.clientWidth || innerWidth;
  const h = host.clientHeight || innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

boot();

// Test / integration surface.
window.compositeSpace = {
  get layout() { return layout; },
  get layoutSha256() { return sha256(new TextEncoder().encode(layoutText)); },
  get stats() { return statsNow(); },
  get scene() { return scene; },
  get camera() { return camera; },
  get objects() { return [...(owned?.objects || [])].map(([id, o]) => ({ id, meta: o.meta, anchors: [...o.anchors.keys()] })); },
  get connections() { return (owned?.connections || []).map((c) => ({ id: c.def.id, distance: +c.distance.toFixed(4), source: c.source, from: c.from, to: c.to })); },
  get errors() { return errorLog.slice(); },
  setCamera(mode) { camMode = mode; applyCamera(); },
  setTravel(t) { travel.t = Math.max(0, Math.min(1, t)); camMode = 'travel'; applyCamera(); },
  stepTravel,
  get travelKeys() { return travel.keys; },
  anchorWorld(objectId, anchorId) { const v = owned ? anchorWorld(owned, objectId, anchorId) : null; return v ? v.toArray() : null; },
  setObjectTransform(id, transform) {
    const entry = owned?.objects.get(id);
    if (!entry) return false;
    if (transform.position) entry.group.position.set(...transform.position);
    if (transform.rotation) entry.group.rotation.set(...transform.rotation);
    if (transform.scale !== undefined) entry.group.scale.setScalar(transform.scale);
    entry.group.updateWorldMatrix(true, true);
    refreshConnections(owned);
    updateStats();
    return true;
  },
  railClearance,
  reload: () => reloadLayout(),
  exportConfig,
  sha256,
};
