// Graybox Alpha — candidate-specific world patch (D066).
//
// Loaded by world-alpha/world.html. Imports the D032 backbone (which builds the
// complete world), then:
//   V01  removes the seven bearing columns (passage.js `for(const b of C.bearings)box(b)`)
//        and their C-band relay ribbons/lines that block the viewport near +1;
//   V02  removes the districts' repeated slab/vertical-member loops (world-scene.js
//        scope C custom meshes and graphite lines), keeping the distinct specimen bodies;
//   NEW  builds authored constructions on the same route, grounded on the real
//        terrain: a layered cut mass + lifted sheet + water basin at the +2..+4
//        crossing anchor, an approach frame of low stratified banks around the
//        black square (+2..0), and two macro landforms for +4..+6.
//
// Research basis: D057–D063 (strata thickness, lifted skins with real supports,
// water level lines, slit compression), Finnegan/Lebbeus Woods/Perry Kulper
// language (independent landforms, attachment, section/projection), Malevich
// black square as the origin object (kept, not rebuilt).
//
// Navigation (D040/D045) is untouched: no camera change, no rail change.

import '../production-recollection/passage.js';
import { terrainHeight } from '../production-recollection/world-model.js';

const ready = new Promise((resolve) => {
  const poll = setInterval(() => {
    if (window.__alpha && window.world) { clearInterval(poll); resolve(window.__alpha); }
  }, 50);
});
const A = await ready;
const THREE = A.THREE;
const scene = A.scene;

// ---------------------------------------------------------------- materials -
const disposables = [];
function mat(color, opts = {}) {
  const m = new THREE.MeshStandardMaterial({
    color, roughness: opts.rough ?? 0.93, metalness: opts.metal ?? 0,
    side: THREE.DoubleSide, flatShading: !!opts.flat,
    transparent: opts.opacity !== undefined, opacity: opts.opacity ?? 1,
  });
  disposables.push(m);
  return m;
}
const P = {
  plaster: mat(0xece7da),
  chalk: mat(0xe1dbc8),
  pale: mat(0xd9d3c2),
  warm: mat(0xcbb79b),
  strata: [mat(0xefe9dc), mat(0xe7cfae), mat(0xdcb3a6), mat(0xc69478), mat(0x9aa08a), mat(0x9fb4b8), mat(0xe3d9c6)],
  under: mat(0x6f6151),
  underDark: mat(0x4b4440),
  ink: mat(0x24332f, { rough: 0.8 }),
  water: mat(0x3f5b63, { rough: 0.06, metal: 0.35 }),
  waterDeep: mat(0x22363c, { rough: 0.4 }),
  metal: mat(0x6d7069, { rough: 0.5, metal: 0.35 }),
  glass: mat(0xdfe6e0, { rough: 0.12, metal: 0.05, opacity: 0.28 }),
};

const stats = { removed: 0, keptC: 0, added: 0 };

function tag(o, scope = 'C') {
  o.userData.scope = scope;
  o.traverse((c) => { c.userData.scope = scope; });
  return o;
}
function add(o, parent = scene) {
  parent.add(o);
  stats.added++;
  return o;
}
function box(w, h, d, m) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
function rod(r, len, m) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), m);
  o.castShadow = true;
  return o;
}

// ------------------------------------------------------- V01/V02 removals ---
// V01: the bearing columns are BoxGeometry meshes whose world position matches
// the seven C.bearings anchors (passage.js line 59). The relay ribbons and lines
// are scope-C custom geometry derived from the same bearings.
// V02: the districts' level loops are scope-C custom meshes + Lines; the distinct
// specimen bodies are primitive geometries outside scope C, so they are kept.
function removeByScope() {
  const toRemove = [];
  scene.traverse((o) => {
    const scope = o.userData.scope || (o.material && o.material.userData && o.material.userData.scope);
    if (scope !== 'C') return;
    const isCustom = o.geometry && o.geometry.type === 'BufferGeometry';
    const isLine = o.isLine || o.isLineSegments;
    if (isCustom || isLine) toRemove.push(o);
  });
  for (const o of toRemove) {
    if (o.parent) o.parent.remove(o);
    stats.removed++;
  }
}
function removeBearingBoxes() {
  // bearing boxes live in scope B as BoxGeometry at the bearing centres and are
  // the V01 occluders; identify by the seven authored anchors.
  const anchors = [[-4.1, 0.8, 5.5], [3.2, 0.7, 3.1], [-2.0, 4.1, 3.2], [-1.0, -1.15, 2.6],
    [-4.2, 2.4, -1.3], [3.8, 3.0, -2.4], [-1.0, 5.8, -1.4]];
  const hits = [];
  scene.traverse((o) => {
    if (!o.isMesh || !o.geometry || o.geometry.type !== 'BoxGeometry') return;
    const scope = o.userData.scope || (o.material && o.material.userData && o.material.userData.scope);
    if (scope !== 'B') return;
    const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    for (const a of anchors) {
      if (Math.abs(p.x - a[0]) < 0.02 && Math.abs(p.y - a[1]) < 0.02 && Math.abs(p.z - a[2]) < 0.02) { hits.push(o); break; }
    }
  });
  for (const o of hits) { if (o.parent) o.parent.remove(o); stats.removed++; }
  return hits.length;
}

const removedBearings = removeBearingBoxes();
removeByScope();

// ------------------------------------------------------------ construction ---
// A layered geological cut mass: real strata thickness, one exposed cut face,
// jagged per-layer edge, thin section lines along the contacts.
function layeredMass({ x, z, base, w, d, h, layers, turn = 0, strata = P.strata, taper = 0.94 }) {
  const g = new THREE.Group();
  g.position.set(x, base, z);
  g.rotation.y = turn;
  let y = 0;
  const th = h / layers;
  for (let i = 0; i < layers; i++) {
    const k = i / Math.max(1, layers - 1);
    const lw = w * (1 - (1 - taper) * k) * (1 + 0.03 * Math.sin(i * 2.3));
    const ld = d * (1 - (1 - taper) * k * 0.6);
    const jag = 0.05 * w * Math.sin(i * 1.7 + 0.5);
    const m = box(lw, th * 0.98, ld, strata[i % strata.length]);
    m.position.set(jag, y + th * 0.5, jag * 0.4);
    g.add(m);
    if (i > 0) {
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-lw / 2, y - th * 0.02, ld / 2 + 0.02),
          new THREE.Vector3(lw / 2, y - th * 0.02, ld / 2 + 0.02),
        ]), P.ink);
      g.add(line);
    }
    y += th;
  }
  return { group: g, top: h, halfW: w / 2, halfD: d / 2 };
}

// A thin lifted sheet with a dark underside, rooted on a mass edge and supported
// by poles that meet the sampled underside.
function liftedSheet({ x, y, z, w, d, lift, curl, turn = 0, topMat = P.chalk, underMat = P.under, poles = 2, drape = 0.35 }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = turn;
  const nu = 24, nv = 12;
  const pos = [], idx = [];
  for (let j = 0; j <= nv; j++) {
    const v = j / nv;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const px = (u - 0.5) * w;
      const pz = v * d;
      let py = lift * (v ** 1.35) + curl * Math.sin(2.4 * Math.PI * u + 0.3) * (v ** 1.1);
      py += 0.5 * (v ** 3) * (0.5 + 0.5 * Math.sin(u * 6.5 + 0.6));
      py -= drape * (v ** 2.6) * (0.6 + 0.4 * Math.sin(u * 3.0));
      pos.push(px, py, pz);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i;
    idx.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const top = new THREE.Mesh(geo, topMat);
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);
  // underside shell (offset down, dark)
  const geo2 = geo.clone();
  const p2 = geo2.attributes.position;
  for (let i = 0; i < p2.count; i++) p2.setY(i, p2.getY(i) - 0.05);
  geo2.computeVertexNormals();
  const under = new THREE.Mesh(geo2, underMat);
  under.castShadow = false;
  g.add(under);
  // poles
  for (let k = 1; k <= poles; k++) {
    const u = 0.25 + (k - 1) * 0.45;
    const v = 0.55;
    const px = (u - 0.5) * w;
    const pz = v * d;
    let py = lift * (v ** 1.35) + curl * Math.sin(2.4 * Math.PI * u + 0.3) * (v ** 1.1);
    py += 0.5 * (v ** 3) * (0.5 + 0.5 * Math.sin(u * 6.5 + 0.6));
    py -= drape * (v ** 2.6) * (0.6 + 0.4 * Math.sin(u * 3.0));
    const pole = rod(0.035, py - 0.06 > 0.2 ? py - 0.06 : 0.2, P.metal);
    pole.position.set(px, py / 2, pz);
    g.add(pole);
  }
  return g;
}

// A level water surface with a darker depth plane below; the shoreline is a
// thin ink curve at the basin rim.
function waterBasin({ x, z, base, w, d, level, turn = 0 }) {
  const g = new THREE.Group();
  g.position.set(x, base + level, z);
  g.rotation.y = turn;
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 24, 16), P.water);
  surf.rotation.x = -Math.PI / 2;
  surf.receiveShadow = true;
  g.add(surf);
  const depth = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, d * 0.96), P.waterDeep);
  depth.rotation.x = -Math.PI / 2;
  depth.position.y = -0.35;
  g.add(depth);
  const rim = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-w / 2, 0.01, -d / 2), new THREE.Vector3(w / 2, 0.01, -d / 2),
      new THREE.Vector3(w / 2, 0.01, d / 2), new THREE.Vector3(-w / 2, 0.01, d / 2),
    ]), P.ink);
  g.add(rim);
  return g;
}

// A precise thin frame (Lebbeus Woods: explicit attachment and support).
function frame({ x, z, base, h, w, turn = 0 }) {
  const g = new THREE.Group();
  g.position.set(x, base, z);
  g.rotation.y = turn;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = rod(0.05, h, P.metal);
    leg.position.set(sx * w / 2, h / 2, sz * w / 2);
    g.add(leg);
  }
  for (let k = 1; k <= 3; k++) {
    const y = (h / 4) * k;
    const brace = box(w, 0.04, 0.04, P.metal);
    brace.position.set(0, y, -w / 2);
    g.add(brace);
    const brace2 = brace.clone();
    brace2.position.z = w / 2;
    g.add(brace2);
  }
  return g;
}

// ------------------------------------------------------------- compositions -
// A: layered cut mass + lifted sheet + water basin + frame (D057–D063 language),
// used at the +2..+4 crossing and at the macro anchors with different scale.
function cutComposition({ x, z, scale, turn = 0, variant = 0 }) {
  const base = terrainHeight(x, z);
  const g = new THREE.Group();
  const mass = layeredMass({
    x: x - scale * 0.9, z: z - scale * 0.5, base, w: scale * 2.4, d: scale * 1.9,
    h: scale * (1.35 + variant * 0.15), layers: 7 + variant * 2, turn: turn + 0.12,
  });
  g.add(mass.group);
  const sheet = liftedSheet({
    x: x + scale * 0.15, y: base + mass.top * 0.82, z: z - scale * 0.15,
    w: scale * 2.6, d: scale * 1.7, lift: scale * 0.55, curl: scale * 0.22,
    turn: turn - 0.15, poles: 2 + variant, drape: scale * 0.18,
  });
  g.add(sheet);
  const water = waterBasin({
    x: x + scale * 0.55, z: z + scale * 0.55, base, w: scale * 2.2, d: scale * 1.5,
    level: scale * 0.02, turn: turn + 0.05,
  });
  g.add(water);
  const fr = frame({ x: x + scale * 1.1, z: z - scale * 0.6, base, h: scale * 0.85, w: scale * 0.5, turn });
  g.add(fr);
  return g;
}

// B: approach frame near the black square — two low stratified banks flanking the
// axis and a thin high sheet crossing; the centre stays open so the square reads.
function approachFrame() {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const x = side * 6.2;
    const z = 14.5;
    const base = terrainHeight(x, z);
    const bank = layeredMass({
      x, z, base, w: 4.8, d: 10, h: 2.2, layers: 5,
      turn: side * 0.22, taper: 0.9,
    });
    g.add(bank.group);
    // water strip at the bank toe
    const wb = waterBasin({ x: x + side * 2.6, z: z + 2.5, base: base + 0.02, w: 3.2, d: 7, level: 0.05, turn: side * 0.1 });
    g.add(wb);
    const fr = frame({ x: x + side * 3.4, z: z - 3.5, base, h: 2.1, w: 0.9, turn: side * 0.2 });
    g.add(fr);
  }
  // a thin sheet spanning overhead, above the sightline
  const sheet = liftedSheet({
    x: 0, y: 4.7, z: 14.5, w: 17, d: 8, lift: 1.4, curl: 0.6, turn: 0.05,
    topMat: P.chalk, underMat: P.under, poles: 2, drape: 0.4,
  });
  g.add(sheet);
  return g;
}

// C: macro landforms for +4..+6 — independent bodies that break the single
// continuous surface; a cut massif with a lifted sheet, and a slit pair.
function macroLandform({ x, z, scale, turn = 0, kind = 'massif' }) {
  const base = terrainHeight(x, z);
  const g = new THREE.Group();
  if (kind === 'massif') {
    const mass = layeredMass({
      x, z, base, w: scale * 2.2, d: scale * 1.8, h: scale * 1.6, layers: 9,
      turn, taper: 0.88,
    });
    g.add(mass.group);
    const sheet = liftedSheet({
      x: x + scale * 0.3, y: base + mass.top * 0.9, z: z + scale * 0.2,
      w: scale * 2.8, d: scale * 1.9, lift: scale * 0.7, curl: scale * 0.28,
      turn: turn + 0.1, poles: 3, drape: scale * 0.2,
    });
    g.add(sheet);
    const water = waterBasin({ x: x + scale * 0.6, z: z + scale * 0.9, base, w: scale * 2.4, d: scale * 1.6, level: scale * 0.03, turn: turn - 0.1 });
    g.add(water);
  } else {
    // slit: two tall masses with a narrow gap along the axis
    for (const side of [-1, 1]) {
      const m = layeredMass({
        x: x + side * scale * 0.5, z, base, w: scale * 0.9, d: scale * 2.4,
        h: scale * (1.7 + 0.2 * (side > 0 ? 1 : 0)), layers: 10, turn, taper: 0.92,
      });
      g.add(m.group);
    }
    const water = waterBasin({ x, z: z + scale * 0.4, base, w: scale * 0.45, d: scale * 2.1, level: scale * 0.02, turn });
    g.add(water);
  }
  return g;
}

// -------------------------------------------------------------- apply ------
const crossing = tag(cutComposition({ x: 30, z: 108, scale: 26, turn: 0.71, variant: 1 }));
add(crossing);
const approach = tag(approachFrame());
add(approach);
const west = tag(cutComposition({ x: -340, z: 380, scale: 48, turn: -0.62, variant: 0 }));
add(west);
const macroA = tag(macroLandform({ x: -2600, z: -3400, scale: 1800, turn: 0.2, kind: 'massif' }));
add(macroA);
const macroB = tag(macroLandform({ x: 3400, z: -1800, scale: 1200, turn: -0.4, kind: 'slit' }));
add(macroB);
// quieter far residue, different form logic (a long low terrace, no canopy)
const residue = tag(layeredMass({ x: -1150, z: -1200, base: terrainHeight(-1150, -1200), w: 700, d: 420, h: 260, layers: 6, turn: 0.9, taper: 0.82 }).group);
add(residue);

window.__alphaPatch = {
  removedBearerCols: removedBearings,
  removedC: stats.removed,
  added: stats.added,
  note: 'world-alpha patch: V01/V02 removals + authored constructions (D066)',
};
console.log('[alpha] V01 bearing boxes removed:', removedBearings, '| V02/bearing C objects removed:', stats.removed, '| constructed:', stats.added);
