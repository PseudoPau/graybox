// G02 Tension — research host proxies.
//
// Two real host constructions plus one canopy mast, built as simplified STUDY
// PROXIES, not real G01 (paper geology) or G03 (assembly) generator output:
//
//   host A — pale layered "paper strata" cut block with a stepped/torn cut face,
//            banded sediment colours and rust-orange anchor rings.
//   host B — sage-green steel frame with X bracing and a large pale pipe with
//            orange coupling rings; anchor plates and rings on the net side.
//   host C — slim paper mast with a cantilever arm, used only by the canopy
//            preset to get non-coplanar anchors.
//
// Every host exposes named anchor slots in LOCAL space. `hostSystem.anchorsFor()`
// resolves them to world-space standard anchors so the tension kernel always
// receives the actual positions of the ring hardware on the moved host.
//
// Materials are intentionally simple MeshStandardMaterial colours matching the
// palette in docs: warm paper #e1dacb, sediment pink #d5a9ad, blue #a1b4c0,
// sand #cbb18c, sage #77836a, rust #b05a38, pipe white #e8e2d5.

import * as THREE from '../../../exhibition/vendor/three.module.js';

export const HOST_MATERIALS = Object.freeze({
  paper: { color: '#ede7da', roughness: 0.94, metalness: 0 },
  paperWarm: { color: '#e2d9c6', roughness: 0.95, metalness: 0 },
  sedimentPink: { color: '#d9bdb8', roughness: 0.92, metalness: 0 },
  sedimentBlue: { color: '#b3c3c8', roughness: 0.92, metalness: 0 },
  sedimentSand: { color: '#d2c39f', roughness: 0.93, metalness: 0 },
  paperEdge: { color: '#dcd2be', roughness: 0.9, metalness: 0 },
  sage: { color: '#77836a', roughness: 0.62, metalness: 0.18 },
  sageDark: { color: '#5d6752', roughness: 0.58, metalness: 0.22 },
  pipe: { color: '#e8e2d5', roughness: 0.7, metalness: 0.05 },
  rust: { color: '#b05a38', roughness: 0.52, metalness: 0.3 },
  rustDark: { color: '#8f4527', roughness: 0.5, metalness: 0.35 },
  bolt: { color: '#6d5a45', roughness: 0.45, metalness: 0.5 },
  iron: { color: '#6f5f4f', roughness: 0.5, metalness: 0.42 },
  ground: { color: '#efece2', roughness: 1, metalness: 0 },
});

const STRATA_STYLE = [
  { color: 'paper', y: 0.22, depth: 0.0, inset: 0.06 },
  { color: 'sedimentPink', y: 0.13, depth: 0.12, inset: 0.16 },
  { color: 'paperWarm', y: 0.2, depth: 0.03, inset: 0.03 },
  { color: 'sedimentBlue', y: 0.11, depth: 0.17, inset: 0.23 },
  { color: 'paper', y: 0.24, depth: 0.01, inset: 0.07 },
  { color: 'sedimentSand', y: 0.15, depth: 0.14, inset: 0.13 },
  { color: 'paperWarm', y: 0.19, depth: 0.05, inset: 0.19 },
  { color: 'sedimentPink', y: 0.1, depth: 0.19, inset: 0.27 },
  { color: 'paper', y: 0.23, depth: 0.02, inset: 0.05 },
  { color: 'sedimentBlue', y: 0.12, depth: 0.15, inset: 0.17 },
  { color: 'paperWarm', y: 0.18, depth: 0.06, inset: 0.11 },
  { color: 'sedimentSand', y: 0.13, depth: 0.11, inset: 0.21 },
  { color: 'paper', y: 0.2, depth: 0.03, inset: 0.06 },
  { color: 'paperWarm', y: 0.15, depth: 0.04, inset: 0.09 },
  { color: 'sedimentPink', y: 0.09, depth: 0.13, inset: 0.18 },
  { color: 'paper', y: 0.18, depth: 0.02, inset: 0.04 },
  { color: 'sedimentSand', y: 0.1, depth: 0.08, inset: 0.12 },
  { color: 'paperWarm', y: 0.14, depth: 0.03, inset: 0.07 },
];

function material(style) {
  return new THREE.MeshStandardMaterial({
    color: style.color,
    roughness: style.roughness,
    metalness: style.metalness,
    flatShading: false,
  });
}

const sharedMaterials = new Map();
function getMaterial(name) {
  if (!sharedMaterials.has(name)) sharedMaterials.set(name, material(HOST_MATERIALS[name]));
  return sharedMaterials.get(name);
}

function markShadows(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
  });
}

// A rust-orange anchor ring mounted on a host face: backing plate, boss, ring
// torus, four bolts and a short cable wrap. The ring centre is the anchor point
// the tension kernel consumes, so the net's head rope visibly meets the metal.
function createAnchorRing({ radius = 0.17, tube = 0.032, boltCount = 4, normal = [0, 0, 1] }) {
  const group = new THREE.Group();
  const axis = new THREE.Vector3(normal[0], normal[1], normal[2]).normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis);

  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.22, radius * 1.28, 0.045, 22),
    getMaterial('iron'),
  );
  plate.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
  plate.position.copy(axis.clone().multiplyScalar(-0.05));
  group.add(plate);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 10, 30), getMaterial('rust'));
  ring.quaternion.copy(quat);
  group.add(ring);

  const boss = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.42, radius * 0.55, 0.1, 12), getMaterial('iron'));
  boss.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
  boss.position.copy(axis.clone().multiplyScalar(-0.02));
  group.add(boss);

  // Two clamp ears gripping the ring so it reads as mounted hardware, not a wheel.
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.07, radius * 0.9, 0.05), getMaterial('iron'));
    ear.quaternion.copy(quat);
    const local = new THREE.Vector3(side * radius * 0.82, 0, 0);
    local.applyQuaternion(quat);
    ear.position.copy(local).add(axis.clone().multiplyScalar(-0.03));
    group.add(ear);
  }

  for (let i = 0; i < boltCount; i++) {
    const angle = (i / boltCount) * Math.PI * 2 + 0.4;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 6), getMaterial('bolt'));
    bolt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
    const local = new THREE.Vector3(Math.cos(angle) * radius * 1.08, Math.sin(angle) * radius * 1.08, 0);
    local.applyQuaternion(quat);
    bolt.position.copy(local).add(axis.clone().multiplyScalar(0.02));
    group.add(bolt);
  }
  // Two short wraps of rope over the ring: reads as the head rope tied off.
  const wrap = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.02, tube * 0.65, 8, 26), getMaterial('paperEdge'));
  wrap.quaternion.copy(quat);
  wrap.rotateOnAxis(new THREE.Vector3(1, 0, 0), 0.5);
  group.add(wrap);
  markShadows(group);
  return group;
}

// ------------------------------------------------------------------- host A --
// Layered paper block. The cut face is +X; layers step in/out along X and the
// sediment bands follow the layer colours.
function createPaperBlock(seed = 7) {
  const group = new THREE.Group();
  group.name = 'hostA-paper-strata';
  const width = 4.9; // along Z
  const depth = 3.6; // along X, back of the block
  const faceX = 0; // local cut-face plane
  const totalHeight = 3.6;
  const hash = (i, s) => {
    let n = (seed * 7919 + i * 104729 + s * 15485863) | 0;
    n = Math.imul(n ^ (n >>> 15), 0x7feb352d);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const smooth = (x) => 0.5 + 0.35 * Math.sin(x * 1.7 + 0.6) + 0.15 * Math.sin(x * 4.3 + 2.1);

  // Solid backing: the block is one object, not a pile of loose sheets.
  const back = new THREE.Mesh(new THREE.BoxGeometry(depth - 0.3, totalHeight, width), getMaterial('paperWarm'));
  back.position.set(faceX - 0.15 - (depth - 0.3) / 2, totalHeight / 2, 0);
  group.add(back);
  // A pale side panel on the far side, to give the block a second face.
  const side = new THREE.Mesh(new THREE.BoxGeometry(depth * 0.85, totalHeight * 0.94, 0.22), getMaterial('paper'));
  side.position.set(faceX - depth * 0.45, totalHeight * 0.47, -width / 2 + 0.1);
  group.add(side);

  // Front cut face: three broad terraces with contiguous strata. The terraces
  // give the block a cut-section silhouette; broad sediment bands sit inside the
  // terraces instead of a machined stripe grid.
  const terraces = [
    { y0: 0.0, y1: 1.25, front: 0.0 },
    { y0: 1.25, y1: 2.45, front: -0.22 },
    { y0: 2.45, y1: totalHeight, front: -0.09 },
  ];
  const bandColor = (yMid) => {
    if (yMid > 0.18 && yMid < 0.52) return 'sedimentPink';
    if (yMid > 1.05 && yMid < 1.42) return 'sedimentBlue';
    if (yMid > 2.1 && yMid < 2.36) return 'sedimentSand';
    if (yMid > 2.92 && yMid < 3.12) return 'sedimentPink';
    return 'paper';
  };
  let layer = 0;
  for (const terrace of terraces) {
    let y = terrace.y0;
    while (y < terrace.y1 - 0.005) {
      const h = Math.min(terrace.y1 - y, 0.12 + 0.16 * hash(layer, 5));
      const yMid = y + h / 2;
      const front = faceX + terrace.front + 0.012 * smooth(layer * 0.7);
      const backX = faceX - 0.24;
      const zJitter = (hash(layer, 2) - 0.5) * 0.1;
      const geo = new THREE.BoxGeometry(backX - front, h, width + zJitter * 2);
      const mesh = new THREE.Mesh(geo, getMaterial(bandColor(yMid)));
      mesh.position.set((front + backX) / 2, y + h / 2, zJitter * 0.6);
      group.add(mesh);
      // Thin bright cut lip on selected strata: exposed paper edge.
      if (layer % 6 === 1) {
        const lip = new THREE.Mesh(new THREE.BoxGeometry(0.045, h * 0.3, width * 0.96), getMaterial('paperEdge'));
        lip.position.set(front + 0.005, y + h * 0.38, zJitter * 0.6);
        group.add(lip);
      }
      y += h;
      layer++;
    }
  }
  // A few torn paper flaps peeling off the cut face: real depth at the edge.
  for (let i = 0; i < 5; i++) {
    const flap = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.08 + 0.18 * hash(i, 50), 0.28 + 0.6 * hash(i, 51)),
      getMaterial(i % 3 ? 'paper' : 'paperEdge'),
    );
    flap.position.set(faceX + 0.04 + 0.1 * hash(i, 52), 0.6 + 2.5 * hash(i, 53), (hash(i, 54) - 0.5) * width * 0.85);
    flap.rotation.y = (hash(i, 55) - 0.5) * 0.5;
    flap.rotation.x = (hash(i, 56) - 0.5) * 0.2;
    flap.rotation.z = (hash(i, 57) - 0.5) * 0.25;
    group.add(flap);
  }
  // A few torn paper flaps peeling off the cut face: real depth at the edge.
  for (let i = 0; i < 5; i++) {
    const flap = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.08 + 0.18 * hash(i, 50), 0.28 + 0.6 * hash(i, 51)),
      getMaterial(i % 3 ? 'paper' : 'paperEdge'),
    );
    flap.position.set(faceX + 0.04 + 0.1 * hash(i, 52), 0.6 + 2.5 * hash(i, 53), (hash(i, 54) - 0.5) * width * 0.85);
    flap.rotation.y = (hash(i, 55) - 0.5) * 0.5;
    flap.rotation.x = (hash(i, 56) - 0.5) * 0.2;
    flap.rotation.z = (hash(i, 57) - 0.5) * 0.25;
    group.add(flap);
  }
  // A few vertical hairline cracks across the cut face.
  for (let i = 0; i < 4; i++) {
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.6 + 1.1 * hash(i, 30), 0.012), getMaterial('paperEdge'));
    crack.position.set(faceX + 0.06, 0.75 + hash(i, 31) * 2.4, (hash(i, 32) - 0.5) * width * 0.8);
    group.add(crack);
  }
  // Torn paper sheets curling off the top edge.
  for (let i = 0; i < 3; i++) {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.5 + hash(i, 40) * 0.9, 0.03, 1.2 + hash(i, 41) * 1.6), getMaterial(i % 2 ? 'paper' : 'paperEdge'));
    sheet.position.set(faceX - 0.55 - hash(i, 42) * 0.8, totalHeight + 0.05 + hash(i, 43) * 0.18, (hash(i, 44) - 0.5) * 3.0);
    sheet.rotation.z = (hash(i, 45) - 0.5) * 0.25;
    sheet.rotation.y = (hash(i, 46) - 0.5) * 0.3;
    group.add(sheet);
  }
  // Pressed-paper plinth and a few shards at the foot.
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(depth + 0.5, 0.16, width + 0.5), getMaterial('paperEdge'));
  plinth.position.set(faceX - depth / 2 + 0.1, 0.08, 0);
  group.add(plinth);
  for (let i = 0; i < 5; i++) {
    const shard = new THREE.Mesh(
      new THREE.BoxGeometry(1.2 + hash(i, 9) * 2.2, 0.04, 0.9 + hash(i, 10) * 1.6),
      getMaterial(i % 2 ? 'paperWarm' : 'paperEdge'),
    );
    shard.position.set(faceX + 0.4 + hash(i, 11) * 1.3, 0.03 + i * 0.008, (hash(i, 12) - 0.5) * 4.2);
    shard.rotation.y = (hash(i, 13) - 0.5) * 0.9;
    group.add(shard);
  }

  // Anchor slots on the cut face (+X), four heights; ordered low -> high.
  const slotSpec = [
    { id: 'A.low', local: [0.09, 1.05, -0.5], normal: [1, 0, 0], kind: 'clamp' },
    { id: 'A.mid', local: [0.05, 1.9, 0.55], normal: [1, 0, 0], kind: 'ring' },
    { id: 'A.high', local: [0.14, 2.7, -0.75], normal: [1, 0, 0], kind: 'ring' },
    { id: 'A.top', local: [0.06, 3.45, 0.35], normal: [1, 0, 0], kind: 'ring' },
  ];
  const ringSlots = [];
  for (const slot of slotSpec) {
    const ring = createAnchorRing({ radius: slot.kind === 'clamp' ? 0.15 : 0.17, normal: slot.normal });
    ring.position.set(slot.local[0], slot.local[1], slot.local[2]);
    ring.name = slot.id;
    group.add(ring);
    ringSlots.push({ ...slot, radius: slot.kind === 'clamp' ? 0.15 : 0.17, host: 'paper-block' });
  }
  markShadows(group);
  group.userData.slots = ringSlots;
  group.userData.size = { width, depth, height: totalHeight };
  return group;
}

// ------------------------------------------------------------------- host B --
// Sage steel frame + pale pipe with orange couplings. The net side is -X; anchor
// plates and rings sit on that side at four heights.
function createSteelFrame(seed = 11) {
  const group = new THREE.Group();
  group.name = 'hostB-steel-frame';
  const frameX = 0;
  const postZ = [-1.15, 1.15];
  const height = 3.7;
  const postGeo = new THREE.BoxGeometry(0.22, height, 0.22);
  for (const z of postZ) {
    const post = new THREE.Mesh(postGeo, getMaterial('sage'));
    post.position.set(frameX, height / 2, z);
    group.add(post);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.5), getMaterial('sageDark'));
    foot.position.set(frameX, 0.08, z);
    group.add(foot);
  }
  const beamGeo = new THREE.BoxGeometry(0.18, 0.18, postZ[1] - postZ[0]);
  for (const y of [1.0, 2.05, 3.1, 3.6]) {
    const beam = new THREE.Mesh(beamGeo, getMaterial('sage'));
    beam.position.set(frameX, y, 0);
    group.add(beam);
  }
  // X bracing in the frame plane (YZ): two diagonals crossing between posts.
  const braceSpanZ = postZ[1] - postZ[0];
  const braceLen = Math.hypot(braceSpanZ, 2.1) + 0.08;
  const braceAngle = Math.atan2(2.1, braceSpanZ);
  for (const sign of [1, -1]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, braceLen), getMaterial('sageDark'));
    brace.position.set(frameX, 2.05, 0);
    brace.rotation.x = sign * braceAngle;
    group.add(brace);
  }
  // Node plates on the -X (net) side.
  for (const z of postZ) {
    for (const y of [1.0, 2.05, 3.1, 3.6]) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.34), getMaterial('sageDark'));
      plate.position.set(frameX - 0.14, y, z);
      group.add(plate);
    }
  }
  // Pale pipe running along Z behind the frame, with orange couplings and
  // U-brackets that actually tie it to the frame.
  const pipeX = 0.62;
  const pipeY = 2.3;
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 2.8, 26), getMaterial('pipe'));
  pipe.rotation.x = Math.PI / 2;
  pipe.position.set(pipeX, pipeY, 0);
  group.add(pipe);
  for (const z of [-1.1, 1.1]) {
    const coupling = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.26, 26), getMaterial('rust'));
    coupling.rotation.x = Math.PI / 2;
    coupling.position.set(pipeX, pipeY, z);
    group.add(coupling);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.05, 26), getMaterial('rustDark'));
    band.rotation.x = Math.PI / 2;
    band.position.set(pipeX, pipeY, z + 0.18);
    group.add(band);
  }
  // End flange and dark bore on the near pipe end.
  const endFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 26), getMaterial('rust'));
  endFlange.rotation.x = Math.PI / 2;
  endFlange.position.set(pipeX, pipeY, -1.44);
  group.add(endFlange);
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 22), getMaterial('iron'));
  bore.rotation.x = Math.PI / 2;
  bore.position.set(pipeX, pipeY, -1.52);
  group.add(bore);
  for (const z of [-0.9, 0.9]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.14), getMaterial('sageDark'));
    bracket.position.set(0.34, pipeY - 0.05, z);
    group.add(bracket);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), getMaterial('bolt'));
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(0.34, pipeY + 0.16, z);
    group.add(bolt);
  }
  // Small platform and rail on the far side, a construction reason for the frame.
  const platform = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 1.5), getMaterial('paperEdge'));
  platform.position.set(0.5, 1.55, 0.2);
  group.add(platform);
  const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.5), getMaterial('sageDark'));
  railTop.position.set(0.92, 2.4, 0.2);
  group.add(railTop);
  for (const z of [-0.5, 0.2, 0.9]) {
    const railPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.86, 0.05), getMaterial('sageDark'));
    railPost.position.set(0.92, 1.98, z);
    group.add(railPost);
  }
  // Diagonal service pipe dropping to the floor with an orange flange.
  const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.25, 18), getMaterial('pipe'));
  drop.position.set(1.05, 0.85, -1.5);
  drop.rotation.z = 0.32;
  group.add(drop);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 18), getMaterial('rust'));
  flange.position.set(1.26, 1.42, -1.5);
  flange.rotation.z = 0.32;
  group.add(flange);
  // Coiled hose on the frame side.
  for (let i = 0; i < 4; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.19 - i * 0.012, 0.026, 6, 20), getMaterial('rustDark'));
    coil.position.set(-0.02, 1.5 + i * 0.075, 1.32);
    coil.rotation.y = Math.PI / 2;
    group.add(coil);
  }
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 3.1), getMaterial('sageDark'));
  base.position.set(0, 0.09, 0);
  group.add(base);

  const slotSpec = [
    { id: 'B.low', local: [-0.16, 1.05, -0.5], normal: [-1, 0, 0], kind: 'clamp' },
    { id: 'B.mid', local: [-0.16, 2.0, 0.55], normal: [-1, 0, 0], kind: 'ring' },
    { id: 'B.high', local: [-0.16, 2.9, -0.7], normal: [-1, 0, 0], kind: 'ring' },
    { id: 'B.top', local: [-0.16, 3.45, 0.3], normal: [-1, 0, 0], kind: 'ring' },
  ];
  for (const slot of slotSpec) {
    const ring = createAnchorRing({ radius: slot.kind === 'clamp' ? 0.14 : 0.16, normal: slot.normal });
    ring.position.set(slot.local[0], slot.local[1], slot.local[2]);
    ring.name = slot.id;
    group.add(ring);
  }
  markShadows(group);
  group.userData.slots = slotSpec.map((slot) => ({ ...slot, radius: slot.kind === 'clamp' ? 0.14 : 0.16, host: 'steel-frame' }));
  group.userData.size = { width: 2.4, depth: 2.6, height };
  return group;
}

// ------------------------------------------------------------------- host C --
// Slim paper mast used by the canopy preset to reach non-coplanar anchors above
// the other two hosts.
function createMast() {
  const group = new THREE.Group();
  group.name = 'hostC-mast';
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 4.4, 18), getMaterial('paperWarm'));
  pole.position.y = 2.2;
  group.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.75, 0.22, 20), getMaterial('paperEdge'));
  base.position.y = 0.11;
  group.add(base);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.1), getMaterial('paperEdge'));
  arm.position.set(0, 4.05, 0.55);
  group.add(arm);
  // Cross fin to catch light and read as a built mast.
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.55), getMaterial('paper'));
  fin.position.set(0, 3.3, 0);
  fin.rotation.y = 0.4;
  group.add(fin);
  const slotSpec = [
    { id: 'C.mid', local: [0, 2.4, 0.05], normal: [0, 0, 1], kind: 'ring' },
    { id: 'C.top', local: [0, 4.05, 1.0], normal: [0, 0, 1], kind: 'ring' },
  ];
  for (const slot of slotSpec) {
    const ring = createAnchorRing({ radius: 0.15, normal: slot.normal });
    ring.position.set(slot.local[0], slot.local[1], slot.local[2]);
    ring.name = slot.id;
    group.add(ring);
  }
  markShadows(group);
  group.userData.slots = slotSpec.map((slot) => ({ ...slot, radius: 0.15, host: 'mast' }));
  group.userData.size = { width: 1.5, depth: 1.5, height: 4.4 };
  return group;
}

// ------------------------------------------------------------- host system ---

// Per-preset host placement and the anchor slots each host contributes. All
// host transforms are applied to THREE.Group objects; anchors are resolved from
// the actual world matrix so moving a host moves its attachment hardware.
export const PRESET_LAYOUTS = Object.freeze({
  'bridge-net': {
    hosts: {
      A: { position: [-3.8, 0, 0.1], rotationY: -0.3, slots: ['A.low', 'A.mid', 'A.top'] },
      B: { position: [3.85, 0, -0.05], rotationY: 0.3, slots: ['B.low', 'B.mid', 'B.top'] },
      C: { visible: false },
    },
    order: { side: 'left', left: ['A.low', 'A.mid', 'A.top'], right: ['B.low', 'B.mid', 'B.top'] },
  },
  'suspended-canopy': {
    hosts: {
      A: { position: [-3.75, 0, 0.35], rotationY: -0.46, slots: ['A.mid', 'A.top'] },
      B: { position: [3.85, 0, -0.2], rotationY: 0.42, slots: ['B.mid', 'B.top'] },
      C: { position: [0.4, 0, -3.8], rotationY: 0.1, slots: ['C.mid', 'C.top'] },
    },
    order: { order: ['B.mid', 'B.top', 'A.mid', 'A.top', 'C.mid', 'C.top'] },
  },
  'broken-weave': {
    hosts: {
      A: { position: [-3.95, 0, -0.3], rotationY: -0.28, slots: ['A.low', 'A.mid', 'A.high', 'A.top'] },
      B: { position: [4.0, 0, 0.3], rotationY: 0.28, slots: ['B.low', 'B.mid', 'B.high', 'B.top'] },
      C: { visible: false },
    },
    order: {
      side: 'left', left: ['A.low', 'A.mid', 'A.high', 'A.top'],
      right: ['B.low', 'B.mid', 'B.high', 'B.top'],
    },
  },
});

export function createHostSystem() {
  const root = new THREE.Group();
  root.name = 'g02-hosts';
  const hosts = {
    A: createPaperBlock(),
    B: createSteelFrame(),
    C: createMast(),
  };
  for (const key of Object.keys(hosts)) root.add(hosts[key]);

  // Movable state: B and C can be pushed apart / lifted by the lab controls so
  // the whole tension network has to re-find its shape against moved hardware.
  const offset = { spread: 0, lift: 0, shift: 0 };

  function applyLayout(presetName) {
    const layout = PRESET_LAYOUTS[presetName];
    if (!layout) throw new RangeError(`unknown preset layout "${presetName}"`);
    for (const key of ['A', 'B', 'C']) {
      const host = hosts[key];
      const spec = layout.hosts[key];
      if (!spec || spec.visible === false) {
        host.visible = false;
        continue;
      }
      host.visible = true;
      host.position.set(spec.position[0], spec.position[1], spec.position[2]);
      host.rotation.set(0, spec.rotationY || 0, 0);
      if (key === 'B') {
        host.position.x += offset.spread;
        host.position.y += offset.lift;
      }
      if (key === 'C') {
        host.position.z -= offset.spread * 0.8;
      }
      host.updateMatrixWorld(true);
    }
  }

  function setOffsets(next) {
    offset.spread = next.spread ?? offset.spread;
    offset.lift = next.lift ?? offset.lift;
    offset.shift = next.shift ?? offset.shift;
  }

  // Resolve the anchor slots of a preset into world-space standard anchors. The
  // metadata keeps the host/slot provenance so the evidence manifest can state
  // exactly which ring hardware each anchor is.
  function anchorsFor(presetName) {
    const layout = PRESET_LAYOUTS[presetName];
    const out = [];
    let orderCounter = 0;
    const order = layout.order;
    const slotOrder = (slotId) => {
      if (order.order) return order.order.indexOf(slotId);
      if (order.side === 'left') {
        const i = order.left.indexOf(slotId);
        return i >= 0 ? i : 100 + order.right.indexOf(slotId);
      }
      return orderCounter++;
    };
    for (const key of ['A', 'B', 'C']) {
      const host = hosts[key];
      const spec = layout.hosts[key];
      if (!spec || spec.visible === false) continue;
      host.updateMatrixWorld(true);
      const wanted = new Set(spec.slots);
      for (const slot of host.userData.slots) {
        if (!wanted.has(slot.id)) continue;
        const local = new THREE.Vector3(slot.local[0], slot.local[1], slot.local[2]);
        const world = host.localToWorld(local.clone());
        const normal = new THREE.Vector3(slot.normal[0], slot.normal[1], slot.normal[2])
          .transformDirection(host.matrixWorld).normalize();
        const side = key === 'C' ? 'none' : key === 'A' ? 'left' : 'right';
        const meta = {
          host: slot.host,
          slot: slot.id,
          side,
          kind: slot.kind,
          note: 'G02 study host proxy anchor; not a G03 engineering node',
        };
        if (layout.order.order) meta.order = slotOrder(slot.id);
        else meta.order = slotOrder(slot.id);
        out.push({
          id: slot.id,
          kind: slot.kind,
          position: [world.x, world.y, world.z],
          normal: [normal.x, normal.y, normal.z],
          radius: slot.radius,
          meta,
        });
      }
    }
    // Array order is host order; the kernel sorts by meta.order / meta.side.
    return out;
  }

  return {
    root,
    hosts,
    offset,
    applyLayout,
    setOffsets,
    anchorsFor,
    dispose() {
      root.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry?.dispose();
      });
      for (const m of sharedMaterials.values()) m.dispose();
      sharedMaterials.clear();
    },
  };
}
