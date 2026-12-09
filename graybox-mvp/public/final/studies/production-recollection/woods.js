import * as THREE from '../../../exhibition/vendor/three.module.js';

// Woods-like growth: a seeded generator that only builds from existing
// anchors. Each anchor grows torn plates, each plate is braced back to an old
// foot and tied with a cable, and every plate carries its own ink edge so the
// result reads as a drawing with local material, not a shaded prop.

export function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function concreteTexture(seed) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rand = seeded(seed);
  ctx.fillStyle = '#b7b1a0';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) {
    const shade = 140 + rand() * 70;
    ctx.fillStyle = `rgba(${shade},${shade - 4},${shade - 14},${.05 + rand() * .12})`;
    ctx.fillRect(rand() * 256, rand() * 256, 1 + rand() * 3, 1 + rand() * 3);
  }
  ctx.strokeStyle = 'rgba(60,58,50,.22)';
  ctx.lineWidth = .6;
  for (let y = 8; y < 256; y += 9) {
    ctx.beginPath();
    ctx.moveTo(0, y + rand() * 2);
    for (let x = 0; x <= 256; x += 16) ctx.lineTo(x, y + rand() * 1.6);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function createWoods(options) {
  const {anchors, feet, seed = 7, budget = 14, scale = 1, ink = '#2b2f2c'} = options;
  const rand = seeded(seed);
  const group = new THREE.Group();
  const texture = concreteTexture(seed);
  const surface = new THREE.MeshStandardMaterial({
    map: texture, color: '#cfc9b6', roughness: .86, metalness: .08,
    side: THREE.DoubleSide, flatShading: true,
  });
  const frame = new THREE.MeshStandardMaterial({color: '#3f4644', roughness: .9});
  const line = new THREE.LineBasicMaterial({color: ink, transparent: true, opacity: .82});
  const pieces = [];

  const v = (x, y, z) => new THREE.Vector3(x, y, z);

  function tornPlate(origin, direction, width, length, twist) {
    const geometry = new THREE.PlaneGeometry(width, length, 3, 3);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i);
      const tear = (rand() - .5) * .12 * width * (Math.abs(x) / width + .3);
      position.setZ(i, Math.sin(y / length * 2.4 + twist) * length * .06 + tear);
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.position.copy(origin);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), direction.clone().normalize());
    mesh.quaternion.copy(quaternion);
    mesh.rotateZ((rand() - .5) * .5);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), line);
    edge.position.copy(mesh.position);
    edge.quaternion.copy(mesh.quaternion);
    group.add(edge);
    pieces.push({mesh, edge, base: mesh.position.clone(), phase: rand() * 6.28});
    return mesh;
  }

  function strut(from, to, radius) {
    const length = from.distanceTo(to);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.15, length, 6), frame);
    bar.position.copy(from).add(to).multiplyScalar(.5);
    bar.quaternion.setFromUnitVectors(v(0, 1, 0), to.clone().sub(from).normalize());
    bar.castShadow = true;
    group.add(bar);
    return bar;
  }

  function cable(from, to) {
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]), line));
  }

  for (let i = 0; i < budget; i++) {
    const anchor = anchors[i % anchors.length];
    const origin = v(...anchor.p);
    const normal = v(...anchor.n).normalize();
    const spread = normal.clone().add(v((rand() - .5) * 1.3, (rand() - .5) * 1.1, (rand() - .5) * 1.3)).normalize();
    const length = scale * (.9 + rand() * 1.5);
    const width = scale * (.5 + rand() * .8);
    const plate = tornPlate(origin.clone().addScaledVector(spread, length * .45), spread, width, length, rand() * 3);
    const tip = origin.clone().addScaledVector(spread, length * .95);

    // A foot is always an old member: the plate falls back onto it.
    const foot = feet[Math.floor(rand() * feet.length)];
    const footPoint = v(...foot);
    const reach = tip.distanceTo(footPoint);
    if (reach < scale * 4.2 && rand() < .6) strut(tip, footPoint, .035 * scale);
    if (rand() < .7) cable(tip, footPoint);
    if (rand() < .5) {
      const second = feet[Math.floor(rand() * feet.length)];
      cable(origin.clone().addScaledVector(normal, .1), v(...second));
    }
    plate.userData.tip = tip;
  }

  function update(time) {
    for (const piece of pieces) {
      piece.mesh.position.copy(piece.base);
      piece.mesh.position.y += Math.sin(time * .5 + piece.phase) * .012 * scale;
      piece.edge.position.copy(piece.mesh.position);
    }
  }

  return {group, update, materials: [surface, frame, line]};
}

export function createCraft({scale = 1, seed = 3} = {}) {
  const rand = seeded(seed);
  const group = new THREE.Group();
  const texture = concreteTexture(seed + 11);
  const shell = new THREE.MeshStandardMaterial({map: texture, color: '#d3ccb8', roughness: .78, metalness: .14, flatShading: true});
  const frame = new THREE.MeshStandardMaterial({color: '#3c423f', roughness: .92});
  const line = new THREE.LineBasicMaterial({color: '#2b2f2c', transparent: true, opacity: .8});

  const cabin = new THREE.Mesh(new THREE.CylinderGeometry(.5, .36, 1.3, 10), shell);
  cabin.rotation.z = Math.PI / 2;
  group.add(cabin);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(.44, 12, 8, 0, Math.PI * 2, 0, Math.PI * .6), shell);
  cockpit.position.x = .85;
  group.add(cockpit);
  for (let i = 0; i < 3; i++) {
    const length = 1.6 + rand() * 1.2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(length, .07, .07), frame);
    bar.position.set(-.1 + i * .12, Math.sin(i * 1.7) * .55, Math.cos(i * 1.7) * .55);
    bar.rotation.set(0, i * 1.9, .2 + rand() * .2);
    group.add(bar);
  }
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(.86, .04, 8, 26), frame);
  hoop.rotation.x = Math.PI / 2;
  hoop.position.set(-.7, .25, 0);
  group.add(hoop);
  const tether = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, .5, 0), new THREE.Vector3(.35, 2.2, .2)]), line);
  group.add(tether);
  for (const part of [cabin, cockpit, hoop]) {
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(part.geometry), line);
    edge.position.copy(part.position);
    edge.rotation.copy(part.rotation);
    group.add(edge);
  }
  group.scale.setScalar(scale);
  return {group, materials: [shell, frame, line]};
}
