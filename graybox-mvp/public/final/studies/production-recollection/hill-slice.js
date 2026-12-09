import * as THREE from '../../../exhibition/vendor/three.module.js';
import { createSlice } from './slice-nav.js';
import { createWoods, createCraft } from './woods.js';

// #hill section, running: the cave mouth, the seep water, the shallow basin and
// the shore platform share one terrain function. The camera walks the bank from
// the open water up to the cave mouth and back.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const sstep = (t) => smooth(t);

function hill(x, z) {
  const rise = 6.4 * sstep((-x - 2) / 17);
  const shoulder = 1.0 * sstep(1 - Math.abs(x + 8) / 5) * sstep(1 - Math.abs(z - 5) / 6);
  const basin = -1.5 * sstep(1 - Math.abs(x - 4) / 7) * sstep(1 - Math.abs(z) / 6);
  const ripple = .18 * Math.sin(x * .55 + z * .35) * sstep((-x + 2) / 12);
  return rise + shoulder + basin + ripple;
}

const WATER = -0.42;
const slice = createSlice({
  points: [
    [16, hill(16, 12) + 3.0, 12],
    [6, hill(6, 8) + 2.1, 8],
    [0, hill(0, 3.5) + 1.8, 3.5],
    [-7.5, hill(-7.5, 3.8) + 1.75, 3.8],
    [-15, hill(-15, 2.6) + 1.7, 2.6],
  ],
  lookAt: (p, ahead) => {
    if (p < .34) return new THREE.Vector3(-17, hill(-19, 0) + .6, 0);
    if (p < .74) return new THREE.Vector3(-14, hill(-14, 1.5) + 1.1, 1.2);
    return new THREE.Vector3(-21, hill(-19, 0) + 1.2, 0);
  },
  fog: {color: '#c8d2cc', near: 26, far: 110},
  background: '#c8d2cc',
  speed: .075,
});

const scene = slice.scene;
scene.fog.near = 24;
scene.fog.far = 96;

scene.add(new THREE.HemisphereLight('#eaf0e6', '#6f6a55', 1.25));
const sun = new THREE.DirectionalLight('#ffe9c8', 2.2);
sun.position.set(-18, 26, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -34, right: 34, top: 30, bottom: -22, near: 1, far: 90});
sun.shadow.bias = -.0007;
scene.add(sun);

const terrainMaterial = new THREE.MeshStandardMaterial({color: '#8f9a76', roughness: .96, vertexColors: true});
const size = 96, segments = 150;
const ground = new THREE.PlaneGeometry(size, size * .92, segments, segments);
ground.rotateX(-Math.PI / 2);
const position = ground.attributes.position;
const colors = [];
for (let i = 0; i < position.count; i++) {
  const x = position.getX(i), z = position.getZ(i);
  const y = hill(x, z);
  position.setY(i, y);
  const wet = sstep((WATER + .16 - y) / .3);
  const base = new THREE.Color('#8d9670').lerp(new THREE.Color('#6e7a5c'), sstep((y - 2) / 5));
  const shore = new THREE.Color('#a89c78');
  const color = base.lerp(shore, sstep((1.2 - Math.abs(x - 4)) / 5) * .5).lerp(new THREE.Color('#5c6f66'), wet * .8);
  colors.push(color.r, color.g, color.b);
}
ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
ground.computeVertexNormals();
const terrain = new THREE.Mesh(ground, terrainMaterial);
terrain.receiveShadow = true;
scene.add(terrain);

// Shallow basin: one water plane clipped to the low ground by the terrain.
const water = new THREE.Mesh(new THREE.PlaneGeometry(34, 26), new THREE.MeshPhysicalMaterial({
  color: '#6f9b96', roughness: .34, metalness: .12, transparent: true, opacity: .72, depthWrite: false,
}));
water.rotation.x = -Math.PI / 2;
water.position.set(4, WATER, 0);
water.renderOrder = 2;
scene.add(water);

// The cave: a dark recess cut into the slope, ringed by a rock band.
const caveY = hill(-19, 0) + 1.55;
const cave = new THREE.Mesh(
  new THREE.CylinderGeometry(2.1, 2.5, 5.4, 26, 1, true, Math.PI * .02, Math.PI * 1.07),
  new THREE.MeshStandardMaterial({color: '#3b4140', roughness: 1, side: THREE.DoubleSide})
);
cave.rotation.z = Math.PI / 2;
cave.rotation.x = Math.PI;
cave.position.set(-20.2, caveY, 0);
scene.add(cave);
const caveMouth = new THREE.Mesh(new THREE.CircleGeometry(2.05, 30), new THREE.MeshBasicMaterial({color: '#1a201f'}));
caveMouth.position.set(-18.4, caveY, 0);
caveMouth.rotation.y = Math.PI / 2;
scene.add(caveMouth);

const bandMaterial = new THREE.MeshStandardMaterial({color: '#6b6252', roughness: .95, flatShading: true});
for (let i = 0; i < 9; i++) {
  const angle = Math.PI * (0.12 + 0.76 * (i / 8));
  const block = new THREE.Mesh(new THREE.BoxGeometry(1.1, .8, 1.0), bandMaterial);
  block.position.set(-18.0 + Math.cos(angle) * .35, caveY + Math.sin(angle) * 2.45, Math.cos(angle) * 0 + Math.sin(angle) * 0 + (Math.cos(angle) - 1) * 0);
  block.position.z = Math.cos(angle) * 2.45;
  block.position.y = caveY + Math.sin(angle) * 2.45 - 1.1;
  block.rotation.set(angle, .3, 0);
  block.castShadow = true;
  scene.add(block);
}

// Seep: the water leaves the mouth and runs down the same terrain to the basin.
const seepPoints = [];
for (let i = 0; i <= 40; i++) {
  const x = -18 + (i / 40) * 20;
  seepPoints.push(new THREE.Vector3(x, hill(x, 0) + .03, Math.sin(i * .16) * .5));
}
const seep = new THREE.Mesh(
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seepPoints), 60, .09, 5, false),
  new THREE.MeshPhysicalMaterial({color: '#9fc4bc', roughness: .16, metalness: .25, transparent: true, opacity: .85})
);
scene.add(seep);

// Shore platform from the shoulder toward the water, on four posts.
const deckY = hill(-7.5, 6) + 1.05;
const deck = new THREE.Mesh(new THREE.BoxGeometry(11, .22, 3.2),
  new THREE.MeshStandardMaterial({color: '#9b8a67', roughness: .9}));
deck.position.set(-8, deckY, 6);
deck.castShadow = deck.receiveShadow = true;
scene.add(deck);
for (const [dx, dz] of [[-4.8, -1.2], [4.8, -1.2], [-4.8, 1.2], [4.8, 1.2]]) {
  const px = -8 + dx, pz = 6 + dz;
  const height = deckY - hill(px, pz);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.13, .16, height, 8),
    new THREE.MeshStandardMaterial({color: '#6f6350', roughness: .95}));
  post.position.set(px, hill(px, pz) + height / 2, pz);
  post.castShadow = true;
  scene.add(post);
}

// Boulders at the dry foot, pebbles at the water line.
const rockMaterial = new THREE.MeshStandardMaterial({color: '#7d7b6c', roughness: .98, flatShading: true});
const random = (() => { let seed = 91; return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296; })();
for (let i = 0; i < 9; i++) {
  const x = -5 + random() * 5.5, z = (random() - .5) * 9;
  const r = .42 + random() * .95;
  const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), rockMaterial);
  rock.position.set(x, hill(x, z) + r * .55, z);
  rock.rotation.set(random() * 3, random() * 3, random() * 3);
  rock.castShadow = rock.receiveShadow = true;
  scene.add(rock);
}
for (let i = 0; i < 26; i++) {
  const x = .5 + random() * 5.5, z = (random() - .5) * 11;
  const r = .07 + random() * .16;
  const pebble = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), rockMaterial);
  pebble.position.set(x, Math.max(hill(x, z), WATER) + r * .5, z);
  scene.add(pebble);
}

// Woods pass on the hill: the growth starts at the rock band and only braces
// back onto the slope foot; the craft is pushed half out of the mouth.
const woods = createWoods({
  seed: 43,
  budget: 10,
  scale: 1.1,
  anchors: [
    {p: [-18.2, caveY + 1.9, 1.1], n: [.7, .5, -.2]},
    {p: [-17.9, caveY + .6, -1.2], n: [.8, .1, .3]},
    {p: [-18.6, caveY + 2.6, -.3], n: [.4, .8, .1]},
  ],
  feet: [
    [-16.2, hill(-16.2, 1.4) + .2, 1.4],
    [-16.8, hill(-16.8, -.8) + .2, -.8],
    [-15.4, hill(-15.4, .4) + .2, .4],
    [-17.2, hill(-17.2, 1.8) + .2, 1.8],
  ],
});
scene.add(woods.group);

const caveCraft = createCraft({scale: 1.0, seed: 9});
caveCraft.group.position.set(-17.1, caveY - .55, .6);
caveCraft.group.rotation.set(.1, 1.1, .12);
scene.add(caveCraft.group);

let hoverT = 0;
function hover(now) {
  const t = now / 1000;
  hoverT = t;
  woods.update(t);
  caveCraft.group.position.y = caveY - .55 + Math.sin(t * .5) * .06;
  caveCraft.group.rotation.y = 1.1 + Math.sin(t * .19) * .1;
  requestAnimationFrame(hover);
}
requestAnimationFrame(hover);

window.hillSlice = {
  get progress() { return slice.progress; },
  get camera() { return slice.camera.position.toArray(); },
  hill, cave: [-20.2, caveY, 0], water: WATER, deckY,
  woodsCount: woods.group.children.length, craft: caveCraft.group.position.toArray(),
};
