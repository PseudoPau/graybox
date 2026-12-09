// Graybox G04 — Fold study adapter.
//
// The study owns the renderer, materials, lights, host geometry, cameras and the
// GPU lifetime; the kernel owns the paper geometry and stays renderer-free.
// Every number on this page comes from a real build of toolkit/fold/kernel.mjs.

import * as THREE from '../../../exhibition/vendor/three.module.js';
import { OrbitControls } from '../../../exhibition/vendor/OrbitControls.js';
import { generateFold, PRESETS, KERNEL_VERSION, DOMAINS } from '../../toolkit/fold/kernel.mjs';
import { createTextureCanvases } from './textures.js';

const stage = document.querySelector('#stage');
const $ = (id) => document.getElementById(id);
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const PARAM_LABELS = {
  width: 'width (m)',
  height: 'height (m)',
  thickness: 'thickness (m)',
  foldAngle: 'fold angle',
  foldWidth: 'fold width',
  bend: 'soft bend',
  curl: 'curl',
  peel: 'peel',
  tearPos: 'tear position',
  tearExtent: 'tear extent',
  relief: 'relief',
};
const fmt3 = (v) => (Math.round(v * 1000) / 1000).toFixed(3);

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#efece4');
scene.fog = new THREE.Fog('#efece4', 46, 170);

const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 400);
camera.position.set(0, 5, 19);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.09;
controls.enablePan = false;
controls.minDistance = 1.2;
controls.maxDistance = 90;
controls.maxPolarAngle = Math.PI * 0.93;
controls.target.set(0, 3, 0);

// -------------------------------------------------------------------- lights
const hemi = new THREE.HemisphereLight('#ffffff', '#d8d2c2', 1.05);
const key = new THREE.DirectionalLight('#fff4e2', 1.85);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.02;
const fill = new THREE.DirectionalLight('#e4edf0', 0.42);
fill.position.set(14, 9, -9);
const bounce = new THREE.DirectionalLight('#ffe6c8', 0.22);
bounce.position.set(-6, 2, -14);
const softFill = new THREE.DirectionalLight('#f6e6cf', 0.0);
softFill.position.set(7, 1.2, 10);
const rimCool = new THREE.DirectionalLight('#dfe8ec', 0.0);
rimCool.position.set(9, 3, -5);
scene.add(hemi, key, fill, bounce, softFill, rimCool, key.target);
const envLights = [];

// ------------------------------------------------------------------ textures
const canvases = createTextureCanvases();
function makeTexture(canvas, { srgb = true, repeat = null } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  } else {
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
  }
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}
const tex = {
  testPrint: makeTexture(canvases.testPrint),
  inkTest: makeTexture(canvases.inkTest),
  inkSurface: makeTexture(canvases.inkSurface),
  landscape: makeTexture(canvases.landscape),
  landscapeWashed: makeTexture(canvases.landscapeWashed),
  landscapePrint: makeTexture(canvases.landscapePrint),
  backPrint: makeTexture(canvases.backPrint),
  rim: makeTexture(canvases.rim, { repeat: [7, 1] }),
  paperBump: makeTexture(canvases.paperBump, { srgb: false, repeat: [5, 6] }),
  inkBump: makeTexture(canvases.inkBump, { srgb: false, repeat: [9, 11] }),
  floor: makeTexture(canvases.floor),
  drawing: canvases.drawing.map((canvas) => makeTexture(canvas)),
};

// contact shadow sprite
const shadowTexture = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  g.addColorStop(0, 'rgba(48,42,34,0.52)');
  g.addColorStop(0.55, 'rgba(48,42,34,0.22)');
  g.addColorStop(1, 'rgba(48,42,34,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return makeTexture(canvas);
})();

// ------------------------------------------------------------------- state
const PRESET_KEYS = Object.keys(PRESETS);
const state = {
  preset: 'peeling-square',
  quality: 'medium',
  seed: 20261209,
  params: {},
  print: 'auto',
  view: 'far',
  data: null,
  materials: {},
  envMaterials: [],
  meshes: [],
  tour: { active: false, progress: 0, direction: 1 },
  tourData: null,
  buildMs: 0,
  errors: [],
};

// ------------------------------------------------------------------- views
const VIEWS = {
  'peeling-square': {
    far: { pos: [7.6, 5.0, 13.8], target: [0.2, 3.15, 0.25], fov: 34 },
    near: { pos: [5.3, 2.7, 6.2], target: [2.0, 1.6, 0.85], fov: 40 },
    scroll: { pos: [4.9, 1.65, 4.2], target: [2.6, 1.45, 0.85], fov: 44 },
    detail: { pos: [4.2, 2.35, 3.4], target: [1.9, 1.35, 0.8], fov: 45 },
    hem: { pos: [-0.8, 8.6, 8.4], target: [0.5, 5.4, -0.2], fov: 36 },
  },
  'folded-image': {
    far: { pos: [4.8, 6.0, 15.4], target: [0, 5.2, 0.8], fov: 33 },
    near: { pos: [3.6, 4.8, 7.2], target: [0.8, 4.1, 1.2], fov: 40 },
    detail: { pos: [2.4, 4.7, 4.7], target: [0.1, 3.8, 1.2], fov: 44 },
    uv: { pos: [3.3, 4.7, 8.6], target: [0.8, 4.4, 1.3], fov: 42 },
    pins: { pos: [-3.8, 10.4, 7.6], target: [-1.5, 9.4, 0.3], fov: 38 },
  },
  'paper-interior': {
    far: { pos: [-10.0, 7.0, -18.0], target: [0, 3.4, -1], fov: 34 },
    entry: { pos: [0.4, 2.8, -14.5], target: [0.35, 3.0, -5.5], fov: 40 },
    inside: { pos: [2.4, 2.7, -2.8], target: [-2.4, 3.2, 5.2], fov: 50 },
    wide: { pos: [0.6, 2.85, -7.4], target: [0.2, 3.6, 8.0], fov: 55 },
    lamp: { pos: [4.2, 2.5, -1.2], target: [0.7, 3.7, 4.2], fov: 46 },
    flap: { pos: [3.6, 2.7, 3.8], target: [-3.4, 2.9, 0.9], fov: 50 },
    threshold: { pos: [0.6, 1.3, -11.4], target: [0.5, 1.9, -7.9], fov: 42 },
    exit: { pos: [8.5, 5.0, 16.5], target: [0.2, 3.2, 2.5], fov: 42 },
  },
};

// The interior tour is the real "outside -> inside -> outside" camera move.
const TOURS = {
  'paper-interior': {
    duration: 16,
    positions: [
      [-6.5, 5.2, -17.0],
      [-3.2, 3.6, -13.5],
      [-0.6, 2.9, -10.5],
      [0.25, 2.65, -8.2],
      [0.7, 2.6, -4.5],
      [0.85, 2.6, 0.5],
      [0.85, 2.75, 5.0],
      [0.8, 2.9, 8.4],
      [1.6, 3.6, 12.5],
      [4.5, 5.4, 16.5],
      [8.5, 6.6, 20.0],
    ],
    targets: [
      [-0.6, 2.9, -10.5],
      [0.2, 2.8, -7.0],
      [0.6, 2.8, -2.0],
      [0.8, 2.9, 2.5],
      [-1.2, 3.2, 6.0],
      [-0.6, 3.3, 9.5],
      [0.4, 3.4, 13.0],
      [2.4, 4.5, 19.0],
      [4.0, 5.0, 22.0],
      [1.8, 4.3, 11.0],
      [0.6, 3.8, 5.0],
    ],
    fov: 42,
  },
  'peeling-square': {
    duration: 14,
    positions: [
      [1.8, 5.2, 19.0],
      [2.9, 3.6, 12.5],
      [3.5, 2.3, 8.2],
      [4.3, 1.5, 4.4],
      [3.6, 1.35, 3.0],
      [2.4, 2.4, 7.4],
      [0.8, 4.4, 14.5],
    ],
    targets: [
      [0.5, 3.6, 0.2],
      [1.6, 2.8, 0.4],
      [2.8, 1.9, 0.7],
      [3.4, 1.2, 0.8],
      [3.1, 1.25, 0.8],
      [1.5, 2.4, 0.3],
      [0.3, 3.4, 0.2],
    ],
    fov: 40,
  },
  'folded-image': {
    duration: 14,
    positions: [
      [0.2, 5.8, 18.0],
      [1.5, 5.2, 11.5],
      [2.4, 4.7, 7.8],
      [1.9, 4.0, 4.9],
      [1.1, 3.4, 6.2],
      [-0.4, 4.8, 12.4],
    ],
    targets: [
      [0, 5.9, 0.6],
      [0.6, 5.2, 1.1],
      [0.9, 4.7, 1.4],
      [0.9, 4.0, 1.6],
      [0.5, 3.6, 1.2],
      [0, 5.2, 0.6],
    ],
    fov: 40,
  },
};

// ----------------------------------------------------------------- variants
function presetDefaults(preset) {
  return { ...PRESETS[preset].params };
}
function currentParams(extra = {}) {
  const params = {
    preset: state.preset,
    seed: state.seed,
    quality: state.quality,
    ...presetDefaults(state.preset),
    ...state.params,
    ...extra,
  };
  return params;
}

// ---------------------------------------------------------------- materials
function buildMaterials() {
  const paperBump = tex.paperBump;
  const materials = {
    'paper-front': new THREE.MeshStandardMaterial({ color: '#e8e1d2', roughness: 0.96, metalness: 0, bumpMap: paperBump, bumpScale: 0.9 }),
    'paper-back': new THREE.MeshStandardMaterial({ color: '#e3dbc9', roughness: 0.96, metalness: 0, bumpMap: paperBump, bumpScale: 0.9 }),
    'paper-edge': new THREE.MeshStandardMaterial({ map: tex.rim, roughness: 0.95, metalness: 0, bumpMap: paperBump, bumpScale: 0.7 }),
    'paper-interior': new THREE.MeshStandardMaterial({ color: '#f0e6d2', roughness: 0.97, metalness: 0, bumpMap: paperBump, bumpScale: 1.0 }),
    'print-back': new THREE.MeshStandardMaterial({ map: tex.backPrint, roughness: 0.93, metalness: 0, bumpMap: paperBump, bumpScale: 0.9 }),
  };
  let inkMap = null;
  if (state.print === 'auto') inkMap = tex.inkSurface;
  else if (state.print === 'test') inkMap = tex.inkTest;
  else if (state.print === 'landscape') inkMap = tex.landscape;
  materials['ink-front'] = new THREE.MeshPhongMaterial({
    color: inkMap ? '#ffffff' : '#100f0e',
    map: inkMap,
    specular: '#000000',
    shininess: 4,
    bumpMap: tex.inkBump,
    bumpScale: 0.3,
  });
  let printMap = null;
  if (state.print === 'test') printMap = tex.testPrint;
  else if (state.print === 'auto' || state.print === 'landscape') printMap = tex.landscapePrint;
  materials['print-test'] = new THREE.MeshStandardMaterial({
    color: printMap ? '#ffffff' : '#e9e2d2',
    map: printMap,
    roughness: 0.9,
    metalness: 0,
    bumpMap: paperBump,
    bumpScale: 0.85,
  });
  let landMap = null;
  if (state.print === 'auto' || state.print === 'landscape') landMap = tex.landscape;
  else if (state.print === 'test') landMap = tex.testPrint;
  materials['print-landscape'] = new THREE.MeshStandardMaterial({
    color: landMap ? '#ffffff' : '#e9e2d2',
    map: landMap === tex.landscape ? tex.landscapeWashed : landMap,
    roughness: 0.94,
    metalness: 0,
    bumpMap: paperBump,
    bumpScale: 1.1,
  });
  return materials;
}

function disposeMaterials(materials) {
  for (const material of Object.values(materials)) material.dispose();
}

// --------------------------------------------------------------- scene build
const builtGroup = new THREE.Group();
const envGroup = new THREE.Group();
scene.add(builtGroup, envGroup);

function disposeGroup(group, materials = []) {
  const geometries = [];
  group.traverse((object) => {
    if (object.isMesh || object.isLine) {
      geometries.push(object.geometry);
      if (Array.isArray(object.material)) object.material.forEach((m) => materials.push(m));
      else if (object.material) materials.push(object.material);
    }
  });
  group.clear();
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
}

function buildSurfaceMesh(surface, materials) {
  for (const key of Object.keys(materials)) materials[key].name = key;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(surface.positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(surface.normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(surface.uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(surface.indices, 1));
  const keys = [];
  for (const group of surface.groups) if (!keys.includes(group.material)) keys.push(group.material);
  const groupMaterials = keys.map((key) => materials[key] ?? new THREE.MeshStandardMaterial({ color: '#ff00ff' }));
  geometry.clearGroups();
  for (const group of surface.groups) geometry.addGroup(group.start, group.count, keys.indexOf(group.material));
  const mesh = new THREE.Mesh(geometry, groupMaterials);
  mesh.name = surface.id;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function paperMaterial(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.95,
    metalness: 0,
    bumpMap: tex.paperBump,
    bumpScale: 0.8,
    ...extra,
  });
}

function contactShadow(width, depth, opacity = 0.85, z = 0) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity, depthWrite: false, color: '#2a241d' }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.006 + z, 0);
  mesh.renderOrder = -1;
  return mesh;
}

function addFloor(size = 160, y = 0) {
  const material = paperMaterial('#eeeae0', { roughness: 0.98 });
  state.envMaterials.push(material);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  envGroup.add(mesh);
}

function buildEnvironment() {
  if (state.preset === 'peeling-square') {
    addFloor(140, 0);
    const shadow = contactShadow(7.5, 3.0, 0.9);
    shadow.position.z = -0.35;
    shadow.position.x = 0.1;
    envGroup.add(shadow);
    // a faint distant wall so the leaning board has a depth cue
    const wallMat = paperMaterial('#efece3', { roughness: 0.99 });
    state.envMaterials.push(wallMat);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 26), wallMat);
    wall.position.set(0, 12, -16);
    wall.receiveShadow = true;
    envGroup.add(wall);
  } else if (state.preset === 'folded-image') {
    addFloor(140, 0);
    const wallMat = paperMaterial('#eeeae1', { roughness: 0.99 });
    state.envMaterials.push(wallMat);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(44, 24), wallMat);
    wall.position.set(0, 10.5, -0.06);
    wall.receiveShadow = true;
    envGroup.add(wall);
    // the two pins that hold the print to the wall
    const pinMat = new THREE.MeshStandardMaterial({ color: '#4a4640', roughness: 0.55, metalness: 0.35 });
    state.envMaterials.push(pinMat);
    for (const id of ['pin.left', 'pin.right']) {
      const anchor = state.data.anchors.find((a) => a.id === id);
      if (!anchor) continue;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.045, 18, 12), pinMat);
      head.position.set(anchor.position[0], anchor.position[1] - 0.015, anchor.position[2] + 0.03);
      head.castShadow = true;
      envGroup.add(head);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.09, 8), pinMat);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.set(anchor.position[0], anchor.position[1] - 0.015, anchor.position[2] + 0.065);
      envGroup.add(shaft);
    }
    const shadow = contactShadow(14, 4.5, 0.45);
    shadow.position.set(0, 0, 2.6);
    envGroup.add(shadow);
  } else if (state.preset === 'paper-interior') {
    addFloor(180, 0);
    // interior floor: a quiet pale surface with a soft sheen
    const floorMat = new THREE.MeshStandardMaterial({
      map: tex.floor,
      roughness: 0.34,
      metalness: 0.05,
      color: '#ffffff',
    });
    state.envMaterials.push(floorMat);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 18.6), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0.162, 0);
    floor.receiveShadow = true;
    envGroup.add(floor);
    // the pale watercolour landscape continues outside the far opening
    const backdropMat = new THREE.MeshBasicMaterial({ map: tex.landscape, fog: true, color: '#cfcac2' });
    state.envMaterials.push(backdropMat);
    const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(230, 86), backdropMat);
    backdrop.position.set(0, 12, 56);
    backdrop.rotation.y = Math.PI;
    envGroup.add(backdrop);
    // a paler sky sheet behind the backdrop keeps the opening luminous
    const skyMat = new THREE.MeshBasicMaterial({ color: '#ded9d3', fog: false });
    state.envMaterials.push(skyMat);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(500, 220), skyMat);
    sky.position.set(0, 60, 84);
    sky.rotation.y = Math.PI;
    envGroup.add(sky);
    // layered pale paper ridges beyond the far opening: real geometry, so the
    // far view has occlusion and parallax instead of only a flat backdrop
    const ridge = (z, height, colour, freq, phase) => {
      const shape = new THREE.Shape();
      const half = 110;
      shape.moveTo(-half, 0);
      for (let x = -half; x <= half; x += 2) {
        const y = height * (0.54 + 0.3 * Math.sin(x * freq + phase) + 0.16 * Math.sin(x * freq * 2.7 + phase * 1.7));
        shape.lineTo(x, y);
      }
      shape.lineTo(half, 0);
      shape.closePath();
      const material = paperMaterial(colour, { roughness: 0.98, side: THREE.DoubleSide });
      state.envMaterials.push(material);
      const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
      mesh.position.set(0, 0, z);
      mesh.receiveShadow = true;
      envGroup.add(mesh);
    };
    ridge(34, 3.0, '#c3c0b2', 0.075, 0.4);
    ridge(41, 4.6, '#b6b9ab', 0.055, 2.1);
    ridge(48, 6.4, '#aab0a3', 0.04, 4.0);
    // hanging paper sheets with circle/square drawings
    const cordMat = new THREE.MeshStandardMaterial({ color: '#332e28', roughness: 0.85 });
    state.envMaterials.push(cordMat);
    const hangIds = ['interior.hang.0', 'interior.hang.1', 'interior.hang.2'];
    hangIds.forEach((id, index) => {
      const anchor = state.data.anchors.find((a) => a.id === id);
      if (!anchor) return;
      const drop = 1.75 + index * 0.18;
      const sheetW = 1.95;
      const sheetH = 1.45;
      const topY = anchor.position[1] - drop;
      const cx = anchor.position[0];
      const cz = anchor.position[2];
      const sheetMat = new THREE.MeshStandardMaterial({
        color: '#f4eddf',
        map: tex.drawing[index % tex.drawing.length],
        roughness: 1,
        metalness: 0,
        side: THREE.DoubleSide,
      });
      state.envMaterials.push(sheetMat);
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(sheetW, sheetH, 0.012), sheetMat);
      sheet.position.set(cx, topY - sheetH / 2, cz);
      sheet.rotation.y = (index - 1) * 0.24 + 0.08;
      sheet.rotation.z = (index - 1) * 0.03;
      sheet.castShadow = true;
      sheet.receiveShadow = true;
      envGroup.add(sheet);
      for (const side of [-1, 1]) {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, drop, 6), cordMat);
        const x = cx + Math.cos(sheet.rotation.y) * side * sheetW * 0.44;
        const z = cz - Math.sin(sheet.rotation.y) * side * sheetW * 0.44;
        cord.position.set((anchor.position[0] + x) / 2, anchor.position[1] - drop / 2, (anchor.position[2] + z) / 2);
        envGroup.add(cord);
      }
    });
    // the pendant lamp
    const lampAnchor = state.data.anchors.find((a) => a.id === 'interior.lamp-mount');
    if (lampAnchor) {
      const drop = 2.3;
      const lx = lampAnchor.position[0];
      const ly = lampAnchor.position[1] - drop;
      const lz = lampAnchor.position[2];
      const brass = new THREE.MeshStandardMaterial({ color: '#b08a4f', roughness: 0.42, metalness: 0.62, side: THREE.DoubleSide });
      state.envMaterials.push(brass);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, drop, 6), cordMat);
      cord.position.set(lx, lampAnchor.position[1] - drop / 2, lz);
      envGroup.add(cord);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.3, 26, 1, true), brass);
      shade.position.set(lx, ly + 0.17, lz);
      shade.castShadow = true;
      envGroup.add(shade);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 16, 12),
        new THREE.MeshBasicMaterial({ color: '#ffe3b0' }),
      );
      bulb.position.set(lx, ly + 0.08, lz);
      envGroup.add(bulb);
      const lampLight = new THREE.PointLight('#ffd6a8', 46, 28, 2);
      lampLight.position.set(lx, ly + 0.05, lz);
      envGroup.add(lampLight);
      envLights.push(lampLight);
      const glow = new THREE.PointLight('#ffdcae', 18, 22, 2);
      glow.position.set(0.4, 2.4, lz + 3.6);
      envGroup.add(glow);
      envLights.push(glow);
    }
    const entranceSpill = new THREE.PointLight('#ffd9ae', 15, 18, 2);
    entranceSpill.position.set(0.4, 2.2, -8.6);
    envGroup.add(entranceSpill);
    envLights.push(entranceSpill);
    const farSpill = new THREE.PointLight('#ffe0bd', 22, 20, 2);
    farSpill.position.set(0.4, 2.0, 8.6);
    envGroup.add(farSpill);
    envLights.push(farSpill);
    const flapWash = new THREE.PointLight('#ffdcb2', 12, 12, 2);
    flapWash.position.set(-2.6, 3.2, 1.6);
    envGroup.add(flapWash);
    envLights.push(flapWash);
    // a low paper platform for scale and a place to read the light
    const benchMat = paperMaterial('#ece4d3', { roughness: 0.95 });
    state.envMaterials.push(benchMat);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.2, 1.8), benchMat);
    bench.position.set(-1.1, 0.27, 6.6);
    bench.rotation.y = 0.22;
    bench.castShadow = true;
    bench.receiveShadow = true;
    envGroup.add(bench);
    const scrap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.016, 1.0), paperMaterial('#e7dfcd', { roughness: 0.96 }));
    state.envMaterials.push(scrap.material);
    scrap.position.set(-1.0, 0.39, 6.65);
    scrap.rotation.y = -0.12;
    scrap.rotation.z = 0.015;
    scrap.castShadow = true;
    envGroup.add(scrap);
  }
}

// ------------------------------------------------------------------ cameras
function configureLights() {
  if (state.preset === 'paper-interior') {
    scene.fog = new THREE.Fog('#efece4', 38, 130);
    key.position.set(-18, 28, -22);
    key.intensity = 1.15;
    hemi.intensity = 0.5;
    fill.intensity = 0.22;
    bounce.intensity = 0.1;
    Object.assign(key.shadow.camera, { left: -24, right: 24, top: 28, bottom: -6, near: 1, far: 100 });
    softFill.intensity = 0.32;
    softFill.position.set(18, 9, 26);
    rimCool.intensity = 0.24;
    rimCool.position.set(-6, 8, 22);
  } else if (state.preset === 'folded-image') {
    scene.fog = new THREE.Fog('#efece4', 46, 170);
    key.position.set(-12, 18, 14);
    key.intensity = 1.85;
    hemi.intensity = 0.95;
    fill.intensity = 0.42;
    bounce.intensity = 0.12;
    Object.assign(key.shadow.camera, { left: -14, right: 14, top: 18, bottom: -4, near: 1, far: 70 });
    softFill.intensity = 0.18;
    rimCool.intensity = 0.2;
  } else {
    scene.fog = new THREE.Fog('#efece4', 46, 170);
    key.position.set(-9, 15, 13);
    key.intensity = 1.9;
    hemi.intensity = 0.95;
    fill.intensity = 0.4;
    bounce.intensity = 0.1;
    Object.assign(key.shadow.camera, { left: -12, right: 12, top: 14, bottom: -5, near: 1, far: 70 });
    softFill.intensity = 0.55;
    rimCool.intensity = 0.32;
  }
  key.shadow.camera.updateProjectionMatrix();
  key.target.position.set(0, 3, 0);
}

function applyView(name) {
  const views = VIEWS[state.preset];
  const names = Object.keys(views);
  const resolved = names.includes(name) ? name : names[0];
  const view = views[resolved];
  state.view = resolved;
  state.tour.active = false;
  state.tour.progress = 0;
  camera.position.set(...view.pos);
  camera.fov = view.fov;
  camera.updateProjectionMatrix();
  controls.target.set(...view.target);
  camera.lookAt(controls.target);
  controls.update();
  refreshViewButtons();
  $('travel').value = 0;
  $('travel-v').textContent = '0.00';
}

function buildTour() {
  const spec = TOURS[state.preset];
  if (!spec) return null;
  const positionCurve = new THREE.CatmullRomCurve3(spec.positions.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.35);
  const targetCurve = new THREE.CatmullRomCurve3(spec.targets.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.35);
  return { ...spec, positionCurve, targetCurve };
}

function applyTourProgress(progress) {
  const data = state.tourData;
  if (!data) return;
  const p = clamp(progress, 0, 1);
  state.tour.progress = p;
  const position = data.positionCurve.getPointAt(p);
  const target = data.targetCurve.getPointAt(p);
  camera.position.copy(position);
  camera.fov = data.fov;
  camera.updateProjectionMatrix();
  controls.target.copy(target);
  camera.lookAt(target);
  controls.update();
  $('travel').value = p.toFixed(3);
  $('travel-v').textContent = p.toFixed(2);
}

function startTour(direction) {
  if (!state.tourData) return;
  state.tour.active = true;
  state.tour.direction = direction;
  if (direction > 0 && state.tour.progress >= 0.999) state.tour.progress = 0;
  if (direction < 0 && state.tour.progress <= 0.001) state.tour.progress = 1;
  state.tour.startedAt = performance.now();
  state.tour.startProgress = state.tour.progress;
  applyTourProgress(state.tour.progress);
}

function stopTour() {
  state.tour.active = false;
}

// -------------------------------------------------------------- rebuild/paint
let rebuildPending = false;
function requestRebuild() {
  if (rebuildPending) return;
  rebuildPending = true;
  requestAnimationFrame(() => {
    rebuildPending = false;
    rebuild();
  });
}

function clearBuilt() {
  for (const mesh of state.meshes) {
    builtGroup.remove(mesh);
    mesh.geometry.dispose();
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of list) material.dispose();
  }
  state.meshes.length = 0;
  for (const material of Object.values(state.materials)) material.dispose();
  state.materials = {};
}

function clearEnvironment() {
  envGroup.traverse((object) => {
    if (object.isMesh || object.isLine) {
      object.geometry.dispose();
      const list = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of list) if (material) material.dispose();
    }
  });
  envGroup.clear();
  for (const light of envLights.splice(0)) if (light.parent) light.parent.remove(light);
  state.envMaterials.length = 0;
}

function rebuild() {
  const t0 = performance.now();
  let data;
  try {
    data = generateFold(currentParams({ check: 'basic' }));
    state.errors.length = 0;
    $('error').textContent = '';
  } catch (error) {
    state.errors.push(error.message);
    $('error').textContent = '生成失败: ' + error.message;
    return;
  }
  clearBuilt();
  state.materials = buildMaterials();
  if (state.debugMaterials) {
    const palette = { 'ink-front': '#ff2020', 'print-test': '#2020ff', 'print-landscape': '#20a020', 'print-back': '#ff20ff', 'paper-front': '#d0d0d0', 'paper-back': '#909090', 'paper-interior': '#00ffff', 'paper-edge': '#ffff00' };
    for (const [key, material] of Object.entries(state.materials)) {
      material.map = null;
      material.color.set(palette[key] ?? '#ff00ff');
      material.needsUpdate = true;
    }
  }
  state.data = data;
  for (const surface of data.surfaces) {
    const mesh = buildSurfaceMesh(surface, state.materials);
    builtGroup.add(mesh);
    state.meshes.push(mesh);
  }
  clearEnvironment();
  buildEnvironment();
  configureLights();
  state.tourData = buildTour();
  renderer.shadowMap.needsUpdate = true;
  state.buildMs = performance.now() - t0;
  applyView(state.view);
  renderer.render(scene, camera);
  updateStats();
  updateConfig();
}

// -------------------------------------------------------------------- stats
function updateStats(extra = '') {
  const data = state.data;
  if (!data) return;
  const info = renderer.info;
  const surfaces = data.stats.surfaces.map((s) => `${s.id}: ${s.triangles.toLocaleString()} tri`).join(' · ');
  $('stats').textContent =
    `preset ${data.preset} · ${data.stats.quality} · build ${state.buildMs.toFixed(0)} ms${extra}\n` +
    `vertices ${data.stats.vertices.toLocaleString()} · triangles ${data.stats.triangles.toLocaleString()} / ${data.stats.triangleLimit.toLocaleString()}\n` +
    surfaces + '\n' +
    `boundary loops ${data.stats.boundaryLoops} · boundary length ${data.stats.boundaryLength.toFixed(2)} m\n` +
    `draw calls ${info.render.calls} · geometries ${info.memory.geometries} · textures ${info.memory.textures}\n` +
    `bounds y ${data.bounds.min[1].toFixed(2)}…${data.bounds.max[1].toFixed(2)} m`;
}

function updateConfig() {
  const data = state.data;
  if (!data) return;
  $('config').value = JSON.stringify({
    version: data.version,
    preset: state.preset,
    seed: state.seed,
    quality: state.quality,
    print: state.print,
    params: data.params,
    view: state.view,
    camera: { position: camera.position.toArray().map((v) => +v.toFixed(3)), target: controls.target.toArray().map((v) => +v.toFixed(3)), fov: camera.fov },
    tour: { duration: state.tourData?.duration ?? null, progress: +state.tour.progress.toFixed(3) },
    stats: { vertices: data.stats.vertices, triangles: data.stats.triangles, boundaryLoops: data.stats.boundaryLoops, boundaryLength: +data.stats.boundaryLength.toFixed(3) },
  }, null, 2);
}

async function geometryCheck() {
  $('check').textContent = 'running full geometry check…';
  await new Promise((resolve) => setTimeout(resolve, 30));
  try {
    const data = generateFold(currentParams({ check: 'full' }));
    const lines = [];
    lines.push(`kernel ${data.version} · preset ${data.preset} · ${data.stats.triangles.toLocaleString()} tri`);
    let hits = 0;
    for (const surface of data.stats.checks.surfaces) {
      const si = surface.selfIntersection;
      hits += si.hits;
      lines.push(
        `${surface.id}: degenerate ${surface.degenerateTriangles} · boundaryEdges ${surface.boundaryEdges} · ` +
          `nonManifold ${surface.nonManifoldEdges} · inconsistent ${surface.inconsistentEdges} · ` +
          `selfX ${si.hits}/${si.candidatePairs} pairs`,
      );
    }
    lines.push(`all closed shells watertight: ${data.stats.checks.surfaces.every((s) => s.boundaryEdges === 0 && s.nonManifoldEdges === 0 && s.inconsistentEdges === 0)}`);
    lines.push(`sampled self-intersections: ${hits}`);
    $('check').textContent = lines.join('\n');
    state.fullCheck = data.stats.checks;
  } catch (error) {
    $('check').textContent = 'check failed: ' + error.message;
  }
}

// ------------------------------------------------------------------ clearance
function pointTriangleDistanceSq(p, a, b, c) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const d1 = ab[0] * ap[0] + ab[1] * ap[1] + ab[2] * ap[2];
  const d2 = ac[0] * ap[0] + ac[1] * ap[1] + ac[2] * ap[2];
  if (d1 <= 0 && d2 <= 0) return ap[0] * ap[0] + ap[1] * ap[1] + ap[2] * ap[2];
  const bp = [p[0] - b[0], p[1] - b[1], p[2] - b[2]];
  const d3 = ab[0] * bp[0] + ab[1] * bp[1] + ab[2] * bp[2];
  const d4 = ac[0] * bp[0] + ac[1] * bp[1] + ac[2] * bp[2];
  if (d3 >= 0 && d4 <= d3) return bp[0] * bp[0] + bp[1] * bp[1] + bp[2] * bp[2];
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const q = [a[0] + ab[0] * v, a[1] + ab[1] * v, a[2] + ab[2] * v];
    return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  }
  const cp = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
  const d5 = ab[0] * cp[0] + ab[1] * cp[1] + ab[2] * cp[2];
  const d6 = ac[0] * cp[0] + ac[1] * cp[1] + ac[2] * cp[2];
  if (d6 >= 0 && d5 <= d6) return cp[0] * cp[0] + cp[1] * cp[1] + cp[2] * cp[2];
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const q = [a[0] + ac[0] * w, a[1] + ac[1] * w, a[2] + ac[2] * w];
    return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    const q = [b[0] + (c[0] - b[0]) * w, b[1] + (c[1] - b[1]) * w, b[2] + (c[2] - b[2]) * w];
    return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  }
  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  const q = [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w];
  return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
}

function clearanceOfPoint(p, stride = 5) {
  let best = Infinity;
  for (const surface of state.data.surfaces) {
    const { positions, indices } = surface;
    for (let t = 0; t < indices.length; t += 3 * stride) {
      const a = indices[t] * 3;
      const b = indices[t + 1] * 3;
      const c = indices[t + 2] * 3;
      const d = pointTriangleDistanceSq(
        p,
        [positions[a], positions[a + 1], positions[a + 2]],
        [positions[b], positions[b + 1], positions[b + 2]],
        [positions[c], positions[c + 1], positions[c + 2]],
      );
      if (d < best) best = d;
    }
  }
  return Math.sqrt(best);
}

function cameraPathClearance(samples = 96) {
  if (!state.tourData) return null;
  const points = [];
  let min = Infinity;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const position = state.tourData.positionCurve.getPointAt(t);
    const clearance = clearanceOfPoint(position.toArray(), 5);
    points.push({ t: +t.toFixed(3), position: position.toArray().map((v) => +v.toFixed(3)), clearance: +clearance.toFixed(3) });
    if (clearance < min) min = clearance;
  }
  return { min: +min.toFixed(3), samples: points };
}

// ----------------------------------------------------------------------- UI
function labelFor(key) {
  return PARAM_LABELS[key] ?? key;
}

function buildParamControls() {
  const container = $('params');
  container.querySelectorAll('label').forEach((el) => el.remove());
  const active = PRESETS[state.preset].active;
  for (const key of active) {
    const domain = DOMAINS[key];
    const value = state.params[key] ?? PRESETS[state.preset].params[key] ?? 0;
    const label = document.createElement('label');
    const step = domain.max - domain.min <= 2 ? 0.01 : 0.01;
    label.innerHTML =
      `<span>${labelFor(key)}</span>` +
      `<input type="range" data-param="${key}" min="${domain.min}" max="${domain.max}" step="${step}" value="${value}">` +
      `<output data-out="${key}">${Number(value).toFixed(2)}</output>`;
    container.appendChild(label);
    const input = label.querySelector('input');
    const out = label.querySelector('output');
    out.textContent = Number(input.value).toFixed(2);
    input.addEventListener('input', () => {
      const next = Number(input.value);
      state.params[key] = next;
      out.textContent = next.toFixed(2);
      requestRebuild();
    });
  }
  const inactive = Object.keys(PARAM_LABELS).filter((key) => !active.includes(key));
  const note = document.createElement('p');
  note.className = 'hint';
  note.textContent = inactive.length ? `此预设不使用的参数: ${inactive.join(', ')}` : '';
  container.appendChild(note);
}

function refreshPresetSelect() {
  const select = $('preset');
  select.innerHTML = '';
  for (const key of PRESET_KEYS) {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = PRESETS[key].label;
    if (key === state.preset) option.selected = true;
    select.appendChild(option);
  }
}

function refreshViewButtons() {
  const container = $('views');
  container.innerHTML = '';
  for (const name of Object.keys(VIEWS[state.preset])) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.setAttribute('aria-pressed', String(name === state.view));
    button.addEventListener('click', () => applyView(name));
    container.appendChild(button);
  }
}

function setPreset(preset) {
  if (!PRESETS[preset]) return;
  state.preset = preset;
  state.params = {};
  state.view = 'far';
  state.tour.active = false;
  state.tour.progress = 0;
  $('preset').value = preset;
  buildParamControls();
  refreshViewButtons();
  rebuild();
}

function bindUI() {
  refreshPresetSelect();
  $('seed').value = String(state.seed);
  $('preset').addEventListener('change', (event) => setPreset(event.target.value));
  $('quality').addEventListener('change', (event) => {
    state.quality = event.target.value;
    requestRebuild();
  });
  $('seed').addEventListener('change', (event) => {
    const value = Number(event.target.value);
    if (!Number.isFinite(value) || value < 0 || value > 4294967295) return;
    state.seed = Math.floor(value);
    requestRebuild();
  });
  $('print').addEventListener('change', (event) => {
    state.print = event.target.value;
    requestRebuild();
  });
  $('tour-enter').addEventListener('click', () => startTour(1));
  $('tour-exit').addEventListener('click', () => startTour(-1));
  $('tour-stop').addEventListener('click', () => stopTour());
  $('travel').addEventListener('input', (event) => {
    stopTour();
    applyTourProgress(Number(event.target.value));
  });
  $('export').addEventListener('click', () => {
    const config = $('config');
    config.style.display = 'block';
    config.select();
    updateConfig();
  });
  $('check-basic').addEventListener('click', () => {
    updateStats(' · basic checks only');
    $('check').textContent = 'basic: no degenerate triangles / closed shells / consistent winding are recorded in stats above. Press “geometry check” for the full pass.';
  });
  $('check-full').addEventListener('click', () => geometryCheck());
  $('toggle-ui').addEventListener('click', () => document.body.classList.toggle('ui-hidden'));
  controls.addEventListener('start', () => {
    stopTour();
  });
  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    if (event.key === 'e') startTour(1);
    else if (event.key === 'x') startTour(-1);
    else if (event.code === 'Space') {
      event.preventDefault();
      stopTour();
    }
  });
}

// ---------------------------------------------------------------- main loop
function resize() {
  const width = stage.clientWidth || window.innerWidth;
  const height = stage.clientHeight || window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

let lastTime = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (state.tour.active) {
    const duration = state.tourData?.duration ?? 16;
    const elapsed = (now - (state.tour.startedAt ?? now)) / 1000;
    let progress = state.tour.startProgress + (elapsed / duration) * state.tour.direction;
    if (progress >= 1) {
      progress = 1;
      state.tour.active = false;
    } else if (progress <= 0) {
      progress = 0;
      state.tour.active = false;
    }
    applyTourProgress(progress);
  }
  controls.update();
  renderer.render(scene, camera);
}

// ------------------------------------------------------------------- public
function snapshot() {
  const data = state.data;
  return {
    ready: true,
    version: KERNEL_VERSION,
    preset: state.preset,
    quality: state.quality,
    seed: state.seed,
    print: state.print,
    view: state.view,
    params: data ? data.params : null,
    camera: {
      position: camera.position.toArray().map((v) => +v.toFixed(4)),
      target: controls.target.toArray().map((v) => +v.toFixed(4)),
      fov: camera.fov,
    },
    tour: { active: state.tour.active, progress: +state.tour.progress.toFixed(4), duration: state.tourData?.duration ?? null },
    stats: data
      ? {
          vertices: data.stats.vertices,
          triangles: data.stats.triangles,
          boundaryLoops: data.stats.boundaryLoops,
          boundaryLength: +data.stats.boundaryLength.toFixed(3),
          grid: data.stats.grid,
          surfaces: data.stats.surfaces.map((s) => ({ id: s.id, triangles: s.triangles, keptCells: s.keptCells, removedCells: s.removedCells, boundaryLoops: s.boundaryLoops })),
          buildMs: +state.buildMs.toFixed(1),
        }
      : null,
    bounds: data ? data.bounds : null,
    anchors: data ? data.anchors : null,
    render: {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
    },
    errors: [...state.errors],
  };
}

function api() {
  return {
    versions: { kernel: KERNEL_VERSION },
    presets: PRESET_KEYS.map((key) => ({ key, label: PRESETS[key].label, active: PRESETS[key].active, defaults: PRESETS[key].params })),
    setPreset,
    setQuality(quality) {
      if (!['low', 'medium', 'high'].includes(quality)) throw new Error('quality');
      state.quality = quality;
      $('quality').value = quality;
      rebuild();
    },
    setSeed(seed) {
      state.seed = seed >>> 0;
      $('seed').value = String(state.seed);
      rebuild();
    },
    setParam(key, value) {
      if (!DOMAINS[key]) throw new Error('unknown param ' + key);
      state.params[key] = Number(value);
      const input = document.querySelector(`#params input[data-param="${key}"]`);
      if (input) {
        input.value = String(value);
        const out = input.parentElement.querySelector('output');
        if (out) out.textContent = Number(value).toFixed(2);
      }
      rebuild();
    },
    resetParams() {
      state.params = {};
      buildParamControls();
      rebuild();
    },
    setPrint(kind) {
      if (!['auto', 'test', 'landscape', 'plain'].includes(kind)) throw new Error('print kind');
      state.print = kind;
      $('print').value = kind;
      rebuild();
    },
    views() {
      return Object.keys(VIEWS[state.preset]);
    },
    setView(name) {
      applyView(name);
    },
    startTour(direction = 1) {
      startTour(direction >= 0 ? 1 : -1);
    },
    stopTour,
    setTourProgress(progress) {
      stopTour();
      applyTourProgress(progress);
    },
    snapshot,
    cameraPathClearance,
    geometryCheck,
    async geometryCheckSync() {
      await geometryCheck();
      return state.fullCheck ?? null;
    },
    exportConfig() {
      updateConfig();
      return $('config').value;
    },
    setUI(visible) {
      document.body.classList.toggle('ui-hidden', !visible);
    },
  };
}
// --------------------------------------------------------------------- boot
function readUrlOptions() {
  const query = new URLSearchParams(location.search);
  if (query.has('preset') && PRESETS[query.get('preset')]) state.preset = query.get('preset');
  if (query.has('quality') && ['low', 'medium', 'high'].includes(query.get('quality'))) state.quality = query.get('quality');
  if (query.has('seed')) {
    const seed = Number(query.get('seed'));
    if (Number.isFinite(seed) && seed >= 0 && seed <= 4294967295) state.seed = Math.floor(seed);
  }
  if (query.has('print') && ['auto', 'test', 'landscape', 'plain'].includes(query.get('print'))) state.print = query.get('print');
  if (query.get('ui') === '0') document.body.classList.add('ui-hidden');
}

readUrlOptions();
if (new URLSearchParams(location.search).has('debugmat')) {
  state.debugMaterials = true;
}
resize();
bindUI();
$('version').textContent = KERNEL_VERSION;
$('preset').value = state.preset;
$('quality').value = state.quality;
$('print').value = state.print;
buildParamControls();
refreshViewButtons();
rebuild();
window.g04fold = api();
requestAnimationFrame(frame);
requestAnimationFrame(() => {
  window.g04fold.ready = true;
});
