// Graybox · Morphogenesis Lab — form-generation kernels (pure JS + three geometry)
import * as THREE from '../../../exhibition/vendor/three.module.js';

/* ---------------- seeded randomness ---------------- */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smoothstep = (t) => t * t * (3 - 2 * t);

/* ---------------- value noise / fbm / curl ---------------- */
function hash3(i, j, k, s) {
  let n = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + s * 19.19) * 43758.5453;
  return n - Math.floor(n);
}
export function vnoise3(x, y, z, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = smoothstep(xf), v = smoothstep(yf), w = smoothstep(zf);
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz, s);
  const x00 = lerp(c(0, 0, 0), c(1, 0, 0), u), x10 = lerp(c(0, 1, 0), c(1, 1, 0), u);
  const x01 = lerp(c(0, 0, 1), c(1, 0, 1), u), x11 = lerp(c(0, 1, 1), c(1, 1, 1), u);
  return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w);
}
export function fbm3(x, y, z, s = 0, oct = 4) {
  let amp = 0.5, f = 1, v = 0;
  for (let o = 0; o < oct; o++) { v += amp * vnoise3(x * f, y * f, z * f, s + o * 17); amp *= 0.5; f *= 2.03; }
  return v;
}
const _p = new THREE.Vector3(), _q = new THREE.Vector3();
export function curl3(x, y, z, s = 0, scale = 1, out = new THREE.Vector3()) {
  const e = 0.02;
  const px = (a, b, c) => fbm3(a * scale, b * scale, c * scale, s + 1);
  const py = (a, b, c) => fbm3(a * scale + 7.3, b * scale, c * scale, s + 2);
  const pz = (a, b, c) => fbm3(a * scale, b * scale + 3.1, c * scale, s + 3);
  const dpx = (px(x, y + e, z) - px(x, y - e, z)) / (2 * e);
  const dpy = (px(x, y, z + e) - px(x, y, z - e)) / (2 * e);
  const dqx = (py(x, y, z + e) - py(x, y, z - e)) / (2 * e);
  const dqz = (py(x + e, y, z) - py(x - e, y, z)) / (2 * e);
  const drx = (pz(x + e, y, z) - pz(x - e, y, z)) / (2 * e);
  const dry = (pz(x, y + e, z) - pz(x, y - e, z)) / (2 * e);
  out.set(dry - dqz, dqz - drx, drx - dry);
  const l = out.length() || 1;
  out.multiplyScalar(1 / l);
  return out;
}

/* ---------------- continuous curve system ---------------- */
export function catenaryPoints(a, b, sag = 1, n = 48) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = new THREE.Vector3().lerpVectors(a, b, t);
    p.y -= sag * (Math.cosh((t - 0.5) * 3.2) - Math.cosh(1.6)) / (Math.cosh(1.6) - 1);
    pts.push(p);
  }
  return pts;
}
// Build a smooth curve from control points; returns resampled points + frames.
export function curveFromPoints(ctrl, { samples = 96, closed = false, tension = 0.5 } = {}) {
  const curve = new THREE.CatmullRomCurve3(ctrl.map((p) => p.clone()), closed, 'centripetal', tension);
  const pts = curve.getSpacedPoints(samples);
  const frames = curve.computeFrenetFrames(samples, closed);
  return { curve, points: pts, frames };
}
// Sweep a tube with per-station radius/twist and optional end taper.
export function tubeFromPoints(pts, frames, opts = {}) {
  const {
    radius = 0.06, radiusFn = null, radialSegments = 8, twist = 0, color = null,
    colorFn = null, taper = [0.15, 0.15], closed = false, cap = false,
  } = opts;
  const n = pts.length;
  const pos = [], nor = [], col = [], idx = [];
  const T = frames ? frames.tangents : null, N = frames ? frames.normals : null, B = frames ? frames.binormals : null;
  for (let i = 0; i < n; i++) {
    const t = n <= 1 ? 0 : i / (n - 1);
    let r = radiusFn ? radiusFn(t, i) : radius;
    if (taper && !closed) {
      const [a, b] = taper;
      if (t < a) r *= smoothstep(t / Math.max(1e-4, a));
      if (t > 1 - b) r *= smoothstep((1 - t) / Math.max(1e-4, b));
    }
    const tw = twist * t;
    const ct = Math.cos(tw), st = Math.sin(tw);
    const p = pts[i];
    for (let k = 0; k < radialSegments; k++) {
      const ang = (k / radialSegments) * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const nx = N[i].x * ca + B[i].x * sa, ny = N[i].y * ca + B[i].y * sa, nz = N[i].z * ca + B[i].z * sa;
      const tx = N[i].x * -sa + B[i].x * ca, ty = N[i].y * -sa + B[i].y * ca, tz = N[i].z * -sa + B[i].z * ca;
      // twist rotates the section
      const sx = (tx * ct + nx * st), sy = (ty * ct + ny * st), sz = (tz * ct + nz * st);
      pos.push(p.x + sx * r, p.y + sy * r, p.z + sz * r);
      nor.push(sx, sy, sz);
      const c = colorFn ? colorFn(t, i, k) : color;
      if (c) col.push(c.r, c.g, c.b); else col.push(1, 1, 1);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < radialSegments; k++) {
      const k2 = (k + 1) % radialSegments;
      const a = i * radialSegments + k, b = i * radialSegments + k2;
      const c = (i + 1) * radialSegments + k, d = (i + 1) * radialSegments + k2;
      idx.push(a, c, b, b, c, d);
    }
  }
  if (cap) {
    for (const end of [0, n - 1]) {
      const base = pos.length / 3;
      pos.push(pts[end].x, pts[end].y, pts[end].z); nor.push(0, 1, 0); col.push(1, 1, 1);
      for (let k = 0; k < radialSegments; k++) {
        const k2 = (k + 1) % radialSegments;
        if (end === 0) idx.push(base, k, k2);
        else idx.push(base, (n - 1) * radialSegments + k2, (n - 1) * radialSegments + k);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
export function tubeGeometry(pointsCtrl, opts = {}) {
  const { samples = 96, closed = false, tension = 0.5 } = opts;
  const c = curveFromPoints(pointsCtrl, { samples, closed, tension });
  return tubeFromPoints(c.points, c.frames, opts);
}
// concatenate position/normal/color/index geometries
export function mergeGeometries(geoms) {
  const pos = [], nor = [], col = [], idx = [];
  let off = 0;
  for (const g of geoms) {
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    const c = g.attributes.color ? g.attributes.color.array : null;
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
    if (c) for (let i = 0; i < c.length; i++) col.push(c[i]);
    else for (let i = 0; i < p.length / 3; i++) col.push(1, 1, 1);
    const ix = g.index.array;
    for (let i = 0; i < ix.length; i++) idx.push(ix[i] + off);
    off += p.length / 3;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
// braided / multi-strand cable: parallel strands twisting around the main curve
export function braidGeometry(ctrlPts, { strands = 3, samples = 140, radius = 0.05, spread = 0.10, turns = 5, taper = [0.12, 0.12] } = {}) {
  const geoms = [];
  const base = curveFromPoints(ctrlPts, { samples });
  for (let s = 0; s < strands; s++) {
    const pts = base.points.map((p, i) => {
      const t = i / (samples - 1);
      const ang = (s / strands) * Math.PI * 2 + t * turns * Math.PI * 2;
      const N = base.frames.normals[i], B = base.frames.binormals[i];
      const r = spread * (1 + 0.15 * Math.sin(t * 9 + s));
      return new THREE.Vector3(p.x + N.x * Math.cos(ang) * r + B.x * Math.sin(ang) * r,
        p.y + N.y * Math.cos(ang) * r + B.y * Math.sin(ang) * r,
        p.z + N.z * Math.cos(ang) * r + B.z * Math.sin(ang) * r);
    });
    const frames = base.frames; // approximate twist frames of the base curve
    geoms.push(tubeFromPoints(pts, frames, { radius, radialSegments: 6, taper, samples, color: null }));
  }
  return mergeGeometries(geoms);
}

/* ---------------- flow field ---------------- */
export function streamline({ start, seed = 1, steps = 220, dt = 0.045, scale = 0.55, curlSeed = 3,
  bounds = 6, obstacles = [], attractors = [], strength = 1 }) {
  const pts = [start.clone()];
  const p = start.clone();
  const r = rng(seed);
  const v = new THREE.Vector3();
  for (let i = 0; i < steps; i++) {
    curl3(p.x, p.y, p.z, curlSeed, scale, v);
    for (const o of obstacles) {
      const d = _p.copy(p).sub(o.c); const l = d.length();
      if (l < o.r * 1.8) v.addScaledVector(d.normalize(), (o.r * 1.8 - l) * 6);
    }
    for (const a of attractors) {
      const d = _p.copy(a.c).sub(p); const l = d.length();
      v.addScaledVector(d.normalize(), a.w * 1.5);
    }
    v.normalize().multiplyScalar(strength);
    p.addScaledVector(v, dt);
    if (Math.abs(p.x) > bounds || Math.abs(p.y) > bounds || Math.abs(p.z) > bounds) break;
    if (obstacles.some((o) => _p.copy(p).sub(o.c).length() < o.r * 0.94)) break;
    pts.push(p.clone());
  }
  return pts;
}
export function flowFieldGeometry({ seed = 1, count = 46, bounds = 5.5, ...rest }) {
  const r = rng(seed);
  const geoms = [];
  for (let i = 0; i < count; i++) {
    const start = new THREE.Vector3((r() - 0.5) * bounds * 1.4, (r() - 0.5) * bounds, (r() - 0.5) * bounds * 1.4);
    const pts = streamline({ start, seed: seed + i * 13, bounds, ...rest });
    if (pts.length < 12) continue;
    const frames = curveFromPoints(pts, { samples: pts.length - 1 }).frames;
    geoms.push(tubeFromPoints(pts, frames, {
      radius: 0.022 + 0.02 * r(), radialSegments: 5, taper: [0.1, 0.1],
      colorFn: (t) => new THREE.Color().setHSL(0.08 + 0.12 * t, 0.25, 0.28 + 0.25 * t),
    }));
  }
  return mergeGeometries(geoms);
}

/* ---------------- wave field ---------------- */
export function waveHeight(x, z, sources, t = 0, { decay = 0.06, obstacle = null } = {}) {
  let h = 0;
  for (const s of sources) {
    const dx = x - s.x, dz = z - s.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    let a = s.a / (1 + decay * d);
    if (obstacle) {
      // soft shadow zone behind the obstacle
      const od = Math.hypot(x - obstacle.x, z - obstacle.z);
      if (od < obstacle.r * 1.4) a *= smoothstep((od - obstacle.r) / (obstacle.r * 0.4));
    }
    h += a * Math.sin(s.k * d - s.w * t + s.phase);
  }
  return h;
}
export function makeWavePlane({ size = 12, segments = 160, sources, material, t = 0, amplitude = 1, obstacle = null, decay = 0.06, animate = true }) {
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  const base = geo.attributes.position.array.slice();
  function update(tt) {
    const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const x = base[i], z = base[i + 2];
      p[i + 1] = waveHeight(x, z, sources, tt, { decay, obstacle }) * amplitude;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  }
  update(t);
  mesh.userData.update = update;
  return mesh;
}

/* ---------------- growth network (space colonization) ---------------- */
export function growthNetwork({ seed = 1, attractors: attCount = 220, radius = 3.2, step = 0.16,
  influence = 1.4, kill = 0.35, branchChance = 0.35, join = 0.16, maxIter = 160, bounds = 2.6 } = {}) {
  const r = rng(seed);
  let attractors = [];
  for (let i = 0; i < attCount; i++) {
    const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1), rr = Math.cbrt(r()) * radius;
    attractors.push(new THREE.Vector3(rr * Math.sin(ph) * Math.cos(th), rr * Math.cos(ph) * 0.8 + 0.4, rr * Math.sin(ph) * Math.sin(th)));
  }
  const nodes = [new THREE.Vector3(0, -radius * 0.7, 0)];
  const parent = [-1];
  const edges = [];
  const children = [[0]];
  for (let it = 0; it < maxIter && attractors.length; it++) {
    const attract = new Map();
    for (let ai = 0; ai < attractors.length; ai++) {
      const a = attractors[ai];
      let best = -1, bd = influence * influence;
      for (let ni = 0; ni < nodes.length; ni++) {
        const d = nodes[ni].distanceToSquared(a);
        if (d < bd) { bd = d; best = ni; }
      }
      if (best >= 0) { if (!attract.has(best)) attract.set(best, []); attract.get(best).push(ai); }
    }
    const kills = new Set();
    for (const [ni, list] of attract) {
      const dir = new THREE.Vector3();
      for (const ai of list) dir.add(_p.copy(attractors[ai]).sub(nodes[ni]).normalize());
      dir.normalize();
      const np = nodes[ni].clone().addScaledVector(dir, step * (1 + r() * 0.25));
      const idx = nodes.length;
      nodes.push(np); parent.push(ni); edges.push([ni, idx]);
      // mark nearby attractors for removal (indices stay valid until the pass ends)
      for (let ai = 0; ai < attractors.length; ai++) {
        if (attractors[ai].distanceToSquared(np) < kill * kill) kills.add(ai);
      }
    }
    if (kills.size) attractors = attractors.filter((_, i) => !kills.has(i));
    if (!attract.size) break;
  }
  // anastomosis between non-adjacent nodes that come close
  for (let i = 0; i < nodes.length; i++) for (let j = i + 2; j < nodes.length; j++) {
    const d = nodes[i].distanceTo(nodes[j]);
    if (d < join && d > step * 0.5) edges.push([i, j, 'fusion']);
  }
  return { nodes, parent, edges };
}
export function growthGeometry(net, { radius = 0.05, radialSegments = 6, color = null } = {}) {
  const n = net.nodes.length;
  const children = Array.from({ length: n }, () => []);
  for (const e of net.edges) if (e[2] !== 'fusion') children[e[0]].push(e[1]);
  const depth = new Array(n).fill(0);
  for (let i = 0; i < n; i++) if (net.parent[i] >= 0) depth[i] = depth[net.parent[i]] + 1;
  const maxDepth = Math.max(1, ...depth);
  const geoms = [];
  const col = color || new THREE.Color(0x4e4b40);
  function emitChain(chain) {
    if (chain.length < 2) return;
    let pts = chain.map((i) => net.nodes[i]);
    // remove near-duplicate consecutive nodes that would create kinks
    const clean = [pts[0]];
    for (let i = 1; i < pts.length; i++) if (pts[i].distanceTo(clean[clean.length - 1]) > 0.02) clean.push(pts[i]);
    if (clean.length < 2) return;
    const c = curveFromPoints(clean, { samples: Math.min(140, Math.max(10, clean.length * 2)) });
    const d0 = depth[chain[0]], d1 = depth[chain[chain.length - 1]];
    const r0 = radius * (0.35 + 1.5 * (1 - d0 / maxDepth) ** 1.4);
    const r1 = Math.max(radius * 0.16, radius * (0.35 + 1.5 * (1 - d1 / maxDepth) ** 1.4) * 0.55);
    geoms.push(tubeFromPoints(c.points, c.frames, {
      radiusFn: (t) => lerp(r0, r1, t) * (1 + 0.12 * Math.sin(t * 9 + chain[0])),
      radialSegments, taper: [0.02, 0.06], color: col,
    }));
  }
  function walk(node, chain) {
    chain.push(node);
    const ch = children[node];
    if (ch.length === 1) { walk(ch[0], chain); return; }
    emitChain(chain);
    for (const c2 of ch) walk(c2, [node]);
  }
  for (let i = 0; i < n; i++) if (net.parent[i] === -1) {
    if (children[i].length === 0) continue;
    if (children[i].length === 1) walk(i, []);
    else for (const c2 of children[i]) walk(c2, [i]);
  }
  // fusion bridges keep the network closed but stay thin and continuous
  for (const e of net.edges) if (e[2] === 'fusion') {
    const a = net.nodes[e[0]], b = net.nodes[e[1]];
    const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0.01, 0));
    const c = curveFromPoints([a, mid, b], { samples: 12 });
    geoms.push(tubeFromPoints(c.points, c.frames, { radius: radius * 0.28, radialSegments: 4, taper: [0.2, 0.2], color: col }));
  }
  return mergeGeometries(geoms);
}

/* ---------------- fibres attached to a curved surface ---------------- */
export function wavySheet({ size = 6, seg = 60, amp = 0.5, freq = 1.2, roll = 0.5, material }) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position.array;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], z = pos[i + 2];
    pos[i + 1] = Math.sin(x * freq + z * 0.7) * amp + Math.sin(z * freq * 1.7 + 1.3) * amp * 0.6;
    const y0 = pos[i + 1];
    pos[i] = x + Math.sin(z * roll) * amp * 0.5;
    pos[i + 1] = y0 + Math.cos(x * roll * 1.5) * amp * 0.35;
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true; mesh.castShadow = true;
  const surf = (u, v) => {
    // bilinear on the displaced grid, u,v in [0,1]
    const i = Math.round(u * seg), j = Math.round(v * seg);
    const a = geo.attributes.position;
    const idx = (j * (seg + 1) + i);
    return new THREE.Vector3(a.getX(idx), a.getY(idx), a.getZ(idx));
  };
  return { mesh, geo, surf, seg, size };
}
export function fibresOnSheet(sheet, { seed = 1, count = 120, steps = 40, stepLen = 0.06, radius = 0.012, off = 0.01 } = {}) {
  const r = rng(seed);
  const geoms = [];
  const { surf, size } = sheet;
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    let u = r(), w = r();
    const pts = [];
    let ang = r() * Math.PI * 2;
    for (let k = 0; k < steps; k++) {
      const p = surf(clamp(u, 0.01, 0.99), clamp(w, 0.01, 0.99));
      pts.push(new THREE.Vector3(p.x, p.y + off, p.z));
      curl3(u * size, w * size, i * 0.3, seed + 5, 1.2, v);
      ang += v.y * 0.35;
      u = clamp(u + Math.cos(ang) * stepLen, 0.01, 0.99);
      w = clamp(w + Math.sin(ang) * stepLen, 0.01, 0.99);
    }
    if (pts.length < 8) continue;
    const c = curveFromPoints(pts, { samples: 24 });
    geoms.push(tubeFromPoints(c.points, c.frames, { radius: radius * (0.7 + r() * 0.6), radialSegments: 4, taper: [0.15, 0.4], color: new THREE.Color(0x8d8272) }));
  }
  return mergeGeometries(geoms);
}

/* ---------------- reaction diffusion (Gray-Scott) ---------------- */
export function reactionDiffusion({ size = 128, f = 0.0367, k = 0.0649, seed = 1, steps = 3 } = {}) {
  const n = size * size;
  const A = new Float32Array(n), B = new Float32Array(n), A2 = new Float32Array(n), B2 = new Float32Array(n);
  const r = rng(seed);
  for (let i = 0; i < n; i++) { A[i] = 1; B[i] = 0; }
  for (let c = 0; c < 24; c++) {
    const cx = Math.floor(r() * size), cy = Math.floor(r() * size);
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
      if (x * x + y * y > 9) continue;
      const xx = (cx + x + size) % size, yy = (cy + y + size) % size;
      B[yy * size + xx] = 1; A[yy * size + xx] = 0.2;
    }
  }
  const idx = (x, y) => ((((y % size) + size) % size) * size + (((x % size) + size) % size));
  const da = 1.0, db = 0.5, dt = 1.0;
  function step() {
    for (let rep = 0; rep < steps; rep++) {
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const i = idx(x, y);
        let sa = 0, sb = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const wgt = (dx !== 0 && dy !== 0) ? 0.05 : 0.2;
          const j = idx(x + dx, y + dy);
          sa += A[j] * wgt; sb += B[j] * wgt;
        }
        const la = sa - A[i], lb = sb - B[i];
        const a = A[i], b = B[i];
        A2[i] = a + (da * la - a * b * b + f * (1 - a)) * dt;
        B2[i] = b + (db * lb + a * b * b - (k + f) * b) * dt;
      }
      A.set(A2); B.set(B2);
    }
  }
  function toTexture() {
    const data = new Uint8Array(size * size * 4);
    for (let i = 0; i < n; i++) {
      const v = clamp((B[i] - 0.015) * 4.5, 0, 1);
      const c = 0.93 - 0.78 * v;
      data[i * 4] = c * 255; data[i * 4 + 1] = (c * 0.985) * 255; data[i * 4 + 2] = (c * 0.93) * 255; data[i * 4 + 3] = 255;
    }
    return data;
  }
  return { size, A, B, step, toTexture };
}

/* ---------------- implicit surfaces (SDF) + marching tetrahedra ---------------- */
export function smoothMin(a, b, k) { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); }
export function sdfSphere(p, c, r) { return p.distanceTo(c) - r; }
export function sdfBox(p, c, h) {
  const q = new THREE.Vector3(Math.abs(p.x - c.x) - h.x, Math.abs(p.y - c.y) - h.y, Math.abs(p.z - c.z) - h.z);
  const d = new THREE.Vector3(Math.max(q.x, 0), Math.max(q.y, 0), Math.max(q.z, 0)).length() + Math.min(Math.max(q.x, Math.max(q.y, q.z)), 0);
  return d;
}
const CUBE_TETS = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]];
function corner(grid, i, j, k, res) { return grid[(k * (res + 1) + j) * (res + 1) + i]; }
export function sdfToGeometry(sdf, { min = -3, max = 3, res = 40 } = {}) {
  const step = (max - min) / res;
  const eGrad = (max - min) / res * 0.55;
  const n = res + 1;
  const vals = new Float32Array(n * n * n);
  const p = new THREE.Vector3();
  for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    p.set(min + i * step, min + j * step, min + k * step);
    vals[(k * n + j) * n + i] = sdf(p);
  }
  const pos = [], nor = [], idx = [];
  const cornerPos = (i, j, k) => new THREE.Vector3(min + i * step, min + j * step, min + k * step);
  function vertexOnEdge(a, b, va, vb) {
    const t = va / (va - vb);
    return a.clone().lerp(b, t);
  }
  const tmp = new THREE.Vector3();
  for (let k = 0; k < res; k++) for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
    const corners = [];
    for (let c = 0; c < 8; c++) {
      const ci = c & 1, cj = (c >> 1) & 1, ck = (c >> 2) & 1;
      corners.push([cornerPos(i + ci, j + cj, k + ck), corner(vals, i + ci, j + cj, k + ck, res)]);
    }
    for (const tet of CUBE_TETS) {
      const inside = [], outside = [];
      for (const ti of tet) (corners[ti][1] < 0 ? inside : outside).push(ti);
      if (inside.length === 0 || inside.length === 4) continue;
      const ptsCross = [];
      if (inside.length === 1) {
        const a = corners[inside[0]];
        for (const o of outside) ptsCross.push(vertexOnEdge(a[0], corners[o][0], a[1], corners[o][1]));
      } else if (inside.length === 3) {
        const o = corners[outside[0]];
        for (const ii of inside) ptsCross.push(vertexOnEdge(o[0], corners[ii][0], o[1], corners[ii][1]));
      } else {
        const [a1, a2] = inside, [b1, b2] = outside;
        const pa = vertexOnEdge(corners[a1][0], corners[b1][0], corners[a1][1], corners[b1][1]);
        const pb = vertexOnEdge(corners[a1][0], corners[b2][0], corners[a1][1], corners[b2][1]);
        const pc = vertexOnEdge(corners[a2][0], corners[b1][0], corners[a2][1], corners[b1][1]);
        const pd = vertexOnEdge(corners[a2][0], corners[b2][0], corners[a2][1], corners[b2][1]);
        ptsCross.push(pa, pb, pc, pd);
        // two triangles
        addTri(pa, pb, pc); addTri(pc, pb, pd);
        continue;
      }
      if (ptsCross.length >= 3) addTri(ptsCross[0], ptsCross[1], ptsCross[2]);
    }
  }
  function grad(v) {
    const dx = sdf(tmp.copy(v).add(new THREE.Vector3(eGrad, 0, 0))) - sdf(tmp.copy(v).sub(new THREE.Vector3(eGrad, 0, 0)));
    const dy = sdf(tmp.copy(v).add(new THREE.Vector3(0, eGrad, 0))) - sdf(tmp.copy(v).sub(new THREE.Vector3(0, eGrad, 0)));
    const dz = sdf(tmp.copy(v).add(new THREE.Vector3(0, 0, eGrad))) - sdf(tmp.copy(v).sub(new THREE.Vector3(0, 0, eGrad)));
    return new THREE.Vector3(dx, dy, dz).normalize();
  }
  function addTri(a, b, c) {
    // orient winding with the SDF gradient so all faces shade consistently
    const g = grad(tmp.copy(a).add(b).add(c).multiplyScalar(1 / 3));
    const fn = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (fn.dot(g) < 0) { const t = b; b = c; c = t; }
    const base = pos.length / 3;
    for (const v of [a, b, c]) { const n = grad(v); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); }
    idx.push(base, base + 1, base + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/* ---------------- erosion heightfield (droplet simulation) ---------------- */
export function erodedHeightfield({ res = 96, seed = 1, droplets = 3200, erosion = 0.3, deposit = 0.3, steps = 34, radius = 3, initialAmp = 1.2, freq = 2.6 } = {}) {
  const n = res + 1;
  const h = new Float32Array(n * n);
  const r = rng(seed);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    h[y * n + x] = (fbm3(x * 0.06 * freq, y * 0.06 * freq, 0, seed, 4) - 0.5) * initialAmp + (fbm3(x * 0.19, y * 0.19, 3.1, seed + 3, 2) - 0.5) * initialAmp * 0.35;
  }
  const H = (x, y) => h[clamp(y, 0, n - 1) * n + clamp(x, 0, n - 1)];
  for (let d = 0; d < droplets; d++) {
    let x = r() * (res - 2) + 1, y = r() * (res - 2) + 1;
    let dx = 0, dy = 0, speed = 1, water = 1;
    for (let s = 0; s < steps; s++) {
      const ix = Math.floor(x), iy = Math.floor(y);
      const gx = H(ix + 1, iy) - H(ix, iy), gy = H(ix, iy + 1) - H(ix, iy);
      dx = dx * 0.6 + gx * 0.4; dy = dy * 0.6 + gy * 0.4;
      const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const nx = x + dx, ny = y + dy;
      if (nx < 1 || ny < 1 || nx > res - 2 || ny > res - 2) break;
      const dh = H(Math.floor(nx), Math.floor(ny)) - H(ix, iy);
      if (dh > 0) { speed = Math.max(0.1, speed - dh * 0.15); }
      const cap = Math.max(0.02, -dh) * speed * water * 0.08;
      const ero = Math.min(cap * erosion, -dh);
      if (ero > 0) {
        for (let by = -radius; by <= radius; by++) for (let bx = -radius; bx <= radius; bx++) {
          const px = ix + bx, py = iy + by;
          if (px < 0 || py < 0 || px >= n || py >= n) continue;
          const w = 1 - Math.hypot(bx, by) / (radius + 1);
          h[py * n + px] -= ero * w * 0.06;
        }
      }
      const dep = Math.min(speed * water * 0.02, Math.max(0, dh));
      if (dep > 0 && dh > 0.02) {
        for (let by = -radius; by <= radius; by++) for (let bx = -radius; bx <= radius; bx++) {
          const px = ix + bx, py = iy + by;
          if (px < 0 || py < 0 || px >= n || py >= n) continue;
          const w = 1 - Math.hypot(bx, by) / (radius + 1);
          h[py * n + px] += dep * w * deposit * (dh < 0.2 ? 0.3 : 1);
        }
      }
      x = nx; y = ny;
      if (H(ix, iy) < -0.6) break;
    }
  }
  return { res, n, h };
}
export function heightfieldGeometry(field, { size = 8, height = 1 } = {}) {
  const { res, n, h } = field;
  const geo = new THREE.PlaneGeometry(size, size, res, res);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) {
    const u = clamp(((p[i] + size / 2) / size) * res, 0, res);
    const v = clamp(((p[i + 2] + size / 2) / size) * res, 0, res);
    const ix = Math.round(u), iy = Math.round(v);
    p[i + 1] = h[iy * n + ix] * height;
  }
  geo.computeVertexNormals();
  return geo;
}
