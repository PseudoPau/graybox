// D-006 · 量角器 / 180° acrylic protractor. Real半圆开孔板, 1° graduations,
// 30° numerals, centre crosshair and a single red radius at 90°.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { extrudedShape, seatOnOrigin, disposeTree } from '../../generators/geo.mjs'
import { textMesh } from '../../generators/stroke-font.mjs'
import { arcScale } from '../../generators/marks.mjs'

const R = 0.08
const T_AC = 0.003

export function create({ THREE: T, id = 'D-006', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id

  const s = new T.Shape()
  s.moveTo(-R, 0)
  s.absarc(0, 0, R, Math.PI, 0, true)
  s.closePath()
  const hole = new T.Path()
  hole.absarc(0, 0, 0.0045, 0, Math.PI * 2, true)
  s.holes.push(hole)

  const geoS = extrudedShape(T, s, { t: T_AC, bevel: 0.0004, bevelSegments: 2, curveSegments: 64 })
  const plate = new T.Mesh(geoS, mats.acrylic)
  plate.name = 'plate'
  plate.castShadow = false
  root.add(plate)

  // Polished rim catch-light on both faces.
  const edgeMat = new T.MeshBasicMaterial({ color: 0xfff3dd, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false })
  for (const z of [T_AC / 2 + 0.00005, -T_AC / 2 - 0.00005]) {
    const rim = new T.Mesh(new T.TorusGeometry(R - 0.0006, 0.00026, 6, 128, Math.PI), edgeMat)
    rim.position.set(0, 0, z)
    rim.castShadow = false
    root.add(rim)
  }

  const marks = arcScale(T, {
    radius: 0.0762, step: 1, majorEvery: 5, longEvery: 10, labelEvery: 30,
    tickLength: 0.0036, majorLength: 0.0052, longLength: 0.0072,
    textSize: 0.004, stroke: 0.00017, labelOffset: 0.0022, material: mats.ink,
  })
  marks.position.z = T_AC / 2 + 0.00014
  root.add(marks)

  const inner = new T.Mesh(new T.TorusGeometry(0.0578, 0.00012, 4, 128, Math.PI), mats.ink)
  inner.position.z = T_AC / 2 + 0.00014
  root.add(inner)

  // Centre crosshair.
  const cross = new T.Group()
  cross.position.z = T_AC / 2 + 0.00015
  for (const rot of [0, Math.PI / 2]) {
    const bar = new T.Mesh(new T.BoxGeometry(0.016, 0.00042, 0.00018), mats.ink)
    bar.rotation.z = rot
    cross.add(bar)
  }
  root.add(cross)

  // One red radius at 90°, restrained.
  const red = new T.Mesh(new T.BoxGeometry(0.00045, R - 0.014, 0.0002), mats.red)
  red.position.set(0, 0.008 + (R - 0.014) / 2, T_AC / 2 + 0.00015)
  red.castShadow = false
  root.add(red)

  // Straight-edge line across the diameter, split around the centre hole.
  for (const [x, w] of [[-(R + 0.006) / 2, R - 0.006], [(R + 0.006) / 2, R - 0.006]]) {
    const line = new T.Mesh(new T.BoxGeometry(w, 0.0004, 0.0002), mats.ink)
    line.position.set(x, 0.0004, T_AC / 2 + 0.00014)
    root.add(line)
  }

  const holeRing = new T.Mesh(new T.TorusGeometry(0.00455, 0.00018, 5, 32), mats.ink)
  holeRing.position.z = T_AC / 2 + 0.00014
  root.add(holeRing)

  for (const [text, x, y, size] of [
    ['D-006', 0.0, 0.030, 0.0034],
    ['PROTRACTOR', 0.0, 0.020, 0.0022],
  ]) {
    const m = textMesh(T, text, mats.ink, { size, width: 0.00015, align: 'center' })
    m.position.set(x, y, T_AC / 2 + 0.00015)
    root.add(m)
  }

  seatOnOrigin(T, root)
  root.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(root, true)
  const center = box.getCenter(new T.Vector3())
  const focus = new T.Object3D(); focus.name = 'focus'
  focus.position.set(center.x - root.position.x, center.y - root.position.y, center.z - root.position.z)
  root.add(focus)

  return {
    root,
    anchors: { focus, plate },
    update() {},
    dispose() { disposeTree(root); disposeMaterials(mats) },
    meta: { radius: R, thickness: T_AC },
  }
}
