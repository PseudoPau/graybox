// D-004 · 比例尺 / boxwood triangular architect's scale.
// Three faces, six scales (1:20 1:25 1:50 1:75 1:100 1:125), brass end caps,
// coloured face inlay, engraved metre graduations. Length 300 mm.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { extrudedShape, roundedPolygon, cylinder, seatOnOrigin, disposeTree } from '../../generators/geo.mjs'
import { linearScale } from '../../generators/marks.mjs'

const L = 0.3
const SIDE = 0.03
const HEIGHT = SIDE * Math.sqrt(3) / 2

const SPECS = [
  // face, edge (+1 = local +Y edge), denominator, real tick (m), real label step (m)
  { face: 'AB', edge: +1, den: 100, tickM: 1, labelM: 5 },
  { face: 'AB', edge: -1, den: 125, tickM: 1, labelM: 5 },
  { face: 'BC', edge: +1, den: 20, tickM: 0.1, labelM: 1 },
  { face: 'BC', edge: -1, den: 25, tickM: 0.1, labelM: 1 },
  { face: 'CA', edge: +1, den: 50, tickM: 0.5, labelM: 2 },
  { face: 'CA', edge: -1, den: 75, tickM: 0.5, labelM: 2.5 },
]

function fmt(v) {
  const r = Math.round(v * 10) / 10
  return Number.isInteger(r) ? String(r) : r.toFixed(1)
}

export function create({ THREE: T, id = 'D-004', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id
  const body = new T.Group(); body.name = 'triangular-scale'; root.add(body)

  const A = [-SIDE / 2, 0], B = [SIDE / 2, 0], C = [0, HEIGHT]
  const shape = roundedPolygon(T, [A, B, C], 0.0007)
  const bodyGeo = extrudedShape(T, shape, { t: L, bevel: 0.00045, bevelSegments: 2, curveSegments: 6 })
  // Extrude is centred on Z; the shape itself sits with its base at y=0.
  const bodyMesh = new T.Mesh(bodyGeo, mats.wood)
  bodyMesh.name = 'body'
  body.add(bodyMesh)

  const faces = {
    AB: { a: A, b: B, n: [0, -1], inlay: 0x4a443a },
    BC: { a: B, b: C, n: [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)], inlay: 0x873227 },
    CA: { a: C, b: A, n: [-Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)], inlay: 0x45605d },
  }

  for (const [name, f] of Object.entries(faces)) {
    const cx = (f.a[0] + f.b[0]) / 2, cy = (f.a[1] + f.b[1]) / 2
    const zAxis = new T.Vector3(f.n[0], f.n[1], 0).normalize()
    const xAxis = new T.Vector3(0, 0, 1)
    const yAxis = new T.Vector3().crossVectors(zAxis, xAxis).normalize()
    const basis = new T.Matrix4().makeBasis(xAxis, yAxis, zAxis)

    const faceGroup = new T.Group()
    faceGroup.name = 'face-' + name
    faceGroup.quaternion.setFromRotationMatrix(basis)
    faceGroup.position.set(cx + f.n[0] * 0.00062, cy + f.n[1] * 0.00062, 0)
    body.add(faceGroup)

    // Coloured centre inlay identifies the face and acts as the pin groove.
    const inlayMat = new T.MeshStandardMaterial({ color: f.inlay, roughness: 0.42, metalness: 0.05 })
    const inlay = new T.Mesh(new T.BoxGeometry(L - 0.012, 0.0012, 0.00028), inlayMat)
    inlay.position.set(0, 0, 0.00016)
    inlay.name = 'inlay-' + name
    faceGroup.add(inlay)

    // Two scales per face, one along each long edge.
    for (const spec of SPECS.filter(s => s.face === name)) {
      const edgeY = spec.edge * (SIDE / 2 - 0.0012)
      const scale = linearScale(T, {
        length: L - 0.008,
        tickStep: spec.tickM / spec.den,
        majorEvery: 5,
        longEvery: 10,
        labelEvery: Math.max(1, Math.round(spec.labelM / spec.tickM)),
        labelScale: 1,
        tickHeight: 0.0016,
        majorHeight: 0.0024,
        longHeight: 0.0033,
        textSize: 0.0023,
        stroke: 0.00016,
        labelGap: 0.0011,
        labelFormat: v => fmt(v * spec.den),
        material: mats.ink,
      })
      const holder = new T.Group()
      holder.position.set(spec.edge < 0 ? (L - 0.008) / 2 : -(L - 0.008) / 2, edgeY, 0.00002)
      if (spec.edge < 0) holder.rotation.z = Math.PI
      holder.add(scale)
      holder.name = `scale-${spec.den}`
      faceGroup.add(holder)
    }
  }

  // Brass end caps with two screws each.
  const capShape = roundedPolygon(T, [
    [A[0] * 0.985, 0.0005], [B[0] * 0.985, 0.0005], [0, HEIGHT * 0.982],
  ], 0.0005)
  const capGeo = extrudedShape(T, capShape, { t: 0.0013, bevel: 0.00025, bevelSegments: 1, curveSegments: 5 })
  for (const z of [L / 2 - 0.00065, -L / 2 + 0.00065]) {
    const cap = new T.Mesh(capGeo, mats.brass)
    cap.position.z = z
    cap.name = 'end-cap'
    body.add(cap)
    for (const x of [-0.0055, 0.0055]) {
      const screwGeo = cylinder(T, { r: 0.00125, h: 0.0006, seg: 18 })
      screwGeo.rotateX(Math.PI / 2)
      const screw = new T.Mesh(screwGeo, mats.brassDark)
      screw.position.set(x, 0.0075, z + Math.sign(z) * 0.0009)
      body.add(screw)
      const slot = new T.Mesh(new T.BoxGeometry(0.0014, 0.00028, 0.00018), mats.ink)
      slot.position.set(x, 0.0075, z + Math.sign(z) * 0.0012)
      body.add(slot)
    }
  }

  // Length along X, resting on one face.
  body.rotation.y = -Math.PI / 2
  seatOnOrigin(T, root)
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })

  root.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(root, true)
  const center = box.getCenter(new T.Vector3())
  const focus = new T.Object3D(); focus.name = 'focus'
  focus.position.set(center.x - root.position.x, center.y - root.position.y, center.z - root.position.z)
  root.add(focus)

  return {
    root,
    anchors: { focus, body: bodyMesh },
    update() {},
    dispose() { disposeTree(root); disposeMaterials(mats) },
    meta: { length: L, side: SIDE, height: HEIGHT, scales: SPECS.map(s => `1:${s.den}`) },
  }
}
