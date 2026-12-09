import * as THREE from '../../../../exhibition/vendor/three.module.js';

// Scene script: the +4 -> +3 handoff made continuous.
//
// +4 (Woods cut slab) and +3 (Finnegan material landform) are the same cut
// seen at two adjacent viewing distances. The folded plate is the one element
// that survives the handoff: at +4 it reads as the plate embedded in the
// punctured slab, at +3 as the terrace-edge platform jutting over the cave.
// The registration chain is fixed on one terrain:
//
//   tower foot -> diagonal brace -> folded plate -> terrace edge
//     -> cut groove + coloured strata -> cave mouth -> seepage -> pale water
//
// The camera starts at the tower/slab level and descends into the groove and
// on to the cave, so the same plate is first read from above and then from
// below.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// Deterministic scatter so key and minor objects are stable across reloads.
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261209);

const GROOVE_HALF = 9;  // half width of the cut
const FLOOR = -11;      // groove floor
const WATER = -8.4;     // pale water level
const CAVE_Z = -56;     // north dead-end (cave mouth)
const OPEN_Z = 56;      // south open end

// A cylinder between two points (for braces and rebar).
function rod(a, b, r, mat) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

function build(stage) {
  const { THREE, scene } = stage;

  // ---- White terrain: a plateau with one groove dead-ending at the cave ----
  const HX = 70, HZ = 84, segX = 120, segZ = 150;
  const geo = new THREE.PlaneGeometry(HX * 2, HZ * 2, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const cA = new THREE.Color('#f7f5ef');
  const cB = new THREE.Color('#ece9e1');
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let y = 0;
    const inside = Math.abs(x) < GROOVE_HALF && z > CAVE_Z;
    if (inside) {
      const d = GROOVE_HALF - Math.abs(x); // > 0 inside the cut
      y = d > 2.4 ? FLOOR : FLOOR + (d / 2.4) * (0 - FLOOR);
    } else {
      y = 0.1 * Math.sin(x * 0.06 + z * 0.05) + 0.08 * Math.sin(x * 0.12 - z * 0.08);
    }
    pos.setY(i, y);
    const c = (rand() < 0.5 ? cA : cB).clone().multiplyScalar(0.97 + rand() * 0.06);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 }));
  terrain.receiveShadow = true;
  scene.add(terrain);

  // ---- Coloured strata on the groove walls (the exposed cut) ----
  const strata = [
    { color: '#e8c6c8', y: -2.2, h: 2.4 },
    { color: '#e29b66', y: -5.0, h: 3.0 },
    { color: '#a8402f', y: -8.4, h: 2.6 },
  ];
  const strataLen = (OPEN_Z - CAVE_Z) * 0.99;
  for (const side of [-1, 1]) {
    for (const band of strata) {
      const face = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, band.h, strataLen),
        new THREE.MeshStandardMaterial({ color: band.color, roughness: 0.95 }),
      );
      face.position.set(side * 8.6, band.y, (CAVE_Z + OPEN_Z) / 2);
      face.receiveShadow = true;
      scene.add(face);
    }
  }

  // ---- Pale water through the cut ----
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(GROOVE_HALF * 2, (OPEN_Z - CAVE_Z) * 0.99),
    new THREE.MeshStandardMaterial({ color: '#cfe3e6', roughness: 0.16, metalness: 0.3, transparent: true, opacity: 0.9 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, WATER, (CAVE_Z + OPEN_Z) / 2);
  water.receiveShadow = true;
  scene.add(water);

  // ---- Cave mouth at the groove's dead end ----
  const caveMat = new THREE.MeshStandardMaterial({ color: '#171b1a', roughness: 0.9 });
  const cave = new THREE.Mesh(new THREE.BoxGeometry(6.6, 5.2, 5), caveMat);
  cave.position.set(0, -6, CAVE_Z - 2.1); // south face pokes slightly into the groove
  scene.add(cave);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.8, 1.2), new THREE.MeshStandardMaterial({ color: '#5c5f59', roughness: 0.95 }));
  lip.position.set(0, -2.9, CAVE_Z + 0.4);
  scene.add(lip);

  // ---- Seepage: a pale streak from the cave down the end wall to the water ----
  const seep = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 3.6),
    new THREE.MeshStandardMaterial({ color: '#bfe0e4', roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85 }),
  );
  seep.position.set(0, -6.6, CAVE_Z + 0.1);
  scene.add(seep);

  // ---- Green scaffold tower on the west terrace, foot on the terrace edge ----
  const green = new THREE.MeshStandardMaterial({ color: '#2f8f5f', roughness: 0.7 });
  const tower = new THREE.Group();
  const TH = 13, levels = 5, half = 2.2;
  for (let i = 0; i <= levels; i++) {
    const y = (i / levels) * TH;
    for (const [dx, dz] of [[-half, -half], [half, -half], [-half, half], [half, half]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), green);
      post.position.set(dx, y, dz);
      tower.add(post);
    }
    const ring = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 0.08, half * 2), green);
    ring.position.y = y;
    tower.add(ring);
  }
  for (const [dx, dz] of [[-half, -half], [half, -half], [-half, half], [half, half]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, TH, 0.14), green);
    post.position.set(dx, TH / 2, dz);
    tower.add(post);
  }
  tower.position.set(-15, 0, -18);
  tower.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(tower);

  // ---- Folded plate: embedded at the west terrace edge, jutting over the cut ----
  const plateMat = new THREE.MeshStandardMaterial({ color: '#c9cbc3', roughness: 0.8, side: THREE.DoubleSide });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(11, 0.4, 10), plateMat);
  plate.position.set(-3.5, -2.1, -14);
  plate.rotation.z = THREE.MathUtils.degToRad(-20);
  plate.castShadow = true;
  plate.receiveShadow = true;
  scene.add(plate);

  // Exposed rebar at the plate root (the cut edge).
  const rebar = new THREE.MeshStandardMaterial({ color: '#5a4a44', roughness: 0.5, metalness: 0.4 });
  for (const [a, b] of [
    [[-8.4, 0.2, -12], [-8.6, 1.4, -11.6]],
    [[-7.6, 0.1, -16], [-7.8, 1.2, -15.6]],
    [[-8.2, 0.15, -19], [-8.4, 1.2, -18.6]],
  ]) {
    const r0 = new THREE.Vector3(...a), r1 = new THREE.Vector3(...b);
    const m = rod(r0, r1, 0.09, rebar);
    m.castShadow = true;
    scene.add(m);
  }

  // ---- Diagonal brace: tower mid-height -> folded-plate root ----
  const brace = rod(new THREE.Vector3(-14.2, 7.5, -18.5), new THREE.Vector3(-8.6, -0.4, -13.6), 0.16, green);
  brace.castShadow = true;
  scene.add(brace);

  // ---- Platform on the east shoulder, reaching toward the water (Finnegan) ----
  const platform = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 7), plateMat);
  platform.position.set(10.4, -0.2, 6);
  platform.castShadow = true;
  scene.add(platform);
  for (const z of [3, 9]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6, 8), green);
    leg.position.set(9.8, -3.3, z);
    scene.add(leg);
  }

  // ---- Large rocks at the dry foot and pebbles at the water line ----
  const rockMat = new THREE.MeshStandardMaterial({ color: '#cfc9bc', roughness: 0.95 });
  for (let i = 0; i < 6; i++) {
    const r = 0.8 + rand() * 1.6;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
    rock.position.set((rand() - 0.5) * 10, FLOOR + r * 0.55, CAVE_Z + 4 + rand() * 10);
    rock.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  }
  for (let i = 0; i < 22; i++) {
    const side = rand() < 0.5 ? -1 : 1;
    const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 + rand() * 0.2, 0), rockMat);
    pebble.position.set(side * (7.2 + rand() * 1.6), WATER + 0.08, CAVE_Z + 8 + rand() * (OPEN_Z - CAVE_Z - 8));
    pebble.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    scene.add(pebble);
  }

  // ---- A few white paper shards drifting on the water ----
  const paper = new THREE.MeshStandardMaterial({ color: '#f7f5ef', roughness: 0.9, side: THREE.DoubleSide });
  for (let i = 0; i < 10; i++) {
    const shard = new THREE.Mesh(new THREE.PlaneGeometry(0.6 + rand() * 1.3, 0.5 + rand() * 0.9), paper);
    shard.rotation.set(-Math.PI / 2 + 0.1, rand() * 3, 0);
    shard.position.set((rand() - 0.5) * 13, WATER + 0.06, CAVE_Z + 10 + rand() * (OPEN_Z - CAVE_Z - 20));
    scene.add(shard);
  }

  // ---- Camera path: from the tower/slab (+4) down into the groove to the cave (+3) ----
  const path = [
    [-26, 13, -28],
    [-16, 8, -20],
    [-8, 4, -15],
    [-3, 0.6, -13],
    [0, -4, -18],
    [0, -7.4, -34],
    [0, -7, -48],
    [1.6, -5.5, -52],
  ];
  const lookAt = (p) => [0, -2 - 4 * p, -16 - 40 * p];

  return {
    path,
    lookAt,
    update(t, dt, p) {
      // Gentle water shimmer; world motion never moves the viewer.
      if (water.material) water.material.opacity = 0.86 + 0.05 * Math.sin(t * 1.3);
    },
  };
}

export default {
  id: 'diorama',
  stops: [
    { at: 0, name: '切面 · 塔脚' },
    { at: 0.3, name: '折板' },
    { at: 0.6, name: '槽内' },
    { at: 0.9, name: '洞口' },
  ],
  fog: { color: '#f3f1ea', near: 60, far: 210 },
  background: '#f3f1ea',
  sky: '#f5f7f4',
  ground: '#d8d4c8',
  hemi: 1.5,
  sun: 2.4,
  sunColor: '#fff6e6',
  shadow: { left: -70, right: 70, top: 60, bottom: -40, near: 1, far: 200 },
  fov: 46,
  near: 0.05,
  far: 320,
  speed: 0.05,
  build,
};
