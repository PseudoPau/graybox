// D086 · continuous membrane prototype for T04.
// The surface is one continuous sheet; parameters interpolate in real time.
// Codex can consume createMembrane(THREE, params) or buildMembraneGeometry directly.
export const MEMBRANE_STAGES = [
  { name: 'flat',   wrap: 0.36 * Math.PI, fold: 0.16, flare: 0.32, twist: 0.10, turns: 1.00 },
  { name: 'roll',   wrap: 1.08 * Math.PI, fold: 0.36, flare: 0.52, twist: 0.34, turns: 1.06 },
  { name: 'wrap',   wrap: 1.82 * Math.PI, fold: 0.62, flare: 0.74, twist: 0.68, turns: 1.12 },
  { name: 'unfold', wrap: 2.42 * Math.PI, fold: 0.44, flare: 1.00, twist: 0.95, turns: 1.20 }
];

export function mixMembraneParams(a, b, t) {
  const p = { ...a };
  for (const k of ['wrap','fold','flare','twist','turns','tubeRadius','height','baseRadius']) {
    if (typeof a[k] === 'number' && typeof b[k] === 'number') p[k] = a[k] + (b[k] - a[k]) * t;
  }
  return p;
}

export function stageParams(t) {
  const x = Math.max(0, Math.min(0.999999, t)) * (MEMBRANE_STAGES.length - 1);
  const i = Math.floor(x), f = x - i;
  const a = { tubeRadius: 1.45, height: 2.5, baseRadius: 2.42, ...MEMBRANE_STAGES[i] };
  const b = { tubeRadius: 1.45, height: 2.5, baseRadius: 2.42, ...MEMBRANE_STAGES[Math.min(i + 1, MEMBRANE_STAGES.length - 1)] };
  const p = mixMembraneParams(a, b, f);
  p.name = f < .5 ? a.name : b.name;
  return p;
}

function center(u, p, T) {
  const a = u * Math.PI * 2 * p.turns - Math.PI * .55;
  const r = p.baseRadius + .16 * Math.sin(a * 2 + 1.1) - .16 * u;
  const y = (u - .5) * p.height + .26 * Math.sin(u * Math.PI * 2 + .5);
  return new T.Vector3(r * Math.cos(a), y, r * Math.sin(a));
}

function frameAt(u, p, T) {
  const e = 1e-3;
  const c = center(u, p, T);
  const t = center(Math.min(1, u + e), p, T).sub(center(Math.max(0, u - e), p, T)).normalize();
  const up = new T.Vector3(0, 1, 0);
  let side = new T.Vector3().crossVectors(up, t);
  if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
  side.normalize();
  const vert = new T.Vector3().crossVectors(t, side).normalize();
  return { c, t, side, vert };
}

export function sampleMembrane(u, v, p, T) {
  const { c, t, side, vert } = frameAt(u, p, T);
  // Roll the ribbon around its own centreline. Wrap > 2π makes inside/outside overlap.
  const roll = p.wrap * u + p.twist * .45 * Math.sin(u * Math.PI * 2 + .7);
  const across = side.clone().multiplyScalar(Math.cos(roll)).addScaledVector(vert, Math.sin(roll));
  const facing = vert.clone().multiplyScalar(Math.cos(roll)).addScaledVector(side, -Math.sin(roll));
  const endFlare = 1 + p.flare * (Math.exp(-Math.pow(u / .18, 2)) + Math.exp(-Math.pow((1 - u) / .18, 2)));
  const halfW = p.tubeRadius * (.64 + .36 * Math.sin(Math.PI * Math.min(1, Math.max(0, u)))) * endFlare;
  const s = (v - .5) * 2;
  const pleat = p.fold * (.18 * Math.sin(4.8 * s + u * 6.0) + .11 * Math.sin(7.2 * s - u * 3.7));
  const cup = p.fold * .24 * (s * s - .32);
  const pos = c.clone().addScaledVector(across, s * halfW + pleat * halfW * .25).addScaledVector(facing, (pleat + cup) * halfW * .62);
  const nx = .55 * s * p.fold;
  const normal = facing.clone().multiplyScalar(1).addScaledVector(across, -nx).normalize();
  return { pos, normal };
}

export function buildMembraneGeometry(T, p, segmentsU = 96, segmentsV = 28) {
  const pos = [], uv = [], color = [], idx = [];
  const c1 = new T.Color(0xf2e4cb), c2 = new T.Color(0xca917b), c3 = new T.Color(0x6a9a92), c4 = new T.Color(0x38343d);
  for (let i = 0; i <= segmentsU; i++) {
    const u = i / segmentsU;
    for (let j = 0; j <= segmentsV; j++) {
      const v = j / segmentsV;
      const s = sampleMembrane(u, v, p, T);
      pos.push(s.pos.x, s.pos.y, s.pos.z); uv.push(u, v);
      const k1 = .5 + .5 * Math.sin(u * 6.2 - v * 2.7 + p.fold * 4);
      const k2 = .5 + .5 * Math.sin(v * 8.1 + u * 3.4);
      const col = c1.clone().lerp(c2, k1 * .62 + p.wrap / (2 * Math.PI) * .22).lerp(c3, k2 * .45).lerp(c4, .16 + .26 * p.fold);
      color.push(col.r, col.g, col.b);
    }
  }
  for (let i = 0; i < segmentsU; i++) for (let j = 0; j < segmentsV; j++) {
    const a = i * (segmentsV + 1) + j, b = a + segmentsV + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function buildMembraneFibers(T, p, count = 10) {
  const group = new T.Group();
  const colors = [0x5d3930, 0x2f5f58, 0xcaa05a, 0x2c2a2f];
  const add = (pts, color, radius = .012) => {
    if (pts.length < 2) return;
    const curve = new T.CatmullRomCurve3(pts);
    const geo = new T.TubeGeometry(curve, 18, radius, 5, false);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color, transparent: true, opacity: .88 }));
    group.add(m);
  };
  for (let k = 0; k < count; k++) {
    const u0 = .07 + .065 * ((k * 3) % 7);
    const v0 = .10 + .12 * ((k * 5) % 6);
    const pts = [];
    for (let i = 0; i <= 9; i++) {
      const u = Math.min(1, u0 + i * .035);
      const v = Math.min(1, Math.max(0, v0 + Math.sin(i * .8 + k) * .016));
      const q = sampleMembrane(u, v, p, T);
      pts.push(q.pos.addScaledVector(q.normal, .032));
    }
    add(pts, colors[k % colors.length], .011 + (k % 3) * .002);
    if (k % 2 === 0) {
      const q0 = sampleMembrane(u0 + .20, v0 + .06, p, T);
      const br = [q0.pos.clone().addScaledVector(q0.normal, .036)];
      for (let i = 1; i <= 6; i++) {
        const q = sampleMembrane(Math.min(1, u0 + .20 + i * .026), Math.min(1, v0 + .06 + Math.sin(i * .9 + k) * .04), p, T);
        br.push(q.pos.clone().addScaledVector(q.normal, .05));
      }
      add(br, colors[(k + 2) % colors.length], .008);
    }
  }
  return group;
}

export function createMembrane(T, params, opts = {}) {
  const group = new T.Group();
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .48, metalness: .08 });
  const mesh = new T.Mesh(buildMembraneGeometry(T, params, opts.segmentsU, opts.segmentsV), material);
  group.add(mesh);
  let fibers = null, rim = null;
  if (opts.fibers !== false) { fibers = buildMembraneFibers(T, params, opts.fibers || 10); group.add(fibers); }
  if (opts.rim !== false) {
    const rimGroup = new T.Group();
    for (const v of [0, 1]) {
      const pts = [];
      for (let i = 0; i <= 72; i++) pts.push(sampleMembrane(i / 72, v, params, T).pos);
      const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0xeadcc2, transparent: true, opacity: .7 }));
      rimGroup.add(l);
    }
    rim = rimGroup; group.add(rim);
  }
  function rebuild(next) {
    params = { ...params, ...next };
    const old = mesh.geometry; mesh.geometry = buildMembraneGeometry(T, params, opts.segmentsU, opts.segmentsV); old.dispose();
    if (fibers) { group.remove(fibers); fibers.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); fibers = buildMembraneFibers(T, params, opts.fibers || 10); group.add(fibers); }
    if (rim) { group.remove(rim); rim.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); const rg = new T.Group(); for (const v of [0, 1]) { const pts = []; for (let i = 0; i <= 72; i++) pts.push(sampleMembrane(i / 72, v, params, T).pos); rg.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0xeadcc2, transparent: true, opacity: .7 }))); } rim = rg; group.add(rim); }
    return params;
  }
  return { group, mesh, get fibers(){return fibers}, get rim(){return rim}, get params(){return params}, rebuild };
}
