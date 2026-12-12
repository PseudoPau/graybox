// D082 — continuous growth structures (LAB-M01) and their real supports.
// The arches / rigging are generated with the Morphogenesis kernel:
// centripetal Catmull–Rom → arc-length spaced samples → parallel-transport
// frames → variable-radius sweep. Nothing here is a decorative extrusion of a
// segmented D081 tube.
import * as THREE from '../../../../exhibition/vendor/three.module.js';
import { curveFromPoints, tubeFromPoints, catenaryPoints, braidGeometry } from '../../morphogenesis/morph.js';
import { MeshBuilder, hexLinear, mix } from './glb.mjs';
import { ground, valleyWidth, noise, PALETTE, blob } from './terrain.mjs';

const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hexLinear(v)]));
const shade = (c, l) => [c[0] * (1 + l), c[1] * (1 + l), c[2] * (1 + l)];

function appendGeometry(b, g, color, variance = 0.08, seed = 0) {
  const pos = g.attributes.position.array;
  const idx = g.index ? g.index.array : null;
  const base = b.pos.length / 3;
  const n = pos.length / 3;
  for (let i = 0; i < n; i++) {
    const k = 1 + (Math.sin(i * 12.9898 + seed) * 43758.5453 % 1) * variance;
    b.pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    b.col.push(color[0] * k, color[1] * k, color[2] * k);
  }
  if (idx) for (let i = 0; i < idx.length; i++) b.idx.push(idx[i] + base);
  else for (let i = 0; i < n; i++) b.idx.push(base + i);
}

export function tube(b, ctrl, { samples = 80, radius = 6, radiusFn = null, radialSegments = 8, color = C.fiber, taper = [0.04, 0.04], seed = 1, twist = 0 } = {}) {
  const c = curveFromPoints(ctrl.map((p) => new THREE.Vector3(...p)), { samples });
  const g = tubeFromPoints(c.points, c.frames, { radius, radiusFn, radialSegments, color: null, taper, twist });
  appendGeometry(b, g, color, 0.1, seed);
  return c;
}

export function braid(b, ctrl, { strands = 3, samples = 90, radius = 2.2, spread = 3.2, turns = 7, color = C.fiber, seed = 2 } = {}) {
  const g = braidGeometry(ctrl.map((p) => new THREE.Vector3(...p)), { strands, samples, radius, spread, turns, taper: [0.04, 0.04] });
  appendGeometry(b, g, color, 0.12, seed);
}

// One arch = one continuous closed curve from the left footing, over the apex,
// to the right footing, plus a secondary strand and a hanging fibre curtain.
export function archFrame({ z, seed = 1, widthFactor = 0.54, height = 250 }) {
  const b = new MeshBuilder();
  const support = new MeshBuilder();
  const w = Math.max(330, Math.min(920, valleyWidth(z) * widthFactor));
  const g = ground(0, z);
  const h = height * (0.9 + 0.22 * noise(z * 0.01, seed, seed));
  const left = [-w, g - 4, z + 6];
  const right = [w, g - 4, z - 6];
  const ctrl = [
    left,
    [-w * 0.99, g + h * 0.26, z + 2],
    [-w * 0.82, g + h * 0.62, z - 16],
    [-w * 0.42, g + h * 0.93, z - 34],
    [0, g + h, z - 38],
    [w * 0.42, g + h * 0.93, z - 34],
    [w * 0.82, g + h * 0.62, z - 16],
    [w * 0.99, g + h * 0.26, z + 2],
    right,
  ];
  const radiusAt = (t) => {
    // thicker at the two footings, slender at the apex, with a slow organic pulse
    const base = 6.4 - 3.4 * Math.sin(Math.PI * t) + 0.5 * Math.sin(t * 19 + seed);
    return base;
  };
  const main = tube(b, ctrl, { samples: 90, radius: 6, radiusFn: radiusAt, radialSegments: 7, color: C.fiber, seed });
  // secondary strand follows the same frames, offset slightly
  const pts2 = main.points.map((p, i) => {
    const f = main.frames, t = i / (main.points.length - 1);
    const off = 3.2 + 1.2 * Math.sin(t * 11);
    return [p.x + f.binormals[i].x * off, p.y + f.binormals[i].y * off, p.z + f.binormals[i].z * off];
  });
  const g2 = tubeFromPoints(pts2.map((p) => new THREE.Vector3(...p)), main.frames, { radius: 2.1, radialSegments: 6, taper: [0.02, 0.02] });
  appendGeometry(b, g2, mix(C.fiber, C.sand, 0.3), 0.1, seed + 1);
  // hanging fibre curtain: real catenaries from points on the actual curve
  const n = 7;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const p = main.points[Math.round(t * (main.points.length - 1))];
    const len = 30 + 95 * Math.abs(Math.sin(t * Math.PI * 1.4 + seed));
    const top = [p.x, p.y, p.z];
    const bot = [p.x + 6 * Math.sin(seed + i), p.y - len, p.z + 5 * Math.cos(i * 1.7)];
    const mid = [(top[0] + bot[0]) / 2 + 4 * Math.sin(i + seed), (top[1] + bot[1]) / 2 - 3, (top[2] + bot[2]) / 2];
    tube(b, [top, mid, bot], { samples: 12, radius: 0.9, radialSegments: 4, color: mix(C.fiber, C.olive, 0.25), taper: [0.02, 0.35], seed: seed + i });
  }
  // real footings: stones that the cable enters, not floating ends
  for (const [x, zz] of [[-w, z + 6], [w, z - 6]]) {
    const r = 26 + 10 * noise(seed, x, 3);
    support.flatTri([x - r, g - 6, zz], [x + r, g - 6, zz], [x + r * 0.7, g + r * 1.35, zz], C.stone);
    support.flatTri([x - r, g - 6, zz], [x + r * 0.7, g + r * 1.35, zz], [x - r * 0.7, g + r * 1.4, zz], C.stoneDark);
    support.flatTri([x - r, g - 6, zz], [x - r * 0.7, g + r * 1.4, zz], [x - r * 0.9, g + r * 0.2, zz + r], C.stoneLight);
    support.flatQuad([x - r * 0.7, g + r * 1.4, zz], [x + r * 0.7, g + r * 1.35, zz], [x + r * 0.6, g + r * 1.2, zz - r * 0.9], [x - r * 0.6, g + r * 1.1, zz - r * 0.9], C.stoneDark);
  }
  return { rope: b, support, w, h, g };
}

export function rigging({ seed = 5 } = {}) {
  const b = new MeshBuilder();
  // anchors measured from the live D081 vessel groups (world space, W0 audit)
  const vessels = [
    [-396, 92, 1675], [536, 82, 1006], [1124, -168, 2123],
  ];
  const archApex = [0, ground(0, 1900) + 250, 1862];
  const archApex2 = [0, ground(0, 650) + 250, 612];
  const cables = [
    [vessels[0], archApex, 42],
    [vessels[1], archApex2, 58],
    [vessels[0], [vessels[1][0], vessels[1][1] + 10, vessels[1][2]], 64],
    [vessels[2], [-260, ground(0, 2600) + 520, 2600], 70],
  ];
  for (const [a, z, sag] of cables) {
    const pts = catenaryPoints(new THREE.Vector3(...a), new THREE.Vector3(...z), sag, 60).map((p) => p.toArray());
    braid(b, pts, { strands: 2, samples: 60, radius: 1.8, spread: 2.6, turns: 9, color: C.fiber, seed });
    // a few hanging binder loops
    for (let k = 1; k < 4; k++) {
      const p = pts[Math.round((k / 5) * (pts.length - 1))];
      tube(b, [[p[0], p[1], p[2]], [p[0] + 2, p[1] - 16, p[2]], [p[0], p[1] - 30, p[2] + 1]], { samples: 8, radius: 2.6, radialSegments: 5, color: mix(C.fiber, C.sandDark, 0.3), taper: [0.02, 0.3], seed: seed + k });
    }
  }
  return b;
}

// Slender supports along the route: stone shafts with real capitals and fibre
// wraps, replacing the repeated D081 columns. They sit off the flight axis.
export function supports({ seed = 9 } = {}) {
  const b = new MeshBuilder();
  const spots = [
    [-0.93, 520, 140], [0.93, 1180, 170], [-0.94, 1900, 160], [0.94, 2600, 145],
  ];
  const archZ = [650, 1250, 1900, 2600, 3400];
  spots.forEach(([xf, z, h], idx) => {
    const x = xf * valleyWidth(z);
    const g = ground(x, z);
    const r = 13 + 5 * noise(idx, seed, 1);
    const shaft = [];
    for (let k = 0; k <= 7; k++) {
      const t = k / 7;
      shaft.push([x + (noise(idx * 3.1, k, seed) - 0.5) * 10, g + h * t, z + (noise(k * 4.3, idx, seed) - 0.5) * 8]);
    }
    tube(b, shaft, { samples: 26, radius: r, radiusFn: (t) => r * (1 - 0.45 * t), radialSegments: 7, color: C.stoneLight, taper: [0.02, 0.02], seed: seed + idx });
    for (const [t, rr] of [[0.98, r * 2.2], [0.12, r * 1.7]]) {
      const y = g + h * t;
      const ring = [];
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ring.push([x + Math.cos(a) * rr, y, z + Math.sin(a) * rr]);
      }
      for (let k = 0; k < 8; k++) {
        const p0 = ring[k], p1 = ring[(k + 1) % 8];
        b.flatQuad(p0, p1, [p1[0], p1[1] + 7, p1[2]], [p0[0], p0[1] + 7, p0[2]], mix(C.stone, C.ochre, 0.25));
      }
    }
    for (let k = 0; k < 5; k++) {
      const y = g + 16 + k * 6;
      tube(b, [[x - r, y, z], [x, y + 1.5, z + r * 0.4], [x + r, y, z]], { samples: 8, radius: 1.1, radialSegments: 4, color: C.fiber, taper: [0.02, 0.02], seed: seed + k });
    }
  });
  return b;
}

// Low banks and stones framing the final approach (+3). Kept off the axis.
export function approachBanks({ seed = 17 } = {}) {
  const b = new MeshBuilder();
  for (const side of [-1, 1]) {
    for (let z = 10; z <= 330; z += 18) {
      const x = side * (150 + 55 * noise(z * 0.03, side, seed) + 40 * Math.sin(z / 60));
      const y = ground(x, z);
      const h = 26 + 34 * noise(z * 0.05, side * 3, seed);
      const r = 30 + 20 * noise(z * 0.02, side * 5, seed);
      // eroded bank block
      b.flatQuad([x - r, y - 4, z], [x + r, y - 4, z], [x + r * 0.8, y + h, z + 14], [x - r * 0.7, y + h * 0.9, z + 14], mix(C.sandDark, C.umber, 0.25));
      b.flatQuad([x - r, y - 4, z + 16], [x + r * 0.5, y - 4, z + 16], [x + r * 0.8, y + h, z + 14], [x - r * 0.7, y + h * 0.9, z + 14], mix(C.terracotta, C.sandDark, 0.45));
      if (z % 36 === 0) {
        for (let k = 0; k < 3; k++) {
          const rx = x + side * (10 + 18 * noise(z, k, seed));
          const rr = 4 + 8 * noise(z * 0.1, k * 2, seed);
          const p = [rx, y + rr * 0.5, z + 4 + k * 5];
          b.flatTri([p[0] - rr, p[1] - rr * 0.4, p[2]], [p[0] + rr, p[1] - rr * 0.4, p[2]], [p[0], p[1] + rr, p[2]], C.stone);
        }
      }
    }
  }
  return b;
}

// Low stratified cliffs that frame the final approach (+3). They stay outside
// |x| ≈ 190 so the flight axis and the original square entry stay clear.
export function approachCliffs({ seed = 51 } = {}) {
  const b = new MeshBuilder();
  for (const side of [-1, 1]) {
    const N = 34, layers = 6;
    const rows = [];
    for (let i = 0; i <= N; i++) {
      const z = -20 + 380 * (i / N);
      const base = side * (196 + 70 * noise(z * 0.02, side, seed) + 34 * Math.sin(z / 55));
      const h = 150 + 130 * noise(z * 0.013, side * 3, seed) + 28 * Math.sin(z / 31 + side);
      const cols = [];
      for (let l = 0; l <= layers; l++) {
        const inset = 12 * l + 8 * noise(i * 0.9, l, seed);
        cols.push([base + side * inset, ground(0, z) + h * (l / layers), z]);
      }
      rows.push(cols);
    }
    const strata = [C.umber, C.terracotta, C.ochre, C.sandDark, C.olive, C.stone];
    for (let i = 1; i <= N; i++) {
      const p = rows[i - 1], q = rows[i];
      for (let l = 0; l < layers; l++) {
        const col = shade(strata[l % strata.length], (noise(i * 0.4, l * 2 + side, seed) - 0.5) * 0.2);
        b.flatQuad([p[l][0], p[l][1], p[l][2]], [q[l][0], q[l][1], q[l][2]], [q[l][0], q[l + 1][1], q[l][2]], [p[l][0], p[l + 1][1], p[l][2]], col);
        if (l < layers - 1) b.flatQuad([p[l][0], p[l + 1][1], p[l][2]], [q[l][0], q[l + 1][1], q[l][2]], [q[l + 1][0], q[l + 1][1], q[l][2]], [p[l + 1][0], p[l + 1][1], p[l][2]], mix(col, C.sandLight, 0.4));
      }
      if (i % 4 === 0) {
        const zz = p[0][2];
        const bx = side * (120 + 90 * noise(zz * 0.02, side, seed + 4));
        const rr = 10 + 26 * noise(zz * 0.03, side, seed + 5);
        blob(b, bx, ground(bx, zz) + rr * 0.3, zz, rr, rr * 0.7, rr, C.stoneDark, seed + i + side);
      }
    }
  }
  return b;
}

// A long span between the two +6 ridges: the continuous cable ends and the
// hanging paper that the handbook asks for in the foreground of S04.
export function spanCable({ z = 7800, seed = 61 } = {}) {
  const b = new MeshBuilder();
  const w = valleyWidth(z) * 0.94;
  const y = ground(0, z) + 640;
  const a = [-w, y, z + 260], c = [w, y - 40, z - 260];
  const pts = catenaryPoints(new THREE.Vector3(...a), new THREE.Vector3(...c), 170, 80).map((p) => p.toArray());
  braid(b, pts, { strands: 3, samples: 110, radius: 2.6, spread: 3.8, turns: 12, color: C.fiber, seed });
  // hanging paper pieces and binder loops along the span
  for (let k = 1; k < 8; k++) {
    const p = pts[Math.round((k / 8) * (pts.length - 1))];
    const len = 24 + 46 * Math.abs(Math.sin(k * 1.7 + seed));
    tube(b, [[p[0], p[1], p[2]], [p[0] + 4, p[1] - len * 0.5, p[2] + 2], [p[0], p[1] - len, p[2]]], { samples: 10, radius: 1.2, radialSegments: 4, color: C.fiber, taper: [0.02, 0.3], seed: seed + k });
    const pw = 10 + 8 * Math.abs(Math.sin(k));
    b.flatQuad([p[0] - pw, p[1] - len, p[2]], [p[0] + pw, p[1] - len - 2, p[2] + 3], [p[0] + pw * 0.7, p[1] - len - pw * 1.4, p[2] + 5], [p[0] - pw * 0.6, p[1] - len - pw * 0.9, p[2] + 4], C.sandLight);
  }
  return b;
}

// Ceramic detail on the three inherited giant vessels: only the actual rim
// collars measured from the live component bounds (no guessed body bands).
export function vesselDetail() {
  const b = new MeshBuilder();
  const vessels = [
    { c: [-396, 1675], rx: 363, rz: 155, top: 112, seed: 1 },
    { c: [536, 1006], rx: 232, rz: 100, top: 112, seed: 2 },
    { c: [1180, 2123], rx: 150, rz: 64, top: -160, seed: 3 },
  ];
  for (const v of vessels) {
    for (const [dy, k, rad] of [[0, 1.0, 5.5], [-9, 1.02, 3.2]]) {
      const pts = [];
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        pts.push([v.c[0] + Math.cos(a) * v.rx * k, v.top + dy, v.c[1] + Math.sin(a) * v.rz * k]);
      }
      tube(b, pts, { samples: 64, radius: rad, radialSegments: 5, color: C.ceramicDark, taper: [0.005, 0.005], seed: v.seed + dy });
    }
  }
  return b;
}

// Approach gate: two eroded stone needles and a fibre span that frames the
// square from +3 without ever entering the flight axis.
export function approachGate({ seed = 71 } = {}) {
  const b = new MeshBuilder();
  const tops = [];
  for (const side of [-1, 1]) {
    const x = side * (150 + 14 * noise(side, seed, seed));
    const z = 70;
    const gy = ground(x, z);
    const h = 150 + 30 * noise(side * 3, seed, seed + 2);
    const seg = 9;
    const rings = [];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg;
      const r = (26 - 18 * t) * (0.82 + 0.3 * noise(k * 1.7, side, seed));
      const cx = x + (noise(k * 2.3, side, seed + 1) - 0.5) * 12 * t;
      const cz = z + (noise(k * 3.1, side, seed + 2) - 0.5) * 10 * t;
      const ring = [];
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * Math.PI * 2 + k * 0.21 * side;
        ring.push([cx + Math.cos(a) * r, gy + h * t, cz + Math.sin(a) * r]);
      }
      rings.push(ring);
    }
    for (let k = 0; k < seg; k++) {
      const c = mix(k % 2 ? C.stone : C.stoneDark, C.ochre, 0.2 + 0.2 * noise(k, side, seed));
      for (let j = 0; j < 8; j++) {
        const a = rings[k][j], b2 = rings[k][(j + 1) % 8], c2 = rings[k + 1][(j + 1) % 8], d = rings[k + 1][j];
        b.flatQuad(a, b2, c2, d, [c[0] * (0.85 + 0.25 * noise(j, k, seed)), c[1] * (0.85 + 0.25 * noise(j, k, seed)), c[2] * (0.85 + 0.25 * noise(j, k, seed))]);
      }
    }
    tops.push([x, gy + h, z]);
  }
  // the span itself, plus a hanging veil
  const pts = catenaryPoints(new THREE.Vector3(...tops[0]), new THREE.Vector3(...tops[1]), 16, 48).map((p) => p.toArray());
  braid(b, pts, { strands: 2, samples: 64, radius: 1.4, spread: 1.8, turns: 8, color: C.fiber, seed });
  for (let k = 1; k < 7; k++) {
    const p = pts[Math.round((k / 7) * (pts.length - 1))];
    const len = 18 + 26 * Math.abs(Math.sin(k * 2.1));
    tube(b, [[p[0], p[1], p[2]], [p[0] + 2, p[1] - len * 0.5, p[2]], [p[0], p[1] - len, p[2] + 1]], { samples: 8, radius: 0.8, radialSegments: 3, color: C.fiber, taper: [0.02, 0.4], seed: seed + k });
  }
  return b;
}

// A few cairns mark the approach as a measured route without inventing a
// building or a story prop. They sit off-axis and read as human-scale marks.
export function approachCairns({ seed = 81 } = {}) {
  const b = new MeshBuilder();
  const spots = [[126, 210], [-168, 250], [182, 300]];
  spots.forEach(([x, z], idx) => {
    const gy = ground(x, z);
    for (let k = 0; k < 3; k++) {
      const r = 5 - k * 1.1;
      const y = gy + k * 4.2;
      blob(b, x + (noise(idx, k, seed) - 0.5) * 3, y + r * 0.4, z + (noise(k, idx, seed) - 0.5) * 3, r * 1.4, r * 0.55, r * 1.2, k % 2 ? C.stone : C.stoneLight, seed + idx * 5 + k);
    }
  });
  return b;
}
