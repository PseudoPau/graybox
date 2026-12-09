import * as THREE from '../../../exhibition/vendor/three.module.js';
import { createWoods, createCraft } from './woods.js';

// The three new scenes as places inside the one continuous world. Each keeps
// its own geometry and scale, sits where the flight passes that scale, and is
// built from the same woods kit the standalone slices use.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export function installScenes(scene, THREE_) {
  const group = new THREE.Group();
  group.name = 'installations';
  scene.add(group);

  // ── hill: cave, seep, basin and platform, at 10^6 ─────────────────────────
  const hill = (() => {
    const g = new THREE.Group();
    g.position.set(12, 2, 220);
    g.scale.setScalar(.45);
    g.rotation.y = .35;
    const H = (x, z) => 6.4 * smooth((-x - 2) / 17) + 1.0 * smooth(1 - Math.abs(x + 8) / 5) * smooth(1 - Math.abs(z - 5) / 6)
      - 1.5 * smooth(1 - Math.abs(x - 4) / 7) * smooth(1 - Math.abs(z) / 6);
    const geo = new THREE.PlaneGeometry(90, 70, 60, 48);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i, H(x, z));
      const c = new THREE.Color('#8d9670').lerp(new THREE.Color('#6e7a5c'), smooth((H(x, z) - 2) / 5));
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({vertexColors: true, roughness: .96}));
    terrain.receiveShadow = true;
    g.add(terrain);

    const water = new THREE.Mesh(new THREE.CircleGeometry(11, 32), new THREE.MeshStandardMaterial({
      color: '#6f9b96', roughness: .35, metalness: .1, transparent: true, opacity: .75,
    }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(4, -.42, 0);
    g.add(water);

    const caveY = H(-19, 0) + 1.55;
    const cave = new THREE.Mesh(new THREE.CircleGeometry(2.05, 24), new THREE.MeshBasicMaterial({color: '#1a201f'}));
    cave.position.set(-18.4, caveY, 0);
    cave.rotation.y = Math.PI / 2;
    g.add(cave);
    const rockBand = new THREE.Mesh(new THREE.TorusGeometry(2.6, .5, 6, 20, Math.PI * 1.1),
      new THREE.MeshStandardMaterial({color: '#6b6252', roughness: .95, flatShading: true}));
    rockBand.position.set(-18.1, caveY, 0);
    rockBand.rotation.set(0, Math.PI / 2, Math.PI * .42);
    g.add(rockBand);

    const deckY = H(-7.5, 6) + 1.05;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(11, .22, 3.2), new THREE.MeshStandardMaterial({color: '#9b8a67', roughness: .9}));
    deck.position.set(-8, deckY, 6);
    g.add(deck);
    for (const [dx, dz] of [[-4.8, -1.2], [4.8, -1.2], [-4.8, 1.2], [4.8, 1.2]]) {
      const px = -8 + dx, pz = 6 + dz, h = deckY - H(px, pz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.12, .15, h, 6), new THREE.MeshStandardMaterial({color: '#6f6350'}));
      post.position.set(px, H(px, pz) + h / 2, pz);
      g.add(post);
    }
    const rocks = new THREE.MeshStandardMaterial({color: '#7d7b6c', roughness: .98, flatShading: true});
    let seed = 91;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 8; i++) {
      const x = -5 + rand() * 5.5, z = (rand() - .5) * 9, r = .4 + rand() * .9;
      const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), rocks);
      rock.position.set(x, H(x, z) + r * .5, z);
      g.add(rock);
    }

    const growth = createWoods({
      seed: 43, budget: 8, scale: 1.1,
      anchors: [
        {p: [-18.2, caveY + 1.9, 1.1], n: [.7, .5, -.2]},
        {p: [-17.9, caveY + .6, -1.2], n: [.8, .1, .3]},
      ],
      feet: [
        [-16.2, H(-16.2, 1.4) + .2, 1.4],
        [-16.8, H(-16.8, -.8) + .2, -.8],
        [-15.4, H(-15.4, .4) + .2, .4],
      ],
    });
    g.add(growth.group);
    const craft = createCraft({scale: 1.0, seed: 9});
    craft.group.position.set(-17.1, caveY - .5, .6);
    g.add(craft.group);
    group.add(g);
    return {g, growth, craft, H};
  })();

  // ── gorge: terrain cut by water, walls with a staggered gap, a folded
  // plate lodged in the gap — built where the outward flight passes (e≈-0.35).
  const grey = (() => {
    const g = new THREE.Group();
    g.position.set(0, -4, 130);
    g.scale.setScalar(9);
    const earth = new THREE.MeshStandardMaterial({color: '#8d8a72', roughness: .97, flatShading: true});
    const wallMat = new THREE.MeshStandardMaterial({color: '#9a978a', roughness: .93});

    // Two banks, cut by the channel; tops are irregular so the cut reads.
    for (const side of [-1, 1]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.8, 11), earth);
      bank.position.set(side * 4.6, .1, 0);
      bank.rotation.z = side * .02;
      g.add(bank);
      for (let i = 0; i < 6; i++) {
        const block = new THREE.Mesh(new THREE.BoxGeometry(.9 + i * .12, .5, 1.4), earth);
        block.position.set(side * (2.6 + (i % 3) * .9), .9 + (i % 2) * .2, -4 + i * 1.6);
        block.rotation.set(0, .2 * i, side * .05);
        g.add(block);
      }
    }

    // One water level through the whole cut.
    const water = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 12), new THREE.MeshStandardMaterial({
      color: '#5f7f7c', roughness: .28, metalness: .18, transparent: true, opacity: .82,
    }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -.18, 0);
    g.add(water);

    // Walls along the cut, staggered so the channel narrows to one gap.
    const wall = (x, z, len) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(.35, 1.5, len), wallMat);
      w.position.set(x, .75, z);
      g.add(w);
    };
    wall(-2.15, 2.6, 6.4);
    wall(2.15, -2.6, 6.4);
    wall(-2.15, -3.2, 2.2);
    wall(2.15, 3.2, 2.2);

    // The folded plate in the gap, braced back to both walls.
    const fold = new THREE.Mesh(new THREE.BoxGeometry(4.9, .14, 3.1), new THREE.MeshStandardMaterial({
      color: '#c2b393', roughness: .9, side: THREE.DoubleSide, flatShading: true,
    }));
    fold.position.set(0, 1.35, .2);
    fold.rotation.set(.05, .12, .06);
    g.add(fold);
    for (const [x, z] of [[-2.15, 1.4], [2.15, -1.4]]) {
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 2.1, 6), new THREE.MeshStandardMaterial({color: '#5e5a49'}));
      brace.position.set(x * .55, .75, z * .55);
      brace.rotation.set(z > 0 ? .7 : -.7, 0, x > 0 ? -.5 : .5);
      g.add(brace);
    }

    const growth = createWoods({
      seed: 31, budget: 9, scale: .8,
      anchors: [
        {p: [-2.1, 1.3, 4.2], n: [.4, .7, -.2]},
        {p: [2.1, 1.2, -4.0], n: [-.4, .7, .2]},
      ],
      feet: [[-3.4, .2, 4.8], [3.4, .2, -4.8], [-3.0, .2, -2.0]],
    });
    g.add(growth.group);
    // Draft: not mounted until the cut is made in the world's own terrain.
    if (false) group.add(g);
    return {g, growth};
  })();

  // ── ridge and cut: terrain raised on the world's ground at the outward
  // band, then cut through along the flight axis. Water sits at one level in
  // the cut; the gap, plate and growth stand on the cut banks.
  const cut = (() => {
    scene.updateMatrixWorld(true);
    const raycaster = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    const sample = (x, z) => {
      raycaster.set(new THREE.Vector3(x, 400, z), down);
      const hits = raycaster.intersectObjects(scene.children, true)
        .filter(h => h.object.isMesh && !h.object.userData.installation);
      return hits.length ? hits[0].point.y : -40;
    };
    const groundY = Math.min(sample(0, 60), sample(0, 100), sample(0, 140));

    const W = 120, L = 240, segX = 60, segZ = 90;
    const floorY = -6, wallTop = 14, halfChannel = 14;
    const geo = new THREE.PlaneGeometry(W, L, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, colors = [];
    const earth = new THREE.Color('#7d7663'), cutStone = new THREE.Color('#8f8a79');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const inCut = Math.abs(x) < halfChannel ? 1 : Math.max(0, 1 - (Math.abs(x) - halfChannel) / 26);
      const along = Math.min(1, Math.max(0, (z + L / 2) / 30), Math.max(0, (L / 2 - z) / 30));
      const ridge = wallTop * Math.min(1, along) * (1 - inCut);
      const channelFloor = floorY + Math.max(0, Math.abs(x) - halfChannel) * .35;
      const y = Math.max(channelFloor, groundY + ridge);
      pos.setY(i, y);
      const c = earth.clone().lerp(cutStone, 1 - Math.min(1, Math.abs(x) / halfChannel));
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({vertexColors: true, roughness: .97, flatShading: true}));
    terrain.position.set(0, 0, 100);
    terrain.userData.installation = true;
    terrain.receiveShadow = true;
    group.add(terrain);

    // One water level through the whole cut.
    const water = new THREE.Mesh(new THREE.PlaneGeometry(halfChannel * 2 + 2, L - 40), new THREE.MeshStandardMaterial({
      color: '#587c78', roughness: .26, metalness: .2, transparent: true, opacity: .86,
    }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, floorY + 1.2, 100);
    water.userData.installation = true;
    group.add(water);

    // The narrow point: two walls, the folded plate and its braces.
    const wallMat = new THREE.MeshStandardMaterial({color: '#a29c8b', roughness: .93});
    const wall = (x, z, len) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(2, 20, len), wallMat);
      w.position.set(x, floorY + 11, z);
      w.userData.installation = true;
      group.add(w);
    };
    wall(-9, 96, 30);
    wall(9, 104, 30);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(21, .6, 10), new THREE.MeshStandardMaterial({
      color: '#c3b494', roughness: .9, side: THREE.DoubleSide, flatShading: true,
    }));
    plate.position.set(0, wallTop - 1, 100);
    plate.rotation.set(.05, .16, .04);
    plate.userData.installation = true;
    group.add(plate);
    for (const [x, z] of [[-9, 96], [9, 104]]) {
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(.18, .24, 14, 6), new THREE.MeshStandardMaterial({color: '#57513f'}));
      brace.position.set(x * .72, floorY + 6.5, z);
      brace.rotation.set(z > 100 ? .62 : -.62, 0, x > 0 ? -.5 : .5);
      brace.userData.installation = true;
      group.add(brace);
    }
    const growth = createWoods({
      seed: 61, budget: 10, scale: 3.4,
      anchors: [
        {p: [-9, wallTop - 3, 86], n: [.5, .5, -.3]},
        {p: [9, wallTop - 4, 114], n: [-.5, .5, .3]},
      ],
      feet: [[-13, floorY + 1, 92], [13, floorY + 1, 108]],
    });
    growth.group.userData.installation = true;
    group.add(growth.group);
    return {g: terrain, growth, floorY, wallTop, groundY};
  })();

  // ── letter: a flap torn from the black face, still attached at its root ────
  const letter = (() => {
    const g = new THREE.Group();
    const segments = 18, width = 2.6;
    const positions = [], colors = [], indices = [];
    const dark = new THREE.Color('#1a1d1a'), paper = new THREE.Color('#d8c9a4');
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const z = .9 + t * 4.6;
      const y = .06 + Math.sin(t * Math.PI) * .55 * (1 - t) + (t > .6 ? (t - .6) * .5 : 0);
      const half = width / 2 * (1 - t * .35);
      const lift = t > .75 ? (t - .75) * 1.6 : 0;
      for (const side of [-1, 1]) {
        positions.push(side * half, y + lift * (side < 0 ? .8 : .2), z);
        const c = dark.clone().lerp(paper, .25 + t * .75);
        colors.push(c.r, c.g, c.b);
      }
      if (i < segments) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const flap = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: .92, side: THREE.DoubleSide,
    }));
    flap.castShadow = flap.receiveShadow = true;
    g.add(flap);
    const stamp = new THREE.Mesh(new THREE.PlaneGeometry(.22, .18), new THREE.MeshBasicMaterial({color: '#a14959', transparent: true, opacity: .85}));
    stamp.rotation.x = -Math.PI / 2;
    stamp.position.set(.5, .1, 3.4);
    g.add(stamp);
    group.add(g);
    return {g, flap};
  })();

  if (typeof window !== 'undefined') window.__instCut = {cut, hill, grey, letter};
  return {
    group, hill, grey, letter,
    update(t) {
      hill.growth.update(t);
      hill.craft.group.position.y = hill.craft.group.position.y; // hover handled below
      hill.craft.group.rotation.y = 1.1 + Math.sin(t * .19) * .1;
      grey.growth.update(t);
    },
  };
}
