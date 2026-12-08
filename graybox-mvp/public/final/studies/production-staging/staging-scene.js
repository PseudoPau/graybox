// The B staging composition, shared by the isolated study page and the flight
// scene so the prototype is not redrawn when it is put back into the world.
//
// Everything is built at "table" scale: the platform is 7.4 × 4.8 units, the
// black specimen is about 2 units tall. Callers scale the returned group.

export function createStaging({THREE, materials = [], imagePath = '../relational-phase-b/assets/targets/storyboard-v1.png'}) {
  const group = new THREE.Group();
  const palette = {
    paper: 0xe9e3d6, chalk: 0xd5d0b7, stone: 0xb4b8a4, deep: 0x566b5e,
    ochre: 0xc2764f, black: 0x050706, graphite: 0x6c7468,
  };
  const mat = (color, options = {}) => {
    const material = new THREE.MeshLambertMaterial({color, ...options});
    materials.push(material);
    return material;
  };
  const chalk = mat(palette.chalk), stone = mat(palette.stone), deep = mat(palette.deep), black = mat(palette.black);
  const TABLE_TOP = .92, TABLE_W = 7.4, TABLE_D = 4.8;

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(TABLE_W - .5, .8, TABLE_D - .5), stone);
  plinth.position.set(0, .4, 0);
  plinth.castShadow = plinth.receiveShadow = true;
  group.add(plinth);

  const top = new THREE.Mesh(new THREE.BoxGeometry(TABLE_W, .16, TABLE_D), chalk);
  top.position.set(0, TABLE_TOP, 0);
  top.castShadow = top.receiveShadow = true;
  group.add(top);

  const drawnLine = (points, color) => {
    const geometry = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(...p)));
    const material = new THREE.LineBasicMaterial({color});
    materials.push(material);
    const line = new THREE.Line(geometry, material);
    group.add(line);
    return line;
  };
  const t = TABLE_TOP + .09;
  drawnLine([[-TABLE_W / 2, t, -TABLE_D / 2], [TABLE_W / 2, t, -TABLE_D / 2], [TABLE_W / 2, t, TABLE_D / 2], [-TABLE_W / 2, t, TABLE_D / 2], [-TABLE_W / 2, t, -TABLE_D / 2]], 0x8d8a7b);

  const box = (data, material, rotation = [0, 0, 0]) => {
    const [x, y, z, w, h, d] = data;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // 01 Black specimen, cut by three plates that are not parallel.
  const specimen = new THREE.Group();
  specimen.position.set(-2.05, TABLE_TOP + .08, -.25);
  specimen.rotation.y = .22;
  group.add(specimen);
  const core = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.35, .30), black);
  core.position.y = 1.18;
  core.castShadow = true;
  specimen.add(core);
  [.5, 1.05, 1.6].forEach((y, i) => {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(3.0 - i * .42, .04, 1.9 - i * .26), chalk);
    plate.position.set(.1 - i * .12, y, .18 + i * .16);
    plate.rotation.y = -.16 + i * .17;
    plate.rotation.z = .02 - i * .015;
    plate.castShadow = true;
    specimen.add(plate);
  });

  // 02 Failed opening: the arch that stayed a wall.
  const openingGeometry = new THREE.CylinderGeometry(.78, .78, 1.7, 28, 1, true, Math.PI * .18, Math.PI * 1.1);
  const opening = new THREE.Mesh(openingGeometry, mat(palette.paper, {side: THREE.DoubleSide}));
  opening.position.set(1.5, TABLE_TOP + .93, -.9);
  opening.rotation.set(0, .95, 0);
  opening.castShadow = true;
  group.add(opening);
  const openingEdge = new THREE.LineSegments(new THREE.EdgesGeometry(openingGeometry), new THREE.LineBasicMaterial({color: palette.graphite}));
  materials.push(openingEdge.material);
  openingEdge.position.copy(opening.position);
  openingEdge.rotation.copy(opening.rotation);
  group.add(openingEdge);

  // 03 Steps up to the platform, cut into its front-left corner.
  for (let i = 0; i < 4; i++) {
    box([-2.6 + i * .42, .1 + i * .21, TABLE_D / 2 + .62 - i * .42, .42, .21, .42 + i * .42], i % 2 ? chalk : stone);
  }

  // 04 Folded sheet lifted on a support.
  const sheetGeometry = new THREE.BufferGeometry();
  {
    const nu = 26, nv = 18, positions = [], indices = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu - .5, v = j / nv - .5;
      const fold = Math.abs(u) > .16 ? (Math.abs(u) - .16) * .34 : 0;
      positions.push(u * 1.5, v * 1.0 + fold * 1.2 + .05 * Math.sin(u * 9), fold * .8 + v * .18);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1;
      indices.push(a, c, b, b, c, c + 1);
    }
    sheetGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    sheetGeometry.setIndex(indices);
    sheetGeometry.computeVertexNormals();
  }
  const sheet = new THREE.Mesh(sheetGeometry, mat(palette.paper, {side: THREE.DoubleSide}));
  sheet.position.set(-.15, TABLE_TOP + .42, 1.15);
  sheet.rotation.set(-.5, .34, .18);
  sheet.castShadow = true;
  group.add(sheet);
  box([-.15, TABLE_TOP + .19, 1.15, .05, .34, .05], stone);

  // 05 A paper boat, the same folded language as the deep world.
  const boat = new THREE.BufferGeometry();
  {
    const v = [[0, 0, -.42], [0, 0, .42], [0, .26, 0], [.34, 0, 0], [-.34, 0, 0]];
    boat.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3));
    boat.setIndex([0, 1, 2, 3, 1, 0, 4, 0, 1]);
    boat.computeVertexNormals();
  }
  const boatMesh = new THREE.Mesh(boat, mat(palette.paper, {side: THREE.DoubleSide}));
  boatMesh.position.set(2.15, TABLE_TOP + .34, 1.15);
  boatMesh.rotation.set(.06, .5, .02);
  boatMesh.scale.setScalar(1.6);
  boatMesh.castShadow = true;
  group.add(boatMesh);

  // 06 Image wall, framed as a survey sheet.
  const wall = new THREE.Group();
  wall.position.set(.2, TABLE_TOP + 2.35, -2.55);
  wall.rotation.y = -.06;
  group.add(wall);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.7), mat(0xf1ece0));
  board.receiveShadow = true;
  wall.add(board);
  new THREE.TextureLoader().load(imagePath, texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    const image = new THREE.Mesh(new THREE.PlaneGeometry(3.85, 2.42), mat(0xffffff, {map: texture}));
    image.position.z = .012;
    wall.add(image);
  });
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(4.2, 2.7)), new THREE.LineBasicMaterial({color: palette.graphite}));
  materials.push(frame.material);
  wall.add(frame);

  // 07 Components: rail, rods, three volumes and one measure.
  box([0, TABLE_TOP + 2.02, -.55, 6.4, .05, .05], deep);
  [[-2.9, TABLE_TOP + 1.0, -.55], [2.9, TABLE_TOP + 1.0, -.55]].forEach(([x, y, z]) => {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.032, .032, 2.0, 10), deep);
    rod.position.set(x, y, z);
    rod.castShadow = true;
    group.add(rod);
  });
  [[2.35, .28, -.3], [2.65, .2, .6], [-2.75, .22, 1.5]].forEach(([x, size, z]) => {
    box([x, TABLE_TOP + size / 2 + .08, z, size, size, size], stone);
  });
  drawnLine([[-3.2, t + .002, 1.9], [3.2, t + .002, 1.9]], palette.ochre);
  drawnLine([[3.2, t + .002, 1.86], [3.2, t + .002, 1.94]], palette.ochre);
  drawnLine([[-3.2, t + .002, 1.86], [-3.2, t + .002, 1.94]], palette.ochre);

  return {group, sheet};
}
