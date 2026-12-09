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
const PINK = '#dfa0a8';
const BLUE = '#9dbcca';
const TAN = '#cfb083';
const GREY = '#d9d8d0';
const WATER = '#bfe0e2';
const HILL = '#c7c2d2';
const GREEN = '#6f7d4e';
const RUST = '#a8562f';
const DARK = '#22261f';

// Plan of the cut face: one long S-curve wall on the west side of the canyon.
function faceX(z) { return -17 + 6 * Math.sin(z * 0.045) + 2 * Math.sin(z * 0.11); }
// The wall leans east as it rises: the colour layers curl over the canyon.
function faceLean(y) { return Math.pow(clamp((y + 2) / 18, 0, 1), 1.9) * 5; }

// Fold / crease field for the paper-and-plaster surfaces: a few directional
// creases (tanh steps) plus fine grain, applied along +x on the cut face.
const FOLD_LINES = [
  { a: 0.22, b: 1.0, c: 3.1, amp: 0.55, k: 2.2 },
  { a: -0.35, b: 1.0, c: -6.4, amp: 0.42, k: 3.0 },
  { a: 0.5, b: 0.6, c: 1.0, amp: 0.3, k: 4.0 },
  { a: -0.15, b: 1.0, c: 9.5, amp: 0.22, k: 5.0 },
];
function foldField(z, y) {
  let d = 0;
  for (const line of FOLD_LINES) {
    // amplitude drifts along z so no two creases are the same strength
    const drift = 0.55 + 0.65 * Math.sin(z * 0.085 + line.c * 0.7) * Math.sin(z * 0.031 + line.b);
    d += line.amp * drift * Math.tanh(line.k * (line.a * z + line.b * y + line.c));
  }
  // fine paper grain
  d += 0.045 * Math.sin(z * 2.3 + y * 1.7) + 0.03 * Math.sin(z * 4.1 - y * 2.9 + 1.2);
  return d;
}

// A hanging tier ("cake-skirt" hem): attaches at yAt on the cut face and drops
// away from the wall in an irregular scallop, so each colour layer overlaps the
// one below instead of ending in a straight line.
function frillRibbon(zFrom, zTo, yAt, zSteps, rows, offset, material, seed) {
  const pos = [];
  const idx = [];
  const col = [];
  const uv = [];
  for (let i = 0; i <= zSteps; i++) {
    const z = zFrom + (zTo - zFrom) * (i / zSteps);
    const base = faceX(z) + faceLean(yAt) + offset;
    // irregular hem: slow lumpy drift + one faster scallop + fine wrinkle
    const lumpy = 0.5 + 0.5 * Math.sin(z * 0.17 + seed * 2.3);
    const scallop = 0.5 + 0.5 * Math.sin(z * 0.62 + seed * 1.1);
    const fine = 0.5 + 0.5 * Math.sin(z * 1.9 + seed * 3.7);
    const drop = 0.35 + 2.1 * lumpy * scallop + 0.35 * fine;
    const flare = 0.15 + 1.05 * scallop * (0.6 + 0.4 * lumpy);
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      const ease = t * t * (1.2 - 0.2 * t); // hangs, most motion near the hem
      const x = base + ease * flare;
      const y = yAt - ease * drop;
      pos.push(x, y, z);
      const shade = 1 - 0.16 * ease - 0.05 * Math.max(0, Math.sin(z * 2.1 + seed));
      col.push(shade, shade, shade);
      uv.push(z / 18, t * 0.5);
    }
  }
  const row = rows + 1;
  for (let i = 0; i < zSteps; i++) {
    for (let j = 0; j < rows; j++) {
      const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, material);
}

// Procedural paper texture: faint crease streaks + grain for colour and bump.
function paperTextures(THREE) {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = colorCanvas.height = size;
  bumpCanvas.width = bumpCanvas.height = size;
  const gc = colorCanvas.getContext('2d');
  const gb = bumpCanvas.getContext('2d');
  gc.fillStyle = '#f5f3ee'; gc.fillRect(0, 0, size, size);
  gb.fillStyle = '#808080'; gb.fillRect(0, 0, size, size);
  for (let i = 0; i < 8000; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    gc.fillStyle = `rgba(96,90,82,${Math.random() * 0.06})`;
    gc.fillRect(x, y, 1, 1);
    const v = 128 + ((Math.random() - 0.5) * 46) | 0;
    gb.fillStyle = `rgb(${v},${v},${v})`;
    gb.fillRect(x, y, 1, 1);
  }
  // soft stains: large low-frequency blotches
  for (let i = 0; i < 18; i++) {
    const cx = Math.random() * size, cy = Math.random() * size, r = 12 + Math.random() * 42;
    const grad = gc.createRadialGradient(cx, cy, 0, cx, cy, r);
    const a = 0.03 + Math.random() * 0.05;
    grad.addColorStop(0, `rgba(150,140,124,${a})`);
    grad.addColorStop(1, 'rgba(150,140,124,0)');
    gc.fillStyle = grad;
    gc.beginPath(); gc.arc(cx, cy, r, 0, Math.PI * 2); gc.fill();
  }
  // crease lines (long) and cracks (short, angular)
  for (let i = 0; i < 12; i++) {
    const y0 = Math.random() * size, amp = 5 + Math.random() * 22;
    const freq = 0.01 + Math.random() * 0.02, ph = Math.random() * 6;
    gc.strokeStyle = 'rgba(82,76,68,0.10)'; gc.lineWidth = 1 + Math.random() * 2;
    gb.strokeStyle = 'rgba(52,52,52,0.32)'; gb.lineWidth = 1 + Math.random() * 2;
    gc.beginPath(); gb.beginPath();
    for (let x = 0; x <= size; x += 4) {
      const y = y0 + Math.sin(x * freq + ph) * amp;
      if (x === 0) { gc.moveTo(x, y); gb.moveTo(x, y); } else { gc.lineTo(x, y); gb.lineTo(x, y); }
    }
    gc.stroke(); gb.stroke();
  }
  for (let i = 0; i < 26; i++) {
    let x = Math.random() * size, y = Math.random() * size;
    gc.strokeStyle = 'rgba(70,64,56,0.16)'; gc.lineWidth = 1;
    gb.strokeStyle = 'rgba(40,40,40,0.4)';
    gc.beginPath(); gb.beginPath(); gc.moveTo(x, y); gb.moveTo(x, y);
    for (let k = 0; k < 3 + Math.random() * 4; k++) {
      x += (Math.random() - 0.5) * 26; y += (Math.random() - 0.5) * 26;
      gc.lineTo(x, y); gb.lineTo(x, y);
    }
    gc.stroke(); gb.stroke();
  }
  // finer grain on top
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    gc.fillStyle = `rgba(110,104,94,${Math.random() * 0.05})`;
    gc.fillRect(x, y, 1, 1);
  }
  const wrap = t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(9, 9);
    t.anisotropy = 4;
    return t;
  };
  return { color: wrap(new THREE.CanvasTexture(colorCanvas)), bump: wrap(new THREE.CanvasTexture(bumpCanvas)) };
}

// A vertical ribbon that follows the cut face plan/lean. Used for the white
// face and for each colour band; bands sit a little east of the face.
function faceRibbon(zFrom, zTo, yFrom, yTo, zSteps, ySteps, offset, material, foldScale = 1) {
  const pos = [];
  const idx = [];
  const col = [];
  for (let i = 0; i <= zSteps; i++) {
    const z = zFrom + (zTo - zFrom) * (i / zSteps);
    for (let j = 0; j <= ySteps; j++) {
      const y = yFrom + (yTo - yFrom) * (j / ySteps);
      const fold = foldField(z, y);
      pos.push(faceX(z) + faceLean(y) + offset + fold * foldScale, y, z);
      // crease AO (valleys darker) + broad tint drift across the face
      const shade = 1 - 0.34 * Math.max(0, -fold)
        + 0.05 * Math.sin(z * 0.11 + 1.3) + 0.03 * Math.sin(y * 0.7 + z * 0.05);
      col.push(shade, shade, shade);
    }
  }
  const row = ySteps + 1;
  for (let i = 0; i < zSteps; i++) {
    for (let j = 0; j < ySteps; j++) {
      const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const uv = [];
  for (let i = 0; i <= zSteps; i++) {
    const u = (zFrom + (zTo - zFrom) * (i / zSteps)) / 18;
    for (let j = 0; j <= ySteps; j++) {
      uv.push(u, (yFrom + (yTo - yFrom) * (j / ySteps)) / 18);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, material);
}

// The cut face is a stack of many overlapping sheets, not one smooth surface
// with a hem. Each sheet has its own thickness, its own protrusion from the
// wall (random walk, so neighbours never share a plane) and an irregular front
// edge; its top ledge steps back to the wall. That reads as one sheet over the
// next, like a tiered skirt or exposed strata.
function tieredFace(THREE, materials, seed) {
  const zFrom = -34, zTo = 46, ZS = 80;
  const yFrom = -2, yTo = 15.8, COUNT = 26;
  const step = (yTo - yFrom) / COUNT;
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  group.name = 'tieredFace';
  const offsets = [0.2];
  for (let s = 1; s <= COUNT; s++) {
    offsets.push(clamp(offsets[s - 1] + (rand() - 0.5) * 0.7, 0.05, 1.0));
  }
  for (let s = 0; s < COUNT; s++) {
    const y0 = yFrom + s * step;
    const y1 = y0 + step;
    const yMid = (y0 + y1) / 2;
    const mat = yMid > 9.6 ? materials.pink : yMid > 4.0 ? materials.blue : yMid > -1.2 ? materials.tan : materials.white;
    const off = offsets[s];
    const pos = [], idx = [], uv = [], col = [];
    for (let i = 0; i <= ZS; i++) {
      const z = zFrom + (zTo - zFrom) * (i / ZS);
      const wave = 0.2 * Math.sin(z * 0.47 + s * 1.7) + 0.09 * Math.sin(z * 1.5 - s * 0.8);
      const fOff = Math.max(0.03, off + wave);
      const xB = faceX(z) + faceLean(y0 - 0.16);
      const xT = faceX(z) + faceLean(y1);
      // p0 bottom-front, p1 top-front, p2 ledge-front (dup), p3 ledge-back
      pos.push(xB + fOff, y0 - 0.16, z, xT + fOff, y1, z, xT + fOff, y1, z, xT, y1, z);
      col.push(1, 1, 1, 1, 1, 1, 0.76, 0.76, 0.76, 0.8, 0.8, 0.8);
      uv.push(z / 18, 0, z / 18, 0.25, z / 18, 0.3, z / 18, 0.45);
    }
    const row = 4;
    for (let i = 0; i < ZS; i++) {
      const a = i * row, b = a + row;
      idx.push(a, b, a + 1, a + 1, b, b + 1);          // front face
      idx.push(a + 2, b + 2, a + 3, a + 3, b + 2, b + 3); // top ledge
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const sheet = new THREE.Mesh(g, mat);
    sheet.receiveShadow = true;
    sheet.castShadow = true;
    group.add(sheet);
  }
  return group;
}

function build(stage) {
  const { THREE, scene } = stage;

  // The stage's default sun sits west of the cut face and leaves the canyon
  // side in shadow. Move it to the canyon side so the white face and the
  // colour layers read bright, as in the storyboard frames.
  stage.lights.sun.position.set(22, 38, 26);

  const paper = paperTextures(THREE);
  const surface = color => new THREE.MeshStandardMaterial({
    color, roughness: 1, side: THREE.DoubleSide, vertexColors: true,
    map: paper.color, bumpMap: paper.bump, bumpScale: 0.06,
    roughnessMap: paper.bump, // roughness varies with the same grain sheet
    metalness: 0,
  });
  const whiteMat = surface(WHITE);
  const pinkMat = surface(PINK);
  const blueMat = surface(BLUE);
  const tanMat = surface(TAN);

  // ---- Cut face: white wall carrying three exposed colour layers ----
  // Recessed backing wall so nothing shows through the gaps between sheets.
  const face = faceRibbon(-34, 46, -2, 16.6, 96, 28, -0.42, whiteMat, 0.3);
  face.name = 'cutFace';
  face.receiveShadow = true;
  scene.add(face);
  // Line work: the sharpest fold ridges become drawn crease lines.
  const creaseLines = new THREE.LineSegments(
    new THREE.EdgesGeometry(face.geometry, 26),
    new THREE.LineBasicMaterial({ color: '#6f6a5f', transparent: true, opacity: 0.2 }),
  );
  creaseLines.name = 'creaseLines';
  scene.add(creaseLines);

  // The visible cut face: 26 overlapping sheets, pink above, blue mid, tan low.
  const tiered = tieredFace(THREE, { pink: pinkMat, blue: blueMat, tan: tanMat, white: whiteMat }, 7);
  scene.add(tiered);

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
    const x = (rand() - 0.5) * 40 + 5;
    const z = 20 - rand() * 70;
    // keep a clear water channel through the middle, and stay east of the face
    if (Math.abs(x) < 9 && rand() < 0.65) continue;
    if (x < faceX(z) + 2) continue;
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
      p.y -= Math.sin(u * Math.PI) * 2.4 * (1 - v * 0.4);
      // creased cloth: a few long folds plus fine wrinkles
      p.x += 0.28 * Math.sin(u * 7.3 + v * 2.1);
      p.y += 0.20 * Math.sin(u * 11.0 + v * 5.4) + 0.12 * Math.sin(v * 9.5 - u * 3.0);
      p.z += 0.18 * Math.sin(v * 8.2 + u * 1.7);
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
  for (const [x, z, w, d] of [[-8, 22, 10, 7], [-7, 12, 9, 6], [-9, 32, 11, 8]]) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), whiteMat);
    step.position.set(x, -1.8, z);
    step.receiveShadow = true;
    scene.add(step);
  }

  // ---- Single forward axis: fly in along the cut face, no independent turn ----
  // Graybox navigates one axis (W in / S out). The camera always looks forward
  // along the path; the +4 -> +3 change of view comes from the path curving
  // north around the face, not from a camera swing.
  // One straight forward axis: no turn, and far enough east of the cut face
  // (face x ~ -10.7..-13.6) that the camera never clips its folds.
  const path = [
    [-2, 8.5, 46],
    [-2, 8.5, 40],
    [-2, 8.5, 34],
    [-2, 8.5, 28],
    [-2, 8.5, 22],
  ];
  // Look forward along the path (the shared rig's default intent). If the look
  // point collapses onto the camera at the last sample, keep facing north.
  function lookAt(p, ahead, target) {
    target.copy(ahead);
    const cam = stage.camera.position;
    if (target.distanceToSquared(cam) < 4) target.set(cam.x, cam.y - 0.6, cam.z - 24);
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
    { at: 0.55, name: '转过切面' },
    { at: 0.85, name: '材料地貌' },
  ],
  fog: { color: '#f4f3ee', near: 80, far: 260 },
  background: '#f4f3ee',
  sky: '#fbfaf6',
  ground: '#ded9cc',
  hemi: 1.15,
  sun: 1.5,
  sunColor: '#fff7ea',
  shadow: { left: -90, right: 90, top: 70, bottom: -50, near: 1, far: 260 },
  fov: 68,
  near: 0.05,
  far: 420,
  speed: 0.045,
  build,
};
