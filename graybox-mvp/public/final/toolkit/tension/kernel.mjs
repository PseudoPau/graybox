// Graybox World Building Toolkit — G02 / Tension
//
// Deterministic, dependency-free tension-network FORM-FINDING.
//
// This is GEOMETRIC FORM-FINDING, not a validated physics engine. The shape of
// an intact net is built analytically: every rail/cable is a catenary whose arc
// length is exactly the taut chord length plus the extra length implied by
// `slack`/`pretension`. A hanging rope of fixed length has the same catenary
// whatever gravity is (gravity only sets the tension level), so the intact net
// is stationary without time integration. A bounded position-projection pass
// removes discretisation error and (after `damage`) redistributes the local
// slack around the torn rim; it is not a cloth/thin-shell solver.
//
// What the kernel does:
//
//   1. Consume standard host anchors (see README) and lay out two topologies:
//      - `banks`: a rectangular net spanning between two banks of anchors. The
//        two bank boundaries are catenary cables stacked through the anchors;
//        each row across the gap is its own catenary rail.
//      - `loop`: an annular net suspended from a closed loop of non-coplanar
//        anchors, open at the centre (canopy / funnel). The outer ring is a
//        closed catenary loop through the anchors; radial rails hang from the
//        outer ring to an inner ring, which is what makes the funnel.
//   2. Give every fibre a rest length equal to its constructed length, so an
//      intact net starts at rest length. `slack` increases the available length
//      (deeper hanging); `pretension` removes most of it (tighter net).
//   3. `damage` removes whole grid cells/nodes BEFORE solving, so holes are
//      actual missing fibres. Rim fibres get extra slack, a bounded local
//      relaxation redistributes them and short analytic fraying strands hang
//      from real rim nodes.
//   4. Output standard anchors (with the attached node), typed-array fibres /
//      membrane cells, bounds, holes and statistics including anchor error,
//      residual constraint error, strains, slack length, iterations and budget.
//
// No Math.random(), no mutable module state: identical input produces
// bit-identical typed-array output.

export const KERNEL_VERSION = '0.1.0';

export const LAYOUTS = Object.freeze({ BANKS: 'banks', LOOP: 'loop' });

// Fibre kinds are stable integers so adapters can colour/radius cheaply.
export const FIBER_KIND = Object.freeze({
  STRUCTURE: 0, // interior net fibre
  CABLE: 1, // main boundary cable / head rope
  RIM: 2, // torn hole rim or canopy inner rim
  FRINGE: 3, // short loose strand on a free edge
  STAY: 4, // reinforcement line from an anchor fan
});

export const FIBER_KIND_NAMES = Object.freeze(['structure', 'cable', 'rim', 'fringe', 'stay']);

// Largest extra length at slack = 1 and no pretension. The catenary arc length
// is chord * (1 + extra). 0.12 is a deep but still readable net drape.
const MAX_EXTRA = 0.12;
// How much of the available extra length pretension removes (0..1).
const PRETENSION_REMOVES = 0.82;
// Boundary cables carry less extra length than the net: they are pretensioned
// edge ropes. Expressed as a fraction of the net extra length.
const CABLE_EXTRA_FRACTION = 0.45;
// Position-projection relaxation after construction. Iteration cap is hard.
const RELAX_GRAVITY_STEP = 0.004;
const RELAX_STIFFNESS = 0.85;

const ANCHOR_KINDS = new Set(['node', 'ring', 'clamp', 'edge', 'surface']);

export const DEFAULTS = Object.freeze({
  preset: 'bridge-net',
  layout: 'banks',
  seed: 20261209,
  slack: 0.46,
  pretension: 0.44,
  gravity: 1,
  stiffness: 1,
  bending: 0.05,
  iterations: 90,
  tolerance: 0.02,
  uSegments: 32,
  vSegments: 20,
  rings: 11,
  spokes: 36,
  innerRadius: 0.2,
  fiberRadius: 0.013,
  cableRadius: 0.052,
  fringeDensity: 0,
  fringeLength: 0.3,
  fringeSegments: 3,
  reinforcement: 1,
  maxNodes: 24000,
  maxFibers: 160000,
  damage: null,
  wobble: 0.5,
  funnel: 1,
  densityField: 0.6,
});

export const PRESETS = Object.freeze({
  'bridge-net': Object.freeze({
    layout: 'banks',
    seed: 20261209,
    slack: 0.5,
    pretension: 0.42,
    uSegments: 44,
    vSegments: 28,
    fiberRadius: 0.011,
    cableRadius: 0.042,
    fringeDensity: 0,
    damage: null,
  }),
  'suspended-canopy': Object.freeze({
    layout: 'loop',
    seed: 20261210,
    slack: 0.78,
    pretension: 0.3,
    rings: 13,
    spokes: 40,
    innerRadius: 0.22,
    fiberRadius: 0.008,
    cableRadius: 0.03,
    funnel: 1.2,
    fringeDensity: 0.55,
    fringeLength: 0.4,
    fringeSegments: 4,
    damage: null,
  }),
  'broken-weave': Object.freeze({
    layout: 'banks',
    seed: 20261211,
    slack: 0.52,
    pretension: 0.38,
    uSegments: 46,
    vSegments: 30,
    fiberRadius: 0.011,
    cableRadius: 0.04,
    fringeDensity: 0.72,
    fringeLength: 0.5,
    fringeSegments: 4,
    damage: Object.freeze({
      regions: Object.freeze([
        Object.freeze({ u: 0.34, v: 0.56, radius: 0.155 }),
        Object.freeze({ u: 0.62, v: 0.27, radius: 0.105 }),
        Object.freeze({ u: 0.74, v: 0.79, radius: 0.07 }),
        Object.freeze({ u: 0.16, v: 0.13, radius: 0.052 }),
      ]),
      strength: 0.88,
      rimSlack: 0.22,
      fringe: 0.6,
      seed: 91,
    }),
  }),
});

// ---------------------------------------------------------------- domains --
// [min, max, (integer)]
const RANGES = Object.freeze({
  seed: [0, 4294967295, true],
  slack: [0, 1],
  pretension: [0, 1],
  gravity: [0, 3],
  stiffness: [0.2, 2],
  bending: [0, 0.25],
  iterations: [10, 600, true],
  tolerance: [1e-5, 0.1],
  uSegments: [4, 72, true],
  vSegments: [4, 72, true],
  rings: [2, 28, true],
  spokes: [6, 128, true],
  innerRadius: [0.06, 0.6],
  fiberRadius: [0.002, 0.06],
  cableRadius: [0.006, 0.16],
  fringeDensity: [0, 1],
  fringeLength: [0.02, 1.5],
  fringeSegments: [1, 6, true],
  reinforcement: [0, 1],
  wobble: [0, 1],
  funnel: [0, 2],
  densityField: [0, 1],
  maxNodes: [16, 200000, true],
  maxFibers: [16, 500000, true],
});

const KNOWN_KEYS = new Set([...Object.keys(RANGES), 'preset', 'layout', 'damage', 'anchors']);

// --------------------------------------------------------------- helpers ----

function hash01(seed, x, y = 0) {
  let n = (seed ^ Math.imul(x | 0, 0x9e3779b1) ^ Math.imul(y | 0, 0x85ebca6b)) | 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(seed, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const su = xf * xf * (3 - 2 * xf), sv = yf * yf * (3 - 2 * yf);
  const h = (a, b) => hash01(seed, a, b);
  const n00 = h(xi, yi), n10 = h(xi + 1, yi), n01 = h(xi, yi + 1), n11 = h(xi + 1, yi + 1);
  return (n00 * (1 - su) + n10 * su) * (1 - sv) + (n01 * (1 - su) + n11 * su) * sv;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function normalize3(a, what) {
  const l = len3(a);
  if (!(l > 1e-9)) throw new RangeError(`${what} must be a non-zero vector`);
  return [a[0] / l, a[1] / l, a[2] / l];
}

function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function lerp3(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function centroid(points) {
  const c = [0, 0, 0];
  for (const p of points) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }
  return mul(c, 1 / points.length);
}

// Deterministic largest eigenvector of a 3x3 covariance matrix (power
// iteration). Used only to split/order external anchors.
function principalAxis(points) {
  const c = centroid(points);
  const C = [0, 0, 0, 0, 0, 0]; // xx,xy,xz, yy,yz, zz
  for (const p of points) {
    const d = sub(p, c);
    C[0] += d[0] * d[0]; C[1] += d[0] * d[1]; C[2] += d[0] * d[2];
    C[3] += d[1] * d[1]; C[4] += d[1] * d[2]; C[5] += d[2] * d[2];
  }
  const mat = (v) => [
    C[0] * v[0] + C[1] * v[1] + C[2] * v[2],
    C[1] * v[0] + C[3] * v[1] + C[4] * v[2],
    C[2] * v[0] + C[4] * v[1] + C[5] * v[2],
  ];
  let v = [1, 0, 0];
  if (dot(mat(v), mat(v)) < 1e-18) v = [0, 1, 0];
  if (dot(mat(v), mat(v)) < 1e-18) v = [0, 0, 1];
  for (let i = 0; i < 32; i++) {
    const w = mat(v);
    const l = len3(w);
    if (!(l > 1e-18)) break;
    v = mul(w, 1 / l);
  }
  return { center: c, axis: normalize3(v, 'anchor principal axis') };
}

function projectScalar(p, center, axis) {
  return dot(sub(p, center), axis);
}

// ------------------------------------------------------------ catenary ------

// Solve the catenary parameter a for a cable of chord L whose arc length is
// L * (1 + extra). Returns Infinity for a straight line.
function catenaryA(L, extra) {
  if (!(extra > 1e-6) || !(L > 1e-9)) return Infinity;
  const target = 1 + extra;
  // sinh(u)/u = target, u = L / (2a)
  let lo = 1e-6, hi = 24;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const value = Math.sinh(mid) / mid;
    if (value < target) lo = mid; else hi = mid;
  }
  const u = (lo + hi) / 2;
  return L / (2 * u);
}

// Hanging catenary from A to B with arc length chord*(1+extra), sampled at
// equal arc-length intervals. Endpoints are exactly A and B.
function catenarySamples(A, B, extra, segments) {
  const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2];
  const L = Math.hypot(dx, dy, dz);
  const points = new Array(segments + 1);
  if (!(L > 1e-9)) {
    for (let i = 0; i <= segments; i++) points[i] = A.slice();
    return { points, arc: 0, sag: 0 };
  }
  const a = catenaryA(L, extra);
  const ex = [dx / L, dy / L, dz / L];
  if (!Number.isFinite(a)) {
    for (let i = 0; i <= segments; i++) points[i] = lerp3(A, B, i / segments);
    return { points, arc: L, sag: 0 };
  }
  // Down direction orthogonal to the chord. If the chord is vertical, pick any
  // perpendicular direction so the catenary still hangs sideways from it.
  const down = [0, -1, 0];
  const dotDown = dot(down, ex);
  let d = sub(down, mul(ex, dotDown));
  if (len3(d) < 1e-6) {
    const alt = Math.abs(ex[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    d = normalize3(cross(ex, alt), 'catenary down direction');
  } else {
    d = normalize3(d, 'catenary down direction');
  }
  const coshHalf = Math.cosh(L / (2 * a));
  const offset = (t) => a * (Math.cosh(((t - 0.5) * L) / a) - coshHalf);
  // Dense sample, then resample at equal arc length.
  const dense = 96;
  const raw = new Array(dense + 1);
  const cum = new Float64Array(dense + 1);
  for (let i = 0; i <= dense; i++) {
    const t = i / dense;
    const o = offset(t);
    // `o` is <= 0 (the catenary sits below the chord), `d` points down, so the
    // downward displacement is -o.
    raw[i] = [A[0] + ex[0] * L * t - d[0] * o, A[1] + ex[1] * L * t - d[1] * o, A[2] + ex[2] * L * t - d[2] * o];
    if (i > 0) cum[i] = cum[i - 1] + dist(raw[i - 1], raw[i]);
  }
  const arc = cum[dense];
  let cursor = 0;
  for (let i = 0; i <= segments; i++) {
    const want = (i / segments) * arc;
    while (cursor < dense - 1 && cum[cursor + 1] < want) cursor++;
    const span = cum[cursor + 1] - cum[cursor];
    const f = span > 1e-12 ? (want - cum[cursor]) / span : 0;
    points[i] = lerp3(raw[cursor], raw[cursor + 1], Math.max(0, Math.min(1, f)));
  }
  points[0] = A.slice();
  points[segments] = B.slice();
  return { points, arc, sag: a * (coshHalf - 1) };
}

// Sample a catenary at warped arc-length fractions. `warp(t)` must map 0->0 and
// 1->1; it is used to build a deterministic density field (smaller cells near
// the anchors/edges, larger cells in the middle) and row-to-row non-parallel
// spacing. The dense base samples are only used for interpolation.
function catenaryWarped(A, B, extra, segments, warp) {
  if (!(segments > 0)) throw new RangeError('segments must be positive');
  const dense = catenarySamples(A, B, extra, Math.max(64, segments * 4));
  const pts = dense.points;
  const out = new Array(segments + 1);
  out[0] = A.slice();
  out[segments] = B.slice();
  for (let i = 1; i < segments; i++) {
    const f = Math.max(0, Math.min(1, warp(i / segments)));
    const idx = f * (pts.length - 1);
    const lo = Math.min(pts.length - 2, Math.floor(idx));
    const frac = idx - lo;
    out[i] = lerp3(pts[lo], pts[lo + 1], frac);
  }
  return { points: out, arc: dense.arc, sag: dense.sag };
}

// Density-field warp for the across-the-gap (u) direction. The sin term makes
// samples denser near both boundary cables and larger in the middle; the
// per-row amplitude makes rows non-parallel without breaking the endpoints.
function densityWarpU(t, row, p) {
  if (t <= 0 || t >= 1) return t;
  const amp = 0.13 * p.densityField * (0.72 + 0.56 * hash01(p.seed, row, 41));
  return t - amp * Math.sin(2 * Math.PI * t);
}

// Same idea along the radial direction of the loop topology (denser near the
// outer cable and the inner rim).
function densityWarpRadial(t, p) {
  if (t <= 0 || t >= 1) return t;
  return t - 0.12 * p.densityField * Math.sin(2 * Math.PI * t);
}

// Split `total` into integer counts proportional to `weights`, largest
// remainder method, with a minimum of one per interval.
function proportionalCounts(weights, total) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!(sum > 0) || total < weights.length) throw new RangeError('catenary spacing needs at least one segment per anchor interval');
  const exact = weights.map((w) => (w / sum) * total);
  const counts = exact.map((v) => Math.floor(v));
  let used = counts.reduce((a, b) => a + b, 0);
  const remainders = exact.map((v, i) => ({ i, frac: v - Math.floor(v) })).sort((x, y) => y.frac - x.frac || x.i - y.i);
  let k = 0;
  while (used < total) { counts[remainders[k % remainders.length].i]++; used++; k++; }
  for (let i = 0; i < counts.length; i++) counts[i] = Math.max(1, counts[i]);
  // Reconcile in case the minimum pushed the sum over total.
  let over = counts.reduce((a, b) => a + b, 0) - total;
  while (over > 0) {
    let best = -1, bestCount = 1;
    for (let i = 0; i < counts.length; i++) if (counts[i] > bestCount) { best = i; bestCount = counts[i]; }
    if (best < 0) break;
    counts[best]--; over--;
  }
  return counts;
}

// ------------------------------------------------------------- validation ---

function validateAnchor(a, index) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) throw new TypeError(`anchors[${index}] must be an object`);
  if (typeof a.id !== 'string' || !a.id) throw new RangeError(`anchors[${index}].id must be a non-empty string`);
  if (!ANCHOR_KINDS.has(a.kind)) throw new RangeError(`anchors[${index}].kind must be one of ${[...ANCHOR_KINDS].join(', ')}`);
  if (!Array.isArray(a.position) || a.position.length !== 3 || !a.position.every(Number.isFinite)) {
    throw new RangeError(`anchors[${index}].position must be three finite numbers`);
  }
  if (!Array.isArray(a.normal) || a.normal.length !== 3 || !a.normal.every(Number.isFinite)) {
    throw new RangeError(`anchors[${index}].normal must be three finite numbers`);
  }
  const normal = normalize3(a.normal, `anchors[${index}].normal`);
  let up = null;
  if (a.up !== undefined) {
    if (!Array.isArray(a.up) || a.up.length !== 3 || !a.up.every(Number.isFinite)) {
      throw new RangeError(`anchors[${index}].up must be three finite numbers`);
    }
    up = normalize3(a.up, `anchors[${index}].up`);
  }
  const radius = a.radius === undefined ? 0.08 : a.radius;
  if (!Number.isFinite(radius) || radius <= 0 || radius > 5) throw new RangeError(`anchors[${index}].radius outside supported domain`);
  if (a.meta !== undefined && (a.meta === null || typeof a.meta !== 'object' || Array.isArray(a.meta))) {
    throw new TypeError(`anchors[${index}].meta must be an object when present`);
  }
  return {
    id: a.id,
    kind: a.kind,
    position: a.position.slice(),
    normal,
    up,
    radius,
    meta: a.meta ? { ...a.meta } : {},
  };
}

function validateAnchors(input) {
  if (!Array.isArray(input)) throw new TypeError('anchors must be an array of anchors');
  if (input.length < 2) throw new RangeError('at least two host anchors are required');
  const anchors = input.map(validateAnchor);
  const ids = new Set();
  for (const a of anchors) {
    if (ids.has(a.id)) throw new RangeError(`duplicate anchor id "${a.id}"`);
    ids.add(a.id);
  }
  for (let i = 0; i < anchors.length; i++) {
    for (let j = i + 1; j < anchors.length; j++) {
      if (dist(anchors[i].position, anchors[j].position) < 1e-6) {
        throw new RangeError(`coincident anchors "${anchors[i].id}" and "${anchors[j].id}" are not supported`);
      }
    }
  }
  return anchors;
}

function validateDamage(input, layout) {
  if (input === null || input === undefined) return null;
  if (typeof input !== 'object' || Array.isArray(input)) throw new TypeError('damage must be an object or null');
  const allowed = new Set(['regions', 'strength', 'rimSlack', 'fringe', 'seed', 'relaxRings']);
  for (const key of Object.keys(input)) if (!allowed.has(key)) throw new RangeError(`unknown damage option "${key}"`);
  if (layout !== LAYOUTS.BANKS) throw new RangeError('damage is only supported for the banks layout');
  if (!Array.isArray(input.regions) || input.regions.length === 0) throw new RangeError('damage.regions must be a non-empty array');
  if (input.regions.length > 24) throw new RangeError('damage.regions supports at most 24 regions');
  const regions = input.regions.map((r, i) => {
    if (!r || typeof r !== 'object') throw new TypeError(`damage.regions[${i}] must be an object`);
    const keys = new Set(['u', 'v', 'radius']);
    for (const key of Object.keys(r)) if (!keys.has(key)) throw new RangeError(`unknown damage.regions[${i}] option "${key}"`);
    for (const [key, lo, hi] of [['u', -0.5, 1.5], ['v', -0.5, 1.5]]) {
      const value = r[key];
      if (!Number.isFinite(value) || value < lo || value > hi) throw new RangeError(`damage.regions[${i}].${key} outside [${lo}, ${hi}]`);
    }
    if (!Number.isFinite(r.radius) || r.radius <= 0 || r.radius > 1) throw new RangeError(`damage.regions[${i}].radius outside (0, 1]`);
    return { u: r.u, v: r.v, radius: r.radius };
  });
  const strength = input.strength === undefined ? 1 : input.strength;
  const rimSlack = input.rimSlack === undefined ? 0.2 : input.rimSlack;
  const fringe = input.fringe === undefined ? 1 : input.fringe;
  const seed = input.seed === undefined ? 1 : input.seed;
  const relaxRings = input.relaxRings === undefined ? 4 : input.relaxRings;
  for (const [name, value, lo, hi] of [
    ['strength', strength, 0, 1], ['rimSlack', rimSlack, 0, 0.8], ['fringe', fringe, 0, 1],
    ['relaxRings', relaxRings, 1, 12],
  ]) {
    if (!Number.isFinite(value) || value < lo || value > hi) throw new RangeError(`damage.${name} outside [${lo}, ${hi}]`);
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw new RangeError('damage.seed outside supported domain');
  return { regions, strength, rimSlack, fringe, seed, relaxRings: Math.round(relaxRings) };
}

function validateParams(raw) {
  for (const [key, [lo, hi, integer]] of Object.entries(RANGES)) {
    const value = raw[key];
    if (!Number.isFinite(value) || value < lo || value > hi || (integer && !Number.isInteger(value))) {
      throw new RangeError(`${key} outside supported domain [${lo}, ${hi}]${integer ? ' (integer)' : ''}: ${value}`);
    }
  }
  if (raw.cableRadius <= raw.fiberRadius) throw new RangeError('cableRadius must be greater than fiberRadius');
}

function extraFraction(p) {
  return MAX_EXTRA * p.slack * (1 - PRETENSION_REMOVES * p.pretension);
}

// ------------------------------------------------------------ bank layout ---

function splitBanks(anchors) {
  const explicit = anchors.every((a) => typeof a.meta.side === 'string');
  if (explicit) {
    const left = anchors.filter((a) => a.meta.side === 'left');
    const right = anchors.filter((a) => a.meta.side === 'right');
    if (!left.length || !right.length) throw new RangeError('anchor meta.side must contain both "left" and "right"');
    if (left.length + right.length !== anchors.length) throw new RangeError('anchor meta.side must be "left" or "right"');
    if (left.length < 2 || right.length < 2) throw new RangeError('bank layout needs at least two anchors per host bank');
    return { left, right };
  }
  const { center, axis } = principalAxis(anchors.map((a) => a.position));
  const projections = anchors.map((a) => projectScalar(a.position, center, axis));
  const sorted = projections.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v || a.i - b.i);
  let gapAt = -1, best = 0;
  for (let k = 0; k < sorted.length - 1; k++) {
    const gap = sorted[k + 1].v - sorted[k].v;
    if (gap > best) { best = gap; gapAt = k; }
  }
  const spread = sorted[sorted.length - 1].v - sorted[0].v;
  if (gapAt < 0 || spread < 1e-6 || best < spread * 0.12) {
    throw new RangeError('cannot split anchors into two banks: positions are not separated along one axis (add meta.side or space the hosts further apart)');
  }
  const left = [], right = [];
  for (let k = 0; k < sorted.length; k++) (k <= gapAt ? left : right).push(anchors[sorted[k].i]);
  if (left.length < 2 || right.length < 2) throw new RangeError('bank layout needs at least two anchors per host bank');
  return { left, right };
}

function orderBank(bank, label) {
  const explicit = bank.every((a) => Number.isInteger(a.meta.order));
  if (explicit) {
    const sorted = [...bank].sort((a, b) => a.meta.order - b.meta.order || a.id.localeCompare(b.id));
    const seen = new Set();
    for (const a of sorted) {
      if (seen.has(a.meta.order)) throw new RangeError(`duplicate meta.order ${a.meta.order} on ${label} bank anchors`);
      seen.add(a.meta.order);
    }
    return sorted;
  }
  const { center, axis } = principalAxis(bank.map((a) => a.position));
  const items = bank.map((a, i) => ({ a, i, p: projectScalar(a.position, center, axis) }));
  const spread = Math.max(...items.map((x) => x.p)) - Math.min(...items.map((x) => x.p));
  if (spread < 1e-6) throw new RangeError(`${label} bank anchors are too coaxial to sort automatically (add meta.order)`);
  items.sort((x, y) => x.p - y.p || x.i - y.i);
  return items.map((x) => x.a);
}

function buildBanks(anchors, p) {
  const { left, right } = splitBanks(anchors);
  const leftOrdered = orderBank(left, 'left');
  const rightOrdered = orderBank(right, 'right');
  const Nu = p.uSegments;
  const Nv = p.vSegments;
  if (Nv < Math.max(leftOrdered.length, rightOrdered.length) - 1) {
    throw new RangeError(`vSegments (${Nv}) is too low for the bank anchor counts (${leftOrdered.length}, ${rightOrdered.length})`);
  }
  const nodeCount = (Nu + 1) * (Nv + 1);
  const edgeCount = Nu * (Nv + 1) + (Nu + 1) * Nv;
  checkBudget(nodeCount, edgeCount, p, anchors.length);

  const extra = extraFraction(p);
  const cableExtra = extra * CABLE_EXTRA_FRACTION;

  // Lay out both bank boundaries as stacked catenary cables. Node counts per
  // anchor interval follow the interval rest length, so anchors sit exactly on
  // boundary nodes and the spacing is naturally uneven where anchors are close.
  const boundaryFrom = (ordered, label) => {
    const intervals = [];
    for (let k = 0; k < ordered.length - 1; k++) {
      const A = ordered[k].position, B = ordered[k + 1].position;
      const L = dist(A, B);
      if (!(L > 1e-9)) throw new RangeError(`${label} bank has coincident anchors`);
      intervals.push({ A, B, rest: L * (1 + cableExtra) });
    }
    const counts = proportionalCounts(intervals.map((iv) => iv.rest), Nv);
    const nodes = [];
    const anchorAtNode = new Map();
    let first = true;
    let nodeIndex = 0;
    for (let k = 0; k < intervals.length; k++) {
      const { points } = catenarySamples(intervals[k].A, intervals[k].B, cableExtra, counts[k]);
      for (let i = first ? 0 : 1; i <= counts[k]; i++) {
        if (i === 0 || i === counts[k]) {
          const anchor = i === 0 ? ordered[k] : ordered[k + 1];
          anchorAtNode.set(nodeIndex, anchor);
        }
        nodes.push(points[i]);
        nodeIndex++;
      }
      first = false;
    }
    if (nodes.length !== Nv + 1) throw new RangeError(`${label} bank boundary node count mismatch`);
    return { nodes, anchorAtNode };
  };
  const leftBoundary = boundaryFrom(leftOrdered, 'left');
  const rightBoundary = boundaryFrom(rightOrdered, 'right');

  // Rows: every rail across the gap is its own hanging catenary. A small
  // deterministic row-to-row variation keeps the net from reading as a machined
  // extruded sheet.
  const positions = new Float64Array(nodeCount * 3);
  const edgeA = new Int32Array(edgeCount);
  const edgeB = new Int32Array(edgeCount);
  const edgeKind = new Uint8Array(edgeCount);
  const rest = new Float64Array(edgeCount);
  const pinned = new Uint8Array(nodeCount);
  const anchorIndex = new Int32Array(nodeCount).fill(-1);
  const boundary = new Uint8Array(nodeCount);
  const gridI = new Int32Array(nodeCount);
  const gridJ = new Int32Array(nodeCount);
  const anchorAttach = new Map();
  const anchorIndexById = new Map(anchors.map((a, i) => [a.id, i]));
  const rowVariation = (j) => 1 + (hash01(p.seed, j, 3) - 0.5) * 0.5 * p.wobble;

  const rows = [];
  for (let j = 0; j <= Nv; j++) {
    const A = leftBoundary.nodes[j], B = rightBoundary.nodes[j];
    const rowExtra = extra * rowVariation(j);
    // Density field: cells are smaller near the two host banks and larger in the
    // middle; each row has its own amount, so rows are not parallel copies.
    const { points } = catenaryWarped(A, B, rowExtra, Nu, (t) => densityWarpU(t, j, p));
    rows.push(points);
  }
  for (let i = 0; i <= Nu; i++) {
    for (let j = 0; j <= Nv; j++) {
      const n = i * (Nv + 1) + j;
      const q = rows[j][i];
      positions[n * 3] = q[0]; positions[n * 3 + 1] = q[1]; positions[n * 3 + 2] = q[2];
      gridI[n] = i; gridJ[n] = j;
      if (i === 0 || i === Nu) {
        // Boundary rows ride the bank catenary exactly (they are the head rope).
        const bound = i === 0 ? leftBoundary : rightBoundary;
        const bq = bound.nodes[j];
        positions[n * 3] = bq[0]; positions[n * 3 + 1] = bq[1]; positions[n * 3 + 2] = bq[2];
        if (bound.anchorAtNode.has(j)) {
          const anchor = bound.anchorAtNode.get(j);
          pinned[n] = 1;
          anchorIndex[n] = anchorIndexById.get(anchor.id);
          anchorAttach.set(anchor.id, n);
          positions[n * 3] = anchor.position[0]; positions[n * 3 + 1] = anchor.position[1]; positions[n * 3 + 2] = anchor.position[2];
        }
      }
      if (i === 0 || i === Nu || j === 0 || j === Nv) boundary[n] = 1;
    }
  }

  // Slight deterministic positional irregularity: real net knots are not a
  // perfect lattice. Rest lengths are measured AFTER this, so the jitter is part
  // of the built geometry and does not create artificial strain.
  if (p.wobble > 0) {
    const span = dist(leftBoundary.nodes[0], rightBoundary.nodes[0]) / Math.max(1, Nu);
    const amp = p.wobble * 0.3 * span;
    for (let i = 1; i < Nu; i++) {
      for (let j = 1; j < Nv; j++) {
        const n = i * (Nv + 1) + j;
        const u = i / Nu, v = j / Nv;
        positions[n * 3] += (smoothNoise(p.seed + 101, u * 4.3, v * 3.1) - 0.5) * 2 * amp;
        positions[n * 3 + 1] += (smoothNoise(p.seed + 102, u * 3.7, v * 4.9) - 0.5) * 1.6 * amp;
        positions[n * 3 + 2] += (smoothNoise(p.seed + 103, u * 4.1, v * 2.7) - 0.5) * 2 * amp;
      }
    }
  }

  let e = 0;
  // u-direction fibres (rails across the gap).
  for (let i = 0; i < Nu; i++) {
    for (let j = 0; j <= Nv; j++) {
      const a = i * (Nv + 1) + j;
      const b = (i + 1) * (Nv + 1) + j;
      edgeA[e] = a; edgeB[e] = b;
      edgeKind[e] = (j === 0 || j === Nv) ? FIBER_KIND.CABLE : FIBER_KIND.STRUCTURE;
      rest[e] = segmentLength(positions, a, b);
      e++;
    }
  }
  // v-direction fibres (across the rails; these make it a net, not a spoke fan).
  for (let i = 0; i <= Nu; i++) {
    for (let j = 0; j < Nv; j++) {
      const a = i * (Nv + 1) + j;
      const b = i * (Nv + 1) + j + 1;
      edgeA[e] = a; edgeB[e] = b;
      edgeKind[e] = (i === 0 || i === Nu) ? FIBER_KIND.CABLE : FIBER_KIND.STRUCTURE;
      rest[e] = segmentLength(positions, a, b);
      e++;
    }
  }
  const cells = new Uint32Array(Nu * Nv * 4);
  let c = 0;
  for (let i = 0; i < Nu; i++) {
    for (let j = 0; j < Nv; j++) {
      const a = i * (Nv + 1) + j;
      cells[c++] = a;
      cells[c++] = (i + 1) * (Nv + 1) + j;
      cells[c++] = (i + 1) * (Nv + 1) + j + 1;
      cells[c++] = i * (Nv + 1) + j + 1;
    }
  }

  return {
    layout: LAYOUTS.BANKS,
    nodeCount, positions, pinned, anchorIndex, boundary, gridI, gridJ,
    edgeA, edgeB, edgeKind, rest, cells, anchorAttach,
    gridIcount: Nu, gridJcount: Nv,
    anchorsUsed: [...leftOrdered, ...rightOrdered],
    slackExtra: extra,
  };
}

// ------------------------------------------------------------ loop layout ---

function orderLoopAnchors(anchors) {
  const explicit = anchors.every((a) => Number.isInteger(a.meta.order));
  const c = centroid(anchors.map((a) => a.position));
  const angleOf = (a) => {
    let ang = Math.atan2(a.position[2] - c[2], a.position[0] - c[0]);
    if (ang < 0) ang += Math.PI * 2;
    return ang;
  };
  if (explicit) {
    const sorted = [...anchors].sort((a, b) => a.meta.order - b.meta.order || a.id.localeCompare(b.id));
    const seen = new Set();
    for (const a of sorted) {
      if (seen.has(a.meta.order)) throw new RangeError(`duplicate meta.order ${a.meta.order} on loop anchors`);
      seen.add(a.meta.order);
    }
    return { ordered: sorted, center: c, angleOf };
  }
  const sorted = [...anchors].sort((a, b) => angleOf(a) - angleOf(b) || a.id.localeCompare(b.id));
  return { ordered: sorted, center: c, angleOf };
}

function buildLoop(anchors, p) {
  const { ordered, center } = orderLoopAnchors(anchors);
  const K = ordered.length;
  if (K < 3) throw new RangeError('loop layout needs at least three anchors');
  const R = p.rings;
  const S = p.spokes;
  if (S < K) throw new RangeError(`spokes (${S}) is too low for ${K} loop anchors`);
  const nodeCount = (R + 1) * S;
  const edgeCount = (R + 1) * S + R * S;
  checkBudget(nodeCount, edgeCount, p, anchors.length);

  const extra = extraFraction(p);
  const cableExtra = extra * CABLE_EXTRA_FRACTION;

  // Closed outer cable: catenary segment between every consecutive anchor pair,
  // with spoke counts proportional to the segment rest length. Anchors land
  // exactly on outer-ring nodes.
  const intervals = [];
  for (let k = 0; k < K; k++) {
    const A = ordered[k].position, B = ordered[(k + 1) % K].position;
    const L = dist(A, B);
    if (!(L > 1e-9)) throw new RangeError('loop anchors are coincident');
    intervals.push({ A, B, rest: L * (1 + cableExtra), anchor: ordered[k] });
  }
  const counts = proportionalCounts(intervals.map((iv) => iv.rest), S);
  const outer = new Array(S);
  const pinOf = new Array(K).fill(-1);
  let node = 0;
  for (let k = 0; k < K; k++) {
    const { points } = catenarySamples(intervals[k].A, intervals[k].B, cableExtra, counts[k]);
    pinOf[k] = node;
    for (let i = 0; i < counts[k]; i++) outer[node++ % S] = points[i];
  }
  if (node !== S) throw new RangeError('loop outer ring node count mismatch');

  // Inner ring: a scaled copy of the outer ring around the loop centroid. The
  // drop of the inner ring is what the radial rails hang out of.
  const meanRadius = outer.reduce((sum, q) => sum + Math.hypot(q[0] - center[0], q[2] - center[2]), 0) / S;
  const meanOuterY = outer.reduce((sum, q) => sum + q[1], 0) / S;
  const radialChord = meanRadius * (1 - p.innerRadius);
  // A hanging inner ring can drop as a body, not only sag like one cable: the
  // drop is then radialChord * sqrt(2*extra) until the radial ropes are taut.
  // `funnel` is an authored depth multiplier for this topology.
  const innerDrop = radialChord * Math.min(0.92, Math.sqrt(2 * extra)) * p.funnel;
  const innerY = meanOuterY - innerDrop;
  const innerRing = outer.map((q) => [
    center[0] + (q[0] - center[0]) * p.innerRadius,
    innerY,
    center[2] + (q[2] - center[2]) * p.innerRadius,
  ]);

  const positions = new Float64Array(nodeCount * 3);
  const pinned = new Uint8Array(nodeCount);
  const anchorIndex = new Int32Array(nodeCount).fill(-1);
  const boundary = new Uint8Array(nodeCount);
  const ringOf = new Int32Array(nodeCount);
  const spokeOfNode = new Int32Array(nodeCount);
  const anchorAttach = new Map();
  const anchorIndexById = new Map(anchors.map((a, i) => [a.id, i]));

  // Radial rails (catenaries from the outer cable to the inner ring).
  for (let s = 0; s < S; s++) {
    const { points } = catenaryWarped(outer[s], innerRing[s], extra, R, (t) => densityWarpRadial(t, p));
    for (let r = 0; r <= R; r++) {
      const n = r * S + s;
      const q = points[r];
      positions[n * 3] = q[0]; positions[n * 3 + 1] = q[1]; positions[n * 3 + 2] = q[2];
      ringOf[n] = r;
      spokeOfNode[n] = s;
      if (r === 0) boundary[n] = 1;
    }
  }
  ordered.forEach((anchor, k) => {
    const n = pinOf[k];
    if (n < 0) throw new RangeError('loop anchor was not attached to the outer ring');
    pinned[n] = 1;
    anchorIndex[n] = anchorIndexById.get(anchor.id);
    anchorAttach.set(anchor.id, n);
    positions[n * 3] = anchor.position[0]; positions[n * 3 + 1] = anchor.position[1]; positions[n * 3 + 2] = anchor.position[2];
  });

  if (p.wobble > 0) {
    const amp = p.wobble * 0.06 * meanRadius;
    for (let r = 1; r < R; r++) {
      for (let s = 0; s < S; s++) {
        const n = r * S + s;
        const u = r / R, v = s / S;
        positions[n * 3] += (smoothNoise(p.seed + 111, u * 3.9, v * 5.1) - 0.5) * 2 * amp;
        positions[n * 3 + 1] += (smoothNoise(p.seed + 112, u * 4.6, v * 3.3) - 0.5) * 1.7 * amp;
        positions[n * 3 + 2] += (smoothNoise(p.seed + 113, u * 3.4, v * 4.4) - 0.5) * 2 * amp;
      }
    }
  }

  const edgeA = new Int32Array(edgeCount);
  const edgeB = new Int32Array(edgeCount);
  const edgeKind = new Uint8Array(edgeCount);
  const rest = new Float64Array(edgeCount);
  let e = 0;
  for (let r = 0; r <= R; r++) {
    for (let s = 0; s < S; s++) {
      const a = r * S + s;
      const b = r * S + ((s + 1) % S);
      edgeA[e] = a; edgeB[e] = b;
      edgeKind[e] = r === 0 ? FIBER_KIND.CABLE : r === R ? FIBER_KIND.RIM : FIBER_KIND.STRUCTURE;
      rest[e] = segmentLength(positions, a, b);
      e++;
    }
  }
  for (let r = 0; r < R; r++) {
    for (let s = 0; s < S; s++) {
      const a = r * S + s;
      const b = (r + 1) * S + s;
      edgeA[e] = a; edgeB[e] = b;
      edgeKind[e] = FIBER_KIND.STRUCTURE;
      rest[e] = segmentLength(positions, a, b);
      e++;
    }
  }
  const cells = new Uint32Array(R * S * 4);
  let c = 0;
  for (let r = 0; r < R; r++) {
    for (let s = 0; s < S; s++) {
      cells[c++] = r * S + s;
      cells[c++] = r * S + ((s + 1) % S);
      cells[c++] = (r + 1) * S + ((s + 1) % S);
      cells[c++] = (r + 1) * S + s;
    }
  }

  return {
    layout: LAYOUTS.LOOP,
    nodeCount, positions, pinned, anchorIndex, boundary, ringOf, spokeOfNode,
    edgeA, edgeB, edgeKind, rest, cells, anchorAttach,
    anchorsUsed: ordered,
    slackExtra: extra,
    innerY,
  };
}

function segmentLength(positions, a, b) {
  return Math.hypot(
    positions[b * 3] - positions[a * 3],
    positions[b * 3 + 1] - positions[a * 3 + 1],
    positions[b * 3 + 2] - positions[a * 3 + 2],
  );
}

// ---------------------------------------------------- grid2d / damage ------

function applyDamage(topology, damage, p) {
  const { nodeCount, positions, pinned, edgeA, edgeB, edgeKind, rest, cells, gridI, gridJ } = topology;
  const Nu = topology.gridIcount;
  const Nv = topology.gridJcount;
  const removedNode = new Uint8Array(nodeCount);
  const holes = damage.regions.map((region, index) => ({
    index, center: [region.u, region.v], radius: region.radius, removedNodes: 0, removedCells: 0, bitten: false,
  }));
  for (let n = 0; n < nodeCount; n++) {
    if (pinned[n]) continue; // anchors are never removed from the host
    const u = gridI[n] / Nu;
    const v = gridJ[n] / Nv;
    for (const region of damage.regions) {
      const r = Math.hypot((u - region.u) / region.radius, (v - region.v) / region.radius);
      // Ragged edge: smooth multi-scale noise displaces the ideal ellipse.
      const noise = 0.6 + 0.26 * smoothNoise(damage.seed + 11, u * 5.3, v * 4.1) + 0.14 * smoothNoise(damage.seed + 12, u * 13, v * 11);
      if (r < damage.strength * noise) { removedNode[n] = 1; break; }
    }
  }
  for (let n = 0; n < nodeCount; n++) {
    if (!removedNode[n]) continue;
    const u = gridI[n] / Nu, v = gridJ[n] / Nv;
    for (const h of holes) {
      if (Math.hypot((u - h.center[0]) / h.radius, (v - h.center[1]) / h.radius) < 2) { h.removedNodes++; break; }
    }
  }

  // Second pass: chew extra boundary nodes so the hole outline is jagged at the
  // one-cell scale rather than following the rectangular grid. Deterministic and
  // never removes pinned anchor nodes.
  for (let pass = 0; pass < 2; pass++) {
    const chew = [];
    for (let i = 0; i <= Nu; i++) {
      for (let j = 0; j <= Nv; j++) {
        const n = i * (Nv + 1) + j;
        if (removedNode[n] || pinned[n]) continue;
        let touching = false;
        for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
          if (a < 0 || a > Nu || b < 0 || b > Nv) continue;
          if (removedNode[a * (Nv + 1) + b]) { touching = true; break; }
        }
        if (!touching) continue;
        if (hash01(damage.seed + 317 + pass * 13, n, 5) < 0.3) chew.push(n);
      }
    }
    if (!chew.length) break;
    for (const n of chew) removedNode[n] = 1;
  }

  // 3D centroid of every actually bitten region, used to displace the surviving
  // hole-edge nodes so the torn outline is not made of rectangles.
  for (const h of holes) {
    let cx = 0, cy = 0, cz = 0, count = 0;
    for (let n = 0; n < nodeCount; n++) {
      if (!removedNode[n]) continue;
      const u = gridI[n] / Nu, v = gridJ[n] / Nv;
      if (Math.hypot((u - h.center[0]) / h.radius, (v - h.center[1]) / h.radius) < 2) {
        cx += positions[n * 3]; cy += positions[n * 3 + 1]; cz += positions[n * 3 + 2]; count++;
      }
    }
    h.centroid3 = count ? [cx / count, cy / count, cz / count] : null;
  }

  const cellAlive = new Uint8Array(cells.length / 4);
  for (let c = 0; c < cellAlive.length; c++) {
    const a = cells[c * 4], b = cells[c * 4 + 1], d = cells[c * 4 + 2], f = cells[c * 4 + 3];
    if (!removedNode[a] && !removedNode[b] && !removedNode[d] && !removedNode[f]) cellAlive[c] = 1;
  }
  const edgeAlive = new Uint8Array(edgeA.length);
  const degree = new Int32Array(nodeCount);
  for (let e = 0; e < edgeA.length; e++) {
    const a = edgeA[e], b = edgeB[e];
    if (!removedNode[a] && !removedNode[b]) { edgeAlive[e] = 1; degree[a]++; degree[b]++; }
  }
  for (let n = 0; n < nodeCount; n++) {
    if (removedNode[n]) continue;
    if (degree[n] === 0 && !pinned[n]) removedNode[n] = 1;
  }
  // Connected components; keep the largest (ties: smallest root node index).
  const parent = new Int32Array(nodeCount).fill(-1);
  const find = (x) => {
    let r = x;
    while (parent[r] !== -1) r = parent[r];
    while (x !== r) { const nx = parent[x]; parent[x] = r; x = nx; }
    return r;
  };
  for (let e = 0; e < edgeA.length; e++) {
    if (!edgeAlive[e]) continue;
    const ra = find(edgeA[e]), rb = find(edgeB[e]);
    if (ra !== rb) parent[Math.max(ra, rb)] = Math.min(ra, rb);
  }
  const sizeByRoot = new Map();
  for (let n = 0; n < nodeCount; n++) {
    if (removedNode[n] || degree[n] === 0) continue;
    const root = find(n);
    sizeByRoot.set(root, (sizeByRoot.get(root) || 0) + 1);
  }
  let mainRoot = -1, mainSize = -1;
  for (const [root, size] of [...sizeByRoot.entries()].sort((a, b) => a[0] - b[0])) {
    if (size > mainSize) { mainSize = size; mainRoot = root; }
  }
  if (mainRoot < 0) throw new RangeError('damage removes the whole net; reduce damage.strength or radius');
  for (let n = 0; n < nodeCount; n++) {
    if (removedNode[n] || degree[n] === 0) continue;
    if (find(n) !== mainRoot) removedNode[n] = 1;
  }
  for (const [anchorId, n] of topology.anchorAttach) {
    if (removedNode[n]) throw new RangeError(`damage removes the pinned node of anchor "${anchorId}"; move or shrink the damaged region`);
    if (degree[n] < 2) throw new RangeError(`damage leaves anchor "${anchorId}" with fewer than two fibres; move or shrink the damaged region`);
  }
  if (mainSize === 1) throw new RangeError('damage leaves a single-node net');

  const holeAdjacent = new Uint8Array(nodeCount);
  for (let i = 0; i <= Nu; i++) {
    for (let j = 0; j <= Nv; j++) {
      const n = i * (Nv + 1) + j;
      if (removedNode[n]) continue;
      if ((i > 0 && removedNode[(i - 1) * (Nv + 1) + j]) || (i < Nu && removedNode[(i + 1) * (Nv + 1) + j])
        || (j > 0 && removedNode[i * (Nv + 1) + j - 1]) || (j < Nv && removedNode[i * (Nv + 1) + j + 1])) {
        holeAdjacent[n] = 1;
      }
    }
  }

  // Compact survivors into the main component.
  let avgEdge = 0, edgeSamples = 0;
  for (let e = 0; e < edgeA.length; e++) {
    if (!edgeAlive[e]) continue;
    if (edgeSamples > 4000) break;
    avgEdge += segmentLength(positions, edgeA[e], edgeB[e]);
    edgeSamples++;
  }
  if (edgeSamples) avgEdge /= edgeSamples;

  const remap = new Int32Array(nodeCount).fill(-1);
  let kept = 0;
  for (let n = 0; n < nodeCount; n++) if (!removedNode[n] && degree[n] > 0) remap[n] = kept++;
  const newPositions = new Float64Array(kept * 3);
  const newPinned = new Uint8Array(kept);
  const newAnchorIndex = new Int32Array(kept).fill(-1);
  const newBoundary = new Uint8Array(kept);
  const newGridI = new Int32Array(kept);
  const newGridJ = new Int32Array(kept);
  const newHoleAdjacent = new Uint8Array(kept);
  for (let n = 0; n < nodeCount; n++) {
    const m = remap[n];
    if (m < 0) continue;
    newPositions[m * 3] = positions[n * 3];
    newPositions[m * 3 + 1] = positions[n * 3 + 1];
    newPositions[m * 3 + 2] = positions[n * 3 + 2];
    newPinned[m] = pinned[n];
    newAnchorIndex[m] = topology.anchorIndex[n];
    newBoundary[m] = topology.boundary[n];
    newGridI[m] = gridI[n];
    newGridJ[m] = gridJ[n];
    newHoleAdjacent[m] = holeAdjacent[n];
  }
  // Move surviving hole-edge nodes a fraction of a cell toward the bitten region
  // centroid: the rim becomes an irregular torn outline instead of cell corners.
  const holeCentroids = holes.filter((h) => h.centroid3).map((h) => h.centroid3);
  for (let n = 0; n < kept; n++) {
    if (!newHoleAdjacent[n] || newPinned[n] || !holeCentroids.length) continue;
    let best = null, bestDist = Infinity;
    for (const c of holeCentroids) {
      const d = Math.hypot(c[0] - newPositions[n * 3], c[1] - newPositions[n * 3 + 1], c[2] - newPositions[n * 3 + 2]);
      if (d < bestDist) { bestDist = d; best = c; }
    }
    if (!best) continue;
    const dx = best[0] - newPositions[n * 3];
    const dy = best[1] - newPositions[n * 3 + 1];
    const dz = best[2] - newPositions[n * 3 + 2];
    const l = Math.hypot(dx, dy, dz) || 1e-9;
    // Deterministic per-node bite direction/magnitude (towards the removed area,
    // with a small tangential wobble) keeps the tear irregular but stable.
    const bite = avgEdge * (0.12 + 0.5 * hash01(damage.seed + 91, n, 17));
    const tangentPhase = hash01(damage.seed + 92, n, 29) * Math.PI * 2;
    const tx = Math.cos(tangentPhase) * avgEdge * 0.18;
    const tz = Math.sin(tangentPhase) * avgEdge * 0.18;
    newPositions[n * 3] += (dx / l) * bite + tx;
    newPositions[n * 3 + 1] += (dy / l) * bite * 0.35 - avgEdge * 0.06;
    newPositions[n * 3 + 2] += (dz / l) * bite + tz;
  }

  const newAnchorAttach = new Map();
  for (const [id, n] of topology.anchorAttach) {
    const m = remap[n];
    if (m < 0) throw new RangeError(`damage removes the pinned node of anchor "${id}"`);
    newAnchorAttach.set(id, m);
  }
  const keptEdges = [];
  for (let e = 0; e < edgeA.length; e++) {
    if (!edgeAlive[e]) continue;
    const a = remap[edgeA[e]], b = remap[edgeB[e]];
    if (a < 0 || b < 0) continue;
    keptEdges.push({ a, b, kind: edgeKind[e], rest: rest[e] });
  }
  const keptCells = [];
  for (let c = 0; c < cellAlive.length; c++) {
    if (!cellAlive[c]) continue;
    const quad = [remap[cells[c * 4]], remap[cells[c * 4 + 1]], remap[cells[c * 4 + 2]], remap[cells[c * 4 + 3]]];
    if (quad.some((x) => x < 0)) continue;
    keptCells.push(quad);
  }
  // Rim fibres get extra length: the torn edge droops instead of staying a
  // clean cut. The local relaxation below redistributes this slack.
  for (const edge of keptEdges) {
    if (newHoleAdjacent[edge.a] && newHoleAdjacent[edge.b]) {
      edge.kind = FIBER_KIND.RIM;
      edge.rest *= 1 + damage.rimSlack;
    }
  }
  for (let c = 0; c < cellAlive.length; c++) {
    if (cellAlive[c]) continue;
    let i = Infinity, j = Infinity;
    for (let k = 0; k < 4; k++) {
      i = Math.min(i, gridI[cells[c * 4 + k]]);
      j = Math.min(j, gridJ[cells[c * 4 + k]]);
    }
    const u = (i + 0.5) / Nu, v = (j + 0.5) / Nv;
    let best = -1, bestD = Infinity;
    for (const h of holes) {
      const d = Math.hypot((u - h.center[0]) / h.radius, (v - h.center[1]) / h.radius);
      if (d < bestD) { bestD = d; best = h.index; }
    }
    if (best >= 0 && bestD < 2.5) holes[best].removedCells++;
  }
  for (const h of holes) h.bitten = h.removedNodes > 0;

  const keptTopology = {
    ...topology,
    nodeCount: kept,
    positions: newPositions,
    pinned: newPinned,
    anchorIndex: newAnchorIndex,
    boundary: newBoundary,
    gridI: newGridI,
    gridJ: newGridJ,
    holeAdjacent: newHoleAdjacent,
    edgeA: new Int32Array(keptEdges.length),
    edgeB: new Int32Array(keptEdges.length),
    edgeKind: new Uint8Array(keptEdges.length),
    rest: new Float64Array(keptEdges.length),
    cells: new Uint32Array(keptCells.length * 4),
    anchorAttach: newAnchorAttach,
    gridIcount: Nu,
    gridJcount: Nv,
  };
  keptEdges.forEach((edge, i) => {
    keptTopology.edgeA[i] = edge.a;
    keptTopology.edgeB[i] = edge.b;
    keptTopology.edgeKind[i] = edge.kind;
    keptTopology.rest[i] = edge.rest;
  });
  keptCells.forEach((quad, c) => {
    for (let k = 0; k < 4; k++) keptTopology.cells[c * 4 + k] = quad[k];
  });

  return {
    topology: keptTopology,
    holes,
    removedNodes: nodeCount - kept,
    removedCells: cellAlive.length - keptCells.length,
    edgeList: keptEdges,
    relaxRings: damage.relaxRings,
  };
}

// ------------------------------------------------- local relaxation --------

// Bounded position-projection relaxation with gravity. Before damage the net is
// already at rest length, so this only removes discretisation error; after
// damage it lets the extra rim length droop and redistributes locally. Nodes
// farther than `relaxRings` grid steps from a torn rim are frozen, so the global
// silhouette found by the construction is preserved.
function relax(topology, p, damageInfo) {
  const { nodeCount, positions, pinned, edgeA, edgeB, rest } = topology;
  const adjacency = buildEdgeCSR(nodeCount, edgeA, edgeB);
  const frozen = new Uint8Array(nodeCount);
  frozen.set(pinned);
  if (damageInfo && topology.holeAdjacent) {
    const seed = new Uint8Array(nodeCount);
    const queue = [];
    for (let n = 0; n < nodeCount; n++) {
      if (topology.holeAdjacent[n]) { seed[n] = 1; queue.push(n); }
    }
    let rings = 0;
    while (queue.length && rings < damageInfo.relaxRings) {
      const next = [];
      for (const n of queue) {
        for (let k = adjacency.start[n]; k < adjacency.start[n + 1]; k++) {
          const e = adjacency.edgeOf[k];
          const other = edgeA[e] === n ? edgeB[e] : edgeA[e];
          if (!seed[other]) { seed[other] = 1; next.push(other); }
        }
      }
      queue.length = 0;
      queue.push(...next);
      rings++;
    }
    for (let n = 0; n < nodeCount; n++) if (!seed[n]) frozen[n] = 1;
  }

  const gravityStep = RELAX_GRAVITY_STEP * p.gravity;
  let residual = 0;
  let iterationsRun = 0;
  for (let iter = 0; iter < p.iterations; iter++) {
    iterationsRun = iter + 1;
    if (gravityStep > 0) {
      for (let n = 0; n < nodeCount; n++) if (!frozen[n]) positions[n * 3 + 1] -= gravityStep;
    }
    let maxSq = 0;
    for (let n = 0; n < nodeCount; n++) {
      if (frozen[n]) continue;
      let x = positions[n * 3], y = positions[n * 3 + 1], z = positions[n * 3 + 2];
      const start = adjacency.start[n], end = adjacency.start[n + 1];
      for (let k = start; k < end; k++) {
        const e = adjacency.edgeOf[k];
        const other = edgeA[e] === n ? edgeB[e] : edgeA[e];
        const dx = positions[other * 3] - x;
        const dy = positions[other * 3 + 1] - y;
        const dz = positions[other * 3 + 2] - z;
        const length = Math.hypot(dx, dy, dz);
        if (length < 1e-9) continue;
        const correction = ((length - rest[e]) / length) * 0.5 * RELAX_STIFFNESS;
        x += dx * correction; y += dy * correction; z += dz * correction;
      }
      const dx = x - positions[n * 3];
      const dy = y - positions[n * 3 + 1];
      const dz = z - positions[n * 3 + 2];
      positions[n * 3] = x; positions[n * 3 + 1] = y; positions[n * 3 + 2] = z;
      const dsq = dx * dx + dy * dy + dz * dz;
      if (dsq > maxSq) maxSq = dsq;
    }
    residual = Math.sqrt(maxSq);
    if (residual <= p.tolerance * 0.25) break;
  }

  let maxConstraintError = 0, maxAbsStrain = 0, strainSum = 0, strainCount = 0, zeroLength = 0;
  for (let e = 0; e < edgeA.length; e++) {
    const a = edgeA[e], b = edgeB[e];
    const length = Math.hypot(
      positions[b * 3] - positions[a * 3],
      positions[b * 3 + 1] - positions[a * 3 + 1],
      positions[b * 3 + 2] - positions[a * 3 + 2],
    );
    if (length < 1e-6) zeroLength++;
    const error = Math.abs(length - rest[e]);
    if (error > maxConstraintError) maxConstraintError = error;
    const strain = (length - rest[e]) / rest[e];
    strainSum += strain; strainCount++;
    if (Math.abs(strain) > maxAbsStrain) maxAbsStrain = Math.abs(strain);
  }
  let isolated = 0;
  for (let n = 0; n < nodeCount; n++) {
    if (adjacency.start[n + 1] - adjacency.start[n] === 0) isolated++;
  }
  return {
    iterations: iterationsRun,
    residual,
    converged: maxConstraintError <= p.tolerance,
    maxConstraintError,
    maxAbsStrain,
    meanStrain: strainCount ? strainSum / strainCount : 0,
    zeroLength,
    isolated,
    solver: 'catenary-form-finding + local position relaxation',
  };
}

function buildEdgeCSR(nodeCount, edgeA, edgeB) {
  const degree = new Int32Array(nodeCount);
  for (let e = 0; e < edgeA.length; e++) { degree[edgeA[e]]++; degree[edgeB[e]]++; }
  const start = new Int32Array(nodeCount + 1);
  for (let n = 0; n < nodeCount; n++) start[n + 1] = start[n] + degree[n];
  const fill = start.slice(0, nodeCount);
  const edgeOf = new Int32Array(edgeA.length * 2);
  for (let e = 0; e < edgeA.length; e++) { edgeOf[fill[edgeA[e]]++] = e; edgeOf[fill[edgeB[e]]++] = e; }
  return { start, edgeOf };
}

// ------------------------------------------------------- fringe and stays ---

function planFringe(topology, p, damage) {
  const density = damage ? damage.fringe * p.fringeDensity : p.fringeDensity;
  if (density <= 0 || p.fringeSegments <= 0) return [];
  const out = [];
  const nodes = [];
  if (topology.layout === LAYOUTS.BANKS) {
    if (!topology.holeAdjacent) return [];
    for (let n = 0; n < topology.nodeCount; n++) if (topology.holeAdjacent[n]) nodes.push(n);
  } else {
    let maxRing = 0;
    for (let n = 0; n < topology.nodeCount; n++) if (topology.ringOf[n] > maxRing) maxRing = topology.ringOf[n];
    for (let n = 0; n < topology.nodeCount; n++) if (topology.ringOf[n] === maxRing) nodes.push(n);
  }
  const seed = (damage ? damage.seed : p.seed) ^ 0x51ed270b;
  for (const n of nodes) {
    if (hash01(seed, n, 7) > density) continue;
    out.push({ anchor: n, seed: hash01(seed, n, 13) });
  }
  return out;
}

function appendFringe(topology, p, plan) {
  if (!plan.length) {
    return { nodes: 0, fibers: [], positions: null, nodeFlags: null, pinned: null, anchorIndex: null, nextIndex: topology.nodeCount };
  }
  const segs = p.fringeSegments;
  const totalNew = plan.length * segs;
  const offset = topology.nodeCount;
  const positions = new Float32Array((topology.nodeCount + totalNew) * 3);
  positions.set(Float32Array.from(topology.positions));
  const nodeFlags = new Uint8Array(topology.nodeCount + totalNew);
  const pinned = new Uint8Array(topology.nodeCount + totalNew);
  pinned.set(topology.pinned);
  const anchorIndex = new Int32Array(topology.nodeCount + totalNew).fill(-1);
  anchorIndex.set(topology.anchorIndex);
  const fibers = [];
  const c = [0, 0, 0];
  for (let n = 0; n < topology.nodeCount; n++) { c[0] += positions[n * 3]; c[1] += positions[n * 3 + 1]; c[2] += positions[n * 3 + 2]; }
  c[0] /= topology.nodeCount; c[1] /= topology.nodeCount; c[2] /= topology.nodeCount;
  let cursor = offset;
  for (const item of plan) {
    const a = item.anchor;
    const pa = [positions[a * 3], positions[a * 3 + 1], positions[a * 3 + 2]];
    const outward = normalize3([pa[0] - c[0] || 1e-3, 0, pa[2] - c[2] || 1e-3], 'fringe outward');
    let prev = a;
    for (let k = 1; k <= segs; k++) {
      const t = k / segs;
      const flick = item.seed * Math.PI * 2 + k * 1.35;
      // Gravity dominates: the strand hangs down and only drifts/curls slightly.
      const fall = p.fringeLength * (0.5 * t + 0.78 * t * t);
      const drift = p.fringeLength * 0.1 * t * item.seed;
      const curl = p.fringeLength * 0.09 * t * Math.sin(flick) * (0.4 + 0.6 * t);
      const n = cursor++;
      positions[n * 3] = pa[0] + outward[0] * drift + Math.cos(flick) * curl;
      positions[n * 3 + 1] = pa[1] - fall;
      positions[n * 3 + 2] = pa[2] + outward[2] * drift + Math.sin(flick) * curl;
      nodeFlags[n] = 8;
      fibers.push({ a: prev, b: n, kind: FIBER_KIND.FRINGE });
      prev = n;
    }
  }
  return { nodes: totalNew, fibers, positions, nodeFlags, pinned, anchorIndex, nextIndex: cursor };
}

// Diagonal stay cables / repair fibres. Every one is a straight fibre from an
// anchor's pinned node to a net node a few cells inside or sideways, so each
// line can be traced to a specific ring and a specific load path (the adapter
// draws them in the rust colour). They are authored reinforcement added after
// the solve; they do not participate in the form-finding equilibrium.
function planStays(topology, p) {
  const density = p.reinforcement;
  if (density <= 0) return [];
  const stays = [];
  const longCount = Math.max(1, Math.round(3 * density));
  if (topology.layout === LAYOUTS.BANKS) {
    const Nu = topology.gridIcount, Nv = topology.gridJcount;
    const lookup = new Map();
    for (let n = 0; n < topology.nodeCount; n++) lookup.set(topology.gridI[n] * 10000 + topology.gridJ[n], n);
    const at = (i, j) => {
      if (i < 0 || i > Nu || j < 0 || j > Nv) return undefined;
      return lookup.get(i * 10000 + j);
    };
    for (const n of topology.anchorAttach.values()) {
      const i = topology.gridI[n], j = topology.gridJ[n];
      const step = i === 0 ? 1 : -1;
      const candidates = [
        [i + 4 * step, j - 3], [i + 4 * step, j + 3],
        [i + 2 * step, j - 2], [i + 2 * step, j + 2],
      ];
      let added = 0;
      for (const [ti, tj] of candidates) {
        if (added >= longCount) break;
        const m = at(ti, tj);
        if (m === undefined || m === n) continue;
        stays.push({ a: n, b: m, long: added < 2 });
        added++;
      }
    }
  } else {
    let maxRing = 0;
    for (let n = 0; n < topology.nodeCount; n++) if (topology.ringOf[n] > maxRing) maxRing = topology.ringOf[n];
    const spokes = Math.round(topology.nodeCount / (maxRing + 1));
    const at = (r, s) => {
      const ss = ((s % spokes) + spokes) % spokes;
      if (r < 0 || r > maxRing) return -1;
      const node = r * spokes + ss;
      return node < topology.nodeCount ? node : -1;
    };
    for (const n of topology.anchorAttach.values()) {
      const s = topology.spokeOfNode[n];
      let added = 0;
      for (const [ds, dr] of [[-4, 3], [4, 3], [-2, 2], [2, 2]]) {
        if (added >= longCount) break;
        const m = at(dr, s + ds);
        if (m < 0 || m === n) continue;
        stays.push({ a: n, b: m, long: added < 2 });
        added++;
      }
    }
  }
  return stays;
}

// ------------------------------------------------------------------ budget --

function checkBudget(nodes, edges, p, anchorCount) {
  if (nodes > p.maxNodes) throw new RangeError(`node budget exceeded: ${nodes} > maxNodes ${p.maxNodes}; reduce segments/rings/spokes or raise the documented budget`);
  const fringeEstimate = Math.ceil(nodes * p.fringeDensity) * p.fringeSegments;
  const stayEstimate = anchorCount * (1 + Math.round(3 * p.reinforcement));
  const fibers = edges + fringeEstimate + stayEstimate;
  if (fibers > p.maxFibers) throw new RangeError(`fibre budget exceeded: ~${fibers} > maxFibers ${p.maxFibers}; reduce density or raise the documented budget`);
}

// ------------------------------------------------------------------ output --

function countOnes(arr) {
  let c = 0;
  for (let i = 0; i < arr.length; i++) if (arr[i]) c++;
  return c;
}

function countKind(arr, kind) {
  let c = 0;
  for (let i = 0; i < arr.length; i++) if (arr[i] === kind) c++;
  return c;
}

function buildOutput(topology, anchors, p, preset, layout, solution, damageResult, fringe, stays) {
  const netCount = topology.nodeCount;
  const nodeCount = fringe.nodes > 0 ? fringe.nextIndex : netCount;
  const positions = new Float32Array(nodeCount * 3);
  positions.set(Float32Array.from(topology.positions));
  const nodeFlags = new Uint8Array(nodeCount);
  const pinned = new Uint8Array(nodeCount);
  const anchorIndex = new Int32Array(nodeCount).fill(-1);
  pinned.set(topology.pinned);
  anchorIndex.set(topology.anchorIndex);
  nodeFlags.set(topology.boundary);
  if (topology.layout === LAYOUTS.BANKS && topology.holeAdjacent) {
    for (let n = 0; n < netCount; n++) if (topology.holeAdjacent[n]) nodeFlags[n] |= 4;
  }
  if (fringe.nodes > 0) {
    positions.set(fringe.positions.subarray(netCount * 3), netCount * 3);
    for (let n = netCount; n < nodeCount; n++) nodeFlags[n] = fringe.nodeFlags[n];
    pinned.set(fringe.pinned.subarray(0, nodeCount));
    anchorIndex.set(fringe.anchorIndex.subarray(0, nodeCount));
  }

  const stayFibers = stays.filter((s) => s.a < nodeCount && s.b < nodeCount);
  const totalFibers = topology.edgeA.length + fringe.fibers.length + stayFibers.length;
  const fa = new Uint32Array(totalFibers);
  const fb = new Uint32Array(totalFibers);
  const fkind = new Uint8Array(totalFibers);
  const fradius = new Float32Array(totalFibers);
  const rimRadius = (p.fiberRadius + p.cableRadius) * 0.5;
  for (let e = 0; e < topology.edgeA.length; e++) {
    fa[e] = topology.edgeA[e]; fb[e] = topology.edgeB[e]; fkind[e] = topology.edgeKind[e];
    fradius[e] = topology.edgeKind[e] === FIBER_KIND.CABLE ? p.cableRadius
      : topology.edgeKind[e] === FIBER_KIND.RIM ? rimRadius : p.fiberRadius;
  }
  let cursor = topology.edgeA.length;
  for (const f of fringe.fibers) {
    fa[cursor] = f.a; fb[cursor] = f.b; fkind[cursor] = FIBER_KIND.FRINGE;
    fradius[cursor] = p.fiberRadius * 0.72; cursor++;
  }
  for (const f of stayFibers) {
    fa[cursor] = f.a; fb[cursor] = f.b; fkind[cursor] = FIBER_KIND.STAY;
    fradius[cursor] = p.fiberRadius * 0.62; cursor++;
  }

  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  for (let n = 0; n < nodeCount; n++) {
    for (let d = 0; d < 3; d++) {
      const v = positions[n * 3 + d];
      if (v < min[d]) min[d] = v;
      if (v > max[d]) max[d] = v;
    }
  }

  let maxAnchorError = 0, anchorErrorSum = 0;
  const outAnchors = anchors.map((a) => {
    const node = topology.anchorAttach.get(a.id);
    if (node === undefined) throw new RangeError(`anchor "${a.id}" was not attached by the ${layout} layout`);
    const error = Math.hypot(
      positions[node * 3] - a.position[0],
      positions[node * 3 + 1] - a.position[1],
      positions[node * 3 + 2] - a.position[2],
    );
    if (error > maxAnchorError) maxAnchorError = error;
    anchorErrorSum += error;
    return {
      id: a.id, kind: a.kind, position: a.position.slice(), normal: a.normal.slice(),
      up: a.up ? a.up.slice() : undefined, radius: a.radius, meta: { ...a.meta },
      attach: { nodes: [node] },
    };
  });

  let maxAnchorY = -Infinity;
  for (const a of anchors) maxAnchorY = Math.max(maxAnchorY, a.position[1]);
  let minNetY = Infinity;
  for (let n = 0; n < netCount; n++) minNetY = Math.min(minNetY, positions[n * 3 + 1]);

  const cells = topology.cells;
  const stats = {
    solver: solution.solver,
    layout,
    anchorCount: anchors.length,
    nodes: nodeCount,
    netNodes: netCount,
    fringeNodes: fringe.nodes,
    freeNodes: nodeCount - countOnes(pinned),
    pinnedNodes: countOnes(pinned),
    fibers: totalFibers,
    structureFibers: countKind(fkind, FIBER_KIND.STRUCTURE),
    cableFibers: countKind(fkind, FIBER_KIND.CABLE),
    rimFibers: countKind(fkind, FIBER_KIND.RIM),
    fringeFibers: countKind(fkind, FIBER_KIND.FRINGE),
    stayFibers: countKind(fkind, FIBER_KIND.STAY),
    cells: cells.length / 4,
    triangles: (cells.length / 4) * 2,
    maxAnchorError,
    meanAnchorError: anchorErrorSum / anchors.length,
    slackExtra: topology.slackExtra,
    maxStrain: solution.maxAbsStrain,
    meanStrain: solution.meanStrain,
    maxConstraintError: solution.maxConstraintError,
    iterations: solution.iterations,
    residual: solution.residual,
    converged: solution.converged,
    isolatedNodes: solution.isolated,
    zeroLengthFibers: solution.zeroLength,
    components: 1,
    droppedNodes: 0,
    holes: damageResult ? damageResult.holes.filter((h) => h.bitten).length : 0,
    removedNodes: damageResult ? damageResult.removedNodes : 0,
    removedCells: damageResult ? damageResult.removedCells : 0,
    holeBoundaryNodes: topology.holeAdjacent ? countOnes(topology.holeAdjacent) : 0,
    sagDepth: maxAnchorY - minNetY,
    bounds: { min: min.slice(), max: max.slice() },
    budget: { maxNodes: p.maxNodes, maxFibers: p.maxFibers, nodes: nodeCount, fibers: totalFibers },
  };

  return {
    version: KERNEL_VERSION,
    seed: p.seed,
    preset,
    layout,
    params: { ...p },
    bounds: { min: min.slice(), max: max.slice() },
    anchors: outAnchors,
    positions,
    pinned,
    anchorIndex,
    nodeFlags,
    fibers: { a: fa, b: fb, radius: fradius, kind: fkind },
    cells: new Uint32Array(cells),
    holes: damageResult ? damageResult.holes : [],
    stats,
  };
}

// -------------------------------------------------------------------- main --

export function generateTensionNetwork(options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('options must be an object');
  const preset = options.preset === undefined ? DEFAULTS.preset : options.preset;
  if (!Object.prototype.hasOwnProperty.call(PRESETS, preset)) throw new RangeError(`unknown preset "${preset}"`);
  for (const key of Object.keys(options)) if (!KNOWN_KEYS.has(key)) throw new RangeError(`unknown option "${key}"`);

  const anchors = validateAnchors(options.anchors);
  const p = { ...DEFAULTS, ...PRESETS[preset] };
  for (const key of Object.keys(options)) {
    if (key === 'anchors' || key === 'preset') continue;
    p[key] = options[key];
  }
  p.preset = preset;
  const layout = options.layout ?? PRESETS[preset].layout;
  if (layout !== LAYOUTS.BANKS && layout !== LAYOUTS.LOOP) throw new RangeError(`layout must be "${LAYOUTS.BANKS}" or "${LAYOUTS.LOOP}"`);
  p.layout = layout;
  validateParams(p);
  const damage = validateDamage(p.damage, layout);
  p.damage = damage;

  let topology;
  if (layout === LAYOUTS.BANKS) topology = buildBanks(anchors, p);
  else topology = buildLoop(anchors, p);

  let damageResult = null;
  if (damage) {
    damageResult = applyDamage(topology, damage, p);
    topology = damageResult.topology;
  }

  // Keep edge/rest arrays as plain typed arrays in the documented order.
  const edgeA = new Int32Array(topology.edgeA);
  const edgeB = new Int32Array(topology.edgeB);
  const edgeKind = new Uint8Array(topology.edgeKind);
  const rest = new Float64Array(topology.rest);
  topology = { ...topology, edgeA, edgeB, edgeKind, rest };

  const solution = relax(topology, p, damageResult);

  const fringePlan = planFringe(topology, p, damage);
  const fringe = appendFringe(topology, p, fringePlan);
  const stays = planStays(topology, p);

  return buildOutput(topology, anchors, p, preset, layout, solution, damageResult, fringe, stays);
}
