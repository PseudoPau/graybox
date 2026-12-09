import * as THREE from '../../../../exhibition/vendor/three.module.js';

// Scene script rebuilt from the D035 flight storyboard, frames +4 → +3.
//
// +4 切面: a close view of the white layered cut face. The woven net (from +5)
//   leaves over the top edge; the same fibre falls across the cut, and the
//   colour layers below are exposed. Below-left: white terraces and thin water.
// +3 材料地貌: pulled back, the same colour-layer cut face is now the near wall
//   of a canyon: cave mouth and white seep at its foot, pale water through the
//   terraces, thin white arches across the distance with the black square
//   framed under them, and the white cantilever with its green strut on the
//   right.
//
// Continuity is carried by the colour-layer cut face itself: close at +4, in
// context at +3. The camera pulls back and turns from the face to look north
// down the canyon.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261209);

const WHITE = '#f6f4ee';
const PINK = '#e6bfc2';
const BLUE = '#b8ccd6';
const TAN = '#dcc5a3';
const GREY = '#d9d8d0';
const WATER = '#bfe0e2';
const HILL = '#c7c2d2';
const GREEN = '#6f7d4e';
const RUST = '#a8562f';
const DARK = '#22261f';

// Plan of the cut face: one long S-curve wall on the west side of the canyon.
function faceX(z) { return -24 + 7 * Math.sin(z * 0.045) + 2 * Math.sin(z * 0.11); }
// The wall leans east as it rises: the colour layers curl over the canyon.
function faceLean(y) { return Math.pow(clamp((y + 2) / 18, 0, 1), 1.9) * 7; }

// A vertical ribbon that follows the cut face plan/lean. Used for the white
// face and for each colour band; bands sit a little east of the face.
function faceRibbon(zFrom, zTo, yFrom, yTo, zSteps, ySteps, offset, material) {
  const pos = [];
  const idx = [];
  for (let i = 0; i <= zSteps; i++) {
    const z = zFrom + (zTo - zFrom) * (i / zSteps);
    for (let j = 0; j <= ySteps; j++) {
      const y = yFrom + (yTo - yFrom) * (j / ySteps);
      pos.push(faceX(z) + faceLean(y) + offset, y, z);
    }
  }
  const row = ySteps + 1;
  for (let i = 0; i < zSteps; i++) {
    for (let j = 0; j < ySteps; j++) {
      const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, material);
}

function build(stage) {
  const { THREE, scene } = stage;

  // The stage's default sun sits west of the cut face and leaves the canyon
  // side in shadow. Move it to the canyon side so the white face and the
  // colour layers read bright, as in the storyboard frames.
  stage.lights.sun.position.set(22, 38, 26);

  const whiteMat = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.95, side: THREE.DoubleSide });
  const pinkMat = new THREE.MeshStandardMaterial({ color: PINK, roughness: 0.95, side: THREE.DoubleSide });
  const blueMat = new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.95, side: THREE.DoubleSide });
  const tanMat = new THREE.MeshStandardMaterial({ color: TAN, roughness: 0.95, side: THREE.DoubleSide });

  // ---- Cut face: white wall carrying three exposed colour layers ----
  const face = faceRibbon(-34, 46, -2, 16, 48, 14, 0, whiteMat);
  face.name = 'cutFace';
  face.receiveShadow = true;
  scene.add(face);

  // Colour layers, close to the +3 reference: pink above, blue in the middle,
  // tan/ochre low, separated by thin white bands.
  const layers = [
    { mat: pinkMat, y0: 10.6, y1: 14.8, name: 'strataPink' },
    { mat: blueMat, y0: 4.4, y1: 8.6, name: 'strataBlue' },
    { mat: tanMat, y0: -1.6, y1: 2.4, name: 'strataTan' },
  ];
  for (const band of layers) {
    const ribbon = faceRibbon(-34, 46, band.y0, band.y1, 48, 4, 0.18, band.mat);
    ribbon.name = band.name;
    ribbon.receiveShadow = true;
    scene.add(ribbon);
  }

  // ---- Canyon floor: white terraced ground under pale water ----
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(150, 190), whiteMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -2.4, -20);
  floor.receiveShadow = true;
  scene.add(floor);

  // Pale water covering the low canyon floor.
  const waterMat = new THREE.MeshStandardMaterial({
    color: WATER, roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.9,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(52, 150), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -2.1, -18);
  water.receiveShadow = true;
  water.name = 'water';
  scene.add(water);

  // White terraces: flat steps around and across the water, as in the
  // reference's white stepped canyon.
  const terraces = new THREE.Group();
  terraces.name = 'terraces';
  for (let i = 0; i < 26; i++) {
    const w = 4 + rand() * 9;
    const d = 4 + rand() * 10;
    const h = 0.5 + rand() * 1.4;
    const x = (rand() - 0.5) * 46;
    const z = 20 - rand() * 70;
    // keep a clear water channel through the middle
    if (Math.abs(x) < 9 && rand() < 0.65) continue;
    const step = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), whiteMat);
    step.position.set(x, -2.1 + h / 2, z);
    step.rotation.y = (rand() - 0.5) * 0.4;
    step.receiveShadow = true;
    step.castShadow = true;
    terraces.add(step);
  }
  scene.add(terraces);

  // ---- Cave mouth at the foot of the colour layers ----
  const caveZ = 10;
  const caveX = faceX(caveZ);
  const cave = new THREE.Mesh(
    new THREE.BoxGeometry(5, 6, 7.5),
    new THREE.MeshStandardMaterial({ color: DARK, roughness: 0.95 }),
  );
  cave.position.set(caveX + 2.4, 0.4, caveZ);
  cave.name = 'cave';
  scene.add(cave);

  // A pale rim over the cave and a dark throat behind the face.
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 8.4), whiteMat);
  rim.position.set(caveX + 2.5, 3.7, caveZ);
  scene.add(rim);

  // White seep: the fall from the cave into the pool.
  const fallMat = new THREE.MeshStandardMaterial({
    color: '#eef7f6', roughness: 0.2, metalness: 0.05, transparent: true, opacity: 0.92, side: THREE.DoubleSide,
  });
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 6.2), fallMat);
  fall.position.set(caveX + 4.4, -0.2, caveZ);
  fall.rotation.y = Math.PI / 2;
  fall.name = 'waterfall';
  scene.add(fall);
  for (const [x, w] of [[caveX + 4.5, 0.6], [caveX + 4.2, 0.35], [caveX + 4.7, 0.4]]) {
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(w, 5.6), new THREE.MeshStandardMaterial({
      color: '#ffffff', transparent: true, opacity: 0.5, side: THREE.DoubleSide,
    }));
    streak.position.set(x, -0.3, caveZ);
    streak.rotation.y = Math.PI / 2;
    scene.add(streak);
  }

  // Pale pool where the fall lands.
  const pool = new THREE.Mesh(new THREE.CircleGeometry(7.5, 28), waterMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(caveX + 6, -1.95, caveZ - 1);
  scene.add(pool);

  // ---- White column + woven net + rust clamp (the +5 element leaving +4) ----
  const colZ = 22;
  const colX = faceX(colZ);
  const column = new THREE.Mesh(new THREE.BoxGeometry(3.4, 15, 9), whiteMat);
  column.position.set(colX + 1.4, 12, colZ);
  column.castShadow = true;
  column.name = 'column';
  scene.add(column);

  // Rust clamp with a loop, holding the net to the column.
  const clampZ = colZ - 2;
  const clampX = colX + 3.2;
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.5), new THREE.MeshStandardMaterial({
    color: RUST, roughness: 0.55, metalness: 0.55,
  }));
  clamp.position.set(clampX, 13.4, clampZ);
  clamp.name = 'clamp';
  scene.add(clamp);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.09, 8, 16), clamp.material);
  loop.position.set(clampX + 0.45, 13.4, clampZ);
  loop.rotation.y = Math.PI / 2;
  scene.add(loop);

  // The net: a fine white grid sagging away from the clamp over the top edge.
  const netGrid = [];
  const nx = 8, ny = 7;
  const ax = new THREE.Vector3(-3.2, 0.75, 3.2);
  const ay = new THREE.Vector3(0.15, 1.3, 0.7);
  const origin = new THREE.Vector3(clampX + 0.4, 13.4, clampZ);
  for (let i = 0; i <= nx; i++) {
    netGrid[i] = [];
    for (let j = 0; j <= ny; j++) {
      const u = i / nx, v = j / ny;
      const p = origin.clone().addScaledVector(ax, u).addScaledVector(ay, v);
      p.y -= Math.sin(u * Math.PI) * 2.2 * (1 - v * 0.4);
      netGrid[i][j] = p;
    }
  }
  const netPts = [];
  for (let i = 0; i <= nx; i++) {
    for (let j = 0; j <= ny; j++) {
      if (i < nx) netPts.push(netGrid[i][j], netGrid[i + 1][j]);
      if (j < ny) netPts.push(netGrid[i][j], netGrid[i][j + 1]);
    }
  }
  const net = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(netPts),
    new THREE.LineBasicMaterial({ color: '#f3f3ec', transparent: true, opacity: 0.85 }),
  );
  net.name = 'net';
  scene.add(net);

  // ---- Thin white arches across the distance ----
  const arches = new THREE.Group();
  arches.name = 'arches';
  const archSpec = [
    { z: -38, r: 15, x: 0 },
    { z: -43, r: 13.5, x: 2.5 },
    { z: -48, r: 12.5, x: -2.5 },
  ];
  for (const a of archSpec) {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(a.r, 0.22, 8, 40, Math.PI),
      whiteMat,
    );
    arch.position.set(a.x, -2.1, a.z);
    arch.castShadow = true;
    arches.add(arch);
  }
  scene.add(arches);

  // ---- The black square framed under the arches ----
  const square = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 4.4, 0.6),
    new THREE.MeshStandardMaterial({ color: DARK, roughness: 0.9 }),
  );
  square.position.set(-0.5, 0.6, -44);
  square.name = 'blackSquare';
  scene.add(square);

  // ---- White cantilever disc with a green strut (right side) ----
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.55, 40), whiteMat);
  deck.position.set(17, 13, 2);
  deck.rotation.z = -0.03;
  deck.castShadow = true;
  deck.name = 'cantilever';
  scene.add(deck);
  // East white ridge the cantilever belongs to.
  const ridge = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), whiteMat);
  ridge.scale.set(24, 12, 30);
  ridge.position.set(30, -6, -6);
  ridge.castShadow = true;
  ridge.receiveShadow = true;
  scene.add(ridge);
  // Green strut: deck rim down to the ridge foot.
  const strut = new THREE.Mesh(new THREE.BoxGeometry(0.7, 16.5, 0.7), new THREE.MeshStandardMaterial({
    color: GREEN, roughness: 0.7,
  }));
  strut.position.set(15.8, 5.2, 7.2);
  strut.rotation.z = 0.42;
  strut.rotation.x = -0.18;
  strut.castShadow = true;
  strut.name = 'strut';
  scene.add(strut);

  // ---- Distant lavender hills ----
  const hills = new THREE.Group();
  hills.name = 'hills';
  const hillMat = new THREE.MeshStandardMaterial({ color: HILL, roughness: 1 });
  for (const [x, z, sx, sy, sz] of [
    [-55, -95, 70, 16, 40], [-10, -110, 80, 20, 44], [40, -100, 64, 14, 38], [90, -90, 50, 11, 30],
    [-86, -30, 60, 13, 34], [-80, 24, 52, 11, 30],
  ]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), hillMat);
    h.scale.set(sx, sy, sz);
    h.position.set(x, -8, z);
    hills.add(h);
  }
  scene.add(hills);

  // ---- White step platforms right at the +4 close view (foreground-left) ----
  for (const [x, z, w, d] of [[-30, 20, 12, 8], [-30, 8, 10, 7], [-34, 32, 14, 9]]) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), whiteMat);
    step.position.set(x, -1.8, z);
    step.receiveShadow = true;
    scene.add(step);
  }

  // ---- Camera: +4 close on the cut face, pulling back to +3 wide ----
  const path = [
    [-0.5, 9.6, 22],
    [0, 9.5, 25],
    [1, 9.1, 31],
    [2, 8.2, 44],
  ];
  // core/rig.js passes a reusable target Vector3; write into it and return it.
  function lookAt(p, ahead, target) {
    target.set(-16 + 14 * p, 10 - 7.5 * p, 12 - 30 * p);
    return target;
  }

  // Storyboard anchors for composition checking (world positions).
  scene.userData.anchors = {
    faceNear: [faceX(14) + faceLean(9), 9, 14],
    strataRight: [faceX(16) + faceLean(7), 7, 16],
    bandPink: [faceX(14) + faceLean(12.7), 12.7, 14],
    bandBlue: [faceX(14) + faceLean(6.5), 6.5, 14],
    bandTan: [faceX(14) + faceLean(0.4), 0.4, 14],
    netTip: netGrid[nx][ny].toArray(),
    clamp: [clampX, 13.4, clampZ],
    cave: [caveX + 2.4, 0.4, caveZ],
    waterfall: [caveX + 4.4, -0.2, caveZ],
    pool: [caveX + 6, -1.95, caveZ - 1],
    archesApex: [0, -2.1 + 15, -38],
    blackSquare: square.position.toArray(),
    cantilever: deck.position.toArray(),
    strut: strut.position.toArray(),
    hills: [-10, 0, -110],
    terracesNear: [-30, -1.2, 20],
  };

  return {
    path,
    lookAt,
    update(t) {
      waterMat.opacity = 0.87 + 0.05 * Math.sin(t * 1.2);
      fallMat.opacity = 0.88 + 0.06 * Math.sin(t * 2.6);
    },
  };
}

export default {
  id: 'diorama',
  stops: [
    { at: 0, name: '切面 · 织网' },
    { at: 0.55, name: '退开' },
    { at: 0.92, name: '材料地貌' },
  ],
  fog: { color: '#f4f3ee', near: 80, far: 260 },
  background: '#f4f3ee',
  sky: '#fbfaf6',
  ground: '#ded9cc',
  hemi: 1.55,
  sun: 1.9,
  sunColor: '#fff7ea',
  shadow: { left: -90, right: 90, top: 70, bottom: -50, near: 1, far: 260 },
  fov: 48,
  near: 0.05,
  far: 420,
  speed: 0.045,
  build,
};
