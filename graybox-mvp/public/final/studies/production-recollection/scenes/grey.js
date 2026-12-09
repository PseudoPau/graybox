// Scene script: greySlice. Geometry, path and stops only; the stage, the
// input rig and the frame loop come from core/.
import * as THREE from '../../../../exhibition/vendor/three.module.js';
import { createWoods, createCraft } from '../woods.js';

// #grey section, running: one water level, two walls with a single gap, one
// folded plate lodged in that gap and two braces landing on the wall feet.
// Walking the channel out and back must show the same plate and the same braces.



function build(stage) {
  const {THREE, scene} = stage;
  scene.fog.near = 20;
  scene.fog.far = 82;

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

  // Woods pass: the growth module builds only from anchors that already exist —
  // the two wall ends and the folded plate — and every plate falls back onto a
  // wall foot with one strut and one cable.
  const woods = createWoods({
    seed: 21,
    budget: 14,
    scale: 1.5,
    anchors: [
      {p: [3.2, WATER + 6.4, 4.6], n: [-.7, .7, -.3]},
      {p: [-3.2, WATER + 6.0, -4.6], n: [.7, .7, .3]},
      {p: [.4, WATER + 6.6, .2], n: [.2, .9, -.2]},
      {p: [5.4, WATER + 4.6, .6], n: [-.4, .8, .2]},
      {p: [-5.2, WATER + 4.6, -.6], n: [.4, .8, -.2]},
    ],
    feet: [
      [6.4, WATER + .2, 5.6], [-6.4, WATER + .2, -5.6],
      [2.4, WATER + .2, 5.6], [-4.4, WATER + .2, -5.6],
      [9.2, WATER + .2, 6.0], [-9.2, WATER + .2, -6.0],
    ],
  });
  scene.add(woods.group);

  // The craft is sized by the gap: it barely clears the walls.
  const craft = createCraft({scale: 1.25, seed: 5});
  craft.group.position.set(1.4, WATER + 2.7, -2.9);
  craft.group.rotation.set(.1, .9, .14);
  scene.add(craft.group);

  // A far landing so the exit is a place, not a cut.
  const landing = new THREE.Mesh(new THREE.BoxGeometry(8, .4, 12), new THREE.MeshStandardMaterial({color: '#9c937c', roughness: .95}));
  landing.position.set(-22, WATER + .1, 0);
  landing.receiveShadow = true;
  scene.add(landing);

  let clock = 0;
  function update(t) {
    woods.update(t);
    craft.group.position.y = WATER + 2.7 + Math.sin(t * .55) * .08;
    craft.group.rotation.y = .8 + Math.sin(t * .21) * .14;
    craft.group.rotation.z = .16 + Math.sin(t * .37) * .05;
  }


  return {update};
}

export default {
  id: 'greySlice',
  path: [
    [18, 1.95, 0],
    [7, 1.9, .3],
    [0, 1.85, 0],
    [-7, 1.9, -.3],
    [-18, 1.95, 0],
  ],
  speed: .06,
  stops: [
    {at: 0, name: '宽水面'},
    {at: .38, name: '夹缝'},
    {at: .8, name: '重新放开'},
  ],
  fog: {color: '#b9c3c0', near: 20, far: 82},
  background: '#b9c3c0',
  fov: 52,
  sky: '#e9efef', ground: '#5a6260', hemi: 1.6,
  sunColor: '#fff0d6', sun: 2.35,
  lookAt: (p, ahead) => {
    if (p < .35) return new THREE.Vector3(0, 3.6, 0);
    if (p < .68) return new THREE.Vector3(-4, 3.2, 0);
    return new THREE.Vector3(0, 3.8, 0);
  },
  build,
};
