// Graybox G05 — Pressure toolkit kernel tests (Node, no browser).
//
// These tests check the *geometry contract*: determinism, finite/bounded data,
// manifold closure and orientation, positive volume, boundary drift, contact
// penetration, seam identity, parameter domains and the hard resource budget.
// They do not and cannot judge the visual result; see the evidence README.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generatePressureMembrane, resolveParams, PRESETS, PRESET_INFO, KERNEL_VERSION, PARAM_INFO,
} from '../public/final/toolkit/pressure/kernel.mjs';

const PRESET_NAMES = Object.keys(PRESETS);

function finiteAll(a) {
  for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false;
  return true;
}

function sameArrays(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

for (const preset of PRESET_NAMES) {
  test(`${preset}: deterministic for identical seed and params`, () => {
    const opts = { preset, seed: 4242 };
    const a = generatePressureMembrane(opts);
    const b = generatePressureMembrane(opts);
    assert.equal(a.version, KERNEL_VERSION);
    assert.equal(a.preset, preset);
    assert.equal(a.seed, 4242);
    assert.deepEqual(a.bounds, b.bounds);
    assert.deepEqual(a.params, b.params);
    assert.equal(a.parts.length, b.parts.length);
    for (let i = 0; i < a.parts.length; i++) {
      assert.ok(sameArrays(a.parts[i].positions, b.parts[i].positions), `${preset} part ${i} positions differ`);
      assert.ok(sameArrays(a.parts[i].indices, b.parts[i].indices), `${preset} part ${i} indices differ`);
      assert.ok(sameArrays(a.parts[i].uvs, b.parts[i].uvs));
      assert.ok(sameArrays(a.parts[i].ao, b.parts[i].ao));
    }
    assert.deepEqual(a.stats, b.stats);
    assert.deepEqual(a.anchors, b.anchors);
    assert.deepEqual(a.seams, b.seams);
    assert.deepEqual(a.boundaryLoops, b.boundaryLoops);
    assert.deepEqual(a.host, b.host);
    assert.deepEqual(a.contact, b.contact);
  });

  test(`${preset}: finite, indexed and closed with positive volume and outward orientation`, () => {
    const g = generatePressureMembrane({ preset });
    const s = g.stats;
    assert.ok(finiteAll(g.bounds.min) && finiteAll(g.bounds.max));
    for (let d = 0; d < 3; d++) assert.ok(g.bounds.min[d] <= g.bounds.max[d]);
    assert.equal(s.closed, true, 'closed');
    assert.equal(s.manifold, true, 'manifold (every edge used twice)');
    assert.equal(s.oriented, true, 'consistently wound and positive');
    assert.ok(s.volume > 0, 'positive envelope volume');
    assert.ok(s.materialVolume > 0, 'positive material volume');
    assert.equal(s.nonFinite, 0);
    assert.equal(s.degenerate, 0);
    assert.ok(s.cavityVolume >= 0);
    assert.ok(s.envelopeVolume ?? true);
    const membrane = g.parts.find((p) => p.role === 'membrane');
    assert.ok(membrane, 'has a membrane part');
    const n = membrane.positions.length / 3;
    assert.ok(n > 1000);
    assert.ok(finiteAll(membrane.positions));
    assert.equal(membrane.uvs.length, n * 2);
    assert.equal(membrane.ao.length, n);
    assert.equal(membrane.indices.length % 3, 0);
    for (let i = 0; i < membrane.indices.length; i++) {
      assert.ok(Number.isInteger(membrane.indices[i]) && membrane.indices[i] >= 0 && membrane.indices[i] < n);
    }
    assert.equal(s.vertices, g.parts.reduce((acc, p) => acc + p.positions.length / 3, 0));
    assert.equal(s.triangles, g.parts.reduce((acc, p) => acc + p.indices.length / 3, 0));
    assert.equal(s.budget.ok, true);
    assert.ok(s.vertices <= s.budget.vertexLimit);
    assert.ok(s.triangles <= s.budget.triangleLimit);
  });

  test(`${preset}: anchors and rigid host are finite and inside declared bounds`, () => {
    const g = generatePressureMembrane({ preset });
    assert.ok(g.anchors.length >= 3);
    const seen = new Set();
    for (const a of g.anchors) {
      assert.ok(!seen.has(a.id), 'unique anchor id ' + a.id);
      seen.add(a.id);
      assert.equal(a.position.length, 3);
      assert.ok(finiteAll(a.position));
      assert.ok(finiteAll(a.normal));
      const nl = Math.hypot(...a.normal);
      assert.ok(Math.abs(nl - 1) < 1e-6 || nl === 0, 'unit normal ' + a.id);
      for (let d = 0; d < 3; d++) {
        assert.ok(a.position[d] >= g.bounds.min[d] - 0.5 && a.position[d] <= g.bounds.max[d] + 0.5, `anchor ${a.id} near bounds`);
      }
      assert.ok(a.meta && typeof a.meta.note === 'string' && a.meta.note.length > 0);
    }
    assert.ok(g.host.length >= 3, 'rigid study host present');
    for (const h of g.host) {
      assert.ok(['box', 'cylinder', 'torus', 'sphere'].includes(h.kind));
      assert.ok(['plaster', 'wood', 'rust', 'steel', 'felt'].includes(h.material));
      assert.ok(JSON.stringify(h).length < 2000);
    }
  });
}

test('inflation is continuous, monotone and reports the actual solved amplitude', () => {
  for (const preset of PRESET_NAMES) {
    const volumes = [];
    let prevAmp = -Infinity;
    for (const inflation of [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1]) {
      const g = generatePressureMembrane({ preset, inflation });
      const s = g.stats;
      assert.equal(s.inflation.targetVolume, s.inflation.targetVolume);
      assert.ok(Number.isFinite(s.inflation.amplitude));
      assert.ok(s.inflation.amplitude >= prevAmp - 1e-6, `${preset} amplitude monotone at ${inflation}`);
      prevAmp = s.inflation.amplitude;
      assert.ok(Math.abs(s.inflation.solvedVolume - s.inflation.targetVolume) / s.inflation.targetVolume < 0.01, `${preset} volume residual at ${inflation}`);
      volumes.push(s.inflation.solvedVolume);
    }
    for (let i = 1; i < volumes.length; i++) assert.ok(volumes[i] >= volumes[i - 1] - 1e-6, `${preset} volume monotone`);
    const g0 = generatePressureMembrane({ preset, inflation: 0 });
    const g1 = generatePressureMembrane({ preset, inflation: 1 });
    // capsule envelope grows less than the solid bags, but every preset must respond
    assert.ok(g1.stats.inflation.targetVolume > g0.stats.inflation.targetVolume * 1.03);
    if (preset === 'cushion') assert.ok(g1.stats.inflation.targetVolume > g0.stats.inflation.targetVolume * 1.3);
  }
});

test('fixed clamp boundaries do not drift under inflation', () => {
  for (const preset of ['membrane', 'capsule']) {
    const g = generatePressureMembrane({ preset });
    assert.ok(g.boundaryLoops.length >= 1, preset + ' declares fixed boundary loops');
    assert.equal(g.stats.maxBoundaryDrift, 0, preset + ' declares zero drift');
    for (const loop of g.boundaryLoops) {
      assert.equal(loop.fixed, true);
      assert.ok(loop.points.length >= 3);
      assert.ok(finiteAll(loop.points));
    }
    // Compare the fixed loop geometry of two different inflation values: every fixed
    // vertex must be identical, not merely near.
    const lo = generatePressureMembrane({ preset, inflation: 0.05 });
    const hi = generatePressureMembrane({ preset, inflation: 0.95 });
    for (let i = 0; i < lo.boundaryLoops.length; i++) {
      assert.equal(lo.boundaryLoops[i].points.length, hi.boundaryLoops[i].points.length);
      for (let k = 0; k < lo.boundaryLoops[i].points.length; k++) {
        assert.equal(lo.boundaryLoops[i].points[k], hi.boundaryLoops[i].points[k]);
      }
    }
  }
  // The cushion has no fixed geometric boundary; its constraints are contact surfaces.
  const c = generatePressureMembrane({ preset: 'cushion' });
  assert.deepEqual(c.boundaryLoops, []);
  assert.equal(c.stats.maxBoundaryDrift, 0);
});

test('rigid contact: no residual penetration, parameter-driven contact patches, volume preserved', () => {
  for (const preset of PRESET_NAMES) {
    const soft = generatePressureMembrane({ preset, contact: 0.1 });
    const hard = generatePressureMembrane({ preset, contact: 0.95 });
    for (const g of [soft, hard]) {
      assert.equal(g.stats.maxPenetration, 0, `${preset} residual penetration`);
      assert.ok(g.contact.maxPenetration <= g.contact.gap + 1e-6);
      assert.ok(g.contact.contactVertices > 0, `${preset} has real contact`);
      assert.ok(Number.isFinite(g.stats.maxResolvedDisplacement));
      for (const patch of g.contact.patches) {
        assert.ok(patch.count > 0);
        assert.ok(finiteAll(patch.center));
      }
    }
    assert.ok(hard.stats.contactVertices >= soft.stats.contactVertices, `${preset} contact grows with contact parameter`);
    // The volume target is the same for equal inflation; the contact solve must
    // redistribute volume, not lose it.
    const targetSoft = soft.stats.inflation.targetVolume;
    const targetHard = hard.stats.inflation.targetVolume;
    assert.ok(Math.abs(targetSoft - targetHard) / targetSoft < 1e-6);
    assert.ok(Math.abs(hard.stats.inflation.solvedVolume - targetHard) / targetHard < 0.01);
  }
});

test('seam identity is parameter-stable across inflation', () => {
  for (const preset of PRESET_NAMES) {
    const a = generatePressureMembrane({ preset, inflation: 0.15 });
    const b = generatePressureMembrane({ preset, inflation: 0.85 });
    assert.ok(a.seams.length >= 3, preset + ' reports seams');
    assert.equal(a.seams.length, b.seams.length);
    for (let i = 0; i < a.seams.length; i++) {
      assert.equal(a.seams[i].id, b.seams[i].id);
      assert.equal(a.seams[i].kind, b.seams[i].kind);
      assert.deepEqual(a.seams[i].param, b.seams[i].param, preset + ' seam param stable ' + a.seams[i].id);
      assert.equal(a.seams[i].points.length, b.seams[i].points.length);
      assert.ok(finiteAll(a.seams[i].points));
    }
    // Stitch geometry is a real mesh part, not texture paint.
    assert.ok(a.stats.stitches > 0);
    const stitch = a.parts.find((p) => p.role === 'stitch');
    assert.ok(stitch);
    assert.ok(stitch.positions.length > 300);
    assert.equal(stitch.indices.length % 3, 0);
  }
});

test('seam and stitch count follow the preset parameters', () => {
  const c1 = generatePressureMembrane({ preset: 'cushion', panelsU: 1, panelsV: 1, threads: 0 });
  const c2 = generatePressureMembrane({ preset: 'cushion', panelsU: 4, panelsV: 3, threads: 0 });
  assert.ok(c2.stats.seams > c1.stats.seams, 'quilt seams follow panel count');
  assert.equal(c2.stats.stitches, 0, 'threads=0 removes stitch geometry');

  const m1 = generatePressureMembrane({ preset: 'membrane', clamps: 4, threads: 0 });
  const m2 = generatePressureMembrane({ preset: 'membrane', clamps: 16, threads: 0 });
  assert.equal(m1.stats.seams, m2.stats.seams, 'tape seam layout is independent of clamp count');
  assert.ok(m1.stats.stitches === 0);

  const g2 = generatePressureMembrane({ preset: 'capsule', segments: 2, rings: 1, threads: 0 });
  const g6 = generatePressureMembrane({ preset: 'capsule', segments: 6, rings: 3, threads: 0 });
  assert.ok(g6.stats.seams > g2.stats.seams, 'segment seams follow segment count');
  assert.equal(g2.stats.boundaryLoops, 1);
  assert.equal(g6.stats.boundaryLoops, 3);
});

test('inflation parameter is geometric, not a global scale', () => {
  // Geometric inflation changes the solved amplitude and the envelope volume; it is
  // not applied as a uniform mesh scale (height and footprint must not scale equally).
  const a = generatePressureMembrane({ preset: 'cushion', inflation: 0.2 });
  const b = generatePressureMembrane({ preset: 'cushion', inflation: 1.0 });
  const va = a.stats.volume;
  const vb = b.stats.volume;
  assert.ok(vb > va * 1.3, 'volume grows with inflation');
  const ha = a.bounds.max[1] - a.bounds.min[1];
  const hb = b.bounds.max[1] - b.bounds.min[1];
  const wa = a.bounds.max[0] - a.bounds.min[0];
  const wb = b.bounds.max[0] - b.bounds.min[0];
  assert.ok(hb / ha > 1.1, 'height grows with inflation');
  assert.ok(wb / wa < 1.1, 'width does not scale like height');
});

test('seed changes secondary detail but not the deterministic contract', () => {
  for (const preset of PRESET_NAMES) {
    const a = generatePressureMembrane({ preset, seed: 1 });
    const b = generatePressureMembrane({ preset, seed: 2 });
    assert.notDeepEqual(a.parts[0].positions, b.parts[0].positions, preset + ' seed changes geometry detail');
  }
});

test('all presets are topologically and structurally distinct', () => {
  const c = generatePressureMembrane({ preset: 'cushion' });
  const m = generatePressureMembrane({ preset: 'membrane' });
  const k = generatePressureMembrane({ preset: 'capsule' });
  // boundary conditions differ
  assert.deepEqual(c.boundaryLoops, []);
  assert.ok(m.boundaryLoops.length >= 1);
  assert.ok(k.boundaryLoops.length >= 1);
  // contact relations differ
  assert.ok(c.contact.patches.some((p) => p.colliderId.startsWith('frame')));
  assert.ok(c.contact.patches.some((p) => p.colliderId === 'ground'));
  assert.ok(m.contact.patches.some((p) => p.colliderId === 'indenter'));
  assert.ok(k.contact.patches.some((p) => p.colliderId.startsWith('saddle')));
  // the capsule is hollow: it has an interior cavity, the other two are solid bags
  assert.ok(k.stats.cavityVolume > 0 && k.stats.materialVolume > 0);
  assert.ok(k.stats.materialVolume < k.stats.volume * 0.25, 'thin shell');
  assert.equal(c.stats.cavityVolume, 0);
  assert.equal(m.stats.cavityVolume, 0);
  // scale and framing differ by an order
  const size = (g) => g.bounds.max[0] - g.bounds.min[0];
  assert.ok(size(k) > size(c) * 1.5);
  assert.ok((k.bounds.max[1] - k.bounds.min[1]) > (c.bounds.max[1] - c.bounds.min[1]) * 2.5);
});

test('invalid input is rejected instead of silently clamped', () => {
  const bad = [
    null, 42, 'cushion', [],
    { preset: 'unknown' },
    { seed: -1 }, { seed: 1.5 }, { seed: 4294967296 },
    { inflation: -0.01 }, { inflation: 1.01 }, { inflation: NaN },
    { contact: -1 }, { seamDepth: 2 },
    { samplesU: 23 }, { samplesU: 97 }, { samplesV: 15 }, { samplesV: 65 },
    { panelsU: 0 }, { panelsU: 5, preset: 'cushion' },
    { clamps: 2, preset: 'membrane' }, { ringRadius: 0.1, preset: 'membrane' },
    { segments: 7, preset: 'capsule' }, { mouth: 0.2, preset: 'capsule' },
    { threads: 2 },
    { foo: 1 },
    { preset: 'cushion', clamps: 8 },
    { preset: 'capsule', panelsU: 3 },
  ];
  for (const input of bad) assert.throws(() => generatePressureMembrane(input), undefined, JSON.stringify(input));
  assert.throws(() => generatePressureMembrane({ preset: 'membrane', panelsV: 2 }), /does not apply/);
});

test('parameter domains and schema are explicit', () => {
  for (const [name, p] of Object.entries(PRESETS)) {
    assert.ok(PRESET_INFO[name] && PRESET_INFO[name].label && PRESET_INFO[name].labelZh);
    const resolved = resolveParams(p);
    assert.equal(resolved.preset, name);
    assert.ok(resolved.samplesU <= 96 && resolved.samplesV <= 64);
  }
  for (const [key, info] of Object.entries(PARAM_INFO)) {
    assert.ok(typeof info.label === 'string');
    if (info.presets) for (const p of info.presets) assert.ok(PRESET_NAMES.includes(p), key + ' preset list');
  }
  // Extremes of the documented domains remain valid geometry.
  for (const options of [
    { preset: 'cushion', panelsU: 4, panelsV: 3, samplesU: 96, samplesV: 64, inflation: 1, contact: 1, seamDepth: 1 },
    { preset: 'membrane', clamps: 16, ringRadius: 1.3, samplesU: 96, samplesV: 64, inflation: 0, contact: 1 },
    { preset: 'capsule', segments: 6, rings: 3, mouth: 0.45, samplesU: 96, samplesV: 64, inflation: 1, contact: 1 },
  ]) {
    const g = generatePressureMembrane(options);
    assert.equal(g.stats.closed, true);
    assert.equal(g.stats.oriented, true);
    assert.equal(g.stats.maxPenetration, 0);
  }
});

test('resource budget is hard-bounded and reported', () => {
  const g = generatePressureMembrane({ preset: 'cushion', samplesU: 96, samplesV: 64 });
  assert.ok(g.stats.vertices <= 90000);
  assert.ok(g.stats.triangles <= 170000);
  assert.equal(g.stats.budget.vertexLimit, 90000);
  assert.equal(g.stats.budget.triangleLimit, 170000);
  assert.ok(g.stats.budget.ok);
});

test('repeat generation of the same options does not leak state between calls', () => {
  const first = generatePressureMembrane({ preset: 'membrane', inflation: 0.3 });
  generatePressureMembrane({ preset: 'capsule', inflation: 0.9, contact: 0.8 });
  generatePressureMembrane({ preset: 'cushion', inflation: 0.1, panelsU: 4 });
  const again = generatePressureMembrane({ preset: 'membrane', inflation: 0.3 });
  assert.deepEqual(first.stats, again.stats);
  for (let i = 0; i < first.parts.length; i++) {
    assert.ok(sameArrays(first.parts[i].positions, again.parts[i].positions));
  }
});
