// D082 — build the d082-space variant GLB from the frozen D081 asset.
//
//   node graybox-mvp/public/final/studies/world-review-v2/space/build-variant.mjs
//
// The baseline GLB is read-only. Baseline nodes stay in the graph and are
// hidden by the runtime layers inside the D082 slice, so +9…+7 and +2…0 keep
// their original scene graph. Every added mesh is generated from the
// Morphogenesis kernel or the seeded terrain functions in this directory; the
// manifest records the source hash, hidden nodes, seeds and parameters so the
// variant can be reproduced and the baseline recovered byte-for-byte.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Glb } from './glb-node.mjs';
import { MeshBuilder, hexLinear, mix } from './glb.mjs';
import { ridgeWall, terraceMesa, floorPatch, farRange, waterSystem, approachGround, ground, PALETTE } from './terrain.mjs';
import { archFrame, rigging, supports, approachBanks, approachCliffs, spanCable, approachCairns } from './structures.mjs';
import { life } from './life.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STUDY = path.resolve(HERE, '..');
const BASE = path.join(STUDY, 'graybox-v2-patch.glb');
const OUT = path.join(STUDY, 'variant-d082-space.glb');
const MANIFEST = path.join(STUDY, 'd082-manifest.json');

const SEED = 20261212;
const HIDDEN = [
  'd081_bull_silhouette',
  'd081_corridor_frames',
  'd081_path_arches',
  'd081_path_pillars',
  'd081_flora',
  'd081_vessel_ties',
  'd080_canyon_left',
  'd080_canyon_right',
  'd080_stream_water',
  'd080_stream_bank',
  'd081_foam',
  'd081_reeds',
  'd081_river_rocks',
  'd081_river_cross_0',
  'd081_river_cross_1',
  'd081_river_cross_2',
  'd081_river_cross_3',
  'd081_ground_slabs',
  'd081_rock_spires',
];

function merge(...builders) {
  const out = new MeshBuilder();
  for (const b of builders) {
    const base = out.pos.length / 3;
    out.pos.push(...b.pos);
    out.col.push(...b.col);
    for (const i of b.idx) out.idx.push(i + base);
  }
  return out;
}
function triCount(b) { return b.idx.length / 3; }

function add(b, name, material, glb) {
  if (b.empty) throw new Error('empty mesh: ' + name);
  const geo = b.geometry();
  glb.addMesh(name, { ...geo, material, smooth: true });
  return { name, tris: triCount(b), verts: geo.positions.length / 3, material };
}

const t0 = Date.now();
const baseSha = crypto.createHash('sha256').update(fs.readFileSync(BASE)).digest('hex');
const glb = Glb.load(BASE);
// Baseline nodes stay in the graph; runtime layers hide them only inside the
// D082 slice, so the +9…+7 planet and the +2…0 approach remain untouched.

const matRock = glb.addMaterial('D082_rock', { base: '#ffffff', roughness: 0.96, metallic: 0 });
const matLife = glb.addMaterial('D082_life', { base: '#ffffff', roughness: 0.9, metallic: 0 });
const matFiber = glb.addMaterial('D082_fiber', { base: '#ffffff', roughness: 0.78, metallic: 0 });
const matWater = glb.addMaterial('D082_water', { base: '#93a8a5', roughness: 0.18, metallic: 0.05 });
const matHaze = glb.addMaterial('D082_far', { base: '#ffffff', roughness: 1, metallic: 0 });

const added = [];

// --- basin massing (replaces the two flat canyon masses) -------------------
for (const side of [-1, 1]) {
  const ridge = ridgeWall({ side, seed: SEED + (side > 0 ? 3 : 7), tone: side > 0 ? 1.05 : 0.95 });
  added.push(add(ridge, `D082_ridge_${side < 0 ? 'left' : 'right'}`, matRock, glb));
}

// mid-distance buttes that make the +6 basin read as layered land
const mesas = new MeshBuilder();
const mesaSpots = [
  [-1350, 4300, 520, 620, 7], [1150, 5200, 640, 720, 5], [-880, 6700, 440, 520, 6],
  [1750, 7600, 720, 840, 4], [700, 8300, 420, 480, 8], [-1900, 8600, 620, 560, 3],
  [-760, 1300, 280, 300, 5], [980, 1750, 330, 380, 6], [1500, 2600, 420, 460, 4],
];
mesaSpots.forEach(([cx, cz, radius, height, layers], i) => {
  const m = terraceMesa({ cx, cz, radius, height, layers, seed: SEED + i * 13, squash: 0.72 + 0.2 * ((i * 37) % 10) / 10 });
  added.push(add(m, `D082_mesa_${i}`, matRock, glb));
});

// --- floor, far horizon ----------------------------------------------------
added.push(add(floorPatch({ seed: SEED + 11 }), 'D082_floor', matRock, glb));
added.push(add(approachGround({ seed: SEED + 13 }), 'D082_approach_ground', matRock, glb));
// a real pale paper path leading to the square, a single continuous ribbon
{
  const b = new MeshBuilder();
  const c = mix(hexLinear(PALETTE.sandLight), hexLinear('#e6d9bd'), 0.5);
  const rows = [];
  for (let z = 6; z <= 334; z += 6) {
    const y = ground(0, z) + 1.0;
    const w = 24 + 5 * Math.sin(z / 47) + 3 * Math.cos(z / 23);
    rows.push([b.vertex([-w, y, z], c), b.vertex([w, y, z], c)]);
  }
  for (let i = 0; i < rows.length - 1; i++) b.quad(rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]);
  added.push(add(b, 'D082_paper_path', matRock, glb));
}
added.push(add(farRange({ seed: SEED + 17 }), 'D082_far_range', matHaze, glb));
added.push(add(farRange({ seed: SEED + 19, z: -6200, baseH: 900, varH: 900, colorA: '#bcc5bd', colorB: '#a6b1a9', baseOffset: -300 }), 'D082_far_ridge', matHaze, glb));
added.push(add(farRange({ seed: SEED + 21, z: -3200, baseH: 260, varH: 300, colorA: '#b4b9a9', colorB: '#9ba294', baseOffset: -120 }), 'D082_mid_ridge', matHaze, glb));

// --- water: one shared waterline, no offset fins ---------------------------
const water = waterSystem({ seed: SEED + 23, z0: 20 });
added.push(add(water.water, 'D082_water', matWater, glb));
added.push(add(water.bank, 'D082_water_bank', matRock, glb));

// --- M01 continuous arches, rigging, supports ------------------------------
const archGeo = new MeshBuilder(), feet = new MeshBuilder();
const archParams = [];
for (const [z, seed] of [[650, 1], [1250, 2], [1900, 3], [2600, 4], [3400, 5]]) {
  const a = archFrame({ z, seed: SEED + seed, height: 240 + 30 * seed });
  const base = archGeo.pos.length / 3;
  archGeo.pos.push(...a.rope.pos); archGeo.col.push(...a.rope.col);
  for (const i of a.rope.idx) archGeo.idx.push(i + base);
  const fbase = feet.pos.length / 3;
  feet.pos.push(...a.support.pos); feet.col.push(...a.support.col);
  for (const i of a.support.idx) feet.idx.push(i + fbase);
  archParams.push({ z, width: +a.w.toFixed(2), height: +a.h.toFixed(2), samples: 120, radialSegments: 9, seed: SEED + seed });
}
added.push(add(archGeo, 'D082_arches_m01', matFiber, glb));
added.push(add(feet, 'D082_arch_feet', matRock, glb));
added.push(add(rigging({ seed: SEED + 31 }), 'D082_rigging_m01', matFiber, glb));
added.push(add(supports({ seed: SEED + 37 }), 'D082_supports', matRock, glb));
added.push(add(approachBanks({ seed: SEED + 41 }), 'D082_approach_banks', matRock, glb));
added.push(add(approachCairns({ seed: SEED + 47 }), 'D082_approach_cairns', matRock, glb));
added.push(add(spanCable({ seed: SEED + 53 }), 'D082_span_cable_m01', matFiber, glb));

// --- vegetation / rocks ----------------------------------------------------
const lifeGeo = life({ seed: SEED + 43 });
added.push(add(lifeGeo, 'D082_life', matLife, glb));

const stats = glb.stats();
const save = glb.save(OUT);
const outHash = crypto.createHash('sha256').update(fs.readFileSync(OUT)).digest('hex');
const manifest = {
  version: 'd082-space/1',
  generatedAt: new Date().toISOString(),
  generator: 'graybox-mvp/public/final/studies/world-review-v2/space/build-variant.mjs',
  kernel: 'graybox-mvp/public/final/studies/morphogenesis/morph.js (LAB-M01 curve/arc-length/PTF/tube)',
  seed: SEED,
  baseline: { file: 'graybox-v2-patch.glb', sha256: baseSha, bytes: fs.statSync(BASE).size },
  variant: { file: 'variant-d082-space.glb', sha256: outHash, bytes: save.bytes },
  hiddenNodes: HIDDEN,
  addedNodes: added,
  stats,
  arches: archParams,
  query: '?variant=d082-space',
  notes: [
    'baseline bytes untouched; variant only removes scene-graph references and appends meshes',
    'M01 arches and rigging are swept from arc-length samples with parallel-transport frames and variable radius',
    'water and bank are generated from one exact waterline (no per-station offset fins)',
    'floor height fades to the datum before the approach axis and at the edges',
  ],
};
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify({ baseSha, outHash, stats, added, save, ms: Date.now() - t0 }, null, 2));
