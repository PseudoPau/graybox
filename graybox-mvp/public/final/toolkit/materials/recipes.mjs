// Study 001 / S5 — reusable material recipes for the paper-geology specimen.
//
// Dependency-free (no THREE, no DOM): maps are generated as plain typed arrays
// so they can be produced and checked in Node as well as wrapped as textures in
// the lab. Every recipe is deterministic in (id, seed, size) and tileable.
//
// Color maps are authored in sRGB; roughness and height maps are scalar data
// (no color space). Mapping in the lab is triplanar in world space, so no UV
// seams are required and the kernel geometry is not modified.

export const RECIPE_VERSION = '0.1.0';

export const RECIPES = Object.freeze({
  M00: { id: 'M00', label: 'untextured control', kind: 'plain' },
  M01: { id: 'M01', label: 'mineral / layered salt', kind: 'maps' },
  M02: { id: 'M02', label: 'paper / pulp', kind: 'maps' },
  M03: { id: 'M03', label: 'clay (optional)', kind: 'maps', optional: true },
});

// One shared lattice period; every frequency is a multiple of it, so the noise
// wraps cleanly at the texture edge.
const PERIOD = 8;

function hash(seed, x, y) {
  let n = (seed ^ Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca6b)) | 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

// Tileable value noise in [0, 1].
function noise(seed, u, v, fx, fy) {
  const x = u * fx, y = v * fy;
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const wrap = (i) => ((i % PERIOD) + PERIOD) % PERIOD;
  const x0 = wrap(xi), y0 = wrap(yi);
  const x1 = wrap(xi + 1), y1 = wrap(yi + 1);
  const su = xf * xf * (3 - 2 * xf), sv = yf * yf * (3 - 2 * yf);
  const h = (a, b) => hash(seed, a, b);
  const n00 = h(x0, y0), n10 = h(x1, y0), n01 = h(x0, y1), n11 = h(x1, y1);
  return (n00 * (1 - su) + n10 * su) * (1 - sv) + (n01 * (1 - su) + n11 * su) * sv;
}

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

function sample(id, seed, u, v) {
  if (id === 'M01') {
    // mineral / layered salt: sediment drifts + crystal grain + micro sparkle
    const sed = 0.5 * noise(seed + 11, u, v, 8, 8)
      + 0.3 * noise(seed + 12, u, v, 16, 8)
      + 0.2 * noise(seed + 13, u, v, 24, 16);
    const grain = noise(seed + 21, u, v, 48, 48);
    const micro = noise(seed + 22, u, v, 64, 64);
    return {
      color: 0.86 + 0.10 * sed + 0.07 * grain + 0.03 * micro,
      rough: 0.66 + 0.20 * grain + 0.10 * micro,
      height: 0.42 + 0.32 * grain + 0.26 * micro,
    };
  }
  if (id === 'M02') {
    // paper / pulp: directional fibre (stretched) + irregular pulp
    const fibre = 0.6 * noise(seed + 31, u, v, 8, 48)
      + 0.4 * noise(seed + 32, u, v, 16, 64);
    const pulp = noise(seed + 33, u, v, 16, 16);
    return {
      color: 0.90 + 0.06 * fibre + 0.05 * pulp,
      rough: 0.76 + 0.10 * fibre + 0.05 * pulp,
      height: 0.48 + 0.30 * fibre + 0.22 * pulp,
    };
  }
  // M03 clay: low-frequency compression + damp patches
  const low = 0.7 * noise(seed + 41, u, v, 8, 8) + 0.3 * noise(seed + 42, u, v, 16, 16);
  const damp = noise(seed + 43, u, v, 24, 24);
  return {
    color: 0.88 + 0.08 * low,
    rough: 0.62 + 0.12 * low - 0.10 * Math.max(0, damp - 0.55),
    height: 0.5 + 0.2 * low,
  };
}

// Returns {color, rough, height} as RGBA Uint8Arrays plus metadata, or null for
// the plain control.
export function generateMaps(id, seed = 1, size = 256) {
  const recipe = RECIPES[id];
  if (!recipe || recipe.kind !== 'maps') return null;
  const n = size * size;
  const color = new Uint8Array(n * 4);
  const rough = new Uint8Array(n * 4);
  const height = new Uint8Array(n * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const s = sample(id, seed >>> 0, x / size, y / size);
      const i = (y * size + x) * 4;
      const c = Math.round(clamp01(s.color) * 255);
      const r = Math.round(clamp01(s.rough) * 255);
      const h = Math.round(clamp01(s.height) * 255);
      color[i] = color[i + 1] = color[i + 2] = c; color[i + 3] = 255;
      rough[i] = rough[i + 1] = rough[i + 2] = r; rough[i + 3] = 255;
      height[i] = height[i + 1] = height[i + 2] = h; height[i + 3] = 255;
    }
  }
  return {
    id, version: RECIPE_VERSION, seed: seed >>> 0, size,
    color, rough, height,
    meta: {
      colorSpace: 'srgb',
      scalarSpace: 'linear',
      mapping: 'triplanar-world',
      tileable: true,
      period: PERIOD,
    },
  };
}
