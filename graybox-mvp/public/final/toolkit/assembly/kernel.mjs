// Graybox G03 — Assembly / construction generator (pure ES module).
//
// Graph-driven artificial construction: nodes are connection points, edges are
// members carrying span, joints are actual connection types, attachments are
// fabricated sub-assemblies (decks, platforms, ladders, brackets, valve gear).
// Member and joint geometry is derived from the graph + connection type; nothing
// is scattered at random. There is no structural analysis here: anchors and
// joints are study constructions, not engineering capacities.
//
// Determinism: no Math.random, no timers. The seed selects authored layout
// choices only (which face carries alternating bracing, which side the access
// ladder is on, where the pair of G02 lugs sits, ...). Same seed + same params
// => byte-identical output.
//
// Units: ~1 = 1 m, +Y up, right-handed. Mixed conventions kept explicit.
export const KERNEL_VERSION = '0.1.0';

export const PRESET_LABELS = Object.freeze({
  'pipe-assembly': 'Pipe Assembly',
  'lattice-tower': 'Lattice Tower',
  'cantilever-platform': 'Cantilever Platform',
});

// k = which dominant dimension `span` controls (see PRESET_INFO).
export const PRESET_INFO = Object.freeze({
  'pipe-assembly': {
    question: 'a process pipe that must be carried, clamped and turned into a host face',
    span: 'horizontal run from host A face to the elbow node (m)',
    keyNode: 'the elbow / reducer node; keySway moves it in Z, keyLift raises it',
  },
  'lattice-tower': {
    question: 'a four-leg tower that shelters a spool pipe and carries a hoist arm',
    span: 'base footprint width = 0.36 x span (m); height = levels x bayHeight',
    keyNode: 'the hoist-arm tip; keySway moves it in Z, keyLift raises it',
  },
  'cantilever-platform': {
    question: 'a sample platform cantilevered from an A-frame and held by rods',
    span: 'cantilever reach = 0.42 x span (m)',
    keyNode: 'both platform beam tips; keySway swings them in X, keyLift tilts the deck',
  },
});

// Painted / coated dielectric palette: sage steel, warm-white pipe, rust-orange
// rings, pale concrete, dark bolt steel, paper sample.
export const MATERIALS = Object.freeze({
  steelSage: { color: '#808c73', roughness: 0.62, metalness: 0.08, label: 'sage painted steel' },
  steelSageMid: { color: '#7b876c', roughness: 0.63, metalness: 0.08, label: 'sage steel, beams' },
  steelSageLight: { color: '#98a389', roughness: 0.66, metalness: 0.06, label: 'sage steel, secondary' },
  steelSageDark: { color: '#67745a', roughness: 0.56, metalness: 0.12, label: 'sage steel, node hardware' },
  pipeWarm: { color: '#e8e1d2', roughness: 0.52, metalness: 0.03, label: 'warm white coated pipe' },
  rust: { color: '#a95833', roughness: 0.74, metalness: 0.14, label: 'rust orange coupling / tension rod' },
  steelDark: { color: '#4b4d48', roughness: 0.5, metalness: 0.3, label: 'bolt / pin steel' },
  concrete: { color: '#cbc3b2', roughness: 0.94, metalness: 0, label: 'pale cast concrete' },
  concreteLight: { color: '#dcd5c4', roughness: 0.96, metalness: 0, label: 'pale concrete cap' },
  concreteDark: { color: '#b7ae9d', roughness: 0.95, metalness: 0, label: 'concrete formwork seam' },
  paper: { color: '#eae3d2', roughness: 0.9, metalness: 0, label: 'paper sample' },
});

export const DEFAULTS = Object.freeze({
  seed: 812,
  span: 9,
  levels: 4,
  bayHeight: 2.1,
  memberScale: 1,
  pipeScale: 1,
  keySway: 0,
  keyLift: 0,
  plateScale: 1,
  flangeScale: 1,
  ringBolts: 6,
  platform: true,
  railing: true,
  ladder: true,
  bracket: true,
  detail: 'high',
});

// Authored per-preset starting points. All share the same schema; the page and
// README apply ranges from PARAM_DOMAINS.
export const PRESETS = Object.freeze({
  'pipe-assembly': Object.freeze({ seed: 812 }),
  'lattice-tower': Object.freeze({ seed: 451, levels: 4, bayHeight: 2.1 }),
  'cantilever-platform': Object.freeze({ seed: 1290 }),
});

// Valid domains. Invalid values are rejected, never silently clamped.
export const PARAM_DOMAINS = Object.freeze({
  seed: { min: 0, max: 4294967295, integer: true },
  span: { min: 6, max: 14 },
  levels: { min: 3, max: 5, integer: true },
  bayHeight: { min: 1.6, max: 3.0 },
  memberScale: { min: 0.7, max: 1.5 },
  pipeScale: { min: 0.7, max: 1.5 },
  keySway: { min: -1.2, max: 1.2 },
  keyLift: { min: -0.6, max: 0.9 },
  plateScale: { min: 0.7, max: 1.5 },
  flangeScale: { min: 0.7, max: 1.6 },
  ringBolts: { min: 4, max: 12, integer: true },
  platform: { boolean: true },
  railing: { boolean: true },
  ladder: { boolean: true },
  bracket: { boolean: true },
  detail: { enum: ['low', 'high'] },
});

export const LIMITS = Object.freeze({ maxParts: 2600, maxTriangles: 420000, maxAnchors: 40 });
export const ANCHOR_KINDS = Object.freeze(['node', 'ring', 'clamp', 'edge', 'surface']);

// ------------------------------------------------------------------- math ----
const EPS = 1e-9;
const r6 = (v) => Math.round(v * 1e6) / 1e6;
const r4 = (v) => Math.round(v * 1e4) / 1e4;
const v6 = (a) => [r6(a[0]), r6(a[1]), r6(a[2])];
const q6 = (q) => {
  const n = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [r6(q[0] / n), r6(q[1] / n), r6(q[2] / n), r6(q[3] / n)];
};
function add3(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function mul3(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross3(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function len3(a) { return Math.hypot(a[0], a[1], a[2]); }
function norm3(a) {
  const l = len3(a);
  if (l < EPS) throw new Error('degenerate direction');
  return [a[0] / l, a[1] / l, a[2] / l];
}
function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function dist3(a, b) { return len3(sub3(a, b)); }
function isVec3(a) { return Array.isArray(a) && a.length === 3 && a.every(Number.isFinite); }

function quatFromBasis(x, y, z) {
  const m00 = x[0], m01 = y[0], m02 = z[0];
  const m10 = x[1], m11 = y[1], m12 = z[1];
  const m20 = x[2], m21 = y[2], m22 = z[2];
  const trace = m00 + m11 + m22;
  let q;
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2;
    q = [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, 0.25 * s];
  } else if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1 + m00 - m11 - m22) * 2;
    q = [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
  } else if (m11 > m22) {
    const s = Math.sqrt(1 + m11 - m00 - m22) * 2;
    q = [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s];
  } else {
    const s = Math.sqrt(1 + m22 - m00 - m11) * 2;
    q = [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
  }
  const l = Math.hypot(q[0], q[1], q[2], q[3]);
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}
const QUAT_IDENTITY = Object.freeze([0, 0, 0, 1]);

// Local +Y along `dir` (box height / cylinder axis). upHint selects local +Z.
function orientY(dir, upHint = [0, 0, 1]) {
  const y = norm3(dir);
  let u = upHint;
  if (Math.abs(dot3(y, norm3(u))) > 0.985) u = Math.abs(y[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1];
  const z = norm3(sub3(u, mul3(y, dot3(u, y))));
  const x = cross3(y, z);
  return quatFromBasis(x, y, z);
}
// Local +Z along `axis` (torus hole axis). upHint selects local +Y.
function orientZ(axis, upHint = [0, 1, 0]) {
  const z = norm3(axis);
  let u = upHint;
  if (Math.abs(dot3(z, norm3(u))) > 0.985) u = Math.abs(z[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const y = norm3(sub3(u, mul3(z, dot3(u, z))));
  const x = cross3(y, z);
  return quatFromBasis(x, y, z);
}
function quatAxisAngle(axis, angle) {
  const a = norm3(axis);
  const s = Math.sin(angle / 2);
  return [a[0] * s, a[1] * s, a[2] * s, Math.cos(angle / 2)];
}
function quatMul(a, b) {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}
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
function hash32(n) {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
// mulberry32: deterministic local RNG, used only for authored layout choices.
function mulberry32(a) {
  let t = a >>> 0;
  return function () {
    t = (t + 0x6d2b79f5) | 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

// -------------------------------------------------------------- options ------
function normalizeOptions(options) {
  if (options === undefined) options = {};
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('options must be a plain object');
  }
  const preset = options.preset === undefined ? 'pipe-assembly' : options.preset;
  if (!Object.prototype.hasOwnProperty.call(PRESETS, preset)) {
    throw new RangeError('unknown preset: ' + String(preset));
  }
  const allowed = new Set(['preset', ...Object.keys(DEFAULTS)]);
  for (const key of Object.keys(options)) {
    if (!allowed.has(key)) throw new RangeError('unknown option: ' + key);
    if (options[key] === undefined) throw new TypeError('option ' + key + ' is undefined');
  }
  const p = { ...DEFAULTS, ...PRESETS[preset], ...options, preset };
  for (const [key, domain] of Object.entries(PARAM_DOMAINS)) {
    const value = p[key];
    if (domain.boolean !== undefined) {
      if (typeof value !== 'boolean') throw new TypeError(key + ' must be boolean');
      continue;
    }
    if (domain.enum) {
      if (!domain.enum.includes(value)) throw new RangeError(key + ' must be one of ' + domain.enum.join(', '));
      continue;
    }
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError(key + ' must be a finite number');
    if (domain.integer && !Number.isInteger(value)) throw new RangeError(key + ' must be an integer');
    if (value < domain.min || value > domain.max) throw new RangeError(key + ' outside supported domain');
  }
  if (p.ringBolts % 2 !== 0) throw new RangeError('ringBolts must be even');
  return p;
}

// ---------------------------------------------------------------- state ------
const DETAIL = {
  high: { main: 24, mid: 16, small: 10, bolt: 6, torusR: 10, torusT: 28, sphere: 18 },
  low: { main: 14, mid: 10, small: 8, bolt: 6, torusR: 8, torusT: 16, sphere: 12 },
};

function createState(p) {
  const st = {
    p,
    segs: DETAIL[p.detail],
    nodes: [],
    nodeMap: new Map(),
    edges: [],
    joints: [],
    attachments: [],
    parts: [],
    anchors: [],
    views: null,
  };
  return st;
}

function addNode(st, id, position, kind = 'frame', meta = {}) {
  if (st.nodeMap.has(id)) throw new Error('duplicate node id ' + id);
  if (!isVec3(position)) throw new Error('node ' + id + ': position must be finite [x,y,z]');
  const node = { id, position: v6(position), kind, meta };
  st.nodes.push(node);
  st.nodeMap.set(id, node);
  return id;
}
function nodeAt(st, id) {
  const n = st.nodeMap.get(id);
  if (!n) throw new Error('unknown node ' + id);
  return n;
}
function nodePos(st, id) { return nodeAt(st, id).position; }

const ROLE_SECTIONS = {
  leg: { shape: 'box', w: 0.20, d: 0.20 },
  column: { shape: 'box', w: 0.17, d: 0.17 },
  mast: { shape: 'box', w: 0.15, d: 0.15 },
  beam: { shape: 'box', w: 0.11, d: 0.19 },
  arm: { shape: 'box', w: 0.10, d: 0.16 },
  strut: { shape: 'box', w: 0.12, d: 0.15 },
  brace: { shape: 'cylinder', r: 0.048 },
  rod: { shape: 'cylinder', r: 0.022 },
  rail: { shape: 'cylinder', r: 0.021 },
  pipe: { shape: 'cylinder', r: 0.30 },
};
const ROLE_MATERIALS = {
  leg: 'steelSage', column: 'steelSage',
  mast: 'steelSageMid', beam: 'steelSageMid', arm: 'steelSageMid', strut: 'steelSageMid',
  brace: 'steelSageLight', rod: 'rust', rail: 'steelSageLight', pipe: 'pipeWarm',
};

function addEdge(st, id, a, b, role, opts = {}) {
  if (a === b) throw new Error('edge ' + id + ' is a zero-length loop');
  const A = nodePos(st, a);
  const B = nodePos(st, b);
  const L = dist3(A, B);
  if (!(L > 1e-4)) throw new Error('edge ' + id + ' has zero length');
  const base = ROLE_SECTIONS[role];
  if (!base) throw new Error('unknown edge role ' + role);
  const m = st.p.memberScale;
  let section;
  if (opts.section) section = { ...opts.section };
  else if (base.shape === 'box') section = { shape: 'box', w: base.w * m, d: base.d * m };
  else section = { shape: 'cylinder', r: base.r * (role === 'rail' ? 1 : m) };
  const edge = {
    id, a, b, role, length: r6(L), section, material: opts.material || ROLE_MATERIALS[role],
    meta: opts.meta || {},
  };
  st.edges.push(edge);
  return id;
}

function addJoint(st, id, type, node, opts = {}) {
  if (st.joints.some((j) => j.id === id)) throw new Error('duplicate joint id ' + id);
  nodeAt(st, node);
  st.joints.push({ id, type, node, opts });
  return id;
}
function addAttachment(st, id, type, opts = {}) {
  if (st.attachments.some((a) => a.id === id)) throw new Error('duplicate attachment id ' + id);
  st.attachments.push({ id, type, opts });
  return id;
}

function adjacentEdges(st, nodeId) {
  const out = [];
  for (const e of st.edges) {
    if (e.a === nodeId) out.push({ edge: e, dir: norm3(sub3(nodePos(st, e.b), nodePos(st, e.a))), other: e.b, forward: true });
    else if (e.b === nodeId) out.push({ edge: e, dir: norm3(sub3(nodePos(st, e.a), nodePos(st, e.b))), other: e.a, forward: false });
  }
  return out;
}

// -------------------------------------------------------------- geometry -----
function geoBox(w, h, d) { return { type: 'box', w: r4(w), h: r4(h), d: r4(d) }; }
function geoCyl(r, h, seg, rt) {
  const g = { type: 'cylinder', r: r4(r), h: r4(h), seg };
  if (rt !== undefined && rt !== r) g.rt = r4(rt);
  return g;
}
function geoTorus(R, tube, segR, segT) { return { type: 'torus', R: r4(R), r: r4(tube), segR, segT }; }
function geoSphere(r, seg) { return { type: 'sphere', r: r4(r), ws: seg, hs: Math.max(6, Math.round(seg * 0.66)) }; }

function geometryKey(g) {
  switch (g.type) {
    case 'box': return `b:${g.w}:${g.h}:${g.d}`;
    case 'cylinder': return `c:${g.r}:${g.h}:${g.seg}:${g.rt ?? g.r}`;
    case 'torus': return `t:${g.R}:${g.r}:${g.segR}:${g.segT}`;
    case 'sphere': return `s:${g.r}:${g.ws}:${g.hs}`;
    default: throw new Error('unknown geometry type ' + g.type);
  }
}
function trianglesOf(g) {
  switch (g.type) {
    case 'box': return 12;
    case 'cylinder': return 4 * g.seg;
    case 'torus': return 2 * g.segR * g.segT;
    case 'sphere': return g.ws * (2 * g.hs - 2);
    default: throw new Error('unknown geometry type ' + g.type);
  }
}
function verticesOf(g) {
  switch (g.type) {
    case 'box': return 24;
    case 'cylinder': return 4 * (g.seg + 1);
    case 'torus': return (g.segR + 1) * (g.segT + 1);
    case 'sphere': return (g.ws + 1) * (g.hs + 1);
    default: throw new Error('unknown geometry type ' + g.type);
  }
}
function localHalfExtents(g) {
  switch (g.type) {
    case 'box': return [g.w / 2, g.h / 2, g.d / 2];
    case 'cylinder': { const r = Math.max(g.r, g.rt ?? g.r); return [r, g.h / 2, r]; }
    case 'torus': return [g.R + g.r, g.R + g.r, g.r];
    case 'sphere': return [g.r, g.r, g.r];
    default: throw new Error('unknown geometry type ' + g.type);
  }
}

function addPart(st, geometry, position, quaternion, material, opts = {}) {
  if (!isVec3(position)) throw new Error('part position must be finite [x,y,z]');
  if (!MATERIALS[material]) throw new Error('unknown material ' + material);
  const part = {
    id: 'part.' + String(st.parts.length).padStart(4, '0'),
    geometry,
    position: v6(position),
    quaternion: q6(quaternion),
    material,
    instanced: !!opts.instanced,
    layer: opts.layer || 'structure',
    source: opts.source || null,
    meta: opts.meta || {},
  };
  st.parts.push(part);
  return part;
}

// A hex-head bolt is a 6-sided cylinder; all bolts share one geometry so they
// batch into instanced meshes. `dir` is the bolt axis.
const BOLT_GEO_HIGH = { type: 'cylinder', r: 0.016, h: 0.05, seg: 6 };
const BOLT_NUT_GEO = { type: 'cylinder', r: 0.028, h: 0.02, seg: 6 };
const ANCHOR_BOLT_GEO = { type: 'cylinder', r: 0.021, h: 0.18, seg: 6 };
// Long studs that pass through a flange pair and protrude on both faces, so
// the bolt circle is actually visible on the flange faces instead of hidden.
const FLANGE_BOLT_GEO = { type: 'cylinder', r: 0.017, h: 0.17, seg: 6 };
const COLLAR_BOLT_GEO = { type: 'cylinder', r: 0.016, h: 0.1, seg: 6 };
function bolt(st, pos, dir, opts = {}) {
  return addPart(st, opts.geometry || BOLT_GEO_HIGH, pos, orientY(dir), 'steelDark', {
    instanced: true, layer: 'detail', source: opts.source,
  });
}
// Ring of bolts around an axis: used by flanges, couplers, base plates.
function boltRing(st, center, axis, radius, count, opts = {}) {
  const a = norm3(axis);
  const up = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = norm3(cross3(a, up));
  const v = cross3(a, u);
  const out = [];
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    const radial = add3(mul3(u, Math.cos(ang)), mul3(v, Math.sin(ang)));
    out.push(bolt(st, add3(center, mul3(radial, radius)), a, opts));
  }
  return out;
}
function ringBasis(axis) {
  const a = norm3(axis);
  const up = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = norm3(cross3(a, up));
  const v = cross3(a, u);
  return { u, v };
}

// -------------------------------------------------------------- anchors -----
const PRESET_ANCHOR_PREFIX = { 'pipe-assembly': 'pipe', 'lattice-tower': 'tower', 'cantilever-platform': 'platform' };
function addAnchor(st, kind, position, normal, radius, meta = {}) {
  if (!ANCHOR_KINDS.includes(kind)) throw new Error('unknown anchor kind ' + kind);
  if (!isVec3(position)) throw new Error('anchor position must be finite');
  const n = norm3(normal);
  const prefix = PRESET_ANCHOR_PREFIX[st.p.preset] || 'assembly';
  const idx = String(st.anchors.filter((a) => a.kind === kind).length).padStart(2, '0');
  const anchor = {
    id: `${prefix}.${kind}.${idx}`,
    kind,
    position: v6(position),
    normal: v6(n),
    radius: radius === undefined || radius === null ? null : r6(radius),
    meta: {
      host: st.p.preset,
      note: 'study construction anchor; not engineering capacity',
      ...meta,
    },
  };
  st.anchors.push(anchor);
  return anchor;
}

// --------------------------------------------------------- member realize ----
function realizeMembers(st) {
  for (const e of st.edges) {
    const A = nodePos(st, e.a);
    const B = nodePos(st, e.b);
    const mid = mul3(add3(A, B), 0.5);
    const dir = norm3(sub3(B, A));
    const L = dist3(A, B);
    let geometry;
    let quaternion;
    if (e.section.shape === 'box') {
      geometry = geoBox(e.section.w, L, e.section.d);
      const upHint = Math.abs(dir[1]) > 0.92 ? [0, 0, 1] : [0, 1, 0];
      quaternion = orientY(dir, upHint);
    } else {
      geometry = geoCyl(e.section.r, L, e.role === 'rail' || e.role === 'rod' ? st.segs.small : st.segs.main);
      quaternion = orientY(dir);
    }
    addPart(st, geometry, mid, quaternion, e.material, {
      source: { kind: 'edge', id: e.id }, layer: 'structure',
      meta: { role: e.role },
    });
  }
}

// ---------------------------------------------------------- joint realize ----
function pickAxis(st, nodeId, preferRole = 'pipe') {
  const adj = adjacentEdges(st, nodeId).filter((a) => a.edge.role === preferRole);
  if (!adj.length) {
    const all = adjacentEdges(st, nodeId);
    if (!all.length) throw new Error('joint at node ' + nodeId + ' has no adjacent member to orient from');
    return all[0].dir;
  }
  const sum = adj.reduce((acc, a) => add3(acc, a.dir), [0, 0, 0]);
  if (len3(sum) < 1e-6) return adj[0].dir;
  return norm3(sum);
}

function jointFlange(st, j, source) {
  const { axis, r } = j.opts;
  const a = norm3(axis);
  const radius = r ?? 0.30 * st.p.pipeScale;
  const pos = nodePos(st, j.node);
  const rf = radius * 1.5 * st.p.flangeScale;
  const seg = st.segs.mid;
  const discSeg = st.segs.main + 8;
  addPart(st, geoCyl(rf, 0.052, discSeg), add3(pos, mul3(a, -0.042)), orientY(a), 'pipeWarm', { source, layer: 'joint' });
  addPart(st, geoCyl(rf, 0.052, discSeg), add3(pos, mul3(a, 0.042)), orientY(a), 'pipeWarm', { source, layer: 'joint' });
  addPart(st, geoTorus(radius * 1.1, 0.012, st.segs.torusR, st.segs.torusT), pos, orientZ(a), 'steelDark', { source, layer: 'joint' });
  boltRing(st, pos, a, rf * 0.72, st.p.ringBolts, { source, geometry: FLANGE_BOLT_GEO });
}

function jointCoupling(st, j, source) {
  const { axis, rIn, rOut } = j.opts;
  const a = norm3(axis);
  const pos = nodePos(st, j.node);
  const rMax = Math.max(rIn, rOut);
  addPart(st, geoCyl(rIn * 1.06, 0.16, st.segs.mid), add3(pos, mul3(a, -0.1)), orientY(a), 'rust', { source, layer: 'joint' });
  addPart(st, geoCyl(rOut * 1.06, 0.16, st.segs.mid), add3(pos, mul3(a, 0.1)), orientY(a), 'rust', { source, layer: 'joint' });
  addPart(st, geoTorus(rMax * 1.16, 0.04, st.segs.torusR, st.segs.torusT), pos, orientZ(a), 'rust', { source, layer: 'joint' });
  // segment lugs + radial bolts around the ring (connection detail, not scatter)
  const { u, v } = ringBasis(a);
  const lugs = Math.max(4, Math.round(st.p.ringBolts / 2) * 2);
  for (let i = 0; i < lugs; i++) {
    const ang = (i / lugs) * Math.PI * 2 + Math.PI / lugs;
    const radial = add3(mul3(u, Math.cos(ang)), mul3(v, Math.sin(ang)));
    addPart(st, geoBox(0.085, 0.115, 0.055), add3(add3(pos, mul3(radial, rMax * 1.16)), mul3(a, 0)),
      orientY(radial), 'rust', { source, layer: 'joint' });
    bolt(st, add3(add3(pos, mul3(radial, rMax * 1.16 + 0.055)), mul3(a, 0)), radial, { source });
  }
}

function jointElbowCoupling(st, j, source) {
  const { inDir, outDir, rIn, rOut } = j.opts;
  const inD = norm3(inDir);
  const outD = norm3(outDir);
  const pos = nodePos(st, j.node);
  const seg = st.segs.main;
  addPart(st, geoCyl(rIn * 1.02, 0.34, seg), add3(pos, mul3(inD, -0.17)), orientY(inD), 'pipeWarm', { source, layer: 'joint' });
  addPart(st, geoSphere(rIn * 1.16, st.segs.sphere), pos, QUAT_IDENTITY, 'pipeWarm', { source, layer: 'joint' });
  // reducer to the smaller run
  addPart(st, geoCyl(rIn * 1.03, 0.26, st.segs.mid, rOut * 1.03), add3(pos, mul3(outD, 0.2)), orientY(outD), 'pipeWarm', { source, layer: 'joint' });
  addPart(st, geoCyl(rOut * 1.02, 0.24, st.segs.mid), add3(pos, mul3(outD, 0.44)), orientY(outD), 'pipeWarm', { source, layer: 'joint' });
  // the rust-orange reducer ring, the visual joint between the two diameters
  const ringR = Math.max(rIn, rOut) * 1.2;
  const ringPos = add3(pos, mul3(outD, 0.32));
  addPart(st, geoTorus(ringR, 0.042, st.segs.torusR, st.segs.torusT), ringPos, orientZ(outD), 'rust', { source, layer: 'joint' });
  const { u, v } = ringBasis(outD);
  for (let i = 0; i < st.p.ringBolts; i++) {
    const ang = (i / st.p.ringBolts) * Math.PI * 2;
    const radial = add3(mul3(u, Math.cos(ang)), mul3(v, Math.sin(ang)));
    bolt(st, add3(ringPos, mul3(radial, ringR + 0.04)), outD, { source });
  }
  const ringUp = radialUp(outD);
  addAnchor(st, 'ring', add3(ringPos, mul3(ringUp, ringR + 0.05)), ringUp, ringR, { attachment: 'elbow reducer coupling' });
}
function radialUp(axis) {
  const a = norm3(axis);
  const up = Math.abs(dot3(a, [0, 1, 0])) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  return norm3(sub3(up, mul3(a, dot3(up, a))));
}

function jointTee(st, j, source) {
  const { axis, branchDir, r, br } = j.opts;
  const a = norm3(axis);
  const b = norm3(branchDir);
  const pos = nodePos(st, j.node);
  addPart(st, geoCyl(r * 1.13, 0.38, st.segs.main), pos, orientY(a), 'pipeWarm', { source, layer: 'joint' });
  addPart(st, geoCyl(br * 1.22, 0.20, st.segs.mid), add3(pos, mul3(b, 0.06)), orientY(b), 'pipeWarm', { source, layer: 'joint' });
  addPart(st, geoTorus(br * 1.4, 0.012, st.segs.torusR, st.segs.torusT), add3(pos, mul3(b, 0.15)), orientZ(b), 'rust', { source, layer: 'joint' });
}

function jointBlankFlange(st, j, source) {
  const { axis, r } = j.opts;
  const a = norm3(axis);
  const pos = nodePos(st, j.node);
  const rf = r * 1.6 * st.p.flangeScale;
  addPart(st, geoCyl(rf, 0.055, st.segs.main + 8), add3(pos, mul3(a, -0.03)), orientY(a), 'pipeWarm', { source, layer: 'joint' });
  // blank cap bolted over the flange; rust kept to the ring accent
  addPart(st, geoCyl(rf * 0.98, 0.045, st.segs.main + 8), add3(pos, mul3(a, 0.05)), orientY(a), 'pipeWarm', { source, layer: 'joint' });
  addPart(st, geoTorus(rf * 0.62, 0.02, st.segs.torusR, st.segs.torusT), add3(pos, mul3(a, 0.076)), orientZ(a), 'rust', { source, layer: 'joint' });
  addPart(st, geoCyl(rf * 0.2, 0.05, st.segs.small), add3(pos, mul3(a, 0.09)), orientY(a), 'steelDark', { source, layer: 'joint' });
  boltRing(st, add3(pos, mul3(a, 0.02)), a, rf * 0.7, st.p.ringBolts, { source, geometry: FLANGE_BOLT_GEO });
}

// Pipe entering a cast concrete host: cast collar + rust ring + bolt circle on
// the actual host face. `axis` points out of the host.
function jointHostCollar(st, j, source) {
  const { axis, r } = j.opts;
  const a = norm3(axis);
  const pos = nodePos(st, j.node);
  addPart(st, geoCyl(r * 1.45, 0.22, st.segs.main + 8), add3(pos, mul3(a, 0.07)), orientY(a), 'pipeWarm', { source, layer: 'joint' });
  addPart(st, geoTorus(r * 1.16, 0.028, st.segs.torusR, st.segs.torusT), add3(pos, mul3(a, 0.17)), orientZ(a), 'rust', { source, layer: 'joint' });
  boltRing(st, add3(pos, mul3(a, 0.155)), a, r * 1.34, Math.max(4, Math.round(st.p.ringBolts / 2) * 2), { source, geometry: COLLAR_BOLT_GEO });
  addAnchor(st, 'surface', add3(pos, mul3(a, 0.001)), a, null, { attachment: 'pipe entry cast collar' });
}

function jointSaddle(st, j, source) {
  const { axis, r } = j.opts;
  const a = norm3(axis);
  const pos = nodePos(st, j.node);
  const up = radialUp(a);
  const m = st.p.memberScale;
  // steel saddle block bridging the concrete pier and the pipe
  addPart(st, geoBox(r * 2.55, 0.46, 0.19 * m), add3(pos, mul3(up, -(r + 0.095))), orientY(a, [0, 1, 0]), 'steelSageLight', { source, layer: 'joint' });
  // two side webs under the saddle
  for (const s of [-1, 1]) {
    addPart(st, geoBox(0.035, 0.30, 0.17 * m),
      add3(add3(pos, mul3(up, -(r + 0.18))), mul3(cross3(a, up), s * r * 0.95)),
      orientY(a, [0, 1, 0]), 'steelSageDark', { source, layer: 'joint' });
  }
  // clamp band + U-bolt legs
  addPart(st, geoTorus(r * 1.07, 0.024, st.segs.torusR, st.segs.torusT), pos, orientZ(a), 'steelDark', { source, layer: 'joint' });
  for (const s of [-1, 1]) {
    const side = mul3(cross3(a, up), s * r * 0.92);
    const base = add3(pos, side);
    bolt(st, add3(base, mul3(up, -r * 0.15)), up, { geometry: ANCHOR_BOLT_GEO, source });
  }
  addAnchor(st, 'clamp', add3(pos, mul3(up, r + 0.03)), up, r, { attachment: 'pipe saddle clamp' });
}

function jointHangerClamp(st, j, source) {
  const { axis, r, beamY } = j.opts;
  const a = norm3(axis);
  const pos = nodePos(st, j.node);
  const up = radialUp(a);
  const side = cross3(a, up);
  addPart(st, geoTorus(r * 1.08, 0.026, st.segs.torusR, st.segs.torusT), pos, orientZ(a), 'steelSageDark', { source, layer: 'joint' });
  const top = add3(pos, mul3(up, r * 0.98));
  const strapLen = Math.max(0.12, beamY - top[1]);
  for (const s of [-1, 1]) {
    addPart(st, geoBox(0.055, strapLen, 0.026),
      add3(add3(top, mul3(side, s * 0.06)), [0, strapLen / 2, 0]),
      QUAT_IDENTITY, 'steelSageDark', { source, layer: 'joint' });
    bolt(st, add3(add3(top, mul3(side, s * 0.06)), [0, strapLen - 0.09, 0]), side, { source });
    bolt(st, add3(add3(top, mul3(side, s * 0.06)), [0, 0.07, 0]), side, { source });
  }
  addAnchor(st, 'clamp', add3(pos, mul3(up, r + 0.03)), up, r, { attachment: 'pipe hanger clamp' });
}

function jointBasePlate(st, j, source) {
  const pos = nodePos(st, j.node);
  const s = st.p.plateScale;
  const m = st.p.memberScale;
  addPart(st, geoBox(0.72 * s, 0.028, 0.72 * s), add3(pos, [0, 0.004, 0]), QUAT_IDENTITY, 'concreteLight', { source, layer: 'joint' });
  addPart(st, geoBox(0.5 * s, 0.045, 0.5 * s), add3(pos, [0, 0.042, 0]), QUAT_IDENTITY, 'steelSageDark', { source, layer: 'joint' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const base = add3(pos, [sx * 0.16 * s, 0.1, sz * 0.16 * s]);
    bolt(st, base, [0, 1, 0], { geometry: ANCHOR_BOLT_GEO, source });
    bolt(st, add3(pos, [sx * 0.16 * s, 0.2, sz * 0.16 * s]), [0, 1, 0], { geometry: BOLT_NUT_GEO, source });
  }
  // two stiffener fins on the plate, radial to the member above
  for (const rot of [0, Math.PI / 2]) {
    const fin = quatAxisAngle([0, 1, 0], rot);
    addPart(st, geoBox(0.02, 0.12, 0.3 * s), add3(pos, rotate(fin, [0.2 * s, 0.11, 0])), fin, 'steelSageDark', { source, layer: 'joint' });
  }
}

function jointNodePlate(st, j, source, splice = false) {
  const pos = nodePos(st, j.node);
  const s = st.p.plateScale;
  const m = st.p.memberScale;
  const local = j.opts.plateScale ?? 1;
  const block = 0.2 * (0.8 + 0.35 * s) * (0.75 + 0.25 * m) * (0.85 + 0.15 * local);
  addPart(st, geoBox(block * 1.1, block * 1.1, block * 1.1), pos, QUAT_IDENTITY, 'steelSageDark', { source, layer: 'joint' });
  const plate = 0.34 * s * local;
  addPart(st, geoBox(0.026, plate, plate), pos, QUAT_IDENTITY, 'steelSageDark', { source, layer: 'joint' });
  addPart(st, geoBox(plate, plate, 0.026), pos, QUAT_IDENTITY, 'steelSageDark', { source, layer: 'joint' });
  for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    bolt(st, add3(pos, [0.02, sy * plate * 0.3, sz * plate * 0.3]), [1, 0, 0], { source });
    bolt(st, add3(pos, [sy * 0, sy * plate * 0.3, sz * plate * 0.3]), [0, 1, 0], { source });
  }
  if (splice) {
    const dir = adjDir(st, j.node);
    addPart(st, geoCyl(0.125 * m, 0.19, st.segs.mid), add3(pos, mul3(dir, 0.16)), orientY(dir), 'steelSageDark', { source, layer: 'joint' });
    const { u, v } = ringBasis(dir);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const radial = add3(mul3(u, Math.cos(ang)), mul3(v, Math.sin(ang)));
      bolt(st, add3(add3(pos, mul3(dir, 0.16)), mul3(radial, 0.135)), radial, { source });
    }
  }
  if (j.opts.anchorNormal) {
    const n = norm3(j.opts.anchorNormal);
    addAnchor(st, 'node', add3(pos, mul3(n, 0.12)), n, 0.09, { attachment: 'tower node' });
  }
}
function adjDir(st, nodeId) {
  const adj = adjacentEdges(st, nodeId);
  if (!adj.length) return [0, 1, 0];
  // prefer the member closest to vertical (legs / columns / masts)
  let best = adj[0];
  for (const a of adj) if (Math.abs(a.dir[1]) > Math.abs(best.dir[1])) best = a;
  return best.dir;
}

function jointClevis(st, j, source) {
  const { pinAxis = [1, 0, 0], scale = 1 } = j.opts;
  const pos = nodePos(st, j.node);
  const p = norm3(pinAxis);
  const s = st.p.plateScale * scale;
  for (const side of [-1, 1]) {
    addPart(st, geoBox(0.024, 0.30 * s, 0.20 * s), add3(pos, mul3(p, side * 0.075)), orientZ(p, [0, 1, 0]), 'steelSageDark', { source, layer: 'joint' });
  }
  addPart(st, geoCyl(0.026, 0.20, st.segs.small), pos, orientY(p), 'steelDark', { source, layer: 'joint' });
  for (const side of [-1, 1]) {
    addPart(st, geoCyl(0.038, 0.022, 6), add3(pos, mul3(p, side * 0.085)), orientY(p), 'steelDark', { source, layer: 'joint' });
  }
}

function jointGusset(st, j, source) {
  const pos = nodePos(st, j.node);
  const s = st.p.plateScale;
  const m = st.p.memberScale;
  addPart(st, geoBox(0.22 * (0.8 + 0.3 * m), 0.22 * (0.8 + 0.3 * m), 0.22 * (0.8 + 0.3 * m)), pos, QUAT_IDENTITY, 'steelSageDark', { source, layer: 'joint' });
  const plate = 0.5 * s;
  addPart(st, geoBox(0.03, plate, plate * 0.82), pos, QUAT_IDENTITY, 'steelSageDark', { source, layer: 'joint' });
  addPart(st, geoBox(plate * 0.82, plate, 0.03), pos, QUAT_IDENTITY, 'steelSageDark', { source, layer: 'joint' });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    bolt(st, add3(pos, [0.025, sy * plate * 0.32, sx * plate * 0.28]), [1, 0, 0], { source });
    bolt(st, add3(pos, [sx * plate * 0.28, sy * plate * 0.32, 0.025]), [0, 0, 1], { source });
  }
  if (j.opts.anchorNormal) {
    const n = norm3(j.opts.anchorNormal);
    addAnchor(st, 'node', add3(pos, mul3(n, 0.14)), n, 0.1, { attachment: 'platform node' });
  }
}

function jointEyeLug(st, j, source) {
  const { normal = [0, 0, 1], scale = 1 } = j.opts;
  const n = norm3(normal);
  const pos = nodePos(st, j.node);
  const s = scale * (0.85 + 0.3 * st.p.plateScale);
  addPart(st, geoBox(0.10 * s, 0.10 * s, 0.022), add3(pos, mul3(n, 0.018)), orientZ(n), 'steelSageDark', { source, layer: 'joint' });
  const ringPos = add3(pos, mul3(n, 0.055));
  const tangent = norm3(cross3(n, [0, 1, 0]));
  addPart(st, geoTorus(0.075 * s, 0.014 * s, st.segs.torusR, st.segs.torusT), ringPos, orientZ(tangent), 'steelDark', { source, layer: 'joint' });
  addAnchor(st, 'ring', add3(ringPos, mul3(n, 0.01)), n, 0.075 * s, { attachment: 'G02 eye lug' });
}

function jointMastCap(st, j, source) {
  const pos = nodePos(st, j.node);
  const s = st.p.plateScale;
  addPart(st, geoBox(0.26 * s, 0.03, 0.26 * s), add3(pos, [0, 0.015, 0]), QUAT_IDENTITY, 'steelSageDark', { source, layer: 'joint' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bolt(st, add3(pos, [sx * 0.08, 0.035, sz * 0.08]), [0, 1, 0], { source });
}

function jointPipeBracket(st, j, source) {
  const { pipeAxis, r, legPoint } = j.opts;
  const pos = nodePos(st, j.node);
  const a = norm3(pipeAxis);
  const leg = isVec3(legPoint) ? legPoint : add3(pos, [0, 0, 0]);
  const dir = norm3(sub3(pos, leg));
  const armLen = dist3(pos, leg);
  addPart(st, geoBox(0.10 * st.p.memberScale, armLen, 0.12 * st.p.memberScale),
    mul3(add3(pos, leg), 0.5), orientY(dir, [0, 1, 0]), 'steelSage', { source, layer: 'joint' });
  // pipe clamp ring + shoes
  addPart(st, geoTorus(r * 1.08, 0.024, st.segs.torusR, st.segs.torusT), pos, orientZ(a), 'steelSageDark', { source, layer: 'joint' });
  addPart(st, geoBox(r * 2.1, 0.2, 0.12), add3(pos, [0, -r - 0.06, 0]), orientY(a, [0, 1, 0]), 'steelSageLight', { source, layer: 'joint' });
  const up = radialUp(a);
  addAnchor(st, 'clamp', add3(pos, mul3(up, r + 0.03)), up, r, { attachment: 'pipe bracket clamp' });
}

function realizeJoints(st) {
  for (const j of st.joints) {
    const source = { kind: 'joint', id: j.id };
    switch (j.type) {
      case 'basePlate': jointBasePlate(st, j, source); break;
      case 'hostCollar': jointHostCollar(st, j, source); break;
      case 'nodePlate': jointNodePlate(st, j, source, false); break;
      case 'nodeSplice': jointNodePlate(st, j, source, true); break;
      case 'flange': jointFlange(st, j, source); break;
      case 'coupling': jointCoupling(st, j, source); break;
      case 'elbowCoupling': jointElbowCoupling(st, j, source); break;
      case 'tee': jointTee(st, j, source); break;
      case 'blankFlange': jointBlankFlange(st, j, source); break;
      case 'saddle': jointSaddle(st, j, source); break;
      case 'hangerClamp': jointHangerClamp(st, j, source); break;
      case 'clevis': jointClevis(st, j, source); break;
      case 'gusset': jointGusset(st, j, source); break;
      case 'eyeLug': jointEyeLug(st, j, source); break;
      case 'mastCap': jointMastCap(st, j, source); break;
      case 'pipeBracket': jointPipeBracket(st, j, source); break;
      default: throw new Error('unrealized joint type ' + j.type);
    }
  }
}

// ------------------------------------------------------- attachment helpers ---
function addConcretePad(st, id, position, size, height, source) {
  const base = [position[0], 0, position[1]];
  addPart(st, geoBox(size[0], height, size[1]), [base[0], height / 2, base[2]], QUAT_IDENTITY, 'concrete', { source, layer: 'foundation' });
  addPart(st, geoBox(size[0] * 0.92, 0.03, size[1] * 0.92), [base[0], height + 0.008, base[2]], QUAT_IDENTITY, 'concreteLight', { source, layer: 'foundation' });
}

function addGratingDeck(st, opts, source) {
  const { x0, x1, strips, material = 'steelSageLight', slatW = 0.085, slatH = 0.032 } = opts;
  const halfX = (x1 - x0) / 2;
  const slope = strips.length > 1 ? (strips[strips.length - 1].y - strips[0].y) / (strips[strips.length - 1].z - strips[0].z) : 0;
  const tilt = quatAxisAngle([1, 0, 0], -Math.atan(slope));
  for (const strip of strips) {
    addPart(st, geoBox(x1 - x0, slatH, slatW), [halfX + x0, strip.y, strip.z], tilt, material, {
      instanced: true, source, layer: 'deck',
    });
  }
  // edge channels follow the deck slope
  for (const x of [x0, x1]) {
    for (let i = 0; i < strips.length - 1; i++) {
      const a = [x, strips[i].y - slatH * 0.5, strips[i].z];
      const b = [x, strips[i + 1].y - slatH * 0.5, strips[i + 1].z];
      const dir = norm3(sub3(b, a));
      const L = dist3(a, b);
      addPart(st, geoBox(0.065, L + 0.01, 0.12), mul3(add3(a, b), 0.5), orientY(dir, [0, 1, 0]), 'steelSage', { source, layer: 'deck' });
    }
  }
}

function addRailing(st, points, height, source, opts = {}) {
  const spacing = opts.spacing || 1.15;
  const postGeo = geoCyl(0.024, height, st.segs.small);
  const railGeoBase = 0.018;
  for (let seg = 0; seg < points.length - 1; seg++) {
    const a = points[seg];
    const b = points[seg + 1];
    const L = dist3(a, b);
    const n = Math.max(1, Math.round(L / spacing));
    const bases = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = lerp3(a, b, t);
      bases.push(p);
      if ((seg > 0 && i === 0) || (seg < points.length - 2 && i === n)) continue; // shared corner post
      addPart(st, postGeo, add3(p, [0, height / 2, 0]), QUAT_IDENTITY, 'steelSageLight', { instanced: true, source, layer: 'railing' });
    }
    for (const h of [height, height * 0.56]) {
      for (let i = 0; i < n; i++) {
        const p = add3(bases[i], [0, h, 0]);
        const q = add3(bases[i + 1], [0, h, 0]);
        const dir = norm3(sub3(q, p));
        const len = dist3(p, q);
        addPart(st, geoCyl(railGeoBase, len, st.segs.small), mul3(add3(p, q), 0.5), orientY(dir), 'steelSageLight', { source, layer: 'railing' });
      }
    }
    // mid posts get a small welded foot block
    for (let i = 1; i < n; i++) {
      addPart(st, geoBox(0.06, 0.03, 0.06), add3(bases[i], [0, 0.015, 0]), QUAT_IDENTITY, 'steelSageDark', { instanced: true, source, layer: 'railing' });
    }
  }
}

function addLadder(st, opts, source) {
  const { bottom, top, rungAxis = [1, 0, 0], normal = [0, 0, 1], width = 0.44 } = opts;
  const rung = norm3(rungAxis);
  const railR = 0.024;
  const H = top[1] - bottom[1];
  for (const side of [-1, 1]) {
    const off = mul3(rung, side * width / 2);
    const a = add3(bottom, off);
    const b = add3(top, off);
    addPart(st, geoCyl(railR, dist3(a, b), st.segs.small), mul3(add3(a, b), 0.5), orientY(norm3(sub3(b, a))), 'steelSageLight', { source, layer: 'access' });
  }
  const rungCount = Math.max(3, Math.floor((H - 0.35) / 0.28));
  for (let i = 0; i <= rungCount; i++) {
    const y = bottom[1] + 0.22 + i * ((H - 0.5) / rungCount);
    const c = add3(bottom, [0, y - bottom[1], 0]);
    addPart(st, geoCyl(0.013, width, st.segs.small), c, orientY(rung), 'steelSageLight', { instanced: true, source, layer: 'access' });
  }
  // standoff brackets back to the host structure
  const at = [0.28, 0.62, 0.92];
  for (const t of at) {
    const y = bottom[1] + H * t;
    const c = add3(bottom, [0, y - bottom[1], 0]);
    for (const side of [-1, 1]) {
      const p = add3(add3(c, mul3(rung, side * width / 2)), mul3(normal, -0.15));
      addPart(st, geoBox(0.04, 0.30, 0.04), p, orientY(normal), 'steelSageDark', { instanced: true, source, layer: 'access' });
    }
  }
}

function addHoist(st, opts, source) {
  const { position, armDir = [1, 0, 0] } = opts;
  const p = position;
  const wheelPos = add3(p, [0, -0.24, 0]);
  const axis = [0, 0, 1];
  for (const side of [-1, 1]) {
    addPart(st, geoBox(0.17, 0.22, 0.022), add3(wheelPos, mul3(axis, side * 0.052)), QUAT_IDENTITY, 'steelSage', { source, layer: 'attachment' });
  }
  addPart(st, geoCyl(0.085, 0.075, st.segs.mid), wheelPos, orientY(axis), 'steelDark', { source, layer: 'attachment' });
  addPart(st, geoCyl(0.019, 0.18, st.segs.small), wheelPos, orientY(axis), 'steelDark', { source, layer: 'attachment' });
  // cable + hook: a construction load path, hanging straight down
  addPart(st, geoCyl(0.011, 0.95, st.segs.small), add3(wheelPos, [0, -0.53, 0]), QUAT_IDENTITY, 'steelDark', { source, layer: 'attachment' });
  addPart(st, geoTorus(0.055, 0.014, st.segs.torusR, st.segs.torusT), add3(wheelPos, [0, -1.03, 0]), orientZ([1, 0, 0]), 'steelDark', { source, layer: 'attachment' });
  addPart(st, geoCyl(0.016, 0.09, st.segs.small), add3(wheelPos, [0, -0.99, 0]), QUAT_IDENTITY, 'steelDark', { source, layer: 'attachment' });
}

function addValve(st, opts, source) {
  const { position, axis = [0, 1, 0], r = 0.18 } = opts;
  const a = norm3(axis);
  addPart(st, geoCyl(r * 1.25, 0.26, st.segs.mid), position, orientY(a), 'steelSageDark', { source, layer: 'attachment' });
  // bonnet and stem perpendicular to the run
  const side = radialUp(a);
  addPart(st, geoCyl(r * 0.62, 0.14, st.segs.mid), add3(position, mul3(side, r * 0.6)), orientY(side), 'steelSageDark', { source, layer: 'attachment' });
  addPart(st, geoCyl(0.02, 0.18, st.segs.small), add3(position, mul3(side, r * 0.6 + 0.12)), orientY(side), 'steelDark', { source, layer: 'attachment' });
  const wheelPos = add3(position, mul3(side, r * 0.6 + 0.2));
  addPart(st, geoTorus(r * 1.05, 0.015, st.segs.torusR, st.segs.torusT), wheelPos, orientZ(side), 'rust', { source, layer: 'attachment' });
  // three spokes
  const { u, v } = ringBasis(side);
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2;
    const dir = add3(mul3(u, Math.cos(ang)), mul3(v, Math.sin(ang)));
    addPart(st, geoCyl(0.009, r * 2.1, st.segs.small), wheelPos, orientY(dir), 'rust', { source, layer: 'attachment' });
  }
}

function addSampleCradle(st, opts, source) {
  const { center, deckFront, deckY } = opts;
  // two cantilever arms from the deck edge, with diagonal braces back under it
  for (const sx of [-1, 1]) {
    const from = [sx * 0.42, deckY + 0.1, deckFront];
    const to = [sx * 0.42, center[1] - 0.42, center[2] - 0.18];
    addPart(st, geoBox(0.06, dist3(from, to), 0.09), mul3(add3(from, to), 0.5), orientY(norm3(sub3(to, from)), [0, 1, 0]), 'steelSage', { source, layer: 'attachment' });
    const braceTo = [sx * 0.42, center[1] - 0.55, center[2] - 0.62];
    const braceFrom = [sx * 0.42, deckY - 0.28, deckFront - 0.5];
    addPart(st, geoCyl(0.02, dist3(braceFrom, braceTo), st.segs.small), mul3(add3(braceFrom, braceTo), 0.5),
      orientY(norm3(sub3(braceTo, braceFrom))), 'steelSageLight', { source, layer: 'attachment' });
  }
  // cradle frame: front + rear cross beams and side cheek plates
  for (const z of [center[2] - 0.19, center[2] + 0.19]) {
    addPart(st, geoBox(1.1, 0.055, 0.07), [0, center[1] - 0.44, z], QUAT_IDENTITY, 'steelSageLight', { source, layer: 'attachment' });
  }
  for (const sx of [-1, 1]) {
    addPart(st, geoBox(0.03, 0.2, 0.4), [sx * 0.5, center[1] - 0.28, center[2]], QUAT_IDENTITY, 'steelSageLight', { source, layer: 'attachment' });
    addPart(st, geoCyl(0.014, 0.09, st.segs.small), [sx * 0.52, center[1] - 0.22, center[2]], orientY([1, 0, 0]), 'steelDark', { source, layer: 'attachment' });
  }
  // a low ring cradle holds the paper sample sphere
  addPart(st, geoTorus(0.205, 0.02, st.segs.torusR, st.segs.torusT), [0, center[1] - 0.305, center[2]], QUAT_IDENTITY, 'steelDark', { source, layer: 'attachment' });
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    addPart(st, geoBox(0.05, 0.1, 0.05), [Math.cos(ang) * 0.215, center[1] - 0.225, center[2] + Math.sin(ang) * 0.215], QUAT_IDENTITY, 'steelSageDark', { source, layer: 'attachment' });
  }
  addPart(st, geoSphere(0.27, st.segs.sphere), [0, center[1], center[2]], QUAT_IDENTITY, 'paper', { source, layer: 'sample' });
  // G02 ring on the cradle front beam
  addAnchor(st, 'ring', [0, center[1] - 0.42, center[2] + 0.2], [0, 0, 1], 0.075, { attachment: 'sample cradle ring' });
}

// Thin utility conduit strapped to a host member. Brackets are explicit
// attachment points, not scattered clutter.
function addConduit(st, opts, source) {
  const { points, r = 0.035, clamps = [] } = opts;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    addPart(st, geoCyl(r, dist3(a, b), st.segs.small), mul3(add3(a, b), 0.5), orientY(norm3(sub3(b, a))), 'steelSageLight', { source, layer: 'utility' });
  }
  for (const c of clamps) {
    const dir = norm3(sub3(c.to, c.at));
    addPart(st, geoCyl(0.055, dist3(c.at, c.to) + 0.02, st.segs.small), mul3(add3(c.at, c.to), 0.5), orientY(dir), 'steelSageDark', { source, layer: 'utility' });
    const ringNormal = Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : cross3(dir, [0, 1, 0]);
    addPart(st, geoTorus(r * 1.35, 0.012, st.segs.torusR, st.segs.torusT), c.at, orientZ(ringNormal), 'steelDark', { source, layer: 'utility' });
  }
}

function realizeAttachments(st) {
  for (const att of st.attachments) {
    const source = { kind: 'attachment', id: att.id };
    const o = att.opts;
    switch (att.type) {
      case 'pad':
        addConcretePad(st, att.id, o.position, o.size, o.height, source);
        break;
      case 'block': {
        const { position, size, material = 'concrete' } = o;
        addPart(st, geoBox(size[0], size[1], size[2]), add3(position, [0, size[1] / 2, 0]), QUAT_IDENTITY, material, { source, layer: 'foundation' });
        break;
      }
      case 'pier': {
        const { position, topY, w, d } = o;
        addPart(st, geoBox(w, topY, d), [position[0], topY / 2, position[1]], QUAT_IDENTITY, 'concrete', { source, layer: 'foundation' });
        // two formwork seams: construction evidence, not random weathering
        for (const f of [0.36, 0.68]) {
          addPart(st, geoBox(w * 1.012, 0.022, d * 1.012), [position[0], topY * f, position[1]], QUAT_IDENTITY, 'concreteDark', { source, layer: 'foundation' });
        }
        addPart(st, geoBox(w * 1.28, 0.12, d * 1.28), [position[0], 0.06, position[1]], QUAT_IDENTITY, 'concreteLight', { source, layer: 'foundation' });
        addPart(st, geoBox(w * 1.06, 0.035, d * 1.06), [position[0], topY + 0.017, position[1]], QUAT_IDENTITY, 'steelDark', { source, layer: 'foundation' });
        break;
      }
      case 'hostBlock': {
        const { position, size, cap = true, plinth = true } = o;
        addPart(st, geoBox(size[0], size[1], size[2]), [position[0], position[1] + size[1] / 2, position[2]], QUAT_IDENTITY, 'concrete', { source, layer: 'host', meta: { proxy: true } });
        if (plinth) addPart(st, geoBox(size[0] * 1.12, 0.1, size[2] * 1.12), [position[0], position[1] + 0.05, position[2]], QUAT_IDENTITY, 'concreteLight', { source, layer: 'host', meta: { proxy: true } });
        addPart(st, geoBox(size[0] * 1.008, 0.018, size[2] * 1.008), [position[0], position[1] + size[1] * 0.58, position[2]], QUAT_IDENTITY, 'concreteDark', { source, layer: 'host', meta: { proxy: true } });
        if (cap) addPart(st, geoBox(size[0] * 1.02, 0.16, size[2] * 1.02), [position[0], position[1] + size[1] - 0.06, position[2]], QUAT_IDENTITY, 'concreteLight', { source, layer: 'host', meta: { proxy: true } });
        break;
      }
      case 'deck':
        addGratingDeck(st, o, source);
        break;
      case 'railing':
        if (st.p.railing) addRailing(st, o.points, o.height ?? 0.95, source);
        break;
      case 'ladder':
        if (st.p.ladder) addLadder(st, o, source);
        break;
      case 'hoist':
        addHoist(st, o, source);
        break;
      case 'valve':
        addValve(st, o, source);
        break;
      case 'sampleCradle':
        if (st.p.bracket) addSampleCradle(st, o, source);
        break;
      case 'conduit':
        addConduit(st, o, source);
        break;
      case 'equipment': {
        const { position, size } = o;
        addPart(st, geoBox(size[0], size[1], size[2]), add3(position, [0, size[1] / 2, 0]), QUAT_IDENTITY, 'steelSageDark', { source, layer: 'attachment' });
        // louvre lines: three recessed strips on the front face
        for (let i = 0; i < 3; i++) {
          addPart(st, geoBox(size[0] * 0.72, 0.02, 0.012), add3(position, [0, size[1] * (0.28 + i * 0.2), size[2] / 2 + 0.001]), QUAT_IDENTITY, 'steelSageLight', { source, layer: 'attachment' });
        }
        addPart(st, geoCyl(size[0] * 0.16, 0.1, st.segs.small), add3(position, [size[0] * 0.28, size[1] + 0.05, 0]), QUAT_IDENTITY, 'steelSageLight', { source, layer: 'attachment' });
        break;
      }
      case 'counterweight': {
        const { position, size } = o;
        addPart(st, geoBox(size[0], size[1], size[2]), [position[0], position[1] + size[1] / 2, position[2]], QUAT_IDENTITY, 'concrete', { source, layer: 'foundation' });
        addPart(st, geoBox(size[0] * 0.9, 0.05, size[2] * 0.9), [position[0], position[1] + size[1] + 0.02, position[2]], QUAT_IDENTITY, 'concreteLight', { source, layer: 'foundation' });
        break;
      }
      default: throw new Error('unrealized attachment type ' + att.type);
    }
  }
}

// ============================================================================
// PRESET A — Pipe Assembly
// ============================================================================
function buildPipeAssembly(st) {
  const p = st.p;
  const rnd = mulberry32(hash32(0x2f6e8b13 ^ p.seed));
  const span = p.span;
  const pipeR = 0.30 * p.pipeScale;
  const run2R = pipeR * 0.8;
  const branchR = 0.17 * p.pipeScale;
  const baseY = 2.6;
  const x0 = -span * 0.56;
  const flangeX = x0 + 1.6 + rnd() * 0.35;
  const pier1X = x0 + 3.4;
  const teeX = x0 + 5.05;
  const pier2X = x0 + 6.5;
  const elbow = [x0 + span * 0.9, baseY + 0.1 + p.keyLift, p.keySway * 0.9];
  const hostB = [x0 + span * 1.08, 1.45, 1.9];
  const tPortal = 0.46;
  const portalNode = lerp3(elbow, hostB, tPortal);

  addNode(st, 'pipe.hostA', [x0, baseY, 0], 'host');
  addNode(st, 'pipe.flange', [flangeX, baseY, 0], 'frame');
  addNode(st, 'pipe.saddle1', [pier1X, baseY, 0], 'frame');
  addNode(st, 'pipe.tee', [teeX, baseY, 0], 'frame');
  addNode(st, 'pipe.saddle2', [pier2X, baseY, 0], 'frame');
  addNode(st, 'pipe.elbow', elbow, 'frame');
  addNode(st, 'pipe.portal', portalNode, 'frame');
  addNode(st, 'pipe.hostB', hostB, 'host');
  const branchTop = add3([teeX, baseY, 0], [0, 1.28, 0]);
  addNode(st, 'pipe.branch', branchTop, 'frame');

  addEdge(st, 'pipe.run.0', 'pipe.hostA', 'pipe.flange', 'pipe', { section: { shape: 'cylinder', r: pipeR }, meta: { line: 'host A to elbow' } });
  addEdge(st, 'pipe.run.1', 'pipe.flange', 'pipe.saddle1', 'pipe', { section: { shape: 'cylinder', r: pipeR } });
  addEdge(st, 'pipe.run.2', 'pipe.saddle1', 'pipe.tee', 'pipe', { section: { shape: 'cylinder', r: pipeR } });
  addEdge(st, 'pipe.run.3', 'pipe.tee', 'pipe.saddle2', 'pipe', { section: { shape: 'cylinder', r: pipeR } });
  addEdge(st, 'pipe.run.4', 'pipe.saddle2', 'pipe.elbow', 'pipe', { section: { shape: 'cylinder', r: pipeR }, meta: { line: 'rises/turns to key node' } });
  addEdge(st, 'pipe.run.5', 'pipe.elbow', 'pipe.portal', 'pipe', { section: { shape: 'cylinder', r: run2R } });
  addEdge(st, 'pipe.run.6', 'pipe.portal', 'pipe.hostB', 'pipe', { section: { shape: 'cylinder', r: run2R } });
  addEdge(st, 'pipe.branchEdge', 'pipe.tee', 'pipe.branch', 'pipe', { section: { shape: 'cylinder', r: branchR }, meta: { line: 'valved branch' } });

  // --- pipe joints ---
  const runDir0 = norm3(sub3(nodePos(st, 'pipe.flange'), nodePos(st, 'pipe.hostA')));
  const dirA = norm3(sub3(nodePos(st, 'pipe.saddle2'), nodePos(st, 'pipe.saddle1')));
  const inDir = norm3(sub3(elbow, nodePos(st, 'pipe.saddle2')));
  const outDir = norm3(sub3(hostB, elbow));
  addJoint(st, 'pipe.j.hostA', 'hostCollar', 'pipe.hostA', { axis: runDir0, r: pipeR, face: 'block A side face' });
  addJoint(st, 'pipe.j.flange', 'flange', 'pipe.flange', { axis: dirA, r: pipeR });
  addJoint(st, 'pipe.j.saddle1', 'saddle', 'pipe.saddle1', { axis: dirA, r: pipeR });
  addJoint(st, 'pipe.j.tee', 'tee', 'pipe.tee', { axis: dirA, branchDir: [0, 1, 0], r: pipeR, br: branchR });
  addJoint(st, 'pipe.j.saddle2', 'saddle', 'pipe.saddle2', { axis: dirA, r: pipeR });
  addJoint(st, 'pipe.j.elbow', 'elbowCoupling', 'pipe.elbow', { inDir, outDir, rIn: pipeR, rOut: run2R });
  const portalDir = norm3(sub3(hostB, portalNode));
  const beamY = portalNode[1] + pipeR * 1.9 + 0.5;
  addJoint(st, 'pipe.j.portal', 'hangerClamp', 'pipe.portal', { axis: portalDir, r: run2R, beamY });
  addJoint(st, 'pipe.j.hostB', 'hostCollar', 'pipe.hostB', { axis: norm3(sub3(nodePos(st, 'pipe.portal'), hostB)), r: run2R, face: 'block B top face' });
  addJoint(st, 'pipe.j.branch', 'blankFlange', 'pipe.branch', { axis: [0, 1, 0], r: branchR });

  // --- foundations: host blocks, pipe piers, portal feet ---
  addAttachment(st, 'pipe.a.hostA', 'hostBlock', {
    position: [x0 - 0.65, 0, 0], size: [1.3, 3.0 + rnd() * 0.25, 2.6], plinth: true, cap: rnd() > 0.35,
  });
  addAttachment(st, 'pipe.a.hostB', 'hostBlock', {
    position: [hostB[0] + 0.15, 0, 1.9], size: [1.2, 1.45, 1.5], plinth: true, cap: false,
  });
  const pierTop = baseY - pipeR - 0.155;
  addAttachment(st, 'pipe.a.corbel', 'block', { position: [x0 - 0.28, 0, 0], size: [0.55, 1.95, 0.86] });
  addAttachment(st, 'pipe.a.corbelCap', 'block', { position: [x0 - 0.28, 1.95, 0], size: [0.62, 0.16, 0.94], material: 'concreteLight' });
  addAttachment(st, 'pipe.a.pier1', 'pier', { position: [pier1X, 0], topY: pierTop, w: 0.62, d: 0.5 });
  addAttachment(st, 'pipe.a.pier2', 'pier', { position: [pier2X, 0], topY: pierTop, w: 0.62, d: 0.5 });

  // portal frame straddles the descending run and hangs the clamp
  const colZ = 1.12;
  const colAx = [portalNode[0], 0.26, portalNode[2] - colZ];
  const colBx = [portalNode[0], 0.26, portalNode[2] + colZ];
  const colAt = [portalNode[0], beamY, portalNode[2] - colZ];
  const colBt = [portalNode[0], beamY, portalNode[2] + colZ];
  addNode(st, 'pipe.pA', colAx, 'base');
  addNode(st, 'pipe.pB', colBx, 'base');
  addNode(st, 'pipe.pAt', colAt, 'frame');
  addNode(st, 'pipe.pBt', colBt, 'frame');
  addEdge(st, 'pipe.portal.colA', 'pipe.pA', 'pipe.pAt', 'column');
  addEdge(st, 'pipe.portal.colB', 'pipe.pB', 'pipe.pBt', 'column');
  addEdge(st, 'pipe.portal.beam', 'pipe.pAt', 'pipe.pBt', 'beam');
  addJoint(st, 'pipe.j.pA', 'basePlate', 'pipe.pA', {});
  addJoint(st, 'pipe.j.pB', 'basePlate', 'pipe.pB', {});
  addJoint(st, 'pipe.j.pAt', 'nodePlate', 'pipe.pAt', { plateScale: 0.62 });
  addJoint(st, 'pipe.j.pBt', 'nodePlate', 'pipe.pBt', { plateScale: 0.62 });
  addAttachment(st, 'pipe.a.padA', 'pad', { position: [portalNode[0], portalNode[2] - colZ], size: [1.05, 1.05], height: 0.26 });
  addAttachment(st, 'pipe.a.padB', 'pad', { position: [portalNode[0], portalNode[2] + colZ], size: [1.05, 1.05], height: 0.26 });

  // access walkway cantilevered off the portal, with railing and a ladder
  const walkY = Math.max(1.55, portalNode[1] - 0.42);
  const walkZ0 = portalNode[2] - colZ - 1.25;
  const walkZ1 = portalNode[2] - colZ + 0.05;
  const walkX0 = portalNode[0] - 0.62;
  const walkX1 = portalNode[0] + 0.62;
  addNode(st, 'pipe.wA', [walkX0 + 0.1, walkY, walkZ0 + 0.06], 'frame');
  addNode(st, 'pipe.wB', [walkX1 - 0.1, walkY, walkZ0 + 0.06], 'frame');
  addEdge(st, 'pipe.walk.armA', 'pipe.pA', 'pipe.wA', 'strut', { section: { shape: 'box', w: 0.08, d: 0.12 }, meta: { note: 'walkway outrigger' } });
  addEdge(st, 'pipe.walk.armB', 'pipe.pA', 'pipe.wB', 'strut', { section: { shape: 'box', w: 0.08, d: 0.12 } });
  addEdge(st, 'pipe.walk.brace', 'pipe.wB', 'pipe.pAt', 'brace', { section: { shape: 'cylinder', r: 0.026 } });
  addJoint(st, 'pipe.j.wA', 'nodePlate', 'pipe.wA', { plateScale: 0.5 });
  addJoint(st, 'pipe.j.wB', 'nodePlate', 'pipe.wB', { plateScale: 0.5 });
  if (p.platform) {
    const strips = [];
    const count = 7;
    for (let i = 0; i < count; i++) {
      const z = walkZ0 + 0.12 + (i / (count - 1)) * (walkZ1 - walkZ0 - 0.16);
      strips.push({ z, y: walkY + 0.02 });
    }
    addAttachment(st, 'pipe.a.walk', 'deck', { x0: walkX0, x1: walkX1, strips });
    addAttachment(st, 'pipe.a.walkRail', 'railing', {
      points: [
        [walkX0 + 0.04, walkY + 0.02, walkZ0 + 0.05],
        [walkX1 - 0.04, walkY + 0.02, walkZ0 + 0.05],
        [walkX1 - 0.04, walkY + 0.02, walkZ1 - 0.04],
      ],
      height: 0.95,
    });
  }
  addAttachment(st, 'pipe.a.portalLadder', 'ladder', {
    bottom: [walkX0 - 0.55, 0.03, walkZ0 + 0.55],
    top: [walkX0 - 0.55, walkY + 0.5, walkZ0 + 0.55],
    rungAxis: [0, 0, 1], normal: [-1, 0, 0], width: 0.42,
  });

  // valve + branch pipe
  addAttachment(st, 'pipe.a.valve', 'valve', { position: [teeX, baseY + 0.62, 0], axis: [0, 1, 0], r: branchR });

  // utility conduit strapped under the straight run, with a junction box
  const conduitY = baseY - pipeR - 0.13;
  const cx0 = x0 + 0.35;
  const cx1 = pier2X + 0.1;
  const conduitClamps = [];
  for (const f of [0.16, 0.48, 0.8]) {
    const x = cx0 + (cx1 - cx0) * f;
    conduitClamps.push({ at: [x, conduitY, 0], to: [x, baseY - pipeR, 0] });
  }
  addAttachment(st, 'pipe.a.conduit', 'conduit', {
    points: [[cx0, conduitY, 0], [cx1, conduitY, 0]],
    r: 0.034,
    clamps: conduitClamps,
  });
  addAttachment(st, 'pipe.a.junction', 'equipment', {
    position: [pier1X + 0.55, baseY - pipeR - 0.42, 0.22], size: [0.3, 0.26, 0.18],
  });

  // views: authored composition targets, distance resolved by the adapter
  st.views = {
    far: { target: [0.2, 2.2, 0.55], dir: [0.82, 0.2, 1.12], fov: 34 },
    near: { target: [flangeX + 0.12, baseY + 0.02, 0.05], dir: [1.15, 0.24, 0.85], fov: 40, distance: 2.1 },
    context: { target: [0.1, 2.0, 0.4], dir: [0.88, 0.11, 1.2], fov: 32 },
  };
}

// ============================================================================
// PRESET B — Lattice Tower
// ============================================================================
function buildLatticeTower(st) {
  const p = st.p;
  const rnd = mulberry32(hash32(0x51ed2701 ^ p.seed));
  const levels = p.levels;
  const baseW = p.span * 0.36;
  const half0 = baseW / 2;
  const padH = 0.26;
  const bayH = p.bayHeight;
  const heights = [padH];
  for (let i = 0; i < levels; i++) {
    const bh = i === levels - 1 ? bayH * 0.78 : bayH;
    heights.push(heights[i] + bh);
  }
  const topY = heights[levels];
  // Splayed base: the lowest bay is noticeably wider than the shaft and the
  // prism tapers towards the top, so the far silhouette is not a rectangular
  // prism. Interpolated half-width is used for every derived attachment.
  const splayAt = (i) => 1.2 - 0.34 * Math.pow(i / levels, 0.85);
  const halfAt = (i) => half0 * splayAt(i);
  const halfAtY = (y) => {
    for (let i = 1; i <= levels; i++) {
      if (y <= heights[i] || i === levels) {
        const t = Math.max(0, Math.min(1, (y - heights[i - 1]) / (heights[i] - heights[i - 1])));
        return halfAt(i - 1) + (halfAt(i) - halfAt(i - 1)) * t;
      }
    }
    return halfAt(levels);
  };
  const corner = (i, c) => {
    const s = [[-1, -1], [1, -1], [1, 1], [-1, 1]][c];
    return [s[0] * halfAt(i), heights[i], s[1] * halfAt(i)];
  };
  const nid = (i, c) => `tower.L${i}.C${c}`;
  for (let i = 0; i <= levels; i++) for (let c = 0; c < 4; c++) {
    addNode(st, nid(i, c), corner(i, c), i === 0 ? 'base' : 'frame', { level: i, corner: c });
  }
  for (let i = 0; i < levels; i++) for (let c = 0; c < 4; c++) {
    addEdge(st, `tower.leg.${i}.${c}`, nid(i, c), nid(i + 1, c), 'leg', { meta: { bay: i } });
  }
  for (let i = 0; i <= levels; i++) for (let c = 0; c < 4; c++) {
    addEdge(st, `tower.h.${i}.${c}`, nid(i, c), nid(i, (c + 1) % 4), 'beam', { meta: { floor: i } });
  }
  // 3 faces carry X-bracing; one face uses alternating single rods (authored
  // asymmetry); the seed decides which. The ladder face is x- (c: 3->0).
  const faces = [[0, 1], [1, 2], [2, 3], [3, 0]];
  const singleFace = 2 + (hash32(p.seed ^ 0x7ac1) % 2);
  for (let i = 0; i < levels; i++) for (let f = 0; f < 4; f++) {
    const [ca, cb] = faces[f];
    const loA = nid(i, ca), loB = nid(i, cb), hiA = nid(i + 1, ca), hiB = nid(i + 1, cb);
    if (f === singleFace) {
      if (i % 2 === 0) addEdge(st, `tower.brace.${i}.${f}a`, loA, hiB, 'brace');
      else addEdge(st, `tower.brace.${i}.${f}a`, loB, hiA, 'brace');
    } else {
      addEdge(st, `tower.brace.${i}.${f}a`, loA, hiB, 'brace');
      addEdge(st, `tower.brace.${i}.${f}b`, loB, hiA, 'brace');
    }
  }
  // pad under the four feet
  addAttachment(st, 'tower.a.pad', 'pad', { position: [0, 0], size: [halfAt(0) * 2 + 1.3, halfAt(0) * 2 + 1.1], height: padH });
  // joints: base plates, gussets at every frame node, a splice ring halfway up
  for (let c = 0; c < 4; c++) addJoint(st, `tower.j.base.${c}`, 'basePlate', nid(0, c), {});
  const spliceLevel = Math.min(levels - 1, Math.max(1, Math.round(levels * 0.5)));
  for (let i = 1; i <= levels; i++) for (let c = 0; c < 4; c++) {
    if (i === spliceLevel) addJoint(st, `tower.j.node.${i}.${c}`, 'nodeSplice', nid(i, c), {});
    else addJoint(st, `tower.j.node.${i}.${c}`, 'nodePlate', nid(i, c), {});
  }
  // four top corners carry G02 eye lugs; the seed orders which pair is heavier
  const heavyPair = hash32(p.seed ^ 0x1d2b) % 2 === 0 ? [1, 3] : [0, 2];
  for (let c = 0; c < 4; c++) {
    const pos = corner(levels, c);
    const out = norm3([pos[0], 0, pos[2]]);
    addJoint(st, `tower.j.lug.${c}`, 'eyeLug', nid(levels, c), { normal: out, scale: heavyPair.includes(c) ? 1.25 : 1.0 });
  }
  // top platform + railing + ladder
  const topHalf = halfAt(levels) - 0.12;
  const deckY = topY + 0.11;
  if (p.platform) {
    const strips = [];
    const count = Math.max(7, Math.round((topHalf * 2) / 0.17));
    for (let i = 0; i < count; i++) {
      const z = -topHalf + (i / (count - 1)) * topHalf * 2;
      strips.push({ z, y: deckY });
    }
    addAttachment(st, 'tower.a.deck', 'deck', { x0: -topHalf, x1: topHalf, strips });
    const railY = deckY + 0.02;
    addAttachment(st, 'tower.a.equip', 'equipment', {
      position: [-topHalf * 0.55, deckY + 0.016, -topHalf * 0.5], size: [0.56, 0.42, 0.4],
    });
    addAttachment(st, 'tower.a.railA', 'railing', {
      points: [[topHalf, railY, -topHalf], [topHalf, railY, topHalf], [-topHalf, railY, topHalf]],
      height: 0.95,
    });
    addAttachment(st, 'tower.a.railB', 'railing', {
      points: [[-topHalf, railY, -topHalf], [-topHalf, railY, -topHalf * 0.35]],
      height: 0.95,
    });
    addAttachment(st, 'tower.a.railC', 'railing', {
      points: [[-topHalf, railY, topHalf * 0.35], [-topHalf, railY, topHalf]],
      height: 0.95,
    });
  }
  addAttachment(st, 'tower.a.ladder', 'ladder', {
    bottom: [-(halfAt(levels) + 0.26), 0.04, 0],
    top: [-(halfAt(levels) + 0.26), topY + 0.62, 0],
    rungAxis: [0, 0, 1], normal: [-1, 0, 0], width: 0.46,
  });
  // the spool pipe the tower actually shelters: brackets off the legs
  const pipeR = 0.2 * p.pipeScale;
  const pipeY = heights[1] - 0.52;
  const halfY = halfAtY(pipeY);
  const pipeX = halfY + 0.44;
  const zEnd = halfY + 1.0;
  addNode(st, 'tower.pipe.0', [pipeX, pipeY, -zEnd], 'frame');
  addNode(st, 'tower.pipe.1', [pipeX, pipeY, -halfY], 'frame');
  addNode(st, 'tower.pipe.m', [pipeX, pipeY, 0], 'frame');
  addNode(st, 'tower.pipe.2', [pipeX, pipeY, halfY], 'frame');
  addNode(st, 'tower.pipe.3', [pipeX, pipeY, zEnd], 'frame');
  addEdge(st, 'tower.pipe.e0', 'tower.pipe.0', 'tower.pipe.1', 'pipe', { section: { shape: 'cylinder', r: pipeR } });
  addEdge(st, 'tower.pipe.e1', 'tower.pipe.1', 'tower.pipe.m', 'pipe', { section: { shape: 'cylinder', r: pipeR } });
  addEdge(st, 'tower.pipe.e2', 'tower.pipe.m', 'tower.pipe.2', 'pipe', { section: { shape: 'cylinder', r: pipeR } });
  addEdge(st, 'tower.pipe.e3', 'tower.pipe.2', 'tower.pipe.3', 'pipe', { section: { shape: 'cylinder', r: pipeR } });
  addJoint(st, 'tower.j.pipeB0', 'pipeBracket', 'tower.pipe.1', {
    pipeAxis: [0, 0, 1], r: pipeR, legPoint: [halfY, pipeY, -halfY],
  });
  addJoint(st, 'tower.j.pipeB1', 'pipeBracket', 'tower.pipe.2', {
    pipeAxis: [0, 0, 1], r: pipeR, legPoint: [halfY, pipeY, halfY],
  });
  addJoint(st, 'tower.j.pipeM', 'coupling', 'tower.pipe.m', { axis: [0, 0, 1], rIn: pipeR, rOut: pipeR });
  addJoint(st, 'tower.j.pipeE0', 'blankFlange', 'tower.pipe.0', { axis: [0, 0, -1], r: pipeR });
  addJoint(st, 'tower.j.pipeE3', 'blankFlange', 'tower.pipe.3', { axis: [0, 0, 1], r: pipeR });
  // Attached pipe-support rack: a secondary frame on one side of the tower
  // that carries both spool-pipe ends and breaks the shaft silhouette.
  const rackZ = zEnd + 0.62;
  const rackTopY = pipeY + 0.74;
  addNode(st, 'tower.rack.baseL', [pipeX, padH, -rackZ], 'base');
  addNode(st, 'tower.rack.baseR', [pipeX, padH, rackZ], 'base');
  addNode(st, 'tower.rack.topL', [pipeX, rackTopY, -rackZ], 'frame');
  addNode(st, 'tower.rack.topR', [pipeX, rackTopY, rackZ], 'frame');
  addEdge(st, 'tower.rack.postL', 'tower.rack.baseL', 'tower.rack.topL', 'column', { section: { shape: 'box', w: 0.12 * p.memberScale, d: 0.12 * p.memberScale }, meta: { note: 'pipe rack post' } });
  addEdge(st, 'tower.rack.postR', 'tower.rack.baseR', 'tower.rack.topR', 'column', { section: { shape: 'box', w: 0.12 * p.memberScale, d: 0.12 * p.memberScale } });
  addEdge(st, 'tower.rack.beam', 'tower.rack.topL', 'tower.rack.topR', 'beam', { section: { shape: 'box', w: 0.1 * p.memberScale, d: 0.16 * p.memberScale }, meta: { note: 'rack head beam' } });
  addEdge(st, 'tower.rack.brace', 'tower.rack.baseL', 'tower.rack.topR', 'brace');
  addEdge(st, 'tower.rack.tieL', nid(levels - 2, 1), 'tower.rack.topL', 'brace', { section: { shape: 'cylinder', r: 0.032 * p.memberScale }, meta: { note: 'rack tie back to shaft' } });
  addEdge(st, 'tower.rack.tieR', nid(levels - 2, 2), 'tower.rack.topR', 'brace', { section: { shape: 'cylinder', r: 0.032 * p.memberScale } });
  for (const s of ['L', 'R']) {
    addJoint(st, `tower.j.rackBase${s}`, 'basePlate', `tower.rack.base${s}`, {});
    addJoint(st, `tower.j.rackTop${s}`, 'nodePlate', `tower.rack.top${s}`, { plateScale: 0.55 });
    addAttachment(st, `tower.a.rackPad${s}`, 'pad', { position: [pipeX, s === 'L' ? -rackZ : rackZ], size: [0.8, 0.8], height: padH });
  }
  addJoint(st, 'tower.j.rackHang0', 'hangerClamp', 'tower.pipe.0', { axis: [0, 0, 1], r: pipeR, beamY: rackTopY });
  addJoint(st, 'tower.j.rackHang3', 'hangerClamp', 'tower.pipe.3', { axis: [0, 0, 1], r: pipeR, beamY: rackTopY });
  // utility conduit strapped to one lower leg, ending in a junction box
  const cX = half0 * 1.2 + 0.17;
  const cZ = -half0 * 1.2;
  const cTopY = heights[1] - 0.15;
  addAttachment(st, 'tower.a.conduit', 'conduit', {
    points: [[cX, 0.4, cZ], [cX, cTopY, cZ]],
    r: 0.03,
    clamps: [0.25, 0.55, 0.85].map((f) => {
      const y = 0.4 + (cTopY - 0.4) * f;
      return { at: [cX, y, cZ], to: [halfAtY(y), y, cZ] };
    }),
  });
  addAttachment(st, 'tower.a.conduitBox', 'equipment', {
    position: [cX - 0.18, cTopY + 0.04, cZ + 0.02], size: [0.22, 0.2, 0.16],
  });
  // hoist arm cantilevered from the top corner, keyed by keySway / keyLift
  const armBase = corner(levels, 1);
  const armLen = 1.5 + p.span * 0.045;
  const armTip = [armBase[0] + armLen, topY + 0.16 + p.keyLift, armBase[2] + p.keySway * 0.85];
  addNode(st, 'tower.arm.tip', armTip, 'frame');
  addEdge(st, 'tower.arm.beam', nid(levels, 1), 'tower.arm.tip', 'arm', { meta: { note: 'hoist arm' } });
  addEdge(st, 'tower.arm.tie', nid(levels - 1, 1), 'tower.arm.tip', 'brace', { section: { shape: 'cylinder', r: 0.036 } });
  addJoint(st, 'tower.j.armTip', 'nodePlate', 'tower.arm.tip', { plateScale: 0.58 });
  addJoint(st, 'tower.j.armEye', 'eyeLug', 'tower.arm.tip', { normal: norm3([armTip[0], 0, armTip[2]]), scale: 1.35 });
  addAttachment(st, 'tower.a.hoist', 'hoist', { position: add3(armTip, [-0.42, -0.03, 0]), armDir: [1, 0, 0] });

  st.views = {
    far: { target: [0, topY * 0.5, 0], dir: [1.0, 0.24, 1.34], fov: 34 },
    near: { target: [pipeX - 0.1, pipeY - 0.04, zEnd - 0.05], dir: [0.95, 0.2, 1.0], fov: 40, distance: 2.2 },
    context: { target: [0, topY * 0.42, -0.4], dir: [1.12, 0.13, 1.42], fov: 32 },
  };
}

// ============================================================================
// PRESET C — Cantilever Platform
// ============================================================================
function buildCantileverPlatform(st) {
  const p = st.p;
  const rnd = mulberry32(hash32(0x63b1a7c5 ^ p.seed));
  const reach = p.span * 0.42;
  const padTop = 0.22;
  const apexY = 2.85;
  const apexZ = -1.1;
  const tipY = 2.62 + p.keyLift;
  const tipZ = reach;
  const tipX = 1.45 + p.keySway;
  const midZ = 1.2;
  const yAtZ = (z) => apexY + (tipY - apexY) * ((z - apexZ) / (tipZ - apexZ));
  const midY = yAtZ(midZ);
  const beamSec = { shape: 'box', w: 0.14 * p.memberScale, d: 0.38 * p.memberScale };
  const node = (id, pos, kind = 'frame') => addNode(st, id, pos, kind);

  // A-frames: two raking columns per side carry the cantilever root
  for (const side of [-1, 1]) {
    const tag = side < 0 ? 'L' : 'R';
    node(`plat.foot.${tag}.front`, [side * 1.65, padTop, -2.0], 'base');
    node(`plat.foot.${tag}.rear`, [side * 1.65, padTop, -0.15], 'base');
    node(`plat.apex.${tag}`, [side * 1.6, apexY, apexZ]);
    node(`plat.mid.${tag}`, [side * 1.55, midY, midZ]);
    node(`plat.tip.${tag}`, [side * tipX, tipY, tipZ]);
    addEdge(st, `plat.col.${tag}.front`, `plat.foot.${tag}.front`, `plat.apex.${tag}`, 'column');
    addEdge(st, `plat.col.${tag}.rear`, `plat.foot.${tag}.rear`, `plat.apex.${tag}`, 'column');
    addEdge(st, `plat.beam.${tag}.root`, `plat.apex.${tag}`, `plat.mid.${tag}`, 'beam', { section: beamSec, meta: { note: 'cantilever main beam' } });
    addEdge(st, `plat.beam.${tag}.tip`, `plat.mid.${tag}`, `plat.tip.${tag}`, 'beam', { section: beamSec });
    // compression strut from the front plinth to the beam underside node
    node(`plat.plinth.${tag}`, [side * 1.15, 0.58, 0.75]);
    addEdge(st, `plat.strut.${tag}`, `plat.plinth.${tag}`, `plat.mid.${tag}`, 'strut');
    // tension rods from the tips back to the mast tops
    node(`plat.mast.foot.${tag}`, [side * 1.65, padTop, -2.2], 'base');
    node(`plat.mast.top.${tag}`, [side * 1.65, 4.05, -2.05]);
    addEdge(st, `plat.mast.${tag}`, `plat.mast.foot.${tag}`, `plat.mast.top.${tag}`, 'mast');
    addEdge(st, `plat.rod.${tag}`, `plat.tip.${tag}`, `plat.mast.top.${tag}`, 'rod', { meta: { note: 'tension tie rod' } });
    // backstay from mast top to a ground anchorage
    node(`plat.anchor.${tag}`, [side * 1.65, 0.16, -3.1]);
    addEdge(st, `plat.backstay.${tag}`, `plat.mast.top.${tag}`, `plat.anchor.${tag}`, 'rod', { section: { shape: 'cylinder', r: 0.018 }, meta: { note: 'backstay' } });
    // joints
    addJoint(st, `plat.j.foot.${tag}.front`, 'basePlate', `plat.foot.${tag}.front`, {});
    addJoint(st, `plat.j.foot.${tag}.rear`, 'basePlate', `plat.foot.${tag}.rear`, {});
    addJoint(st, `plat.j.mastbase.${tag}`, 'basePlate', `plat.mast.foot.${tag}`, {});
    addJoint(st, `plat.j.anchor.${tag}`, 'basePlate', `plat.anchor.${tag}`, {});
    addJoint(st, `plat.j.apex.${tag}`, 'gusset', `plat.apex.${tag}`, {});
    addJoint(st, `plat.j.mid.${tag}`, 'gusset', `plat.mid.${tag}`, {});
    addJoint(st, `plat.j.tip.${tag}`, 'gusset', `plat.tip.${tag}`, { anchorNormal: [side * 0.25, 0.2, 1] });
    addJoint(st, `plat.j.strutbase.${tag}`, 'clevis', `plat.plinth.${tag}`, { pinAxis: [1, 0, 0], scale: 1.15 });
    addJoint(st, `plat.j.mastcap.${tag}`, 'mastCap', `plat.mast.top.${tag}`, {});
    addJoint(st, `plat.j.mastlug.${tag}`, 'eyeLug', `plat.mast.top.${tag}`, { normal: [0, 0, 1], scale: 1.2 });
    // concrete plinths under the strut feet
    addAttachment(st, `plat.a.plinth.${tag}`, 'pad', { position: [side * 1.15, 0.75], size: [0.8, 0.8], height: 0.58 });
    addAttachment(st, `plat.a.feet.${tag}`, 'pad', { position: [side * 1.65, -2.0], size: [0.95, 0.95], height: padTop });
    addAttachment(st, `plat.a.feet.${tag}2`, 'pad', { position: [side * 1.65, -0.15], size: [0.95, 0.95], height: padTop });
    addAttachment(st, `plat.a.mastpad.${tag}`, 'pad', { position: [side * 1.65, -2.2], size: [0.85, 0.85], height: padTop });
    addAttachment(st, `plat.a.anchorpad.${tag}`, 'pad', { position: [side * 1.65, -3.1], size: [0.7, 0.7], height: 0.16 });
  }
  // deck: grating strips following the (possibly tilted) beam line
  const deckZ0 = -0.55;
  const deckZ1 = tipZ - 0.12;
  const deckYAt = (z) => yAtZ(z) + 0.21;
  const deckX = 1.38;
  if (p.platform) {
    const strips = [];
    const count = Math.max(9, Math.round((deckZ1 - deckZ0) / 0.15));
    for (let i = 0; i < count; i++) {
      const z = deckZ0 + (i / (count - 1)) * (deckZ1 - deckZ0);
      strips.push({ z, y: deckYAt(z) });
    }
    addAttachment(st, 'plat.a.deck', 'deck', { x0: -deckX, x1: deckX, strips });
    if (p.railing) {
      addAttachment(st, 'plat.a.railL', 'railing', {
        points: [[-deckX, deckYAt(deckZ0) + 0.02, deckZ0], [-deckX, deckYAt(deckZ1) + 0.02, deckZ1]],
        height: 0.95,
      });
      addAttachment(st, 'plat.a.railR', 'railing', {
        points: [[deckX, deckYAt(deckZ0) + 0.02, deckZ0], [deckX, deckYAt(deckZ1) + 0.02, deckZ1]],
        height: 0.95,
      });
      addAttachment(st, 'plat.a.railF', 'railing', {
        points: [[-deckX, deckYAt(deckZ1) + 0.02, deckZ1], [deckX, deckYAt(deckZ1) + 0.02, deckZ1]],
        height: 0.95,
      });
    }
  }
  // access ladder, side chosen by the seed
  const ladderSide = rnd() < 0.5 ? -1 : 1;
  addAttachment(st, 'plat.a.ladder', 'ladder', {
    bottom: [ladderSide * (tipX + 0.34), 0.04, 1.6],
    top: [ladderSide * (tipX + 0.34), deckYAt(1.6) + 0.58, 1.6],
    rungAxis: [0, 0, 1], normal: [ladderSide, 0, 0], width: 0.46,
  });
  // sample cradle on the cantilever tip
  if (p.bracket) {
    addAttachment(st, 'plat.a.cradle', 'sampleCradle', {
      center: [0, deckYAt(deckZ1) + 0.46, tipZ + 0.42],
      deckFront: deckZ1,
      deckY: deckYAt(deckZ1),
    });
  }
  // counterweight tied back under the A-frames
  addAttachment(st, 'plat.a.counter', 'counterweight', { position: [0, 0, -2.45], size: [1.4, 0.55, 0.8] });
  addEdge(st, 'plat.counter.rodL', 'plat.foot.L.rear', 'plat.mast.foot.L', 'rod', { section: { shape: 'cylinder', r: 0.02 } });
  addEdge(st, 'plat.counter.rodR', 'plat.foot.R.rear', 'plat.mast.foot.R', 'rod', { section: { shape: 'cylinder', r: 0.02 } });

  st.views = {
    far: { target: [0, 2.2, reach * 0.2], dir: [1.52, 0.22, 0.52], fov: 34 },
    near: { target: [tipX * 0.92, tipY + 0.12, tipZ - 0.12], dir: [0.95, 0.22, 1.05], fov: 40, distance: 2.2 },
    context: { target: [0, 2.15, reach * 0.3], dir: [1.4, 0.12, 0.9], fov: 32 },
  };
}

// ------------------------------------------------------------- finalize ------
function computeBounds(parts) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) {
    const he = localHalfExtents(part.geometry);
    const q = part.quaternion;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const local = [sx * he[0], sy * he[1], sz * he[2]];
      const w = rotate(q, local);
      for (let d = 0; d < 3; d++) {
        const v = part.position[d] + w[d];
        if (v < min[d]) min[d] = v;
        if (v > max[d]) max[d] = v;
      }
    }
  }
  for (let d = 0; d < 3; d++) {
    if (!Number.isFinite(min[d]) || !Number.isFinite(max[d])) throw new Error('non-finite bounds');
    if (min[d] > max[d]) throw new Error('inverted bounds');
    min[d] = r6(min[d]);
    max[d] = r6(max[d]);
  }
  return { min, max };
}

function finalizeAnchors(st, bounds) {
  const seen = new Set();
  const tol = 0.02;
  for (const a of st.anchors) {
    if (seen.has(a.id)) throw new Error('duplicate anchor id ' + a.id);
    seen.add(a.id);
    if (!a.position.every(Number.isFinite) || !a.normal.every(Number.isFinite)) throw new Error('non-finite anchor ' + a.id);
    const nl = len3(a.normal);
    if (Math.abs(nl - 1) > 1e-3) throw new Error('anchor normal not unit length: ' + a.id);
    for (let d = 0; d < 3; d++) {
      if (a.position[d] < bounds.min[d] - tol || a.position[d] > bounds.max[d] + tol) {
        throw new Error('anchor ' + a.id + ' outside bounds on axis ' + d);
      }
    }
    if (a.radius !== null && (!Number.isFinite(a.radius) || a.radius <= 0)) throw new Error('invalid anchor radius ' + a.id);
  }
  if (st.anchors.length > LIMITS.maxAnchors) throw new RangeError('anchor budget exceeded');
  st.anchors.sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
}

function computeStats(st, bounds) {
  let triangles = 0;
  let vertices = 0;
  const geoKeys = new Set();
  const instancedGroups = new Map();
  let instanceCount = 0;
  const byMaterial = {};
  for (const part of st.parts) {
    triangles += trianglesOf(part.geometry);
    vertices += verticesOf(part.geometry);
    const key = geometryKey(part.geometry);
    geoKeys.add(key);
    byMaterial[part.material] = (byMaterial[part.material] || 0) + 1;
    if (part.instanced) {
      instanceCount++;
      const gk = key + '|' + part.material;
      instancedGroups.set(gk, (instancedGroups.get(gk) || 0) + 1);
    }
  }
  const batches = instancedGroups.size;
  const uniqueParts = st.parts.length - instanceCount;
  const byRole = {};
  for (const e of st.edges) byRole[e.role] = (byRole[e.role] || 0) + 1;
  return {
    nodes: st.nodes.length,
    edges: st.edges.length,
    joints: st.joints.length,
    attachments: st.attachments.length,
    parts: st.parts.length,
    instances: instanceCount,
    batches,
    uniqueGeometries: geoKeys.size,
    drawCallsEstimate: uniqueParts + batches,
    triangles,
    vertices,
    anchors: st.anchors.length,
    byMaterial,
    byRole,
    boundsSize: [r6(bounds.max[0] - bounds.min[0]), r6(bounds.max[1] - bounds.min[1]), r6(bounds.max[2] - bounds.min[2])],
    budget: {
      maxParts: LIMITS.maxParts,
      maxTriangles: LIMITS.maxTriangles,
      partsOk: st.parts.length <= LIMITS.maxParts,
      trianglesOk: triangles <= LIMITS.maxTriangles,
    },
  };
}

function assertBudget(stats, st) {
  if (stats.parts > LIMITS.maxParts) throw new RangeError('part budget exceeded: ' + stats.parts + ' > ' + LIMITS.maxParts);
  if (stats.triangles > LIMITS.maxTriangles) throw new RangeError('triangle budget exceeded: ' + stats.triangles + ' > ' + LIMITS.maxTriangles);
  if (stats.nodes > 2000) throw new RangeError('node budget exceeded');
}

// ------------------------------------------------------------- public API ----
export function generateAssembly(options = {}) {
  const p = normalizeOptions(options);
  const st = createState(p);
  switch (p.preset) {
    case 'pipe-assembly': buildPipeAssembly(st); break;
    case 'lattice-tower': buildLatticeTower(st); break;
    case 'cantilever-platform': buildCantileverPlatform(st); break;
    default: throw new RangeError('unknown preset: ' + p.preset);
  }
  realizeMembers(st);
  realizeJoints(st);
  realizeAttachments(st);
  const bounds = computeBounds(st.parts);
  finalizeAnchors(st, bounds);
  const stats = computeStats(st, bounds);
  assertBudget(stats, st);
  return {
    version: KERNEL_VERSION,
    kernel: 'toolkit/assembly',
    preset: p.preset,
    presetLabel: PRESET_LABELS[p.preset],
    seed: p.seed,
    params: p,
    materials: MATERIALS,
    graph: { nodes: st.nodes, edges: st.edges, joints: st.joints, attachments: st.attachments },
    parts: st.parts,
    anchors: st.anchors,
    bounds,
    views: st.views,
    stats,
    notes: [
      'Graph-driven study construction; joints and members are derived from connection topology.',
      'host blocks in pipe-assembly are simplified research host proxies, not G01 output.',
      'No structural analysis is performed. Anchors and members are study constructions, not engineering capacities.',
    ],
  };
}

// Standard anchor export for G02 / other generators: plain JSON-safe values.
export function exportAnchors(result) {
  if (!result || !Array.isArray(result.anchors)) throw new TypeError('result must come from generateAssembly()');
  return result.anchors.map((a) => ({
    id: a.id,
    kind: a.kind,
    position: a.position.slice(),
    normal: a.normal.slice(),
    radius: a.radius,
    meta: { ...a.meta },
  }));
}

// Cheap structural validation for consumers/tests. Returns {ok, errors}.
export function validateAssembly(result) {
  const errors = [];
  const push = (m) => { if (errors.length < 40) errors.push(m); };
  if (!result || typeof result !== 'object') return { ok: false, errors: ['result is not an object'] };
  if (result.version !== KERNEL_VERSION) push('unexpected version');
  if (!PRESETS[result.preset]) push('unknown preset');
  const g = result.graph || {};
  const nodes = g.nodes || [], edges = g.edges || [], joints = g.joints || [], attachments = g.attachments || [];
  const nodeIds = new Set();
  for (const n of nodes) {
    if (nodeIds.has(n.id)) push('duplicate node ' + n.id);
    nodeIds.add(n.id);
    if (!isVec3(n.position)) push('bad node position ' + n.id);
  }
  const edgeIds = new Set();
  for (const e of edges) {
    if (edgeIds.has(e.id)) push('duplicate edge ' + e.id);
    edgeIds.add(e.id);
    if (!nodeIds.has(e.a) || !nodeIds.has(e.b)) push('edge references missing node: ' + e.id);
    if (e.length !== undefined && (!Number.isFinite(e.length) || e.length <= 1e-4)) push('zero length edge ' + e.id);
  }
  const jointIds = new Set();
  for (const j of joints) {
    if (jointIds.has(j.id)) push('duplicate joint ' + j.id);
    jointIds.add(j.id);
    if (!nodeIds.has(j.node)) push('joint references missing node: ' + j.id);
  }
  const attIds = new Set();
  for (const a of attachments) {
    if (attIds.has(a.id)) push('duplicate attachment ' + a.id);
    attIds.add(a.id);
  }
  const partIds = new Set();
  for (const part of result.parts || []) {
    if (partIds.has(part.id)) push('duplicate part ' + part.id);
    partIds.add(part.id);
    if (!MATERIALS[part.material]) push('part material missing: ' + part.id);
    if (!isVec3(part.position)) push('part position invalid: ' + part.id);
    const quatOk = Array.isArray(part.quaternion) && part.quaternion.length === 4 && part.quaternion.every(Number.isFinite);
    if (!quatOk) push('part quaternion invalid: ' + part.id);
    else if (Math.abs(Math.hypot(part.quaternion[0], part.quaternion[1], part.quaternion[2], part.quaternion[3]) - 1) > 1e-3) push('part quaternion not unit: ' + part.id);
    try { trianglesOf(part.geometry); } catch { push('part geometry invalid: ' + part.id); }
  }
  const b = result.bounds;
  if (!b || !isVec3(b.min) || !isVec3(b.max)) push('invalid bounds');
  else for (let d = 0; d < 3; d++) if (b.min[d] > b.max[d]) push('inverted bounds axis ' + d);
  const anchorIds = new Set();
  for (const a of result.anchors || []) {
    if (anchorIds.has(a.id)) push('duplicate anchor ' + a.id);
    anchorIds.add(a.id);
    if (!ANCHOR_KINDS.includes(a.kind)) push('bad anchor kind ' + a.id);
    if (!isVec3(a.position) || !isVec3(a.normal)) push('bad anchor vectors ' + a.id);
    else if (Math.abs(len3(a.normal) - 1) > 1e-3) push('anchor normal not unit ' + a.id);
    else if (b && isVec3(b.min) && isVec3(b.max)) {
      for (let d = 0; d < 3; d++) if (a.position[d] < b.min[d] - 0.02 || a.position[d] > b.max[d] + 0.02) push('anchor outside bounds ' + a.id);
    }
    if (!['node', 'ring', 'clamp', 'edge', 'surface'].includes(a.kind)) push('anchor kind invalid ' + a.id);
  }
  if (result.stats && result.stats.parts !== (result.parts || []).length) push('stats.parts mismatch');
  if (result.stats && !result.stats.budget?.partsOk) push('part budget exceeded');
  if (result.stats && !result.stats.budget?.trianglesOk) push('triangle budget exceeded');
  return { ok: errors.length === 0, errors };
}
