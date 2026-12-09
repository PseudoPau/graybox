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
  iron: { color: '#7d6b58', roughness: 0.5, metalness: 0.42 },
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
function createAnchorRing({ radius = 0.19, tube = 0.035, boltCount = 6, normal = [0, 0, 1] }) {
  const group = new THREE.Group();
  const axis = new THREE.Vector3(normal[0], normal[1], normal[2]).normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis);

  // Mounting plate straight on the host face.
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.24, radius * 1.3, 0.055, 26),
    getMaterial('iron'),
  );
  plate.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
  plate.position.copy(axis.clone().multiplyScalar(-0.06));
  group.add(plate);

  // Weld collar between plate and ring.
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.8, 0.16, 18), getMaterial('iron'));
  collar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
  collar.position.copy(axis.clone().multiplyScalar(-0.015));
  group.add(collar);

  // Rust ring: the actual attachment point the tension kernel consumes.
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 12, 34), getMaterial('rust'));
  ring.quaternion.copy(quat);
  group.add(ring);

  // Bolt circle.
  for (let i = 0; i < boltCount; i++) {
    const angle = (i / boltCount) * Math.PI * 2 + Math.PI / 6;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.07, 8), getMaterial('bolt'));
    bolt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
    const local = new THREE.Vector3(Math.cos(angle) * radius * 1.16, Math.sin(angle) * radius * 1.16, 0);
    local.applyQuaternion(quat);
    bolt.position.copy(local).add(axis.clone().multiplyScalar(0.02));
    group.add(bolt);
  }

  // Clamp stirrup over the ring: a curved strap with two bolt blocks. This is
  // what makes the ring read as mounted hardware rather than a floating wheel.
  const strap = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.08, tube * 0.4, 6, 18, Math.PI * 1.1), getMaterial('iron'));
  strap.quaternion.copy(quat);
  strap.rotateZ(Math.PI * 0.45);
  strap.position.copy(axis.clone().multiplyScalar(0.005));
  group.add(strap);
  for (const side of [-1, 1]) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.07), getMaterial('iron'));
    block.quaternion.copy(quat);
    const local = new THREE.Vector3(side * radius * 0.95, -radius * 0.55, 0);
    local.applyQuaternion(quat);
    block.position.copy(local).add(axis.clone().multiplyScalar(0.012));
    group.add(block);
  }

  // A single head-rope wrap around the ring; the finer lashing wraps are part of
  // the adapter-side rope termination at the actual rope direction.
  const wrap = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.01, tube * 0.4, 6, 22), getMaterial('paperEdge'));
  wrap.quaternion.copy(quat);
  wrap.position.copy(axis.clone().multiplyScalar(0.004));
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
  const width = 4.9;   // along Z
  const depth = 3.4;   // along X, back of the block
  const faceX = 0;     // local mean cut-face plane
  const totalHeight = 3.5;
  const hash = (i, s) => {
    let n = (seed * 7919 + i * 104729 + s * 15485863) | 0;
    n = Math.imul(n ^ (n >>> 15), 0x7feb352d);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const smooth = (x) => 0.5 + 0.34 * Math.sin(x * 1.13 + 0.6) + 0.16 * Math.sin(x * 2.7 + 2.1);

  // Solid backing built as three stepped cut blocks: the block silhouette is
  // itself cut/stepped, not a clean rectangular box.
  const steps = [
    { h: 1.35, d: depth, y0: 0.0 },
    { h: 1.25, d: depth * 0.9, y0: 1.35 },
    { h: totalHeight - 2.6, d: depth * 0.78, y0: 2.6 },
  ];
  for (const step of steps) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(step.d - 0.2, step.h, width), getMaterial('paperWarm'));
    back.position.set(faceX - 0.1 - (step.d - 0.2) / 2, step.y0 + step.h / 2, 0);
    group.add(back);
  }

  // The cut face is built as a handful of broad sediment bands. All thin strata
  // inside one band share the same front step, so the face reads as a stepped
  // geological cut with real layer thickness — not as a striped flat box.
  const BANDS = [
    { until: 0.28, color: 'paper', step: 0.02 },
    { until: 0.55, color: 'paperWarm', step: 0.07 },
    { until: 1.16, color: 'sedimentPink', step: 0.11 },
    { until: 1.5, color: 'paper', step: 0.04 },
    { until: 2.08, color: 'sedimentBlue', step: 0.12 },
    { until: 2.3, color: 'paperWarm', step: 0.06 },
    { until: 2.85, color: 'sedimentSand', step: 0.1 },
    { until: 3.02, color: 'paper', step: 0.03 },
    { until: 3.3, color: 'sedimentPink', step: 0.13 },
    { until: totalHeight, color: 'paperWarm', step: 0.05 },
  ];
  const bandAt = (yMid) => BANDS.find((b) => yMid <= b.until) || BANDS[BANDS.length - 1];
  let y = 0;
  let layer = 0;
  while (y < totalHeight - 0.01) {
    const h = Math.min(totalHeight - y, 0.1 + 0.12 * hash(layer, 5));
    const yMid = y + h / 2;
    const band = bandAt(yMid);
    const front = faceX + band.step + 0.012 * hash(layer, 6);
    const backX = faceX - 0.3;
    // Irregular cut outline: face width wanders slowly with height and also
    // breaks at band boundaries.
    const zSpan = width * (0.85 + 0.12 * smooth(layer * 0.21 + 4.1));
    const zCenter = (hash(layer, 8) - 0.5) * 0.5 + 0.28 * Math.sin(layer * 0.29);
    const geo = new THREE.BoxGeometry(backX - front, h, zSpan);
    const mesh = new THREE.Mesh(geo, getMaterial(band.color));
    mesh.position.set((front + backX) / 2, yMid, zCenter);
    mesh.rotation.y = (hash(layer, 3) - 0.5) * 0.012;
    group.add(mesh);
    y += h;
    layer++;
  }
  // A few thin exposed-paper ledges at band boundaries read as cut lips.
  for (const band of BANDS) {
    if (band.step < 0.09) continue;
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, width * 0.9), getMaterial('paperEdge'));
    lip.position.set(faceX + band.step + 0.005, band.until - 0.02, 0);
    group.add(lip);
  }
  // Ragged missing chunks along the top edge: the cut end is torn, not straight.
  for (let i = 0; i < 5; i++) {
    const bh = 0.18 + 0.4 * hash(i, 61);
    const chunk = new THREE.Mesh(new THREE.BoxGeometry(0.6 + 0.9 * hash(i, 62), bh, 0.7 + 1.4 * hash(i, 63)), getMaterial(i % 2 ? 'paper' : 'paperWarm'));
    chunk.position.set(faceX - 0.9 - 1.1 * hash(i, 64), totalHeight - 0.1 + bh * 0.4 + hash(i, 65) * 0.2, (hash(i, 66) - 0.5) * width * 0.85);
    chunk.rotation.z = (hash(i, 67) - 0.5) * 0.2;
    group.add(chunk);
  }
  // Side cut face on -Z: the same strata read from the side, giving the block
  // real thickness and a second legible cut section.
  let sy = 0, side = 0;
  while (sy < totalHeight - 0.02) {
    const h = Math.min(totalHeight - sy, 0.16 + 0.2 * hash(side, 21));
    const geo = new THREE.BoxGeometry(depth * 0.58, h, 0.07);
    const mesh = new THREE.Mesh(geo, getMaterial(bandAt(sy + h / 2).color));
    mesh.position.set(faceX - depth * 0.34, sy + h / 2, -width / 2 - 0.02 + (hash(side, 22) - 0.5) * 0.08);
    group.add(mesh);
    sy += h;
    side++;
  }
  // Ragged paper lip along the top cut edge.
  for (let i = 0; i < 5; i++) {
    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.55 + hash(i, 40) * 0.8, 0.035, 0.9 + hash(i, 41) * 1.3),
      getMaterial(i % 2 ? 'paper' : 'paperEdge'),
    );
    sheet.position.set(faceX - 0.6 - hash(i, 42) * 0.8, totalHeight + 0.03 + hash(i, 43) * 0.14, (hash(i, 44) - 0.5) * 2.6);
    sheet.rotation.z = (hash(i, 45) - 0.5) * 0.3;
    sheet.rotation.y = (hash(i, 46) - 0.5) * 0.35;
    group.add(sheet);
  }
  // Pressed-paper plinth (structural base; no scattered debris on the floor).
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(depth + 0.4, 0.15, width + 0.4), getMaterial('paperEdge'));
  plinth.position.set(faceX - depth / 2 + 0.1, 0.075, 0);
  group.add(plinth);

  // Anchor slots stand proud of the irregular cut face on short mounting
  // brackets; the rust ring faces the gap and the net's head rope ties to it.
  const slotSpec = [
    { id: 'A.low', local: [0.62, 1.05, -0.5], normal: [1, 0, 0], kind: 'clamp' },
    { id: 'A.mid', local: [0.62, 1.9, 0.55], normal: [1, 0, 0], kind: 'ring' },
    { id: 'A.high', local: [0.62, 2.7, -0.75], normal: [1, 0, 0], kind: 'ring' },
    { id: 'A.top', local: [0.62, 3.45, 0.35], normal: [1, 0, 0], kind: 'ring' },
  ];
  const ringSlots = [];
  for (const slot of slotSpec) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.15, 0.15), getMaterial('iron'));
    bracket.position.set(0.18, slot.local[1], slot.local[2]);
    group.add(bracket);
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.3), getMaterial('iron'));
    gusset.position.set(0.48, slot.local[1] - 0.09, slot.local[2]);
    group.add(gusset);
    const ring = createAnchorRing({ radius: slot.kind === 'clamp' ? 0.17 : 0.19, normal: slot.normal });
    ring.position.set(slot.local[0], slot.local[1], slot.local[2]);
    ring.name = slot.id;
    group.add(ring);
    ringSlots.push({ ...slot, radius: slot.kind === 'clamp' ? 0.17 : 0.19, host: 'paper-block' });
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
    for (const y of [1.0, 2.05, 3.1]) {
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
  // Bolted base plates under each post (G03-like tower foot detail).
  for (const z of postZ) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.62), getMaterial('sage'));
    plate.position.set(frameX, 0.21, z);
    group.add(plate);
    for (const [dx, dz] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), getMaterial('bolt'));
      bolt.position.set(frameX + dx, 0.27, z + dz);
      group.add(bolt);
    }
  }
  // Diamond gusset plates at the post/beam joints on both faces.
  for (const z of postZ) {
    for (const y of [1.0, 2.05, 3.1]) {
      for (const side of [-1, 1]) {
        const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.3), getMaterial('sageDark'));
        gusset.rotation.x = Math.PI / 4;
        gusset.position.set(frameX + side * 0.1, y, z);
        group.add(gusset);
      }
    }
  }
  // A secondary tie beam and its node plates, so the frame reads as a built
  // support rather than a bare portal.
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, postZ[1] - postZ[0]), getMaterial('sageDark'));
  tie.position.set(frameX + 0.3, 2.62, 0);
  group.add(tie);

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
