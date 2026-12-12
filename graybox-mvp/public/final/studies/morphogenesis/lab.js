// Graybox · Morphogenesis Lab — scene, experiments, UI, stats
import * as THREE from '../../../exhibition/vendor/three.module.js';
import * as M from './morph.js';

const PARAMS = new URLSearchParams(location.search);
const NOUI = PARAMS.get('ui') === '0';

/* ---------------- renderer / scene / lights ---------------- */
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const BG = 0xe9e4d8;
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 16, 34);

const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 200);
const camState = { pos: new THREE.Vector3(8, 5, 9), target: new THREE.Vector3(0, 0.8, 0) };
const camGoal = { pos: camState.pos.clone(), target: camState.target.clone() };

const hemi = new THREE.HemisphereLight(0xf4efe2, 0x63614f, 1.15);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2da, 2.6);
sun.position.set(6.5, 9, 4.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0006;
sun.shadow.camera.left = -11; sun.shadow.camera.right = 11;
sun.shadow.camera.top = 11; sun.shadow.camera.bottom = -11;
sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 40;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xdfe8ef, 0.55);
fill.position.set(-6, 4.5, -5);
scene.add(fill);

/* ---------------- materials (unified language) ---------------- */
const MAT = {
  stone: new THREE.MeshStandardMaterial({ color: 0x8f887a, roughness: 0.86, metalness: 0.02 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0x5c5b52, roughness: 0.9 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x24272a, roughness: 0.55, metalness: 0.08 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xe7e0cf, roughness: 0.95, metalness: 0.0 }),
  clay: new THREE.MeshStandardMaterial({ color: 0xb59a80, roughness: 0.62 }),
  water: new THREE.MeshStandardMaterial({ color: 0x66838a, roughness: 0.3, metalness: 0.05 }),
  fiber: new THREE.MeshStandardMaterial({ color: 0xa89a84, roughness: 0.85, vertexColors: true }),
  fiberPlain: new THREE.MeshStandardMaterial({ color: 0x9d907c, roughness: 0.85 }),
  vcolor: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.03 }),
};
const groundMat = new THREE.MeshStandardMaterial({ color: 0xdad3c2, roughness: 0.97 });

function addGround(root, size = 24, y = -0.02) {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(size, size), groundMat);
  g.rotation.x = -Math.PI / 2; g.position.y = y; g.receiveShadow = true;
  root.add(g);
  // scale grid (subtle)
  const pts = [];
  for (let i = -Math.floor(size / 2); i <= Math.floor(size / 2); i++) {
    pts.push(i, 0, -size / 2, i, 0, size / 2);
    pts.push(-size / 2, 0, i, size / 2, 0, i);
  }
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const grid = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0x8d8878, transparent: true, opacity: 0.12 }));
  grid.position.y = 0.001; root.add(grid);
}
function anchorBlock(root, pos, size = 0.34) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(size, size * 1.25, size), MAT.ink);
  m.position.copy(pos); m.position.y += size * 0.3; m.castShadow = true; m.receiveShadow = true;
  root.add(m); return m;
}
function makeTracers(lines, { count = 40, radius = 0.05, color = 0xfff3d2, seed = 1 } = {}) {
  const r = M.rng(seed);
  const list = [];
  for (let i = 0; i < count; i++) {
    const ln = lines[Math.floor(r() * lines.length)];
    if (!ln || ln.length < 4) continue;
    list.push({ line: ln, u: r(), speed: 0.05 + r() * 0.08 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(list.length * 3), 3));
  const mat = new THREE.PointsMaterial({ color, size: radius, sizeAttenuation: true, transparent: true, opacity: 0.95 });
  const pts = new THREE.Points(geo, mat);
  pts.userData.tick = (t) => {
    const arr = geo.attributes.position.array;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      e.u = (e.u + e.speed * 0.016) % 1;
      const f = e.u * (e.line.length - 1);
      const i0 = Math.floor(f), i1 = Math.min(e.line.length - 1, i0 + 1), k = f - i0;
      const a = e.line[i0], b = e.line[i1];
      arr[i * 3] = a.x + (b.x - a.x) * k;
      arr[i * 3 + 1] = a.y + (b.y - a.y) * k;
      arr[i * 3 + 2] = a.z + (b.z - a.z) * k;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}

/* ---------------- experiments ---------------- */
const EXPS = [];
function exp(def) { EXPS.push(def); return def; }

/* 1 · continuous curves: ropes, braided cable, tensioned fibre bundle */
exp({
  id: 'curves', title: '连续绳索 / 悬垂', algo: 'Catmull–Rom + 弧长重采样 + Parallel Transport + 变截面 Sweep',
  desc: '锚点之间的连续悬垂：弧长重采样后截面沿曲线传播，无折线拼接；编织缆由多股绕中心线扭转。',
  presets: [
    { name: '单股重索', params: { strands: 0, radius: 0.055, sag: 1.25, turns: 0 } },
    { name: '三股编织缆', params: { strands: 3, radius: 0.035, spread: 0.115, turns: 5.5, sag: 1.1 } },
    { name: '张力纤维束', params: { strands: 7, radius: 0.016, spread: 0.09, turns: 2.0, sag: 1.4 } },
  ],
  views: [
    { name: '整体', pos: [7.2, 4.2, 8.2], target: [0, 1.0, 0] },
    { name: '局部', pos: [2.6, 1.6, 3.4], target: [0, 1.5, 0] },
    { name: '极近', pos: [0.7, 1.62, 1.35], target: [0, 1.6, 0] },
  ],
  build(p, seed) {
    const root = new THREE.Group(); addGround(root, 18);
    const a = new THREE.Vector3(-3.1, 1.9, 0), b = new THREE.Vector3(3.1, 1.9, 0);
    for (const p0 of [a, b]) {
      const h = p0.y;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, h, 0.26), MAT.stone);
      post.position.set(p0.x, h / 2, p0.z); post.castShadow = true; post.receiveShadow = true; root.add(post);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.4), MAT.ink);
      cap.position.set(p0.x, h + 0.06, p0.z); cap.castShadow = true; root.add(cap);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.52), MAT.ink);
      foot.position.set(p0.x, 0.05, p0.z); foot.castShadow = true; root.add(foot);
    }
    const geoms = [];
    if (p.strands === 0) {
      const pts = M.catenaryPoints(a, b, p.sag, 64);
      const c = M.curveFromPoints(pts, { samples: 220 });
      geoms.push(M.tubeFromPoints(c.points, c.frames, { radius: p.radius, radialSegments: 10, taper: [0.06, 0.06], color: new THREE.Color(0x9b8f7c) }));
    } else {
      for (let s = 0; s < p.strands; s++) {
        const pts = M.catenaryPoints(a, b, p.sag * (1 + 0.04 * Math.sin(s * 2.1)), 64)
          .map((v, i) => {
            const t = i / 64;
            const off = p.spread * (1 + 0.1 * Math.sin(t * 7 + s));
            return new THREE.Vector3(v.x, v.y + Math.cos((s / p.strands) * Math.PI * 2) * off * (0.4 + 0.6 * t), v.z + Math.sin((s / p.strands) * Math.PI * 2) * off * (0.4 + 0.6 * t));
          });
        const c = M.curveFromPoints(pts, { samples: 200 });
        const ang = (s / p.strands) * Math.PI * 2;
        const wrapped = c.points.map((v, i) => {
          const t = i / c.points.length;
          const ca = ang + t * p.turns * Math.PI * 2;
          const N = c.frames.normals[i], B = c.frames.binormals[i];
          const r = p.spread * 0.35;
          return new THREE.Vector3(v.x + N.x * Math.cos(ca) * r + B.x * Math.sin(ca) * r, v.y + N.y * Math.cos(ca) * r + B.y * Math.sin(ca) * r, v.z + N.z * Math.cos(ca) * r + B.z * Math.sin(ca) * r);
        });
        geoms.push(M.tubeFromPoints(wrapped, c.frames, { radius: p.radius, radialSegments: 7, taper: [0.05, 0.05], color: new THREE.Color(0x9b8f7c) }));
      }
    }
    const mesh = new THREE.Mesh(M.mergeGeometries(geoms), MAT.vcolor);
    mesh.castShadow = true; root.add(mesh);
    // hanging tension markers (thin papers) to show load
    return { root, info: { strands: p.strands || 1, sag: p.sag } };
  },
});

/* 2 · flow field */
exp({
  id: 'flow', title: '流场 / 涡旋', algo: 'Curl Noise + RK2 Streamline Integration + 障碍避让 + 吸引子',
  desc: '三维卷曲噪声驱动流线；障碍物产生绕流，吸引子/排斥子形成涡旋；流线被弧长管化，并按速度着色。',
  presets: [
    { name: '缓流', params: { scale: 0.45, seed: 11, count: 44, obstacles: 0, attractors: 0 } },
    { name: '涡旋', params: { scale: 0.9, seed: 23, count: 54, obstacles: 0, attractors: 2 } },
    { name: '绕流编织', params: { scale: 0.7, seed: 37, count: 60, obstacles: 3, attractors: 1 } },
  ],
  views: [
    { name: '整体', pos: [9.5, 6.0, 10.5], target: [0, 0.4, 0] },
    { name: '局部', pos: [3.6, 2.4, 4.6], target: [0, 0.3, 0] },
    { name: '极近', pos: [1.1, 1.1, 1.4], target: [0, 0.3, 0] },
  ],
  build(p, seed) {
    const root = new THREE.Group(); addGround(root, 22, -2.6);
    const r = M.rng(p.seed);
    const obstacles = [];
    for (let i = 0; i < p.obstacles; i++) {
      const c = new THREE.Vector3((r() - 0.5) * 5, (r() - 0.4) * 3.4, (r() - 0.5) * 5);
      const rad = 0.5 + r() * 0.5;
      obstacles.push({ c, r: rad });
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 1), MAT.ink);
      m.position.copy(c); m.castShadow = true; root.add(m);
    }
    const attractors = [];
    for (let i = 0; i < p.attractors; i++) {
      const c = new THREE.Vector3((r() - 0.5) * 6, (r() - 0.5) * 3, (r() - 0.5) * 6);
      attractors.push({ c, w: r() > 0.5 ? 1 : -1 });
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0x6b6a5c }));
      m.position.copy(c); root.add(m);
    }
    const geoms = [];
    const lines = [];
    for (let i = 0; i < p.count; i++) {
      const start = new THREE.Vector3((r() - 0.5) * 7, (r() - 0.5) * 4, (r() - 0.5) * 7);
      const pts = M.streamline({ start, seed: p.seed + i * 7, bounds: 6.2, scale: p.scale, obstacles, attractors, strength: 1 });
      if (pts.length < 24) continue;
      lines.push(pts);
      const c = M.curveFromPoints(pts, { samples: pts.length - 1 });
      geoms.push(M.tubeFromPoints(c.points, c.frames, {
        radius: 0.02 + 0.012 * r(), radialSegments: 5, taper: [0.1, 0.1],
        colorFn: (t) => new THREE.Color().setHSL(0.09 + 0.12 * t, 0.28, 0.24 + 0.22 * t),
      }));
    }
    const mesh = new THREE.Mesh(M.mergeGeometries(geoms), MAT.vcolor);
    mesh.castShadow = true; root.add(mesh);
    const tracers = makeTracers(lines, { count: 70, radius: 0.075, color: 0xfff4d8, seed: p.seed + 3 });
    root.add(tracers);
    return { root, info: { lines: lines.length, obstacles: obstacles.length, attractors: attractors.length }, animate: (t) => tracers.userData.tick(t) };
  },
});

/* 3 · wave field */
exp({
  id: 'wave', title: '波场 / 多源干涉', algo: '多点波源叠加 + 距离衰减 + 障碍阴影 + 表面位移',
  desc: '多个波源在纸面上叠加、干涉；障碍物后方形成衰减阴影区。波场直接驱动表面几何与法线。',
  presets: [
    { name: '双源干涉', params: { sources: 2, k: 2.6, amp: 0.16 } },
    { name: '弧列传播', params: { sources: 5, k: 1.7, amp: 0.2 } },
    { name: '障碍干涉', params: { sources: 3, k: 3.1, amp: 0.22, obstacle: true } },
  ],
  views: [
    { name: '整体', pos: [10.5, 7.2, 11], target: [0, 0.2, 0] },
    { name: '局部', pos: [4.2, 2.6, 5.4], target: [0, 0.1, 0] },
    { name: '极近', pos: [1.4, 0.75, 1.9], target: [0, 0.05, 0] },
  ],
  build(p, seed) {
    const root = new THREE.Group();
    const r = M.rng(seed);
    const sources = [];
    for (let i = 0; i < p.sources; i++) {
      const a = (i / p.sources) * Math.PI * 2 + 0.4;
      sources.push({ x: Math.cos(a) * 3.4, z: Math.sin(a) * 3.4, a: p.amp, k: p.k * (0.85 + 0.3 * r()), w: 1.1 + r() * 0.7, phase: r() * Math.PI * 2 });
    }
    const obstacle = p.obstacle ? { x: 0.8, z: -0.6, r: 1.1 } : null;
    // stone basin: slab + four rim blocks so the water is held by a real container
    const slab = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.5, 13.6), MAT.stone);
    slab.position.y = -0.42; slab.receiveShadow = true; slab.castShadow = true; root.add(slab);
    for (const [rx, rz, sx, sz] of [[0, 6.75, 13.9, 0.55], [0, -6.75, 13.9, 0.55], [6.75, 0, 0.55, 13.9], [-6.75, 0, 0.55, 13.9]]) {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.5, sz), MAT.ink);
      rim.position.set(rx, -0.05, rz); rim.castShadow = true; rim.receiveShadow = true; root.add(rim);
    }
    const mesh = M.makeWavePlane({ size: 13, segments: 150, sources, material: MAT.water, amplitude: 1, obstacle, decay: 0.05 });
    mesh.position.y = 0.14; root.add(mesh);
    if (obstacle) {
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.55, 40), MAT.stone);
      ob.position.set(obstacle.x, 0.1, obstacle.z); ob.castShadow = true; ob.receiveShadow = true; root.add(ob);
    }
    return { root, info: { sources: p.sources, k: p.k, obstacle: !!p.obstacle }, animate: (t) => mesh.userData.update(t) };
  },
});

/* 4 · growth network */
exp({
  id: 'growth', title: '菌丝生长网络', algo: 'Space Colonization + 半径衰减 + 融合节点（anastomosis）',
  desc: '吸引点驱动分支生长：每步沿局部平均方向延伸，半径随层级衰减；近距离分支融合成环，形成网络而非单株树。',
  presets: [
    { name: '密集菌丝', params: { attractors: 320, influence: 1.5, step: 0.13, kill: 0.3, join: 0.13, seed: 5 } },
    { name: '各向生长', params: { attractors: 200, influence: 2.0, step: 0.2, kill: 0.42, join: 0.1, seed: 9 } },
    { name: '融合环网', params: { attractors: 260, influence: 1.2, step: 0.14, kill: 0.28, join: 0.3, seed: 13 } },
  ],
  views: [
    { name: '整体', pos: [6.4, 4.8, 7.4], target: [0, 0.9, 0] },
    { name: '局部', pos: [2.2, 1.9, 2.8], target: [0, 1.0, 0] },
    { name: '极近', pos: [0.55, 1.25, 0.9], target: [0, 1.0, 0] },
  ],
  build(p, seed) {
    const root = new THREE.Group(); addGround(root, 16);
    const net = M.growthNetwork({ seed: p.seed, attractors: p.attractors, influence: p.influence, step: p.step, kill: p.kill, join: p.join, bounds: 2.4 });
    const geo = M.growthGeometry(net, { radius: 0.05, radialSegments: 6, color: new THREE.Color(0x4e4b40) });
    const mesh = new THREE.Mesh(geo, MAT.vcolor);
    mesh.castShadow = true; mesh.position.y = 0.15; root.add(mesh);
    // activity tracers along random edges
    const lines = [];
    for (let i = 0; i < 200; i++) {
      const e = net.edges[Math.floor(Math.random() * net.edges.length)];
      if (!e) continue;
      const a = net.nodes[e[0]], b = net.nodes[e[1]];
      lines.push([a, a.clone().lerp(b, 0.5), b]);
    }
    const tracers = makeTracers(lines, { count: 60, radius: 0.05, color: 0xfff0c8, seed: p.seed + 2 });
    tracers.position.y = 0.15; root.add(tracers);
    return { root, info: { nodes: net.nodes.length, edges: net.edges.length }, animate: (t) => tracers.userData.tick(t) };
  },
});

/* 5 · fibres attached to a surface */
exp({
  id: 'fibre-surface', title: '附着纤维 / 曲面', algo: '参数曲面 + 表面方向场积分 + 法线偏移附着',
  desc: '纤维不是漂浮的独立曲线：起点与路径都在同一张起伏曲面上，沿表面流场生长并保持法线偏移，接触处无悬空。',
  presets: [
    { name: '缓起伏纸面', params: { amp: 0.45, freq: 1.1, count: 130, seed: 3 } },
    { name: '强折叠面', params: { amp: 0.9, freq: 2.0, count: 150, seed: 7 } },
    { name: '撕裂边缘', params: { amp: 1.2, freq: 2.8, count: 170, seed: 11 } },
  ],
  views: [
    { name: '整体', pos: [5.6, 4.2, 6.4], target: [0, 0.3, 0] },
    { name: '局部', pos: [2.4, 1.7, 2.8], target: [0, 0.35, 0] },
    { name: '极近', pos: [0.8, 0.55, 1.0], target: [0.1, 0.3, 0.1] },
  ],
  build(p, seed) {
    const root = new THREE.Group(); addGround(root, 18, -0.9);
    const sheet = M.wavySheet({ size: 6.4, seg: 72, amp: p.amp, freq: p.freq, roll: 0.6, material: MAT.paper });
    root.add(sheet.mesh);
    const fibres = new THREE.Mesh(M.fibresOnSheet(sheet, { seed: p.seed, count: p.count, steps: 46, stepLen: 0.05, radius: 0.011 }), MAT.vcolor);
    fibres.position.y = 0.0; fibres.castShadow = true; root.add(fibres);
    return { root, info: { fibres: p.count, amp: p.amp, freq: p.freq } };
  },
});

/* 6 · reaction diffusion */
exp({
  id: 'rd', title: '反应扩散 / 浮雕', algo: 'Gray–Scott 双组分反应扩散 + 浓度→位移/纹理',
  desc: '真实模拟的 Gray–Scott 场：斑点、迷宫与波状结构由同一组方程在不同参数下涌现；浓度同时驱动几何位移与表面贴图。',
  presets: [
    { name: '斑点', params: { f: 0.0367, k: 0.0649, seed: 2 } },
    { name: '迷宫', params: { f: 0.029, k: 0.057, seed: 5 } },
    { name: '波状', params: { f: 0.014, k: 0.054, seed: 8 } },
  ],
  views: [
    { name: '整体', pos: [6.6, 5.2, 7.2], target: [0, 0.2, 0] },
    { name: '局部', pos: [2.8, 2.1, 3.2], target: [0, 0.2, 0] },
    { name: '极近', pos: [0.9, 0.55, 1.1], target: [0, 0.1, 0] },
  ],
  build(p, seed) {
    const root = new THREE.Group(); addGround(root, 18, -0.5);
    const rd = M.reactionDiffusion({ size: 132, f: p.f, k: p.k, seed: p.seed, steps: 4 });
    const tex = new THREE.DataTexture(rd.toTexture(), rd.size, rd.size, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
    const seg = 120;
    const geo = new THREE.PlaneGeometry(7, 7, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.0 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.42; mesh.receiveShadow = true; root.add(mesh);
    const base = geo.attributes.position.array.slice();
    let frame = 0;
    const upd = (t) => {
      rrStep(rd, Math.max(1, Math.min(6, Math.round(4))));
      const data = rd.toTexture();
      tex.image.data.set(data); tex.needsUpdate = true;
      const pos = geo.attributes.position.array;
      // displace by B concentration sampled bilinearly
      const n = rd.size;
      for (let i = 0; i < pos.length; i += 3) {
        const x = base[i], z = base[i + 2];
        const u = (x + 3.5) / 7, v = (z + 3.5) / 7;
        const ix = Math.round(u * (n - 1)), iy = Math.round(v * (n - 1));
        const b = rd.B[iy * n + ix];
        pos[i + 1] = 0.42 + (b - 0.12) * 0.5;
      }
      geo.attributes.position.needsUpdate = true;
    };
    // warm up so the pattern reads immediately
    for (let i = 0; i < 40; i++) rrStep(rd, 4);
    upd(0);
    return { root, info: { f: p.f, k: p.k, grid: rd.size + '²' }, animate: (t) => upd(t) };
  },
});
function rrStep(rd, n) { for (let i = 0; i < n; i++) rd.step(); }

/* 7 · erosion + implicit surface */
exp({
  id: 'erosion-sdf', title: '侵蚀 / 隐式曲面', algo: 'Droplet 水力侵蚀 + SDF smooth-min/subtract + 行进四面体网格化',
  desc: '三种物质生成方式并置：侵蚀高地（水滴雕刻沟壑）、隐式熔合（smooth-min 融合体）、侵蚀腔体（SDF 减去通道形成孔洞）。',
  presets: [
    { name: '侵蚀高地', params: { mode: 'erosion', droplets: 4200, erosion: 0.55, deposit: 0.3, seed: 4 } },
    { name: '隐式熔合', params: { mode: 'sdf-blend', k: 0.55, seed: 4 } },
    { name: '侵蚀腔体', params: { mode: 'sdf-cavity', k: 0.3, seed: 4 } },
  ],
  views: [
    { name: '整体', pos: [7.2, 5.0, 7.0], target: [0, 0.4, 0] },
    { name: '局部', pos: [3.0, 2.2, 3.0], target: [0, 0.4, 0] },
    { name: '极近', pos: [0.9, 0.8, 1.2], target: [0, 0.4, 0] },
  ],
  build(p, seed) {
    const root = new THREE.Group(); addGround(root, 18, -0.6);
    let mesh;
    if (p.mode === 'erosion') {
      const field = M.erodedHeightfield({ seed: p.seed, droplets: p.droplets, erosion: p.erosion, deposit: p.deposit, res: 108, radius: 3 });
      const geo = M.heightfieldGeometry(field, { size: 7.2, height: 1.0 });
      mesh = new THREE.Mesh(geo, MAT.stone);
    } else {
      const r = M.rng(p.seed);
      const blobs = [];
      for (let i = 0; i < 7; i++) blobs.push(new THREE.Vector3((r() - 0.5) * 2.6, (r() - 0.3) * 2.2 + 0.3, (r() - 0.5) * 2.6));
      const sv = new THREE.Vector3();
      const sdf = (q) => {
        let d = 1e9;
        for (const b of blobs) d = M.smoothMin(d, q.distanceTo(b) - (0.5 + 0.22 * Math.sin(b.x * 3 + b.z)), p.k || 0.3);
        if (p.mode === 'sdf-cavity') {
          // subtract wandering channels + drill tunnels
          const ch = Math.abs(Math.sin(q.x * 1.4 + q.z * 0.8)) * 0.24 - 0.02;
          d = Math.max(d, -((q.y + 0.1) * 0.9) - 0.0);
          d = M.smoothMin(d, 0.35 - Math.abs(Math.sin(q.z * 1.1) * 0.3), 0.2);
        }
        return d;
      };
      const geo = M.sdfToGeometry(sdf, { min: -2.3, max: 2.3, res: 52 });
      mesh = new THREE.Mesh(geo, MAT.stone);
    }
    mesh.castShadow = true; mesh.receiveShadow = true; root.add(mesh);
    return { root, info: { mode: p.mode } };
  },
});

/* 8 · coupled generators */
exp({
  id: 'coupled', title: '耦合形态', algo: '流场 → 纤维方向；波场 → 地形位移；生长网络 → 依附于波面',
  desc: '三套生成器共享同一空间：波场抬起地面，流场决定纤维走向，生长网络沿汇流处附着。不是拼盘，而是同一形态的不同尺度表达。',
  presets: [
    { name: '流场主导', params: { flow: 1.0, wave: 0.35, growth: 0.4, seed: 3 } },
    { name: '波场主导', params: { flow: 0.45, wave: 1.0, growth: 0.6, seed: 6 } },
    { name: '均衡编织', params: { flow: 0.75, wave: 0.7, growth: 1.0, seed: 9 } },
  ],
  views: [
    { name: '整体', pos: [8.6, 5.6, 9.4], target: [0, 0.2, 0] },
    { name: '局部', pos: [3.4, 2.4, 4.2], target: [0, 0.2, 0] },
    { name: '极近', pos: [1.0, 0.9, 1.3], target: [0, 0.1, 0] },
  ],
  build(p, seed) {
    const root = new THREE.Group();
    const r = M.rng(p.seed);
    const sources = [];
    for (let i = 0; i < 4; i++) {
      const a = i * 1.9 + 0.5;
      sources.push({ x: Math.cos(a) * 2.6, z: Math.sin(a) * 2.6, a: 0.22 * p.wave, k: 1.8 + 0.5 * r(), w: 1.0 + 0.5 * r(), phase: r() * 6.28 });
    }
    const sheet = M.makeWavePlane({ size: 8.4, segments: 120, sources, material: MAT.paper, amplitude: 1, decay: 0.04 });
    root.add(sheet);
    const groundY = -0.06;
    // flow streamlines above the waving sheet
    const lines = [];
    for (let i = 0; i < 34; i++) {
      const start = new THREE.Vector3((r() - 0.5) * 7, 0.45 + r() * 0.8, (r() - 0.5) * 7);
      const pts = M.streamline({ start, seed: p.seed + i * 5, bounds: 4.6, scale: 0.8, strength: p.flow });
      if (pts.length < 18) continue;
      lines.push(pts);
    }
    const tubeGeoms = [];
    for (const ln of lines) {
      const c = M.curveFromPoints(ln, { samples: ln.length - 1 });
      tubeGeoms.push(M.tubeFromPoints(c.points, c.frames, { radius: 0.016, radialSegments: 5, taper: [0.1, 0.1], color: new THREE.Color(0x5a564a) }));
    }
    if (tubeGeoms.length) {
      const m = new THREE.Mesh(M.mergeGeometries(tubeGeoms), MAT.vcolor);
      m.castShadow = true; root.add(m);
    }
    const tracers = makeTracers(lines, { count: 48, radius: 0.06, color: 0xfff2d0, seed: p.seed + 1 });
    root.add(tracers);
    // growth network attached at convergence points
    const net = M.growthNetwork({ seed: p.seed, attractors: 160, influence: 1.5, step: 0.15, kill: 0.3, join: 0.18 * (0.4 + p.growth), bounds: 2.2 });
    const g = M.growthGeometry(net, { radius: 0.035, radialSegments: 5, color: new THREE.Color(0x3d3a32) });
    const gm = new THREE.Mesh(g, MAT.vcolor);
    gm.position.y = 0.35; gm.castShadow = true; root.add(gm);
    return { root, info: { flow: p.flow, wave: p.wave, growth: p.growth, lines: lines.length }, animate: (t) => { sheet.userData.update(t * p.wave); tracers.userData.tick(t); } };
  },
});

/* ---------------- lab UI ---------------- */
const ui = {
  list: document.getElementById('exp-list'),
  title: document.getElementById('exp-title'),
  desc: document.getElementById('exp-desc'),
  algo: document.getElementById('exp-algo'),
  presets: document.getElementById('presets'),
  views: document.getElementById('views'),
  play: document.getElementById('play'),
  stats: document.getElementById('stats'),
  params: document.getElementById('params'),
  seed: document.getElementById('seed'),
  sample: document.getElementById('sample'),
};
let current = 0, preset = 0, view = 0, playing = true;
let rootGroup = new THREE.Group();
scene.add(rootGroup);
let active = null;
let t = 0;
const SEED = +(PARAMS.get('seed') || 20261212);
const frameDeltas = [];

function clear() {
  if (!active) return;
  rootGroup.traverse((o) => { if (o.geometry) o.geometry.dispose?.(); });
  scene.remove(rootGroup);
  rootGroup = new THREE.Group(); scene.add(rootGroup);
  active = null;
}
function setExperiment(i, keepPreset = false) {
  current = i; if (!keepPreset) preset = 0; view = 0; t = 0;
  clear();
  const e = EXPS[i];
  const p = e.presets[preset].params;
  const built = e.build(p, SEED + preset * 97);
  rootGroup.add(built.root);
  active = { e, built };
  applyView(0);
  updateUI();
  render();
}
function applyView(i) {
  view = i;
  const e = EXPS[current];
  const v = e.views[i];
  camGoal.pos.set(...v.pos); camGoal.target.set(...v.target);
  updateUI();
}
function updateUI() {
  const e = EXPS[current];
  ui.title.textContent = `${String(current + 1).padStart(2, '0')} / ${e.title}`;
  ui.algo.textContent = e.algo;
  ui.desc.textContent = e.desc;
  [...ui.list.children].forEach((el, k) => el.classList.toggle('on', k === current));
  ui.presets.innerHTML = '';
  e.presets.forEach((p, k) => {
    const b = document.createElement('button');
    b.textContent = p.name; b.className = k === preset ? 'on' : '';
    b.onclick = () => { preset = k; setExperiment(current, true); };
    ui.presets.appendChild(b);
  });
  ui.views.innerHTML = '';
  e.views.forEach((v, k) => {
    const b = document.createElement('button');
    b.textContent = v.name; b.className = k === view ? 'on' : '';
    b.onclick = () => applyView(k);
    ui.views.appendChild(b);
  });
  ui.params.textContent = JSON.stringify(e.presets[preset].params);
  ui.seed.textContent = `seed ${SEED + preset * 97}`;
  ui.play.textContent = playing ? '暂停' : '播放';
}
EXPS.forEach((e, i) => {
  const el = document.createElement('button');
  el.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b><span>${e.title}</span>`;
  el.onclick = () => setExperiment(i);
  ui.list.appendChild(el);
});
ui.play.onclick = () => { playing = !playing; updateUI(); };

/* orbit / dolly */
let dragging = false, px = 0, py = 0;
canvas.addEventListener('pointerdown', (e) => { dragging = true; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointerup', (e) => { dragging = false; });
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
  const off = camGoal.pos.clone().sub(camGoal.target);
  const rad = off.length();
  const theta = Math.atan2(off.x, off.z) - dx * 0.006;
  const phi = Math.max(0.12, Math.min(1.45, Math.atan2(off.y, Math.hypot(off.x, off.z)) + dy * 0.004));
  camGoal.pos.set(camGoal.target.x + rad * Math.cos(phi) * Math.sin(theta), camGoal.target.y + rad * Math.sin(phi), camGoal.target.z + rad * Math.cos(phi) * Math.cos(theta));
});
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const off = camGoal.pos.clone().sub(camGoal.target);
  const s = Math.exp(e.deltaY * 0.001);
  off.multiplyScalar(Math.max(0.25, Math.min(3.5, s)));
  camGoal.pos.copy(camGoal.target).add(off);
}, { passive: false });
addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '8') setExperiment(+e.key - 1);
  if (e.key === 'ArrowRight') setExperiment((current + 1) % EXPS.length);
  if (e.key === 'ArrowLeft') setExperiment((current + EXPS.length - 1) % EXPS.length);
  if (e.key === 'p') { playing = !playing; updateUI(); }
  if (e.key === 'v') applyView((view + 1) % 3);
  if (e.key === 'b') { preset = (preset + 1) % 3; setExperiment(current, true); }
});

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function render() {
  renderer.render(scene, camera);
  const info = renderer.info.render;
  const mem = renderer.info.memory;
  ui.stats.textContent = `fps ${(1000 / (frameDeltas.reduce((a, b) => a + b, 0) / Math.max(1, frameDeltas.length) || 16.7)).toFixed(0)} · ${(info.triangles / 1000).toFixed(1)}k tris · ${info.calls} calls · ${mem.geometries} geo · ${mem.textures} tex`;
}
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  frameDeltas.push(dt * 1000); if (frameDeltas.length > 60) frameDeltas.shift();
  if (playing) t += dt;
  if (active?.built.animate) active.built.animate(t, dt);
  // camera smoothing
  camState.pos.lerp(camGoal.pos, 1 - Math.pow(0.0009, dt));
  camState.target.lerp(camGoal.target, 1 - Math.pow(0.0009, dt));
  camera.position.copy(camState.pos);
  camera.lookAt(camState.target);
  render();
  requestAnimationFrame(loop);
}

const startExp = PARAMS.get('exp') ? clampInt(+PARAMS.get('exp') - 1, 0, EXPS.length - 1) : 0;
const startPreset = PARAMS.get('preset') ? clampInt(+PARAMS.get('preset') - 1, 0, 2) : 0;
const startView = PARAMS.get('view') || 'overall';
function clampInt(v, a, b) { return Math.max(a, Math.min(b, v)); }
setExperiment(startExp);
preset = startPreset;
if (startPreset !== 0) { setExperiment(startExp, true); }
const vmap = { overall: 0, bar: 0, local: 1, close: 2, 1: 0, 2: 1, 3: 2 };
applyView(vmap[startView] ?? 0);
if (NOUI) document.body.classList.add('clean');
requestAnimationFrame(loop);
window.grayboxLab = {
  scene, get root() { return rootGroup; },
  EXPS, setExperiment, applyView, setPreset: (p) => { preset = p; setExperiment(current, true); },
  get state() { return { exp: current, preset, view, t, playing, exps: EXPS.length }; },
  stats() { return { ...renderer.info.render, ...renderer.info.memory, state: this.state }; },
};
