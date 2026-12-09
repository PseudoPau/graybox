import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RECIPES, RECIPE_VERSION, generateMaps} from '../public/final/toolkit/materials/recipes.mjs';

const sum = (a) => {
  let h = 2166136261;
  for (let i = 0; i < a.length; i += 17) {
    h ^= a[i];
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

test('plain control has no maps', () => {
  assert.equal(RECIPES.M00.kind, 'plain');
  assert.equal(generateMaps('M00', 1, 32), null);
});

test('every mapped recipe is deterministic in (id, seed, size)', () => {
  for (const id of ['M01', 'M02', 'M03']) {
    const a = generateMaps(id, 812, 64);
    const b = generateMaps(id, 812, 64);
    assert.equal(a.version, RECIPE_VERSION);
    assert.equal(a.size, 64);
    assert.equal(a.color.length, 64 * 64 * 4);
    assert.equal(a.rough.length, a.color.length);
    assert.equal(a.height.length, a.color.length);
    assert.equal(sum(a.color), sum(b.color), `${id} colour not deterministic`);
    assert.equal(sum(a.rough), sum(b.rough), `${id} roughness not deterministic`);
    assert.equal(sum(a.height), sum(b.height), `${id} height not deterministic`);
    assert.notEqual(sum(a.color), sum(generateMaps(id, 813, 64).color), `${id} seed does nothing`);
  }
});

test('mapped recipes differ from one another', () => {
  const m1 = generateMaps('M01', 7, 64);
  const m2 = generateMaps('M02', 7, 64);
  assert.notEqual(sum(m1.color), sum(m2.color));
  assert.notEqual(sum(m1.rough), sum(m2.rough));
  assert.notEqual(sum(m1.height), sum(m2.height));
});

test('map values stay in range and record their color space', () => {
  for (const id of ['M01', 'M02', 'M03']) {
    const m = generateMaps(id, 3, 32);
    for (const key of ['color', 'rough', 'height']) {
      for (let i = 0; i < m[key].length; i++) {
        const v = m[key][i];
        assert.ok(Number.isInteger(v) && v >= 0 && v <= 255, `${id}.${key} out of range`);
      }
    }
    assert.equal(m.meta.colorSpace, 'srgb');
    assert.equal(m.meta.scalarSpace, 'linear');
    assert.equal(m.meta.mapping, 'triplanar-world');
    assert.equal(m.meta.tileable, true);
  }
});

test('unknown recipe returns null', () => {
  assert.equal(generateMaps('M99', 1, 16), null);
});
