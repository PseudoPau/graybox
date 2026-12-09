// G02 Tension Lab — Three.js adapter for toolkit/tension/kernel.mjs.
//
// The kernel is pure and deterministic; this adapter owns every GPU object,
// rebuilds the net from host anchors, and exposes a small inspection surface
// (`window.g02TensionLab`) for the browser checks and evidence capture.
//
// It is a research lab, not a world entry: host geometry here is a simplified
// STUDY PROXY, never presented as real G01/G03 generator output.

import * as THREE from 'three';
import { generateTensionNetwork, PRESETS, DEFAULTS, KERNEL_VERSION, FIBER_KIND } from '../../toolkit/tension/kernel.mjs';
import { createHostSystem, PRESET_LAYOUTS } from './hosts.mjs';

const host = document.querySelector('#stage');
const $ = (id) => document.getElementById(id);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ---------------------------------------------------------------- stage ----
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#f0eee7');
scene.fog = new THREE.Fog('#f0eee7', 12, 44);

const camera = new THREE.PerspectiveCamera(34, 1, 0.08, 220);

const hemi = new THREE.HemisphereLight('#ffffff', '#d6d0c1', 0.96);
const key = new THREE.DirectionalLight('#fff5e6', 1.85);
key.position.set(-9, 15, 10);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -6, near: 1, far: 55 });
key.shadow.bias = -0.0006;
key.shadow.radius = 2;
const fill = new THREE.DirectionalLight('#e7eef1', 0.34);
fill.position.set(11, 6, -7);
const rim = new THREE.DirectionalLight('#fff0d8', 0.42);
rim.position.set(3, 8, -13);
scene.add(hemi, key, fill, rim, key.target);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 160),
  new THREE.MeshStandardMaterial({ color: '#eae6da', roughness: 1, metalness: 0 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.02;
ground.receiveShadow = true;
scene.add(ground);

// Soft paper-strata backdrop: distant pale sheets giving the study a horizon so
// the net is not floating in an empty studio. Deliberately out of focus in the
// fog; no fake original artwork is used.
const backdrop = new THREE.Group();
backdrop.name = 'backdrop';
const wallMat = new THREE.MeshStandardMaterial({ color: '#eae5d7', roughness: 1, metalness: 0 });
const wall2Mat = new THREE.MeshStandardMaterial({ color: '#e3ddcd', roughness: 1, metalness: 0 });
const wall = new THREE.Mesh(new THREE.PlaneGeometry(64, 18), wallMat);
wall.position.set(0, 8, -26);
backdrop.add(wall);
const wall2 = new THREE.Mesh(new THREE.PlaneGeometry(86, 14), wall2Mat);
wall2.position.set(-10, 6, -36);
backdrop.add(wall2);
const hillMatA = new THREE.MeshStandardMaterial({ color: '#e7e1d1', roughness: 1 });
const hillMatB = new THREE.MeshStandardMaterial({ color: '#dfd8c6', roughness: 1 });
for (const [x, z, w, h, d, mat] of [
  [-17, -18, 22, 4.2, 9, hillMatA],
  [16, -16, 24, 3.4, 10, hillMatB],
  [1, -24, 34, 2.8, 12, hillMatA],
  [-8, -31, 40, 4.5, 14, hillMatB],
]) {
  const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 14), mat);
  hill.scale.set(w / 2, h, d / 2);
  hill.position.set(x, -0.35, z);
  backdrop.add(hill);
}
// Shallow water sheet: a pale continuous datum under the hosts instead of a
// white void. Low roughness catches a soft sheen from the sky light.
const water = new THREE.Mesh(
  new THREE.PlaneGeometry(120, 120),
  new THREE.MeshStandardMaterial({ color: '#bccbc7', roughness: 0.3, metalness: 0.08, transparent: true, opacity: 0.94 }),
);
water.rotation.x = -Math.PI / 2;
water.position.y = -0.03;
water.receiveShadow = true;
scene.add(water);

// Distant cut-face wall: a big layered strata section closing the horizon, so
// the far view has a paper world behind the composition rather than blank fog.
const wallGroups = new THREE.Group();
wallGroups.name = 'distant-strata-wall';
{
  const bands = ['paperWarm', 'paper', 'paperWarm', 'sedimentPink', 'paper', 'paperWarm', 'sedimentBlue', 'paper', 'paperWarm', 'sedimentSand', 'paper', 'paperWarm'];
  let wy = 0;
  for (let i = 0; i < bands.length; i++) {
    const h = 0.32 + 0.26 * (0.5 + 0.5 * Math.sin(i * 1.9 + 0.7));
    const frontZ = -23.5 + 1.8 * Math.sin(i * 0.9 + 1.3) + 0.7 * Math.sin(i * 2.3);
    const w = 44 + 5 * Math.sin(i * 0.6);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.6), getHostMaterialFallback(bands[i]));
    mesh.position.set(0.5, wy + h / 2 - 0.1, frontZ);
    wallGroups.add(mesh);
    wy += h;
  }
}
scene.add(wallGroups);
scene.add(backdrop);

// -------------------------------------------------------------- materials --
const FIBRE_STYLE = {
  [FIBER_KIND.STRUCTURE]: { color: '#efe9dc', roughness: 0.82, metalness: 0.02, radiusScale: 1 },
  [FIBER_KIND.CABLE]: { color: '#e2d7c0', roughness: 0.78, metalness: 0.02, radiusScale: 1 },
  [FIBER_KIND.RIM]: { color: '#d8c9ac', roughness: 0.8, metalness: 0.02, radiusScale: 1 },
  [FIBER_KIND.FRINGE]: { color: '#d3c6ae', roughness: 0.85, metalness: 0.01, radiusScale: 1 },
  [FIBER_KIND.STAY]: { color: '#b0663f', roughness: 0.6, metalness: 0.15, radiusScale: 1 },
};
const fibreMaterials = new Map();
for (const [kind, style] of Object.entries(FIBRE_STYLE)) {
  fibreMaterials.set(Number(kind), new THREE.MeshStandardMaterial({
    color: style.color, roughness: style.roughness, metalness: style.metalness,
    side: THREE.DoubleSide, vertexColors: true,
  }));
}
const knotMaterial = new THREE.MeshStandardMaterial({ color: '#e8dfcd', roughness: 0.82, metalness: 0.02 });
const membraneMaterial = new THREE.MeshStandardMaterial({
  color: '#eee5d0', roughness: 0.95, metalness: 0, side: THREE.DoubleSide,
  transparent: true, opacity: 0.7, depthWrite: true,
});
const debugAnchorMaterial = new THREE.MeshBasicMaterial({ color: '#b05a38' });
const debugLineMaterial = new THREE.LineBasicMaterial({ color: '#7d8a76', transparent: true, opacity: 0.5 });

function getHostMaterialFallback(name) {
  const palette = {
    paper: '#efe9dc', paperWarm: '#e4dbc8', paperEdge: '#ded4c0',
    sedimentPink: '#dcc4bf', sedimentBlue: '#bccacd', sedimentSand: '#d5c7a8',
    sage: '#77836a', sageDark: '#5d6752', pipe: '#e8e2d5', rust: '#b05a38',
    rustDark: '#8f4527', bolt: '#6d5a45', iron: '#6f5f4f',
  };
  return new THREE.MeshStandardMaterial({ color: palette[name] || palette.paper, roughness: 0.95, metalness: 0 });
}

// --------------------------------------------------------------- camera ----
const CAMS = {
  'bridge-net': {
    // Low 3/4 far shot: both hosts and the spanning net read as one relation.
    far: { pos: [4.6, 2.95, 11.8], target: [-0.55, 2.0, 0.05], fov: 36 },
    mid: { pos: [2.2, 2.6, 8.6], target: [-0.3, 2.05, 0.1], fov: 38 },
    // Close on the ring / rope termination / membrane patch at the block face.
    near: { pos: [-1.9, 2.15, 1.7], target: [-3.85, 1.95, 0.55], fov: 44 },
    context: { pos: [7.6, 2.9, 8.4], target: [-0.35, 1.9, 0.05], fov: 38 },
  },
  'suspended-canopy': {
    far: { pos: [3.3, 3.15, 10.8], target: [0.25, 2.2, -0.85], fov: 37 },
    mid: { pos: [1.9, 2.9, 8.2], target: [0.3, 2.3, -0.8], fov: 39 },
    near: { pos: [1.5, 2.2, 1.2], target: [3.85, 2.7, 0.35], fov: 42 },
    context: { pos: [0.8, 0.9, 5.6], target: [0.2, 2.35, -1.35], fov: 47 },
  },
  'broken-weave': {
    far: { pos: [4.5, 3.0, 11.9], target: [-0.5, 2.0, 0.15], fov: 36 },
    mid: { pos: [2.1, 2.65, 8.4], target: [-0.35, 2.05, 0.1], fov: 38 },
    near: { pos: [0.35, 2.35, 3.1], target: [-1.7, 2.05, 0.45], fov: 43 },
    context: { pos: [7.4, 2.85, 8.2], target: [-0.3, 1.9, 0.1], fov: 38 },
  },
};

const orbit = { radius: 15, theta: 0, phi: 0.12 };

// ---------------------------------------------------------------- state ----
const state = {
  preset: 'bridge-net',
  seed: PRESETS['bridge-net'].seed,
  slack: PRESETS['bridge-net'].slack,
  pretension: PRESETS['bridge-net'].pretension,
  gravity: DEFAULTS.gravity,
  wobble: DEFAULTS.wobble,
  density: 1,
  fibreScale: 1,
  membrane: 0,
  knots: false,
  debug: false,
  ui: true,
  damageStrength: PRESETS['broken-weave'].damage.strength,
  damageRadius: 1,
  damageU: 0,
  damageV: 0,
  hostSpread: 0,
  hostLift: 0,
  cameraMode: 'far',
  lighting: 'L0',
};

const hosts = createHostSystem();
scene.add(hosts.root);

let network = null;
let netGroup = null;
let geometryHash = '';

function presetDef() {
  return PRESETS[state.preset] || PRESETS['bridge-net'];
}

function baseSegments() {
  const def = presetDef();
  return def.layout === 'loop'
    ? { rings: def.rings, spokes: def.spokes }
    : { u: def.uSegments, v: def.vSegments };
}

function damageConfig() {
  if (state.preset !== 'broken-weave') return null;
  const base = PRESETS['broken-weave'].damage;
  if (state.damageStrength <= 0.004) return null;
  const regions = base.regions.map((r, i) => ({
    u: r.u + (i === 0 ? state.damageU : 0),
    v: r.v + (i === 0 ? state.damageV : 0),
    radius: r.radius * state.damageRadius,
  }));
  return { regions, strength: state.damageStrength, rimSlack: base.rimSlack, fringe: base.fringe, seed: base.seed, relaxRings: base.relaxRings ?? 4 };
}

function networkParams() {
  const def = presetDef();
  const segs = baseSegments();
  const p = {
    preset: state.preset,
    seed: state.seed,
    slack: state.slack,
    pretension: state.pretension,
    gravity: state.gravity,
    wobble: state.wobble,
    iterations: DEFAULTS.iterations,
    fiberRadius: def.fiberRadius * state.fibreScale,
    cableRadius: def.cableRadius * state.fibreScale,
    damage: damageConfig(),
  };
  if (def.layout === 'loop') {
    p.rings = clamp(Math.round(segs.rings * state.density), 2, 28);
    p.spokes = clamp(Math.round(segs.spokes * state.density), 6, 128);
  } else {
    p.uSegments = clamp(Math.round(segs.u * state.density), 4, 72);
    p.vSegments = clamp(Math.round(segs.v * state.density), 4, 72);
  }
  return p;
}

// --------------------------------------------------------- tube geometry ----
// One merged BufferGeometry per fibre kind. Ropes are 5-sided prisms with
// smooth radial normals; that keeps the count bounded and reads as rope at
// review distances without textured impostors.
function buildTubeGeometry(positions, fibers, radius) {
  const radial = 6;
  const count = fibers.length;
  const vertexCount = count * radial * 2;
  const positionsOut = new Float32Array(vertexCount * 3);
  const normalsOut = new Float32Array(vertexCount * 3);
  const coloursOut = new Float32Array(vertexCount * 3);
  const indices = new Uint32Array(count * radial * 6);
  const up = [0, 1, 0];
  let v = 0;
  let ii = 0;
  const tone = (f) => {
    // Deterministic per-fibre tone: real rope tow varies slightly.
    let n = (f * 2654435761) | 0;
    n = Math.imul(n ^ (n >>> 15), 0x7feb352d);
    return 0.9 + 0.1 * (((n ^ (n >>> 16)) >>> 0) / 4294967295);
  };
  for (let f = 0; f < count; f++) {
    const { a, b } = fibers[f];
    const wrap = tone(f);
    const ax = positions[a * 3], ay = positions[a * 3 + 1], az = positions[a * 3 + 2];
    const bx = positions[b * 3], by = positions[b * 3 + 1], bz = positions[b * 3 + 2];
    let dx = bx - ax, dy = by - ay, dz = bz - az;
    const length = Math.hypot(dx, dy, dz) || 1e-9;
    dx /= length; dy /= length; dz /= length;
    let ux, uy, uz;
    if (Math.abs(dy) > 0.94) { ux = 1; uy = 0; uz = 0; } else { ux = 0; uy = 1; uz = 0; }
    // u = normalize(cross(dir, up)); v = cross(dir, u)
    let nx = dy * uz - dz * uy, ny = dz * ux - dx * uz, nz = dx * uy - dy * ux;
    const nl = Math.hypot(nx, ny, nz) || 1e-9;
    nx /= nl; ny /= nl; nz /= nl;
    const wx = dy * nz - dz * ny, wy = dz * nx - dx * nz, wz = dx * ny - dy * nx;
    const base = v;
    for (let s = 0; s < radial; s++) {
      const angle = (s / radial) * Math.PI * 2;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const ox = (nx * cos + wx * sin) * radius;
      const oy = (ny * cos + wy * sin) * radius;
      const oz = (nz * cos + wz * sin) * radius;
      positionsOut[v * 3] = ax + ox; positionsOut[v * 3 + 1] = ay + oy; positionsOut[v * 3 + 2] = az + oz;
      normalsOut[v * 3] = nx * cos + wx * sin; normalsOut[v * 3 + 1] = ny * cos + wy * sin; normalsOut[v * 3 + 2] = nz * cos + wz * sin;
      coloursOut[v * 3] = wrap; coloursOut[v * 3 + 1] = wrap; coloursOut[v * 3 + 2] = wrap;
      v++;
      positionsOut[v * 3] = bx + ox; positionsOut[v * 3 + 1] = by + oy; positionsOut[v * 3 + 2] = bz + oz;
      normalsOut[v * 3] = nx * cos + wx * sin; normalsOut[v * 3 + 1] = ny * cos + wy * sin; normalsOut[v * 3 + 2] = nz * cos + wz * sin;
      coloursOut[v * 3] = wrap; coloursOut[v * 3 + 1] = wrap; coloursOut[v * 3 + 2] = wrap;
      v++;
    }
    for (let s = 0; s < radial; s++) {
      const s2 = (s + 1) % radial;
      const a0 = base + s * 2, b0 = base + s * 2 + 1;
      const a1 = base + s2 * 2, b1 = base + s2 * 2 + 1;
      indices[ii++] = a0; indices[ii++] = a1; indices[ii++] = b1;
      indices[ii++] = a0; indices[ii++] = b1; indices[ii++] = b0;
    }
  }
  void up;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positionsOut, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normalsOut, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(coloursOut, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  return geo;
}

// Merged octahedral knots at net nodes: small crossings make the net read as
// knotted rope in near views instead of a pile of separate cylinders.
function buildKnotGeometry(positions, nodeIndices, radius) {
  const tris = 8;
  const out = new Float32Array(nodeIndices.length * 6 * 3);
  const idx = new Uint32Array(nodeIndices.length * tris * 3);
  const octa = [
    [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
  ];
  const faces = [
    [0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5],
  ];
  let v = 0, ii = 0;
  for (const n of nodeIndices) {
    const base = v;
    const cx = positions[n * 3], cy = positions[n * 3 + 1], cz = positions[n * 3 + 2];
    for (const [ox, oy, oz] of octa) {
      out[v * 3] = cx + ox * radius; out[v * 3 + 1] = cy + oy * radius; out[v * 3 + 2] = cz + oz * radius;
      v++;
    }
    for (const f of faces) {
      idx[ii++] = base + f[0]; idx[ii++] = base + f[1]; idx[ii++] = base + f[2];
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(out, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  return geo;
}

function buildDebugGeometry(net, anchors) {
  const points = [];
  for (const a of anchors) points.push(a.position[0], a.position[1], a.position[2]);
  const geo = new THREE.SphereGeometry(0.07, 10, 8);
  const group = new THREE.Group();
  for (const a of anchors) {
    const m = new THREE.Mesh(geo, debugAnchorMaterial);
    m.position.set(a.position[0], a.position[1], a.position[2]);
    group.add(m);
  }
  const linePositions = new Float32Array(net.fibers.a.length * 6);
  for (let e = 0; e < net.fibers.a.length; e++) {
    const a = net.fibers.a[e], b = net.fibers.b[e];
    linePositions[e * 6] = net.positions[a * 3];
    linePositions[e * 6 + 1] = net.positions[a * 3 + 1];
    linePositions[e * 6 + 2] = net.positions[a * 3 + 2];
    linePositions[e * 6 + 3] = net.positions[b * 3];
    linePositions[e * 6 + 4] = net.positions[b * 3 + 1];
    linePositions[e * 6 + 5] = net.positions[b * 3 + 2];
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  group.add(new THREE.LineSegments(lineGeo, debugLineMaterial));
  group.name = 'debug';
  return group;
}


// --------------------------------------------------- membrane / termination --
function hash01n(seed, x, y = 0) {
  let n = (seed ^ Math.imul(x | 0, 0x9e3779b1) ^ Math.imul(y | 0, 0x85ebca6b)) | 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoiseN(seed, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const su = xf * xf * (3 - 2 * xf), sv = yf * yf * (3 - 2 * yf);
  const h = (a, b) => hash01n(seed, a, b);
  const n00 = h(xi, yi), n10 = h(xi + 1, yi), n01 = h(xi, yi + 1), n11 = h(xi + 1, yi + 1);
  return (n00 * (1 - su) + n10 * su) * (1 - sv) + (n01 * (1 - su) + n11 * su) * sv;
}

function vdist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

// Sagging membrane PATCHES over a deterministic subset of the surviving cells.
// Patch outlines follow real cell boundaries, some cells inside a patch are
// dropped to make membrane holes, and every kept cell is subdivided with its
// interior pushed down so the paper visibly sags between the net fibres.
function buildMembranePatches(net) {
  if (state.membrane <= 0.01 || net.cells.length < 16) return null;
  const preset = state.preset;
  const pos = net.positions;
  const cells = net.cells;
  const cellCount = cells.length / 4;
  const centroids = new Float32Array(cellCount * 3);
  for (let c = 0; c < cellCount; c++) {
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 4; k++) {
      const n = cells[c * 4 + k];
      x += pos[n * 3]; y += pos[n * 3 + 1]; z += pos[n * 3 + 2];
    }
    centroids[c * 3] = x / 4; centroids[c * 3 + 1] = y / 4; centroids[c * 3 + 2] = z / 4;
  }
  const threshold = preset === 'bridge-net' ? 0.8 - 0.26 * state.membrane
    : preset === 'suspended-canopy' ? 0.63 - 0.2 * state.membrane
      : 0.57 - 0.18 * state.membrane;
  const kept = [];
  for (let c = 0; c < cellCount; c++) {
    const cx = centroids[c * 3], cy = centroids[c * 3 + 1], cz = centroids[c * 3 + 2];
    const field = 0.62 * smoothNoiseN(1337, cx * 0.42 + 2.3, cz * 0.42 - 1.1)
      + 0.38 * smoothNoiseN(7331, cy * 0.82 + 1.7, (cx - cz) * 0.35);
    let keep = field > threshold;
    // Bridge Net: a few local patches on the block half, never a full sheet.
    if (preset === 'bridge-net' && (cx > 1.4 || cy > 2.7)) keep = false;
    // Membrane-only holes inside patches, on top of the real net damage.
    if (keep && hash01n(97 + state.seed, c, 7) < 0.07) keep = false;
    if (keep) kept.push(c);
  }
  if (kept.length < 4) return null;

  const SUB = 3;
  const positions = [];
  const colours = [];
  const indices = [];
  for (const c of kept) {
    const corner = [];
    for (let k = 0; k < 4; k++) {
      const n = cells[c * 4 + k];
      corner.push([pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]]);
    }
    // Paper drape is a smooth global displacement field: neighbouring cells share
    // world positions, so the patch is continuous rather than one dome per cell.
    const drapeBase = preset === 'suspended-canopy' ? 0.2 : 0.13;
    const tone = 0.86 + 0.12 * smoothNoiseN(2718, corner[0][0] * 0.8 + 0.3, corner[1][2] * 0.8 + 2.2);
    const base = positions.length / 3;
    for (let gy = 0; gy <= SUB; gy++) {
      for (let gx = 0; gx <= SUB; gx++) {
        const u = gx / SUB, v = gy / SUB;
        const w0 = (1 - u) * (1 - v), w1 = u * (1 - v), w2 = u * v, w3 = (1 - u) * v;
        const px = corner[0][0] * w0 + corner[1][0] * w1 + corner[2][0] * w2 + corner[3][0] * w3;
        const py = corner[0][1] * w0 + corner[1][1] * w1 + corner[2][1] * w2 + corner[3][1] * w3;
        const pz = corner[0][2] * w0 + corner[1][2] * w1 + corner[2][2] * w2 + corner[3][2] * w3;
        const drape = drapeBase * (0.45 + 0.85 * smoothNoiseN(3141, px * 0.5 + 1.7, pz * 0.5 - 0.6));
        positions.push(px, py - drape, pz);
        colours.push(tone, tone * 0.995, tone * 0.985);
      }
    }
    for (let gy = 0; gy < SUB; gy++) {
      for (let gx = 0; gx < SUB; gx++) {
        const a = base + gy * (SUB + 1) + gx;
        const b = a + 1;
        const d = a + SUB + 1;
        const e = d + 1;
        indices.push(a, b, e, a, e, d);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colours), 3));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(indices), 1));
  geo.computeVertexNormals();
  const mat = membraneMaterial.clone();
  mat.vertexColors = true;
  // Warm paper, clearly darker than the pale ropes so the patches read. The
  // patches are rendered as thin opaque paper: at grazing angles a transparent
  // double-sided sheet produced mushy self-overlap artefacts.
  mat.color.set('#e0d4ba');
  mat.roughness = 0.97;
  mat.opacity = 1;
  mat.depthWrite = true;
  mat.transparent = false;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  // The net fibres above must not print a dot grid on the paper through shadow
  // mapping; lighting/AO of the patch itself is enough at this scale.
  mesh.receiveShadow = false;
  mesh.name = 'membrane-patches';
  return mesh;
}

// One merged geometry from explicit tube segments (used for rope terminations).
function buildTubeSegments(segments, radial = 5) {
  const positions = new Float32Array(segments.length * radial * 2 * 3);
  const normals = new Float32Array(segments.length * radial * 2 * 3);
  const indices = new Uint32Array(segments.length * radial * 6);
  let v = 0, ii = 0;
  for (const seg of segments) {
    const [ax, ay, az] = seg.a;
    const [bx, by, bz] = seg.b;
    let dx = bx - ax, dy = by - ay, dz = bz - az;
    const length = Math.hypot(dx, dy, dz) || 1e-9;
    dx /= length; dy /= length; dz /= length;
    let ux = 0, uy = 1, uz = 0;
    if (Math.abs(dy) > 0.94) { ux = 1; uy = 0; uz = 0; }
    let nx = dy * uz - dz * uy, ny = dz * ux - dx * uz, nz = dx * uy - dy * ux;
    const nl = Math.hypot(nx, ny, nz) || 1e-9;
    nx /= nl; ny /= nl; nz /= nl;
    const wx = dy * nz - dz * ny, wy = dz * nx - dx * nz, wz = dx * ny - dy * nx;
    const base = v;
    for (let s = 0; s < radial; s++) {
      const angle = (s / radial) * Math.PI * 2;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const ox = (nx * cos + wx * sin) * seg.radius;
      const oy = (ny * cos + wy * sin) * seg.radius;
      const oz = (nz * cos + wz * sin) * seg.radius;
      positions[v * 3] = ax + ox; positions[v * 3 + 1] = ay + oy; positions[v * 3 + 2] = az + oz;
      normals[v * 3] = nx * cos + wx * sin; normals[v * 3 + 1] = ny * cos + wy * sin; normals[v * 3 + 2] = nz * cos + wz * sin;
      v++;
      positions[v * 3] = bx + ox; positions[v * 3 + 1] = by + oy; positions[v * 3 + 2] = bz + oz;
      normals[v * 3] = nx * cos + wx * sin; normals[v * 3 + 1] = ny * cos + wy * sin; normals[v * 3 + 2] = nz * cos + wz * sin;
      v++;
    }
    for (let s = 0; s < radial; s++) {
      const s2 = (s + 1) % radial;
      const a0 = base + s * 2, b0 = a0 + 1, a1 = base + s2 * 2, b1 = a1 + 1;
      indices[ii++] = a0; indices[ii++] = a1; indices[ii++] = b1;
      indices[ii++] = a0; indices[ii++] = b1; indices[ii++] = b0;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  return geo;
}

// Rope-end hardware: swage socket plus three lashing wraps where the head rope
// meets the anchor ring. This is generated from the actual fibre that leaves
// each pinned node, so it follows the real rope direction.
function buildTerminationGroup(net) {
  const pos = net.positions;
  const cableRadius = net.params.cableRadius || 0.04;
  const sockets = [];
  const wraps = [];
  for (const anchor of net.anchors) {
    const n = anchor.attach.nodes[0];
    let target = -1;
    for (let e = 0; e < net.fibers.a.length; e++) {
      const kind = net.fibers.kind[e];
      if (kind !== FIBER_KIND.CABLE && kind !== FIBER_KIND.STRUCTURE) continue;
      if (net.fibers.a[e] === n) { target = net.fibers.b[e]; break; }
      if (net.fibers.b[e] === n) { target = net.fibers.a[e]; break; }
    }
    if (target < 0) continue;
    const p = [pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]];
    const q = [pos[target * 3], pos[target * 3 + 1], pos[target * 3 + 2]];
    let dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
    const length = Math.hypot(dx, dy, dz);
    if (length < 1e-4) continue;
    dx /= length; dy /= length; dz /= length;
    const socketStart = 0.03;
    const socketLen = Math.min(0.2, length * 0.45);
    sockets.push({
      a: [p[0] + dx * socketStart, p[1] + dy * socketStart, p[2] + dz * socketStart],
      b: [p[0] + dx * (socketStart + socketLen), p[1] + dy * (socketStart + socketLen), p[2] + dz * (socketStart + socketLen)],
      radius: cableRadius * 1.85,
    });
    // Basis perpendicular to the rope for the lashing circles.
    let ux = 0, uy = 1, uz = 0;
    if (Math.abs(dy) > 0.94) { ux = 1; uy = 0; uz = 0; }
    let bx = dy * uz - dz * uy, by = dz * ux - dx * uz, bz = dx * uy - dy * ux;
    const bl = Math.hypot(bx, by, bz) || 1e-9;
    bx /= bl; by /= bl; bz /= bl;
    const wx = dy * bz - dz * by, wy = dz * bx - dx * bz, wz = dx * by - dy * bx;
    for (let ring = 0; ring < 2; ring++) {
      const t = socketStart + socketLen * (0.4 + 0.24 * ring);
      const cx = p[0] + dx * t, cy = p[1] + dy * t, cz = p[2] + dz * t;
      const rr = cableRadius * (1.3 + ring * 0.04);
      const tube = cableRadius * 0.3;
      const segCount = 9;
      let prev = null;
      for (let s = 0; s <= segCount; s++) {
        const angle = (s / segCount) * Math.PI * 2;
        const cos = Math.cos(angle), sin = Math.sin(angle);
        const point = [
          cx + (bx * cos + wx * sin) * rr,
          cy + (by * cos + wy * sin) * rr,
          cz + (bz * cos + wz * sin) * rr,
        ];
        if (prev) wraps.push({ a: prev, b: point, radius: tube });
        prev = point;
      }
    }
  }
  if (!sockets.length) return null;
  const group = new THREE.Group();
  group.name = 'rope-terminations';
  const socketMesh = new THREE.Mesh(buildTubeSegments(sockets, 6), new THREE.MeshStandardMaterial({ color: '#6f5f4f', roughness: 0.5, metalness: 0.45 }));
  socketMesh.castShadow = true;
  const wrapMesh = new THREE.Mesh(buildTubeSegments(wraps, 5), new THREE.MeshStandardMaterial({ color: '#7a4a30', roughness: 0.8, metalness: 0.08 }));
  wrapMesh.castShadow = true;
  group.add(socketMesh, wrapMesh);
  return group;
}

function geometryHashOf(net) {
  let h1 = 2166136261, h2 = 5381;
  const mix = (v) => { h1 ^= v | 0; h1 = Math.imul(h1, 16777619); h2 = (h2 * 33 + (v & 0xff)) | 0; };
  for (let i = 0; i < net.positions.length; i++) mix(Math.round(net.positions[i] * 1000));
  for (let i = 0; i < net.fibers.a.length; i += 3) mix(net.fibers.a[i]);
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

function disposeNetGroup() {
  if (!netGroup) return;
  netGroup.traverse((o) => {
    if (o.isMesh || o.isLineSegments) {
      o.geometry?.dispose();
    }
  });
  scene.remove(netGroup);
  netGroup = null;
}

function drawNetwork(net, params) {
  disposeNetGroup();
  const group = new THREE.Group();
  group.name = 'g02-tension-net';
  const byKind = new Map();
  for (let e = 0; e < net.fibers.a.length; e++) {
    const kind = net.fibers.kind[e];
    if (!byKind.has(kind)) byKind.set(kind, []);
    byKind.get(kind).push({ a: net.fibers.a[e], b: net.fibers.b[e], radius: net.fibers.radius[e] });
  }
  for (const [kind, fibers] of byKind) {
    // Radius is uniform within a kind in current presets; use the first entry.
    const radius = fibers[0].radius;
    const geo = buildTubeGeometry(net.positions, fibers, radius);
    const mesh = new THREE.Mesh(geo, fibreMaterials.get(kind) || fibreMaterials.get(FIBER_KIND.STRUCTURE));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'fibres-' + kind;
    group.add(mesh);
  }
  // Sagging membrane patches (adapter-side): local paper skins with real cell
  // boundaries, membrane-only holes and droop between the net fibres.
  const membraneMesh = buildMembranePatches(net);
  if (membraneMesh) group.add(membraneMesh);

  // Knots at interior nodes.
  if (state.knots) {
    const interior = [];
    for (let n = 0; n < net.stats.netNodes; n++) {
      if (net.nodeFlags[n] & 1) continue;
      interior.push(n);
    }
    if (interior.length) {
      const geo = buildKnotGeometry(net.positions, interior, Math.max(0.009, net.fibers.radius[0] * 1.55));
      const mesh = new THREE.Mesh(geo, knotMaterial);
      mesh.castShadow = true;
      mesh.name = 'knots';
      group.add(mesh);
    }
  }
  const terminations = buildTerminationGroup(net);
  if (terminations) group.add(terminations);
  if (state.debug) group.add(buildDebugGeometry(net, net.anchors));
  netGroup = group;
  scene.add(group);
  void params;
}

// ---------------------------------------------------------------- rebuild --
function rebuild() {
  try {
    hosts.setOffsets({ spread: state.hostSpread, lift: state.hostLift });
    hosts.applyLayout(state.preset);
    const anchors = hosts.anchorsFor(state.preset);
    const params = networkParams();
    network = generateTensionNetwork({ ...params, anchors });
    geometryHash = geometryHashOf(network);
    drawNetwork(network, params);
    $('note').textContent = 'G02 tension study：catenary geometric form-finding，非物理布料模拟。宿主为研究代理，不是 G01/G03 输出。';
  } catch (err) {
    network = null;
    disposeNetGroup();
    $('note').textContent = '参数无效：' + err.message;
  }
  updateStats();
}

// ---------------------------------------------------------------- camera ----
function currentCamTable() {
  return CAMS[state.preset] || CAMS['bridge-net'];
}

function applyCamera() {
  const table = currentCamTable();
  let target;
  if (state.cameraMode === 'orbit') {
    const c = table.far;
    camera.fov = c.fov;
    target = new THREE.Vector3(c.target[0], c.target[1], c.target[2]);
    camera.position.set(
      target.x + orbit.radius * Math.sin(orbit.theta) * Math.cos(orbit.phi),
      target.y + orbit.radius * Math.sin(orbit.phi),
      target.z + orbit.radius * Math.cos(orbit.theta) * Math.cos(orbit.phi),
    );
    camera.lookAt(target);
  } else {
    const c = table[state.cameraMode] || table.far;
    camera.fov = c.fov;
    camera.position.set(c.pos[0], c.pos[1], c.pos[2]);
    target = new THREE.Vector3(c.target[0], c.target[1], c.target[2]);
    camera.lookAt(target);
  }
  camera.userData.lookTarget = target.toArray();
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
    orbit.phi = clamp(orbit.phi + (e.clientY - ly) * 0.004, -0.9, 1.0);
    lx = e.clientX; ly = e.clientY;
    applyCamera();
  });
  const end = () => { dragging = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', (e) => {
    if (state.cameraMode !== 'orbit') return;
    e.preventDefault();
    orbit.radius = clamp(orbit.radius + e.deltaY * 0.02, 5, 44);
    applyCamera();
  }, { passive: false });
}

// ---------------------------------------------------------------- light ----
function applyLight() {
  const L1 = state.lighting === 'L1';
  hemi.intensity = L1 ? 1.28 : 1.02;
  key.intensity = L1 ? 1.15 : 1.72;
  key.position.set(L1 ? -6 : -9, L1 ? 17 : 15, L1 ? 8 : 10);
  fill.intensity = L1 ? 0.55 : 0.34;
  rim.intensity = L1 ? 0.6 : 0.42;
  key.shadow.radius = L1 ? 4 : 2;
}

// ------------------------------------------------------------------ hud ----
const fmt = (v) => Number(v).toFixed(2);
const pct = (v) => (Number(v) * 100).toFixed(1) + '%';

function statsNow() {
  if (!network) return null;
  const s = network.stats;
  const info = renderer.info;
  return {
    ...s,
    fps: Math.round(fps),
    geometries: info.memory.geometries,
    textures: info.memory.textures,
    calls: info.render.calls,
    geometryHash,
  };
}

function updateStats() {
  const s = statsNow();
  if (!s) { $('stats').textContent = 'no valid network — adjust parameters'; return; }
  $('stats').textContent =
    `${state.preset} · ${s.layout} · nodes ${s.nodes} · fibres ${s.fibers} · cells ${s.cells}\n` +
    `anchors ${s.anchorCount} · anchorErr ${s.maxAnchorError.toExponential(1)} · slackExtra ${pct(s.slackExtra)}\n` +
    `strain max ${pct(s.maxStrain)} mean ${pct(s.meanStrain)} · iter ${s.iterations} · residual ${s.residual.toFixed(3)}\n` +
    `holes ${s.holes} · removedCells ${s.removedCells} · sag ${s.sagDepth.toFixed(2)}\n` +
    `fps ${s.fps} · geometries ${s.geometries} · textures ${s.textures} · hash ${s.geometryHash}`;
}

function syncControls() {
  $('preset').value = state.preset;
  $('seed').value = state.seed;
  for (const k of ['slack', 'pretension', 'gravity', 'density', 'wobble', 'membrane']) {
    $(k).value = state[k];
    $(k + '-v').textContent = fmt(state[k]);
  }
  $('fibre').value = state.fibreScale;
  $('fibre-v').textContent = fmt(state.fibreScale);
  for (const [id, key] of [['damage-strength', 'damageStrength'], ['damage-radius', 'damageRadius'], ['damage-u', 'damageU'], ['damage-v', 'damageV']]) {
    $(id).value = state[key];
    $(id + '-v').textContent = fmt(state[key]);
  }
  for (const [id, key] of [['host-spread', 'hostSpread'], ['host-lift', 'hostLift']]) {
    $(id).value = state[key];
    $(id + '-v').textContent = fmt(state[key]);
  }
  $('knots').setAttribute('aria-pressed', String(state.knots));
  $('debug').setAttribute('aria-pressed', String(state.debug));
  $('light').setAttribute('aria-pressed', String(state.lighting === 'L1'));
  for (const m of ['far', 'mid', 'near', 'orbit']) $('cam-' + m).setAttribute('aria-pressed', String(state.cameraMode === m));
}

function applyPreset(name, { camera = true } = {}) {
  const def = PRESETS[name];
  if (!def) throw new RangeError('unknown preset ' + name);
  state.preset = name;
  state.seed = def.seed;
  state.slack = def.slack;
  state.pretension = def.pretension;
  state.gravity = DEFAULTS.gravity;
  state.density = 1;
  state.fibreScale = 1;
  state.wobble = DEFAULTS.wobble;
  state.hostSpread = 0;
  state.hostLift = 0;
  state.membrane = name === 'bridge-net' ? 0.55 : name === 'suspended-canopy' ? 0.6 : 0.65;
  if (name === 'broken-weave') {
    state.damageStrength = def.damage.strength;
    state.damageRadius = 1;
    state.damageU = 0;
    state.damageV = 0;
  }
  if (camera) state.cameraMode = 'far';
  applyCamera();
  syncControls();
  rebuild();
}

function bindControls() {
  $('preset').addEventListener('change', (e) => applyPreset(e.target.value));
  $('seed').addEventListener('change', (e) => {
    state.seed = clamp(Math.floor(Number(e.target.value) || 0), 0, 4294967295);
    $('seed').value = state.seed;
    rebuild();
  });
  for (const k of ['slack', 'pretension', 'gravity', 'density', 'wobble', 'membrane']) {
    $(k).addEventListener('input', (e) => {
      state[k] = Number(e.target.value);
      $(k + '-v').textContent = fmt(state[k]);
      rebuild();
    });
  }
  $('fibre').addEventListener('input', (e) => {
    state.fibreScale = Number(e.target.value);
    $('fibre-v').textContent = fmt(state.fibreScale);
    rebuild();
  });
  for (const [id, key] of [['damage-strength', 'damageStrength'], ['damage-radius', 'damageRadius'], ['damage-u', 'damageU'], ['damage-v', 'damageV']]) {
    $(id).addEventListener('input', (e) => {
      state[key] = Number(e.target.value);
      $(id + '-v').textContent = fmt(state[key]);
      rebuild();
    });
  }
  for (const [id, key] of [['host-spread', 'hostSpread'], ['host-lift', 'hostLift']]) {
    $(id).addEventListener('input', (e) => {
      state[key] = Number(e.target.value);
      $(id + '-v').textContent = fmt(state[key]);
      rebuild();
    });
  }
  $('knots').addEventListener('click', () => { state.knots = !state.knots; syncControls(); rebuild(); });
  $('debug').addEventListener('click', () => { state.debug = !state.debug; syncControls(); rebuild(); });
  $('light').addEventListener('click', () => {
    state.lighting = state.lighting === 'L0' ? 'L1' : 'L0';
    applyLight(); syncControls();
  });
  for (const m of ['far', 'mid', 'near', 'orbit']) {
    $('cam-' + m).addEventListener('click', () => {
      state.cameraMode = m;
      if (m === 'orbit') { orbit.radius = 15; orbit.theta = 0; orbit.phi = 0.12; }
      applyCamera(); syncControls();
    });
  }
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
    study: 'g02-tension',
    kernel: KERNEL_VERSION,
    preset: state.preset,
    seed: state.seed,
    params: networkParams(),
    anchors: network ? network.anchors.map((a) => ({ id: a.id, kind: a.kind, position: a.position, normal: a.normal, radius: a.radius, attach: a.attach })) : [],
    hostOffsets: { spread: state.hostSpread, lift: state.hostLift, layout: PRESET_LAYOUTS[state.preset] },
    view: {
      camera: state.cameraMode, lighting: state.lighting,
      cameraState: cameraState(),
      membrane: state.membrane, knots: state.knots, debug: state.debug,
    },
    geometryHash,
    stats: statsNow(),
  };
}

function cameraState() {
  const target = camera.userData.lookTarget || [0, 1.8, 0];
  return {
    mode: state.cameraMode,
    position: camera.position.toArray().map((n) => +n.toFixed(4)),
    target: target.map((n) => +n.toFixed(4)),
    distance: +camera.position.distanceTo(new THREE.Vector3(target[0], target[1], target[2])).toFixed(4),
    fov: camera.fov,
  };
}

function bindDebugKeys() {
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'd') { state.debug = !state.debug; syncControls(); rebuild(); }
  });
}

// ------------------------------------------------------------------ loop ----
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
  if (++frames % 20 === 0) updateStats();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------------ init ----
function populateControls() {
  for (const name of Object.keys(PRESETS)) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name === 'bridge-net' ? 'Bridge Net' : name === 'suspended-canopy' ? 'Suspended Canopy' : 'Broken Weave';
    $('preset').appendChild(opt);
  }
}

function applyUIVisibility() {
  document.body.classList.toggle('ui-hidden', !state.ui);
}

function init() {
  const params = new URLSearchParams(location.search);
  state.ui = params.get('ui') !== '0';
  applyUIVisibility();
  $('version').textContent = KERNEL_VERSION;
  populateControls();
  bindControls();
  bindOrbit();
  bindDebugKeys();
  applyLight();
  applyPreset('bridge-net');
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
}

init();

// ------------------------------------------------------- inspection surface -
function summary() {
  if (!network) return null;
  return {
    preset: state.preset,
    layout: network.layout,
    version: network.version,
    seed: network.seed,
    bounds: network.bounds,
    anchors: network.anchors.map((a) => ({ id: a.id, position: a.position, attach: a.attach, meta: a.meta })),
    stats: network.stats,
    geometryHash,
  };
}

window.g02TensionLab = {
  KERNEL_VERSION,
  ready: true,
  get state() { return { ...state }; },
  get stats() { return statsNow(); },
  get summary() { return summary(); },
  get scene() { return scene; },
  get camera() { return camera; },
  get group() { return netGroup; },
  get network() { return network; },
  get hosts() { return hosts; },
  setPreset(name) { applyPreset(name); return summary(); },
  setSeed(seed) { state.seed = clamp(Math.floor(seed) || 0, 0, 4294967295); $('seed').value = state.seed; rebuild(); return summary(); },
  setParam(name, value) {
    if (!(name in state)) throw new Error('unknown parameter ' + name);
    state[name] = value;
    syncControls();
    rebuild();
    return summary();
  },
  setDamage({ strength, radius, u, v } = {}) {
    if (strength !== undefined) state.damageStrength = strength;
    if (radius !== undefined) state.damageRadius = radius;
    if (u !== undefined) state.damageU = u;
    if (v !== undefined) state.damageV = v;
    syncControls();
    rebuild();
    return summary();
  },
  setHostOffsets({ spread, lift } = {}) {
    if (spread !== undefined) state.hostSpread = spread;
    if (lift !== undefined) state.hostLift = lift;
    syncControls();
    rebuild();
    return summary();
  },
  setCamera(mode) {
    if (mode !== 'orbit') {
      const table = currentCamTable();
      if (!table[mode]) throw new Error('unknown camera ' + mode);
    }
    state.cameraMode = mode;
    if (mode === 'orbit') { orbit.radius = 15; orbit.theta = 0; orbit.phi = 0.12; }
    applyCamera();
    syncControls();
    return cameraState();
  },
  setMembrane(value) { state.membrane = clamp(Number(value) || 0, 0, 1); syncControls(); rebuild(); return summary(); },
  setKnots(on) { state.knots = !!on; syncControls(); rebuild(); return summary(); },
  setDebug(on) { state.debug = !!on; syncControls(); rebuild(); return summary(); },
  setLighting(mode) { state.lighting = mode; applyLight(); syncControls(); return summary(); },
  setUI(show) { state.ui = !!show; applyUIVisibility(); return state.ui; },
  cameraState,
  exportConfig,
  anchorsNow() { return network ? network.anchors.map((a) => ({ ...a })) : []; },
  regenerate() { rebuild(); return summary(); },
};
