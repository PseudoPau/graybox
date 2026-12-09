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
scene.background = new THREE.Color('#f1eee6');
scene.fog = new THREE.Fog('#f1eee6', 20, 70);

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
// Loose paper sheets on the floor, reusing the host palette.
const sheetMat = new THREE.MeshStandardMaterial({ color: '#e9e3d4', roughness: 0.96, metalness: 0 });
for (const [x, z, w, d, rot] of [
  [-6.2, 2.8, 3.2, 2.1, 0.5],
  [5.6, -2.6, 2.7, 1.8, -0.35],
  [1.2, 3.9, 2.2, 1.5, 0.2],
]) {
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, d), sheetMat);
  sheet.position.set(x, 0.018, z);
  sheet.rotation.y = rot;
  sheet.receiveShadow = true;
  backdrop.add(sheet);
}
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

// --------------------------------------------------------------- camera ----
const CAMS = {
  'bridge-net': {
    far: { pos: [1.35, 4.75, 16.2], target: [-0.05, 1.95, 0.25], fov: 34 },
    mid: { pos: [0.7, 3.8, 10.8], target: [-0.1, 2.1, 0.25], fov: 36 },
    near: { pos: [-1.45, 2.45, 3.4], target: [-3.85, 2.1, 0.6], fov: 42 },
    context: { pos: [8.6, 4.5, 11.4], target: [0.1, 1.9, 0.15], fov: 38 },
  },
  'suspended-canopy': {
    far: { pos: [1.9, 4.5, 13.6], target: [0.3, 2.35, -0.85], fov: 36 },
    mid: { pos: [1.0, 3.5, 9.2], target: [0.3, 2.45, -0.8], fov: 38 },
    near: { pos: [2.45, 2.4, 4.35], target: [3.35, 2.6, 0.35], fov: 44 },
    context: { pos: [0.7, 0.85, 5.4], target: [0.15, 2.45, -1.4], fov: 47 },
  },
  'broken-weave': {
    far: { pos: [1.7, 5.3, 16.8], target: [-0.05, 2.0, 0.35], fov: 34 },
    mid: { pos: [0.8, 3.7, 10.0], target: [-0.2, 2.15, 0.3], fov: 36 },
    near: { pos: [-0.2, 2.6, 4.6], target: [-1.9, 2.2, 0.5], fov: 42 },
    context: { pos: [8.4, 4.4, 10.8], target: [0.0, 1.95, 0.2], fov: 38 },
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
  // Membrane. Canopy: one translucent fabric skin. Broken weave: torn paper
  // PATCHES over a subset of surviving cells so the holes read as torn material
  // with ragged flapping edges instead of a uniform gauze sheet.
  if (state.membrane > 0.01 && net.cells.length) {
    const cellCount = net.cells.length / 4;
    const isBroken = state.preset === 'broken-weave';
    const cellHash = (c) => {
      let n = Math.imul(c + 17, 2654435761) | 0;
      n = Math.imul(n ^ (n >>> 15), 0x7feb352d);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    };
    const kept = [];
    for (let c = 0; c < cellCount; c++) {
      if (isBroken) {
        if (cellHash(c) < Math.min(1, state.membrane)) kept.push(c);
      } else {
        kept.push(c);
      }
    }
    if (kept.length) {
      const positions = new Float32Array(kept.length * 4 * 3);
      for (let k = 0; k < kept.length; k++) {
        for (let v = 0; v < 4; v++) {
          const n = net.cells[kept[k] * 4 + v];
          positions[(k * 4 + v) * 3] = net.positions[n * 3];
          positions[(k * 4 + v) * 3 + 1] = net.positions[n * 3 + 1];
          positions[(k * 4 + v) * 3 + 2] = net.positions[n * 3 + 2];
        }
      }
      const indices = new Uint32Array(kept.length * 6);
      for (let k = 0; k < kept.length; k++) {
        const a = k * 4;
        indices[k * 6] = a; indices[k * 6 + 1] = a + 1; indices[k * 6 + 2] = a + 2;
        indices[k * 6 + 3] = a; indices[k * 6 + 4] = a + 2; indices[k * 6 + 5] = a + 3;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setIndex(new THREE.BufferAttribute(indices, 1));
      geo.computeVertexNormals();
      const mat = membraneMaterial.clone();
      mat.opacity = isBroken ? 0.55 + 0.4 * state.membrane : 0.25 + 0.62 * state.membrane;
      mat.depthWrite = mat.opacity > 0.72;
      mat.transparent = true;
      mat.side = THREE.DoubleSide;
      const mesh = new THREE.Mesh(geo, mat);
      // Transparent paper must not cast a solid tarp shadow; the net fibres do
      // the shadowing and the membrane only tints the surface.
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.name = 'membrane';
      group.add(mesh);
      mesh.userData.ownedMaterial = mat;
    }
  }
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
  state.membrane = name === 'bridge-net' ? 0 : name === 'suspended-canopy' ? 0.62 : 0.72;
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
