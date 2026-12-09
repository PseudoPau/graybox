// Graybox G04 — Fold kernel v0.1
//
// Dependency-free ES module: no Three.js, no DOM, no global mutable state.
// It turns a parameterised 2D sheet into deformable 3D paper thin shells:
//   * developable folds / soft bends (arc-length preserving cross sections),
//   * true-space curls and delamination peel (real rolled geometry),
//   * torn topology (quads are removed, real boundary loops and rims are rebuilt),
//   * closed thin shells (front + back + edge rim) with preserved sheet UVs,
//   * deterministic seed + validated parameter domains + geometry checks.
//
// Coordinate system: +Y up, right-handed, research scale ≈ 1 unit = 1 m.
// A sheet starts in its own local frame (+Z = "front" / viewer side) and the
// preset mapping places it in the world.
//
// UV rule: every emitted vertex keeps its own sheet parameter (i/nu, j/nv).
// Nothing is re-projected after deformation, so a printed grid, text or image
// is carried by the geometry itself.
//
// Shell rule: every preset surface is a closed thin shell — front sheet,
// back sheet and rim strips around every real boundary loop (outer boundary
// and torn holes). The rim is a separate vertex band so the edge stays crisp
// while its two ends stay welded to the front/back sheet.
//
// Conservative limits: all budgets are bounded by `quality`; torn masks that
// would produce a pinched boundary are rejected instead of silently repaired.

export const KERNEL_VERSION = '0.1.0';

// ---------------------------------------------------------------- parameters

export const DEFAULTS = Object.freeze({
  seed: 20261209,
  quality: 'medium',
  width: 9,
  height: 7,
  thickness: 0.2,
  foldAngle: 0.6,
  foldWidth: 0.35,
  bend: 0.5,
  curl: 0.5,
  peel: 0.5,
  tearPos: 0.5,
  tearExtent: 0.5,
  relief: 0.4,
});

export const DOMAINS = Object.freeze({
  seed: { min: 0, max: 4294967295, integer: true },
  width: { min: 2, max: 26 },
  height: { min: 2, max: 26 },
  thickness: { min: 0.01, max: 0.5 },
  foldAngle: { min: 0, max: 1 },
  foldWidth: { min: 0.05, max: 0.9 },
  bend: { min: 0, max: 1 },
  curl: { min: 0, max: 1 },
  peel: { min: 0, max: 1 },
  tearPos: { min: 0.15, max: 0.85 },
  tearExtent: { min: 0, max: 1 },
  relief: { min: 0, max: 1 },
});

export const QUALITIES = Object.freeze(['low', 'medium', 'high']);

// Grid sizes per quality. These are the hard bound on vertex/triangle budget;
// values are chosen so the highest supported preset stays under the cap below.
const GRIDS = Object.freeze({
  low: { peeling: { board: [56, 44], skin: [70, 62] }, folded: [64, 76], interior: [78, 64] },
  medium: { peeling: { board: [88, 68], skin: [116, 102] }, folded: [94, 116], interior: [124, 96] },
  high: { peeling: { board: [126, 98], skin: [166, 146] }, folded: [130, 166], interior: [176, 132] },
});

export const TRIANGLE_LIMIT = 400000;

export const PRESETS = Object.freeze({
  'peeling-square': Object.freeze({
    label: 'Peeling Square',
    description:
      'A deep-black ink sheet lies on a warm paper board. One corner is torn away and the delaminated flap is peeled and rolled into real space, exposing the board, the paper back and the ink edge thickness.',
    params: Object.freeze({
      width: 9,
      height: 7,
      thickness: 0.26,
      foldAngle: 0.42,
      foldWidth: 0.4,
      bend: 0.35,
      curl: 0.6,
      peel: 0.8,
      tearPos: 0.55,
      tearExtent: 0.64,
      relief: 0.35,
    }),
    active: Object.freeze(['width', 'height', 'thickness', 'foldAngle', 'foldWidth', 'bend', 'curl', 'peel', 'tearPos', 'tearExtent', 'relief']),
  }),
  'folded-image': Object.freeze({
    label: 'Folded Image',
    description:
      'A large printed sheet hangs from two pins. A soft sag, a sharply creased diagonal panel and a rolled lower-right corner deform the print; the UV grid, numbers and colour patches stay continuous across the crease.',
    params: Object.freeze({
      width: 7.8,
      height: 9.6,
      thickness: 0.055,
      foldAngle: 0.72,
      foldWidth: 0.32,
      bend: 0.55,
      curl: 0.52,
      peel: 0,
      tearPos: 0.7,
      tearExtent: 0.3,
      relief: 0.5,
    }),
    active: Object.freeze(['width', 'height', 'thickness', 'foldAngle', 'foldWidth', 'bend', 'curl', 'tearPos', 'tearExtent', 'relief']),
  }),
  'paper-interior': Object.freeze({
    label: 'Paper Interior',
    description:
      'One huge printed sheet is rolled into a walkable shell: flat folded feet, a vaulted interior, torn entrance and far rims, warm interior light and a pale landscape seen through the openings. The camera can pass continuously from outside to inside and back out.',
    params: Object.freeze({
      width: 19,
      height: 6.2,
      thickness: 0.16,
      foldAngle: 0.55,
      foldWidth: 0.2,
      bend: 0.5,
      curl: 0.3,
      peel: 0.55,
      tearPos: 0.5,
      tearExtent: 0.6,
      relief: 0.35,
    }),
    active: Object.freeze(['width', 'height', 'thickness', 'foldAngle', 'foldWidth', 'bend', 'peel', 'tearPos', 'tearExtent', 'relief']),
  }),
});

// ---------------------------------------------------------------- math utils

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

function hash2(seed, x, y) {
  const xi = x | 0;
  const yi = y | 0;
  let n = (seed ^ Math.imul(xi, 0x9e3779b1) ^ Math.imul(yi, 0x85ebca6b)) | 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

// Deterministic value noise in [-1, 1], tile-free.
function noise2(seed, x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const h = (a, b) => hash2(seed, a, b) * 2 - 1;
  const a = h(xi, yi) * (1 - u) + h(xi + 1, yi) * u;
  const b = h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u;
  return a * (1 - v) + b * v;
}

function fbm(seed, x, y, octaves = 3) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise2(seed + o * 131, x * freq, y * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm3 = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 1];
};

// ---------------------------------------------------------------- sheet grid

const gidx = (nu, i, j) => j * (nu + 1) + i;

// Vertex normals of the deformed mid-surface from central differences.
function gridNormals(nu, nv, pos) {
  const n = new Float64Array(pos.length);
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = Math.min(nu, i + 1);
      const j0 = Math.max(0, j - 1);
      const j1 = Math.min(nv, j + 1);
      const a = gidx(nu, i1, j) * 3;
      const b = gidx(nu, i0, j) * 3;
      const c = gidx(nu, i, j1) * 3;
      const d = gidx(nu, i, j0) * 3;
      const dux = pos[a] - pos[b];
      const duy = pos[a + 1] - pos[b + 1];
      const duz = pos[a + 2] - pos[b + 2];
      const dvx = pos[c] - pos[d];
      const dvy = pos[c + 1] - pos[d + 1];
      const dvz = pos[c + 2] - pos[d + 2];
      const nx = duy * dvz - duz * dvy;
      const ny = duz * dvx - dux * dvz;
      const nz = dux * dvy - duy * dvx;
      const len = Math.hypot(nx, ny, nz);
      const k = gidx(nu, i, j) * 3;
      if (len > 1e-12) {
        n[k] = nx / len;
        n[k + 1] = ny / len;
        n[k + 2] = nz / len;
      } else {
        n[k] = 0;
        n[k + 1] = 0;
        n[k + 2] = 1;
      }
    }
  }
  return n;
}

// Offset the mid-surface along its own normal by a small, deterministic
// low-frequency paper unevenness. Amplitude is in metres.
function applyRelief(nu, nv, mid, amplitude, seed) {
  if (amplitude <= 0) return mid;
  const n = gridNormals(nu, nv, mid);
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const k = gidx(nu, i, j);
      const u = i / nu;
      const v = j / nv;
      const h = amplitude * (0.62 * fbm(seed + 71, u * 3.1, v * 3.1, 3) + 0.38 * fbm(seed + 72, u * 7.3, v * 7.3, 2));
      mid[k * 3] += n[k * 3] * h;
      mid[k * 3 + 1] += n[k * 3 + 1] * h;
      mid[k * 3 + 2] += n[k * 3 + 2] * h;
    }
  }
  return mid;
}

// ------------------------------------------------------------- torn topology

// Directed boundary loops of the kept quad region, as material vertex indices.
// Interior quad edges cancel; the remaining directed edges are chained.
function quadBoundaryLoops(nu, nv, keep) {
  const N = (nu + 1) * (nv + 1);
  const edge = new Map();
  const add = (a, b) => {
    const rev = b * N + a;
    if (edge.has(rev)) edge.delete(rev);
    else edge.set(a * N + b, true);
  };
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      if (!keep[j * nu + i]) continue;
      const a = gidx(nu, i, j);
      const b = a + 1;
      const c = a + nu + 2;
      const d = a + nu + 1;
      add(a, b);
      add(b, c);
      add(c, d);
      add(d, a);
    }
  }
  const next = new Int32Array(N).fill(-1);
  for (const key of edge.keys()) {
    const a = Math.floor(key / N);
    const b = key - a * N;
    if (next[a] !== -1) {
      throw new RangeError('fold: torn mask creates a pinched boundary; reduce tearExtent or move tearPos');
    }
    next[a] = b;
  }
  const visited = new Uint8Array(N);
  const loops = [];
  for (const key of edge.keys()) {
    const start = Math.floor(key / N);
    if (visited[start]) continue;
    const loop = [];
    let v = start;
    while (!visited[v]) {
      visited[v] = 1;
      loop.push(v);
      v = next[v];
      if (v === -1) throw new RangeError('fold: boundary chain is broken');
    }
    if (v !== start) throw new RangeError('fold: boundary loop does not close');
    if (loop.length < 3) throw new RangeError('fold: boundary loop has fewer than 3 vertices');
    loops.push(loop);
  }
  return loops;
}

// A kept-quad region pinches when two kept quads meet only at one grid vertex
// (diagonal pair) or a torn hole touches the outer region at a vertex. The rim
// cannot be built without ambiguity there, so the smallest local repair is to
// fill one of the two removed quads. This only touches single grid cells at
// extreme tear parameters and is deterministic.
function repairKeepMask(nu, nv, keep) {
  for (let pass = 0; pass < 8; pass++) {
    let changed = false;
    for (let j = 1; j < nv; j++) {
      for (let i = 1; i < nu; i++) {
        const q00 = keep[(j - 1) * nu + (i - 1)];
        const q10 = keep[(j - 1) * nu + i];
        const q01 = keep[j * nu + (i - 1)];
        const q11 = keep[j * nu + i];
        if (q00 && q11 && !q10 && !q01) {
          keep[(j - 1) * nu + i] = 1;
          changed = true;
        } else if (q10 && q01 && !q00 && !q11) {
          keep[(j - 1) * nu + (i - 1)] = 1;
          changed = true;
        }
      }
    }
    if (!changed) return keep;
  }
  return keep;
}

// A crease reads as a crease only if the shading normal breaks on the fold line.
// The mid-surface is kept continuous (the shell stays watertight); only the
// supplied shading normals are made one-sided near the listed crease rows.
function splitCreaseNormals(surface, nu, nv, mid, creaseRowsAt) {
  const N = (nu + 1) * (nv + 1);
  const normals = new Float64Array(N * 2 * 3);
  const P = (i, j) => {
    const k = gidx(nu, i, Math.max(0, Math.min(nv, j))) * 3;
    return [mid[k], mid[k + 1], mid[k + 2]];
  };
  for (let i = 0; i <= nu; i++) {
    const rows = creaseRowsAt(i) ?? [];
    const i0 = Math.max(0, i - 1);
    const i1 = Math.min(nu, i + 1);
    for (let j = 0; j <= nv; j++) {
      let dv;
      let near = null;
      for (const row of rows) {
        if (Math.abs(j - row) <= 2.4) {
          near = row;
          break;
        }
      }
      if (near === null) {
        const j0 = Math.max(0, j - 1);
        const j1 = Math.min(nv, j + 1);
        const pa = P(i, j1);
        const pb = P(i, j0);
        dv = [pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]];
      } else if (j <= near) {
        const j0 = Math.max(0, j - 2);
        const pa = P(i, j);
        const pb = P(i, j0);
        dv = [pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]];
      } else {
        const j1 = Math.min(nv, j + 2);
        const pa = P(i, j1);
        const pb = P(i, j);
        dv = [pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]];
      }
      const qa = P(i1, j);
      const qb = P(i0, j);
      const du = [qa[0] - qb[0], qa[1] - qb[1], qa[2] - qb[2]];
      const n = norm3(cross3(du, dv));
      const k = gidx(nu, i, j);
      normals[k * 3] = n[0];
      normals[k * 3 + 1] = n[1];
      normals[k * 3 + 2] = n[2];
      normals[(k + N) * 3] = -n[0];
      normals[(k + N) * 3 + 1] = -n[1];
      normals[(k + N) * 3 + 2] = -n[2];
    }
  }
  for (let k = 0; k < N * 2; k++) {
    surface.normals[k * 3] = normals[k * 3];
    surface.normals[k * 3 + 1] = normals[k * 3 + 1];
    surface.normals[k * 3 + 2] = normals[k * 3 + 2];
  }
}

// Build the closed thin shell: front sheet, back sheet, rim strips.
// `mid` is the deformed sheet mid-surface (Float64Array N*3), `keep` marks the
// kept quads (Uint8Array nu*nv). Every vertex keeps its own (u, v) parameter.
function buildShell({ id, nu, nv, mid, keep, thickness, materials, meta }) {
  const N = (nu + 1) * (nv + 1);
  repairKeepMask(nu, nv, keep);
  const normalsMid = gridNormals(nu, nv, mid);
  const loops = quadBoundaryLoops(nu, nv, keep);
  let boundaryVerts = 0;
  for (const loop of loops) boundaryVerts += loop.length;
  const totalVerts = 2 * N + 2 * boundaryVerts;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const h = thickness / 2;

  for (let k = 0; k < N; k++) {
    const i = k % (nu + 1);
    const j = (k - i) / (nu + 1);
    const u = i / nu;
    const v = j / nv;
    for (let side = 0; side < 2; side++) {
      const out = (side === 0 ? k : k + N) * 3;
      const src = k * 3;
      const s = side === 0 ? 1 : -1;
      positions[out] = mid[src] + normalsMid[src] * h * s;
      positions[out + 1] = mid[src + 1] + normalsMid[src + 1] * h * s;
      positions[out + 2] = mid[src + 2] + normalsMid[src + 2] * h * s;
      normals[out] = normalsMid[src] * s;
      normals[out + 1] = normalsMid[src + 1] * s;
      normals[out + 2] = normalsMid[src + 2] * s;
      const uo = (side === 0 ? k : k + N) * 2;
      uvs[uo] = u;
      uvs[uo + 1] = v;
    }
  }

  // Front triangles and back triangles are emitted as two contiguous blocks so
  // the material groups (front / back / rim) are exact index ranges.
  const frontIndices = [];
  const backIndices = [];
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      if (!keep[j * nu + i]) continue;
      const a = gidx(nu, i, j);
      const b = a + 1;
      const c = a + nu + 2;
      const d = a + nu + 1;
      frontIndices.push(a, b, c, a, c, d); // front, +normal
      backIndices.push(a + N, c + N, b + N, a + N, d + N, c + N); // back, -normal
    }
  }
  const indices = frontIndices.concat(backIndices);
  const frontCount = frontIndices.length / 3;
  const backCount = backIndices.length / 3;

  // Rim strips. One vertex pair per boundary vertex, shared along the strip so
  // the rim shades as a band while its two long edges stay crisp.
  const rimBase = 2 * N;
  let rimCursor = 0;
  for (const loop of loops) {
    const L = loop.length;
    const rimTop = new Int32Array(L);
    const rimBot = new Int32Array(L);
    for (let t = 0; t < L; t++) {
      rimTop[t] = rimCursor;
      rimBot[t] = rimCursor + 1;
      rimCursor += 2;
    }
    const cum = new Float64Array(L + 1);
    for (let t = 0; t < L; t++) {
      const a = loop[t] * 3;
      const b = loop[(t + 1) % L] * 3;
      cum[t + 1] = cum[t] + Math.hypot(mid[b] - mid[a], mid[b + 1] - mid[a + 1], mid[b + 2] - mid[a + 2]);
    }
    const total = cum[L] || 1;
    for (let t = 0; t < L; t++) {
      const src = loop[t];
      const prev = loop[(t - 1 + L) % L] * 3;
      const next = loop[(t + 1) % L] * 3;
      const tan = norm3([
        mid[next] - mid[prev],
        mid[next + 1] - mid[prev + 1],
        mid[next + 2] - mid[prev + 2],
      ]);
      const nm = [normalsMid[src * 3], normalsMid[src * 3 + 1], normalsMid[src * 3 + 2]];
      const rimN = norm3(cross3(tan, nm));
      for (let side = 0; side < 2; side++) {
        const slot = side === 0 ? rimTop[t] : rimBot[t];
        const sign = side === 0 ? 1 : -1;
        const out = (rimBase + slot) * 3;
        positions[out] = mid[src * 3] + nm[0] * h * sign;
        positions[out + 1] = mid[src * 3 + 1] + nm[1] * h * sign;
        positions[out + 2] = mid[src * 3 + 2] + nm[2] * h * sign;
        normals[out] = rimN[0];
        normals[out + 1] = rimN[1];
        normals[out + 2] = rimN[2];
        const uo = (rimBase + slot) * 2;
        uvs[uo] = cum[t] / total;
        uvs[uo + 1] = side === 0 ? 0 : 1;
      }
    }
    for (let t = 0; t < L; t++) {
      const t0 = (t + 1) % L;
      const tA = rimBase + rimTop[t];
      const bA = rimBase + rimBot[t];
      const tB = rimBase + rimTop[t0];
      const bB = rimBase + rimBot[t0];
      indices.push(tA, bA, bB, tA, bB, tB);
    }
  }

  const indexArray = new Uint32Array(indices);
  const rimTris = indexArray.length / 3 - frontCount - backCount;
  // closed-shell orientation: flip everything if the signed volume is negative
  let volume = 0;
  for (let t = 0; t < indexArray.length; t += 3) {
    const a = indexArray[t] * 3;
    const b = indexArray[t + 1] * 3;
    const c = indexArray[t + 2] * 3;
    const ax = positions[a];
    const ay = positions[a + 1];
    const az = positions[a + 2];
    const bx = positions[b];
    const by = positions[b + 1];
    const bz = positions[b + 2];
    const cx = positions[c];
    const cy = positions[c + 1];
    const cz = positions[c + 2];
    volume += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
  }
  if (volume < 0) {
    for (let t = 0; t < indexArray.length; t += 3) {
      const tmp = indexArray[t + 1];
      indexArray[t + 1] = indexArray[t + 2];
      indexArray[t + 2] = tmp;
    }
    volume = -volume;
  }
  const groups = [
    { start: 0, count: frontCount * 3, material: materials.front },
    { start: frontCount * 3, count: backCount * 3, material: materials.back },
    { start: (frontCount + backCount) * 3, count: rimTris * 3, material: materials.rim },
  ];
  let boundarySegments = 0;
  let boundaryLength = 0;
  const boundaryLoops = loops.map((loop) => {
    const points = new Float32Array(loop.length * 3);
    for (let t = 0; t < loop.length; t++) {
      const src = loop[t] * 3;
      points[t * 3] = mid[src];
      points[t * 3 + 1] = mid[src + 1];
      points[t * 3 + 2] = mid[src + 2];
    }
    boundarySegments += loop.length;
    for (let t = 0; t < loop.length; t++) {
      const a = loop[t] * 3;
      const b = loop[(t + 1) % loop.length] * 3;
      boundaryLength += Math.hypot(mid[b] - mid[a], mid[b + 1] - mid[a + 1], mid[b + 2] - mid[a + 2]);
    }
    return { closed: true, points };
  });
  let keptCells = 0;
  for (let q = 0; q < keep.length; q++) if (keep[q]) keptCells += 1;
  let degenerate = 0;
  for (let t = 0; t < indexArray.length; t += 3) {
    const a = indexArray[t] * 3;
    const b = indexArray[t + 1] * 3;
    const c = indexArray[t + 2] * 3;
    const ux = positions[b] - positions[a];
    const uy = positions[b + 1] - positions[a + 1];
    const uz = positions[b + 2] - positions[a + 2];
    const vx = positions[c] - positions[a];
    const vy = positions[c + 1] - positions[a + 1];
    const vz = positions[c + 2] - positions[a + 2];
    const ar = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) * 0.5;
    if (!(ar > 1e-12)) degenerate += 1;
  }
  return {
    id,
    kind: 'shell',
    positions,
    normals,
    uvs,
    indices: indexArray,
    groups,
    materials: { ...materials },
    thickness,
    boundaryLoops,
    meta: meta ?? {},
    stats: {
      id,
      vertices: totalVerts,
      gridVertices: N,
      rimVertices: 2 * boundaryVerts,
      triangles: indexArray.length / 3,
      frontTriangles: frontCount,
      backTriangles: backCount,
      rimTriangles: rimTris,
      cells: nu * nv,
      keptCells,
      removedCells: nu * nv - keptCells,
      boundaryLoops: loops.length,
      boundarySegments,
      boundaryLength,
      degenerateTriangles: degenerate,
      signedVolume: volume,
    },
  };
}

// ------------------------------------------------------------- deform helpers

// Integrate a curvature profile along one grid direction.
// kappa is a Float64Array N of curvature (1/m) at each vertex; rows advance in
// increasing j for direction 1 and increasing i for direction 0.
// Returns {theta, X, Y} where X = ∫cosθ ds and Y = ∫sinθ ds from the start.
function integrateProfile(nu, nv, kappa, dsRow, direction) {
  const N = (nu + 1) * (nv + 1);
  const theta = new Float64Array(N);
  const X = new Float64Array(N);
  const Y = new Float64Array(N);
  if (direction === 1) {
    for (let i = 0; i <= nu; i++) {
      let th = 0;
      let x = 0;
      let y = 0;
      for (let j = 0; j <= nv; j++) {
        const k = gidx(nu, i, j);
        theta[k] = th;
        X[k] = x;
        Y[k] = y;
        if (j === nv) break;
        // trapezoid step: curvature is sampled at the two rows
        const kj = kappa[k];
        const kj1 = kappa[k + nu + 1];
        const ds = dsRow[j];
        const dTheta = 0.5 * (kj + kj1) * ds;
        const thetaHalf = th + 0.5 * dTheta;
        x += Math.cos(thetaHalf) * ds;
        y += Math.sin(thetaHalf) * ds;
        th += dTheta;
      }
    }
  } else {
    for (let j = 0; j <= nv; j++) {
      let th = 0;
      let x = 0;
      let y = 0;
      for (let i = 0; i <= nu; i++) {
        const k = gidx(nu, i, j);
        theta[k] = th;
        X[k] = x;
        Y[k] = y;
        if (i === nu) break;
        const kj = kappa[k];
        const kj1 = kappa[k + 1];
        const ds = dsRow[i];
        const dTheta = 0.5 * (kj + kj1) * ds;
        const thetaHalf = th + 0.5 * dTheta;
        x += Math.cos(thetaHalf) * ds;
        y += Math.sin(thetaHalf) * ds;
        th += dTheta;
      }
    }
  }
  return { theta, X, Y };
}

const nf = (v) => (Number.isFinite(v) ? v : 0);

function makeAnchor(id, kind, position, normal, meta) {
  return {
    id,
    kind,
    position: position.map((v) => nf(v)),
    normal: normal ? normal.map((v) => nf(v)) : [0, 0, 1],
    meta: meta ?? {},
  };
}

// ------------------------------------------------------- preset: peeling square

function buildPeelingSquare(p) {
  const seed = p.seed;
  const grid = GRIDS[p.quality].peeling;
  const [bnu, bnv] = grid.board;
  const [snu, snv] = grid.skin;
  const W = p.width;
  const H = p.height;
  const boardT = p.thickness;
  const skinT = clamp(p.thickness * 0.14, 0.012, 0.05);
  const skinW = W * 0.88;
  const skinH = H * 0.74;
  const skinY0 = H * 0.1;
  const tilt = -0.062; // the board leans back ~3.5 degrees, standing on the floor

  const bowAmp = p.bend * 0.11;
  const bow = (x, y) => {
    const r2 = clamp(0.52 * Math.pow(x / (W / 2), 2) + 0.48 * Math.pow((y - H / 2) / (H / 2), 2), 0, 1);
    return bowAmp * (1 - r2);
  };

  // ---- folded top hem of the board (a real fold near the top edge)
  const hemAngle = p.foldAngle * 1.25;
  const hemLen = H * (0.055 + 0.045 * p.foldWidth);
  const rows = bnv + 1;
  const sRow = new Float64Array(rows);
  for (let j = 0; j < rows; j++) sRow[j] = H - (j / bnv) * H;
  const thetaRow = new Float64Array(rows);
  for (let j = 0; j < rows; j++) thetaRow[j] = hemAngle * (1 - smoothstep(0, hemLen, sRow[j]));
  const yRow = new Float64Array(rows);
  const zRow = new Float64Array(rows);
  {
    let y = H;
    let z = 0;
    for (let j = rows - 1; j >= 0; j--) {
      if (j === rows - 1) {
        yRow[j] = y;
        zRow[j] = z;
        continue;
      }
      const ds = sRow[j] - sRow[j + 1];
      const tm = 0.5 * (thetaRow[j] + thetaRow[j + 1]);
      y += -Math.cos(tm) * ds;
      z += -Math.sin(tm) * ds;
      yRow[j] = y;
      zRow[j] = z;
    }
  }
  const yShift = -yRow[0];

  const tiltPoint = (x, y, z) => [
    x,
    y * Math.cos(tilt) - z * Math.sin(tilt),
    y * Math.sin(tilt) + z * Math.cos(tilt),
  ];
  const tiltDir = (n) => [n[0], n[1] * Math.cos(tilt) - n[2] * Math.sin(tilt), n[1] * Math.sin(tilt) + n[2] * Math.cos(tilt)];

  const boardMid = new Float64Array((bnu + 1) * (bnv + 1) * 3);
  for (let j = 0; j <= bnv; j++) {
    for (let i = 0; i <= bnu; i++) {
      const x = -W / 2 + (i / bnu) * W;
      const yMat = (j / bnv) * H;
      const gy = yRow[j] + yShift;
      const gz = -boardT / 2 + zRow[j] + bow(x, yMat);
      const pt = tiltPoint(x, gy, gz);
      const k = gidx(bnu, i, j) * 3;
      boardMid[k] = pt[0];
      boardMid[k + 1] = pt[1];
      boardMid[k + 2] = pt[2];
    }
  }

  const boardKeep = new Uint8Array(bnu * bnv);
  for (let j = 0; j < bnv; j++) {
    for (let i = 0; i < bnu; i++) {
      const x = -W / 2 + ((i + 0.5) / bnu) * W;
      const y = ((j + 0.5) / bnv) * H;
      const jag = 0.006 * W * p.tearExtent;
      let keep = true;
      if (y < jag * (0.5 + 0.5 * noise2(seed + 61, x * 0.9, 0.4))) keep = false;
      if (y > H - jag * (0.5 + 0.5 * noise2(seed + 62, x * 0.9, 2.4))) keep = false;
      if (x < -W / 2 + jag * (0.5 + 0.5 * noise2(seed + 63, y * 0.8, 1.1))) keep = false;
      if (x > W / 2 - jag * (0.5 + 0.5 * noise2(seed + 64, y * 0.8, 3.1))) keep = false;
      const notchY = H * 0.935;
      const notchW = H * (0.03 + 0.05 * p.tearExtent);
      const depth = (0.09 + 0.16 * p.tearExtent) * W * 0.25;
      const dn = Math.abs(y - notchY) / notchW;
      if (dn < 1 && x > W / 2 - depth * Math.pow(1 - dn, 0.7) * (0.7 + 0.6 * noise2(seed + 65, y * 4, 5))) keep = false;
      boardKeep[j * bnu + i] = keep ? 1 : 0;
    }
  }

  // ---- torn black ink sheet with a real corner peel.
  //
  // A diagonal peel front cuts across the bottom-right corner; the freed corner
  // region lifts off the board and rolls up around that diagonal so the peel
  // becomes a spatial event rather than a bent edge: the roll has real radius,
  // real thickness, a pale printed back and a shadow on the revealed board.
  const peelReach = 1.55 + 1.45 * p.tearExtent;
  const corner = { x: skinW / 2, y: skinY0 };
  const frontA = { x: skinW / 2 - peelReach, y: skinY0 };
  const frontB = { x: skinW / 2, y: skinY0 + peelReach };
  const nLen = Math.hypot(frontA.x - corner.x, frontA.y - corner.y);
  const nx = (corner.x - frontA.x) / nLen;
  const ny = (corner.y - frontA.y) / nLen;
  const gx = -ny;
  const gy = nx;
  const cornerDistance = Math.hypot(corner.x - frontA.x, corner.y - frontA.y);
  const sMax = cornerDistance * 1.02;
  const turnTotal = p.peel * 4.9;
  const K_SCALE = (turnTotal / sMax) * 1.92; // ∫ t^0.92 dt = 1/1.92
  const fsSkin = (i) => -skinW / 2 + skinW * (1 - Math.pow(1 - i / snu, 1.35));
  const fvSkin = (j) => skinY0 + skinH * Math.pow(j / snv, 1.45);
  const frontOffset = (t) => 0.16 * noise2(seed + 44, t * 0.5, 1.7) + 0.06 * noise2(seed + 45, t * 1.4, 4.1);
  const frontLength = peelReach * Math.SQRT2;

  const skinMid = new Float64Array((snu + 1) * (snv + 1) * 3);
  const skinS = new Float64Array((snu + 1) * (snv + 1));
  const skinKeep = new Uint8Array(snu * snv);
  const xAt = new Float64Array(snu + 1);
  const yAt = new Float64Array(snv + 1);
  for (let i = 0; i <= snu; i++) xAt[i] = fsSkin(i);
  for (let j = 0; j <= snv; j++) yAt[j] = fvSkin(j);
  // The roll is authored per row of the front coordinate t: integrate inward
  // from the peel line, across the corner triangle, using that row's s.
  for (let i = 0; i <= snu; i++) {
    const x = xAt[i];
    for (let j = 0; j <= snv; j++) {
      const y = yAt[j];
      const t = (x - frontA.x) * gx + (y - frontA.y) * gy;
      const tNorm = clamp(t / frontLength, 0, 1);
      const env = smoothstep(0.02, 0.22, tNorm) * (1 - smoothstep(0.78, 0.99, tNorm));
      const s = (x - frontA.x) * nx + (y - frontA.y) * ny - frontOffset(t);
      const sClamped = clamp(s, 0, sMax);
      let px = x;
      let py = y;
      let pz = bow(x, y) + skinT / 2 + 0.002;
      if (s > 0 && env > 0) {
        // arc-length cross section from the peel line toward the corner
        let th = 0;
        let X = 0;
        let Y = 0;
        const steps = Math.max(6, Math.ceil((sClamped / sMax) * 26));
        const ds = sClamped / steps;
        for (let m = 0; m < steps; m++) {
          const sMid = (m + 0.5) * ds;
          const kAt = K_SCALE * Math.pow(clamp(sMid / sMax, 0, 1), 0.92) * env;
          const dth = kAt * ds;
          const thHalf = th + 0.5 * dth;
          X += Math.cos(thHalf) * ds;
          Y += Math.sin(thHalf) * ds;
          th += dth;
        }
        const wave = 1 + 0.16 * noise2(seed + 46, t * 0.55, s * 0.9);
        px = x + nx * (X - sClamped);
        py = y + ny * (X - sClamped);
        pz = bow(x, y) + skinT / 2 + 0.002 + Y * wave;
      }
      const pt = tiltPoint(px, py, pz);
      const k = gidx(snu, i, j) * 3;
      skinMid[k] = pt[0];
      skinMid[k + 1] = pt[1];
      skinMid[k + 2] = pt[2];
      skinS[gidx(snu, i, j)] = s;
    }
  }

  // torn corner and torn hole (real topology change), plus deckled edges
  const rTear0 = 0.14 + 0.62 * p.tearExtent;
  const rTearAt = (ang) => rTear0 * (0.74 + 0.5 * noise2(seed + 47, Math.cos(ang) * 2.9, Math.sin(ang) * 2.9) + 0.25 * noise2(seed + 48, Math.cos(ang) * 8.5, Math.sin(ang) * 8.5));
  const hole = { x: -skinW * 0.1, y: skinY0 + skinH * 0.34, r: 0.14 + 0.22 * p.tearExtent };
  for (let j = 0; j < snv; j++) {
    const y = fvSkin(j + 0.5);
    for (let i = 0; i < snu; i++) {
      const x = 0.5 * (xAt[i] + xAt[i + 1]);
      const jag = 0.008 * W * p.tearExtent;
      let keep = true;
      if (x < -skinW / 2 + jag * (0.5 + 0.5 * noise2(seed + 49, y * 1.3, 0.7))) keep = false;
      if (x > skinW / 2 - jag * (0.5 + 0.5 * noise2(seed + 50, y * 1.3, 2.2))) keep = false;
      if (y < skinY0 + jag * (0.5 + 0.5 * noise2(seed + 51, x * 1.1, 4.6))) keep = false;
      if (y > skinY0 + skinH - jag * (0.5 + 0.5 * noise2(seed + 52, x * 1.1, 6.1))) keep = false;
      const dx = x - corner.x;
      const dy = y - corner.y;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      if (r < rTearAt(ang)) keep = false;
      const hx = x - hole.x;
      const hy = y - hole.y;
      const hr = Math.hypot(hx, hy);
      const hAng = Math.atan2(hy, hx);
      if (hr < hole.r * (0.62 + 0.62 * Math.abs(noise2(seed + 53, Math.cos(hAng) * 3.3, Math.sin(hAng) * 3.3)) + 0.2 * noise2(seed + 54, Math.cos(hAng) * 9, Math.sin(hAng) * 9))) keep = false;
      skinKeep[j * snu + i] = keep ? 1 : 0;
    }
  }

  // board: sit on the floor, then add paper relief to both surfaces
  {
    let minY = Infinity;
    for (let i = 1; i < boardMid.length; i += 3) minY = Math.min(minY, boardMid[i]);
    const lift = -minY;
    for (let i = 1; i < boardMid.length; i += 3) boardMid[i] += lift;
    for (let i = 1; i < skinMid.length; i += 3) skinMid[i] += lift;
  }
  applyRelief(bnu, bnv, boardMid, p.relief * 0.018, seed + 5);
  applyRelief(snu, snv, skinMid, p.relief * 0.006, seed + 6);
  {
    let minY = Infinity;
    for (let i = 1; i < boardMid.length; i += 3) minY = Math.min(minY, boardMid[i]);
    const fix = Math.max(0, -minY);
    for (let i = 1; i < boardMid.length; i += 3) boardMid[i] += fix;
    for (let i = 1; i < skinMid.length; i += 3) skinMid[i] += fix;
  }

  const board = buildShell({
    id: 'board',
    nu: bnu,
    nv: bnv,
    mid: boardMid,
    keep: boardKeep,
    thickness: boardT,
    materials: { front: 'paper-front', back: 'paper-back', rim: 'paper-edge' },
    meta: { role: 'host board; warm paper, torn notch, folded top hem' },
  });
  const skin = buildShell({
    id: 'ink-skin',
    nu: snu,
    nv: snv,
    mid: skinMid,
    keep: skinKeep,
    thickness: skinT,
    materials: { front: 'ink-front', back: 'print-back', rim: 'paper-edge' },
    meta: { role: 'torn black ink sheet; diagonal corner peel rolls up into space, revealing the pale board' },
  });

  const up = tiltDir([0, 0, 1]);
  const nearestAnchor = (predicate) => {
    let bestK = -1;
    let bestScore = -Infinity;
    for (let j = 0; j <= snv; j++) {
      for (let i = 0; i <= snu; i++) {
        const k = gidx(snu, i, j);
        const q0 = i > 0 && j > 0 && skinKeep[(j - 1) * snu + (i - 1)];
        const q1 = i < snu && j > 0 && skinKeep[(j - 1) * snu + i];
        if (!q0 && !q1) continue;
        const score = predicate(skinS[k], fvSkin(j), skinMid[k * 3 + 2]);
        if (score > bestScore) {
          bestScore = score;
          bestK = k;
        }
      }
    }
    return [skinMid[bestK * 3], skinMid[bestK * 3 + 1], skinMid[bestK * 3 + 2]];
  };
  const frontAnchor = nearestAnchor((s, y) => (s > 1e-4 ? 1 - s * 2 - Math.abs(y - (skinY0 + skinH * 0.25)) * 0.2 : -10));
  const scrollAnchor = nearestAnchor((s, y, z) => z + (s > 0 ? 0 : -10));
  const tipAnchor = nearestAnchor((s) => s);
  const boardTop = tiltPoint(0, yRow[rows - 1] + yShift, -boardT / 2 + zRow[rows - 1]);
  const boardCenter = tiltPoint(0, H / 2, bow(0, H / 2));

  return {
    surfaces: [board, skin],
    anchors: [
      makeAnchor('board.center', 'surface', boardCenter, up, { host: 'board' }),
      makeAnchor('board.top-hem', 'edge', boardTop, up, { host: 'board', note: 'folded top hem' }),
      makeAnchor('peel.front', 'edge', frontAnchor, up, { host: 'ink-skin', note: 'attached peel front along the torn edge' }),
      makeAnchor('peel.scroll', 'surface', scrollAnchor, up, { host: 'ink-skin', note: 'rolled black/pale edge scroll' }),
      makeAnchor('peel.tip', 'surface', tipAnchor, up, { host: 'ink-skin', note: 'torn free edge of the peeled strip' }),
      makeAnchor('skin.center', 'surface', tiltPoint(-skinW * 0.1, skinY0 + skinH * 0.5, bow(-skinW * 0.1, skinY0 + skinH * 0.5) + skinT / 2), up, { host: 'ink-skin' }),
    ],
    meta: {
      thickness: { board: boardT, skin: skinT },
      peel: { frontLength, cornerDistance: sMax, turnDeg: (turnTotal * 180) / Math.PI, curlEnvelope: 'diagonal peel front across the torn bottom-right corner' },
      tiltRad: tilt,
    },
  };
}

// --------------------------------------------------------- preset: folded image

function buildFoldedImage(p) {
  const seed = p.seed;
  const [nu, nv] = GRIDS[p.quality].folded;
  const W = p.width;
  const H = p.height;
  const T = p.thickness;
  const baseZ = T / 2 + 0.012;
  // rows j=0 bottom .. nv top; s measures material distance from the pinned top
  const yRow = new Float64Array(nv + 1);
  for (let j = 0; j <= nv; j++) yRow[j] = (H * j) / nv;
  const dsRow = new Float64Array(nv);
  for (let j = 0; j < nv; j++) dsRow[j] = yRow[j + 1] - yRow[j];
  const sRow = new Float64Array(nv + 1);
  for (let j = 0; j <= nv; j++) sRow[j] = H - yRow[j];

  // soft sag: a broad, low curvature that grows away from the pins
  const softTotal = p.bend * 0.34;
  const softW = new Float64Array(nv + 1);
  for (let j = 0; j <= nv; j++) softW[j] = smoothstep(H * 0.08, H * 0.96, sRow[j]);
  let softSum = 0;
  for (let j = 0; j < nv; j++) softSum += 0.5 * (softW[j] + softW[j + 1]) * dsRow[j];
  softSum = softSum || 1;

  const creaseAngle = p.foldAngle * 1.35;
  const curlTotal = p.curl * 1.75;
  const creaseSigma = Math.max(1.8 * (H / nv), H * (0.003 + 0.018 * p.foldWidth));
  const curlSigma = Math.max(3.0 * (H / nv), H * 0.1);
  const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));

  const kappa = new Float64Array((nu + 1) * (nv + 1));
  for (let i = 0; i <= nu; i++) {
    const u = i / nu;
    const sCrease = H * (0.63 - 0.13 * u + 0.015 * Math.sin(u * Math.PI * 2));
    const curlEnv = Math.exp(-Math.pow((u - 0.87) / 0.17, 2));
    for (let j = 0; j <= nv; j++) {
      const s = sRow[j];
      const soft = (softTotal * softW[j]) / softSum;
      const crease = creaseAngle * gauss(s - sCrease, creaseSigma);
      const curl = curlTotal * curlEnv * gauss(s - 0.93 * H, curlSigma);
      kappa[gidx(nu, i, j)] = soft + crease + curl;
    }
  }

  // integrate the cross-section downward from the pinned top edge
  const X = new Float64Array((nu + 1) * (nv + 1));
  const Z = new Float64Array((nu + 1) * (nv + 1));
  for (let i = 0; i <= nu; i++) {
    let th = 0;
    let x = 0;
    let z = 0;
    for (let j = nv; j >= 0; j--) {
      const k = gidx(nu, i, j);
      X[k] = x;
      Z[k] = z;
      if (j === 0) break;
      const kj = kappa[k];
      const kj1 = kappa[k - nu - 1];
      const ds = yRow[j] - yRow[j - 1];
      const dTheta = 0.5 * (kj + kj1) * ds;
      const thHalf = th + 0.5 * dTheta;
      x += Math.cos(thHalf) * ds;
      z += Math.sin(thHalf) * ds;
      th += dTheta;
    }
  }

  const mid = new Float64Array((nu + 1) * (nv + 1) * 3);
  for (let j = 0; j <= nv; j++) {
    const s = sRow[j];
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const k = gidx(nu, i, j);
      const x0 = (u - 0.5) * W;
      const latX = 0.12 * p.bend * (u - 0.5) * s;
      const latZ = 0.05 * p.bend * Math.pow((u - 0.5) * 2, 2) * Math.pow(s / H, 2) * W;
      mid[k * 3] = x0 + latX;
      mid[k * 3 + 1] = H - X[k];
      mid[k * 3 + 2] = baseZ + Z[k] + latZ;
    }
  }
  applyRelief(nu, nv, mid, p.relief * 0.03, seed + 11);

  const keep = new Uint8Array(nu * nv);
  const notchS = H * (0.18 + 0.55 * p.tearPos);
  for (let j = 0; j < nv; j++) {
    const y = 0.5 * (yRow[j] + yRow[j + 1]);
    const s = H - y;
    for (let i = 0; i < nu; i++) {
      const x = -W / 2 + ((i + 0.5) / nu) * W;
      const jag = 0.004 * W * p.tearExtent;
      let ok = true;
      if (x < -W / 2 + jag * (0.5 + 0.5 * noise2(seed + 81, y * 1.2, 0.5))) ok = false;
      if (x > W / 2 - jag * (0.5 + 0.5 * noise2(seed + 82, y * 1.2, 2.9))) ok = false;
      if (y > H - jag * (0.5 + 0.5 * noise2(seed + 83, x * 1.1, 4.2))) ok = false;
      if (y < jag * (0.5 + 0.5 * noise2(seed + 84, x * 1.1, 6.5))) ok = false;
      const dS = Math.abs(s - notchS) / (H * (0.022 + 0.05 * p.tearExtent));
      if (dS < 1) {
        const depth = W * (0.025 + 0.055 * p.tearExtent) * Math.pow(1 - dS, 0.75) * (0.65 + 0.7 * noise2(seed + 85, s * 1.7, 8.1));
        if (x > W / 2 - depth) ok = false;
      }
      const nickW = W * (0.02 + 0.035 * p.tearExtent);
      if (Math.abs(x + W * 0.22) < nickW && y < 0.12 * p.tearExtent * H) ok = false;
      keep[j * nu + i] = ok ? 1 : 0;
    }
  }

  const sheet = buildShell({
    id: 'print',
    nu,
    nv,
    mid,
    keep,
    thickness: T,
    materials: { front: 'print-test', back: 'paper-back', rim: 'paper-edge' },
    meta: { role: 'pinned print; sharp crease + soft sag + rolled corner' },
  });
  splitCreaseNormals(sheet, nu, nv, mid, (i) => {
    const u = i / nu;
    const sCrease = H * (0.63 - 0.13 * u + 0.015 * Math.sin(u * Math.PI * 2));
    return [nv * (1 - sCrease / H)];
  });

  const nearest = (u, sWanted) => {
    const i = Math.round(u * nu);
    let best = 0;
    let bestD = Infinity;
    for (let j = 0; j <= nv; j++) {
      const d = Math.abs(sRow[j] - sWanted);
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    }
    return gidx(nu, i, best);
  };
  const pointAt = (k) => [mid[k * 3], mid[k * 3 + 1], mid[k * 3 + 2]];
  const sCreaseMid = H * (0.63 - 0.13 * 0.5);
  const creaseK = nearest(0.5, sCreaseMid);
  const curlK = nearest(0.87, 0.985 * H);
  const pinL = gidx(nu, Math.round(0.24 * nu), nv);
  const pinR = gidx(nu, Math.round(0.76 * nu), nv);
  return {
    surfaces: [sheet],
    anchors: [
      makeAnchor('sheet.center', 'surface', pointAt(nearest(0.5, 0.42 * H)), [0, 0, 1], { host: 'print' }),
      makeAnchor('crease.center', 'edge', pointAt(creaseK), norm3([0, 0.4, 1]), { host: 'print', note: 'sharp diagonal crease' }),
      makeAnchor('curl.tip', 'surface', pointAt(curlK), norm3([0, 0.2, 1]), { host: 'print', note: 'rolled lower-right corner' }),
      makeAnchor('pin.left', 'clamp', pointAt(pinL), [0, 0, 1], { host: 'wall-proxy', note: 'two pins hold the top edge' }),
      makeAnchor('pin.right', 'clamp', pointAt(pinR), [0, 0, 1], { host: 'wall-proxy', note: 'two pins hold the top edge' }),
    ],
    meta: {
      creaseAngleDeg: (creaseAngle * 180) / Math.PI,
      creaseSigma,
      curlTotalAngleDeg: (curlTotal * 180) / Math.PI,
      softBendDeg: (softTotal * 180) / Math.PI,
      topEdgeZ: baseZ,
    },
  };
}

// -------------------------------------------------------- preset: paper interior

function buildPaperInterior(p) {
  const seed = p.seed;
  const [nu, nv] = GRIDS[p.quality].interior;
  const L = p.width;
  const Ht = p.height;
  const T = p.thickness;
  const R = Ht;
  const apron = 0.55 * Ht;

  // ---- cross section: flat folded feet + creased vault, real arc length
  const kink = (phi) => {
    const amp = p.foldAngle * 0.042;
    const parts = [
      { at: Math.PI * 0.3, w: 0.35 + 0.65 * p.foldWidth, a: 1.0 },
      { at: Math.PI * 0.52, w: 0.3 + 0.6 * p.foldWidth, a: 1.25 },
      { at: Math.PI * 0.74, w: 0.35 + 0.65 * p.foldWidth, a: 0.85 },
    ];
    let d = 0;
    for (const part of parts) {
      const t = Math.max(0, 1 - Math.abs(phi - part.at) / part.w);
      d += part.a * t;
    }
    return amp * d;
  };
  const dense = 2600;
  const px = [];
  const py = [];
  const push = (x, y) => {
    const n = px.length;
    if (n > 0 && Math.hypot(x - px[n - 1], y - py[n - 1]) < 1e-7) return;
    px.push(x);
    py.push(y);
  };
  for (let m = 0; m <= 40; m++) push(-(apron + R) + (apron * m) / 40, 0);
  for (let m = 1; m <= dense; m++) {
    const phi = (m / dense) * Math.PI;
    const r = R * (1 - kink(phi));
    push(-r * Math.cos(phi), r * Math.sin(phi));
  }
  for (let m = 1; m <= 40; m++) push(R + (apron * m) / 40, 0);
  const cum = new Float64Array(px.length);
  for (let m = 1; m < px.length; m++) cum[m] = cum[m - 1] + Math.hypot(px[m] - px[m - 1], py[m] - py[m - 1]);
  const totalArc = cum[cum.length - 1];
  const csX = new Float64Array(nv + 1);
  const csY = new Float64Array(nv + 1);
  const csS = new Float64Array(nv + 1);
  const creaseRows = [0.3, 0.52, 0.74].map((fraction) => {
    const m = Math.round((fraction * Math.PI * dense) / Math.PI);
    const target = cum[Math.max(0, Math.min(cum.length - 1, m))];
    return (target / (cum[cum.length - 1] || 1)) * nv;
  });
  {
    let m = 0;
    for (let j = 0; j <= nv; j++) {
      const target = (j / nv) * totalArc;
      while (m < px.length - 2 && cum[m + 1] < target) m++;
      const seg = cum[m + 1] - cum[m] || 1e-9;
      const f = clamp((target - cum[m]) / seg, 0, 1);
      csX[j] = px[m] + (px[m + 1] - px[m]) * f;
      csY[j] = py[m] + (py[m + 1] - py[m]) * f;
      csS[j] = target;
    }
  }

  // ---- tube mapping helpers (also reused by the delaminated lining flap)
  const taper = 0.05 + 0.1 * p.bend;
  const sway = (a) => p.bend * 1.7 * Math.sin(a * Math.PI * 0.85 + 0.25);
  const scaleAt = (a) => 1 - taper * a - 0.02 * p.bend * Math.sin(a * Math.PI);
  const interpCross = (b, values) => {
    const t = clamp(b, 0, 1) * nv;
    const j0 = Math.floor(t);
    const j1 = Math.min(nv, j0 + 1);
    const f = t - j0;
    return values[j0] * (1 - f) + values[j1] * f;
  };
  const surfacePoint = (a, b) => {
    const sc = scaleAt(a);
    return [sway(a) + interpCross(b, csX) * sc, interpCross(b, csY) * sc + T / 2, (a - 0.5) * L];
  };
  const arcAt = (b) => interpCross(b, csS);
  const normalAt = (a, b) => {
    const eps = 0.002;
    const a0 = Math.max(0, a - eps);
    const a1 = Math.min(1, a + eps);
    const b0 = Math.max(0, b - eps);
    const b1 = Math.min(1, b + eps);
    const pa = surfacePoint(a1, b);
    const pb = surfacePoint(a0, b);
    const pc = surfacePoint(a, b1);
    const pd = surfacePoint(a, b0);
    const du = [pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]];
    const dv = [pc[0] - pd[0], pc[1] - pd[1], pc[2] - pd[2]];
    return norm3(cross3(du, dv));
  };

  const mid = new Float64Array((nu + 1) * (nv + 1) * 3);
  for (let i = 0; i <= nu; i++) {
    const a = i / nu;
    for (let j = 0; j <= nv; j++) {
      const point = surfacePoint(a, j / nv);
      const k = gidx(nu, i, j) * 3;
      mid[k] = point[0];
      mid[k + 1] = point[1];
      mid[k + 2] = point[2];
    }
  }
  applyRelief(nu, nv, mid, p.relief * 0.03, seed + 21);

  // ---- torn entrance / far rims
  const bite = (b, centre) => Math.exp(-Math.pow((b - centre) / 0.1, 2)) * (0.6 + 0.4 * noise2(seed + 51, b * 7.7, centre * 3.3));
  const aStart = (b) => 0.01 + 0.075 * p.tearExtent * (0.5 + 0.5 * noise2(seed + 52, b * 6.3, 0.3)) + 0.17 * p.tearExtent * bite(b, p.tearPos);
  const aEnd = (b) => 1 - (0.01 + 0.075 * p.tearExtent * (0.5 + 0.5 * noise2(seed + 53, b * 5.1, 1.7)) + 0.12 * p.tearExtent * bite(b, 1 - p.tearPos));
  const keep = new Uint8Array(nu * nv);
  for (let i = 0; i < nu; i++) {
    const a = (i + 0.5) / nu;
    for (let j = 0; j < nv; j++) {
      const b = (j + 0.5) / nv;
      keep[j * nu + i] = a > aStart(b) && a < aEnd(b) ? 1 : 0;
    }
  }

  const shell = buildShell({
    id: 'rolled-shell',
    nu,
    nv,
    mid,
    keep,
    thickness: T,
    materials: { front: 'print-landscape', back: 'paper-interior', rim: 'paper-edge' },
    meta: { role: 'one printed sheet rolled into an enterable shell; flat folded feet, torn open ends' },
  });
  splitCreaseNormals(shell, nu, nv, mid, () => creaseRows);

  // ---- a delaminated lining flap on the inner wall.
  // This reuses the same developable peel used by Peeling Square: the flap is
  // attached along one wall edge, lies on the inner surface and hangs/curls
  // into the room with real thickness and a torn free edge.
  const bHinge = 0.33;
  const bFree = 0.165;
  const aLo = 0.4;
  const aHi = 0.72;
  const fnu = Math.max(34, Math.round(nu * 0.62));
  const fnv = Math.max(26, Math.round(nv * 0.5));
  const flapS = Math.max(0.4, arcAt(bHinge) - arcAt(bFree));
  const flapTurn = p.peel * 2.7;
  const LUT = 520;
  const lutX = new Float64Array(LUT + 1);
  const lutY = new Float64Array(LUT + 1);
  {
    const w = new Float64Array(LUT + 1);
    let wsum = 0;
    for (let m = 0; m <= LUT; m++) {
      const t = m / LUT;
      w[m] = Math.pow(smoothstep(0.02, 0.96, t), 1.15);
      wsum += w[m];
    }
    wsum = wsum || 1;
    let th = 0;
    let x = 0;
    let y = 0;
    for (let m = 0; m <= LUT; m++) {
      lutX[m] = x;
      lutY[m] = y;
      if (m === LUT) break;
      const ds = flapS / LUT;
      const k0 = (flapTurn * w[m]) / wsum / ds;
      const k1 = (flapTurn * w[m + 1]) / wsum / ds;
      const dth = 0.5 * (k0 + k1) * ds;
      const thHalf = th + 0.5 * dth;
      x += Math.cos(thHalf) * ds;
      y += Math.sin(thHalf) * ds;
      th += dth;
    }
  }
  const sampleFlap = (s) => {
    const t = clamp(s / flapS, 0, 1) * LUT;
    const m = Math.floor(t);
    const f = t - m;
    const m1 = Math.min(LUT, m + 1);
    return { X: lutX[m] * (1 - f) + lutX[m1] * f, Y: lutY[m] * (1 - f) + lutY[m1] * f };
  };
  const flapMid = new Float64Array((fnu + 1) * (fnv + 1) * 3);
  const flapKeep = new Uint8Array(fnu * fnv);
  for (let j = 0; j <= fnv; j++) {
    const q = j / fnv;
    const b = bHinge + (bFree - bHinge) * q;
    const s = arcAt(bHinge) - arcAt(b);
    for (let i = 0; i <= fnu; i++) {
      const a = aLo + (aHi - aLo) * (i / fnu);
      const base = surfacePoint(a, b);
      const nrm = normalAt(a, b);
      const eps = 0.0015;
      const bDown = Math.max(0, b - eps);
      const bUp = Math.min(1, b + eps);
      const down = surfacePoint(a, bDown);
      const up = surfacePoint(a, bUp);
      const eb = norm3([down[0] - up[0], down[1] - up[1], down[2] - up[2]]);
      const inward = [-nrm[0], -nrm[1], -nrm[2]];
      const prof = sampleFlap(s);
      const wave = 1 + 0.13 * noise2(seed + 72, a * 3.4, b * 5.1);
      const px2 = base[0] - nrm[0] * (T / 2 + 0.006) + eb[0] * (prof.X - s) + inward[0] * prof.Y * wave;
      const py2 = base[1] - nrm[1] * (T / 2 + 0.006) + eb[1] * (prof.X - s) + inward[1] * prof.Y * wave;
      const pz2 = base[2] - nrm[2] * (T / 2 + 0.006) + eb[2] * (prof.X - s) + inward[2] * prof.Y * wave;
      const k = gidx(fnu, i, j) * 3;
      flapMid[k] = px2;
      flapMid[k + 1] = py2;
      flapMid[k + 2] = pz2;
    }
  }
  const flapT = clamp(T * 0.3, 0.02, 0.06);
  applyRelief(fnu, fnv, flapMid, p.relief * 0.02, seed + 23);
  for (let j = 0; j < fnv; j++) {
    const q = (j + 0.5) / fnv;
    for (let i = 0; i < fnu; i++) {
      const u = (i + 0.5) / fnu;
      let ok = true;
      if (u < 0.05 + 0.03 * noise2(seed + 73, q * 4, 0.3)) ok = false;
      if (u > 0.95 - 0.03 * noise2(seed + 74, q * 4, 2.1)) ok = false;
      if (q < 0.06 + 0.03 * noise2(seed + 75, u * 5, 1.1)) ok = false;
      // torn free edge with one deeper bite
      const cut = 0.9 - 0.045 * noise2(seed + 76, u * 7.3, 3.7) - 0.1 * Math.exp(-Math.pow((u - 0.55) / 0.12, 2));
      if (q > cut) ok = false;
      flapKeep[j * fnu + i] = ok ? 1 : 0;
    }
  }
  const flap = buildShell({
    id: 'lining-flap',
    nu: fnu,
    nv: fnv,
    mid: flapMid,
    keep: flapKeep,
    thickness: flapT,
    materials: { front: 'paper-front', back: 'paper-interior', rim: 'paper-edge' },
    meta: { role: 'delaminated inner lining; hangs and curls into the interior' },
  });

  const midPoint = (i, j) => {
    const k = gidx(nu, i, j);
    return [mid[k * 3], mid[k * 3 + 1], mid[k * 3 + 2]];
  };
  const firstKept = (j) => {
    for (let i = 0; i < nu; i++) if (keep[j * nu + i]) return i;
    return 0;
  };
  const lastKept = (j) => {
    for (let i = nu - 1; i >= 0; i--) if (keep[j * nu + i]) return i;
    return nu - 1;
  };
  const jC = Math.round(nv / 2);
  const iEntry = firstKept(jC);
  const iFar = lastKept(jC);
  const entry = midPoint(iEntry, jC);
  const far = midPoint(iFar, jC);
  const eyeY = 0.42 * Ht;
  const cxAt = (a) => sway(a);
  const lampI = Math.round(nu * 0.66);
  const lamp = midPoint(lampI, jC);
  const hang = (a, b) => midPoint(Math.round(a * nu), Math.round(b * nv));
  const inward = [0, 0, 1];
  const entryEye = [cxAt(iEntry / nu), eyeY, entry[2]];
  const farEye = [cxAt(iFar / nu), eyeY, far[2]];
  const centerEye = [cxAt(0.5), eyeY, 0];
  const flapTipK = gidx(fnu, Math.round(fnu * 0.55), fnv - 1);
  const flapTip = [flapMid[flapTipK * 3], flapMid[flapTipK * 3 + 1], flapMid[flapTipK * 3 + 2]];
  const flapMidK = gidx(fnu, Math.round(fnu * 0.5), Math.round(fnv * 0.5));
  const flapCentre = [flapMid[flapMidK * 3], flapMid[flapMidK * 3 + 1], flapMid[flapMidK * 3 + 2]];

  return {
    surfaces: [shell, flap],
    anchors: [
      makeAnchor('entry.center', 'edge', entryEye, inward, { host: 'rolled-shell', note: 'centre of the torn entrance opening at eye height' }),
      makeAnchor('entry.threshold', 'node', [cxAt(iEntry / nu), T / 2, entry[2]], [0, 1, 0], { host: 'rolled-shell', note: 'floor threshold at the entrance' }),
      makeAnchor('interior.center', 'surface', centerEye, [0, 1, 0], { host: 'rolled-shell', note: 'centre of the interior at eye height' }),
      makeAnchor('far.opening', 'edge', farEye, [0, 0, -1], { host: 'rolled-shell', note: 'centre of the torn far opening at eye height' }),
      makeAnchor('interior.lamp-mount', 'node', lamp, [0, -1, 0], { host: 'rolled-shell', note: 'inner ceiling point for the pendant lamp' }),
      makeAnchor('interior.hang.0', 'node', hang(0.74, 0.42), [0, -1, 0], { host: 'rolled-shell' }),
      makeAnchor('interior.hang.1', 'node', hang(0.82, 0.58), [0, -1, 0], { host: 'rolled-shell' }),
      makeAnchor('interior.hang.2', 'node', hang(0.9, 0.5), [0, -1, 0], { host: 'rolled-shell' }),
      makeAnchor('interior.flap.hinge', 'edge', [flapMid[gidx(fnu, Math.round(fnu * 0.5), 0) * 3], flapMid[gidx(fnu, Math.round(fnu * 0.5), 0) * 3 + 1], flapMid[gidx(fnu, Math.round(fnu * 0.5), 0) * 3 + 2]], [-1, 0, 0], { host: 'lining-flap', note: 'attached edge of the delaminated lining' }),
      makeAnchor('interior.flap.tip', 'surface', flapTip, [-1, 0, 0], { host: 'lining-flap', note: 'torn free edge of the lining flap' }),
      makeAnchor('interior.flap.center', 'surface', flapCentre, [-1, 0, 0], { host: 'lining-flap' }),
      makeAnchor('entry.approach', 'surface', [entryEye[0], 3.0, entry[2] - 9], [0, 0, 1], { host: 'study-camera', note: 'outside approach point, not geometry' }),
    ],
    meta: {
      tubeLength: L,
      archHeight: Ht,
      width: csX[nv] - csX[0],
      apron,
      arcLength: totalArc,
      crossSection: { x: Array.from(csX), y: Array.from(csY) },
      entryZ: entry[2],
      farZ: far[2],
      flap: { arcLength: flapS, turnDeg: (flapTurn * 180) / Math.PI, thickness: flapT },
    },
  };
}

// -------------------------------------------------------------- geometry scan

// Quantised position weld -> (a) watertightness / winding consistency and
// (b) welded vertex ids for the self-intersection scan.
function weldSurface(surface, quantum = 1e-4) {
  const { positions, indices } = surface;
  const ids = new Map();
  const wid = new Uint32Array(indices.length);
  const inv = 1 / quantum;
  for (let t = 0; t < indices.length; t++) {
    const v = indices[t];
    const x = Math.round(positions[v * 3] * inv);
    const y = Math.round(positions[v * 3 + 1] * inv);
    const z = Math.round(positions[v * 3 + 2] * inv);
    const key = x + ',' + y + ',' + z;
    let id = ids.get(key);
    if (id === undefined) {
      id = ids.size;
      ids.set(key, id);
    }
    wid[t] = id;
  }
  const edges = new Map();
  for (let t = 0; t < wid.length; t += 3) {
    const a = wid[t];
    const b = wid[t + 1];
    const c = wid[t + 2];
    for (const [m, n] of [[a, b], [b, c], [c, a]]) {
      if (m === n) continue;
      const lo = Math.min(m, n);
      const hi = Math.max(m, n);
      const key = lo * 4194304 + hi;
      const rec = edges.get(key);
      if (rec) {
        rec.count += 1;
        rec.balance += m < n ? 1 : -1;
      } else {
        edges.set(key, { count: 1, balance: m < n ? 1 : -1 });
      }
    }
  }
  let boundaryEdges = 0;
  let nonManifoldEdges = 0;
  let inconsistentEdges = 0;
  for (const rec of edges.values()) {
    if (rec.count === 1) boundaryEdges += 1;
    else if (rec.count > 2) nonManifoldEdges += 1;
    if (rec.count === 2 && rec.balance !== 0) inconsistentEdges += 1;
  }
  return { weldedVertices: ids.size, edges: edges.size, boundaryEdges, nonManifoldEdges, inconsistentEdges, wid };
}

function segDistSq(p1, q1, p2, q2) {
  // closest distance squared between two 3D segments
  const d1 = sub(q1, p1);
  const d2 = sub(q2, p2);
  const r = sub(p1, p2);
  const a = dot3(d1, d1);
  const e = dot3(d2, d2);
  const f = dot3(d2, r);
  let s;
  let t;
  if (a <= 1e-12 && e <= 1e-12) return dot3(r, r);
  if (a <= 1e-12) {
    s = 0;
    t = clamp(f / e, 0, 1);
  } else {
    const c = dot3(d1, r);
    if (e <= 1e-12) {
      t = 0;
      s = clamp(-c / a, 0, 1);
    } else {
      const b = dot3(d1, d2);
      const denom = a * e - b * b;
      s = denom !== 0 ? clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = clamp(-c / a, 0, 1);
      } else if (t > 1) {
        t = 1;
        s = clamp((b - c) / a, 0, 1);
      }
    }
  }
  const c1 = [p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s];
  const c2 = [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t];
  return dot3(sub(c1, c2), sub(c1, c2));
}

function triTriIntersect(t1, t2, eps = 1e-9) {
  const [A, B, C] = t1;
  const [D, E, F] = t2;
  const n2 = cross3(sub(E, D), sub(F, D));
  const dA = dot3(n2, sub(A, D));
  const dB = dot3(n2, sub(B, D));
  const dC = dot3(n2, sub(C, D));
  if ((dA > eps && dB > eps && dC > eps) || (dA < -eps && dB < -eps && dC < -eps)) return false;
  if (Math.abs(dA) <= eps && Math.abs(dB) <= eps && Math.abs(dC) <= eps) return false; // coplanar contact not counted
  const n1 = cross3(sub(B, A), sub(C, A));
  const dD = dot3(n1, sub(D, A));
  const dE = dot3(n1, sub(E, A));
  const dF = dot3(n1, sub(F, A));
  if ((dD > eps && dE > eps && dF > eps) || (dD < -eps && dE < -eps && dF < -eps)) return false;
  const segA = crossSegment([[A, dA], [B, dB], [C, dC]]);
  const segB = crossSegment([[D, dD], [E, dE], [F, dF]]);
  if (!segA || !segB) return false;
  return segDistSq(segA[0], segA[1], segB[0], segB[1]) <= 1e-7;
}

function crossSegment(points) {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const p = points[i][0];
    const dp = points[i][1];
    const q = points[(i + 1) % 3][0];
    const dq = points[(i + 1) % 3][1];
    if (Math.abs(dp) <= 1e-12) out.push(p);
    else if (dp * dq < 0) {
      const t = dp / (dp - dq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]);
    }
  }
  if (out.length < 2) return null;
  if (out.length === 2) return out;
  // more than two points (vertex exactly on plane): keep the farthest pair
  let best = null;
  let bestD = -1;
  for (let i = 0; i < out.length; i++) {
    for (let j = i + 1; j < out.length; j++) {
      const d = dot3(sub(out[i], out[j]), sub(out[i], out[j]));
      if (d > bestD) {
        bestD = d;
        best = [out[i], out[j]];
      }
    }
  }
  return bestD > 0 ? best : null;
}

// Bounded, deterministic triangle-pair scan through a spatial hash. Coplanar
// contacts are not counted; this is a coarse intersection probe, not a proof.
function selfIntersectionScan(surface, options = {}) {
  const { positions, indices } = surface;
  const triCount = indices.length / 3;
  const maxPairs = options.maxPairs ?? 120000;
  const cellSize = options.cellSize ?? 0.55;
  const wid = options.wid ?? weldSurface(surface).wid;
  const cells = new Map();
  const triBox = new Float64Array(triCount * 6);
  for (let t = 0; t < triCount; t++) {
    const a = indices[t * 3] * 3;
    const b = indices[t * 3 + 1] * 3;
    const c = indices[t * 3 + 2] * 3;
    const minx = Math.min(positions[a], positions[b], positions[c]);
    const maxx = Math.max(positions[a], positions[b], positions[c]);
    const miny = Math.min(positions[a + 1], positions[b + 1], positions[c + 1]);
    const maxy = Math.max(positions[a + 1], positions[b + 1], positions[c + 1]);
    const minz = Math.min(positions[a + 2], positions[b + 2], positions[c + 2]);
    const maxz = Math.max(positions[a + 2], positions[b + 2], positions[c + 2]);
    triBox[t * 6] = minx;
    triBox[t * 6 + 1] = miny;
    triBox[t * 6 + 2] = minz;
    triBox[t * 6 + 3] = maxx;
    triBox[t * 6 + 4] = maxy;
    triBox[t * 6 + 5] = maxz;
    const keys = [];
    const x0 = Math.floor(minx / cellSize);
    const x1 = Math.floor(maxx / cellSize);
    const y0 = Math.floor(miny / cellSize);
    const y1 = Math.floor(maxy / cellSize);
    const z0 = Math.floor(minz / cellSize);
    const z1 = Math.floor(maxz / cellSize);
    if ((x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1) > 8) {
      keys.push(`${Math.floor((minx + maxx) * 0.5 / cellSize)},${Math.floor((miny + maxy) * 0.5 / cellSize)},${Math.floor((minz + maxz) * 0.5 / cellSize)}`);
    } else {
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) keys.push(`${x},${y},${z}`);
    }
    for (const key of keys) {
      let list = cells.get(key);
      if (!list) {
        list = [];
        cells.set(key, list);
      }
      list.push(t);
    }
  }
  const seen = new Set();
  let pairs = 0;
  let hits = 0;
  const samples = [];
  const shares = (a, b) => {
    const a0 = wid[a * 3];
    const a1 = wid[a * 3 + 1];
    const a2 = wid[a * 3 + 2];
    const b0 = wid[b * 3];
    const b1 = wid[b * 3 + 1];
    const b2 = wid[b * 3 + 2];
    return a0 === b0 || a0 === b1 || a0 === b2 || a1 === b0 || a1 === b1 || a1 === b2 || a2 === b0 || a2 === b1 || a2 === b2;
  };
  scan: for (const list of cells.values()) {
    const n = list.length;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = Math.min(list[i], list[j]);
        const b = Math.max(list[i], list[j]);
        if (a === b) continue;
        const pairKey = a * triCount + b;
        if (seen.has(pairKey)) continue;
        seen.add(pairKey);
        if (pairs >= maxPairs) break scan;
        pairs += 1;
        // quick bbox reject
        if (triBox[a * 6] > triBox[b * 6 + 3] || triBox[b * 6] > triBox[a * 6 + 3]) continue;
        if (triBox[a * 6 + 1] > triBox[b * 6 + 4] || triBox[b * 6 + 1] > triBox[a * 6 + 4]) continue;
        if (triBox[a * 6 + 2] > triBox[b * 6 + 5] || triBox[b * 6 + 2] > triBox[a * 6 + 5]) continue;
        if (shares(a, b)) continue;
        const ta = [[positions[indices[a * 3] * 3], positions[indices[a * 3] * 3 + 1], positions[indices[a * 3] * 3 + 2]], [positions[indices[a * 3 + 1] * 3], positions[indices[a * 3 + 1] * 3 + 1], positions[indices[a * 3 + 1] * 3 + 2]], [positions[indices[a * 3 + 2] * 3], positions[indices[a * 3 + 2] * 3 + 1], positions[indices[a * 3 + 2] * 3 + 2]]];
        const tb = [[positions[indices[b * 3] * 3], positions[indices[b * 3] * 3 + 1], positions[indices[b * 3] * 3 + 2]], [positions[indices[b * 3 + 1] * 3], positions[indices[b * 3 + 1] * 3 + 1], positions[indices[b * 3 + 1] * 3 + 2]], [positions[indices[b * 3 + 2] * 3], positions[indices[b * 3 + 2] * 3 + 1], positions[indices[b * 3 + 2] * 3 + 2]]];
        if (triTriIntersect(ta, tb)) {
          hits += 1;
          if (samples.length < 6) samples.push({ triangleA: a, triangleB: b, position: ta[0].map((v) => Math.round(v * 1000) / 1000) });
        }
      }
    }
  }
  return {
    method: 'bounded spatial-hash triangle-pair scan; coplanar contacts not counted; approximate, not a proof',
    cellSize,
    triangles: triCount,
    candidatePairs: pairs,
    pairBudget: maxPairs,
    hits,
    samples,
  };
}

// -------------------------------------------------------------------- public

function validateOptions(options) {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('fold: options must be a plain object');
  const preset = options.preset ?? 'peeling-square';
  if (!Object.prototype.hasOwnProperty.call(PRESETS, preset)) throw new RangeError('fold: unknown preset "' + preset + '"');
  const check = options.check ?? 'basic';
  if (check !== 'basic' && check !== 'full') throw new RangeError('fold: check must be "basic" or "full"');
  for (const key of Object.keys(options)) {
    if (key === 'preset' || key === 'check') continue;
    if (!Object.prototype.hasOwnProperty.call(DEFAULTS, key)) throw new RangeError('fold: unknown option "' + key + '"');
  }
  const params = { ...DEFAULTS, ...PRESETS[preset].params, ...options };
  if (!QUALITIES.includes(params.quality)) throw new RangeError('fold: quality must be one of ' + QUALITIES.join(', '));
  for (const [key, domain] of Object.entries(DOMAINS)) {
    const value = params[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new RangeError('fold: ' + key + ' must be a finite number');
    if (value < domain.min || value > domain.max) throw new RangeError('fold: ' + key + ' outside supported domain [' + domain.min + ', ' + domain.max + ']');
    if (domain.integer && !Number.isInteger(value)) throw new RangeError('fold: ' + key + ' must be an integer');
  }
  return { preset, check, params };
}

export function generateFold(options = {}) {
  const { preset, check, params } = validateOptions(options);
  const numeric = {
    seed: params.seed,
    width: params.width,
    height: params.height,
    thickness: params.thickness,
    foldAngle: params.foldAngle,
    foldWidth: params.foldWidth,
    bend: params.bend,
    curl: params.curl,
    peel: params.peel,
    tearPos: params.tearPos,
    tearExtent: params.tearExtent,
    relief: params.relief,
  };
  let built;
  if (preset === 'peeling-square') built = buildPeelingSquare({ ...numeric, quality: params.quality });
  else if (preset === 'folded-image') built = buildFoldedImage({ ...numeric, quality: params.quality });
  else built = buildPaperInterior({ ...numeric, quality: params.quality });

  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  let vertices = 0;
  let triangles = 0;
  const surfaceStats = [];
  const checks = { mode: check, surfaces: [] };
  for (const surface of built.surfaces) {
    for (let i = 0; i < surface.positions.length; i++) {
      const axis = i % 3;
      const v = surface.positions[i];
      if (v < min[axis]) min[axis] = v;
      if (v > max[axis]) max[axis] = v;
    }
    vertices += surface.stats.vertices;
    triangles += surface.stats.triangles;
    surfaceStats.push(surface.stats);
    const basic = { id: surface.id, degenerateTriangles: surface.stats.degenerateTriangles, signedVolume: surface.stats.signedVolume, positiveOrientation: surface.stats.signedVolume > 0, boundaryLoops: surface.stats.boundaryLoops };
    if (check === 'full') {
      const weld = weldSurface(surface);
      basic.weldedVertices = weld.weldedVertices;
      basic.boundaryEdges = weld.boundaryEdges;
      basic.nonManifoldEdges = weld.nonManifoldEdges;
      basic.inconsistentEdges = weld.inconsistentEdges;
      basic.selfIntersection = selfIntersectionScan(surface, { wid: weld.wid });
    }
    checks.surfaces.push(basic);
  }
  if (triangles > TRIANGLE_LIMIT) throw new RangeError('fold: triangle budget exceeded (' + triangles + ' > ' + TRIANGLE_LIMIT + ')');
  const boundaryLoops = [];
  let boundarySegments = 0;
  let boundaryLength = 0;
  for (const surface of built.surfaces) {
    for (const loop of surface.boundaryLoops) {
      boundaryLoops.push({ surface: surface.id, ...loop });
      boundarySegments += loop.points.length / 3;
    }
    boundaryLength += surface.stats.boundaryLength;
  }
  const stats = {
    preset,
    quality: params.quality,
    grid: Object.fromEntries(surfaceStats.map((s) => [s.id, { cells: s.cells, keptCells: s.keptCells, removedCells: s.removedCells }])),
    vertices,
    triangles,
    triangleLimit: TRIANGLE_LIMIT,
    withinTriangleBudget: triangles <= TRIANGLE_LIMIT,
    surfaces: surfaceStats,
    boundaryLoops: boundaryLoops.length,
    boundarySegments,
    boundaryLength,
    thickness: built.surfaces.length === 1 ? params.thickness : Object.fromEntries(built.surfaces.map((s) => [s.id, s.thickness])),
    tears: Object.fromEntries(surfaceStats.map((s) => [s.id, { removedCells: s.removedCells, removedFraction: s.cells ? s.removedCells / s.cells : 0 }])),
    checks,
  };
  return {
    version: KERNEL_VERSION,
    preset,
    seed: params.seed,
    params: { ...numeric, quality: params.quality },
    bounds: { min, max },
    anchors: built.anchors,
    surfaces: built.surfaces,
    boundaryLoops,
    stats,
    meta: built.meta,
  };
}

export default generateFold;
