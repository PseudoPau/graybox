import * as THREE from '../../../../exhibition/vendor/three.module.js';

// Scene script: the diorama language from the reference set — a white cut
// topographic model, coloured strata in the section, pale water in the cut,
// and a few saturated pastel objects standing on it.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

const FLOOR = -11;
const HALF = 9;

function build(stage) {
  const {THREE, scene, camera} = stage;
  scene.background = new THREE.Color('#f3f1ea');
  scene.fog = new THREE.Fog('#f3f1ea', 60, 190);

  scene.add(new THREE.HemisphereLight('#ffffff', '#d8d4c8', 1.5));
  const sun = new THREE.DirectionalLight('#fff7ea', 2.0);
  sun.position.set(-26, 34, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left: -70, right: 70, top: 60, bottom: -40, near: 1, far: 160});
  sun.shadow.bias = -.0008;
  scene.add(sun);

  // White terrain: a plateau cut by one straight channel, walls vertical.
  const W = 160, L = 220, segX = 80, segZ = 110;
  const geo = new THREE.PlaneGeometry(W, L, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const palette = [new THREE.Color('#f6f4ee'), new THREE.Color('#eae7de')];
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const edge = Math.abs(x) - HALF;
    let y = 0;
    if (edge < 0) y = FLOOR;
    else if (edge < 2.4) y = FLOOR + (edge / 2.4) * 11;
    else y = 0.9 * smooth((edge - 2.4) / 9) + .22 * Math.sin(x * .07 + z * .05);
    pos.setY(i, y);
    const c = palette[Math.random() < .5 ? 0 : 1].clone();
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({vertexColors: true, roughness: .97}));
  terrain.receiveShadow = true;
  scene.add(terrain);

  // The section faces: coloured strata exposed where the plateau was cut.
  const bands = [
    {color: '#e9c7c9', y: -1.6, h: 3.2},
    {color: '#e7a06a', y: -5.0, h: 3.6},
    {color: '#a8402f', y: -8.2, h: 2.8},
    {color: '#cfd0b8', y: -10.3, h: 1.6},
  ];
  for (const side of [-1, 1]) {
    for (const band of bands) {
      const face = new THREE.Mesh(new THREE.BoxGeometry(.4, band.h, L * .92),
        new THREE.MeshStandardMaterial({color: band.color, roughness: .95}));
      face.position.set(side * (HALF + .2), band.y, 0);
      face.receiveShadow = true;
      scene.add(face);
    }
  }

  // Water: one level through the cut, pale and slightly reflective.
  const water = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, L * .9), new THREE.MeshStandardMaterial({
    color: '#cfe3e6', roughness: .18, metalness: .3, transparent: true, opacity: .9,
  }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, FLOOR + 2.2, 0);
  water.receiveShadow = true;
  scene.add(water);

  // Pastel objects: a green scaffold tower, a pink ring, a pink tube bridge.
  const green = new THREE.MeshStandardMaterial({color: '#2f8f5f', roughness: .7});
  const pink = new THREE.MeshStandardMaterial({color: '#f0a2bf', roughness: .65});
  const tower = new THREE.Group();
  const H = 13, levels = 5, half = 2.2;
  for (let i = 0; i <= levels; i++) {
    const y = FLOOR + (i / levels) * H;
    for (const [dx, dz] of [[-half, -half], [half, -half], [-half, half], [half, half]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, .16), green);
      post.position.set(dx, y, dz);
      tower.add(post);
    }
    const ring = new THREE.Mesh(new THREE.BoxGeometry(half * 2, .08, half * 2), green);
    ring.position.y = y;
    tower.add(ring);
  }
  for (const [dx, dz] of [[-half, -half], [half, -half], [-half, half], [half, half]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(.14, H, .14), green);
    post.position.set(dx, FLOOR + H / 2, dz);
    tower.add(post);
  }
  tower.position.set(-4.5, 0, 18);
  tower.castShadow = true;
  scene.add(tower);

  const hoop = new THREE.Mesh(new THREE.TorusGeometry(2.4, .55, 18, 40), pink);
  hoop.position.set(5.5, FLOOR + 3.4, -14);
  hoop.rotation.x = Math.PI / 2.2;
  hoop.castShadow = true;
  scene.add(hoop);

  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.7, .9, 26, 16), pink);
  tube.position.set(0, FLOOR + 4.2, 40);
  tube.rotation.set(Math.PI / 2, 0, .08);
  tube.castShadow = true;
  scene.add(tube);

  // A few white debris plates floating on the water, as in the reference.
  const paper = new THREE.MeshStandardMaterial({color: '#f7f5ef', roughness: .9, side: THREE.DoubleSide});
  for (let i = 0; i < 14; i++) {
    const shard = new THREE.Mesh(new THREE.PlaneGeometry(.6 + Math.random() * 1.4, .5 + Math.random()), paper);
    shard.rotation.set(-Math.PI / 2 + .1, Math.random() * 3, 0);
    shard.position.set((Math.random() - .5) * 14, FLOOR + 2.26, (Math.random() - .5) * 120);
    scene.add(shard);
  }

  // Path: along the cut, from outside into it and back.
  const path = [[3, 20, 92], [1.5, 12, 58], [0, FLOOR + 5.2, 30], [0, FLOOR + 4.0, -14], [0, FLOOR + 3.9, -56]];
  const lookAt = (p, ahead) => [0, FLOOR + 3.2 - 2.2 * p, 12 - p * 26];

  return {path, lookAt, update(t, dt) {}};
}

export default {
  id: 'diorama',
  stops: [
    {at: 0, name: '外部'},
    {at: .35, name: '进入切口'},
    {at: .75, name: '水道'},
  ],
  fog: {color: '#f3f1ea', near: 60, far: 190},
  background: '#f3f1ea',
  fov: 46,
  near: .05,
  far: 300,

  speed: .05,
  build,
};
