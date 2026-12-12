// D082 — terrain and water massing for the +6…+3 basin.
// Everything is deterministic (seeded), generated once by build-variant.mjs
// and loaded as real geometry; no runtime placement invention.
import { MeshBuilder, hexLinear, mix } from './glb.mjs';

export const PALETTE = {
  sand: '#c7b494',
  sandLight: '#d6c6a8',
  sandDark: '#a68d6c',
  ochre: '#9b7b53',
  terracotta: '#8d6650',
  rust: '#79553f',
  umber: '#67513d',
  olive: '#6d7050',
  sage: '#83906f',
  stone: '#69665a',
  stoneDark: '#4b4942',
  stoneLight: '#8b8573',
  ceramic: '#d3c3a8',
  ceramicDark: '#b49d79',
  water: '#33595a',
  waterLight: '#7fa3a1',
  fiber: '#c3b08a',
  reed: '#939a5f',
  reedDry: '#b0a06b',
  fungus: '#b08a77',
  haze: '#b4c1c1',
};

// Path-centre ground profile sampled from the live D081 candidate (W0).
export const GROUND = [
  [0, -7.03], [250, -30.2], [500, -57.9], [750, -85.5], [1000, -114.0],
  [1250, -145.3], [1500, -177.7], [1750, -219.7], [2000, -263.2], [2250, -288.5],
  [2500, -314.4], [2750, -335.6], [3000, -356.1], [3250, -377.4], [3500, -398.5],
  [3750, -420.6], [4000, -443.1], [4250, -466.1], [4500, -489.6], [4750, -514.3],
  [5000, -539.5], [5250, -570.4], [5500, -599.7], [5750, -594.0], [6000, -588.2],
  [6250, -625.3], [6500, -661.6], [6750, -681.5], [7000, -701.7], [7250, -727.0],
  [7500, -752.2], [7750, -778.3], [8000, -805.0], [8250, -828.3], [8500, -851.8],
  [8750, -872.6], [9000, -892.6], [9250, -940.0], [9500, -993.4], [9800, -1040],
];
export function groundY(z) {
  const q = Math.max(0, Math.min(GROUND.length - 1, z / 250));
  const i = Math.floor(q), u = q - i;
  const a = GROUND[i], b = GROUND[Math.min(GROUND.length - 1, i + 1)];
  return a[1] + (b[1] - a[1]) * u;
}
export function ground(x, z) {
  return groundY(z) - 3.2e-6 * x * x + 14;
}

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function noise(x, z, seed = 0) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const h = (i, j) => hash(i * 57.3 + j * 131.7 + seed * 19.19);
  return (h(xi, zi) * (1 - u) + h(xi + 1, zi) * u) * (1 - v) + (h(xi, zi + 1) * (1 - u) + h(xi + 1, zi + 1) * u) * v;
}
export function fbm(x, z, seed = 0, oct = 4) {
  let a = 0.5, f = 1, s = 0;
  for (let o = 0; o < oct; o++) { s += a * noise(x * f, z * f, seed + o * 17); a *= 0.5; f *= 2.03; }
  return s;
}
export function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }

export const valleyWidth = (z) => 600 + 2400 * Math.pow(Math.max(0, Math.min(1, z / 7000)), 0.7);

function shade(color, l) {
  const c = Array.isArray(color) ? color : hexLinear(color);
  const k = 1 + l;
  return [c[0] * k, c[1] * k, c[2] * k];
}
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hexLinear(v)]));

// A layered valley wall: vertical strata faces with real ledges and vertical
// erosion gullies, an eroded talus foot and a broken top edge. This replaces
// the flat D081 canyon masses with actual cliff massing.
export function ridgeWall({ side, z0 = -200, z1 = 9800, segments = 150, layers = 8, seed = 1, tone = 1 }) {
  const b = new MeshBuilder();
  const strata = [C.umber, C.rust, C.terracotta, C.ochre, C.sandDark, C.olive, C.stone, C.sand, C.terracotta, C.umber];
  const peaks = [[700, 520], [1900, 760], [3200, 600], [4600, 880], [6100, 640], [7600, 820], [9000, 560]];
  const ridgeH = (z) => {
    let h = 240;
    for (const [pz, ph] of peaks) h += ph * Math.exp(-(((z - pz) / 820) ** 2));
    return h * (0.86 + 0.30 * fbm(z * 0.0017, seed * 3.1, seed, 4)) + 70 * (noise(z * 0.022, seed, seed + 8) - 0.5);
  };
  const width = (z) => valleyWidth(z) * (0.94 + 0.10 * fbm(z * 0.0013, side * 7.7, seed + 5, 3));
  // non-uniform layer thickness so the bands do not read as fabric stripes
  const fr = [];
  for (let l = 0; l < layers; l++) fr.push(0.28 + 1.7 * noise(l * 2.7, seed, seed + 2));

  const stations = [];
  for (let i = 0; i <= segments; i++) {
    const z = z0 + (z1 - z0) * (i / segments);
    const base = side * width(z);
    const h = ridgeH(z) * tone;
    const gy = ground(0, z);
    const gully = (noise(i * 0.23, 0.5, seed + 11) - 0.5) * 64 + (noise(i * 0.71, 1.5, seed + 13) - 0.5) * 26;
    const local = fr.map((f, l) => f * (0.55 + 0.9 * noise(z * 0.004 + l * 0.1, l * 1.3, seed + 4)));
    const sum = local.reduce((a, b) => a + b, 0);
    const cum = [0];
    for (const f of local) cum.push(cum[cum.length - 1] + f / sum);
    const rows = [];
    for (let l = 0; l <= layers; l++) {
      const inset = 24 * l + (noise(i * 0.9, l * 1.9, seed + l) - 0.5) * (l ? 16 : 4);
      const x = base + side * (inset + (l ? gully : gully * 0.5));
      rows.push([x, gy + h * cum[l], z]);
    }
    rows.push([base + side * (24 * layers + 300), gy + h + 18 * fbm(z * 0.01, 4, seed, 2), z]);
    stations.push(rows);
  }
  for (let i = 1; i < stations.length; i++) {
    const p = stations[i - 1], q = stations[i];
    const z0s = p[0][2], z1s = q[0][2];
    for (let l = 0; l < layers; l++) {
      const baseCol = shade(strata[l % strata.length], (noise(i * 0.37, l * 5.1, seed) - 0.5) * 0.18);
      const k = 0.82 + 0.36 * noise(i * 0.6, l * 2.2, seed + 7);
      const col = [baseCol[0] * k, baseCol[1] * k, baseCol[2] * k];
      // vertical face
      b.flatQuad([p[l][0], p[l][1], z0s], [q[l][0], q[l][1], z1s], [q[l][0], q[l + 1][1], z1s], [p[l][0], p[l + 1][1], z0s], col);
      // dark crevice at the layer foot
      const dark = [col[0] * 0.55, col[1] * 0.55, col[2] * 0.55];
      b.flatQuad([p[l][0], p[l][1], z0s], [q[l][0], q[l][1], z1s], [q[l][0], q[l][1] + 10, z1s], [p[l][0], p[l][1] + 10, z0s], dark);
      // horizontal ledge to the next layer
      if (l < layers - 1) {
        const c2 = mix(strata[(l + 1) % strata.length], C.sandLight, 0.42);
        b.flatQuad([p[l][0], p[l + 1][1], z0s], [q[l][0], q[l + 1][1], z1s], [q[l + 1][0], q[l + 1][1], z1s], [p[l + 1][0], p[l + 1][1], z0s], c2);
      }
    }
    // plateau cap
    const cTop = mix(C.sand, C.olive, 0.25 + 0.2 * noise(i * 0.2, 1.2, seed));
    b.flatQuad([p[layers][0], p[layers][1], z0s], [q[layers][0], q[layers][1], z1s], [q[layers + 1][0], q[layers + 1][1], z1s], [p[layers + 1][0], p[layers + 1][1], z0s], cTop);
  }
  // talus foot: coarse blocks, two bands, at the real wall base
  for (let i = 0; i <= segments; i += 2) {
    const z = z0 + (z1 - z0) * (i / segments);
    const base = side * width(z);
    for (let k = 0; k < 4; k++) {
      const off = 18 + 150 * hash(i * 3.1 + k * 7.7 + seed);
      const r = 8 + 34 * hash(i * 1.7 + k * 3.3 + seed * 2);
      const y = ground(0, z) + r * 0.28;
      const x = base - side * off;
      blob(b, x, y, z, r, r * 0.6, r, k % 2 ? C.stone : C.stoneDark, seed + i + k);
    }
  }
  return b;
}

// A terraced butte: vertical strata walls, real ledges and an irregular plan,
// not a smooth cone. The silhouette is asymmetric on purpose.
export function terraceMesa({ cx, cz, radius = 420, height = 520, layers = 6, seed = 3, squash = 0.78 }) {
  const b = new MeshBuilder();
  const strata = [C.umber, C.rust, C.terracotta, C.ochre, C.sandDark, C.olive, C.stone, C.sand];
  const baseY = ground(cx, cz) - 20;
  const N = 42;
  const fr = [];
  for (let l = 0; l < layers; l++) fr.push(0.35 + 1.5 * noise(l * 3.1, seed, seed + 1));
  const sum = fr.reduce((a, b) => a + b, 0);
  const cum = [0];
  for (const f of fr) cum.push(cum[cum.length - 1] + f / sum);
  const radii = [];
  for (let l = 0; l <= layers; l++) radii.push(radius * (1 - 0.085 * l) * (0.9 + 0.18 * noise(l * 2.3, seed, seed)));
  const ang = (i, l, r) => {
    const a = (i / N) * Math.PI * 2;
    const g1 = 1 + 0.12 * Math.sin(a * 3 + seed + l * 0.2) + 0.07 * Math.sin(a * 7 + seed * 2 + l);
    const gully = 1 - 0.16 * Math.exp(-((Math.sin(a * 2 + seed * 0.7)) ** 8));
    const rr = r * g1 * gully * (0.96 + 0.08 * noise(i * 0.7, l * 2.1, seed));
    return [cx + Math.cos(a) * rr, cz + Math.sin(a) * rr * squash];
  };
  for (let l = 0; l < layers; l++) {
    const y0 = baseY + height * cum[l];
    const y1 = baseY + height * cum[l + 1];
    const col = mix(strata[l % strata.length], C.sandDark, 0.12 + 0.12 * noise(l, 1, seed));
    for (let i = 0; i < N; i++) {
      const a = ang(i, l, radii[l]), b2 = ang((i + 1) % N, l, radii[l]);
      const a1 = ang(i, l, radii[l + 1]), b1 = ang((i + 1) % N, l, radii[l + 1]);
      const k = 0.84 + 0.3 * noise(i * 0.31, l * 3.7, seed);
      const cc = [col[0] * k, col[1] * k, col[2] * k];
      b.flatQuad([a[0], y0, a[1]], [b2[0], y0, b2[1]], [b2[0], y1, b2[1]], [a[0], y1, a[1]], cc);
      b.flatQuad([a1[0], y1, a1[1]], [b1[0], y1, b1[1]], [b2[0], y1, b2[1]], [a[0], y1, a[1]], mix(cc, C.sandLight, 0.35));
    }
  }
  const topY = baseY + height;
  const topR = radii[layers];
  const center = b.vertex([cx, topY, cz], mix(C.sand, C.olive, 0.2));
  const ring = [];
  for (let i = 0; i < N; i++) {
    const p = ang(i, layers, topR);
    ring.push(b.vertex([p[0], topY, p[1]], mix(C.sand, C.sage, 0.25)));
  }
  for (let i = 0; i < N; i++) b.tri(center, ring[i], ring[(i + 1) % N]);
  // talus apron: more, larger blocks at the foot
  for (let i = 0; i < 30; i++) {
    const a = hash(i * 3.7 + seed) * Math.PI * 2;
    const d = radius * (0.98 + 0.3 * hash(i * 1.3 + seed));
    const r = 14 + 52 * hash(i * 7.1 + seed) ** 1.3;
    blob(b, cx + Math.cos(a) * d, ground(cx, cz) + r * 0.25, cz + Math.sin(a) * d * squash, r, r * 0.6, r, i % 3 ? C.stone : C.stoneDark, seed + i);
  }
  return b;
}

export function blob(b, cx, cy, cz, rx, ry, rz, color, seed, seg = 7) {
  const c = color;
  const top = [cx + (hash(seed + 1) - 0.5) * rx * 0.4, cy + ry, cz + (hash(seed + 2) - 0.5) * rz * 0.4];
  const ring = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2 + hash(seed + i) * 0.4;
    const r = 0.65 + 0.5 * hash(seed * 3 + i);
    ring.push([cx + Math.cos(a) * rx * r, cy + ry * 0.15 * (hash(seed + i * 5) - 0.5), cz + Math.sin(a) * rz * r]);
  }
  const bottom = [cx, cy - ry * 0.25, cz];
  for (let i = 0; i < seg; i++) {
    const p0 = ring[i], p1 = ring[(i + 1) % seg];
    const k = 0.85 + 0.3 * hash(seed + i * 11);
    b.flatTri(p0, p1, top, [c[0] * k, c[1] * k, c[2] * k]);
    b.flatTri(p0, bottom, p1, [c[0] * k * 0.7, c[1] * k * 0.7, c[2] * k * 0.7]);
  }
}

// Approach ground (+3): a finer patch with a pale paper path, damp margins and
// small relief. It sits just above the wide floor patch so the final metres do
// not read as one flat quad.
export function approachGround({ seed = 91 } = {}) {
  const b = new MeshBuilder();
  const x0 = -620, x1 = 620, z0 = 30, z1 = 380, nx = 64, nz = 36;
  const H = (x, z) => {
    const path = Math.exp(-((x / 72) ** 2));
    const n = fbm(x * 0.03, z * 0.03, seed, 3);
    const bed = -7.5 * Math.exp(-(((x - riverCenter(z)) / (riverWidth(z) + 55)) ** 2));
    return ground(x, z) + 0.45 + (1 - path) * (1.2 + 3.5 * (n - 0.45)) + path * 0.15 + bed;
  };
  const grid = [];
  for (let j = 0; j <= nz; j++) {
    const z = z0 + (z1 - z0) * (j / nz);
    const row = [];
    for (let i = 0; i <= nx; i++) {
      const x = x0 + (x1 - x0) * (i / nx);
      const y = H(x, z);
      const damp = Math.exp(-(((x + 140) / 170) ** 2));
      const path = Math.exp(-((x / 52) ** 2));
      const fine = noise(x * 0.12, z * 0.12, seed + 4);
      let col = mix(C.sand, C.sandDark, 0.25 + 0.45 * fine);
      col = mix(col, C.olive, 0.22 * damp);
      col = mix(col, C.sandLight, 0.9 * path);
      row.push(b.vertex([x, y, z], col));
    }
    grid.push(row);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) b.quad(grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]);
  return b;
}

// Basin floor: a low-relief patch that hides the flat pale datum with dunes,
// dry channels and trampled paths. Amplitude fades to zero on the axis and at
// the edges so the original datum and the protected approach stay untouched.
export function floorPatch({ x0 = -1150, x1 = 1150, z0 = -40, z1 = 9550, nx = 56, nz = 200, seed = 7 } = {}) {
  const b = new MeshBuilder();
  const H = (x, z) => {
    const edge = smooth((Math.abs(x) - 110) / 260) * smooth((z - 30) / 180) * smooth((9550 - z) / 300);
    if (edge <= 0) return ground(x, z) + 0.35;
    const dune = 4.5 * (fbm(x * 0.006, z * 0.004, seed, 3) - 0.45);
    const chan = -8 * Math.exp(-(((x + 260 + 90 * Math.sin(z / 420)) / 85) ** 2)) * smooth(z / 1200);
    const chan2 = -5 * Math.exp(-(((x - 300 - 70 * Math.cos(z / 520)) / 70) ** 2)) * smooth((z - 900) / 1600);
    const bed = -7.5 * Math.exp(-(((x - riverCenter(z)) / (riverWidth(z) + 55)) ** 2));
    return ground(x, z) + 0.35 + edge * (dune + chan + chan2) + bed;
  };
  const grid = [];
  for (let j = 0; j <= nz; j++) {
    const z = z0 + (z1 - z0) * (j / nz);
    const row = [];
    for (let i = 0; i <= nx; i++) {
      const x = x0 + (x1 - x0) * (i / nx);
      const y = H(x, z);
      const n = fbm(x * 0.012, z * 0.01, seed + 3, 3);
      const fine = noise(x * 0.06, z * 0.05, seed + 9);
      const wet = Math.exp(-(((x + 260 + 90 * Math.sin(z / 420)) / 130) ** 2));
      const base = mix(C.sand, C.sandDark, 0.2 + 0.5 * n + 0.12 * fine);
      const col = mix(base, C.olive, 0.10 * n + 0.12 * wet);
      row.push(b.vertex([x, y, z], col));
    }
    grid.push(row);
  }
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = grid[j][i], bb = grid[j][i + 1], c = grid[j + 1][i + 1], d = grid[j + 1][i];
      b.quad(a, bb, c, d);
    }
  }
  return b;
}

export function farRange({ z = -11000, x0 = -16000, x1 = 16000, segments = 90, seed = 21, baseH = 2600, varH = 2100, colorA = '#b4c1c1', colorB = '#8fa3a6', baseOffset = -600 } = {}) {
  const b = new MeshBuilder();
  const baseY = groundY(0) + baseOffset;
  let prev = null;
  for (let i = 0; i <= segments; i++) {
    const x = x0 + (x1 - x0) * (i / segments);
    const h = baseH + varH * fbm(x * 0.00045, seed * 1.7, seed, 4) + 0.35 * varH * Math.sin(x * 0.00022 + seed);
    const y = baseY + h;
    const col = mix(hexLinear(colorA), hexLinear(colorB), 0.4 + 0.35 * noise(i * 0.3, seed, seed));
    if (prev) b.flatQuad(prev.p, [x, y, z], [x, baseY, z], prev.pb, col);
    prev = { p: [x, y, z], pb: [x, baseY, z] };
  }
  return b;
}

// River / pond with a shared waterline: water and bank meshes are generated
// from the same boundary vertices, so the contact is exact (no offset fins).
export const riverCenter = (z) => {
  const base = -240 + 150 * Math.sin(z / 520 + 0.6) - 70 * Math.sin(z / 190);
  const app = Math.max(0, 1 - z / 520);
  return base * (1 - app) + (-62) * app;
};
export const riverWidth = (z) => {
  const base = 62 + 26 * Math.sin(z / 340 + 1.2) + 60 * Math.exp(-(((z - 720) / 240) ** 2));
  const app = Math.max(0, 1 - z / 520);
  return base * (1 - app) + 30 * app;
};

export function waterSystem({ z0 = 120, z1 = 3500, step = 24, seed = 31, waterMat = 0 } = {}) {
  const water = new MeshBuilder();
  const bank = new MeshBuilder();
  const foam = new MeshBuilder();
  const stations = [];
  for (let z = z0; z <= z1; z += step) {
    const x = riverCenter(z), w = riverWidth(z);
    const y = ground(x, z) + 3.0;
    stations.push({ z, x, w, y });
  }
  // outward normal of the actual centreline (not a fixed x offset), so banks
  // never cross the water on a bend
  const normalAt = (i) => {
    const a = stations[Math.max(0, i - 1)], b = stations[Math.min(stations.length - 1, i + 1)];
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    return [-dz / l, dx / l];
  };
  const rows = [];
  const edge = { '-1': [], '1': [] };
  for (let i = 0; i < stations.length; i++) {
    const st = stations[i], [nx, nz] = normalAt(i);
    const deep = mix(C.water, C.waterLight, 0.22 + 0.18 * noise(st.z * 0.01, 3, seed));
    const l = [st.x - nx * st.w, st.y, st.z - nz * st.w];
    const r = [st.x + nx * st.w, st.y, st.z + nz * st.w];
    rows.push([water.vertex(l, deep), water.vertex(r, mix(deep, C.waterLight, 0.22))]);
    edge['-1'].push({ p: l, n: [nx, nz], st, side: -1 });
    edge['1'].push({ p: r, n: [nx, nz], st, side: 1 });
  }
  for (let i = 0; i < rows.length - 1; i++) {
    const [l0, r0] = rows[i], [l1, r1] = rows[i + 1];
    water.quad(l0, r0, r1, l1);
  }
  for (const side of [-1, 1]) {
    const e = edge[String(side)];
    for (let i = 0; i < e.length - 1; i++) {
      const a = e[i], b = e[i + 1];
      const steps = [[0.0, 0.45], [8.0, 2.2], [18.0, 4.8], [30.0, 7.8]];
      const cols = [mix(C.sandDark, C.umber, 0.25), C.sandDark, mix(C.sand, C.sage, 0.2), mix(C.sand, C.olive, 0.16)];
      for (let k = 0; k < steps.length - 1; k++) {
        const [o0, h0] = steps[k], [o1, h1] = steps[k + 1];
        const p00 = [a.p[0] + a.n[0] * side * o0, a.p[1] + h0, a.p[2] + a.n[1] * side * o0];
        const p10 = [b.p[0] + b.n[0] * side * o0, b.p[1] + h0, b.p[2] + b.n[1] * side * o0];
        const p01 = [a.p[0] + a.n[0] * side * o1, a.p[1] + h1, a.p[2] + a.n[1] * side * o1];
        const p11 = [b.p[0] + b.n[0] * side * o1, b.p[1] + h1, b.p[2] + b.n[1] * side * o1];
        bank.flatQuad(p00, p10, p11, p01, cols[k]);
      }
      if (i % 3 === 0) {
        const rr = 2.2 + 4 * hash(i * 1.7 + side * 3 + seed);
        const bx = a.p[0] + a.n[0] * side * (10 + 6 * hash(i + seed));
        const bz = a.p[2] + a.n[1] * side * (10 + 6 * hash(i + seed));
        blob(bank, bx, a.p[1] + rr * 0.4, bz, rr, rr * 0.7, rr, C.stoneLight, seed + i * 2 + side);
      }
    }
  }
  return { water, bank, foam, stations, waterMat };
}
