import * as THREE from '../../../exhibition/vendor/three.module.js';
import { createSlice } from './slice-nav.js';

// #grey section, running: one water level, two walls with a single gap, one
// folded plate lodged in that gap and two braces landing on the wall feet.
// Walking the channel out and back must show the same plate and the same braces.

const slice = createSlice({
  points: [
    [18, 1.95, 0],
    [7, 1.9, .3],
    [0, 1.85, 0],
    [-7, 1.9, -.3],
    [-18, 1.95, 0],
  ],
  lookAt: (p, ahead) => {
    if (p < .35) return new THREE.Vector3(0, 3.6, 0);
    if (p < .68) return new THREE.Vector3(-4, 3.2, 0);
    return new THREE.Vector3(0, 3.8, 0);
  },
  fog: {color: '#b9c3c0', near: 22, far: 90},
  background: '#b9c3c0',
  speed: .06,
});

const scene = slice.scene;
scene.fog.near = 20;
scene.fog.far = 82;

scene.add(new THREE.HemisphereLight('#e9efef', '#5a6260', 1.6));
const fill = new THREE.DirectionalLight('#dfe7e4', .9);
fill.position.set(6, 9, 16);
scene.add(fill);
const sun = new THREE.DirectionalLight('#fff0d6', 2.35);
sun.position.set(-16, 22, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -30, right: 30, top: 24, bottom: -18, near: 1, far: 80});
sun.shadow.bias = -.0007;
scene.add(sun);

const WATER = 0;
const water = new THREE.Mesh(new THREE.PlaneGeometry(90, 60, 1, 1), new THREE.MeshPhysicalMaterial({
  color: '#6f8f8d', roughness: .3, metalness: .16, transparent: true, opacity: .82, depthWrite: false,
}));
water.rotation.x = -Math.PI / 2;
water.position.y = WATER;
water.receiveShadow = true;
water.renderOrder = 2;
scene.add(water);

// Waterline marks so the surface reads as moving water and not a floor.
const lineMaterial = new THREE.LineBasicMaterial({color: '#dfe6dc', transparent: true, opacity: .35});
for (let i = 0; i < 22; i++) {
  const z = (i / 21 - .5) * 26;
  const points = [];
  for (let j = 0; j <= 12; j++) points.push(new THREE.Vector3(-40 + j * 6.6, WATER + .01, z + Math.sin(j * .7 + i) * .18));
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), lineMaterial));
}

// Two walls, offset, leaving one narrow gap on the axis.
const wallMaterial = new THREE.MeshStandardMaterial({color: '#8b8f88', roughness: .92});
const wallEdge = new THREE.LineBasicMaterial({color: '#d9d2be', transparent: true, opacity: .5});
function wall(x, z, width, depth) {
  const height = 7.2;
  const block = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMaterial);
  block.position.set(x, WATER + height / 2 - .4, z);
  block.castShadow = block.receiveShadow = true;
  scene.add(block);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(block.geometry), wallEdge);
  edge.position.copy(block.position);
  scene.add(edge);
  return block;
}
// upper-left and lower-right wall runs; their ends form the gap at x 0
wall(9.2, 7.6, 20, 3.2);
wall(-9.2, -7.6, 20, 3.2);
// short returns that pinch the channel to the gap
wall(2.4, 4.4, 1.2, 5.6);
wall(-2.4, -4.4, 1.2, 5.6);

// The folded plate: five faces, lodged across the gap, one wing tipping down.
const fold = new THREE.Group();
fold.position.set(0, WATER + 5.0, 0);
fold.rotation.set(.02, -.18, .06);
scene.add(fold);
const plateMaterial = new THREE.MeshStandardMaterial({
  color: '#c9bda2', roughness: .9, side: THREE.DoubleSide, flatShading: true,
});
const panel = (width, depth, x, y, z, rx, ry, rz) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, .16, depth), plateMaterial);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = mesh.receiveShadow = true;
  fold.add(mesh);
  return mesh;
};
panel(5.6, 3.0, -2.6, .1, 0, .06, .16, .12);
panel(5.6, 3.0, 2.7, -.35, 0, -.08, -.2, -.14);
panel(3.0, 2.6, 0, .55, 0, .3, 0, 0);
panel(2.2, 2.4, 5.4, -.9, 0, -.2, -.5, -.2);
panel(2.0, 2.2, -5.2, -.55, 0, .14, .45, .16);

// Two braces: one to each wall foot, so the plate is held by the old structure.
const braceMaterial = new THREE.MeshStandardMaterial({color: '#6f6a58', roughness: .95});
function brace(from, to, radius = .11) {
  const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to);
  const mid = start.clone().add(end).multiplyScalar(.5);
  const length = start.distanceTo(end);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 7), braceMaterial);
  bar.position.copy(mid);
  bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
  bar.castShadow = true;
  scene.add(bar);
  return bar;
}
const braceA = brace([2.4, WATER + 4.2, 0], [2.4, WATER + .2, 5.65]);
const braceB = brace([-2.4, WATER + 4.2, 0], [-2.4, WATER + .2, -5.65]);
const braceC = brace([4.6, WATER + 3.4, 0], [5.2, WATER + .2, 5.65]);

// Woods pass: a structure is grown out of the gap rather than placed in it.
// Every element lands on an existing member: plates burst from the wall ends,
// cables tie the tips back to the wall feet, and the craft hangs off the plate.
const steel = new THREE.MeshStandardMaterial({color: '#b9b4a2', roughness: .82, metalness: .12, side: THREE.DoubleSide, flatShading: true});
const frameSteel = new THREE.MeshStandardMaterial({color: '#3e4442', roughness: .9});
const cableMaterial = new THREE.LineBasicMaterial({color: '#2f3433', transparent: true, opacity: .85});

function shard(x, y, z, w, h, rx, ry, rz) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, .12, h), steel);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  scene.add(mesh);
  return mesh;
}
const growth = [
  shard(1.2, WATER + 4.6, 1.1, 3.6, 2.2, .38, .5, .22),
  shard(-1.4, WATER + 4.2, -1.3, 3.2, 2.0, -.34, -.6, -.18),
  shard(.6, WATER + 5.5, -.6, 2.6, 1.6, .62, .2, .35),
  shard(-2.2, WATER + 3.4, 1.9, 2.4, 1.5, .2, .9, -.4),
  shard(2.4, WATER + 3.0, -1.7, 2.2, 1.4, -.5, .4, .28),
  shard(0, WATER + 2.4, 2.2, 1.8, 1.2, .5, -.3, -.2),
];

// Cables from the new tips back to the old wall feet: tension, not decoration.
function cable(a, b) {
  const points = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), cableMaterial));
}
cable([4.0, WATER + 5.4, 1.2], [6.4, WATER + .2, 5.6]);
cable([-3.8, WATER + 5.0, -1.1], [-6.4, WATER + .2, -5.6]);
cable([0.6, WATER + 6.1, -0.4], [2.4, WATER + .2, 5.6]);
cable([-2.4, WATER + 4.0, 2.1], [-4.4, WATER + .2, 5.6]);

// The craft: a braced frame, a cabin and a ring, hanging under the plate.
const craft = new THREE.Group();
craft.position.set(-1.2, WATER + 2.15, 1.6);
craft.scale.setScalar(1.35);
craft.rotation.set(.16, .7, .1);
scene.add(craft);
const cabin = new THREE.Mesh(new THREE.CylinderGeometry(.62, .48, 1.5, 12, 1, false), steel);
cabin.rotation.z = Math.PI / 2;
cabin.castShadow = true;
craft.add(cabin);
const cockpit = new THREE.Mesh(new THREE.SphereGeometry(.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * .62), steel);
cockpit.position.x = .95;
cockpit.castShadow = true;
craft.add(cockpit);
for (const [len, angle] of [[2.6, .36], [2.2, -.5], [1.8, 1.2]]) {
  const strut = new THREE.Mesh(new THREE.BoxGeometry(len, .08, .08), frameSteel);
  strut.position.set(-.2, Math.sin(angle) * .6, Math.cos(angle) * .6);
  strut.rotation.set(0, angle, .18);
  craft.add(strut);
}
const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, .045, 8, 28), frameSteel);
ring.rotation.set(Math.PI / 2, .2, 0);
ring.position.set(-.9, .3, 0);
craft.add(ring);
const tether = new THREE.Line(
  new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, .6, 0), new THREE.Vector3(.4, 2.6, .2)]),
  cableMaterial
);
craft.add(tether);

// A far landing so the exit is a place, not a cut.
const landing = new THREE.Mesh(new THREE.BoxGeometry(8, .4, 12), new THREE.MeshStandardMaterial({color: '#9c937c', roughness: .95}));
landing.position.set(-22, WATER + .1, 0);
landing.receiveShadow = true;
scene.add(landing);

function hover(now) {
  const t = now / 1000;
  craft.position.y = WATER + 2.15 + Math.sin(t * .6) * .09;
  craft.rotation.y = .7 + Math.sin(t * .23) * .12;
  requestAnimationFrame(hover);
}
requestAnimationFrame(hover);

window.greySlice = {
  get progress() { return slice.progress; },
  get camera() { return slice.camera.position.toArray(); },
  plate: [0, WATER + 5, 0],
  braces: [braceA.position.toArray(), braceB.position.toArray(), braceC.position.toArray()],
};
