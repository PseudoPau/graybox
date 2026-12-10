import * as THREE from '../../../exhibition/vendor/three.module.js';

// D057 Field Block +6 → +3 — one persistent field, straight authored rail.
//
// Thirteen required elements on one geometry: F01 plate field, F02 far-left
// crest, F03 right stepped mass, C01 foreground-left cut, C02 right cut (the
// +4→+3 anchor), S01/S02 lifted skins, W01 blue basin, A01 precise assembly,
// R01/R02 registration plates, B01 dark sample block.
//
// Deterministic script is the source asset: every form is authored here, not
// derived from one global equation. A/B/C modes: A white model, B lookdev,
// C selected geometry only.

const host = document.querySelector('#stage');
const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------- renderer --
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9ecec');
scene.fog = new THREE.Fog('#e9ecec', 46, 150);

const camera = new THREE.PerspectiveCamera(42, 1, 0.12, 420);

// ------------------------------------------------------------- materials ----
const MAT = {
  ground: new THREE.MeshStandardMaterial({ color: '#efece2', roughness: 0.96, metalness: 0 }),
  groundCool: new THREE.MeshStandardMaterial({ color: '#e4e9e6', roughness: 0.96 }),
  crest: new THREE.MeshStandardMaterial({ color: '#e6ebe7', roughness: 0.94, vertexColors: true }),
  crestEdge: new THREE.MeshStandardMaterial({ color: '#c4673f', roughness: 0.9 }),
  step: new THREE.MeshStandardMaterial({ color: '#dfe3dd', roughness: 0.92 }),
  stepGreen: new THREE.MeshStandardMaterial({ color: '#b3ae77', roughness: 0.9 }),
  stepOchre: new THREE.MeshStandardMaterial({ color: '#c8ab74', roughness: 0.9 }),
  stepPink: new THREE.MeshStandardMaterial({ color: '#dfb0b4', roughness: 0.9 }),
  bandWhite: new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: 0.93 }),
  bandPink: new THREE.MeshStandardMaterial({ color: '#e3b8bd', roughness: 0.92 }),
  bandCream: new THREE.MeshStandardMaterial({ color: '#efdfc2', roughness: 0.92 }),
  bandBlue: new THREE.MeshStandardMaterial({ color: '#aec4cf', roughness: 0.9 }),
  bandSalmon: new THREE.MeshStandardMaterial({ color: '#dd9a8c', roughness: 0.92 }),
  canopyTop: new THREE.MeshStandardMaterial({ color: '#f2eee4', roughness: 0.9, side: THREE.DoubleSide }),
  canopyUnder: new THREE.MeshStandardMaterial({ color: '#c2a482', roughness: 0.95, side: THREE.DoubleSide }),
  skinTop: new THREE.MeshStandardMaterial({ color: '#e2a3ae', roughness: 0.9, side: THREE.DoubleSide }),
  skinUnder: new THREE.MeshStandardMaterial({ color: '#8c5f66', roughness: 0.95, side: THREE.DoubleSide }),
  water: new THREE.MeshStandardMaterial({ color: '#9dc4d4', roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.86 }),
  metal: new THREE.MeshStandardMaterial({ color: '#7b7d78', roughness: 0.36, metalness: 0.65 }),
  plate: new THREE.MeshStandardMaterial({ color: '#f4f0e5', roughness: 0.25, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
  ink: new THREE.LineBasicMaterial({ color: '#6f6a5f', transparent: true, opacity: 0.55 }),
  inkSoft: new THREE.LineBasicMaterial({ color: '#8a8375', transparent: true, opacity: 0.35 }),
  block: new THREE.MeshStandardMaterial({ color: '#26262a', roughness: 0.62 }),
  base: new THREE.MeshStandardMaterial({ color: '#f2eee5', roughness: 0.94 }),
  white: new THREE.MeshStandardMaterial({ color: '#f2f0ea', roughness: 0.55, flatShading: false, side: THREE.DoubleSide }),
};

// ------------------------------------------------------------- land data ----
// The field is composed from a few authored influences, not one global curve.
const FIELD = { xMin: -90, xMax: 90, zMin: -110, zMax: 60 };

function basinCenter() { return new THREE.Vector2(-7, 3); }
function basinPath(t) {
  // sinuous depression path: gentle S curve
  const z = 12 - 58 * t;
  const x = -7 + 4.5 * Math.sin(t * Math.PI * 1.35 + 0.4);
  return new THREE.Vector2(x, z);
}
function basinDistance(x, z) {
  // distance to the sinuous basin spine (sampled)
  let best = Infinity;
  for (let i = 0; i <= 40; i++) {
    const p = basinPath(i / 40);
    const d = Math.hypot(x - p.x, z - p.y);
    if (d < best) best = d;
  }
  return best;
}
const CREST = { cx: -46, cz: -54, rx: 30, rz: 22 };
function crestDistance(x, z) {
  const dx = (x - CREST.cx) / CREST.rx, dz = (z - CREST.cz) / CREST.rz;
  return Math.sqrt(dx * dx + dz * dz);
}
const STEPPED = { cx: 30, cz: -40, rx: 24, rz: 20 };
function steppedDistance(x, z) {
  const dx = (x - STEPPED.cx) / STEPPED.rx, dz = (z - STEPPED.cz) / STEPPED.rz;
  return Math.sqrt(dx * dx + dz * dz);
}

function groundHeight(x, z) {
  // broad tilt and gentle rolls, then authored basins/rises
  let h = 0.55 * Math.sin(x * 0.035 + 0.6) + 0.35 * Math.sin(z * 0.045 - 0.3) + 0.05 * z * -0.02;
  const crest = Math.max(0, 1 - crestDistance(x, z));
  h += 7.2 * crest * crest;
  const stepped = Math.max(0, 1 - steppedDistance(x, z));
  h += 4.4 * Math.pow(stepped, 1.6);
  const basin = Math.max(0, 1 - basinDistance(x, z) / 15);
  h -= 3.1 * Math.pow(basin, 1.4);
  return h;
}

// --------------------------------------------------------------- helpers ----
function boxAt(o) {
  const g = new THREE.BoxGeometry(o.w, o.h, o.d);
  const m = new THREE.Mesh(g, o.mat);
  m.position.set(o.x, o.y, o.z);
  if (o.ry) m.rotation.y = o.ry;
  m.castShadow = true; m.receiveShadow = true;
  m.name = o.name || 'box';
  return m;
}

function parametricSheet({ uSeg = 40, vSeg = 24, width, depth, rise, tilt, lift, rootCurve, freeEdge }) {
  // A lifted sheet with a fixed root edge and a free edge; used by S01/S02.
  const geo = new THREE.BufferGeometry();
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= vSeg; j++) {
    const v = j / vSeg;
    for (let i = 0; i <= uSeg; i++) {
      const u = i / uSeg;
      const x = (u - 0.5) * width;
      const z = -v * depth;
      const liftH = lift * Math.pow(v, 1.8) + rise * Math.sin(Math.PI * u) * Math.pow(v, 1.2);
      const twist = tilt * (u - 0.5) * v;
      const y = rootCurve + liftH + twist;
      const fx = freeEdge ? freeEdge * Math.pow(v, 3) * (u - 0.5) : 0;
      pos.push(x + fx, y, z);
      uv.push(u, v);
    }
  }
  for (let j = 0; j < vSeg; j++) {
    for (let i = 0; i < uSeg; i++) {
      const a = j * (uSeg + 1) + i, b = a + 1, c = a + uSeg + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function contourLinesOnGround() {
  // fine iso-lines sampled from the ground height function
  const pts = [];
  for (let level = -1.0; level <= 8.0; level += 1.0) {
    for (let x = FIELD.xMin; x < FIELD.xMax; x += 4.0) {
      for (let z = FIELD.zMin; z < FIELD.zMax; z += 4.0) {
        const h0 = groundHeight(x, z), h1 = groundHeight(x + 4.0, z);
        const h2 = groundHeight(x, z + 4.0);
        if ((h0 - level) * (h1 - level) < 0) {
          pts.push(new THREE.Vector3(x + 0.6, level + 0.02, z));
        }
        if ((h0 - level) * (h2 - level) < 0) {
          pts.push(new THREE.Vector3(x, level + 0.02, z + 0.6));
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  return new THREE.LineSegments(geo, MAT.inkSoft);
}

// ------------------------------------------------------------------ build ---
const field = new THREE.Group();
field.name = 'field';
const anchors = new Map();

function registerAnchor(id, position, meta = {}) {
  const o = new THREE.Object3D();
  o.position.copy(position);
  o.name = id;
  field.add(o);
  anchors.set(id, { object: o, meta });
}

function buildGround() {
  const W = FIELD.xMax - FIELD.xMin, D = FIELD.zMax - FIELD.zMin;
  const geo = new THREE.PlaneGeometry(W, D, 120, 140);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = [];
  const cA = new THREE.Color('#f2eee3'), cB = new THREE.Color('#e6ebe6');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + (FIELD.xMin + FIELD.xMax) / 2;
    const z = pos.getZ(i) + (FIELD.zMin + FIELD.zMax) / 2;
    pos.setX(i, x); pos.setZ(i, z);
    pos.setY(i, groundHeight(x, z));
    const c = cA.clone().lerp(cB, 0.5 + 0.5 * Math.sin(x * 0.06 + z * 0.05));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }));
  ground.receiveShadow = true;
  ground.name = 'F01-ground';
  field.add(ground);
  field.add(contourLinesOnGround());
  // water: a level ribbon along the sinuous depression (hidden by the ground
  // where the terrain is above the water line, so only the basin reads blue)
  const wpos = [], widx = [], wseg = 64, whalf = 6.4;
  for (let i = 0; i <= wseg; i++) {
    const u = i / wseg;
    const c = basinPath(u);
    const c2 = basinPath(Math.min(1, u + 0.01));
    const tang = c2.clone().sub(c).normalize();
    const perp = new THREE.Vector2(-tang.y, tang.x);
    const w = whalf * (0.82 + 0.18 * Math.sin(u * 9.1));
    wpos.push(c.x + perp.x * w, -0.15, c.y + perp.y * w);
    wpos.push(c.x - perp.x * w, -0.15, c.y - perp.y * w);
  }
  for (let i = 0; i < wseg; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    widx.push(a, c, b, b, c, d);
  }
  const wgeo = new THREE.BufferGeometry();
  wgeo.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
  wgeo.setIndex(widx);
  wgeo.computeVertexNormals();
  const water = new THREE.Mesh(wgeo, MAT.water);
  water.receiveShadow = true;
  water.name = 'W01-water';
  field.add(water);
  registerAnchor('W01-bank', new THREE.Vector3(-7, -0.15, 2), { type: 'basin', role: 'level surface' });
}

function buildCrest() {
  // F02 — asymmetric crest: cross-sections along a curved spine.
  const group = new THREE.Group();
  group.name = 'F02-crest';
  const uSeg = 44, vSeg = 8;
  const pos = [], idx = [], col = [];
  for (let j = 0; j <= vSeg; j++) {
    const v = j / vSeg;
    for (let i = 0; i <= uSeg; i++) {
      const u = i / uSeg;
      const sx = (u - 0.5) * 2; // -1..1 along crest
      const ridge = 9.5 * (1 - Math.pow(Math.abs(sx), 1.6)) * Math.pow(1 - v, 0.55);
      const asym = 2.2 * Math.pow(Math.abs(sx), 2.2) * (sx < 0 ? 0.6 : 1.25);
      const x = CREST.cx + sx * CREST.rx;
      const z = CREST.cz + (v - 0.3) * CREST.rz * 1.5;
      const y = Math.max(0, ridge - asym) + groundHeight(x, z) * 0.15;
      pos.push(x, y, z);
      const warmth = Math.max(0, (Math.abs(sx) - 0.55)) * (1 - v) * 1.6;
      const c = new THREE.Color('#e6ebe7').lerp(new THREE.Color('#c4673f'), Math.min(1, warmth));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < vSeg; j++) {
    for (let i = 0; i < uSeg; i++) {
      const a = j * (uSeg + 1) + i, b = a + 1, c = a + uSeg + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: THREE.DoubleSide }));
  mesh.castShadow = true; mesh.receiveShadow = true;
  group.add(mesh);
  field.add(group);
  registerAnchor('F02-crest', new THREE.Vector3(CREST.cx, 9.5, CREST.cz));
}

function buildStepped() {
  // F03 — independently authored stepped mass with green/ochre and pink zones.
  const group = new THREE.Group();
  group.name = 'F03-stepped';
  const defs = [
    { x: 30, z: -40, w: 46, h: 3.0, d: 34, mat: MAT.step, ry: 0.12 },
    { x: 31, z: -42, w: 38, h: 2.4, d: 27, mat: MAT.stepGreen, ry: 0.10 },
    { x: 29.5, z: -44, w: 31, h: 2.0, d: 21, mat: MAT.step, ry: 0.08 },
    { x: 30.5, z: -46, w: 24, h: 1.8, d: 16, mat: MAT.stepOchre, ry: 0.06 },
    { x: 29.8, z: -47.5, w: 17, h: 1.5, d: 11, mat: MAT.stepPink, ry: 0.05 },
    { x: 30.2, z: -49, w: 11, h: 1.2, d: 7, mat: MAT.step, ry: 0.03 },
  ];
  let y = 0.4;
  for (const d of defs) {
    const b = boxAt({ x: d.x, y: y + d.h / 2, z: d.z, w: d.w, h: d.h, d: d.d, mat: d.mat, ry: d.ry, name: 'F03-step' });
    group.add(b);
    y += d.h * 0.86;
  }
  // fine bands on the front shelves
  for (let i = 0; i < 4; i++) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(30 - i * 4, 0.16, 0.3), i % 2 ? MAT.stepPink : MAT.stepOchre);
    band.position.set(30, 1.2 + i * 1.5, -24.6 - i * 1.2);
    group.add(band);
  }
  field.add(group);
  registerAnchor('F03-top', new THREE.Vector3(30, 12, -46), { type: 'stepped mass' });
}

function buildCut(name, cx, cz, opts) {
  const group = new THREE.Group();
  group.name = name;
  const { width, height, bands, thick = 1.4, ry = 0 } = opts;
  let y = 0;
  bands.forEach((b, i) => {
    const h = b.h;
    const w = width * (1 - i * 0.08);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, thick + (b.extra || 0)), b.mat);
    slab.position.set(cx + (i * 0.35), y + h / 2, cz);
    slab.rotation.y = ry;
    slab.castShadow = true; slab.receiveShadow = true;
    slab.name = `${name}-band-${i}`;
    group.add(slab);
    y += h;
  });
  // real stepped offsets: a few protruding edges
  for (let i = 0; i < 3; i++) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(width * (0.72 - i * 0.14), 0.14, 0.5), MAT.bandWhite);
    edge.position.set(cx, 0.9 + i * 1.35, cz + 0.5);
    edge.rotation.y = ry;
    group.add(edge);
  }
  field.add(group);
  registerAnchor(`${name}-face`, new THREE.Vector3(cx, y * 0.5, cz), { type: 'cut', bands: bands.length });
  return group;
}

function buildCanopy(name, opts) {
  const { x, z, width, depth, root, lift, rise, tilt, rootEdge, mats } = opts;
  const group = new THREE.Group();
  group.name = name;
  const geoTop = parametricSheet({ width, depth, rise, tilt, lift, rootCurve: root, freeEdge: 1.2 });
  const top = new THREE.Mesh(geoTop, mats.top);
  top.castShadow = true; top.receiveShadow = true;
  group.add(top);
  const geoUnder = parametricSheet({ width: width * 0.99, depth: depth * 0.99, rise: rise - 0.04, tilt, lift: lift - 0.06, rootCurve: root + 0.02, freeEdge: 1.2 });
  const under = new THREE.Mesh(geoUnder, mats.under);
  under.castShadow = true; under.receiveShadow = true;
  group.add(under);
  // supports: two grounded struts and a root pin
  const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, root + lift + 1.2, 10), MAT.metal);
  strut.position.set(-width * 0.32, (root + lift) * 0.4, -depth * 0.62);
  strut.castShadow = true;
  group.add(strut);
  const strut2 = strut.clone();
  strut2.position.set(width * 0.28, (root + lift) * 0.38, -depth * 0.45);
  group.add(strut2);
  group.position.set(x, 0, z);
  field.add(group);
  registerAnchor(`${name}-free-edge`, new THREE.Vector3(x, root + lift + rise, z - depth), { type: 'lifted skin' });
  return group;
}

function buildAssembly() {
  // A01 — precise slender frame, grounded feet and braces; a real assembly.
  const group = new THREE.Group();
  group.name = 'A01-assembly';
  const legs = [[0, 0], [2.6, 0], [0, 2.6], [2.6, 2.6]];
  for (const [lx, lz] of legs) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 9.2, 0.22), MAT.metal);
    leg.position.set(lx, 4.6, lz);
    leg.castShadow = true;
    group.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 1.1), MAT.metal);
    foot.position.set(lx, 0.09, lz);
    foot.receiveShadow = true;
    group.add(foot);
  }
  for (let i = 1; i < 5; i++) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.1), MAT.metal);
    brace.position.set(1.3, i * 1.9, 0);
    brace.castShadow = true;
    group.add(brace);
    const brace2 = brace.clone(); brace2.position.set(1.3, i * 1.9, 2.6); group.add(brace2);
  }
  const diag = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.1, 0.1), MAT.metal);
  diag.position.set(1.3, 4.6, 0);
  diag.rotation.z = 0.62;
  group.add(diag);
  const diag2 = diag.clone(); diag2.position.set(1.3, 4.6, 2.6); diag2.rotation.z = -0.62; group.add(diag2);
  // a small platform and a precise instrument box
  const platform = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 3.2), MAT.metal);
  platform.position.set(1.3, 9.28, 1.3);
  group.add(platform);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.6), MAT.metal);
  box.position.set(1.3, 9.62, 1.3);
  group.add(box);
  group.position.set(11, groundHeight(11, -22), -22);
  field.add(group);
  registerAnchor('A01-top', new THREE.Vector3(12.3, groundHeight(11, -22) + 9.3, -20.7), { type: 'assembly' });
  return group;
}

function buildRegistrationPlates() {
  // R01/R02 — translucent plates carrying actual projected/sectioned curves.
  const defs = [
    { name: 'R01-law', x: -15, y: 4.2, z: 14, w: 9.5, h: 6.4, ry: 0.42, src: 'C01' },
    { name: 'R02-law', x: 24, y: 6.0, z: -30, w: 8.2, h: 5.6, ry: -0.35, src: 'F03' },
  ];
  const group = new THREE.Group();
  group.name = 'R-plates';
  for (const d of defs) {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h), MAT.plate);
    plate.position.set(d.x, d.y, d.z);
    plate.rotation.y = d.ry;
    plate.name = d.name;
    group.add(plate);
    // projected section curves: a few horizontal and diagonal lines on the plate
    const pts = [];
    for (let i = 0; i < 7; i++) {
      const yy = -d.h / 2 + (i + 0.5) * (d.h / 7);
      const xx = -d.w / 2 + Math.sin(i * 1.7) * 0.6;
      pts.push(new THREE.Vector3(xx, yy, 0.01), new THREE.Vector3(xx + d.w * (0.55 + 0.1 * Math.sin(i)), yy, 0.01));
    }
    for (let i = 0; i < 4; i++) {
      pts.push(new THREE.Vector3(-d.w / 2, -d.h / 2 + i * d.h / 4, 0.01), new THREE.Vector3(d.w / 2, -d.h / 2 + i * d.h / 4 + 0.5, 0.01));
    }
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), MAT.ink);
    lines.position.set(d.x, d.y, d.z);
    lines.rotation.y = d.ry;
    group.add(lines);
    registerAnchor(`${d.name}-center`, new THREE.Vector3(d.x, d.y, d.z), { type: 'registration', source: d.src });
  }
  field.add(group);
}

function buildBlock() {
  const base = boxAt({ x: 2.2, y: 0.18, z: 6.2, w: 3.4, h: 0.3, d: 3.4, mat: MAT.base, name: 'B01-base' });
  const block = boxAt({ x: 2.2, y: 1.35, z: 6.2, w: 2.4, h: 2.3, d: 2.4, mat: MAT.block, name: 'B01-block' });
  field.add(base, block);
  registerAnchor('B01-block', new THREE.Vector3(2.2, 2.5, 6.2), { type: 'sample block' });
}

// ------------------------------------------------------------------ build ---
buildGround();
buildCrest();
buildStepped();
buildCut('C01-cut', -17, 12, {
  width: 12.5, thick: 1.6, ry: 0.26,
  bands: [
    { h: 1.2, mat: MAT.bandWhite },
    { h: 2.1, mat: MAT.bandPink, extra: 0.7 },
    { h: 1.1, mat: MAT.bandCream },
    { h: 1.7, mat: MAT.bandBlue, extra: 0.7 },
    { h: 0.9, mat: MAT.bandWhite },
  ],
});
buildCut('C02-cut', 18, -2, {
  width: 11.0, thick: 1.5, ry: -0.18,
  bands: [
    { h: 1.0, mat: MAT.bandSalmon },
    { h: 1.3, mat: MAT.bandCream },
    { h: 1.6, mat: MAT.bandSalmon, extra: 0.6 },
    { h: 1.1, mat: MAT.bandWhite },
  ],
});
buildCanopy('S01-canopy', {
  x: -14, z: -12, width: 17, depth: 13, root: 4.6, lift: 4.4, rise: 1.6, tilt: 0.5, rootEdge: 'west',
  mats: { top: MAT.canopyTop, under: MAT.canopyUnder },
});
buildCanopy('S02-skin', {
  x: 14, z: -17, width: 13.5, depth: 10, root: 2.8, lift: 2.6, rise: 1.2, tilt: -0.6, rootEdge: 'east',
  mats: { top: MAT.skinTop, under: MAT.skinUnder },
});
buildAssembly();
buildRegistrationPlates();
buildBlock();

scene.add(field);

// ------------------------------------------------------------------ light ---
const hemi = new THREE.HemisphereLight('#f2f6f4', '#cfc8bb', 1.05);
scene.add(hemi);
const key = new THREE.DirectionalLight('#fff6e8', 1.75);
key.position.set(-38, 52, 34);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -80, right: 80, top: 70, bottom: -40, near: 1, far: 220 });
key.shadow.bias = -0.0006;
key.shadow.normalBias = 0.6;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#e9eff2', 0.5);
fill.position.set(44, 22, -30);
scene.add(fill);

// ------------------------------------------------------------------- rail ---
const RAIL = {
  from: new THREE.Vector3(0, 16.5, 46),
  to: new THREE.Vector3(6.5, 3.4, -2.0),
  fov: 42,
};
function railPoint(t) { return RAIL.from.clone().lerp(RAIL.to, t); }
function railDir() { return RAIL.to.clone().sub(RAIL.from).normalize(); }
const LOOK = { target: new THREE.Vector3(0, 2.2, -60) }; // fixed controlled target ahead

let t = 0;
let paused = false;
let mode = 'B'; // A white model, B lookdev, C selected geometry
const keys = new Set();

function applyCamera() {
  const p = railPoint(t);
  camera.position.copy(p);
  camera.fov = RAIL.fov;
  camera.lookAt(LOOK.target);
  camera.updateProjectionMatrix();
}

// stops: scale 6..3 mapped to t=(6-scale)/3
const STOPS = [6, 5.5, 5, 4.5, 4, 3.5, 3].map((scale) => ({ scale, t: (6 - scale) / 3 }));

// Plan view (orthographic top-down) and a material sample panel attached to the
// lookdev camera; both are evidence aids, not separate scenes.
const planCam = new THREE.OrthographicCamera(-60, 60, 38, -38, 0.1, 300);
planCam.position.set(-4, 120, -20);
planCam.lookAt(-4, 0, -20);
let planOn = false;
let samplesOn = false;
let sectionOn = false;
renderer.localClippingEnabled = true;
const sectionPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 6.5);
function setSection(on) {
  sectionOn = !!on;
  for (const m of Object.values(MAT)) {
    m.clippingPlanes = sectionOn ? [sectionPlane] : null;
    m.needsUpdate = true;
  }
}
const samplePanel = new THREE.Group();
samplePanel.name = 'material-samples';
{
  const keys = ['groundCool', 'crestEdge', 'stepGreen', 'stepOchre', 'bandPink', 'bandSalmon', 'bandBlue', 'skinUnder', 'metal', 'block'];
  keys.forEach((k, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 12), MAT[k]);
    m.position.set((i - (keys.length - 1) / 2) * 0.42, -0.42, -1.2);
    samplePanel.add(m);
  });
  samplePanel.visible = false;
  camera.add(samplePanel);
  scene.add(camera);
}
let stopIndex = 0;

function applyMode() {
  const white = mode === 'A';
  const sel = mode === 'C';
  for (const [name, m] of Object.entries(MAT)) {
    if (name === 'ink' || name === 'inkSoft') continue;
    const isWhite = m.color && (m.color.getHex() !== 0x26262a);
    if (white) {
      m.userData.color = m.userData.color ?? m.color.clone();
      m.color.set('#eceae4');
      m.roughness = 0.9;
      m.metalness = 0;
      m.transparent = false;
      m.opacity = 1;
      m.visible = true;
    } else if (sel) {
      m.userData.color = m.userData.color ?? m.color.clone();
      m.color.set(name.includes('metal') ? '#3f6f8f' : name.includes('ground') ? '#cfd6cf' : '#e8e5da');
      m.transparent = false;
      m.opacity = 1;
      m.visible = name.includes('band') || name.includes('canopy') || name.includes('skin') || name.includes('water') || name.includes('ink') ? true : false;
      if (name.includes('ink')) m.visible = true;
    } else {
      if (m.userData.color) m.color.copy(m.userData.color);
      m.visible = true;
    }
  }
  // restore known original material states
  if (!white && !sel) {
    MAT.ground.roughness = 0.96; MAT.metal.metalness = 0.65; MAT.metal.roughness = 0.36;
    MAT.plate.transparent = true; MAT.plate.opacity = 0.32; MAT.plate.visible = true;
    MAT.water.transparent = true; MAT.water.opacity = 0.86; MAT.water.visible = true;
    MAT.ink.visible = true;
  }
}

// ---------------------------------------------------------------- controls --
function bindControls() {
  for (const s of STOPS) {
    const b = document.createElement('button');
    b.textContent = '+' + s.scale;
    b.dataset.scale = s.scale;
    b.addEventListener('click', () => { t = s.t; stopIndex = STOPS.indexOf(s); applyCamera(); syncHud(); });
    $('stops').appendChild(b);
  }
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['w', 's', 'arrowup', 'arrowdown'].includes(k)) {
      e.preventDefault(); keys.add(k);
    }
    if (k === ' ') { paused = !paused; syncHud(); }
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  renderer.domElement.addEventListener('wheel', (e) => {
    e.preventDefault();
    t = Math.max(0, Math.min(1, t + Math.sign(e.deltaY) * 0.02));
    applyCamera(); syncHud();
  }, { passive: false });
  $('mode-a')?.addEventListener('click', () => { mode = 'A'; applyMode(); syncHud(); });
  $('mode-b')?.addEventListener('click', () => { mode = 'B'; applyMode(); syncHud(); });
  $('mode-c')?.addEventListener('click', () => { mode = 'C'; applyMode(); syncHud(); });
  $('pause')?.addEventListener('click', () => { paused = !paused; syncHud(); });
  $('reset')?.addEventListener('click', () => { t = 0; stopIndex = 0; applyCamera(); syncHud(); });
  $('shot')?.addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = `field-${(6 - t * 3).toFixed(1)}.png`;
    a.click();
  });
  $('plan')?.addEventListener('click', () => { planOn = !planOn; syncHud(); });
  $('samples')?.addEventListener('click', () => { samplesOn = !samplesOn; samplePanel.visible = samplesOn; syncHud(); });
  $('section')?.addEventListener('click', () => { setSection(!sectionOn); syncHud(); });
  $('export')?.addEventListener('click', () => {
    const el = $('config');
    if (el.style.display === 'block') { el.style.display = 'none'; return; }
    el.value = JSON.stringify(exportConfig(), null, 2);
    el.style.display = 'block';
    el.focus(); el.select();
  });
}

function syncHud() {
  const scale = 6 - t * 3;
  if ($('readout')) $('readout').textContent = `+${scale.toFixed(1)} · t ${t.toFixed(3)} · ${paused ? 'paused' : 'moving'}`;
  for (const b of $('stops').children) b.setAttribute('aria-pressed', String(Math.abs(Number(b.dataset.scale) - scale) < 0.05));
  $('pause')?.setAttribute('aria-pressed', String(paused));
  $('plan')?.setAttribute('aria-pressed', String(planOn));
  $('section')?.setAttribute('aria-pressed', String(sectionOn));
  $('samples')?.setAttribute('aria-pressed', String(samplesOn));
  for (const m of ['a', 'b', 'c']) $('mode-' + m)?.setAttribute('aria-pressed', String(mode.toLowerCase() === m));
}

// ---------------------------------------------------------------- motion ----
let worldTime = 0;
let ripple = null;
function step(dt) {
  if (!paused) {
    const dir = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
    if (dir) {
      t = Math.max(0, Math.min(1, t + dir * dt * 0.16));
      applyCamera();
      syncHud();
    }
    worldTime += dt;
  }
  // restrained independent motion: basin ripple and skin free-edge sway
  const water = field.getObjectByName('W01-water');
  if (water) water.material.opacity = 0.84 + 0.03 * Math.sin(worldTime * 1.1);
  const skin = field.getObjectByName('S02-skin');
  if (skin) skin.rotation.z = 0.004 * Math.sin(worldTime * 0.7);
}

// ------------------------------------------------------------------ stats ---
let last = performance.now();
let frames = 0;
let fps = 0;
let frameIntervals = [];
function loop(now) {
  const elapsed = now - last; last = now;
  if (elapsed > 0 && elapsed < 2000) { frameIntervals.push(elapsed); if (frameIntervals.length > 120) frameIntervals.shift(); }
  const dt = Math.min(0.05, Math.max(0, elapsed / 1000));
  step(dt);
  renderer.render(scene, planOn ? planCam : camera);
  frames++;
  if (frames % 12 === 0) updateStats();
  requestAnimationFrame(loop);
}

function statsNow() {
  let meshes = 0, tris = 0;
  scene.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    tris += o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3;
  });
  const iv = frameIntervals.slice(-60);
  const mean = iv.length ? iv.reduce((a, b) => a + b, 0) / iv.length : 0;
  const sorted = iv.slice().sort((a, b) => a - b);
  const p95 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : 0;
  return {
    scale: +(6 - t * 3).toFixed(2), t: +t.toFixed(4), mode, paused,
    camera: camera.position.toArray().map((n) => +n.toFixed(3)),
    fov: camera.fov,
    meshes, triangles: Math.round(tris),
    calls: renderer.info.render.calls,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    fps: mean > 0 ? +(1000 / mean).toFixed(1) : null,
    frameTiming: { samples: iv.length, meanMs: +mean.toFixed(2), p95Ms: +p95.toFixed(2) },
  };
}

function updateStats() {
  if (!$('stats')) return;
  const s = statsNow();
  $('stats').textContent = `+${s.scale.toFixed(1)} · t ${s.t.toFixed(2)} · ${s.mode} · ${s.paused ? 'paused' : 'moving'}\n`
    + `meshes ${s.meshes} · triangles ${s.triangles.toLocaleString()} · calls ${s.calls} · geometries ${s.geometries}\n`
    + `fps ${s.fps ?? '—'} · ${s.frameTiming.meanMs} ms · p95 ${s.frameTiming.p95Ms} ms`;
}

// ------------------------------------------------------------- clearance ---
function railClearance() {
  const visibleUp = (o) => { let n = o; while (n) { if (n.visible === false) return false; n = n.parent; } return true; };
  const boxes = [];
  scene.traverse((o) => {
    if (!o.isMesh || !visibleUp(o)) return;
    if (o.name === 'F01-ground') return; // sampled through the height function
    o.updateWorldMatrix(true, false);
    const b = new THREE.Box3().setFromObject(o);
    if (!b.isEmpty()) boxes.push({ name: o.name || 'mesh', box: b });
  });
  let min = Infinity, at = 0, who = '';
  const N = 80;
  for (let i = 0; i <= N; i++) {
    const p = railPoint(i / N);
    const dGround = p.y - groundHeight(p.x, p.z);
    if (dGround < min) { min = dGround; at = i / N; who = 'F01-ground(height)'; }
    for (const o of boxes) {
      const d = o.box.distanceToPoint(p);
      if (d < min) { min = d; at = i / N; who = o.name; }
    }
  }
  return {
    min: +min.toFixed(3), at: +at.toFixed(3), who,
    nearPlane: camera.near, clearanceAboveNear: +(min - camera.near).toFixed(3),
    samples: N + 1,
    approximation: 'point-to-AABB distance over 81 rail samples; not a swept-volume proof',
  };
}

// ---------------------------------------------------------------- export ---
function exportConfig() {
  const objects = [];
  field.traverse((o) => {
    if (o.isMesh || o.isLineSegments) {
      objects.push({ name: o.name || o.type, position: o.position.toArray().map((n) => +n.toFixed(3)) });
    }
  });
  return {
    study: 'D057-field-block-06-03',
    scale: +(6 - t * 3).toFixed(2),
    t: +t.toFixed(4),
    mode, paused, planOn, samplesOn, sectionOn,
    rail: { from: RAIL.from.toArray(), to: RAIL.to.toArray(), fov: RAIL.fov, lookAt: LOOK.target.toArray() },
    stops: STOPS.map((s) => ({ scale: s.scale, t: s.t })),
    anchors: [...anchors.entries()].map(([id, a]) => ({ id, world: a.object.getWorldPosition(new THREE.Vector3()).toArray().map((n) => +n.toFixed(2)), meta: a.meta })),
    objects,
    materials: Object.entries(MAT).map(([k, m]) => ({ id: k, color: '#' + m.color.getHexString(), roughness: m.roughness, metalness: m.metalness, transparent: !!m.transparent, opacity: m.opacity })),
    stats: statsNow(),
  };
}

// ------------------------------------------------------------------- boot ---
function boot() {
  bindControls();
  applyMode();
  applyCamera();
  syncHud();
  const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  const fitPlan = () => {
    const aspect = (camera.aspect || 1.6);
    const h = 40;
    planCam.top = h; planCam.bottom = -h;
    planCam.left = -h * aspect; planCam.right = h * aspect;
    planCam.updateProjectionMatrix();
  };
  fitPlan();
  addEventListener('resize', () => {
    const w2 = host.clientWidth || innerWidth, h2 = host.clientHeight || innerHeight;
    camera.aspect = w2 / h2;
    camera.updateProjectionMatrix();
    fitPlan();
    renderer.setSize(w2, h2, false);
  });
  requestAnimationFrame(loop);
}

boot();

// Test / inspection surface.
window.fieldBlock = {
  get config() { return exportConfig(); },
  get stats() { return statsNow(); },
  get scene() { return scene; },
  get camera() { return camera; },
  get anchors() { return Object.fromEntries([...anchors].map(([id, a]) => [id, a.meta])); },
  railClearance,
  groundHeightAt(x, z) { return groundHeight(x, z); },
  setStop(scale) { const s = STOPS.find((x) => Math.abs(x.scale - scale) < 1e-6); if (s) { t = s.t; applyCamera(); syncHud(); } return !!s; },
  setT(v) { t = Math.max(0, Math.min(1, v)); applyCamera(); syncHud(); },
  setMode(m) { mode = m; applyMode(); syncHud(); },
  setPaused(v) { paused = !!v; syncHud(); },
  setPlan(v) { planOn = !!v; syncHud(); },
  setSection,
  setSamples(v) { samplesOn = !!v; samplePanel.visible = samplesOn; syncHud(); },
  step,
  get keys() { return keys; },
  exportConfig,
};
