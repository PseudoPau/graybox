// The one letter scene shared by the Inside review and the entry experiment.
// Geometry, paper graphics and the local solver stay identical between them;
// pages only choose their own camera, lights and interface.

import * as THREE from '../../../exhibition/vendor/three.module.js';
import { bank, columns, rows, vertex, waterLevel, seededRandom, createPaper,
  createStackSupport, stepPaper, stepSeconds } from './letter-physics.js';

function material(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.91, ...extra });
}

function paperTexture(spec) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const random = seededRandom(spec.seed);
  ctx.fillStyle = spec.color;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 3500; i++) {
    ctx.fillStyle = random() < 0.47 ? '#51403620' : '#fff8e848';
    ctx.fillRect(random() * w, random() * h, 0.5 + random() * 2.3, 0.5 + random());
  }

  if (spec.kind === 'water') {
    const wash = ctx.createLinearGradient(w * 0.60, h * 0.38, w * 0.16, h);
    wash.addColorStop(0, '#52706a00');
    wash.addColorStop(0.58, '#52706a38');
    wash.addColorStop(1, '#3e625dcd');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
  }

  if (spec.back) {
    ctx.fillStyle = '#68523a28';
    ctx.beginPath();
    ctx.moveTo(5, 8);
    ctx.lineTo(w - 6, 8);
    ctx.quadraticCurveTo(w * 0.66, h * 0.55, w * 0.54, h * 0.60);
    ctx.quadraticCurveTo(w * 0.49, h * 0.65, w * 0.43, h * 0.60);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3e392965';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.fillStyle = spec.ink;
    ctx.fillRect(w - 69, 23, 44, 48);
    ctx.strokeStyle = '#ffebbdab';
    ctx.setLineDash([2, 3]);
    ctx.strokeRect(w - 66, 26, 38, 42);
    ctx.setLineDash([]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w - 61, 61);
    ctx.lineTo(w - 48, 37);
    ctx.lineTo(w - 33, 61);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = '#583f4c62';
    ctx.beginPath();
    ctx.arc(w - 89, 46, 20, 0, Math.PI * 2);
    ctx.stroke();
    for (let line = 0; line < 3; line++) {
      ctx.beginPath();
      const y = 112 + line * 18;
      ctx.moveTo(89 + line * 13, y);
      ctx.bezierCurveTo(139, y + 9, 155, y - 9, 192 + random() * 65, y - 1);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}


export function buildLetterScene(options = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a7b9b6');
  scene.fog = new THREE.Fog('#a7b9b6', 7, 21);

  scene.add(new THREE.HemisphereLight('#e7eee6', '#82745d', 1.72));
  const light = new THREE.DirectionalLight('#fff2d8', 2.65);
  light.position.set(-2.4, 5.2, 3.4);
  light.castShadow = true;
  light.shadow.mapSize.set(1536, 1536);
  Object.assign(light.shadow.camera, { left: -5.6, right: 5.6, top: 5.6, bottom: -5.6, near: 0.4, far: 17 });
  light.target.position.set(0, 0, -0.8);
  light.shadow.normalBias = 0.014;
  light.shadow.bias = -0.00012;
  scene.add(light, light.target);

  function mesh(geometry, surface, cast = true) {
    const object = new THREE.Mesh(geometry, surface);
    object.castShadow = cast;
    object.receiveShadow = true;
    scene.add(object);
    return object;
  }

  const groundGeo = new THREE.PlaneGeometry(19, 22, 90, 110);
  groundGeo.rotateX(-Math.PI / 2);
  const groundPoints = groundGeo.attributes.position;
  const groundColors = [];
  for (let i = 0; i < groundPoints.count; i++) {
    const x = groundPoints.getX(i), z = groundPoints.getZ(i);
    const y = bank(x, z);
    groundPoints.setY(i, y);
    const c = new THREE.Color(y < 0.06 ? '#627978' : '#88816e');
    c.multiplyScalar(0.9 + 0.065 * Math.sin(x * 9 + z * 12) + 0.05 * Math.cos(x * 21 - z * 17));
    groundColors.push(c.r, c.g, c.b);
  }
  groundGeo.setAttribute('color', new THREE.Float32BufferAttribute(groundColors, 3));
  groundGeo.computeVertexNormals();
  mesh(groundGeo, material('#ffffff', { vertexColors: true }), false);

  const rockMaterial = material('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
  const rockRandom = seededRandom(9544);
  function cliff(x, z, width, height, depth, lean) {
    const geometry = new THREE.CylinderGeometry(width * 0.88, width, height, 7, 4);
    const position = geometry.attributes.position, colors = [];
    for (let i = 0; i < position.count; i++) {
      const px = position.getX(i), py = position.getY(i), pz = position.getZ(i);
      const displacement = Math.sin(px * 2.91 + py * 1.8 + pz * 3.2);
      position.setXYZ(i, px + py * lean + displacement * 0.19, py + 0.11 * Math.sin(px * 5 + pz * 7), pz * depth);
      const color = new THREE.Color('#576364').lerp(new THREE.Color('#a19a81'), rockRandom() * 0.36);
      colors.push(color.r, color.g, color.b);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const facets = geometry.toNonIndexed();
    facets.computeVertexNormals();
    geometry.dispose();
    mesh(facets, rockMaterial).position.set(x, height / 2 - 0.32, z);
  }
  cliff(-4.2, 1.0, 1.52, 6.5, 1.4, -0.10);
  cliff(-3.9, -2.9, 1.9, 7, 1.6, 0.11);
  cliff(-3.6, -6.6, 1.54, 6, 1.3, -0.09);
  cliff(4.15, 0.1, 1.1, 6.8, 1.65, -0.15);
  cliff(3.8, -3.4, 1.46, 6, 1.54, -0.16);
  cliff(2.76, -7.4, 1.74, 7, 1.35, 0.15);

  const column = mesh(new THREE.BoxGeometry(0.58, 4.6, 0.58), material('#687575'));
  column.position.set(2.00, 2.4, -1.84);
  const wallFace = column.position.z + 0.29;
  const water = mesh(new THREE.PlaneGeometry(16, 21), new THREE.MeshPhysicalMaterial({
    color: '#6e9997', roughness: 0.46, metalness: 0.18, transparent: true, opacity: 0.63,
    depthWrite: false,
  }), false);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, waterLevel, -1.2);
  water.renderOrder = 2;

  function line(points, radius, surface) {
    const curve = new THREE.CatmullRomCurve3(points.map((v) => new THREE.Vector3(...v)));
    return mesh(new THREE.TubeGeometry(curve, 22, radius, 5, false), surface, false);
  }

  const wireMaterial = material('#42433a');
  const wireAt = (x) => [x, 2.28 + 0.075 * (x + 0.9) ** 2, -1.07 - 0.17 * (x + 1)];
  line(Array.from({ length: 16 }, (_, i) => wireAt(-3.2 + 0.38 * i)), 0.014, wireMaterial);

  const rippleMaterial = new THREE.LineBasicMaterial({ color: '#d8e0ca', transparent: true, opacity: 0.32, depthWrite: false });
  const ripples = [];
  const random = seededRandom(80424);
  for (let i = 0; i < 46; i++) {
    const z = 4.6 - random() * 15, x = 0.44 + (random() - 0.5) * 1.35;
    const length = 0.06 + random() * 0.44;
    const points = Array.from({ length: 7 }, (_, j) =>
      new THREE.Vector3(x + length * j / 6, waterLevel + 0.001, z + 0.015 * Math.sin(j * 0.55)));
    const ripple = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), rippleMaterial);
    ripple.renderOrder = 3;
    scene.add(ripple);
    ripples.push(ripple);
  }

  const stack = createStackSupport();
  const active = [];
  let serial = 0;
  let wetPaper = null;
  const meshes = new Map();
  function addPaper(shape) {
    const index = serial++;
    const spec = {
      seed: 5270 + index * 131, pins: [], yaw: 0, skew: 0.02,
      crease: 0.85, corner: 0.25, color: '#e8d9b5', ink: '#a14959',
      ...shape,
    };
    const paper = createPaper(spec);
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(paper.nodes.length * 3);
    const uv = [], triangles = [];
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= columns; i++) {
        uv.push(i / columns, 1 - j / rows);
        if (i === columns || j === rows) continue;
        const a = vertex(i, j), b = vertex(i + 1, j), c = vertex(i, j + 1), d = vertex(i + 1, j + 1);
        triangles.push(a, c, b, b, c, d);
      }
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(triangles);
    const object = mesh(geometry, material('#ffffff', { map: paperTexture(spec), side: THREE.DoubleSide }));
    meshes.set(paper, object);
    object.frustumCulled = false;

    function sync() {
      paper.nodes.forEach((node, i) => positions.set(node.position, i * 3));
      geometry.attributes.position.needsUpdate = true;
      geometry.computeVertexNormals();
    }

    for (let i = 0; i < 135; i++) stepPaper(paper, i * stepSeconds, stack.at);
    sync();
    if (spec.kind === 'ground') {
      stack.record(paper.nodes);
    } else {
      active.push({ paper, sync });
    }
    if (spec.kind === 'water' && spec.width > 0.8) wetPaper = paper;
    return paper;
  }

  // The wire dips into an accumulation. At the opposite end a lone sheet
  // hangs off-axis. Other seeds land together at the foot of the left bank.
  const hanging = [
    { x: -2.11, width: 0.75, height: 0.49, drop: 0.17, yaw: -0.42, pins: [3, 7], back: true, skew: 0.09 },
    { x: -1.77, width: 0.77, height: 0.55, drop: 0.35, yaw: 0.23, pins: [3], color: '#e4c99b', skew: -0.14 },
    { x: -1.20, width: 0.57, height: 0.40, drop: 0.13, yaw: -0.52, pins: [6], color: '#c89d94' },
    { x: -0.14, width: 0.52, height: 0.32, drop: 0.26, yaw: 0.65, pins: [5], back: true, color: '#ddd4a8' },
  ];
  for (const config of hanging) {
    const [x, y, z] = wireAt(config.x);
    const paper = addPaper({ ...config, kind: 'wire', x, y: y - config.drop, z, crease: 1.36 });
    for (const i of config.pins) {
      const [px, py, pz] = paper.nodes[vertex(i, 0)].position;
      line([wireAt(px), [(x + px) / 2, (y + py) / 2, pz], [px, py, pz]], 0.008, wireMaterial);
    }
  }

  addPaper({ kind: 'wall', x: 2.01, y: 1.43, z: wallFace + 0.025, wallFace,
    width: 0.52, height: 0.36, pins: [2, 6], crease: 0.49, corner: 0.65,
    skew: -0.13, color: '#d6ba8f' });

  const colors = ['#e3d5b7', '#c4ac8c', '#d5a9a0', '#e9dfba', '#d5d3af'];
  for (let i = 0; i < 6; i++) {
    const radius = Math.sqrt(random());
    const angle = random() * Math.PI * 2;
    addPaper({ kind: 'ground', x: -1.92 + 0.46 * radius * Math.cos(angle),
      z: 0.72 + 0.60 * radius * Math.sin(angle), y: 0.44 + i * 0.034,
      width: 0.34 + random() * 0.38, height: 0.23 + random() * 0.24,
      yaw: (random() - 0.5) * 3.5, crease: 0.55 + random() * 1.25,
      corner: 0.28 + random() * 0.89, color: colors[i % colors.length], back: i % 3 === 0 });
  }
  addPaper({ kind: 'ground', x: 1.95, z: 1.22, y: 0.67, width: 0.48,
    height: 0.34, yaw: -0.68, crease: 1.5, back: true, color: '#c0ad84' });
  addPaper({ kind: 'ground', x: -1.42, z: 2.72, y: 0.67, width: 0.54,
    height: 0.32, yaw: 0.46, crease: 1.45, color: '#cba498' });
  // The review keeps the letter as approved. The entry experiment asks the
  // same sheet for a stable, enterable fold; position, size, yaw and graphics
  // stay identical, only the crease state is held higher.
  const wetLetter = addPaper({ kind: 'water', x: 0.45, z: 1.09, y: 0.08, width: 0.91,
    height: 0.64, yaw: -0.48,
    crease: options.entry ? 4.4 : 2.65,
    corner: options.entry ? 2.2 : 1.3,
    color: '#e2cf9d' });

  // Entry only: the letter is held open along its lifted edge for the close
  // section (a stiff fold kept standing), so the fold can actually be entered.
  // The review instance keeps the floating letter exactly as approved.
  if (options.entry && wetLetter) {
    // Hold a canopy, not just a lip: three columns of the lifted edge are kept
    // at fixed heights so the fold has a roof to walk under.
    const held = [[columns, waterLevel + .40], [columns - 1, waterLevel + .35], [columns - 2, waterLevel + .28]];
    for (const [i, y] of held) {
      for (let j = 0; j <= rows; j++) {
        const node = wetLetter.nodes[vertex(i, j)];
        node.position[1] = y;
        node.previous[1] = y;
        node.fixed = true;
      }
    }
    for (let i = 0; i < 260; i++) stepPaper(wetLetter, i * stepSeconds, stack.at);
  }
  addPaper({ kind: 'water', x: 0.08, z: -2.64, y: 0.08, width: 0.39,
    height: 0.29, yaw: 0.43, crease: 1.57, color: '#b8ab9c', back: true });

  function step(time) {
    active.forEach(({ paper }) => stepPaper(paper, time, stack.at));
  }

  function sync() {
    active.forEach((entry) => entry.sync());
  }

  function surface(u, v) {
    if (!wetPaper) return [0, 0, 0];
    const fi = Math.max(0, Math.min(columns, u * columns));
    const fj = Math.max(0, Math.min(rows, v * rows));
    const i0 = Math.min(columns - 1, Math.floor(fi)), j0 = Math.min(rows - 1, Math.floor(fj));
    const tx = fi - i0, tz = fj - j0;
    const a = wetPaper.nodes[vertex(i0, j0)].position;
    const b = wetPaper.nodes[vertex(i0 + 1, j0)].position;
    const c = wetPaper.nodes[vertex(i0, j0 + 1)].position;
    const d = wetPaper.nodes[vertex(i0 + 1, j0 + 1)].position;
    return [0, 1, 2].map((axis) =>
      (a[axis] * (1 - tx) + b[axis] * tx) * (1 - tz) +
      (c[axis] * (1 - tx) + d[axis] * tx) * tz);
  }

  function node(i, j) {
    return wetPaper ? wetPaper.nodes[vertex(
      Math.max(0, Math.min(columns, i)), Math.max(0, Math.min(rows, j)))].position : [0, 0, 0];
  }


  return { scene, stack, active, wetPaper, water, ripples, light, meshes, step, sync, surface, node };
}
