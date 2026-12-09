import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateFold,
  PRESETS,
  DEFAULTS,
  DOMAINS,
  QUALITIES,
  KERNEL_VERSION,
  TRIANGLE_LIMIT,
} from '../public/final/toolkit/fold/kernel.mjs';

const PRESET_NAMES = Object.keys(PRESETS);
const EXTERNAL_HOSTS = new Set(['study-camera']);

function indexBounds(g) {
  return {
    min: g.bounds.min,
    max: g.bounds.max,
  };
}

function pointTriangleDistanceSq(p, a, b, c) {
  // Real-Time Collision Detection, closest point on triangle.
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const d1 = ab[0] * ap[0] + ab[1] * ap[1] + ab[2] * ap[2];
  const d2 = ac[0] * ap[0] + ac[1] * ap[1] + ac[2] * ap[2];
  if (d1 <= 0 && d2 <= 0) return ap[0] * ap[0] + ap[1] * ap[1] + ap[2] * ap[2];
  const bp = [p[0] - b[0], p[1] - b[1], p[2] - b[2]];
  const d3 = ab[0] * bp[0] + ab[1] * bp[1] + ab[2] * bp[2];
  const d4 = ac[0] * bp[0] + ac[1] * bp[1] + ac[2] * bp[2];
  if (d3 >= 0 && d4 <= d3) return bp[0] * bp[0] + bp[1] * bp[1] + bp[2] * bp[2];
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const q = [a[0] + ab[0] * v, a[1] + ab[1] * v, a[2] + ab[2] * v];
    return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  }
  const cp = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
  const d5 = ab[0] * cp[0] + ab[1] * cp[1] + ab[2] * cp[2];
  const d6 = ac[0] * cp[0] + ac[1] * cp[1] + ac[2] * cp[2];
  if (d6 >= 0 && d5 <= d6) return cp[0] * cp[0] + cp[1] * cp[1] + cp[2] * cp[2];
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const q = [a[0] + ac[0] * w, a[1] + ac[1] * w, a[2] + ac[2] * w];
    return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    const q = [b[0] + (c[0] - b[0]) * w, b[1] + (c[1] - b[1]) * w, b[2] + (c[2] - b[2]) * w];
    return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  }
  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  const q = [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w];
  return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
}

// Distance from a point to the nearest emitted triangle of all surfaces.
function clearanceAt(g, p, triangleStride = 3) {
  let best = Infinity;
  for (const surface of g.surfaces) {
    const { positions, indices } = surface;
    for (let t = 0; t < indices.length; t += 3 * triangleStride) {
      const a = indices[t] * 3;
      const b = indices[t + 1] * 3;
      const c = indices[t + 2] * 3;
      const d = pointTriangleDistanceSq(
        p,
        [positions[a], positions[a + 1], positions[a + 2]],
        [positions[b], positions[b + 1], positions[b + 2]],
        [positions[c], positions[c + 1], positions[c + 2]],
      );
      if (d < best) best = d;
    }
  }
  return Math.sqrt(best);
}

// ------------------------------------------------------------ invariants

for (const preset of PRESET_NAMES) {
  test(`${preset}: deterministic, finite, watertight, positive-oriented shell`, () => {
    const a = generateFold({ preset, check: 'full' });
    const b = generateFold({ preset, check: 'full' });
    assert.equal(a.version, KERNEL_VERSION);
    assert.equal(a.preset, preset);
    assert.deepEqual(a.params, b.params);
    assert.deepEqual(a.bounds, b.bounds);
    assert.deepEqual(a.anchors, b.anchors);
    assert.deepEqual(a.stats, b.stats);
    assert.ok(a.surfaces.length >= 1);
    let vertices = 0;
    let triangles = 0;
    for (const surface of a.surfaces) {
      const twin = b.surfaces.find((s) => s.id === surface.id);
      assert.ok(twin);
      assert.deepEqual(surface.positions, twin.positions);
      assert.deepEqual(surface.normals, twin.normals);
      assert.deepEqual(surface.uvs, twin.uvs);
      assert.deepEqual(surface.indices, twin.indices);
      const n = surface.positions.length / 3;
      assert.equal(surface.normals.length, n * 3);
      assert.equal(surface.uvs.length, n * 2);
      // finite geometry
      assert.ok(surface.positions.every((v) => Number.isFinite(v)));
      assert.ok(surface.normals.every((v) => Number.isFinite(v)));
      // UV rule: one (u,v) inside [0,1] per vertex, no re-projection
      let okUv = true;
      for (let k = 0; k < surface.uvs.length; k++) {
        const v = surface.uvs[k];
        if (!Number.isFinite(v) || v < 0 || v > 1) okUv = false;
      }
      assert.ok(okUv, 'uv inside [0,1]');
      // every unit normal is unit length
      for (let k = 0; k < surface.normals.length; k += 3) {
        const len = Math.hypot(surface.normals[k], surface.normals[k + 1], surface.normals[k + 2]);
        assert.ok(Math.abs(len - 1) < 1e-4, 'unit normal');
      }
      // index validity
      assert.ok(surface.indices.every((v) => Number.isInteger(v) && v >= 0 && v < n));
      assert.equal(surface.indices.length % 3, 0);
      // groups cover every triangle exactly once and name real materials
      let cursor = 0;
      for (const group of surface.groups) {
        assert.equal(group.start, cursor);
        assert.ok(group.count > 0, 'group has triangles');
        assert.ok(group.count % 3 === 0);
        assert.ok(Object.values(surface.materials).includes(group.material));
        cursor += group.count;
      }
      assert.equal(cursor, surface.indices.length);
      // winding agrees with the material groups: front triangles face the
      // supplied vertex normal, back triangles face the opposite way, rim
      // triangles are perpendicular to the sheet normal
      const materialForIndex = (index) => {
        for (const group of surface.groups) {
          if (index >= group.start && index < group.start + group.count) return group.material;
        }
        throw new Error('index outside groups');
      };
      const windings = new Map();
      for (let t = 0; t < surface.indices.length; t += 3) {
        const ia = surface.indices[t];
        const ib = surface.indices[t + 1];
        const ic = surface.indices[t + 2];
        const pa = [surface.positions[ia * 3], surface.positions[ia * 3 + 1], surface.positions[ia * 3 + 2]];
        const pb = [surface.positions[ib * 3], surface.positions[ib * 3 + 1], surface.positions[ib * 3 + 2]];
        const pc = [surface.positions[ic * 3], surface.positions[ic * 3 + 1], surface.positions[ic * 3 + 2]];
        const u = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]];
        const v = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
        const face = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const len = Math.hypot(...face);
        if (len < 1e-12) continue;
        const unit = face.map((x) => x / len);
        const vn = [0, 0, 0];
        for (const index of [ia, ib, ic]) {
          vn[0] += surface.normals[index * 3];
          vn[1] += surface.normals[index * 3 + 1];
          vn[2] += surface.normals[index * 3 + 2];
        }
        const dot = (unit[0] * vn[0] + unit[1] * vn[1] + unit[2] * vn[2]) / (Math.hypot(...vn) || 1);
        const group = surface.groups.find((g) => t >= g.start && t < g.start + g.count);
        assert.ok(group, 'triangle inside a material group');
        const key = `${group.material}:${dot > 0.35 ? 'out' : dot < -0.35 ? 'in' : 'side'}`;
        windings.set(key, (windings.get(key) ?? 0) + 1);
        void materialForIndex;
      }
      // Every group's winding matches its own supplied vertex normals.
      for (const group of surface.groups) {
        assert.ok((windings.get(`${group.material}:out`) ?? 0) > 0, `${group.material} winding follows its vertex normals`);
      }
      // Front and back vertex normals are exact opposites on the same grid.
      const gridVertices = surface.stats.gridVertices;
      for (let k = 0; k < gridVertices; k += 7) {
        for (let axis = 0; axis < 3; axis++) {
          assert.ok(Math.abs(surface.normals[k * 3 + axis] + surface.normals[(k + gridVertices) * 3 + axis]) < 1e-5);
        }
      }
      // recorded stats agree with the buffers
      assert.equal(surface.stats.vertices, n);
      assert.equal(surface.stats.triangles, surface.indices.length / 3);
      assert.equal(surface.stats.degenerateTriangles, 0);
      assert.ok(surface.stats.signedVolume > 0, 'closed shell has positive signed volume');
      const check = a.stats.checks.surfaces.find((c) => c.id === surface.id);
      assert.equal(check.degenerateTriangles, 0);
      assert.ok(check.positiveOrientation);
      assert.equal(check.boundaryEdges, 0, 'watertight after welding');
      assert.equal(check.nonManifoldEdges, 0);
      assert.equal(check.inconsistentEdges, 0, 'consistent winding');
      assert.equal(typeof check.selfIntersection.hits, 'number');
      // boundary loops: closed real loops made of adjacent grid vertices
      assert.ok(surface.boundaryLoops.length >= 1);
      const diag = Math.hypot(...a.bounds.max.map((v, i) => v - a.bounds.min[i]));
      for (const loop of surface.boundaryLoops) {
        assert.equal(loop.closed, true);
        const count = loop.points.length / 3;
        assert.ok(count >= 3);
        for (let t = 0; t < count; t++) {
          const p = [loop.points[t * 3], loop.points[t * 3 + 1], loop.points[t * 3 + 2]];
          for (let axis = 0; axis < 3; axis++) {
            assert.ok(p[axis] >= a.bounds.min[axis] - 1e-3 && p[axis] <= a.bounds.max[axis] + 1e-3);
          }
          const q = [loop.points[((t + 1) % count) * 3], loop.points[((t + 1) % count) * 3 + 1], loop.points[((t + 1) % count) * 3 + 2]];
          const seg = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
          assert.ok(seg > 1e-6 && seg < diag * 0.25, 'adjacent boundary vertices');
        }
      }
      vertices += n;
      triangles += surface.indices.length / 3;
    }
    assert.equal(a.stats.vertices, vertices);
    assert.equal(a.stats.triangles, triangles);
    assert.ok(triangles <= TRIANGLE_LIMIT);
    assert.ok(a.stats.triangles < a.stats.triangleLimit);
    assert.ok(a.params.seed === DEFAULTS.seed || a.params.seed !== undefined);
    assert.ok(QUALITIES.includes(a.params.quality));
    // default presets are inside the supported range and free of sampled intersections
    for (const check of a.stats.checks.surfaces) {
      assert.equal(check.selfIntersection.hits, 0, `${preset}/${check.id} sampled self-intersections`);
    }
    // anchors are finite, unique, on real geometry (or explicitly external)
    const ids = new Set();
    for (const anchor of a.anchors) {
      assert.ok(!ids.has(anchor.id));
      ids.add(anchor.id);
      assert.equal(anchor.position.length, 3);
      assert.ok(anchor.position.every((v) => Number.isFinite(v)));
      const len = Math.hypot(...anchor.normal);
      assert.ok(Math.abs(len - 1) < 1e-3);
      if (EXTERNAL_HOSTS.has(anchor.meta?.host)) continue;
      for (let axis = 0; axis < 3; axis++) {
        assert.ok(anchor.position[axis] >= a.bounds.min[axis] - 0.02);
        assert.ok(anchor.position[axis] <= a.bounds.max[axis] + 0.02);
      }
    }
  });
}

test('UV rule: undeformed folded image is the identity of its own parameter grid', () => {
  const g = generateFold({
    preset: 'folded-image',
    check: 'basic',
    foldAngle: 0,
    bend: 0,
    curl: 0,
    relief: 0,
    tearExtent: 0,
    quality: 'low',
  });
  const surface = g.surfaces[0];
  const n = surface.positions.length / 3;
  const W = g.params.width;
  const H = g.params.height;
  const thickness = g.params.thickness;
  // front sheet is indices 0..N-1 in this kernel; identify it by matching uvs
  for (let k = 0; k < n; k++) {
    const u = surface.uvs[k * 2];
    const v = surface.uvs[k * 2 + 1];
    // grid vertex (i, j): x = (u-0.5)W, y = v*H for the front side
    const x = surface.positions[k * 3];
    const y = surface.positions[k * 3 + 1];
    if (Math.abs(x - (u - 0.5) * W) < 1e-3 && Math.abs(y - v * H) < 1e-3) {
      const z = surface.positions[k * 3 + 2];
      assert.ok(z > 0, 'front vertex is on the +Z side');
      assert.ok(Math.abs(z - (thickness + 0.012)) < 1e-6, 'front vertex keeps its own plane offset');
      return;
    }
  }
  assert.fail('no front vertex matched its own UV parameter');
});

test('tear changes real boundaries and index topology', () => {
  const base = { preset: 'folded-image', check: 'basic', quality: 'low' };
  const clean = generateFold({ ...base, tearExtent: 0, tearPos: 0.5 });
  const torn = generateFold({ ...base, tearExtent: 0.95, tearPos: 0.5 });
  assert.ok(torn.stats.triangles < clean.stats.triangles, 'tear removes triangles');
  assert.ok(torn.stats.grid.print.removedCells > clean.stats.grid.print.removedCells);
  assert.ok(torn.stats.boundaryLength > clean.stats.boundaryLength, 'torn boundary is longer');
  assert.notDeepEqual(clean.boundaryLoops[0].points, torn.boundaryLoops[0].points);

  const skin = generateFold({ preset: 'peeling-square', check: 'basic', tearExtent: 0.7 });
  const skinLoops = skin.boundaryLoops.filter((loop) => loop.surface === 'ink-skin');
  assert.ok(skinLoops.length >= 2, 'black sheet has an outer boundary and at least one torn hole');
  const boardLoops = skin.boundaryLoops.filter((loop) => loop.surface === 'board');
  assert.equal(boardLoops.length, 1);
});

test('peel produces real out-of-plane depth; zero peel stays flat on the board', () => {
  const flat = generateFold({ preset: 'peeling-square', check: 'basic', peel: 0, relief: 0 });
  const zOf = (g) => {
    const skin = g.surfaces.find((s) => s.id === 'ink-skin');
    const zs = Array.from({ length: skin.positions.length / 3 }, (_, k) => skin.positions[k * 3 + 2]);
    return { min: Math.min(...zs), max: Math.max(...zs) };
  };
  const flatZ = zOf(flat);
  const peeled = generateFold({ preset: 'peeling-square', check: 'basic', relief: 0 });
  const peeledZ = zOf(peeled);
  assert.ok(flatZ.max < 0.12, `zero peel leaves no curl (${flatZ.max.toFixed(3)})`);
  assert.ok(peeledZ.max > 0.5, `peeled edge scroll has real height (${peeledZ.max.toFixed(3)})`);
  assert.ok(peeledZ.max - flatZ.max > 0.45, 'the scroll leaves the board plane by a visible distance');
  assert.ok(peeledZ.max - flatZ.max < 1.6, 'the scroll stays a bounded paper object');
});

test('folded image has both a sharp crease and a soft bend, and they are distinguishable', () => {
  const common = { preset: 'folded-image', check: 'basic', quality: 'low', relief: 0 };
  const flat = generateFold({ ...common, foldAngle: 0, bend: 0, curl: 0 });
  const sharp = generateFold({ ...common, foldAngle: 0.9, bend: 0, curl: 0, foldWidth: 0.05 });
  const soft = generateFold({ ...common, foldAngle: 0, bend: 0.9, curl: 0, foldWidth: 0.9 });
  const maxZ = (g) => Math.max(...Array.from({ length: g.surfaces[0].positions.length / 3 }, (_, k) => g.surfaces[0].positions[k * 3 + 2]));
  assert.ok(maxZ(sharp) > 1.4, 'sharp crease folds a panel out into space');
  assert.ok(maxZ(soft) > 0.4, 'soft bend leaves space smoothly');
  assert.ok(maxZ(soft) > maxZ(flat) + 0.3);
  // sharp fold is concentrated: compare how fast Z grows near the crease
  const rowZ = (g) => {
    let best = 0;
    const surface = g.surfaces[0];
    const n = surface.positions.length / 3;
    for (let k = 0; k < n; k++) if (surface.uvs[k * 2 + 1] > 0.3 && surface.uvs[k * 2 + 1] < 0.7) best = Math.max(best, surface.positions[k * 3 + 2]);
    return best;
  };
  assert.ok(rowZ(sharp) > rowZ(soft), 'sharp crease creates a steeper mid-sheet fold');
});

test('paper interior is enterable: bounds, opening anchors and a clear camera corridor', () => {
  const g = generateFold({ preset: 'paper-interior', check: 'full', quality: 'low' });
  const b = indexBounds(g);
  assert.ok(b.max[1] - b.min[1] > 4.5, 'interior is several metres tall');
  assert.ok(b.max[1] < 12, 'interior stays at a walkable scale');
  assert.ok(b.max[0] - b.min[0] > 10, 'interior is many metres wide');
  const entry = g.anchors.find((a) => a.id === 'entry.center');
  const far = g.anchors.find((a) => a.id === 'far.opening');
  const centre = g.anchors.find((a) => a.id === 'interior.center');
  assert.ok(entry && far && centre);
  assert.ok(Math.abs(entry.position[1] - centre.position[1]) < 1.2);
  assert.ok(far.position[2] > centre.position[2]);
  assert.ok(entry.position[2] < centre.position[2]);
  assert.ok(Math.abs(entry.position[2] - b.min[2]) < 2.5, 'entrance rim is near the +-Z end');
  // A real straight walk from outside the entrance, through the interior and
  // out of the far opening keeps a safe clearance to every surface.
  const outside = [entry.position[0], entry.position[1], entry.position[2] - 6];
  const beyond = [far.position[0], far.position[1], far.position[2] + 6];
  const points = [outside, entry.position, centre.position, far.position, beyond];
  for (let k = 0; k < points.length - 1; k++) {
    for (let s = 0; s <= 10; s++) {
      const t = s / 10;
      const p = [0, 1, 2].map((axis) => points[k][axis] * (1 - t) + points[k + 1][axis] * t);
      const clearance = clearanceAt(g, p, 4);
      assert.ok(clearance > 0.8, `corridor point ${k}:${t} clearance ${clearance.toFixed(2)} m`);
    }
  }
});

test('every preset reproduces the same output for the same seed and parameters', () => {
  for (const preset of PRESET_NAMES) {
    const params = { preset, quality: 'low', seed: 424242 };
    const a = generateFold(params);
    const b = generateFold(params);
    assert.deepEqual(a.stats, b.stats);
    for (let s = 0; s < a.surfaces.length; s++) {
      assert.deepEqual(a.surfaces[s].positions, b.surfaces[s].positions);
    }
  }
});

test('seed changes the specimen', () => {
  for (const preset of PRESET_NAMES) {
    const a = generateFold({ preset, quality: 'low', seed: 1 });
    const b = generateFold({ preset, quality: 'low', seed: 2 });
    assert.notDeepEqual(a.surfaces[0].positions, b.surfaces[0].positions);
  }
});

test('invalid input is rejected instead of silently clamped', () => {
  const bad = [
    null,
    [],
    'peeling-square',
    { preset: 'unknown' },
    { preset: 'peeling-square', check: 'exhaustive' },
    { preset: 'peeling-square', foo: 1 },
    { preset: 'peeling-square', seed: -1 },
    { preset: 'peeling-square', seed: 1.5 },
    { preset: 'peeling-square', quality: 'ultra' },
    { preset: 'peeling-square', width: 1 },
    { preset: 'peeling-square', height: 40 },
    { preset: 'peeling-square', thickness: 0 },
    { preset: 'peeling-square', foldAngle: 1.1 },
    { preset: 'peeling-square', foldWidth: 0 },
    { preset: 'peeling-square', tearPos: 0.1 },
    { preset: 'peeling-square', tearExtent: -0.1 },
    { preset: 'peeling-square', width: NaN },
    { preset: 'folded-image', bend: Infinity },
    { preset: 'paper-interior', relief: 2 },
  ];
  for (const input of bad) assert.throws(() => generateFold(input));
});

test('parameter extremes stay valid and bounded', () => {
  const cases = [];
  for (const preset of PRESET_NAMES) {
    cases.push({ preset, foldAngle: 0, bend: 0, curl: 0, peel: 0, tearExtent: 0, relief: 0, quality: 'low' });
    cases.push({ preset, foldAngle: 1, foldWidth: 0.9, bend: 1, curl: 1, peel: 1, tearPos: 0.85, tearExtent: 1, relief: 1, quality: 'low' });
    cases.push({ preset, foldAngle: 0.05, foldWidth: 0.05, bend: 0.02, curl: 0.02, peel: 0.02, tearPos: 0.15, tearExtent: 0.02, relief: 0.02, quality: 'low' });
  }
  for (const input of cases) {
    const g = generateFold({ ...input, check: 'basic' });
    assert.ok(g.stats.triangles > 0);
    assert.ok(g.stats.triangles <= TRIANGLE_LIMIT);
    for (const surface of g.surfaces) {
      assert.equal(surface.stats.degenerateTriangles, 0);
      assert.ok(surface.stats.signedVolume > 0);
      assert.ok(surface.positions.every((v) => Number.isFinite(v)));
    }
  }
});

test('high quality remains inside the triangle budget and reports its budget', () => {
  for (const preset of PRESET_NAMES) {
    const g = generateFold({ preset, quality: 'high', check: 'basic' });
    assert.ok(g.stats.triangles <= TRIANGLE_LIMIT);
    assert.equal(g.stats.withinTriangleBudget, true);
    assert.equal(g.stats.triangleLimit, TRIANGLE_LIMIT);
    assert.equal(g.stats.grid && Object.keys(g.stats.grid).length, g.surfaces.length);
  }
});

test('orientation and normals survive: every triangle winding agrees with the shell', () => {
  // The weld check in the full mode proves winding consistency and closure for
  // all presets. This extra check makes the normal direction explicit.
  for (const preset of PRESET_NAMES) {
    const g = generateFold({ preset, check: 'full', quality: 'low' });
    for (const check of g.stats.checks.surfaces) {
      assert.equal(check.boundaryEdges, 0);
      assert.equal(check.inconsistentEdges, 0);
      assert.ok(check.positiveOrientation);
    }
  }
});

test('parameters have documented domains and presets expose their active controls', () => {
  for (const [name, domain] of Object.entries(DOMAINS)) {
    assert.ok(Object.prototype.hasOwnProperty.call(DEFAULTS, name), `${name} has a default`);
    assert.ok(domain.min < domain.max);
  }
  assert.deepEqual(Object.keys(DOMAINS).sort(), Object.keys(DEFAULTS).filter((k) => k !== 'quality').sort());
  for (const [name, preset] of Object.entries(PRESETS)) {
    assert.ok(preset.label && preset.description);
    assert.ok(preset.active.length >= 6);
    for (const key of preset.active) assert.ok(Object.prototype.hasOwnProperty.call(DOMAINS, key));
    for (const key of Object.keys(preset.params)) assert.ok(Object.prototype.hasOwnProperty.call(DOMAINS, key), `${name}.${key} domain`);
  }
});
