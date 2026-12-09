import * as THREE from '../../../exhibition/vendor/three.module.js';
import {
  generateAssembly, exportAnchors, PRESETS, DEFAULTS, MATERIALS, KERNEL_VERSION,
  PRESET_INFO, PRESET_LABELS, PARAM_DOMAINS,
} from '../../toolkit/assembly/kernel.mjs';
import { createRecipeTextures, createTriplanarMaterial } from '../../toolkit/materials/triplanar-material.js';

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

// ------------------------------------------------------- surface / material --
// Deterministic, tileable procedural maps generated here (no external assets,
// no new dependencies): macro/meso variation for painted steel, cast concrete
// and the white pipe coat. The shared triplanar adapter from
// toolkit/materials is imported read-only for world-space mapping, so no UVs
// are needed and texel density stays consistent across part sizes.
//
// Variation is deliberately low-contrast: pale, paper-like surfaces with quiet
// large-scale tone shifts and a little tooth, not uniform noise. Localised wear
// (joints / edges / ground contact) is NOT in these maps; it is baked as
// per-vertex colour in the structure builder below.
const MAP_PERIOD = 8;
function mapHash(seed, x, y) {
  let n = (seed ^ Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca6b)) | 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function tileNoise(seed, u, v, fx, fy) {
  const x = u * fx, y = v * fy;
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const wrap = (i) => ((i % MAP_PERIOD) + MAP_PERIOD) % MAP_PERIOD;
  const x0 = wrap(xi), y0 = wrap(yi), x1 = wrap(xi + 1), y1 = wrap(yi + 1);
  const su = xf * xf * (3 - 2 * xf), sv = yf * yf * (3 - 2 * yf);
  const h = (a, b) => mapHash(seed, a, b);
  return (h(x0, y0) * (1 - su) + h(x1, y0) * su) * (1 - sv) + (h(x0, y1) * (1 - su) + h(x1, y1) * su) * sv;
}
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
function makeFamilyMaps(family, seed, size = 256) {
  const color = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const height = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      let c, r, h, warm;
      if (family === 'steel') {
        // painted steel: broad paint patches, roller/brush striation, light tooth
        const macro = 0.55 * tileNoise(seed + 1, u, v, 3, 3) + 0.3 * tileNoise(seed + 2, u, v, 6, 6) + 0.15 * tileNoise(seed + 3, u, v, 11, 11);
        const brush = tileNoise(seed + 4, u, v, 5, 34);
        const tooth = tileNoise(seed + 5, u, v, 64, 64);
        warm = macro - 0.5;
        c = 0.9 + 0.07 * macro + 0.025 * tooth + 0.02 * brush;
        r = 0.4 + 0.22 * brush + 0.1 * tooth;
        h = 0.35 + 0.4 * tooth + 0.25 * brush;
      } else if (family === 'concrete') {
        // cast concrete: formwork mottling, aggregate, occasional pinholes
        const macro = 0.55 * tileNoise(seed + 11, u, v, 3, 3) + 0.3 * tileNoise(seed + 12, u, v, 7, 7) + 0.15 * tileNoise(seed + 13, u, v, 13, 13);
        const agg = tileNoise(seed + 14, u, v, 40, 40);
        const pin = tileNoise(seed + 15, u, v, 96, 96);
        warm = macro - 0.5;
        c = 0.88 + 0.08 * macro + 0.03 * agg - 0.04 * Math.max(0, pin - 0.76);
        r = 0.42 + 0.18 * agg + 0.1 * pin;
        h = 0.3 + 0.35 * agg + 0.3 * Math.max(0, pin - 0.55);
      } else {
        // coated pipe: long flow streaks + faint factory coat tone difference
        const macro = 0.5 * tileNoise(seed + 21, u, v, 2, 2) + 0.35 * tileNoise(seed + 22, u, v, 5, 5) + 0.15 * tileNoise(seed + 23, u, v, 9, 9);
        const flow = tileNoise(seed + 24, u, v, 3, 26);
        const fine = tileNoise(seed + 25, u, v, 48, 48);
        warm = 0.3 * (macro - 0.5);
        c = 0.93 + 0.05 * macro + 0.02 * fine;
        r = 0.34 + 0.18 * flow + 0.08 * fine;
        h = 0.45 + 0.25 * fine;
      }
      const i = (y * size + x) * 4;
      color[i] = Math.round(clamp01(c + warm * 0.035) * 255);
      color[i + 1] = Math.round(clamp01(c + warm * 0.008) * 255);
      color[i + 2] = Math.round(clamp01(c - warm * 0.035) * 255);
      color[i + 3] = 255;
      const rv = Math.round(clamp01(r) * 255);
      rough[i] = rough[i + 1] = rough[i + 2] = rv; rough[i + 3] = 255;
      const hv = Math.round(clamp01(h) * 255);
      height[i] = height[i + 1] = height[i + 2] = hv; height[i + 3] = 255;
    }
  }
  return { color, rough, height, size };
}
const FAMILY_TEXTURES = {
  steel: createRecipeTextures(makeFamilyMaps('steel', 0x51e1a7ed)),
  concrete: createRecipeTextures(makeFamilyMaps('concrete', 0xc0ac1e77)),
  pipe: createRecipeTextures(makeFamilyMaps('pipe', 0x9e3779b9)),
};
const MATERIAL_FAMILY = {
  steelSage: 'steel', steelSageMid: 'steel', steelSageLight: 'steel', steelSageDark: 'steel',
  pipeWarm: 'pipe', rust: 'steel',
  concrete: 'concrete', concreteLight: 'concrete', concreteDark: 'concrete', paper: 'concrete',
  steelDark: null,
};
const TRIPLANAR_CONFIG = {
  steel: { mapping: 0.42, strength: 0.15, roughStrength: 0.45, bump: 0.004 },
  concrete: { mapping: 0.4, strength: 0.24, roughStrength: 0.45, bump: 0.012 },
  pipe: { mapping: 0.55, strength: 0.12, roughStrength: 0.4, bump: 0.003 },
};
const materialsPlain = new Map();
const materialsTri = new Map();
const materialsTriWear = new Map();
for (const [name, spec] of Object.entries(MATERIALS)) {
  materialsPlain.set(name, new THREE.MeshStandardMaterial({ color: spec.color, roughness: spec.roughness, metalness: spec.metalness }));
  const family = MATERIAL_FAMILY[name];
  if (!family) continue;
  const cfg = TRIPLANAR_CONFIG[family];
  const common = {
    color: spec.color, textures: FAMILY_TEXTURES[family],
    mapping: cfg.mapping, strength: cfg.strength, roughStrength: cfg.roughStrength, bump: cfg.bump,
  };
  materialsTri.set(name, createTriplanarMaterial(common));
  materialsTriWear.set(name, createTriplanarMaterial({ ...common, vertexColors: true }));
}
function materialFor(name, useWear) {
  if (useWear && materialsTriWear.has(name)) return materialsTriWear.get(name);
  if (materialsTri.has(name)) return materialsTri.get(name);
  return materialsPlain.get(name);
}

// ------------------------------------------------------------ site proxy ----
// A deliberately simple research proxy for the pale layered cut / site the
// construction stands on. It is NOT G01 strata output: the palette is a flat
// study approximation and the shapes are authored blocks, clearly marked
// userData.proxy. Used only by this study page.
const SITE_LAYER_COLORS = ['#e2dccf', '#d8c8c0', '#dccfba', '#c6d0d2', '#d9cbb4', '#e5e0d4', '#d4c9ba', '#ded6c7'];
function makeWaterAlphaTexture() {
  const w = 768, h = 512;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  const rnd = mulberryLocal(0x77aa11c3);
  // one irregular pond sheet: wavy closed boundary, soft edge, small puddle holes
  ctx.save();
  ctx.filter = 'blur(26px)';
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  const steps = 56;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rx = w * 0.36 * (1 + 0.10 * Math.sin(a * 3 + 0.7) + 0.06 * Math.sin(a * 7 + 1.9) + 0.03 * Math.sin(a * 13 + 0.4));
    const rz = h * 0.32 * (1 + 0.12 * Math.sin(a * 2 + 2.1) + 0.05 * Math.sin(a * 5 + 0.2));
    const x = w * 0.5 + Math.cos(a) * rx;
    const y = h * 0.52 + Math.sin(a) * rz;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // a few lighter holes / shallow islands; soft again
  ctx.save();
  ctx.filter = 'blur(14px)';
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 7; i++) {
    const x = w * (0.25 + rnd() * 0.5);
    const y = h * (0.3 + rnd() * 0.4);
    const r = 8 + rnd() * 26;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}
function makeWaterRippleTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  const rnd = mulberryLocal(0x2b7c9e11);
  for (let i = 0; i < 90; i++) {
    const y = rnd() * size;
    const x = rnd() * size;
    const len = 20 + rnd() * 120;
    ctx.strokeStyle = `rgba(${rnd() > 0.5 ? '215,215,215' : '70,70,70'},${0.12 + rnd() * 0.14})`;
    ctx.lineWidth = 0.8 + rnd() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y - 2 - rnd() * 3, x + len, y + rnd() * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}
function makeWetAlphaTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  const g = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.12, size * 0.5, size * 0.5, size * 0.5);
  g.addColorStop(0, 'rgba(255,255,255,0.5)');
  g.addColorStop(0.72, 'rgba(255,255,255,0.26)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}
const WATER_ALPHA = makeWaterAlphaTexture();
const WATER_RIPPLE = makeWaterRippleTexture();
const WET_ALPHA = makeWetAlphaTexture();

const siteMaterials = {
  layers: SITE_LAYER_COLORS.map((color) => createTriplanarMaterial({
    color, textures: FAMILY_TEXTURES.concrete, mapping: 0.3, strength: 0.32, roughStrength: 0.5, bump: 0.016,
  })),
  ground: createTriplanarMaterial({
    color: '#e4ded0', textures: FAMILY_TEXTURES.concrete, mapping: 0.05, strength: 0.3, roughStrength: 0.4, bump: 0.006,
  }),
  terrace: createTriplanarMaterial({
    color: '#e6e0d2', textures: FAMILY_TEXTURES.concrete, mapping: 0.42, strength: 0.26, roughStrength: 0.4, bump: 0.01,
  }),
  hillA: createTriplanarMaterial({
    color: '#dcd6c6', textures: FAMILY_TEXTURES.concrete, mapping: 0.05, strength: 0.28, roughStrength: 0.4, bump: 0.004,
  }),
  hillB: createTriplanarMaterial({
    color: '#d2cfc0', textures: FAMILY_TEXTURES.concrete, mapping: 0.06, strength: 0.26, roughStrength: 0.4, bump: 0.004,
  }),
  water: new THREE.MeshStandardMaterial({
    color: '#a9bcb7', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.7,
    alphaMap: WATER_ALPHA, bumpMap: WATER_RIPPLE, bumpScale: 0.045, depthWrite: false,
  }),
  wet: new THREE.MeshStandardMaterial({
    color: '#c7beac', roughness: 0.66, metalness: 0, transparent: true, opacity: 0.34,
    alphaMap: WET_ALPHA, depthWrite: false,
  }),
  contact: new THREE.MeshBasicMaterial({ map: null, transparent: true, opacity: 0.42, depthWrite: false }),
  fragment: null,
};
siteMaterials.fragment = siteMaterials.layers[3];
function mulberryLocal(a) {
  let t = a >>> 0;
  return function () {
    t = (t + 0x6d2b79f5) | 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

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
siteMaterials.contact.map = CONTACT_TEXTURE;
siteMaterials.contact.needsUpdate = true;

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
scene.fog = new THREE.Fog('#f1ece0', 34, 135);

const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 400);

const hemi = new THREE.HemisphereLight('#fff8ec', '#c6bfae', 0.64);
const ambient = new THREE.AmbientLight('#fff6e8', 0.1);
const key = new THREE.DirectionalLight('#fff5e2', 2.95);
key.castShadow = true;
key.shadow.mapSize.set(3072, 3072);
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.012;
const fill = new THREE.DirectionalLight('#e4edf2', 0.34);
scene.add(hemi, ambient, key, key.target, fill, fill.target);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), siteMaterials.ground);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);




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
  for (const root of [group, anchorGroup]) {
    if (!root) continue;
    scene.remove(root);
  }
  for (const geo of geometries) geo.dispose();
  geometries.clear();
  group = null;
  anchorGroup = null;
}

// ---------------------------------------------------------------- build -----
function localHalfExtents(g) {
  switch (g.type) {
    case 'box': return [g.w / 2, g.h / 2, g.d / 2];
    case 'cylinder': { const r = Math.max(g.r, g.rt ?? g.r); return [r, g.h / 2, r]; }
    case 'torus': return [g.R + g.r, g.R + g.r, g.r];
    case 'sphere': return [g.r, g.r, g.r];
    default: return [0.1, 0.1, 0.1];
  }
}
function rotateLocal(q, v) {
  const [x, y, z, w] = q;
  const ix = w * v[0] + y * v[2] - z * v[1];
  const iy = w * v[1] + z * v[0] - x * v[2];
  const iz = w * v[2] + x * v[1] - y * v[0];
  const iw = -x * v[0] - y * v[1] - z * v[2];
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
}
const smoothstep = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
// Localised wear as per-vertex colour: warm-grey tint only near joint hardware,
// member ends, rims and the ground contact zone. No uniform noise: mid-span
// vertices stay clean, so the construction reads as used rather than dirty.
const WEAR_LAYER_FACTOR = {
  joint: 1.0, foundation: 0.95, host: 0.55, structure: 0.62, deck: 0.5,
  railing: 0.45, access: 0.45, utility: 0.6, attachment: 0.5, sample: 0.12,
};
function wearColors(part, geometry, jointPositions) {
  const posArr = geometry.attributes.position.array;
  const n = geometry.attributes.position.count;
  const out = new Float32Array(n * 3);
  const q = part.quaternion;
  const p = part.position;
  const he = localHalfExtents(part.geometry);
  const partsRadius = Math.hypot(he[0], he[1], he[2]);
  const nearby = [];
  for (const j of jointPositions) {
    const dx = j[0] - p[0], dy = j[1] - p[1], dz = j[2] - p[2];
    if (Math.hypot(dx, dy, dz) < partsRadius + 1.1) nearby.push(j);
  }
  const layerFactor = WEAR_LAYER_FACTOR[part.layer] ?? 0.45;
  const g = part.geometry;
  const cylRim = g.type === 'cylinder' ? g.h * 0.5 : 0;
  for (let i = 0; i < n; i++) {
    const lx = posArr[i * 3], ly = posArr[i * 3 + 1], lz = posArr[i * 3 + 2];
    const w = rotateLocal(q, [lx, ly, lz]);
    const wx = p[0] + w[0], wy = p[1] + w[1], wz = p[2] + w[2];
    let wear = 0;
    if (nearby.length) {
      let dmin = Infinity;
      for (const j of nearby) {
        const dx = wx - j[0], dy = wy - j[1], dz = wz - j[2];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < dmin) dmin = d2;
      }
      wear = Math.max(wear, 1 - smoothstep(0.06, 0.72, Math.sqrt(dmin)));
    }
    // ground contact (only affects the lower part of standing members)
    wear = Math.max(wear, (1 - smoothstep(0.03, 0.42, wy)) * 0.85);
    // cylinder end rims: exposed pipe/tube edges
    if (cylRim > 0) {
      const rim = Math.abs(ly) / cylRim;
      if (rim > 0.86) wear = Math.max(wear, 0.25 + 0.3 * (rim - 0.86) / 0.14);
    }
    const t = Math.min(1, wear * layerFactor) * 0.58;
    out[i * 3] = 1 - 0.22 * t;
    out[i * 3 + 1] = 1 - 0.29 * t;
    out[i * 3 + 2] = 1 - 0.37 * t;
  }
  return out;
}

function buildStructure(res) {
  const g = new THREE.Group();
  g.name = 'assembly';
  const plainCache = new Map();
  const getPlainGeo = (part) => {
    const key = geoKey(part.geometry);
    let geo = plainCache.get(key);
    if (!geo) {
      geo = geometryFor(part.geometry);
      geometries.add(geo);
      plainCache.set(key, geo);
    }
    return geo;
  };
  const nodes = new Map(res.graph.nodes.map((n) => [n.id, n.position]));
  const jointPositions = res.graph.joints.map((j) => nodes.get(j.node)).filter(Boolean);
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

  // repeated identical hardware batches into InstancedMesh
  const batches = new Map();
  for (const part of res.parts) {
    if (part.instanced) {
      const key = geoKey(part.geometry) + '|' + part.material;
      let b = batches.get(key);
      if (!b) {
        b = { geometry: getPlainGeo(part), material: materialFor(part.material, false), parts: [] };
        batches.set(key, b);
      }
      b.parts.push(part);
      continue;
    }
    // unique members / plates / decks: own geometry so wear can be baked
    const geometry = geometryFor(part.geometry);
    geometries.add(geometry);
    if (materialsTriWear.has(part.material)) {
      geometry.setAttribute('color', new THREE.BufferAttribute(wearColors(part, geometry, jointPositions), 3));
    }
    const mesh = new THREE.Mesh(geometry, materialFor(part.material, true));
    applyTransform(mesh, part);
    mesh.name = part.id;
    g.add(mesh);
  }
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

// ============================================================ site proxy ====
// Stand-in for the pale layered cut / terrace / shallow water setting the
// construction is built in. Research staging only: authored block geometry and
// a flat palette, explicitly not the G01 strata generator's output.
let siteGroup = null;
let sitePresetKey = '';
const siteGeometries = new Set();

function disposeSite() {
  if (siteGroup) scene.remove(siteGroup);
  for (const geo of siteGeometries) geo.dispose();
  siteGeometries.clear();
  siteGroup = null;
  sitePresetKey = '';
}

function buildSite(preset) {
  const res0 = generateAssembly({ preset });
  const b = res0.bounds;
  const size = [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]];
  const center = [(b.max[0] + b.min[0]) / 2, (b.max[1] + b.min[1]) / 2, (b.max[2] + b.min[2]) / 2];
  const maxDim = Math.max(size[0], size[2]);
  const seed = mapHash(0, preset.length, preset.charCodeAt(0) * 31 + preset.charCodeAt(1));
  const rand = mulberryLocal((seed * 4294967295) >>> 0);
  const seedInt = (seed * 4294967295) >>> 0;
  const h = (i, j, k) => mapHash(seedInt, Math.imul(i, 92837111) ^ k, j * 31 + 7);
  const group = new THREE.Group();
  group.name = 'site-proxy';
  group.userData.proxy = true;
  const add = (geo, mat, px, py, pz, cast = false) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(px, py, pz);
    mesh.receiveShadow = true;
    mesh.castShadow = cast;
    siteGeometries.add(geo);
    group.add(mesh);
    return mesh;
  };

  // ---------------------------------------------------------- cut face ----
  // Horizontal strata bands: one continuous box per (layer, column), each
  // layer has a single front offset so the bands read as sediment layers with
  // ledges instead of a block wall. The top is an eroded stepped profile.
  const wallH = Math.max(2.9, Math.min(5.2, size[1] * 0.62));
  const wallFrontZ = b.min[2] - (1.15 + 0.22 * size[2]);
  const wallX0 = b.min[0] - 3.4 - 0.08 * size[0];
  const wallX1 = b.max[0] + 3.0 + 0.06 * size[0];
  const wallDepth = 1.9 + 0.05 * maxDim;
  const layers = 8;
  // variable layer thickness + one continuous front offset per layer: reads as
  // sediment bands with ledges, not a uniform brick wall
  const layerWeights = [1.3, 0.7, 1.1, 0.62, 1.35, 0.85, 1.0, 1.2];
  const weightSum = layerWeights.reduce((a, c) => a + c, 0);
  const layerY = [0];
  const layerTh = [];
  for (let j = 0; j < layers; j++) {
    const th = (layerWeights[j] / weightSum) * wallH;
    layerTh.push(th);
    layerY.push(layerY[j] + th);
  }
  const columns = 26;
  const colW = (wallX1 - wallX0) / columns;
  const layerFront = [];
  for (let j = 0; j < layers; j++) {
    layerFront.push(wallFrontZ + (h(0, j, 3) - 0.5) * 0.22 + (j % 3 === 1 ? 0.08 : 0));
  }
  const colTop = [];
  for (let i = 0; i < columns; i++) {
    const u = i / (columns - 1);
    const profile = 0.55 + 0.3 * Math.sin(Math.PI * Math.min(1, 0.15 + 0.8 * u)) + 0.1 * Math.sin(u * 4.1 + 1.0);
    colTop.push(Math.max(3, Math.min(layers, Math.round(profile * layers))));
  }
  // light smoothing so the terraced top never has isolated one-column spikes
  for (let pass = 0; pass < 2; pass++) {
    const copy = colTop.slice();
    for (let i = 1; i < columns - 1; i++) {
      colTop[i] = Math.round((copy[i - 1] + copy[i] * 2 + copy[i + 1]) / 4);
    }
  }
  const backZ = wallFrontZ - wallDepth;
  for (let j = 0; j < layers; j++) {
    for (let i = 0; i < columns; i++) {
      if (colTop[i] < j + 1) continue;
      const front = layerFront[j];
      const depth = Math.max(0.5, front - backZ);
      const geo = new THREE.BoxGeometry(colW + 0.02, layerTh[j] + 0.004, depth);
      add(geo, siteMaterials.layers[j % siteMaterials.layers.length],
        wallX0 + colW * (i + 0.5), layerY[j] + layerTh[j] / 2, backZ + depth / 2);
    }
  }
  // side cut along -X: the host block / pads on that side run into this face
  const sideH = wallH * 0.7;
  const sideFrontX = b.min[0] + 0.14;
  const sideZ0 = wallFrontZ - 0.3;
  const sideZ1 = wallFrontZ + size[2] + 2.4;
  const sideDepth = wallDepth * 0.85;
  const sideLayers = 6;
  const sideLayerH = sideH / sideLayers;
  const sideCols = 18;
  const sideColW = (sideZ1 - sideZ0) / sideCols;
  const sideBackX = sideFrontX - sideDepth;
  for (let j = 0; j < sideLayers; j++) {
    const y0 = j * sideLayerH;
    const frontX = sideFrontX - (h(1, j, 5) - 0.5) * 0.16;
    for (let i = 0; i < sideCols; i++) {
      const u = i / (sideCols - 1);
      const profile = 0.55 + 0.32 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.8 * u)) + 0.08 * Math.sin(u * 3.7 + 0.4);
      const nTop = Math.max(2, Math.min(sideLayers, Math.round(profile * sideLayers)));
      if (nTop < j + 1) continue;
      const depth = Math.max(0.4, frontX - sideBackX);
      const geo = new THREE.BoxGeometry(depth, sideLayerH + 0.004, sideColW + 0.02);
      add(geo, siteMaterials.layers[(j + 1) % siteMaterials.layers.length],
        sideBackX + depth / 2, y0 + sideLayerH / 2, sideZ0 + sideColW * (i + 0.5));
    }
  }
  // eroded terrace steps at the foot of the main cut
  for (const [dz, height, widthScale] of [[0.5, 0.16, 0.9], [1.1, 0.1, 0.72]]) {
    const geo = new THREE.BoxGeometry((wallX1 - wallX0) * widthScale, height, 0.7);
    add(geo, siteMaterials.terrace, (wallX0 + wallX1) / 2, height / 2, wallFrontZ + dz);
  }
  // fallen strata fragments: eroded pieces at the base, resting on the ground
  for (let i = 0; i < 4; i++) {
    const w = 0.5 + rand() * 0.9;
    const d = 0.4 + rand() * 0.7;
    const hgt = 0.12 + rand() * 0.16;
    const geo = new THREE.BoxGeometry(w, hgt, d);
    add(geo, siteMaterials.layers[Math.floor(rand() * siteMaterials.layers.length)],
      wallX0 + (wallX1 - wallX0) * (0.12 + rand() * 0.76), hgt / 2, layerFront[2] + 0.35 + rand() * 0.6);
  }
  // wet stains at the base of both cut faces
  for (const [sx, sz, sw, sd] of [
    [(wallX0 + wallX1) / 2, wallFrontZ + 1.45, (wallX1 - wallX0) * 0.9, 1.5],
    [b.min[0] + 2.4, sideZ0 + (sideZ1 - sideZ0) * 0.5, 4.6, (sideZ1 - sideZ0) * 0.55],
  ]) {
    const geo = new THREE.PlaneGeometry(sw, sd);
    const mesh = add(geo, siteMaterials.wet, sx, 0.012, sz);
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = 1;
  }
  // ------------------------------------------------------------- water ----
  // A broad damp ground sheet with a soft shallow-sheen inside it, instead of
  // a hard-edged pond: reads as wet ground at the site edge, not a flat decal.
  const wetZ0 = b.max[2] + 0.45;
  const wetZ1 = wetZ0 + 3.4 + 0.24 * size[2];
  const wetX0 = b.min[0] - 2.0;
  const wetX1 = center[0] + size[0] * 0.4;
  const sheetGeo = new THREE.PlaneGeometry(wetX1 - wetX0, wetZ1 - wetZ0);
  const sheet = add(sheetGeo, siteMaterials.wet, (wetX0 + wetX1) / 2, 0.01, (wetZ0 + wetZ1) / 2);
  sheet.rotation.x = -Math.PI / 2;
  sheet.renderOrder = 2;
  const sheenGeo = new THREE.PlaneGeometry((wetX1 - wetX0) * 0.86, (wetZ1 - wetZ0) * 0.82);
  const sheen = add(sheenGeo, siteMaterials.water, (wetX0 + wetX1) / 2, 0.02, (wetZ0 + wetZ1) / 2 + 0.25);
  sheen.rotation.x = -Math.PI / 2;
  sheen.renderOrder = 3;
  // ------------------------------------------------------- distant hills ---
  const hillGeo = new THREE.SphereGeometry(1, 24, 14);
  siteGeometries.add(hillGeo);
  const hills = [
    [-1.2, 34, 2.1, 5.0, 16],
    [0.9, 52, 2.7, 6.4, 20],
  ];
  hills.forEach(([ox, oz, sx, sy, sz], i) => {
    const mesh = new THREE.Mesh(hillGeo, i === 1 ? siteMaterials.hillB : siteMaterials.hillA);
    mesh.position.set(center[0] + ox * maxDim, -1.6, wallFrontZ - oz);
    mesh.scale.set(maxDim * sx, sy, sz);
    group.add(mesh);
  });
  // broad contact darkening under the construction (render aid, not baked AO)
  const shadowGeo = new THREE.PlaneGeometry(size[0] * 1.5 + 2.0, size[2] * 1.7 + 2.0);
  const shadow = add(shadowGeo, siteMaterials.contact, center[0], 0.014, center[2]);
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = 4;
  return group;
}

function ensureSite(preset) {
  if (siteGroup && sitePresetKey === preset) return;
  disposeSite();
  siteGroup = buildSite(preset);
  sitePresetKey = preset;
  scene.add(siteGroup);
}

// --------------- old single-plane context removed; see buildSite above ------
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
const framings = { far: null, context: null };
// Fit the actual bounds corners into the frame by distance search: the camera
// keeps the kernel-authored direction/target and the adapter solves how far
// back it must sit. Margin controls how tightly the construction is cropped;
// the context view uses a looser margin so the site cut/ground read around it.
function solveFraming(res, view, marginX, marginY) {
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
      if (Math.abs(v.x) > marginX || Math.abs(v.y) > marginY) return false;
    }
    return true;
  };
  let lo = 0.2, hi = 60;
  while (!fits(hi) && hi < 4000) hi *= 2;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) hi = mid; else lo = mid;
  }
  return { target, dir, fov: view.fov, distance: hi };
}
function ensureFramings(res) {
  framings.far = solveFraming(res, res.views.far, 0.95, 0.91);
  framings.context = solveFraming(res, res.views.context || res.views.far, 0.74, 0.68);
}
function nearDistance(res) {
  const authored = res.views.near && res.views.near.distance;
  if (authored) return authored;
  return Math.max(2.6, Math.min(5.0, boundsRadius(res) * 0.52));
}
function orbitCamera(res) {
  const frame = framings.far || solveFraming(res, res.views.far, 0.95, 0.91);
  orbit.theta = Math.atan2(frame.dir.x, frame.dir.z);
  orbit.phi = Math.asin(Math.max(-0.99, Math.min(0.99, frame.dir.y)));
  orbit.radius = frame.distance;
  return frame;
}
function applyCamera() {
  if (!result) return;
  const view = state.cameraMode === 'near' ? result.views.near
    : state.cameraMode === 'context' ? (result.views.context || result.views.far)
    : result.views.far;
  const frame = state.cameraMode === 'context' ? framings.context : framings.far;
  camera.fov = view.fov;
  if (!frame) return;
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
  hemi.intensity = soft ? 1.12 : 0.64;
  ambient.intensity = soft ? 0.3 : 0.09;
  key.intensity = soft ? 1.45 : 2.95;
  fill.intensity = soft ? 0.7 : 0.34;
  renderer.toneMappingExposure = soft ? 1.02 : 1.04;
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
    `site cut / shallow water / hills and host blocks are study proxies, not G01 output. ` +
    `No structural analysis; not engineering capacity.`;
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
  ensureSite(result.preset);
  group = buildStructure(result);
  scene.add(group);
  anchorGroup = buildAnchors(result);
  scene.add(anchorGroup);
  applyLight();
  ensureFramings(result);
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
  for (const mode of ['far', 'near', 'context', 'orbit']) {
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
    studyContext: 'strata cut face, wet ground, shallow water and low hills are study staging proxies, not G01 output',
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
  for (const mode of ['far', 'near', 'context', 'orbit']) {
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
    const far = (framings.far || solveFraming(result, result.views.far, 0.95, 0.91)).distance;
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
  else if (camParam === 'context') state.cameraMode = 'context';
  else if (camParam === 'orbit') { state.cameraMode = 'orbit'; orbitCamera(result); }
  else state.cameraMode = 'far';
  applyCamera();
  syncControls();
  addEventListener('resize', () => {
    resize();
    if (result) {
      ensureFramings(result);
      if (state.cameraMode === 'orbit') orbitCamera(result);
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
