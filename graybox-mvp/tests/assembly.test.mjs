// G03 Assembly kernel — Node checks.
//
//   node --test graybox-mvp/tests/assembly.test.mjs
//
// Covers: determinism, graph reference integrity, no zero-length members,
// finite bounds, parameter / key-node propagation, standard anchor export
// (format, uniqueness, inside bounds, on real geometry), preset topology
// diversity, invalid-input rejection, budget caps, instancing statistics and
// part/source traceability. These are technical checks only — not art review.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateAssembly, exportAnchors, validateAssembly,
  PRESETS, DEFAULTS, KERNEL_VERSION, MATERIALS, LIMITS, PARAM_DOMAINS,
  PRESET_LABELS, PRESET_INFO, ANCHOR_KINDS,
} from '../public/final/toolkit/assembly/kernel.mjs';

const PRESET_NAMES = Object.keys(PRESETS);

// ---------------------------------------------------------------- helpers ----
function rotate(q, v) {
  const [x, y, z, w] = q;
  const ix = w * v[0] + y * v[2] - z * v[1];
  const iy = w * v[1] + z * v[0] - x * v[2];
  const iz = w * v[2] + x * v[1] - y * v[0];
  const iw = -x * v[0] - y * v[1] - z * v[2];
  return [
    ix * w + iw * -x + iy * -z - iz * -y,
    iy * w + iw * -y + iz * -x - ix * -z,
    iz * w + iw * -z + ix * -y - iy * -x,
  ];
}
function localHalfExtents(g) {
  switch (g.type) {
    case 'box': return [g.w / 2, g.h / 2, g.d / 2];
    case 'cylinder': { const r = Math.max(g.r, g.rt ?? g.r); return [r, g.h / 2, r]; }
    case 'torus': return [g.R + g.r, g.R + g.r, g.r];
    case 'sphere': return [g.r, g.r, g.r];
    default: throw new Error('unknown geometry ' + g.type);
  }
}
function partAabb(part) {
  const he = localHalfExtents(part.geometry);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const w = rotate(part.quaternion, [sx * he[0], sy * he[1], sz * he[2]]);
    for (let d = 0; d < 3; d++) {
      const v = part.position[d] + w[d];
      if (v < min[d]) min[d] = v;
      if (v > max[d]) max[d] = v;
    }
  }
  return { min, max };
}
function distanceToAabb(p, box) {
  let sum = 0;
  for (let d = 0; d < 3; d++) {
    const v = Math.max(box.min[d], Math.min(box.max[d], p[d]));
    sum += (p[d] - v) ** 2;
  }
  return Math.sqrt(sum);
}
function nearestPartDistance(result, point) {
  let best = Infinity;
  for (const part of result.parts) best = Math.min(best, distanceToAabb(point, partAabb(part)));
  return best;
}
function partsBySource(result, kind, id) {
  return result.parts.filter((p) => p.source && p.source.kind === kind && p.source.id === id);
}
function nodeOf(result, id) { return result.graph.nodes.find((n) => n.id === id); }
function edgeOf(result, id) { return result.graph.edges.find((e) => e.id === id); }
function graphSignature(result) {
  const roles = [...new Set(result.graph.edges.map((e) => e.role))].sort();
  const joints = [...new Set(result.graph.joints.map((j) => j.type))].sort();
  const attachments = [...new Set(result.graph.attachments.map((a) => a.type))].sort();
  return JSON.stringify({ roles, joints, attachments });
}

// ------------------------------------------------------- basic per preset ----
for (const preset of PRESET_NAMES) {
  test(`${preset}: builds valid, bounded, deterministic construction`, () => {
    const a = generateAssembly({ preset });
    const b = generateAssembly({ preset });
    assert.equal(a.version, KERNEL_VERSION);
    assert.equal(a.preset, preset);
    assert.equal(a.presetLabel, PRESET_LABELS[preset]);
    assert.equal(typeof PRESET_INFO[preset].question, 'string');
    // determinism: byte-identical output for same seed + params
    assert.equal(JSON.stringify(a), JSON.stringify(b));
    // structural validation
    const v = validateAssembly(a);
    assert.equal(v.ok, true, v.errors.join('\n'));
    // graph is populated and cross-referenced
    assert.ok(a.graph.nodes.length >= 8, 'nodes');
    assert.ok(a.graph.edges.length >= 5, 'edges');
    assert.ok(a.graph.joints.length >= 4, 'joints');
    assert.ok(a.graph.attachments.length >= 1, 'attachments');
    assert.ok(a.parts.length > 100, 'parts');
    assert.equal(a.stats.parts, a.parts.length);
    assert.equal(a.stats.nodes, a.graph.nodes.length);
    assert.equal(a.stats.edges, a.graph.edges.length);
    assert.equal(a.stats.joints, a.graph.joints.length);
    assert.equal(a.stats.attachments, a.graph.attachments.length);
    // finite bounds with ground contact
    assert.ok(a.bounds.min.every(Number.isFinite));
    assert.ok(a.bounds.max.every(Number.isFinite));
    for (let d = 0; d < 3; d++) assert.ok(a.bounds.min[d] <= a.bounds.max[d]);
    assert.ok(a.bounds.min[1] >= -0.01, 'construction sits on the ground plane');
    assert.ok(a.bounds.min[1] <= 0.08, 'construction touches the ground plane');
    // every part transform is finite; quaternions are unit
    for (const part of a.parts) {
      assert.ok(part.position.every(Number.isFinite), part.id);
      assert.ok(part.quaternion.every(Number.isFinite), part.id);
      assert.ok(Math.abs(Math.hypot(...part.quaternion) - 1) < 1e-3, part.id);
    }
    // member transforms sit at edge midpoints; joint/attachment parts exist
    for (const e of a.graph.edges) {
      assert.ok(partsBySource(a, 'edge', e.id).length === 1, 'one member part per edge: ' + e.id);
    }
    for (const j of a.graph.joints) assert.ok(partsBySource(a, 'joint', j.id).length > 0, 'joint parts: ' + j.id);
    for (const at of a.graph.attachments) {
      if (at.type === 'railing' && !a.params.railing) continue;
      if (at.type === 'ladder' && !a.params.ladder) continue;
      if (at.type === 'sampleCradle' && !a.params.bracket) continue;
      if (at.type === 'deck' && !a.params.platform) continue;
      assert.ok(partsBySource(a, 'attachment', at.id).length > 0, 'attachment parts: ' + at.id);
    }
    // budget
    assert.equal(a.stats.budget.partsOk, true);
    assert.equal(a.stats.budget.trianglesOk, true);
    assert.ok(a.stats.parts <= LIMITS.maxParts);
    assert.ok(a.stats.triangles > 1000 && a.stats.triangles <= LIMITS.maxTriangles);
    assert.ok(a.stats.vertices > 1000);
    // instancing statistics
    assert.ok(a.stats.instances > 0, 'repeated parts are marked instanced');
    assert.ok(a.stats.batches > 0);
    assert.ok(a.stats.uniqueGeometries > 0);
    assert.equal(a.stats.drawCallsEstimate, a.parts.length - a.stats.instances + a.stats.batches);
    assert.ok(a.stats.anchors > 0);
  });
}

test('graph references are complete: nodes, edges, joints, parts, sources', () => {
  for (const preset of PRESET_NAMES) {
    const r = generateAssembly({ preset });
    const nodeIds = new Set();
    for (const n of r.graph.nodes) {
      assert.ok(!nodeIds.has(n.id), 'unique node ' + n.id);
      nodeIds.add(n.id);
    }
    const edgeIds = new Set();
    for (const e of r.graph.edges) {
      assert.ok(!edgeIds.has(e.id), 'unique edge ' + e.id);
      edgeIds.add(e.id);
      assert.ok(nodeIds.has(e.a), 'edge a exists: ' + e.id);
      assert.ok(nodeIds.has(e.b), 'edge b exists: ' + e.id);
      assert.notEqual(e.a, e.b, 'no loop member: ' + e.id);
      const A = nodeOf(r, e.a).position;
      const B = nodeOf(r, e.b).position;
      const L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
      assert.ok(L > 0.05, 'member longer than 5 cm: ' + e.id);
      assert.ok(Math.abs(L - e.length) < 1e-4, 'recorded length matches nodes: ' + e.id);
      assert.ok(['box', 'cylinder'].includes(e.section.shape));
      assert.ok(['leg', 'column', 'mast', 'beam', 'arm', 'strut', 'brace', 'rod', 'rail', 'pipe'].includes(e.role));
    }
    const jointIds = new Set();
    for (const j of r.graph.joints) {
      assert.ok(!jointIds.has(j.id), 'unique joint ' + j.id);
      jointIds.add(j.id);
      assert.ok(nodeIds.has(j.node), 'joint node exists: ' + j.id);
    }
    const attIds = new Set();
    for (const at of r.graph.attachments) {
      assert.ok(!attIds.has(at.id), 'unique attachment ' + at.id);
      attIds.add(at.id);
    }
    const partIds = new Set();
    for (const part of r.parts) {
      assert.ok(!partIds.has(part.id), 'unique part ' + part.id);
      partIds.add(part.id);
      assert.ok(MATERIALS[part.material], 'known material: ' + part.id);
      const src = part.source;
      assert.ok(src && src.kind && src.id, 'part records its source: ' + part.id);
      if (src.kind === 'edge') assert.ok(edgeIds.has(src.id), 'source edge exists: ' + part.id);
      if (src.kind === 'joint') assert.ok(jointIds.has(src.id), 'source joint exists: ' + part.id);
      if (src.kind === 'attachment') assert.ok(attIds.has(src.id), 'source attachment exists: ' + part.id);
    }
  }
});

test('same preset keeps stable graph ids while parameters change', () => {
  for (const preset of PRESET_NAMES) {
    const a = generateAssembly({ preset });
    const b = generateAssembly({ preset, keySway: 0.6, keyLift: 0.3, span: 10 });
    assert.deepEqual(a.graph.nodes.map((n) => n.id), b.graph.nodes.map((n) => n.id));
    assert.deepEqual(a.graph.edges.map((e) => e.id), b.graph.edges.map((e) => e.id));
    assert.deepEqual(a.graph.joints.map((j) => j.id), b.graph.joints.map((j) => j.id));
  }
});

test('different seeds change authored layout but stay valid', () => {
  const seeds = [[1, 2], [812, 813], [451, 452], [1290, 1291]];
  for (const preset of PRESET_NAMES) {
    let differed = false;
    for (const [s1, s2] of seeds) {
      const a = generateAssembly({ preset, seed: s1 });
      const b = generateAssembly({ preset, seed: s2 });
      assert.equal(JSON.stringify(a), JSON.stringify(generateAssembly({ preset, seed: s1 })));
      assert.equal(validateAssembly(b).ok, true);
      if (JSON.stringify(a.parts) !== JSON.stringify(b.parts)) differed = true;
    }
    assert.ok(differed, preset + ': seed must change the authored layout for at least one pair');
  }
});

// ------------------------------------------------------------- anchors ------
test('standard anchors: unique, finite, unit normals, inside bounds, on geometry', () => {
  for (const preset of PRESET_NAMES) {
    const r = generateAssembly({ preset });
    const ids = new Set();
    for (const anchor of r.anchors) {
      assert.ok(!ids.has(anchor.id), 'unique anchor id ' + anchor.id);
      ids.add(anchor.id);
      assert.ok(ANCHOR_KINDS.includes(anchor.kind), 'anchor kind ' + anchor.kind);
      assert.ok(anchor.position.every(Number.isFinite));
      assert.ok(anchor.normal.every(Number.isFinite));
      assert.ok(Math.abs(Math.hypot(...anchor.normal) - 1) < 1e-3, 'unit normal ' + anchor.id);
      for (let d = 0; d < 3; d++) {
        assert.ok(anchor.position[d] >= r.bounds.min[d] - 0.02, 'anchor inside bounds: ' + anchor.id);
        assert.ok(anchor.position[d] <= r.bounds.max[d] + 0.02, 'anchor inside bounds: ' + anchor.id);
      }
      if (anchor.radius !== null) assert.ok(anchor.radius > 0 && Number.isFinite(anchor.radius));
      assert.equal(anchor.meta.host, preset);
      assert.match(anchor.meta.note, /not engineering capacity/);
      // the anchor must correspond to actual geometry, not a free-floating label
      assert.ok(nearestPartDistance(r, anchor.position) <= 0.2, 'anchor is on/near real geometry: ' + anchor.id);
    }
    // stable ids and stable ordering
    const again = generateAssembly({ preset });
    assert.deepEqual(r.anchors.map((a) => a.id), again.anchors.map((a) => a.id));
  }
  // per-preset anchor coverage required by the task
  const pipe = generateAssembly({ preset: 'pipe-assembly' });
  assert.ok(pipe.anchors.filter((a) => a.kind === 'clamp').length >= 2, 'pipe clamp rings');
  assert.ok(pipe.anchors.filter((a) => a.kind === 'ring').length >= 1, 'pipe coupling ring anchor');
  const tower = generateAssembly({ preset: 'lattice-tower' });
  assert.ok(tower.anchors.filter((a) => a.kind === 'node' || a.kind === 'ring').length >= 4, 'tower G02 nodes/rings');
  assert.ok(tower.anchors.filter((a) => a.kind === 'clamp').length >= 1, 'tower pipe clamp ring');
  const platform = generateAssembly({ preset: 'cantilever-platform' });
  assert.ok(platform.anchors.filter((a) => a.kind === 'node').length >= 2, 'platform deck nodes');
  assert.ok(platform.anchors.filter((a) => a.kind === 'ring').length >= 2, 'platform mast/cradle rings');
});

test('exportAnchors returns JSON-safe standard anchor records', () => {
  for (const preset of PRESET_NAMES) {
    const r = generateAssembly({ preset });
    const exported = exportAnchors(r);
    assert.equal(exported.length, r.anchors.length);
    assert.deepEqual(JSON.parse(JSON.stringify(exported)), exported);
    for (const a of exported) {
      assert.deepEqual(Object.keys(a).sort(), ['id', 'kind', 'meta', 'normal', 'position', 'radius']);
      assert.ok(Array.isArray(a.position) && a.position.length === 3);
      assert.ok(Array.isArray(a.normal) && a.normal.length === 3);
      assert.ok(a.meta && typeof a.meta === 'object');
    }
    // export must not be an alias of internal state
    exported[0].position[0] = 999;
    assert.notEqual(r.anchors[0].position[0], 999);
  }
});

// --------------------------------------------------------- propagation ------
test('pipe assembly: key node drives members, joints and the portal', () => {
  const base = generateAssembly({ preset: 'pipe-assembly' });
  const moved = generateAssembly({ preset: 'pipe-assembly', keySway: 0.8, keyLift: 0.45 });
  const elbowA = nodeOf(base, 'pipe.elbow').position;
  const elbowB = nodeOf(moved, 'pipe.elbow').position;
  assert.ok(Math.abs(elbowB[2] - elbowA[2]) > 0.5, 'keySway moves the elbow in Z');
  assert.ok(Math.abs(elbowB[1] - elbowA[1]) > 0.3, 'keyLift raises the elbow');
  // incident pipe members re-derive their lengths and transforms
  for (const id of ['pipe.run.4', 'pipe.run.5', 'pipe.run.6']) {
    assert.notEqual(edgeOf(base, id).length, edgeOf(moved, id).length, 'member length follows nodes: ' + id);
    const a = partsBySource(base, 'edge', id)[0];
    const b = partsBySource(moved, 'edge', id)[0];
    assert.notDeepEqual(a.position, b.position);
  }
  // the portal frame is derived from the moved pipe node, so it follows too
  assert.notDeepEqual(partsBySource(base, 'joint', 'pipe.j.portal')[0].position,
    partsBySource(moved, 'joint', 'pipe.j.portal')[0].position);
  assert.notDeepEqual(partsBySource(base, 'attachment', 'pipe.a.walk')[0].position,
    partsBySource(moved, 'attachment', 'pipe.a.walk')[0].position);
  // host A is an external interface and must stay put
  assert.deepEqual(nodeOf(base, 'pipe.hostA').position, nodeOf(moved, 'pipe.hostA').position);
  assert.deepEqual(partsBySource(base, 'attachment', 'pipe.a.hostA'), partsBySource(moved, 'attachment', 'pipe.a.hostA'));
  // span changes the run length
  const wider = generateAssembly({ preset: 'pipe-assembly', span: 12 });
  assert.ok(wider.bounds.max[0] - wider.bounds.min[0] > base.bounds.max[0] - base.bounds.min[0] + 2);
});

test('lattice tower: hoist-arm node moves with the key parameters', () => {
  const base = generateAssembly({ preset: 'lattice-tower' });
  const moved = generateAssembly({ preset: 'lattice-tower', keySway: -0.9, keyLift: 0.7 });
  const tipA = nodeOf(base, 'tower.arm.tip').position;
  const tipB = nodeOf(moved, 'tower.arm.tip').position;
  assert.ok(Math.abs(tipB[2] - tipA[2]) > 0.5, 'keySway moves the arm tip in Z');
  assert.ok(Math.abs(tipB[1] - tipA[1]) > 0.4, 'keyLift raises the arm tip');
  assert.notDeepEqual(partsBySource(base, 'edge', 'tower.arm.beam')[0].position,
    partsBySource(moved, 'edge', 'tower.arm.beam')[0].position);
  assert.notDeepEqual(partsBySource(base, 'attachment', 'tower.a.hoist')[0].position,
    partsBySource(moved, 'attachment', 'tower.a.hoist')[0].position);
  // the arm eye-lug anchor follows the tip (nearest ring anchor to the tip)
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const ringBase = base.anchors
    .filter((a) => a.kind === 'ring')
    .sort((a, b) => dist(a.position, tipA) - dist(b.position, tipA))[0];
  assert.ok(dist(ringBase.position, tipA) < 0.6, 'arm tip exposes a G02 ring anchor');
  const ringMoved = moved.anchors.find((a) => a.id === ringBase.id);
  assert.notDeepEqual(ringBase.position, ringMoved.position);
  // the base stays put
  assert.deepEqual(nodeOf(base, 'tower.L0.C0').position, nodeOf(moved, 'tower.L0.C0').position);
  // levels change the tower height
  const tall = generateAssembly({ preset: 'lattice-tower', levels: 5 });
  assert.ok(tall.bounds.max[1] > base.bounds.max[1] + 1.0);
});

test('cantilever platform: beam tips tilt the deck, rods and cradle together', () => {
  const base = generateAssembly({ preset: 'cantilever-platform' });
  const moved = generateAssembly({ preset: 'cantilever-platform', keyLift: 0.55, keySway: 0.7 });
  const tipA = nodeOf(base, 'plat.tip.L').position;
  const tipB = nodeOf(moved, 'plat.tip.L').position;
  assert.ok(Math.abs(tipB[1] - tipA[1]) > 0.4, 'keyLift raises the tips');
  assert.ok(Math.abs(tipB[0] - tipA[0]) > 0.5, 'keySway swings the tips in X');
  // deck strips, front railing and cradle all follow the tilted beam line
  const deckA = partsBySource(base, 'attachment', 'plat.a.deck');
  const deckB = partsBySource(moved, 'attachment', 'plat.a.deck');
  assert.equal(deckA.length, deckB.length);
  assert.notDeepEqual(deckA[deckA.length - 1].position, deckB[deckB.length - 1].position);
  assert.notDeepEqual(partsBySource(base, 'attachment', 'plat.a.cradle')[0].position,
    partsBySource(moved, 'attachment', 'plat.a.cradle')[0].position);
  assert.notDeepEqual(partsBySource(base, 'attachment', 'plat.a.railF')[0].position,
    partsBySource(moved, 'attachment', 'plat.a.railF')[0].position);
  // the A-frame apex is the fixed root
  assert.deepEqual(nodeOf(base, 'plat.apex.L').position, nodeOf(moved, 'plat.apex.L').position);
  // reach follows span
  const longer = generateAssembly({ preset: 'cantilever-platform', span: 12 });
  assert.ok(nodeOf(longer, 'plat.tip.L').position[2] > tipA[2] + 1.0);
});

test('attachments can be switched off without breaking the graph', () => {
  for (const preset of PRESET_NAMES) {
    const off = generateAssembly({ preset, platform: false, railing: false, ladder: false, bracket: false });
    assert.equal(validateAssembly(off).ok, true);
    assert.ok(off.stats.parts < generateAssembly({ preset }).stats.parts);
    assert.ok(off.graph.attachments.length > 0, 'graph keeps the declared attachments');
  }
});

// ------------------------------------------------------- preset diversity ---
test('three presets differ in topology, members and connection types', () => {
  const sigs = PRESET_NAMES.map((preset) => {
    const r = generateAssembly({ preset });
    return { preset, sig: graphSignature(r), roles: r.stats.byRole, joints: r.graph.joints.map((j) => j.type) };
  });
  assert.equal(new Set(sigs.map((s) => s.sig)).size, 3, 'distinct graph signatures');
  const pipe = sigs.find((s) => s.preset === 'pipe-assembly');
  const tower = sigs.find((s) => s.preset === 'lattice-tower');
  const platform = sigs.find((s) => s.preset === 'cantilever-platform');
  assert.ok(!pipe.roles.leg, 'pipe assembly has no lattice legs');
  assert.ok(tower.roles.leg >= 8, 'tower uses lattice legs');
  assert.ok(pipe.joints.includes('elbowCoupling') && pipe.joints.includes('saddle'));
  assert.ok(tower.joints.includes('nodeSplice') && tower.joints.includes('pipeBracket'));
  assert.ok(platform.joints.includes('clevis') && platform.joints.includes('mastCap'));
  assert.ok(!platform.joints.includes('pipeBracket'));
});

// ------------------------------------------------------------- rejection ----
test('invalid input is rejected instead of silently clamped', () => {
  const bad = [
    null, [], 'pipe-assembly', 42,
    { preset: 'nope' },
    { unknownOption: 1 },
    { span: 5 }, { span: 15 }, { span: NaN }, { span: '9' },
    { levels: 2 }, { levels: 4.5 }, { levels: 6 },
    { bayHeight: 1 }, { bayHeight: 4 },
    { memberScale: 0.6 }, { pipeScale: 1.6 },
    { keySway: -2 }, { keyLift: 2 },
    { plateScale: 2 }, { flangeScale: 0.5 },
    { ringBolts: 5 }, { ringBolts: 14 },
    { platform: 1 }, { railing: 'yes' },
    { detail: 'ultra' },
    { seed: -1 }, { seed: 1.5 }, { seed: 2 ** 33 },
  ];
  for (const input of bad) {
    assert.throws(() => generateAssembly(input), Error, 'rejects ' + JSON.stringify(input));
  }
  // documented domains are the real limits: edges of the domain still work
  assert.ok(generateAssembly({ span: 6, levels: 3, ringBolts: 4, detail: 'low' }));
  assert.ok(generateAssembly({ span: 14, levels: 5, ringBolts: 12 }));
  assert.ok(generateAssembly({ preset: 'lattice-tower', keySway: -1.2, keyLift: 0.9 }));
});

test('budget caps hold for the heaviest supported parameters', () => {
  const heavy = {
    levels: 5, bayHeight: 3, ringBolts: 12, memberScale: 1.5, pipeScale: 1.5,
    plateScale: 1.5, flangeScale: 1.6, span: 14, keySway: 1.2, keyLift: 0.9, detail: 'high',
  };
  for (const preset of PRESET_NAMES) {
    const r = generateAssembly({ preset, ...heavy });
    assert.equal(validateAssembly(r).ok, true);
    assert.ok(r.stats.parts <= LIMITS.maxParts, 'parts under cap');
    assert.ok(r.stats.triangles <= LIMITS.maxTriangles, 'triangles under cap');
    assert.ok(r.stats.parts <= LIMITS.maxParts);
    assert.equal(r.stats.budget.partsOk, true);
    assert.equal(r.stats.budget.trianglesOk, true);
    assert.ok(Number.isFinite(r.stats.vertices));
  }
});

test('invalid results are caught by validateAssembly', () => {
  const r = generateAssembly({ preset: 'lattice-tower' });
  const broken = JSON.parse(JSON.stringify(r));
  broken.graph.edges[0].b = 'missing.node';
  assert.equal(validateAssembly(broken).ok, false);
  const broken2 = JSON.parse(JSON.stringify(r));
  broken2.parts[0].quaternion = [0, 0, 0, 0.5];
  assert.equal(validateAssembly(broken2).ok, false);
  const broken3 = JSON.parse(JSON.stringify(r));
  broken3.anchors[0].normal = [0, 0, 2];
  assert.equal(validateAssembly(broken3).ok, false);
  assert.equal(validateAssembly(null).ok, false);
});

test('materials and parameter domains are documented for consumers', () => {
  for (const name of ['steelSage', 'steelSageLight', 'steelSageMid', 'steelSageDark', 'pipeWarm', 'rust', 'steelDark', 'concrete', 'concreteLight', 'concreteDark', 'paper']) {
    assert.ok(MATERIALS[name], 'material exported: ' + name);
    assert.match(MATERIALS[name].color, /^#[0-9a-f]{6}$/i);
    assert.ok(Number.isFinite(MATERIALS[name].roughness));
  }
  for (const key of Object.keys(DEFAULTS)) assert.ok(PARAM_DOMAINS[key], 'domain documented: ' + key);
  for (const preset of PRESET_NAMES) assert.ok(PRESET_INFO[preset].span && PRESET_INFO[preset].keyNode);
});
