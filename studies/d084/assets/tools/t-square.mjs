// D-005 · 丁字尺 / T-square. Boxwood blade with a clear drafting edge,
// brass-screwed head, millimetre scale, hanging eyelet. 600 mm blade.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { extrudedPlate, seatOnOrigin, disposeTree, cylinder } from '../../generators/geo.mjs'
import { textMesh } from '../../generators/stroke-font.mjs'
import { linearScale } from '../../generators/marks.mjs'

const BLADE_L = 0.6
const BLADE_H = 0.032
const HEAD_W = 0.05
const HEAD_H = 0.2

export function create({ THREE: T, id = 'D-005', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id

  const headX = -0.265
  const head = new T.Mesh(extrudedPlate(T, { w: HEAD_W, h: HEAD_H, t: 0.0062, radius: 0.0022, bevel: 0.0006 }), mats.wood)
  head.position.set(headX, HEAD_H / 2, 0)
  head.name = 'head'
  root.add(head)

  const bladeX = -0.24 + BLADE_L / 2
  const bladeY = 0.16
  const blade = new T.Mesh(extrudedPlate(T, { w: BLADE_L, h: BLADE_H, t: 0.0044, radius: 0.0012, bevel: 0.00045 }), mats.wood)
  blade.position.set(bladeX, bladeY, 0)
  blade.name = 'blade'
  root.add(blade)

  // Transparent drafting edge along the working side of the blade.
  const edge = new T.Mesh(new T.BoxGeometry(BLADE_L - 0.004, 0.0055, 0.0036), mats.acrylic)
  edge.position.set(bladeX, bladeY - BLADE_H / 2 - 0.0012, 0)
  edge.name = 'clear-edge'
  edge.castShadow = false
  root.add(edge)
  const edgeLine = new T.Mesh(new T.BoxGeometry(BLADE_L - 0.004, 0.0005, 0.0002), mats.acrylicEdge)
  edgeLine.position.set(bladeX, bladeY - BLADE_H / 2 - 0.0041, 0.0019)
  edgeLine.castShadow = false
  root.add(edgeLine)

  // Scale along the blade, zero at the head.
  const scale = linearScale(T, {
    length: BLADE_L - 0.03, tickStep: 0.005, majorEvery: 2, longEvery: 10, labelEvery: 20,
    tickHeight: 0.0024, majorHeight: 0.0038, longHeight: 0.0056,
    textSize: 0.0028, stroke: 0.00016, labelGap: 0.001, labelScale: 0.01, flip: true,
    material: mats.ink,
  })
  scale.position.set(-0.225, bladeY + BLADE_H / 2 - 0.0015, 0.0023)
  scale.name = 'scale'
  root.add(scale)

  // Three screws fixing blade to head, from the front.
  for (const y of [0.15, 0.161, 0.172]) {
    const screwGeo = cylinder(T, { r: 0.0024, h: 0.0018, seg: 20 })
    screwGeo.rotateX(Math.PI / 2)
    const screw = new T.Mesh(screwGeo, mats.brass)
    screw.position.set(headX + 0.0155, y, 0.0036)
    root.add(screw)
    const slot = new T.Mesh(new T.BoxGeometry(0.0032, 0.0006, 0.0003), mats.brassDark)
    slot.position.set(headX + 0.0155, y, 0.0046)
    root.add(slot)
  }

  // Right-angle index at the joint and a hanging eyelet in the head.
  const index = new T.Mesh(new T.BoxGeometry(0.0009, 0.026, 0.0003), mats.red)
  index.position.set(headX + HEAD_W / 2 + 0.0012, 0.161, 0.0034)
  root.add(index)
  const angle = textMesh(T, '90', mats.ink, { size: 0.0032, width: 0.00018, align: 'center' })
  angle.position.set(headX + HEAD_W / 2 + 0.012, 0.176, 0.0034)
  root.add(angle)

  const holeY = 0.183
  const eyeGeo = new T.TorusGeometry(0.0046, 0.001, 8, 26)
  for (const z of [0.0034, -0.0034]) {
    const e = new T.Mesh(eyeGeo, mats.brass)
    e.position.set(headX, holeY, z)
    e.castShadow = false
    root.add(e)
  }

  const label = textMesh(T, 'D-005', mats.ink, { size: 0.0032, width: 0.00018, align: 'center' })
  label.position.set(0.24, bladeY, 0.0023)
  root.add(label)

  seatOnOrigin(T, root)
  root.traverse(o => { if (o.isMesh && o.material !== mats.acrylic && o.material !== mats.acrylicEdge) { o.castShadow = true; o.receiveShadow = true } else if (o.isMesh) { o.receiveShadow = false } })

  root.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(root, true)
  const center = box.getCenter(new T.Vector3())
  const focus = new T.Object3D(); focus.name = 'focus'
  focus.position.set(center.x - root.position.x, center.y - root.position.y, center.z - root.position.z)
  root.add(focus)

  return {
    root,
    anchors: { focus, head, blade },
    update() {},
    dispose() { disposeTree(root); disposeMaterials(mats) },
    meta: { bladeLength: BLADE_L, headWidth: HEAD_W, headHeight: HEAD_H },
  }
}
