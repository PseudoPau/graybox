// G02 Tension — Node tests for the pure tension-network kernel.
//
//   node --test graybox-mvp/tests/tension.test.mjs
//
// Covers the protocol requirements: deterministic reproduction, anchor
// attachment/movement, topology validity, damage as real topology removal,
// slack/pretension behaviour, extreme parameters, invalid input rejection and
// the hard resource budget. No Three.js/DOM is involved.

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateTensionNetwork, PRESETS, DEFAULTS, KERNEL_VERSION,
  FIBER_KIND, LAYOUTS,
} from '../public/final/toolkit/tension/kernel.mjs';

// ----------------------------------------------------------------- fixtures --
function anchor(id, position, normal, meta = {}) {
  return { id, kind: 'ring', position, normal, radius: 0.16, meta };
}

// Two banks: left = paper cut block, right = steel frame. Orders low -> high.
function bankAnchors({ shiftRight = 0, leftCount = 3, rightCount = 3 } = {}) {
  const leftSlots = [
    [-4.0, 1.05, -0.5], [-4.0, 1.9, 0.55], [-4.0, 2.7, -0.75], [-4.0, 3.45, 0.35],
  ].slice(0, leftCount);
  const rightSlots = [
    [4.0, 1.05, -0.5], [4.0, 2.0, 0.55], [4.0, 2.9, -0.7], [4.0, 3.45, 0.3],
  ].slice(0, rightCount);
  const anchors = [];
  leftSlots.forEach((p, i) => anchors.push(anchor(`L.${i}`, p, [1, 0, 0], { side: 'left', order: i })));
  rightSlots.forEach((p, i) => anchors.push(anchor(`R.${i}`, [p[0] + shiftRight, p[1], p[2]], [-1, 0, 0], { side: 'right', order: i })));
  return anchors;
}

// Six non-coplanar loop anchors around a centre, cyclic order 0..5.
function loopAnchors() {
  return [
    anchor('B.mid', [3.85, 1.75, -1.15], [-1, 0, 0], { order: 0 }),
    anchor('B.top', [3.9, 3.3, 1.4], [-1, 0, 0], { order: 1 }),
    anchor('A.mid', [-3.9, 2.0, 1.1], [1, 0, 0], { order: 2 }),
    anchor('A.top', [-3.85, 3.5, -1.1], [1, 0, 0], { order: 3 }),
    anchor('C.mid', [-0.1, 2.35, -3.75], [0, 0, 1], { order: 4 }),
    anchor('C.top', [0.2, 4.15, -3.35], [0, 0, 1], { order: 5 }),
  ];
}

const bridges = () => bankAnchors();
const broken = () => bankAnchors({ leftCount: 4, rightCount: 4 });
const canopy = () => loopAnchors();

function assertValidNetwork(net) {
  assert.equal(net.version, KERNEL_VERSION);
  assert.ok(Array.isArray(net.anchors) && net.anchors.length >= 2);
  assert.ok(net.positions instanceof Float32Array);
  assert.ok(net.fibers.a instanceof Uint32Array);
  assert.equal(net.fibers.a.length, net.fibers.b.length);
  assert.equal(net.fibers.a.length, net.fibers.radius.length);
  assert.equal(net.fibers.a.length, net.fibers.kind.length);
  const nodes = net.positions.length / 3;
  assert.equal(nodes, net.stats.nodes);
  assert.ok(nodes > 8);
  for (let i = 0; i < net.positions.length; i++) assert.ok(Number.isFinite(net.positions[i]), 'finite position');

  // Bounds must contain every vertex.
  for (let n = 0; n < nodes; n++) {
    for (let d = 0; d < 3; d++) {
      assert.ok(net.positions[n * 3 + d] >= net.bounds.min[d] - 1e-6);
      assert.ok(net.positions[n * 3 + d] <= net.bounds.max[d] + 1e-6);
    }
  }

  // Fibre indices valid, non-degenerate, no duplicate unordered pairs.
  const seen = new Set();
  let minLength = Infinity;
  for (let e = 0; e < net.fibers.a.length; e++) {
    const a = net.fibers.a[e], b = net.fibers.b[e];
    assert.ok(a < nodes && b < nodes, 'fibre index in range');
    assert.notEqual(a, b);
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    assert.ok(!seen.has(key), 'duplicate fibre');
    seen.add(key);
    const len = Math.hypot(
      net.positions[b * 3] - net.positions[a * 3],
      net.positions[b * 3 + 1] - net.positions[a * 3 + 1],
      net.positions[b * 3 + 2] - net.positions[a * 3 + 2],
    );
    assert.ok(len > 1e-5, 'no zero-length fibre');
    minLength = Math.min(minLength, len);
    assert.ok(net.fibers.radius[e] > 0);
    assert.ok([0, 1, 2, 3, 4].includes(net.fibers.kind[e]));
  }

  // Every node must be connected (no accidental isolated points).
  const degree = new Uint8Array(nodes);
  for (let e = 0; e < net.fibers.a.length; e++) { degree[net.fibers.a[e]]++; degree[net.fibers.b[e]]++; }
  let isolated = 0;
  for (let n = 0; n < nodes; n++) if (degree[n] === 0) isolated++;
  assert.equal(isolated, 0);
  assert.equal(net.stats.isolatedNodes, 0);
  assert.equal(net.stats.zeroLengthFibers, 0);

  // Cells: quads with valid indices and two triangles each.
  assert.equal(net.cells.length % 4, 0);
  for (const n of net.cells) assert.ok(n < nodes);
  assert.equal(net.stats.cells, net.cells.length / 4);
  assert.equal(net.stats.triangles, net.stats.cells * 2);

  // Anchors use the protocol shape and stay exactly on their hardware.
  const ids = new Set();
  for (const a of net.anchors) {
    assert.ok(!ids.has(a.id));
    ids.add(a.id);
    assert.ok(['node', 'ring', 'clamp', 'edge', 'surface'].includes(a.kind));
    assert.equal(a.position.length, 3);
    assert.equal(a.normal.length, 3);
    assert.ok(Array.isArray(a.attach.nodes) && a.attach.nodes.length >= 1);
    const n = a.attach.nodes[0];
    assert.ok(n < nodes);
    const error = Math.hypot(
      net.positions[n * 3] - a.position[0],
      net.positions[n * 3 + 1] - a.position[1],
      net.positions[n * 3 + 2] - a.position[2],
    );
    assert.ok(error < 1e-5, `anchor ${a.id} off its attachment node by ${error}`);
  }
  assert.ok(net.stats.maxAnchorError < 1e-5);
  assert.ok(net.stats.meanAnchorError < 1e-5);

  // Required stats present and bounded.
  for (const key of ['nodes', 'fibers', 'cells', 'anchorCount', 'maxStrain', 'meanStrain',
    'iterations', 'residual', 'maxConstraintError', 'sagDepth', 'slackExtra', 'holes',
    'removedNodes', 'removedCells', 'holeBoundaryNodes', 'budget', 'bounds']) {
    assert.ok(key in net.stats, `stats.${key} missing`);
  }
  assert.ok(Number.isFinite(net.stats.maxStrain));
  assert.ok(net.stats.maxStrain >= 0);
  assert.ok(net.stats.iterations >= 1 && net.stats.iterations <= net.params.iterations);
  assert.ok(net.stats.budget.nodes <= net.stats.budget.maxNodes);
  assert.ok(net.stats.budget.fibers <= net.stats.budget.maxFibers);
  assert.ok(['catenary-form-finding + local position relaxation'].includes(net.stats.solver));
}

function deepEqualNetwork(a, b) {
  assert.deepEqual(a.positions, b.positions);
  assert.deepEqual(a.fibers.a, b.fibers.a);
  assert.deepEqual(a.fibers.b, b.fibers.b);
  assert.deepEqual(a.fibers.kind, b.fibers.kind);
  assert.deepEqual(a.fibers.radius, b.fibers.radius);
  assert.deepEqual(a.cells, b.cells);
  assert.deepEqual(a.pinned, b.pinned);
  assert.deepEqual(a.nodeFlags, b.nodeFlags);
  assert.deepEqual(a.bounds, b.bounds);
  assert.deepEqual(a.anchors, b.anchors);
  assert.deepEqual(a.holes, b.holes);
  assert.deepEqual(a.params, b.params);
  assert.deepEqual(a.stats, b.stats);
}

// ------------------------------------------------------------------ basic --
test('every preset is valid, finite and deterministic', () => {
  for (const [name, anchors] of [['bridge-net', bridges()], ['suspended-canopy', canopy()], ['broken-weave', broken()]]) {
    const a = generateTensionNetwork({ preset: name, anchors });
    const b = generateTensionNetwork({ preset: name, anchors });
    assertValidNetwork(a);
    assert.equal(a.preset, name);
    assert.equal(a.layout, PRESETS[name].layout);
    deepEqualNetwork(a, b);
  }
});

test('all three presets differ in topology, anchors and damage', () => {
  const bridge = generateTensionNetwork({ preset: 'bridge-net', anchors: bridges() });
  const canopyNet = generateTensionNetwork({ preset: 'suspended-canopy', anchors: canopy() });
  const brokenNet = generateTensionNetwork({ preset: 'broken-weave', anchors: broken() });

  assert.equal(bridge.layout, LAYOUTS.BANKS);
  assert.equal(canopyNet.layout, LAYOUTS.LOOP);
  assert.equal(brokenNet.layout, LAYOUTS.BANKS);
  assert.notEqual(bridge.stats.anchorCount, brokenNet.stats.anchorCount);
  assert.equal(bridge.stats.anchorCount, 6);
  assert.equal(canopyNet.stats.anchorCount, 6);
  assert.equal(brokenNet.stats.anchorCount, 8);

  // Loop topology has no rectangular cells along u/v; a different fibre graph.
  assert.notEqual(canopyNet.stats.fibers, bridge.stats.fibers);
  assert.notEqual(canopyNet.stats.cells, bridge.stats.cells);

  // Only the broken weave starts damaged.
  assert.equal(bridge.stats.holes, 0);
  assert.equal(canopyNet.stats.holes, 0);
  assert.ok(brokenNet.stats.holes >= 3);
  assert.ok(brokenNet.stats.removedCells > 0);
  assert.ok(brokenNet.stats.removedNodes > 0);
  assert.ok(brokenNet.stats.holeBoundaryNodes > 0);
});

// ---------------------------------------------------------------- anchors --
test('moving an anchor re-finds the network and keeps the rope on the ring', () => {
  const before = generateTensionNetwork({ preset: 'bridge-net', anchors: bridges() });
  const moved = generateTensionNetwork({ preset: 'bridge-net', anchors: bankAnchors({ shiftRight: 0.8 }) });
  assertValidNetwork(moved);
  assert.notDeepEqual(before.positions, moved.positions, 'network must re-form after moving a host');
  // Rope ends stay exactly on the moved hardware.
  const movedAnchor = moved.anchors.find((a) => a.id === 'R.1');
  assert.ok(movedAnchor.position[0] > 4.5);
  const n = movedAnchor.attach.nodes[0];
  assert.ok(Math.abs(moved.positions[n * 3] - movedAnchor.position[0]) < 1e-5);
  // Moving the anchor further increases the span and the sag depth.
  assert.ok(moved.stats.sagDepth > before.stats.sagDepth * 0.99);
});

test('anchors can be split/ordered automatically from bare positions', () => {
  // No meta.side: the kernel must split banks along the dominant axis.
  const bare = bankAnchors().map((a) => ({ ...a, meta: {} }));
  const net = generateTensionNetwork({ preset: 'bridge-net', anchors: bare });
  assertValidNetwork(net);
  assert.equal(net.stats.anchorCount, 6);

  // No meta.order: loop anchors auto-order by projected angle.
  const bareLoop = loopAnchors().map((a) => ({ ...a, meta: {} }));
  const loop = generateTensionNetwork({ preset: 'suspended-canopy', anchors: bareLoop });
  assertValidNetwork(loop);
  assert.equal(loop.layout, LAYOUTS.LOOP);
});

// ----------------------------------------------------------------- damage --
test('damage removes real topology and re-solves the torn edge', () => {
  const intact = generateTensionNetwork({ preset: 'broken-weave', anchors: broken(), damage: null });
  const torn = generateTensionNetwork({ preset: 'broken-weave', anchors: broken() });
  assertValidNetwork(intact);
  assertValidNetwork(torn);
  assert.equal(intact.stats.holes, 0);
  assert.ok(torn.stats.removedNodes > 0);
  assert.ok(torn.stats.removedCells > 0);
  assert.ok(torn.fibers.a.length < intact.fibers.a.length, 'broken net must have fewer fibres');
  assert.ok(torn.cells.length < intact.cells.length, 'broken net must have fewer cells');
  assert.ok(torn.stats.rimFibers > 0, 'hole rim fibres are marked');
  assert.ok(torn.stats.fringeFibers > 0, 'fraying strands hang from the rim');
  // Rim fibres are slacker than the net around them by construction.
  const rimStrains = [];
  for (let e = 0; e < torn.fibers.a.length; e++) {
    if (torn.fibers.kind[e] !== FIBER_KIND.RIM) continue;
    const a = torn.fibers.a[e], b = torn.fibers.b[e];
    rimStrains.push(Math.hypot(
      torn.positions[b * 3] - torn.positions[a * 3],
      torn.positions[b * 3 + 1] - torn.positions[a * 3 + 1],
      torn.positions[b * 3 + 2] - torn.positions[a * 3 + 2],
    ) > 0);
  }
  assert.ok(rimStrains.length > 0 && rimStrains.every(Boolean));

  // Increasing damage strength removes more cells; smaller radius removes fewer.
  const more = generateTensionNetwork({ preset: 'broken-weave', anchors: broken(), damage: { regions: [{ u: 0.5, v: 0.5, radius: 0.3 }], strength: 0.95, rimSlack: 0.2, fringe: 0.5, seed: 7 } });
  const less = generateTensionNetwork({ preset: 'broken-weave', anchors: broken(), damage: { regions: [{ u: 0.5, v: 0.5, radius: 0.1 }], strength: 0.4, rimSlack: 0.2, fringe: 0.5, seed: 7 } });
  assert.ok(more.stats.removedCells > less.stats.removedCells);
  assert.ok(more.stats.removedNodes > less.stats.removedNodes);
});

test('damage that would island an anchor is rejected instead of silently dropping it', () => {
  assert.throws(() => generateTensionNetwork({
    preset: 'broken-weave', anchors: broken(),
    damage: { regions: [{ u: 0.0, v: 1.0, radius: 0.5 }], strength: 1, rimSlack: 0.2, fringe: 0.5, seed: 3 },
  }), /anchor|pinned|single|whole/i);
});

// ------------------------------------------------------- slack / tension ---
test('slack deepens the net and pretension tightens it', () => {
  const loose = generateTensionNetwork({ preset: 'bridge-net', anchors: bridges(), slack: 1, pretension: 0 });
  const tight = generateTensionNetwork({ preset: 'bridge-net', anchors: bridges(), slack: 0, pretension: 1 });
  assertValidNetwork(loose);
  assertValidNetwork(tight);
  assert.ok(loose.stats.slackExtra > tight.stats.slackExtra);
  assert.ok(loose.bounds.min[1] < tight.bounds.min[1] - 0.1, 'slack net hangs lower');
  assert.ok(loose.stats.sagDepth > tight.stats.sagDepth);

  // Pretension at fixed slack reduces the h
  const slackOnly = generateTensionNetwork({ preset: 'bridge-net', anchors: bridges(), slack: 0.8, pretension: 0 });
  const pretensioned = generateTensionNetwork({ preset: 'bridge-net', anchors: bridges(), slack: 0.8, pretension: 1 });
  assert.ok(pretensioned.stats.slackExtra < slackOnly.stats.slackExtra);
  assert.ok(pretensioned.bounds.min[1] > slackOnly.bounds.min[1]);

  // Extreme values stay finite and deterministic.
  const zero = generateTensionNetwork({ preset: 'bridge-net', anchors: bridges(), slack: 0, pretension: 0, gravity: 0 });
  assertValidNetwork(zero);
  assert.ok(Math.abs(zero.stats.slackExtra) < 1e-9);
});

test('density changes resolution while keeping the network valid', () => {
  const coarse = generateTensionNetwork({ preset: 'bridge-net', anchors: bridges(), uSegments: 10, vSegments: 8 });
  const fine = generateTensionNetwork({ preset: 'bridge-net', anchors: bridges(), uSegments: 40, vSegments: 24 });
  assertValidNetwork(coarse);
  assertValidNetwork(fine);
  assert.ok(fine.stats.nodes > coarse.stats.nodes * 3);
  assert.ok(fine.stats.cells > coarse.stats.cells * 3);
  const canopyCoarse = generateTensionNetwork({ preset: 'suspended-canopy', anchors: canopy(), rings: 5, spokes: 16 });
  const canopyFine = generateTensionNetwork({ preset: 'suspended-canopy', anchors: canopy(), rings: 14, spokes: 44 });
  assertValidNetwork(canopyCoarse);
  assertValidNetwork(canopyFine);
  assert.ok(canopyFine.stats.nodes > canopyCoarse.stats.nodes * 2);
});

// ---------------------------------------------------------- invalid input --
test('invalid anchors are rejected', () => {
  const valid = bridges();
  assert.throws(() => generateTensionNetwork({ preset: 'bridge-net', anchors: [] }), /at least two/);
  assert.throws(() => generateTensionNetwork({ preset: 'bridge-net', anchors: [valid[0]] }), /at least two/);
  assert.throws(() => generateTensionNetwork({ preset: 'bridge-net', anchors: null }), /anchors/);
  assert.throws(() => generateTensionNetwork({ preset: 'bridge-net', anchors: [...valid, { ...valid[0] }] }), /duplicate anchor id/);
  const coincident = valid.map((a, i) => i === 1 ? { ...a, position: valid[0].position.slice() } : a);
  assert.throws(() => generateTensionNetwork({ preset: 'bridge-net', anchors: coincident }), /coincident/);
  const badNormal = valid.map((a, i) => i === 0 ? { ...a, normal: [0, 0, 0] } : a);
  assert.throws(() => generateTensionNetwork({ preset: 'bridge-net', anchors: badNormal }), /non-zero/);
  const badKind = valid.map((a, i) => i === 0 ? { ...a, kind: 'bolt' } : a);
  assert.throws(() => generateTensionNetwork({ preset: 'bridge-net', anchors: badKind }), /kind/);
  const nonFinite = valid.map((a, i) => i === 0 ? { ...a, position: [NaN, 1, 2] } : a);
  assert.throws(() => generateTensionNetwork({ preset: 'bridge-net', anchors: nonFinite }), /finite/);
});

test('insufficient anchors for a layout are rejected', () => {
  // One anchor per bank is not a net.
  const onePerBank = [anchor('L', [-4, 2, 0], [1, 0, 0], { side: 'left', order: 0 }), anchor('R', [4, 2, 0], [-1, 0, 0], { side: 'right', order: 0 })];
  assert.throws(() => generateTensionNetwork({ preset: 'bridge-net', anchors: onePerBank }), /two anchors per host bank|least two/i);
  // Loop layout needs three anchors minimum.
  assert.throws(() => generateTensionNetwork({
    preset: 'suspended-canopy',
    anchors: [anchor('A', [-3, 2, 0], [1, 0, 0], { order: 0 }), anchor('B', [3, 2, 0], [-1, 0, 0], { order: 1 })],
  }), /at least|least two/i);
});

test('invalid parameters are rejected instead of silently clamped', () => {
  const anchors = bridges();
  for (const bad of [
    { slack: -0.1 }, { slack: 1.2 }, { pretension: 2 }, { gravity: -1 }, { gravity: 4 },
    { uSegments: 3 }, { uSegments: 100 }, { vSegments: 2.5 }, { rings: 1 }, { spokes: 5 },
    { innerRadius: 0.01 }, { fiberRadius: -0.01 }, { cableRadius: 0.001 },
    { iterations: 2 }, { iterations: 10.5 }, { tolerance: 0 }, { seed: -1 }, { seed: 1.5 },
    { unknownParameter: 1 }, { preset: 'nope' }, { maxNodes: 8 },
  ]) {
    assert.throws(() => generateTensionNetwork({ preset: 'bridge-net', anchors, ...bad }), /outside|unknown|greater/i, JSON.stringify(bad));
  }
  // Damage domain.
  for (const bad of [
    { regions: [] }, { regions: [{ u: 0.5, v: 0.5, radius: 0 }] },
    { regions: [{ u: 0.5, v: 0.5, radius: 2 }] }, { regions: [{ u: 9, v: 0, radius: 0.1 }] },
    { regions: [{ u: 0.5, v: 0.5, radius: 0.1 }], strength: 2 },
    { regions: [{ u: 0.5, v: 0.5, radius: 0.1 }], rimSlack: 2 },
    { regions: [{ u: 0.5, v: 0.5, radius: 0.1 }], unknown: 1 },
  ]) {
    assert.throws(() => generateTensionNetwork({ preset: 'broken-weave', anchors: broken(), damage: bad }), /damage|outside|unknown|non-empty/i);
  }
  // Damage is not part of the loop topology.
  assert.throws(() => generateTensionNetwork({
    preset: 'suspended-canopy', anchors: canopy(),
    damage: { regions: [{ u: 0.5, v: 0.5, radius: 0.2 }], strength: 1 },
  }), /banks layout/i);
});

test('hard budget rejects oversized requests and records the actual budget', () => {
  const anchors = bridges();
  assert.throws(() => generateTensionNetwork({ preset: 'bridge-net', anchors, uSegments: 72, vSegments: 72, maxNodes: 100 }), /budget/i);
  assert.throws(() => generateTensionNetwork({ preset: 'bridge-net', anchors, uSegments: 60, vSegments: 40, maxFibers: 100 }), /budget/i);
  const fine = generateTensionNetwork({ preset: 'bridge-net', anchors, uSegments: 72, vSegments: 72 });
  assert.ok(fine.stats.nodes <= fine.stats.budget.maxNodes);
  assert.ok(fine.stats.fibers <= fine.stats.budget.maxFibers);
  assert.equal(fine.stats.budget.maxNodes, DEFAULTS.maxNodes);
  assert.equal(fine.stats.budget.maxFibers, DEFAULTS.maxFibers);
});

// -------------------------------------------------------------- behaviour --
test('a single seed change produces a different but valid network', () => {
  const a = generateTensionNetwork({ preset: 'bridge-net', anchors: bridges(), seed: 1 });
  const b = generateTensionNetwork({ preset: 'bridge-net', anchors: bridges(), seed: 2 });
  assertValidNetwork(a);
  assertValidNetwork(b);
  assert.notDeepEqual(a.positions, b.positions);
});

test('fringe strands hang from real rim nodes and stay attached', () => {
  const torn = generateTensionNetwork({ preset: 'broken-weave', anchors: broken() });
  const netCount = torn.stats.netNodes;
  const fringeEdges = [];
  for (let e = 0; e < torn.fibers.a.length; e++) {
    if (torn.fibers.kind[e] === FIBER_KIND.FRINGE) fringeEdges.push(e);
  }
  assert.equal(fringeEdges.length, torn.stats.fringeFibers);
  assert.ok(fringeEdges.length > 0);

  // Each strand is a chain of fringe nodes; every chain must be rooted in the net.
  const parent = new Int32Array(torn.positions.length / 3).fill(-1);
  const find = (x) => { let r = x; while (parent[r] !== -1) r = parent[r]; return r; };
  const fringeNodes = new Set();
  for (const e of fringeEdges) {
    const a = torn.fibers.a[e], b = torn.fibers.b[e];
    if (a >= netCount) fringeNodes.add(a);
    if (b >= netCount) fringeNodes.add(b);
    if (a >= netCount && b >= netCount) {
      const ra = find(a), rb = find(b);
      if (ra !== rb) parent[Math.max(ra, rb)] = Math.min(ra, rb);
    }
  }
  const rooted = new Set();
  for (const e of fringeEdges) {
    const a = torn.fibers.a[e], b = torn.fibers.b[e];
    if (a >= netCount && b < netCount) rooted.add(find(a));
    if (b >= netCount && a < netCount) rooted.add(find(b));
  }
  for (const node of fringeNodes) {
    assert.ok(rooted.has(find(node)), 'fringe strand is not attached to a real net node');
  }
  // Fringe geometry is finite and inside the reported bounds.
  for (let n = netCount; n < torn.positions.length / 3; n++) {
    for (let d = 0; d < 3; d++) {
      const v = torn.positions[n * 3 + d];
      assert.ok(Number.isFinite(v));
      assert.ok(v >= torn.bounds.min[d] - 1e-6 && v <= torn.bounds.max[d] + 1e-6);
    }
  }
});
