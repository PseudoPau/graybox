// Graybox G05 — Pressure / constrained membrane toolkit, kernel v0.1.0.
//
// Dependency-free geometry kernel: no THREE, no DOM, no GPU, no global mutable
// state. It turns *conditions* into a membrane form:
//
//   geometric inflation   -> a target envelope volume, solved by bisection on a
//                            scalar amplitude (NOT gas pressure, NOT a physical
//                            membrane solve; see README);
//   quilt / segment seams -> parameter-space grooves, welts and stitch geometry;
//   clamp boundaries      -> vertices pinned to fixed rings / collar bands;
//   rigid contact         -> plane / press-plate / sphere constraints resolved by
//                            projection + a bounded shoulder-smoothing pass;
//   closed volume         -> manifold-edge, orientation and positive-volume checks
//                            are reported in `stats`, not silently assumed.
//
// Output is plain data (typed arrays + descriptors). The study adapter owns
// BufferGeometry/material/shadow construction and disposal.
//
// Presets:
//   cushion  — lashed quilted closed air cushion pressed by a rigid ladder frame
//   membrane — closed membrane bag clamped in a rust ring, indented by a rigid ball
//   capsule  — large segmented shell with an open mouth, pinned rust collars, floor contact

export const KERNEL_VERSION = '0.1.0';

// ---------------------------------------------------------------------------
// Deterministic helpers. No Math.random(); variability comes only from an
// explicit seed through this integer hash.
// ---------------------------------------------------------------------------

function hash(seed, x, y = 0) {
  let n = (seed ^ Math.imul(x | 0, 0x9e3779b1) ^ Math.imul(y | 0, 0x85ebca6b)) | 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

const TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

function superellipseDirection(px, pz, exponent) {
  // Bijective square [-1,1]^2 -> superellipse |x|^n + |z|^n = 1 mapping.
  const m = Math.max(Math.abs(px), Math.abs(pz));
  if (m < 1e-12) return [0, 0];
  const dx = px / m, dz = pz / m;
  const norm = Math.pow(Math.pow(Math.abs(dx), exponent) + Math.pow(Math.abs(dz), exponent), 1 / exponent);
  return [(dx / norm) * m, (dz / norm) * m];
}

// ---------------------------------------------------------------------------
// Parameter contract.
// ---------------------------------------------------------------------------

const COMMON_DEFAULTS = Object.freeze({
  preset: 'cushion',
  seed: 812,
  inflation: 0.6,   // 0..1 geometric inflation amount, expressed as a target envelope volume fraction
  contact: 0.35,    // 0..1 rigid constraint penetration in study units (not pressure)
  seamDepth: 0.6,   // 0..1 seam groove / pleat / crease strength
  threads: 1,       // 0|1 emit stitch dash geometry along seams
  samplesU: 72,     // angular / width samples
  samplesV: 44,     // radial / depth samples
  gap: 0.006,       // residual clearance kept out of rigid contact (study units)
});

const PRESET_DEFAULTS = Object.freeze({
  cushion: Object.freeze({ panelsU: 3, panelsV: 2, squareness: 0.62 }),
  membrane: Object.freeze({ clamps: 8, ringRadius: 1.0 }),
  capsule: Object.freeze({ segments: 4, rings: 2, mouth: 0.60 }),
});

export const PRESETS = Object.freeze({
  cushion: Object.freeze({ ...COMMON_DEFAULTS, ...PRESET_DEFAULTS.cushion, preset: 'cushion' }),
  membrane: Object.freeze({ ...COMMON_DEFAULTS, ...PRESET_DEFAULTS.membrane, preset: 'membrane' }),
  capsule: Object.freeze({ ...COMMON_DEFAULTS, ...PRESET_DEFAULTS.capsule, preset: 'capsule' }),
});

export const DEFAULTS = PRESETS.cushion;

export const PRESET_INFO = Object.freeze({
  cushion: {
    label: 'Inflatable Cushion',
    labelZh: '充气垫',
    blurb: '闭合分瓣气囊被可调刚性梯架压住：接缝、缝线、压平区域和两侧鼓起都由接缝/边界/接触条件共同产生。',
    form: 'closed quilted pad · press-plate contact · floor contact · lashed frame',
  },
  membrane: {
    label: 'Constrained Membrane',
    labelZh: '受约束膜',
    blurb: '白色闭合膜囊被锈红环夹住（固定边界零漂移），由悬挂刚性球压入；夹具附近出现放射状褶。',
    form: 'closed pinched bag · fixed clamp ring · sphere indentation',
  },
  capsule: {
    label: 'Capsule Shell',
    labelZh: '柔性舱壳',
    blurb: '数米级分段舱壳：锈红接环夹住壳段、口部开敞可见内壁，壳体在接环之间鼓起并在地面接触处变平。',
    form: 'hollow shell with a real open mouth · pinned collar rings · floor contact',
  },
});

const RANGES = Object.freeze({
  seed: { lo: 0, hi: 4294967295, integer: true },
  inflation: { lo: 0, hi: 1 },
  contact: { lo: 0, hi: 1 },
  seamDepth: { lo: 0, hi: 1 },
  threads: { lo: 0, hi: 1, integer: true },
  samplesU: { lo: 24, hi: 96, integer: true },
  samplesV: { lo: 16, hi: 64, integer: true },
  gap: { lo: 0.002, hi: 0.02 },
  solverIterations: { lo: 3, hi: 9, integer: true },
  panelsU: { lo: 1, hi: 4, integer: true },
  panelsV: { lo: 1, hi: 3, integer: true },
  squareness: { lo: 0.3, hi: 0.95 },
  clamps: { lo: 4, hi: 16, integer: true },
  ringRadius: { lo: 0.6, hi: 1.3 },
  segments: { lo: 2, hi: 6, integer: true },
  rings: { lo: 1, hi: 3, integer: true },
  mouth: { lo: 0.45, hi: 0.85 },
});

const PRESET_KEYS = Object.freeze({
  cushion: Object.freeze(['panelsU', 'panelsV', 'squareness']),
  membrane: Object.freeze(['clamps', 'ringRadius']),
  capsule: Object.freeze(['segments', 'rings', 'mouth']),
});

export const PARAM_INFO = Object.freeze({
  inflation: { min: 0, max: 1, step: 0.01, label: '几何充气', hint: '0 松弛 → 1 充满（几何体积比例，不是气压）' },
  contact: { min: 0, max: 1, step: 0.01, label: '接触压入', hint: '刚性构件压入程度（研究尺度，不是压力单位）' },
  seamDepth: { min: 0, max: 1, step: 0.02, label: '接缝深度' },
  seed: { min: 0, max: 4294967295, step: 1, label: 'seed', integer: true },
  panelsU: { min: 1, max: 4, step: 1, label: '分瓣 U', integer: true, presets: ['cushion'] },
  panelsV: { min: 1, max: 3, step: 1, label: '分瓣 V', integer: true, presets: ['cushion'] },
  squareness: { min: 0.3, max: 0.95, step: 0.01, label: '边界方/圆', presets: ['cushion'] },
  clamps: { min: 4, max: 16, step: 1, label: '夹具数', integer: true, presets: ['membrane'] },
  ringRadius: { min: 0.6, max: 1.3, step: 0.01, label: '环半径', presets: ['membrane'] },
  segments: { min: 2, max: 6, step: 1, label: '壳段数', integer: true, presets: ['capsule'] },
  rings: { min: 1, max: 3, step: 1, label: '接环数', integer: true, presets: ['capsule'] },
  mouth: { min: 0.45, max: 0.85, step: 0.01, label: '口部半径', presets: ['capsule'] },
  samplesU: { min: 24, max: 96, step: 2, label: '横向采样', integer: true, advanced: true },
  samplesV: { min: 16, max: 64, step: 1, label: '纵向采样', integer: true, advanced: true },
  threads: { label: '缝线', type: 'toggle' },
  gap: { min: 0.002, max: 0.02, step: 0.001, label: '接触间隙', advanced: true },
  solverIterations: { min: 3, max: 9, step: 1, label: '求解迭代', integer: true, advanced: true },
});

export function resolveParams(options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('options must be an object');
  const preset = options.preset ?? COMMON_DEFAULTS.preset;
  if (!Object.prototype.hasOwnProperty.call(PRESET_DEFAULTS, preset)) throw new RangeError('unknown preset: ' + String(preset));
  const known = new Set(['preset', ...Object.keys(COMMON_DEFAULTS), ...Object.keys(RANGES)]);
  for (const key of Object.keys(options)) {
    if (!known.has(key)) throw new RangeError('unknown option: ' + key);
    const owner = Object.keys(PRESET_KEYS).find((q) => PRESET_KEYS[q].includes(key));
    if (owner && owner !== preset) throw new RangeError(`option "${key}" does not apply to preset "${preset}"`);
  }
  const p = { ...COMMON_DEFAULTS, ...PRESET_DEFAULTS[preset], ...options, preset };
  for (const key of Object.keys(p)) {
    const range = RANGES[key];
    if (!range) continue;
    const v = p[key];
    if (!Number.isFinite(v) || v < range.lo || v > range.hi || (range.integer && !Number.isInteger(v))) {
      throw new RangeError(`${key} outside supported domain [${range.lo}, ${range.hi}]${range.integer ? ' (integer)' : ''}`);
    }
  }
  return p;
}

// ---------------------------------------------------------------------------
// Mesh helpers.
// ---------------------------------------------------------------------------

function meshBuilder() {
  return { pos: [], uv: [], ao: [], idx: [], n: 0 };
}

function addVert(b, x, y, z, u, v, ao = 1) {
  b.pos.push(x, y, z);
  b.uv.push(u, v);
  b.ao.push(ao);
  return b.n++;
}

function signedVolume(positions, indices, start = 0, count = indices.length) {
  let vol = 0;
  for (let i = start; i < start + count; i += 3) {
    const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
    const ax = positions[a], ay = positions[a + 1], az = positions[a + 2];
    const bx = positions[b], by = positions[b + 1], bz = positions[b + 2];
    const cx = positions[c], cy = positions[c + 1], cz = positions[c + 2];
    vol += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
  }
  return vol;
}

function finalizePart(b, flip) {
  const indices = new Uint32Array(b.idx.length);
  if (flip) {
    for (let i = 0; i < b.idx.length; i += 3) {
      indices[i] = b.idx[i]; indices[i + 1] = b.idx[i + 2]; indices[i + 2] = b.idx[i + 1];
    }
  } else indices.set(b.idx);
  return {
    positions: Float32Array.from(b.pos),
    uvs: Float32Array.from(b.uv),
    ao: Float32Array.from(b.ao),
    indices,
  };
}

function flipIndices(indices) {
  const out = new Uint32Array(indices.length);
  for (let i = 0; i < indices.length; i += 3) {
    out[i] = indices[i]; out[i + 1] = indices[i + 2]; out[i + 2] = indices[i + 1];
  }
  return out;
}

function computeBounds(parts) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) {
    const q = part.positions;
    for (let i = 0; i < q.length; i += 3) {
      for (let d = 0; d < 3; d++) {
        if (q[i + d] < min[d]) min[d] = q[i + d];
        if (q[i + d] > max[d]) max[d] = q[i + d];
      }
    }
  }
  return { min, max };
}

function buildNeighbours(nVerts, indices) {
  const offsets = new Uint32Array(nVerts + 1);
  for (let i = 0; i < indices.length; i++) offsets[indices[i] + 1]++;
  for (let v = 0; v < nVerts; v++) offsets[v + 1] += offsets[v];
  const fill = offsets.slice(0, nVerts);
  const neighbours = new Uint32Array(indices.length);
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    neighbours[fill[a]++] = b; neighbours[fill[a]++] = c;
    neighbours[fill[b]++] = a; neighbours[fill[b]++] = c;
    neighbours[fill[c]++] = a; neighbours[fill[c]++] = b;
  }
  return { offsets, neighbours };
}

// Ring-bridge topology: connects ring A to ring B with consistently wound quads.
// The same primitive is used for outer skins, inner linings, rim bands, so every
// interior edge is used exactly twice.
function bridge(b, A, B) {
  const n = A.length;
  for (let j = 0; j < n; j++) {
    const j2 = (j + 1) % n;
    const a = A[j], bb = A[j2], c = B[j], d = B[j2];
    b.idx.push(a, bb, c, bb, d, c);
  }
}

function fanToRing(b, pole, ring, reverse) {
  const n = ring.length;
  for (let j = 0; j < n; j++) {
    const j2 = (j + 1) % n;
    if (reverse) b.idx.push(pole, ring[j2], ring[j]);
    else b.idx.push(pole, ring[j], ring[j2]);
  }
}

function analyzeClosed(positions, indices, nVerts) {
  const edges = new Map();
  let degenerate = 0, nonFinite = 0;
  for (let i = 0; i < positions.length; i++) if (!Number.isFinite(positions[i])) nonFinite++;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    if (a === b || b === c || a === c) { degenerate++; continue; }
    const ax = positions[a * 3], ay = positions[a * 3 + 1], az = positions[a * 3 + 2];
    const bx = positions[b * 3], by = positions[b * 3 + 1], bz = positions[b * 3 + 2];
    const cx = positions[c * 3], cy = positions[c * 3 + 1], cz = positions[c * 3 + 2];
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-20) degenerate++;
    for (const [m, k] of [[a, b], [b, c], [c, a]]) {
      const key = m < k ? m * nVerts + k : k * nVerts + m;
      const rec = edges.get(key);
      const dir = m < k ? 1 : -1;
      if (rec) { rec[0]++; rec[1] += dir; } else edges.set(key, [1, dir]);
    }
  }
  let openEdges = 0, unbalanced = 0;
  for (const [count, balance] of edges.values()) {
    if (count !== 2) openEdges++;
    if (balance !== 0) unbalanced++;
  }
  return { closed: openEdges === 0 && nonFinite === 0, manifold: openEdges === 0, oriented: unbalanced === 0, openEdges, unbalanced, nonFinite, degenerate, edges: edges.size };
}

// ---------------------------------------------------------------------------
// Rigid contact. Geometric projection, then a bounded 2-hop shoulder smoothing
// that rounds the contact transition and re-projects. No physics solver.
// ---------------------------------------------------------------------------

function penetration(c, pos, v) {
  const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
  if (c.kind === 'plane') return c.y + c.gap - y;
  if (c.kind === 'pressRect') {
    if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) return 0;
    return y - (c.y - c.gap);
  }
  if (c.kind === 'supportRect') {
    if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) return 0;
    return c.y + c.gap - y;
  }
  if (c.kind === 'pressDisc') {
    const dx = x - c.center[0], dy = y - c.center[1];
    if (dx * dx + dy * dy > c.radius * c.radius) return 0;
    return z - (c.center[2] - c.gap);
  }
  const dx = x - c.center[0], dy = y - c.center[1], dz = z - c.center[2];
  return c.radius + c.gap - Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function resolveOne(c, pos, v) {
  if (c.kind === 'plane') { pos[v * 3 + 1] = c.y + c.gap; return; }
  if (c.kind === 'pressRect') { pos[v * 3 + 1] = c.y - c.gap; return; }
  if (c.kind === 'supportRect') { pos[v * 3 + 1] = c.y + c.gap; return; }
  if (c.kind === 'pressDisc') { pos[v * 3 + 2] = c.center[2] - c.gap; return; }
  const x = pos[v * 3] - c.center[0], y = pos[v * 3 + 1] - c.center[1], z = pos[v * 3 + 2] - c.center[2];
  const dist = Math.sqrt(x * x + y * y + z * z) || 1e-9;
  const s = (c.radius + c.gap) / dist;
  pos[v * 3] = c.center[0] + x * s;
  pos[v * 3 + 1] = c.center[1] + y * s;
  pos[v * 3 + 2] = c.center[2] + z * s;
}

function resolveContacts(positions, colliders, { neighbours, fixedMask, smoothIterations = 2 } = {}) {
  const n = positions.length / 3;
  const depth = new Float32Array(n);
  const hit = new Uint8Array(n);
  for (let pass = 0; pass < 2; pass++) {
    for (let v = 0; v < n; v++) {
      for (let ci = 0; ci < colliders.length; ci++) {
        const pen = penetration(colliders[ci], positions, v);
        if (pen > 1e-9) {
          if (pass === 0) { hit[v] = 1; if (pen > depth[v]) depth[v] = pen; }
          resolveOne(colliders[ci], positions, v);
        }
      }
    }
  }
  if (neighbours && smoothIterations > 0) {
    const band = new Uint8Array(n);
    const queue = [];
    for (let v = 0; v < n; v++) if (hit[v]) { band[v] = 1; queue.push(v); }
    let head = 0;
    for (let hop = 0; hop < 2; hop++) {
      const count = queue.length;
      for (; head < count; head++) {
        const v = queue[head];
        for (let k = neighbours.offsets[v]; k < neighbours.offsets[v + 1]; k++) {
          const w = neighbours.neighbours[k];
          if (!band[w]) { band[w] = 1; queue.push(w); }
        }
      }
    }
    for (let iter = 0; iter < smoothIterations; iter++) {
      const copy = Float32Array.from(positions);
      for (const v of queue) {
        if (fixedMask && fixedMask[v]) continue;
        let ax = 0, ay = 0, az = 0, cnt = 0;
        for (let k = neighbours.offsets[v]; k < neighbours.offsets[v + 1]; k++) {
          const w = neighbours.neighbours[k] * 3;
          ax += copy[w]; ay += copy[w + 1]; az += copy[w + 2]; cnt++;
        }
        if (!cnt) continue;
        const t = 0.42;
        positions[v * 3] = copy[v * 3] + (ax / cnt - copy[v * 3]) * t;
        positions[v * 3 + 1] = copy[v * 3 + 1] + (ay / cnt - copy[v * 3 + 1]) * t;
        positions[v * 3 + 2] = copy[v * 3 + 2] + (az / cnt - copy[v * 3 + 2]) * t;
      }
      for (const v of queue) {
        for (let ci = 0; ci < colliders.length; ci++) {
          if (penetration(colliders[ci], positions, v) > 1e-9) resolveOne(colliders[ci], positions, v);
        }
      }
    }
  }
  return { depth, hit };
}

function contactSummary(colliders, positions, info) {
  const n = positions.length / 3;
  let maxPenetration = 0, maxResolved = 0, contactVertices = 0;
  const perCollider = colliders.map(() => ({ count: 0, sx: 0, sy: 0, sz: 0 }));
  for (let v = 0; v < n; v++) {
    if (info.depth[v] > maxResolved) maxResolved = info.depth[v];
    for (let ci = 0; ci < colliders.length; ci++) {
      const pen = penetration(colliders[ci], positions, v);
      if (pen > maxPenetration) maxPenetration = pen;
      if (info.depth[v] > 0 && pointNear(colliders[ci], positions, v)) {
        const rec = perCollider[ci];
        rec.count++; contactVertices++;
        rec.sx += positions[v * 3]; rec.sy += positions[v * 3 + 1]; rec.sz += positions[v * 3 + 2];
      }
    }
  }
  const patches = [];
  for (let ci = 0; ci < colliders.length; ci++) {
    const rec = perCollider[ci];
    if (!rec.count) continue;
    patches.push({
      colliderId: colliders[ci].id, host: colliders[ci].host || colliders[ci].id,
      count: rec.count, center: [rec.sx / rec.count, rec.sy / rec.count, rec.sz / rec.count],
    });
  }
  return { maxPenetration, maxResolved, contactVertices, patches };
}

function pointNear(c, pos, v) {
  const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
  if (c.kind === 'plane') return y <= c.y + c.gap * 2;
  if (c.kind === 'pressRect') {
    return x >= c.minX - 0.05 && x <= c.maxX + 0.05 && z >= c.minZ - 0.05 && z <= c.maxZ + 0.05 && y <= c.y - c.gap;
  }
  if (c.kind === 'supportRect') {
    return x >= c.minX - 0.05 && x <= c.maxX + 0.05 && z >= c.minZ - 0.05 && z <= c.maxZ + 0.05 && y <= c.y + c.gap * 2;
  }
  if (c.kind === 'pressDisc') {
    const dx = x - c.center[0], dy = y - c.center[1];
    return dx * dx + dy * dy <= (c.radius + 0.06) ** 2 && z <= c.center[2] + c.gap * 2;
  }
  const dx = x - c.center[0], dy = y - c.center[1], dz = z - c.center[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz) <= c.radius + c.gap * 3;
}

// ---------------------------------------------------------------------------
// Inflation solver: target envelope volume -> scalar amplitude by bisection.
// Contact is resolved inside every evaluation, so pressing redistributes volume
// into the free regions instead of a uniform scale.
// ---------------------------------------------------------------------------

function solveAmplitude(volumeAt, target, { lo = 0, hi = 2.2, iterations = 7 } = {}) {
  // Bracketed false position on a monotone volume-amplitude curve: deterministic,
  // bounded evaluation count, and much faster than plain bisection.
  let a = lo, b = hi;
  let va = volumeAt(lo), vb = volumeAt(hi);
  const rel = (v) => (v - target) / Math.max(target, 1e-9);
  if (target <= va) return { amplitude: lo, volume: va, residual: Math.abs(rel(va)), iterations: 0, capped: 'lo' };
  if (target >= vb) return { amplitude: hi, volume: vb, residual: Math.abs(rel(vb)), iterations: 0, capped: 'hi' };
  let x = (lo + hi) / 2, vx = volumeAt(x), iters = 1;
  for (let i = 0; i < iterations; i++) {
    if (rel(vx) > 0) { b = x; vb = vx; } else { a = x; va = vx; }
    const denom = vb - va;
    const next = Math.abs(denom) > 1e-12 ? a + (b - a) * ((target - va) / denom) : (a + b) / 2;
    x = Math.min(b, Math.max(a, next));
    if (!Number.isFinite(x)) x = (a + b) / 2;
    vx = volumeAt(x); iters++;
    if (Math.abs(rel(vx)) < 2e-6) break;
  }
  return { amplitude: x, volume: vx, residual: Math.abs(rel(vx)), iterations: iters, capped: null };
}

// ===========================================================================
// PRESET A — Inflatable Cushion
// ===========================================================================

const CUSHION = Object.freeze({
  halfW: 1.12, halfD: 0.82,
  baseThickness: 0.15,
  inflTop: 0.30,
  inflBottom: 0.10,
  skirtBands: 5,
});

function seamDistance(t, panels) {
  let best = 1e9;
  for (let k = 1; k < panels; k++) best = Math.min(best, Math.abs(t - k / panels));
  return best;
}
function seamPinch(t, panels, width = 0.055) {
  return Math.exp(-((seamDistance(t, panels) / width) ** 2));
}

function panelBump(t, panels, sharp = 0.66) {
  const s = clamp(t, 0, 0.999999) * panels;
  const i = Math.min(panels - 1, Math.floor(s));
  const f = s - i;
  return Math.pow(Math.sin(Math.PI * f), sharp);
}

function cushionField(u, v, p) {
  const dU = seamDistance(u, p.panelsU);
  const dV = seamDistance(v, p.panelsV);
  const pinchU = Math.exp(-((dU / 0.055) ** 2));
  const pinchV = Math.exp(-((dV / 0.055) ** 2));
  // Param-space distance to the nearest interior seam: the seam crease and welts
  // are sampled by several grid rows, so no aliased one-vertex crack can appear.
  return { pinchU, pinchV, dmin: Math.min(dU, dV), mask: 1 - (1 - pinchU) * (1 - pinchV), dominant: Math.max(pinchU, pinchV) };
}

function prepareCushion(p) {
  const Nu = p.samplesU, Nv = p.samplesV;
  const W = Nu + 1, D = Nv + 1;
  const nTop = W * D, nBot = W * D;
  const exponent = 2.35 + 3.1 * p.squareness;
  const boundary = [];
  for (let i = 0; i < Nu; i++) boundary.push(i);
  for (let j = 0; j < Nv; j++) boundary.push(j * W + Nu);
  for (let i = Nu; i > 0; i--) boundary.push(Nv * W + i);
  for (let j = Nv; j > 0; j--) boundary.push(j * W);
  const L = boundary.length;
  const K = CUSHION.skirtBands;
  const nSkirt = (K - 1) * L;
  const nVerts = nTop + nBot + nSkirt;

  const uv = new Float32Array(nVerts * 2);
  const seamMask = new Float32Array(nVerts);
  const role = new Uint8Array(nVerts); // 0 top, 1 bottom, 2 skirt
  const param = new Float32Array(nVerts * 2);
  const fillMeta = (k, u, v, r) => {
    param[k * 2] = u; param[k * 2 + 1] = v;
    seamMask[k] = cushionField(u, v, p).mask;
    role[k] = r;
    uv[k * 2] = u; uv[k * 2 + 1] = r === 1 ? v * 0.5 : v;
  };
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) fillMeta(j * W + i, i / Nu, j / Nv, 0);
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) fillMeta(nTop + j * W + i, i / Nu, j / Nv, 1);
  for (let col = 0; col < L; col++) {
    const k = boundary[col];
    for (let row = 1; row < K; row++) fillMeta(nTop + nBot + (row - 1) * L + col, param[k * 2], param[k * 2 + 1], 2);
  }
  const indices = [];
  for (let j = 0; j < Nv; j++) for (let i = 0; i < Nu; i++) {
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  for (let j = 0; j < Nv; j++) for (let i = 0; i < Nu; i++) {
    const a = nTop + j * W + i, b = a + 1, c = a + W, d = c + 1;
    indices.push(a, b, c, b, d, c);
  }
  const skirtOffset = nTop + nBot;
  const rowIndex = (row, col) => row === 0 ? boundary[col] : row === K ? nTop + boundary[col] : skirtOffset + (row - 1) * L + col;
  for (let row = 0; row < K; row++) for (let col = 0; col < L; col++) {
    const a = rowIndex(row, col), b = rowIndex(row, (col + 1) % L);
    const c = rowIndex(row + 1, col), d = rowIndex(row + 1, (col + 1) % L);
    indices.push(a, b, c, b, d, c);
  }
  const idx = new Uint32Array(indices);
  const neighbours = buildNeighbours(nVerts, idx);
  const fixedMask = new Uint8Array(nVerts);

  function planOf(u, v, amp) {
    const [bx, bz] = superellipseDirection(2 * u - 1, 2 * v - 1, exponent);
    const field = cushionField(u, v, p);
    const grow = 1 + 0.06 * amp;
    const pinch = 1 - 0.004 * p.seamDepth * field.mask;
    return [bx * CUSHION.halfW * grow * pinch, bz * CUSHION.halfD * grow * pinch];
  }

  function heights(u, v, amp) {
    const m = Math.max(Math.abs(2 * u - 1), Math.abs(2 * v - 1));
    const field = cushionField(u, v, p);
    // One continuous rounded pillow: a radial dome over the footprint, plus subtle
    // per-panel swell and a shallow stitched seam crease with a small welt. The
    // panels never separate into balloons, and the rim keeps a full rounded edge.
    const radial = Math.pow(1 - Math.pow(m, 2.6), 0.55);
    const core = panelBump(u, p.panelsU) * panelBump(v, p.panelsV);
    const slack = (1 - clamp01(amp / 0.55)) * 0.028 * field.mask
      * Math.sin((field.pinchU >= field.pinchV ? v * 46 : u * 40) + hash(p.seed, 3) * TAU);
    const rimFold = (1 - clamp01(amp / 0.7)) * 0.014 * Math.exp(-(((1 - m) / 0.13) ** 2))
      * Math.sin(v * 52 + hash(p.seed, 7) * TAU);
    const d = field.dmin;
    const groove = Math.exp(-((d / 0.048) ** 2));
    const welt = Math.exp(-(((d - 0.115) / 0.045) ** 2));
    const seamTerm = p.seamDepth * (-0.165 * groove + 0.030 * welt);
    const arc = field.pinchU >= field.pinchV ? v : u;
    const pucker = 0.011 * p.seamDepth * groove * Math.sin(arc * 74 + hash(p.seed, 9) * TAU);
    const dome = 0.42 + 0.58 * radial * (0.90 + 0.10 * core) + seamTerm + pucker;
    const top = CUSHION.baseThickness / 2 + CUSHION.inflTop * amp * dome + slack + rimFold;
    const radialB = Math.pow(1 - Math.pow(m, 2.4), 0.62);
    const coreB = panelBump(u, p.panelsU) * panelBump(v, p.panelsV);
    const domeB = 0.40 + 0.60 * radialB * (0.92 + 0.08 * coreB) + seamTerm * 0.6;
    const bottom = -CUSHION.baseThickness / 2 - CUSHION.inflBottom * amp * domeB - slack * 0.5 - rimFold * 0.5;
    return [top, bottom];
  }

  let colliders = [];

  function evaluate(amp, { withContact = true, smoothIterations } = {}) {
    const pos = new Float64Array(nVerts * 3);
    for (let k = 0; k < nTop; k++) {
      const u = param[k * 2], v = param[k * 2 + 1];
      const [x, z] = planOf(u, v, amp);
      const [top, bottom] = heights(u, v, amp);
      pos[k * 3] = x; pos[k * 3 + 1] = top; pos[k * 3 + 2] = z;
      pos[(nTop + k) * 3] = x; pos[(nTop + k) * 3 + 1] = bottom; pos[(nTop + k) * 3 + 2] = z;
    }
    for (let col = 0; col < L; col++) {
      const k = boundary[col];
      const u = param[k * 2], v = param[k * 2 + 1];
      const [x, z] = planOf(u, v, amp);
      const [top, bottom] = heights(u, v, amp);
      for (let row = 1; row < K; row++) {
        const s = row / K;
        const bow = 1 + (0.055 + 0.02 * amp) * Math.sin(Math.PI * s);
        const vi = skirtOffset + (row - 1) * L + col;
        pos[vi * 3] = x * bow;
        pos[vi * 3 + 1] = lerp(top, bottom, s);
        pos[vi * 3 + 2] = z * bow;
      }
    }
    let info = { depth: new Float32Array(nVerts), hit: new Uint8Array(nVerts) };
    if (withContact) info = resolveContacts(pos, colliders, { neighbours, fixedMask, smoothIterations: smoothIterations ?? 2 });
    return { positions: pos, contact: info };
  }

  const volumeOf = (positions) => Math.abs(signedVolume(positions, idx));

  function makeColliders(freePositions) {
    let apex = -Infinity;
    for (let k = 0; k < nTop; k++) apex = Math.max(apex, freePositions[k * 3 + 1]);
    const press = 0.02 + p.contact * 0.22;
    // The press datum never goes below a minimum floor clearance: a rigid frame
    // cannot pass through the floor, and two conflicting constraints would leave
    // residual penetration. Actual press is reported.
    const frameY = Math.max(0.06, apex - press);
    const actualPress = Math.max(0, apex - frameY);
    const list = [{ id: 'ground', kind: 'plane', y: 0, gap: p.gap, host: 'ground' }];
    for (let i = 0; i < 4; i++) {
      const x = -0.66 + i * 0.44;
      list.push({ id: `frame.rung.${i}`, kind: 'pressRect', y: frameY, minX: x - 0.035, maxX: x + 0.035, minZ: -0.52, maxZ: 0.52, gap: p.gap, host: 'frame' });
    }
    for (const side of [-1, 1]) {
      list.push({ id: `frame.rail.${side < 0 ? 'n' : 'p'}`, kind: 'pressRect', y: frameY, minX: -1.00, maxX: 1.00, minZ: side * 0.44 - 0.030, maxZ: side * 0.44 + 0.030, gap: p.gap, host: 'frame' });
    }
    colliders = list;
    return { colliders: list, frameY, press: actualPress, wantedPress: press, apex, datum: frameY };
  }

  function hostFor() {
    const frameY = ctxFrameY.value;
    const parts = [];
    for (const side of [-1, 1]) {
      parts.push({ id: `frame.rail.${side < 0 ? 'n' : 'p'}`, kind: 'box', center: [0, frameY + 0.036, side * 0.44], halfSize: [1.02, 0.036, 0.026], rotation: [0, 0, 0], material: 'wood' });
    }
    for (let i = 0; i < 4; i++) {
      const x = -0.66 + i * 0.44;
      parts.push({ id: `frame.rung.${i}`, kind: 'box', center: [x, frameY + 0.034, 0], halfSize: [0.031, 0.034, 0.52], rotation: [0, 0, 0], material: 'wood' });
    }
    for (const side of [-1, 1]) {
      parts.push({ id: `frame.plate.${side < 0 ? 'n' : 'p'}`, kind: 'box', center: [0.95, frameY + 0.012, side * 0.44], halfSize: [0.055, 0.008, 0.075], rotation: [0, 0, 0], material: 'steel' });
    }
    for (const side of [-1, 1]) for (const xEnd of [-1, 1]) {
      const from = [xEnd * 1.05, frameY + 0.03, side * 0.44];
      const to = [xEnd * 0.66, 0.02, side * 1.02];
      const axis = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
      const len = Math.hypot(axis[0], axis[1], axis[2]);
      const key = `${side < 0 ? 'n' : 'p'}.${xEnd < 0 ? 'l' : 'r'}`;
      parts.push({ id: `tie.${key}`, kind: 'cylinder', center: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], axis: axis.map((q) => q / len), length: len, radius: 0.010, material: 'rust' });
      parts.push({ id: `tie.anchor.${key}`, kind: 'box', center: [to[0], 0.012, to[2]], halfSize: [0.085, 0.012, 0.055], rotation: [0, 0, 0], material: 'steel' });
    }
    return parts;
  }
  const ctxFrameY = { value: 0 };

  return {
    preset: 'cushion', p, nVerts, idx, uv, seamMask, role, param, neighbours, fixedMask,
    evaluate, volumeOf, makeColliders, hostFor, frameYRef: ctxFrameY,
    boundaryLoops: () => [],
    sampleTop: null,
    grid: { Nu, Nv, W, D, nTop, boundary, K, skirtOffset, param, planOf, heights },
  };
}

// ===========================================================================
// PRESET B — Constrained Membrane
// ===========================================================================

const MEMBRANE = Object.freeze({ rimThickness: 0.05, frontAmp: 1.18, backAmp: 0.20, padFactor: 0.36, padThickness: 0.075 });

function prepareMembrane(p) {
  const Nt = p.samplesU;
  const Nr = Math.max(6, p.samplesV - 8);
  const R = 0.85 * p.ringRadius;
  const t = MEMBRANE.rimThickness * p.ringRadius;
  const rimCenterY = 1.34;
  const phase = hash(p.seed, 11) * TAU;
  // vertex layout: front pole | front rings 1..Nr | back pole | back rings 1..Nr
  const nFront = 1 + Nr * Nt;
  const nVerts = 2 * (1 + Nr * Nt);
  const F0 = 0, F1 = 1;
  const B0 = F1 + Nr * Nt, B1 = B0 + 1;
  const ringF = (i) => F1 + (i - 1) * Nt;
  const ringB = (i) => B1 + (i - 1) * Nt;
  const uv = new Float32Array(nVerts * 2);
  const seamMask = new Float32Array(nVerts);
  const pleat = new Float32Array(nVerts);
  const role = new Uint8Array(nVerts); // 0 front, 1 back
  const fixedMask = new Uint8Array(nVerts);
  const ringR = [];
  for (let i = 1; i <= Nr; i++) ringR.push(i / Nr);
  for (let i = 1; i <= Nr; i++) {
    const r = ringR[i - 1];
    const grip = Math.exp(-(((1 - r) / 0.19) ** 1.5));
    for (let j = 0; j < Nt; j++) {
      const theta = (j / Nt) * TAU;
      const pl = Math.cos(p.clamps * theta + phase);
      const gripMask = grip * (0.42 + 0.58 * (0.5 + 0.5 * pl));
      for (const [base, side] of [[F1, 0], [B1, 1]]) {
        const v = base + (i - 1) * Nt + j;
        role[v] = side;
        seamMask[v] = clamp01(gripMask);
        pleat[v] = grip * (0.5 + 0.5 * pl);
        uv[v * 2] = j / Nt; uv[v * 2 + 1] = r;
      }
    }
  }
  for (let j = 0; j < Nt; j++) fixedMask[ringF(Nr) + j] = 1;
  for (let j = 0; j < Nt; j++) fixedMask[ringB(Nr) + j] = 1;
  uv[F0 * 2] = 0.5; uv[F0 * 2 + 1] = 0;
  uv[B0 * 2] = 0.5; uv[B0 * 2 + 1] = 0;

  const indices = [];
  const rf = (i) => Array.from({ length: Nt }, (_, j) => ringF(i) + j);
  const rb = (i) => Array.from({ length: Nt }, (_, j) => ringB(i) + j);
  fanToRing({ idx: indices }, F0, rf(1), true);
  for (let i = 1; i < Nr; i++) bridge({ idx: indices }, rf(i), rf(i + 1));
  bridge({ idx: indices }, rf(Nr), rb(Nr));
  for (let i = Nr; i > 1; i--) bridge({ idx: indices }, rb(i), rb(i - 1));
  fanToRing({ idx: indices }, B0, rb(1), false);
  const idx = new Uint32Array(indices);
  const neighbours = buildNeighbours(nVerts, idx);

  let colliders = [];
  const colliderInfoRef = { press: 0 };

  function evaluate(amp, { withContact = true, smoothIterations } = {}) {
    const pos = new Float64Array(nVerts * 3);
    const frontA = MEMBRANE.frontAmp * R * amp;
    const backA = MEMBRANE.backAmp * R * amp;
    for (let i = 1; i <= Nr; i++) {
      const r = ringR[i - 1];
      const rhoBase = Math.pow(r, 0.94) * R;
      const dome = Math.pow(1 - Math.pow(r, 1.85), 1.05);
      const pad = colliders[0] && colliders[0].kind === 'pressDisc' ? colliders[0] : null;
      for (let j = 0; j < Nt; j++) {
        const theta = (j / Nt) * TAU;
        const cos = Math.cos(theta), sin = Math.sin(theta);
        // radial tape seams (4 quarters) cut subtle meridian grooves, so the seams
        // are a geometric condition rather than texture paint
        let tape = 0;
        for (let k = 0; k < 4; k++) {
          const centre = (k / 4) * TAU + Math.PI / 4;
          let d = Math.abs(((theta - centre + Math.PI) % TAU + TAU) % TAU - Math.PI);
          tape = Math.max(tape, Math.exp(-((d / 0.055) ** 2)));
        }
        for (const [base, side] of [[F1, 0], [B1, 1]]) {
          const v = base + (i - 1) * Nt + j;
          const pv = pleat[v];
          const rho = rhoBase * (1 - 0.050 * p.seamDepth * pv) * (side === 1 ? 0.995 : 1);
          const pleatZ = (side === 0 ? frontA : backA) * 0.30 * p.seamDepth * pv;
          const groove = (side === 0 ? frontA : backA) * 0.075 * p.seamDepth * tape * (1 - 0.3 * r);
          let fold = 0;
          if (side === 0 && pad) {
            // compressed folds radiating from the rigid pad rim: a condition of the
            // contact, not a decorative noise field
            const px = cos * rho - pad.center[0];
            const py = rimCenterY + sin * rho - pad.center[1];
            const rr = Math.hypot(px, py) || 1e-9;
            const edge = Math.abs(rr - pad.radius);
            const ang = Math.atan2(py, px);
            fold = Math.min(0.09, Math.max(0, colliderInfoRef.press || 0)) * 0.09
              * Math.exp(-((edge / 0.12) ** 2)) * Math.cos(7 * ang + 0.6) * (1 - dome * 0.4);
          }
          const z = side === 0 ? t / 2 + frontA * dome + pleatZ - groove + fold : -t / 2 - backA * dome - pleatZ + groove;
          pos[v * 3] = cos * rho;
          pos[v * 3 + 1] = rimCenterY + sin * rho;
          pos[v * 3 + 2] = z;
        }
      }
    }
    pos[F0 * 3] = 0; pos[F0 * 3 + 1] = rimCenterY; pos[F0 * 3 + 2] = t / 2 + frontA;
    pos[B0 * 3] = 0; pos[B0 * 3 + 1] = rimCenterY; pos[B0 * 3 + 2] = -t / 2 - backA;
    // pinned rim rings (fixed boundary; exactly zero drift across inflation)
    for (let j = 0; j < Nt; j++) {
      const theta = (j / Nt) * TAU;
      const x = Math.cos(theta) * R, y = rimCenterY + Math.sin(theta) * R;
      const f = ringF(Nr) + j, b = ringB(Nr) + j;
      pos[f * 3] = x; pos[f * 3 + 1] = y; pos[f * 3 + 2] = t / 2;
      pos[b * 3] = x; pos[b * 3 + 1] = y; pos[b * 3 + 2] = -t / 2;
    }
    let info = { depth: new Float32Array(nVerts), hit: new Uint8Array(nVerts) };
    if (withContact) info = resolveContacts(pos, colliders, { neighbours, fixedMask, smoothIterations: smoothIterations ?? 2 });
    return { positions: pos, contact: info };
  }
  const volumeOf = (positions) => Math.abs(signedVolume(positions, idx));
  const padRadius = () => MEMBRANE.padFactor * R;
  const padOffset = () => [-0.06 * R, 0.12 * R];

  function makeColliders(freePositions) {
    let apexZ = -Infinity;
    for (let v = 0; v < F1 + Nr * Nt; v++) apexZ = Math.max(apexZ, freePositions[v * 3 + 2]);
    const wanted = 0.02 + p.contact * 0.30;
    const domeH = Math.max(0, apexZ - t / 2);
    const press = Math.min(wanted, domeH * 0.58);
    const [dx, dy] = padOffset();
    const center = [dx, rimCenterY + dy, apexZ - press];
    colliders = [{ id: 'indenter', kind: 'pressDisc', center, radius: padRadius(), gap: p.gap, host: 'indenter' }];
    colliderInfoRef.press = press;
    return { colliders, center, press, apexZ, datum: center[2] };
  }

  function hostFor(colliderInfo) {
    const parts = [];
    const rs = padRadius();
    const padBackZ = colliderInfo.center[2];
    const padCenter = [colliderInfo.center[0], colliderInfo.center[1], padBackZ + MEMBRANE.padThickness / 2];
    const inner = R + 0.16, member = 0.17, plateZ = -0.10, depth = 0.15;
    const zc = plateZ - depth / 2;
    parts.push({ id: 'frame.top', kind: 'box', center: [0, rimCenterY + inner + member, zc], halfSize: [inner + member, member, depth / 2], rotation: [0, 0, 0], material: 'plaster' });
    const bottomHalf = (rimCenterY - inner) / 2;
    parts.push({ id: 'frame.bottom', kind: 'box', center: [0, bottomHalf, zc], halfSize: [inner + member, bottomHalf, depth / 2], rotation: [0, 0, 0], material: 'plaster' });
    for (const side of [-1, 1]) {
      parts.push({ id: `frame.side.${side < 0 ? 'n' : 'p'}`, kind: 'box', center: [side * (inner + member), rimCenterY, zc], halfSize: [member, rimCenterY, depth / 2], rotation: [0, 0, 0], material: 'plaster' });
    }
    parts.push({ id: 'clamp.ring', kind: 'torus', center: [0, rimCenterY, t / 2], axis: [0, 0, 1], majorRadius: R + 0.014, minorRadius: 0.062, material: 'rust' });
    for (let k = 0; k < p.clamps; k++) {
      const theta = (k / p.clamps) * TAU + TAU / (p.clamps * 2);
      const rr = R + 0.014;
      parts.push({ id: `clamp.bolt.${k}`, kind: 'cylinder', center: [Math.cos(theta) * rr, rimCenterY + Math.sin(theta) * rr, t / 2 + 0.042], axis: [0, 0, 1], length: 0.058, radius: 0.020, material: 'steel' });
    }
    for (const deg of [45, 135, 225, 315]) {
      const a = (deg * Math.PI) / 180;
      const from = [Math.cos(a) * (R + 0.03), rimCenterY + Math.sin(a) * (R + 0.03), t / 2 + 0.005];
      const to = [Math.cos(a) * (inner + member * 0.65), rimCenterY + Math.sin(a) * (inner + member * 0.65), plateZ + 0.012];
      const axis = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
      const len = Math.hypot(axis[0], axis[1], axis[2]);
      parts.push({ id: `tie.${deg}`, kind: 'cylinder', center: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], axis: axis.map((q) => q / len), length: len, radius: 0.010, material: 'rust' });
    }
    // the rigid constraint is a pale plaster press pad held by three steel spokes
    // that land on real clamp-ring positions: a readable connection, not a floating
    // hoop. The spokes take the reaction of the pressed membrane.
    parts.push({ id: 'probe.pad', kind: 'cylinder', center: padCenter, axis: [0, 0, 1], length: MEMBRANE.padThickness, radius: rs, material: 'plaster' });
    parts.push({ id: 'probe.padrim', kind: 'torus', center: [padCenter[0], padCenter[1], padCenter[2] + MEMBRANE.padThickness / 2], axis: [0, 0, 1], majorRadius: rs, minorRadius: 0.016, material: 'rust' });
    parts.push({ id: 'probe.hub', kind: 'cylinder', center: [padCenter[0], padCenter[1], padCenter[2] + MEMBRANE.padThickness / 2 + 0.018], axis: [0, 0, 1], length: 0.036, radius: 0.032, material: 'steel' });
    const padFront = padCenter[2] + MEMBRANE.padThickness / 2 + 0.012;
    for (const deg of [90, 210, 330]) {
      const a = (deg * Math.PI) / 180;
      const from = [padCenter[0] + Math.cos(a) * rs * 0.72, padCenter[1] + Math.sin(a) * rs * 0.72, padFront];
      const to = [Math.cos(a) * (R + 0.012), rimCenterY + Math.sin(a) * (R + 0.012), t / 2 + 0.022];
      const axis = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
      const len = Math.hypot(axis[0], axis[1], axis[2]);
      parts.push({
        id: `probe.spoke.${deg}`, kind: 'cylinder',
        center: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
        axis: axis.map((q) => q / len), length: len, radius: 0.008, material: 'steel',
      });
      parts.push({ id: `probe.spokeEnd.${deg}`, kind: 'sphere', center: to, radius: 0.020, material: 'rust' });
    }
    return parts;
  }

  return {
    preset: 'membrane', p, nVerts, idx, uv, seamMask, role, neighbours, fixedMask,
    evaluate, volumeOf, makeColliders, hostFor,
    rim: { R, t, rimCenterY, Nt, Nr, F0, F1, B0, B1, ringF, ringB, ringR, pleat, padRadius },
    boundaryLoops: (positions) => {
      const front = new Float32Array(Nt * 3), back = new Float32Array(Nt * 3);
      for (let j = 0; j < Nt; j++) {
        for (let d = 0; d < 3; d++) {
          front[j * 3 + d] = positions[(ringF(Nr) + j) * 3 + d];
          back[j * 3 + d] = positions[(ringB(Nr) + j) * 3 + d];
        }
      }
      return [
        { id: 'membrane.clamp.front', kind: 'clamp', fixed: true, points: front },
        { id: 'membrane.clamp.back', kind: 'clamp', fixed: true, points: back },
      ];
    },
  };
}

// ===========================================================================
// PRESET C — Capsule Shell
// ===========================================================================

const CAPSULE = Object.freeze({
  R0: 1.34, length: 4.10, wall: 0.055, baseY: 1.66, innerStations: 20, inflationGrowth: 0.09,
  saddleHalfX: 0.40, saddleZ: 1.00, saddleX: 1.02, slats: 7,
});

function prepareCapsule(p) {
  const Nt = p.samplesU;
  const Ns = p.samplesV;
  const { R0, length: L, wall: wallFactor, baseY: y0, innerStations: M } = CAPSULE;
  const wall = wallFactor * R0;
  const xNose = -L / 2, xMouth = L / 2;
  const capLen = R0 * 0.98;
  const xCapEnd = xNose + capLen;
  const mouthFrac = p.mouth;
  const mouthR = R0 * mouthFrac;
  const bodyEnd = xMouth - R0 * 0.24;
  const xBodyStart = xCapEnd;
  const seamW = 0.0016 * L;
  const phase = hash(p.seed, 21) * TAU;

  const nOuter = 1 + Ns * Nt;
  const nInner = 1 + M * Nt;
  const nVerts = nOuter + nInner;
  const NOSE = 0, OUT = 1, INN = OUT + Ns * Nt, CAP = INN + M * Nt;
  const outerRing = (i) => Array.from({ length: Nt }, (_, j) => OUT + (i - 1) * Nt + j);
  const innerRing = (i) => Array.from({ length: Nt }, (_, j) => INN + (i - 1) * Nt + j);
  const uv = new Float32Array(nVerts * 2);
  const aoBias = new Float32Array(nVerts).fill(1);
  const role = new Uint8Array(nVerts); // 0 outer, 2 inner, 3 inner cap
  const fixedMask = new Uint8Array(nVerts);
  const sParam = new Float32Array(nVerts);

  const seamX = [];
  for (let k = 1; k < p.segments; k++) seamX.push(xBodyStart + (bodyEnd - xBodyStart) * (k / p.segments));
  // Collars clamp the shell at real segment joints (a structural relation, not a
  // decoration); they also choose symmetric segment seams.
  const collarX = [];
  const collarCount = Math.min(p.rings, Math.max(1, p.segments - 1));
  const seamSlots = Math.max(1, p.segments - 1);
  for (let k = 0; k < collarCount; k++) {
    const slot = collarCount === 1 ? Math.floor(seamSlots / 2) : Math.round((k / (collarslotsGuard(seamSlots))) * (seamSlots - 1));
    collarX.push(seamX[Math.min(seamX.length - 1, Math.max(0, slot))]);
  }

  // ovoid body: spherical nose cap flows into a gently tapering egg body that opens
  // at the mouth. Not a fat cylinder.
  function baseRadiusAt(x, amp = 0) {
    if (x <= xCapEnd) {
      const d = xCapEnd - x;
      if (d >= capLen) return 0;
      return R0 * Math.sqrt(Math.max(0, 1 - (d / capLen) ** 2));
    }
    const along = clamp01((x - xBodyStart) / Math.max(1e-6, bodyEnd - xBodyStart));
    // ellipsoidal ovoid: the body keeps ~mouthFrac of the full radius at the mouth,
    // so the silhouette reads as a rounded capsule rather than a cut cylinder
    let r = R0 * Math.sqrt(Math.max(0.04, 1 - (1 - mouthFrac * mouthFrac) * along * along));
    const seg = along * p.segments;
    const frac = seg - Math.floor(seg);
    const ribAmp = 0.052 * (1 - 0.45 * clamp01(amp));
    r *= 1 + ribAmp * Math.pow(Math.sin(Math.PI * frac), 1.2);
    for (const sx of seamX) r *= 1 - 0.048 * Math.exp(-(((x - sx) / seamW) ** 2));
    if (x > bodyEnd) {
      const u = (x - bodyEnd) / Math.max(1e-6, xMouth - bodyEnd);
      r = lerp(r, mouthR, smooth(0, 1, u) * 0.98);
    }
    return r;
  }
  function collarMask(x) {
    let m = 0;
    for (const cx of collarX) m = Math.max(m, Math.exp(-(((x - cx) / (0.075 * L)) ** 2)));
    return m;
  }
  function outerRadiusAt(x, amp) {
    return baseRadiusAt(x, amp) * (1 + CAPSULE.inflationGrowth * amp * (1 - collarMask(x)));
  }
  function meridianMask(theta) {
    // six fine meridian seam grooves; real geometry, not texture paint
    let m = 0;
    for (let k = 0; k < 6; k++) {
      const centre = (k / 6) * TAU;
      const d = Math.abs(((theta - centre + Math.PI) % TAU + TAU) % TAU - Math.PI);
      m = Math.max(m, Math.exp(-((d / 0.040) ** 2)));
    }
    return m;
  }
  function meridianDepth(x) {
    const body = smooth(xCapEnd - 0.20, xCapEnd + 0.35, x) * (1 - smooth(xMouth - 0.40, xMouth - 0.03, x));
    return R0 * 0.014 * body;
  }
  function innerRadiusAt(x, amp) {
    return Math.max(0.008, outerRadiusAt(x, amp) - wall);
  }
  let xInnerEnd = xCapEnd;
  for (let x = xCapEnd; x > xNose; x -= 0.005) {
    if (outerRadiusAt(x, 0) - wall < wall * 0.85) { xInnerEnd = x; break; }
  }
  const innerAxial = [];
  for (let i = 0; i < M; i++) innerAxial.push(lerp(xMouth, xInnerEnd, i / (M - 1)));
  const innerAxialAt = (i) => innerAxial[Math.max(0, Math.min(M - 1, i))];

  // pinned collar rings: axial station nearest each collar becomes a fixed ring
  const collarRings = [];
  for (let k = 0; k < collarX.length; k++) {
    let bestI = 1, bestD = Infinity;
    for (let i = 1; i <= Ns; i++) {
      const d = Math.abs(lerp(xNose, xMouth, i / Ns) - collarX[k]);
      if (d < bestD) { bestD = d; bestI = i; }
    }
    const ring = outerRing(bestI);
    for (const v of ring) fixedMask[v] = 1;
    collarRings.push({ collar: k, station: bestI, ring });
  }

  sParam[NOSE] = 0;
  uv[NOSE * 2] = 0.5; uv[NOSE * 2 + 1] = 0;
  for (let i = 1; i <= Ns; i++) {
    const s = i / Ns;
    for (let j = 0; j < Nt; j++) {
      const v = OUT + (i - 1) * Nt + j;
      role[v] = 0; sParam[v] = s;
      uv[v * 2] = j / Nt; uv[v * 2 + 1] = s;
    }
  }
  for (let i = 1; i <= M; i++) {
    const f = i / M;
    for (let j = 0; j < Nt; j++) {
      const v = INN + (i - 1) * Nt + j;
      role[v] = 2; sParam[v] = f;
      uv[v * 2] = j / Nt; uv[v * 2 + 1] = 1 - f * 0.5;
      aoBias[v] = clamp01(0.24 + 0.64 * (1 - f) ** 1.25);
    }
  }
  role[CAP] = 3; aoBias[CAP] = 0.18;
  uv[CAP * 2] = 0.5; uv[CAP * 2 + 1] = 1;

  const indices = [];
  fanToRing({ idx: indices }, NOSE, outerRing(1), true);
  for (let i = 1; i < Ns; i++) bridge({ idx: indices }, outerRing(i), outerRing(i + 1));
  bridge({ idx: indices }, outerRing(Ns), innerRing(1));
  for (let i = 1; i < M; i++) bridge({ idx: indices }, innerRing(i), innerRing(i + 1));
  fanToRing({ idx: indices }, CAP, innerRing(M), false);
  const idx = new Uint32Array(indices);
  const neighbours = buildNeighbours(nVerts, idx);

  const sinkOf = () => 0.015 + p.contact * 0.10;
  const axisYAt = (x, amp) => {
    const sag = 0.060 * (1 - clamp01(amp)) ** 1.2 * Math.max(0, 1 - Math.abs((x - (xNose + xMouth) / 2) / (L / 2)) ** 2);
    return y0 - sinkOf() - sag;
  };
  const lensOf = (amp) => 1 + 0.015 * amp;
  function place(x, r, theta, amp) {
    const lens = lensOf(amp);
    const cx = (xNose + xMouth) / 2;
    const px = cx + (x - cx) * lens;
    const cy = axisYAt(x, amp);
    return [px, cy + Math.cos(theta) * r, Math.sin(theta) * r];
  }
  let colliders = [];

  function evaluate(amp, { withContact = true, smoothIterations } = {}) {
    const pos = new Float64Array(nVerts * 3);
    for (let j = 0; j < Nt; j++) {
      const theta = (j / Nt) * TAU + phase * 0.01;
      if (j === 0) {
        const [nx, ny, nz] = place(xNose, 0, theta, amp);
        pos[NOSE * 3] = nx; pos[NOSE * 3 + 1] = ny; pos[NOSE * 3 + 2] = nz;
      }
      for (let i = 1; i <= Ns; i++) {
        const x = lerp(xNose, xMouth, i / Ns);
        const v = OUT + (i - 1) * Nt + j;
        if (fixedMask[v] === 1) {
          const r = baseRadiusAt(x, 0);
          const cy = axisYAt(x, 0);
          pos[v * 3] = x;
          pos[v * 3 + 1] = cy + Math.cos(theta) * r;
          pos[v * 3 + 2] = Math.sin(theta) * r;
          continue;
        }
        const gather = 0.020 * R0 * collarMask(x) * Math.sin(theta * 15 + phase * 2.0) * p.seamDepth;
        const r = outerRadiusAt(x, amp) - meridianDepth(x) * meridianMask(theta) * p.seamDepth - gather;
        const [px, py, pz] = place(x, r, theta, amp);
        pos[v * 3] = px; pos[v * 3 + 1] = py; pos[v * 3 + 2] = pz;
      }
      for (let i = 1; i <= M; i++) {
        const x = innerAxialAt(i - 1);
        const r = innerRadiusAt(x, amp);
        const [px, py, pz] = place(x, r, theta, amp);
        const v = INN + (i - 1) * Nt + j;
        pos[v * 3] = px; pos[v * 3 + 1] = py; pos[v * 3 + 2] = pz;
      }
      if (j === 0) {
        const [px, py, pz] = place(xInnerEnd - 0.02, 0.0, theta, amp);
        pos[CAP * 3] = px; pos[CAP * 3 + 1] = py; pos[CAP * 3 + 2] = pz;
      }
    }
    let info = { depth: new Float32Array(nVerts), hit: new Uint8Array(nVerts) };
    if (withContact) info = resolveContacts(pos, colliders, { neighbours, fixedMask, smoothIterations: smoothIterations ?? 2 });
    return { positions: pos, contact: info };
  }

  function envelopeVolumeOf(positions) {
    let vol = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2];
      if (role[a] !== 0 || role[b] !== 0 || role[c] !== 0) continue;
      vol += flux(positions, a * 3, b * 3, c * 3);
    }
    const ring = outerRing(Ns);
    let cx = 0, cy = 0, cz = 0;
    for (const v of ring) { cx += positions[v * 3]; cy += positions[v * 3 + 1]; cz += positions[v * 3 + 2]; }
    cx /= Nt; cy /= Nt; cz /= Nt;
    for (let j = 0; j < Nt; j++) {
      const a = ring[j], b = ring[(j + 1) % Nt];
      const ax = positions[a * 3], ay = positions[a * 3 + 1], az = positions[a * 3 + 2];
      const bx = positions[b * 3], by = positions[b * 3 + 1], bz = positions[b * 3 + 2];
      vol += (cx * (ay * bz - az * by) + cy * (az * bx - ax * bz) + cz * (ax * by - ay * bx)) / 6;
    }
    return vol;
  }
  const volumeOf = (positions) => envelopeVolumeOf(positions);

  function makeColliders(freePositions) {
    const press = 0.02 + p.contact * 0.16;
    const list = [{ id: 'ground', kind: 'plane', y: 0, gap: p.gap, host: 'ground' }];
    let datumSum = 0, datumCount = 0;
    for (const side of [-1, 1]) {
      let bottom = Infinity;
      for (let v = OUT; v < OUT + Ns * Nt; v++) {
        const x = freePositions[v * 3];
        if (Math.abs(x - side * CAPSULE.saddleX) > CAPSULE.saddleHalfX) continue;
        bottom = Math.min(bottom, freePositions[v * 3 + 1]);
      }
      if (!Number.isFinite(bottom)) bottom = y0 - R0;
      const top = bottom + press;
      datumSum += top; datumCount++;
      list.push({
        id: `saddle.${side < 0 ? 'n' : 'p'}`, kind: 'supportRect',
        y: top, minX: side * CAPSULE.saddleX - CAPSULE.saddleHalfX, maxX: side * CAPSULE.saddleX + CAPSULE.saddleHalfX,
        minZ: -CAPSULE.saddleZ, maxZ: CAPSULE.saddleZ, gap: p.gap, host: 'saddle', top,
      });
    }
    colliders = list;
    return { colliders, cradleTop: datumSum / Math.max(1, datumCount), press, datum: datumSum / Math.max(1, datumCount) };
  }

  // Roller cradle: a short wood roller under the shell at each saddle station, on
  // steel end brackets. The contact flattening happens on the roller band. This is
  // a purpose-built stand, not a pile of blocks and not a hoop around the body.
  function hostFor() {
    const parts = [];
    const ampGuess = 0.6;
    const lens = lensOf(ampGuess);
    const cx = (xNose + xMouth) / 2;
    for (const side of [-1, 1]) {
      const x = side * CAPSULE.saddleX;
      const px = cx + (x - cx) * lens;
      const top = ctxCradleTops[side < 0 ? 0 : 1];
      const rollerR = 0.105;
      const rollerY = Math.max(rollerR * 0.66, top - rollerR * 0.70);
      parts.push({
        id: `support.roller.${side < 0 ? 'n' : 'p'}`, kind: 'cylinder',
        center: [px, rollerY, 0], axis: [0, 0, 1], length: 1.04, radius: rollerR, material: 'wood',
      });
      for (const zSide of [-1, 1]) {
        parts.push({
          id: `support.bracket.${side < 0 ? 'n' : 'p'}.${zSide < 0 ? 'n' : 'p'}`, kind: 'box',
          center: [px, rollerY / 2, zSide * 0.57], halfSize: [0.050, rollerY / 2, 0.020],
          rotation: [0, 0, 0], material: 'steel',
        });
        parts.push({
          id: `support.foot.${side < 0 ? 'n' : 'p'}.${zSide < 0 ? 'n' : 'p'}`, kind: 'box',
          center: [px, 0.012, zSide * 0.57], halfSize: [0.085, 0.012, 0.075],
          rotation: [0, 0, 0], material: 'steel',
        });
      }
    }
    for (let k = 0; k < collarX.length; k++) {
      const x = collarX[k];
      const r = baseRadiusAt(x, ampGuess);
      const px = cx + (x - cx) * lens;
      const cy = axisYAt(x, ampGuess);
      parts.push({ id: `collar.${k}`, kind: 'torus', center: [px, cy, 0], axis: [1, 0, 0], majorRadius: r + 0.030, minorRadius: 0.062, material: 'rust' });
      for (let b = 0; b < 10; b++) {
        const a = (b / 10) * TAU;
        parts.push({ id: `collar.bolt.${k}.${b}`, kind: 'cylinder', center: [px, cy + Math.cos(a) * (r + 0.115), Math.sin(a) * (r + 0.115)], axis: [0, Math.cos(a), Math.sin(a)], length: 0.042, radius: 0.016, material: 'steel' });
      }
    }
    const mouthX = cx + (xMouth - cx) * lens;
    const mouthRC = outerRadiusAt(xMouth, ampGuess) + 0.010;
    parts.push({ id: 'mouth.ring', kind: 'torus', center: [mouthX + 0.008, axisYAt(xMouth, ampGuess), 0], axis: [1, 0, 0], majorRadius: mouthRC + 0.010, minorRadius: 0.042, material: 'rust' });
    return parts;
  }

  const ctxCradleTop = { value: 0 };
  const ctxCradleTops = [0, 0];
  return {
    preset: 'capsule', p, nVerts, idx, uv, role, aoBias, neighbours, fixedMask,
    evaluate, volumeOf, makeColliders, hostFor, cradleTopRef: ctxCradleTop, cradleTops: ctxCradleTops, materialVolumeOf: (positions) => signedVolume(positions, idx),
    cap: { R0, L, wall, y0, xNose, xMouth, xCapEnd, xInnerEnd, collarX, collarRings, seamX, Ns, Nt, OUT, INN, CAP, outerRing, innerRing, baseRadiusAt, outerRadiusAt, innerRadiusAt, axisYAt, place, sParam },
    boundaryLoops: (positions) => {
      const loops = [];
      for (const info of collarRings) {
        const pts = new Float32Array(Nt * 3);
        for (let j = 0; j < Nt; j++) {
          const v = OUT + (info.station - 1) * Nt + j;
          for (let d = 0; d < 3; d++) pts[j * 3 + d] = positions[v * 3 + d];
        }
        loops.push({ id: `capsule.collar.${info.collar}`, kind: 'ring', fixed: true, points: pts });
      }
      return loops;
    },
  };
}

function collarslotsGuard(n) { return n <= 1 ? 1 : n - 1; }

function flux(pos, a, b, c) {
  const ax = pos[a], ay = pos[a + 1], az = pos[a + 2];
  const bx = pos[b], by = pos[b + 1], bz = pos[b + 2];
  const cx = pos[c], cy = pos[c + 1], cz = pos[c + 2];
  return (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
}

// ===========================================================================
// Shared sampling / stitch geometry.
// ===========================================================================

function makeSampler(fn) {
  // fn(param) -> [x,y,z]; returns {pos, normal} with a numeric surface normal.
  const eps = 1e-4;
  return (param) => {
    const p0 = fn(param);
    const p1 = fn([param[0] + eps, param[1]]);
    const p2 = fn([param[0], param[1] + eps]);
    const t1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const t2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    let n = [t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n = [n[0] / l, n[1] / l, n[2] / l];
    return { pos: p0, normal: n };
  };
}

function stitchPath(sampler, params, options = {}) {
  const spacing = options.spacing ?? 0.042;
  const length = options.length ?? 0.05;
  const width = options.width ?? 0.011;
  const out = [];
  let carry = 0;
  let prev = sampler(params[0]);
  for (let i = 1; i < params.length; i++) {
    const cur = sampler(params[i]);
    const d = [cur.pos[0] - prev.pos[0], cur.pos[1] - prev.pos[1], cur.pos[2] - prev.pos[2]];
    const segLen = Math.hypot(d[0], d[1], d[2]);
    if (segLen <= 1e-9) { prev = cur; continue; }
    const tangent = d.map((q) => q / segLen);
    let t = spacing - carry;
    while (t <= segLen) {
      const f = t / segLen;
      const center = [prev.pos[0] + d[0] * f, prev.pos[1] + d[1] * f, prev.pos[2] + d[2] * f];
      const normal = [lerp(prev.normal[0], cur.normal[0], f), lerp(prev.normal[1], cur.normal[1], f), lerp(prev.normal[2], cur.normal[2], f)];
      let up = [normal[1] * tangent[2] - normal[2] * tangent[1], normal[2] * tangent[0] - normal[0] * tangent[2], normal[0] * tangent[1] - normal[1] * tangent[0]];
      const ul = Math.hypot(up[0], up[1], up[2]) || 1;
      up = up.map((q) => q / ul);
      out.push({ center, tangent, normal, up, length, width, jitter: (hash(options.seed | 0, options.nonce | 0, i) - 0.5) * 0.14 });
      t += spacing;
    }
    carry = segLen - (t - spacing);
    prev = cur;
  }
  return out;
}

// A stitch is a small 3D thread bar (a box), not a flat painted quad: it keeps a
// lit top face and a small contact shadow at close range.
function addThreadBox(b, center, axes, half) {
  const [t, u, n] = axes;
  const [ht, hu, hn] = half;
  const face = (na, nb, axis, sgn) => {
    const a = [na[0] * hu, na[1] * hu, na[2] * hu];
    const c = [nb[0] * hn, nb[1] * hn, nb[2] * hn];
    const o = [axis[0] * ht * sgn, axis[1] * ht * sgn, axis[2] * ht * sgn];
    const c0 = [center[0] + o[0], center[1] + o[1], center[2] + o[2]];
    const idx = [];
    for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      idx.push(addVert(b, c0[0] + a[0] * sa + c[0] * sb, c0[1] + a[1] * sa + c[1] * sb, c0[2] + a[2] * sa + c[2] * sb, 0, 0, 1));
    }
    b.idx.push(idx[0], idx[1], idx[2], idx[0], idx[2], idx[3]);
  };
  // (t, u, n) is right-handed: u x n = t, n x t = u, t x u = n
  face(u, n, t, 1); face(n, u, t, -1);
  face(n, t, u, 1); face(t, n, u, -1);
  face(t, u, n, 1); face(u, t, n, -1);
}

function stitchGeometry(stitches) {
  if (!stitches.length) return null;
  const b = meshBuilder();
  for (const st of stitches) {
    const { center, tangent, normal, up, length, width } = st;
    const off = 0.0022;
    const jx = st.jitter || 0;
    const c = [
      center[0] + normal[0] * off + tangent[0] * length * jx,
      center[1] + normal[1] * off + tangent[1] * length * jx,
      center[2] + normal[2] * off + tangent[2] * length * jx,
    ];
    addThreadBox(b, c, [tangent, up, normal], [length / 2, width / 2, 0.0032]);
  }
  return finalizePart(b, false);
}

// ===========================================================================
// Finalisation per preset: parts, AO, seams, stitches, anchors, host, drift.
// ===========================================================================

function cushionFinalize(ctx, final) {
  const { p, idx, uv, role, seamMask, nVerts, param } = ctx;
  const grid = ctx.grid;
  const pos = final.positions;
  const contact = final.contact;
  const ao = new Float32Array(nVerts);
  for (let v = 0; v < nVerts; v++) {
    const m = Math.max(Math.abs(2 * param[v * 2] - 1), Math.abs(2 * param[v * 2 + 1] - 1));
    let a = 1;
    a -= 0.40 * p.seamDepth * seamMask[v];
    if (contact.depth[v] > 0) a -= 0.32 * clamp01(contact.depth[v] / 0.05);
    a -= 0.10 * Math.exp(-(((1 - m) / 0.06) ** 2));
    if (role[v] === 1) a *= 0.86;
    ao[v] = clamp(a, 0.26, 1);
  }
  const b = meshBuilder();
  for (let v = 0; v < nVerts; v++) addVert(b, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], uv[v * 2], uv[v * 2 + 1], ao[v]);
  b.idx.push(...idx);
  let membrane = finalizePart(b, false);
  if (signedVolume(membrane.positions, membrane.indices) < 0) membrane.indices = flipIndices(membrane.indices);
  const volume = Math.abs(signedVolume(membrane.positions, membrane.indices));
  const parts = [{ id: 'cushion.membrane', role: 'membrane', material: 'orange-cloth', color: '#c4632c', ...membrane }];

  const { Nu, Nv, W, D, boundary } = grid;
  const normals = cushionNormals(pos, grid, nVerts);
  const seams = [];
  const stitches = [];
  {
    for (let k = 1; k < p.panelsU; k++) {
      const u0 = k / p.panelsU;
      const params = [], pts = [];
      for (let i = 0; i <= 30; i++) {
        const v = 0.05 + 0.90 * (i / 30);
        const s = cushionSampleTop(pos, grid, normals, u0, v);
        params.push([u0, v]);
        if (i % 2 === 0) pts.push(...s.pos);
      }
      if (p.threads) stitches.push(...stitchPath(makeCushionSampler(pos, grid, normals), params, { spacing: 0.110, width: 0.010, length: 0.048, seed: p.seed, nonce: 100 + k }));
      seams.push({ id: `quilt.u.${k}`, kind: 'quilt', param: { u: u0 }, points: Float32Array.from(pts) });
    }
    for (let k = 1; k < p.panelsV; k++) {
      const v0 = k / p.panelsV;
      const params = [], pts = [];
      for (let i = 0; i <= 34; i++) {
        const u = 0.04 + 0.92 * (i / 34);
        const s = cushionSampleTop(pos, grid, normals, u, v0);
        params.push([u, v0]);
        if (i % 2 === 0) pts.push(...s.pos);
      }
      if (p.threads) stitches.push(...stitchPath(makeCushionSampler(pos, grid, normals), params, { spacing: 0.110, width: 0.010, length: 0.048, seed: p.seed, nonce: 200 + k }));
      seams.push({ id: `quilt.v.${k}`, kind: 'quilt', param: { v: v0 }, points: Float32Array.from(pts) });
    }
    // The welded rim seam is reported as data, but not stitched: a dash ring on a
    // curved bulge reads as debris rather than thread (review feedback).
    const rimPts = [];
    for (const idxv of boundary) {
      const u = param[idxv * 2], v = param[idxv * 2 + 1];
      const s = cushionSampleTop(pos, grid, normals, u, v);
      rimPts.push(...s.pos);
    }
    seams.push({ id: 'edge.rim', kind: 'edge', param: { rim: true }, points: Float32Array.from(rimPts) });
  }
  const stitchPart = stitchGeometry(stitches);
  if (stitchPart) parts.push({ id: 'cushion.stitches', role: 'stitch', material: 'thread-orange', color: '#8f4a24', ...stitchPart });

  const frameY = ctx.frameYRef.value;
  const host = ctx.hostFor();
  const anchors = [];
  anchors.push({ id: 'cushion.floor', kind: 'surface', position: [0, 0, 0], normal: [0, 1, 0], meta: { host: 'ground', note: 'study floor contact' } });
  for (const patch of final.contact.patches) {
    if (patch.colliderId === 'ground') continue;
    anchors.push({ id: `cushion.contact.${patch.colliderId}`, kind: 'surface', position: patch.center.map(round3), normal: [0, 1, 0], meta: { host: 'frame', note: `press contact patch, ${patch.count} vertices` } });
  }
  for (let i = 0; i < 4; i++) {
    const u = [0.04, 0.96, 0.96, 0.04][i], v = [0.04, 0.04, 0.96, 0.96][i];
    const s = cushionSampleTop(pos, grid, normals, u, v);
    anchors.push({ id: `cushion.corner.${i}`, kind: 'edge', position: s.pos.map(round3), normal: s.normal, meta: { host: 'cushion', note: 'rim corner, study anchor' } });
  }
  anchors.push({ id: 'frame.press', kind: 'surface', position: [0, round3(frameY), 0], normal: [0, 1, 0], meta: { host: 'frame', note: 'rigid press datum (study proxy)' } });
  return {
    parts, seams, boundary: [], host, anchors,
    seamCount: seams.length, stitchCount: stitches.length,
    volumeInfo: { envelope: volume, material: volume, cavity: 0 },
  };
}

function cushionNormals(pos, grid, nVerts) {
  const { Nu, Nv, W } = grid;
  const normals = new Float32Array(nVerts * 3);
  const count = (Nu + 1) * (Nv + 1);
  for (let j = 0; j <= Nv; j++) for (let i = 0; i <= Nu; i++) {
    const v = j * W + i;
    const i0 = Math.max(0, i - 1), i1 = Math.min(Nu, i + 1);
    const j0 = Math.max(0, j - 1), j1 = Math.min(Nv, j + 1);
    const A = (j * W + i1) * 3, B = (j * W + i0) * 3, C = (j1 * W + i) * 3, E = (j0 * W + i) * 3;
    const du = [pos[A] - pos[B], pos[A + 1] - pos[B + 1], pos[A + 2] - pos[B + 2]];
    const dv = [pos[C] - pos[E], pos[C + 1] - pos[E + 1], pos[C + 2] - pos[E + 2]];
    let nx = dv[1] * du[2] - dv[2] * du[1];
    let ny = dv[2] * du[0] - dv[0] * du[2];
    let nz = dv[0] * du[1] - dv[1] * du[0];
    const l = Math.hypot(nx, ny, nz) || 1;
    normals[v * 3] = nx / l; normals[v * 3 + 1] = ny / l; normals[v * 3 + 2] = nz / l;
  }
  return normals;
}

function cushionSampleTop(pos, grid, normals, u, v) {
  const { Nu, Nv, W } = grid;
  const x = clamp01(u) * Nu, y = clamp01(v) * Nv;
  const i = Math.min(Nu - 1, Math.floor(x)), j = Math.min(Nv - 1, Math.floor(y));
  const fu = x - i, fv = y - j;
  const w = [(1 - fu) * (1 - fv), fu * (1 - fv), (1 - fu) * fv, fu * fv];
  const vi = [j * W + i, j * W + i + 1, (j + 1) * W + i, (j + 1) * W + i + 1];
  const out = [0, 0, 0], n = [0, 0, 0];
  for (let c = 0; c < 4; c++) for (let d = 0; d < 3; d++) {
    out[d] += pos[vi[c] * 3 + d] * w[c];
    n[d] += normals[vi[c] * 3 + d] * w[c];
  }
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  return { pos: out, normal: [n[0] / l, n[1] / l, n[2] / l] };
}

function makeCushionSampler(pos, grid, normals) {
  return (q) => cushionSampleTop(pos, grid, normals, q[0], q[1]);
}

function membraneFinalize(ctx, final) {
  const { p, idx, uv, role, nVerts, rim } = ctx;
  const pos = final.positions;
  const contact = final.contact;
  const { R, t, rimCenterY, Nt, Nr, F0, F1, B0, B1, ringR, pleat, ringF, ringB, ballRadius } = rim;
  const ao = new Float32Array(nVerts);
  for (let v = 0; v < nVerts; v++) {
    let a = 1;
    a -= 0.32 * p.seamDepth * ctx.seamMask[v];
    if (contact.depth[v] > 0) a -= 0.30 * clamp01(contact.depth[v] / 0.05);
    const r = uv[v * 2 + 1];
    a -= 0.10 * Math.exp(-(((1 - r) / 0.10) ** 2)) * (0.4 + 0.6 * ctx.seamMask[v]);
    ao[v] = clamp(a, 0.24, 1);
  }
  const b = meshBuilder();
  for (let v = 0; v < nVerts; v++) addVert(b, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], uv[v * 2], uv[v * 2 + 1], ao[v]);
  b.idx.push(...idx);
  let membrane = finalizePart(b, false);
  let vol = signedVolume(membrane.positions, membrane.indices);
  if (vol < 0) { membrane.indices = flipIndices(membrane.indices); vol = -vol; }
  const parts = [{ id: 'membrane.bag', role: 'membrane', material: 'white-cloth', color: '#ece6d8', ...membrane }];

  // numeric sampler over the final front skin
  const rings = [];
  for (let i = 1; i <= Nr; i++) rings.push(ringF(i));
  const posAt = (q) => {
    const theta = q[0], r = clamp(q[1], 0, 1);
    if (r >= 1 - 1e-9) {
      const j = Math.round((theta / TAU) * Nt) % Nt;
      const v = rings[Nr - 1] + ((j + Nt) % Nt);
      return [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
    }
    const g = r * Nr;
    const i = clamp(Math.floor(g), 0, Nr - 2);
    const f = g - i;
    const jf = (theta / TAU) * Nt;
    const j = Math.floor(((jf % Nt) + Nt) % Nt), fj = jf - Math.floor(jf);
    const w = [(1 - f) * (1 - fj), f * (1 - fj), (1 - f) * fj, f * fj];
    // corner order is [ring_i j, ring_i j+1, ring_i+1 j, ring_i+1 j+1]
    const ids = [rings[i] + j, rings[i] + (j + 1) % Nt, rings[i + 1] + j, rings[i + 1] + (j + 1) % Nt];
    const ww = [(1 - f) * (1 - fj), (1 - f) * fj, f * (1 - fj), f * fj];
    const out = [0, 0, 0];
    for (let c = 0; c < 4; c++) for (let d = 0; d < 3; d++) out[d] += pos[ids[c] * 3 + d] * ww[c];
    return out;
  };
  const sampler = makeSampler(posAt);
  // fix the normal to point out of the front skin (+Z hemisphere)
  const oriented = (q) => {
    const s = sampler(q);
    if (s.normal[2] < 0) s.normal = s.normal.map((v) => -v);
    return s;
  };
  const stitches = [];
  const seams = [];
  {
    // clamp seam: stitched just inside the ring, on the visible front skin
    const ringParams = [];
    for (let j = 0; j <= Nt; j++) ringParams.push([((j % Nt) / Nt) * TAU, 0.88]);
    if (p.threads) {
      const clampStitches = stitchPath(oriented, ringParams, { spacing: 0.210, width: 0.011, length: 0.070, seed: p.seed, nonce: 400 });
      for (const st of clampStitches) stitches.push(st);
    }
    const pts = [];
    for (let j = 0; j <= Nt; j += 2) {
      const q = oriented([((j % Nt) / Nt) * TAU, 0.88]);
      pts.push(...q.pos);
    }
    seams.push({ id: 'clamp.front', kind: 'clamp', param: { ring: true }, points: Float32Array.from(pts) });
    // four radial tape seams running rim -> pole
    for (let k = 0; k < 4; k++) {
      const theta = (k / 4) * TAU + Math.PI / 4;
      const params = [], pts = [];
      for (let i = 0; i <= 30; i++) {
        const r = 0.94 - (0.70 * i) / 30;
        params.push([theta, r]);
        if (i % 2 === 0) { const s = oriented([theta, r]); pts.push(...s.pos); }
      }
      if (p.threads) stitches.push(...stitchPath(oriented, params, { spacing: 0.190, width: 0.011, length: 0.064, seed: p.seed, nonce: 600 + k }));
      seams.push({ id: `tape.${k}`, kind: 'seam', param: { theta, kind: 'front-tape' }, points: Float32Array.from(pts) });
    }
  }
  const stitchPart = stitchGeometry(stitches);
  if (stitchPart) parts.push({ id: 'membrane.stitches', role: 'stitch', material: 'thread-white', color: '#b8ad97', ...stitchPart });
  const host = ctx.hostFor(ctx.colliderInfo);
  const boundary = ctx.boundaryLoops(pos);
  return { parts, seams, boundary, host, seamCount: seams.length, stitchCount: stitches.length, volumeInfo: { envelope: vol, material: vol, cavity: 0 } };
}

function capsuleFinalize(ctx, final) {
  const { p, idx, uv, role, aoBias, nVerts, cap } = ctx;
  const pos = final.positions;
  const contact = final.contact;
  const { R0, L, y0, xNose, xMouth, collarX, seamX, Ns, Nt, OUT, INN, CAP, outerRing, innerRing, baseRadiusAt } = cap;
  const ao = new Float32Array(nVerts);
  for (let v = 0; v < nVerts; v++) {
    let a = 1;
    if (role[v] === 0) {
      const x = xNose + uv[v * 2 + 1] * L;
      let seam = 0;
      for (const sx of seamX) seam = Math.max(seam, Math.exp(-(((x - sx) / (0.0016 * L)) ** 2)));
      let collar = 0;
      for (const cx of collarX) collar = Math.max(collar, Math.exp(-(((x - cx) / (0.03 * L)) ** 2)));
      a -= 0.32 * p.seamDepth * seam;
      a -= 0.14 * collar;
      if (contact.depth[v] > 0) a -= 0.30 * clamp01(contact.depth[v] / 0.06);
      a -= 0.10 * Math.exp(-(((xMouth - x) / 0.12) ** 2));
    } else {
      a = aoBias[v];
    }
    ao[v] = clamp(a, 0.20, 1);
  }
  const b = meshBuilder();
  for (let v = 0; v < nVerts; v++) addVert(b, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], uv[v * 2], uv[v * 2 + 1], ao[v]);
  b.idx.push(...idx);
  let shell = finalizePart(b, false);
  let matVol = signedVolume(shell.positions, shell.indices);
  if (matVol < 0) { shell.indices = flipIndices(shell.indices); matVol = -matVol; }
  const materialVolume = matVol;
  const envelopeVolume = Math.abs(ctx.volumeOf(shell.positions));
  const parts = [{ id: 'capsule.shell', role: 'membrane', material: 'white-shell', color: '#e9e2d3', ...shell }];

  // sampler over final outer skin
  const ringIds = [];
  for (let i = 1; i <= Ns; i++) ringIds.push(outerRing(i));
  const posAt = (q) => {
    const s = clamp(q[0], 0, 1), theta = q[1];
    const g = s * Ns;
    const i = clamp(Math.floor(g) - 1, 0, Ns - 2);
    const f = g - (i + 1);
    const jf = (theta / TAU) * Nt;
    const j = Math.floor(((jf % Nt) + Nt) % Nt), fj = jf - Math.floor(jf);
    const w = [(1 - f) * (1 - fj), f * (1 - fj), (1 - f) * fj, f * fj];
    const ids = [ringIds[i][j], ringIds[i][(j + 1) % Nt], ringIds[i + 1][j], ringIds[i + 1][(j + 1) % Nt]];
    const ww = [(1 - f) * (1 - fj), (1 - f) * fj, f * (1 - fj), f * fj];
    const out = [0, 0, 0];
    for (let c = 0; c < 4; c++) for (let d = 0; d < 3; d++) out[d] += pos[ids[c] * 3 + d] * ww[c];
    return out;
  };
  const samplerBase = makeSampler(posAt);
  const oriented = (q) => {
    const s = samplerBase(q);
    const axisY = cap.axisYAt(xNose + q[0] * L, ctx.finalAmp ?? 0.6);
    const radial = [0, s.pos[1] - axisY, s.pos[2]];
    const dot = radial[0] * s.normal[0] + radial[1] * s.normal[1] + radial[2] * s.normal[2];
    if (dot < 0) s.normal = s.normal.map((v) => -v);
    return s;
  };
  const stitches = [];
  const seams = [];
  {
    for (const sx of seamX) {
      const s = (sx - xNose) / L;
      const params = [], pts = [];
      for (let j = 0; j <= Nt; j++) {
        const theta = ((j % Nt) / Nt) * TAU;
        params.push([s, theta]);
        if (j % 2 === 0) { const q = oriented([s, theta]); pts.push(...q.pos); }
      }
      if (p.threads) stitches.push(...stitchPath(oriented, params, { spacing: 0.300, width: 0.011, length: 0.085, seed: p.seed, nonce: 700 + Math.round(s * 100) }));
      seams.push({ id: `segment.${Math.round(s * 1000)}`, kind: 'segment', param: { s }, points: Float32Array.from(pts) });
    }
    for (let k = 0; k < 6; k++) {
      const theta = (k / 6) * TAU;
      const params = [], pts = [];
      for (let i = 0; i <= 40; i++) {
        const s = 0.07 + 0.90 * (i / 40);
        params.push([s, theta]);
        if (i % 2 === 0) { const q = oriented([s, theta]); pts.push(...q.pos); }
      }
      if (p.threads) stitches.push(...stitchPath(oriented, params, { spacing: 0.380, width: 0.011, length: 0.080, seed: p.seed, nonce: 800 + k }));
      seams.push({ id: `meridian.${k}`, kind: 'meridian', param: { theta }, points: Float32Array.from(pts) });
    }
  }
  const stitchPart = stitchGeometry(stitches);
  if (stitchPart) parts.push({ id: 'capsule.stitches', role: 'stitch', material: 'thread-white', color: '#b8ad97', ...stitchPart });
  const host = ctx.hostFor();
  const boundary = ctx.boundaryLoops(pos);
  return { parts, seams, boundary, host, seamCount: seams.length, stitchCount: stitches.length, volumeInfo: { envelope: envelopeVolume, material: materialVolume, cavity: envelopeVolume - materialVolume } };
}

const round3 = (v) => Math.round(v * 1000) / 1000;

// ===========================================================================
// Public generate()
// ===========================================================================

export function generatePressureMembrane(options = {}) {
  const p = resolveParams(options);
  const seed = p.seed >>> 0;
  const ctx = p.preset === 'cushion' ? prepareCushion(p) : p.preset === 'membrane' ? prepareMembrane(p) : prepareCapsule(p);
  const vertexLimit = 90000, triangleLimit = 170000;
  if (ctx.nVerts > vertexLimit) throw new RangeError(`vertex budget exceeded: ${ctx.nVerts} > ${vertexLimit}`);
  if (ctx.idx.length / 3 > triangleLimit) throw new RangeError(`triangle budget exceeded: ${ctx.idx.length / 3} > ${triangleLimit}`);

  // geometric volume targets: V0 = relaxed envelope, V1 = fully inflated envelope
  const v0 = Math.abs(ctx.volumeOf(ctx.evaluate(0, { withContact: false }).positions));
  const v1 = Math.abs(ctx.volumeOf(ctx.evaluate(1, { withContact: false }).positions));
  const targetVolume = v0 + (v1 - v0) * p.inflation;
  // Rigid parts are placed against the *contact-solved* shape: a frame lashed over
  // the cushion sits at the height of the inflated specimen, so the same air
  // volume is redistributed instead of the lobes swallowing the frame. Two or
  // three fixed-point placements are enough; the datum change is measured.
  // One cheap free-shape evaluation seeds the first rigid placement; the placement
  // is then corrected against the contact-solved silhouette (a press follows the
  // inflated apex, a cradle supports from the un-contacted lower profile).
  const freeTarget = ctx.evaluate(p.inflation, { withContact: false });
  let bound = ctx.makeColliders(freeTarget.positions);
  let solve = null;
  let final = null;
  let placements = 0;
  const placementIterations = p.preset === 'capsule' ? 1 : 2;
  for (let iter = 0; iter < placementIterations; iter++) {
    placements = iter + 1;
    ctx.colliderInfo = bound;
    if (ctx.frameYRef) ctx.frameYRef.value = bound.frameY;
    if (ctx.cradleTopRef) ctx.cradleTopRef.value = bound.cradleTop;
    solve = solveAmplitude((a) => ctx.volumeOf(ctx.evaluate(a, { withContact: true, smoothIterations: 1 }).positions), targetVolume, { iterations: p.solverIterations });
    final = ctx.evaluate(solve.amplitude, { withContact: true, smoothIterations: 3 });
    if (iter === placementIterations - 1) break;
    const next = ctx.makeColliders(final.positions);
    if (Math.abs(next.datum - bound.datum) < 0.002) break;
    bound = next;
  }
  ctx.colliderInfo = bound;
  if (ctx.frameYRef) ctx.frameYRef.value = bound.frameY;
  if (ctx.cradleTopRef) ctx.cradleTopRef.value = bound.cradleTop;
  if (ctx.cradleTops) {
    for (const c of bound.colliders) {
      if (c.id === 'saddle.n') ctx.cradleTops[0] = c.top;
      if (c.id === 'saddle.p') ctx.cradleTops[1] = c.top;
    }
  }
  const colliders = bound.colliders;
  // The solver evaluates with a cheap shoulder smoothing budget; the render mesh
  // uses the full one. Correct the last fraction of a percent on the final shape.
  let finalVolume = Math.abs(ctx.volumeOf(final.positions));
  if (Math.abs(finalVolume - targetVolume) / targetVolume > 0.002) {
    const a2 = Math.max(0, Math.min(2.2, solve.amplitude * (targetVolume / finalVolume)));
    const second = ctx.evaluate(a2, { withContact: true, smoothIterations: 3 });
    const v2 = Math.abs(ctx.volumeOf(second.positions));
    if (Math.abs(v2 - targetVolume) < Math.abs(finalVolume - targetVolume)) {
      final = second;
      finalVolume = v2;
      solve.amplitude = a2;
    }
  }
  ctx.finalAmp = solve.amplitude;
  const contactInfo = contactSummary(colliders, final.positions, final.contact);
  final.contact.patches = contactInfo.patches;
  final.contact.contactVertices = contactInfo.contactVertices;

  const fin = p.preset === 'cushion' ? cushionFinalize(ctx, final) : p.preset === 'membrane' ? membraneFinalize(ctx, final) : capsuleFinalize(ctx, final);
  const membranePart = fin.parts.find((part) => part.role === 'membrane');
  const audit = analyzeClosed(membranePart.positions, membranePart.indices, ctx.nVerts);
  const signed = signedVolume(membranePart.positions, membranePart.indices);

  let maxBoundaryDrift = 0;
  const loops = fin.boundary || [];
  if (loops.length) {
    const a0 = ctx.evaluate(0, { withContact: false });
    const loops0 = ctx.boundaryLoops(a0.positions);
    if (typeof process !== 'undefined' && process.env.G05_DEBUG) {
      for (let i = 0; i < loops.length; i++) {
        const A = loops[i].points, B = loops0[i].points;
        let max = 0, at = 0;
        for (let k = 0; k < Math.min(A.length, B.length); k++) { const d = Math.abs(A[k] - B[k]); if (d > max) { max = d; at = k; } }
        console.log('DBG loop', i, 'maxdiff', max, 'at', at, A.slice(0, 3), B.slice(0, 3));
      }
    }
    for (let i = 0; i < Math.min(loops.length, loops0.length); i++) {
      const A = loops[i].points, B = loops0[i].points;
      for (let k = 0; k < Math.min(A.length, B.length); k += 3) {
        const d = Math.hypot(A[k] - B[k], A[k + 1] - B[k + 1], A[k + 2] - B[k + 2]);
        if (d > maxBoundaryDrift) maxBoundaryDrift = d;
      }
    }
  }

  let anchors;
  if (p.preset === 'cushion') anchors = fin.anchors;
  else if (p.preset === 'membrane') {
    const { R, rimCenterY, t } = ctx.rim;
    anchors = [];
    for (let k = 0; k < p.clamps; k++) {
      const a = (k / p.clamps) * TAU;
      anchors.push({
        id: `membrane.clamp.${k}`, kind: 'clamp',
        position: [round3(Math.cos(a) * R), round3(rimCenterY + Math.sin(a) * R), round3(t / 2)],
        normal: [Math.cos(a), Math.sin(a), 0], radius: 0.06,
        meta: { host: 'clamp.ring', note: 'fixed rim clamp, zero drift across inflation' },
      });
    }
    if (final.contact.patches.length) {
      const patch = final.contact.patches[0];
      anchors.push({ id: 'membrane.indenter.contact', kind: 'surface', position: patch.center.map(round3), normal: [0, 0, 1], meta: { host: 'indenter', note: 'sphere contact patch' } });
    }
    anchors.push({ id: 'membrane.portal', kind: 'surface', position: [0, round3(rimCenterY), -0.17], normal: [0, 0, -1], meta: { host: 'portal.frame', note: 'rigid portal datum (study proxy)' } });
  } else {
    const { R0, L, y0, xNose, xMouth, collarX, outerRing, Ns, Nt, outerRadiusAt, axisYAt } = ctx.cap;
    anchors = [];
    for (let k = 0; k < collarX.length; k++) {
      const x = collarX[k];
      anchors.push({
        id: `capsule.collar.${k}`, kind: 'ring',
        position: [round3(x), round3(axisYAt(x, solve.amplitude)), 0], normal: [1, 0, 0],
        radius: round3(outerRadiusAt(x, solve.amplitude) + 0.06),
        meta: { host: 'collar.ring', note: 'pinned shell ring (fixed boundary)' },
      });
    }
    let cx = 0, cy = 0, cz = 0;
    const mouthRing = outerRing(Ns);
    for (const v of mouthRing) { cx += final.positions[v * 3]; cy += final.positions[v * 3 + 1]; cz += final.positions[v * 3 + 2]; }
    anchors.push({ id: 'capsule.mouth', kind: 'edge', position: [round3(cx / Nt), round3(cy / Nt), round3(cz / Nt)], normal: [1, 0, 0], meta: { host: 'shell', note: 'open mouth rim, boundary loop of the cavity' } });
    for (const patch of final.contact.patches) {
      if (patch.colliderId === 'ground') continue;
      anchors.push({ id: `capsule.contact.${patch.colliderId}`, kind: 'surface', position: patch.center.map(round3), normal: [0, -1, 0], meta: { host: 'cradle', note: `rigid cradle contact, ${patch.count} vertices` } });
    }
    anchors.push({ id: 'capsule.cradle.top', kind: 'surface', position: [0, round3(ctx.colliderInfo.cradleTop), 0], normal: [0, 1, 0], meta: { host: 'cradle', note: 'rigid cradle top datum (study proxy)' } });
  }

  const stats = {
    vertices: fin.parts.reduce((n, part) => n + part.positions.length / 3, 0),
    triangles: fin.parts.reduce((n, part) => n + part.indices.length / 3, 0),
    membraneVertices: membranePart.positions.length / 3,
    membraneTriangles: membranePart.indices.length / 3,
    closed: audit.closed,
    manifold: audit.manifold,
    oriented: audit.oriented && signed > 0,
    edges: audit.edges,
    nonFinite: audit.nonFinite,
    degenerate: audit.degenerate,
    volume: Number(fin.volumeInfo.envelope.toFixed(6)),
    materialVolume: Number(fin.volumeInfo.material.toFixed(6)),
    cavityVolume: Number(fin.volumeInfo.cavity.toFixed(6)),
    seams: fin.seamCount,
    stitches: fin.stitchCount,
    boundaryLoops: loops.length,
    maxBoundaryDrift: Number(maxBoundaryDrift.toFixed(8)),
    maxPenetration: Number(contactInfo.maxPenetration.toFixed(8)),
    maxResolvedDisplacement: Number(contactInfo.maxResolved.toFixed(6)),
    contactVertices: contactInfo.contactVertices,
    contactPatches: contactInfo.patches.length,
    inflation: {
      targetVolume: Number(targetVolume.toFixed(6)),
      solvedVolume: Number(finalVolume.toFixed(6)),
      residual: Number(solve.residual.toFixed(6)),
      amplitude: Number(solve.amplitude.toFixed(6)),
      iterations: solve.iterations,
      capped: solve.capped,
      placements,
    },
    budget: { vertexLimit, triangleLimit, ok: true },
  };

  return {
    version: KERNEL_VERSION,
    preset: p.preset,
    seed,
    params: p,
    bounds: computeBounds(fin.parts),
    anchors,
    parts: fin.parts,
    seams: fin.seams,
    boundaryLoops: loops,
    host: fin.host,
    contact: {
      colliders: colliders.map((c) => ({ ...c })),
      maxPenetration: stats.maxPenetration,
      maxResolvedDisplacement: stats.maxResolvedDisplacement,
      contactVertices: contactInfo.contactVertices,
      patches: contactInfo.patches,
      gap: p.gap,
      method: 'geometric projection + bounded shoulder smoothing',
      units: 'study units (about 1 = 1 m); no physical pressure unit is claimed',
    },
    stats,
  };
}
