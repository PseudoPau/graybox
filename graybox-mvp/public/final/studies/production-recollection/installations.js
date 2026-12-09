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

  // ── grey: walls, folded plate, braces and growth, at 10^2 ─────────────────
  const grey = (() => {
    const g = new THREE.Group();
    g.position.set(1.3, -.35, -5.6);
    g.scale.setScalar(.32);
    const wallMat = new THREE.MeshStandardMaterial({color: '#8b8f88', roughness: .92});
    const wall = (x, z, w, d) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 7.2, d), wallMat);
      m.position.set(x, 3.2, z);
      g.add(m);
    };
    wall(9.2, 7.6, 20, 3.2);
    wall(-9.2, -7.6, 20, 3.2);
    wall(2.4, 4.4, 1.2, 5.6);
    wall(-2.4, -4.4, 1.2, 5.6);
    const plateMat = new THREE.MeshStandardMaterial({color: '#c9bda2', roughness: .9, side: THREE.DoubleSide, flatShading: true});
    const plate = new THREE.Mesh(new THREE.BoxGeometry(11, .18, 3), plateMat);
    plate.position.set(0, 8.2, 0);
    plate.rotation.set(.04, .2, .08);
    g.add(plate);
    for (const [x, z] of [[2.4, 5.6], [-2.4, -5.6]]) {
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, 8.6, 6), new THREE.MeshStandardMaterial({color: '#6f6a58'}));
      brace.position.set(x * .6, 4.2, z * .6);
      brace.rotation.set(z > 0 ? -.9 : .9, 0, 0);
      g.add(brace);
    }
    const growth = createWoods({
      seed: 21, budget: 8, scale: 1.4,
      anchors: [{p: [3.2, 9.4, 4.6], n: [-.6, .7, -.3]}, {p: [-3.2, 9.0, -4.6], n: [.6, .7, .3]}],
      feet: [[6.4, .2, 5.6], [-6.4, .2, -5.6]],
    });
    g.add(growth.group);
    group.add(g);
    return {g, growth};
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
