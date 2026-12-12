// D082 — vegetation and rock masses for the +6…+3 basin.
// Placement is seeded and tied to real surfaces (river edge, cliff foot,
// valley floor); every plant has a base vertex on the ground, not floating.
import { MeshBuilder, hexLinear, mix } from './glb.mjs';
import { ground, valleyWidth, riverCenter, riverWidth, noise, fbm, PALETTE } from './terrain.mjs';

const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hexLinear(v)]));

function rnd(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function pick(arr, seed) { return arr[Math.floor(rnd(seed) * arr.length) % arr.length]; }

function blade(b, x, y, z, h, lean, w, color, seed) {
  const dx = Math.cos(lean) * h * 0.32, dz = Math.sin(lean) * h * 0.32;
  const tx = x + dx, tz = z + dz, ty = y + h;
  const nx = Math.cos(lean + Math.PI / 2) * w, nz = Math.sin(lean + Math.PI / 2) * w;
  const c = [color[0] * (0.85 + 0.3 * rnd(seed)), color[1] * (0.85 + 0.3 * rnd(seed + 1)), color[2] * (0.85 + 0.3 * rnd(seed + 2))];
  b.flatTri([x - nx, y, z - nz], [x + nx, y, z + nz], [tx, ty, tz], c);
  // a second, narrower face makes the blade readable from the side
  b.flatTri([x - nz * 0.5, y, z + nx * 0.5], [x + nz * 0.5, y, z - nx * 0.5], [tx, ty, tz], [c[0] * 0.82, c[1] * 0.82, c[2] * 0.82]);
}

export function reedClump(b, x, z, seed, scale = 1) {
  const y = ground(x, z);
  const n = 6 + Math.floor(rnd(seed) * 5);
  for (let i = 0; i < n; i++) {
    const a = rnd(seed + i * 3.1) * Math.PI * 2;
    const r = rnd(seed + i * 5.7) * 16 * scale;
    const h = (18 + 34 * rnd(seed + i * 7.3)) * scale;
    const col = pick([C.reed, C.reedDry, C.sage, C.olive], seed + i);
    blade(b, x + Math.cos(a) * r, y, z + Math.sin(a) * r, h, a + (rnd(seed + i) - 0.5) * 0.7, 1.6 + 1.4 * rnd(seed + i * 2), col, seed + i * 11);
  }
}

export function grassTuft(b, x, z, seed, scale = 1) {
  const y = ground(x, z);
  for (let i = 0; i < 4; i++) {
    const a = rnd(seed + i) * Math.PI * 2;
    blade(b, x + Math.cos(a) * 4 * scale, y, z + Math.sin(a) * 4 * scale, (6 + 13 * rnd(seed + i * 2.3)) * scale, a, 1.1, pick([C.sage, C.reedDry, C.olive], seed + i * 3), seed + i * 5);
  }
}

export function shrub(b, x, z, seed, scale = 1) {
  const y = ground(x, z);
  for (let i = 0; i < 5; i++) {
    const a = rnd(seed + i * 2.1) * Math.PI * 2;
    const r = (4 + 10 * rnd(seed + i * 3.7)) * scale;
    const rr = (5 + 5 * rnd(seed + i * 5.1)) * scale;
    const cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
    const cy = y + rr * 0.9;
    const col = pick([C.sage, C.olive, C.reedDry, C.stoneLight], seed + i);
    const top = [cx, cy + rr, cz];
    const ring = [];
    for (let k = 0; k < 6; k++) {
      const aa = (k / 6) * Math.PI * 2;
      ring.push([cx + Math.cos(aa) * rr, cy, cz + Math.sin(aa) * rr]);
    }
    for (let k = 0; k < 6; k++) b.flatTri(ring[k], ring[(k + 1) % 6], top, [col[0] * 0.9, col[1] * 0.9, col[2] * 0.9]);
    for (let k = 0; k < 6; k++) b.flatTri([cx, y - 2, cz], ring[(k + 1) % 6], ring[k], [C.stoneDark[0] * 0.8, C.stoneDark[1] * 0.8, C.stoneDark[2] * 0.8]);
  }
}

export function fungus(b, x, z, seed, scale = 1) {
  const y = ground(x, z);
  const h = (5 + 11 * rnd(seed)) * scale;
  const w = 2.5 + 2 * rnd(seed + 1);
  const col = pick([C.fungus, C.ceramicDark, C.sandDark], seed + 2);
  b.flatQuad([x - w, y, z], [x + w, y, z], [x + w * 0.6, y + h, z], [x - w * 0.6, y + h, z], [col[0] * 0.7, col[1] * 0.7, col[2] * 0.7]);
  const cap = [x, y + h + 3 * scale, z];
  const ring = [];
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    ring.push([x + Math.cos(a) * w * 2.4, y + h, z + Math.sin(a) * w * 2.4]);
  }
  for (let k = 0; k < 7; k++) b.flatTri(ring[k], ring[(k + 1) % 7], cap, col);
}

export function rock(b, x, z, seed, scale = 1) {
  const y = ground(x, z);
  const r = (3 + 40 * rnd(seed) ** 2) * scale;
  const rx = r * (0.8 + 0.5 * rnd(seed + 1)), ry = r * (0.5 + 0.5 * rnd(seed + 2)), rz = r * (0.8 + 0.5 * rnd(seed + 3));
  const top = [x + (rnd(seed + 4) - 0.5) * rx, y + ry, z + (rnd(seed + 5) - 0.5) * rz];
  const ring = [];
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + rnd(seed + k) * 0.4;
    const rr = 0.6 + 0.55 * rnd(seed + k * 3);
    ring.push([x + Math.cos(a) * rx * rr, y + ry * 0.1, z + Math.sin(a) * rz * rr]);
  }
  const col = pick([C.stone, C.stoneDark, C.stoneLight, C.sandDark], seed);
  const bottom = [x, y - ry * 0.3, z];
  for (let k = 0; k < 7; k++) {
    const p0 = ring[k], p1 = ring[(k + 1) % 7];
    const kk = 0.78 + 0.35 * rnd(seed + k * 7);
    b.flatTri(p0, p1, top, [col[0] * kk, col[1] * kk, col[2] * kk]);
    b.flatTri(p0, bottom, p1, [col[0] * 0.6, col[1] * 0.6, col[2] * 0.6]);
  }
}

// tall dry stalk groves: the scale-makers at +6/+5, grouped rather than a
// uniform field of white straw
export function stalkGrove(b, x, z, seed, scale = 1) {
  const y = ground(x, z);
  const n = 5 + Math.floor(rnd(seed) * 7);
  for (let i = 0; i < n; i++) {
    const a = rnd(seed + i * 2.3) * Math.PI * 2;
    const r = rnd(seed + i * 3.1) * 46 * scale;
    const h = (45 + 100 * rnd(seed + i * 5.3)) * scale;
    const bx = x + Math.cos(a) * r;
    const bz = z + Math.sin(a) * r;
    const by = ground(bx, bz);
    const lean = (rnd(seed + i * 7.7) - 0.5) * 0.5;
    const col = pick([C.reedDry, C.sage, C.reed, C.ochre], seed + i);
    // tapered stem: two crossed quads, 3 segments so it curves
    const seg = 4;
    let px = bx, py = by, pz = bz;
    for (let k = 1; k <= seg; k++) {
      const t = k / seg;
      const nx2 = bx + Math.sin(lean + t * 1.2) * h * 0.22 * t;
      const ny2 = by + h * t;
      const nz2 = bz + Math.cos(lean + t * 0.9) * h * 0.14 * t;
      const w = (1.6 - 1.1 * t) * scale;
      b.flatQuad([px - w, py, pz], [px + w, py, pz], [nx2 + w * 0.5, ny2, nz2], [nx2 - w * 0.5, ny2, nz2], [col[0] * (0.8 + 0.2 * t), col[1] * (0.8 + 0.2 * t), col[2] * (0.8 + 0.2 * t)]);
      b.flatQuad([px, py, pz - w], [px, py, pz + w], [nx2, ny2, nz2 + w * 0.5], [nx2, ny2, nz2 - w * 0.5], [col[0] * 0.85, col[1] * 0.85, col[2] * 0.85]);
      px = nx2; py = ny2; pz = nz2;
    }
    // dry seed head
    const head = [px, py + 4 * scale, pz];
    for (let k = 0; k < 5; k++) {
      const aa = (k / 5) * Math.PI * 2;
      b.flatTri([px, py - 2, pz], [px + Math.cos(aa) * 4 * scale, py + 2, pz + Math.sin(aa) * 4 * scale], head, C.sandLight);
    }
  }
}

export function life({ seed = 41 } = {}) {
  const b = new MeshBuilder();
  // river-edge reeds, on the exact bank line
  for (let z = 160; z < 3300; z += 20) {
    if (z < 380) continue;
    for (const side of [-1, 1]) {
      if (rnd(z * 1.7 + side) > 0.66) continue;
      const off = 8 + 26 * rnd(z * 3.1 + side);
      const x = riverCenter(z) + side * (riverWidth(z) + off);
      reedClump(b, x, z, seed + z + side * 11, 0.9 + 0.5 * rnd(z));
    }
  }
  // dry grass on the floor, avoiding the flight axis close to the camera
  for (let i = 0; i < 380; i++) {
    const z = 40 + 9300 * rnd(seed + i * 1.3);
    const x = (rnd(seed + i * 2.7) - 0.5) * 2 * (180 + 0.16 * z);
    if (Math.abs(x) < 130 && z < 420) continue;
    grassTuft(b, x, z, seed + i * 3.1, 0.8 + 0.7 * rnd(seed + i));
  }
  // shrubs at cliff feet and in clusters
  for (let i = 0; i < 120; i++) {
    const z = 220 + 9200 * rnd(seed + i * 4.7);
    const side = rnd(seed + i * 1.1) > 0.5 ? 1 : -1;
    const x = side * (valleyWidth(z) * (0.72 + 0.2 * rnd(seed + i * 2.9)));
    shrub(b, x, z, seed + i * 5.3, 0.7 + 0.8 * rnd(seed + i * 3.7));
  }
  // fungus / small ceramic-capped growth near the water and shade
  for (let i = 0; i < 90; i++) {
    const z = 120 + 3600 * rnd(seed + i * 6.1);
    const x = (rnd(seed + i * 2.3) - 0.5) * 1400;
    if (Math.abs(x) < 120) continue;
    fungus(b, x, z, seed + i * 7.9, 0.7 + 0.9 * rnd(seed + i));
  }
  // boulders and talus
  for (let i = 0; i < 160; i++) {
    const z = 0 + 9500 * rnd(seed + i * 8.3);
    const side = rnd(seed + i * 3.3) > 0.5 ? 1 : -1;
    const x = side * (0.55 * valleyWidth(z) + 500 * rnd(seed + i * 1.9));
    rock(b, x, z, seed + i * 9.7, 0.7 + 0.9 * rnd(seed + i));
  }
  // tall group silhouettes at mid distance
  for (let i = 0; i < 100; i++) {
    const z = 600 + 8900 * rnd(seed + i * 7.3);
    const side = rnd(seed + i * 4.1) > 0.5 ? 1 : -1;
    const x = side * (valleyWidth(z) * (0.5 + 0.35 * rnd(seed + i * 2.7)));
    stalkGrove(b, x, z, seed + i * 11.3, 0.7 + 0.6 * rnd(seed + i * 5.1));
  }
  return b;
}
