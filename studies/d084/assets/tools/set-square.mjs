// D-003 · 透明三角尺 / 30-60-90 acrylic set square. Real thickness, bevel,
// finger hole, hang eyelet, engraved millimetre scales on both legs, degree
// marks, restrained red edge line.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { extrudedShape, seatOnOrigin, disposeTree, cylinder } from '../../generators/geo.mjs'
import { textMesh } from '../../generators/stroke-font.mjs'
import { linearScale } from '../../generators/marks.mjs'

const LONG = 0.3
const SHORT = 0.1732
const T = 0.0028

function roundedTriangle(T3, pts, r) {
  const s = new T3.Shape()
  const n = pts.length
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]
    const va = [a[0] - p[0], a[1] - p[1]], vb = [b[0] - p[0], b[1] - p[1]]
    const la = Math.hypot(...va), lb = Math.hypot(...vb)
    const pa = [p[0] + (va[0] / la) * r, p[1] + (va[1] / la) * r]
    const pb = [p[0] + (vb[0] / lb) * r, p[1] + (vb[1] / lb) * r]
    if (i === 0) s.moveTo(pa[0], pa[1]); else s.lineTo(pa[0], pa[1])
    s.quadraticCurveTo(p[0], p[1], pb[0], pb[1])
  }
  s.closePath()
  return s
}

export function create({ THREE: T3, id = 'D-003', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T3, { seed, variant })
  const root = new T3.Group(); root.name = id

  const shape = roundedTriangle(T3, [[0, 0], [LONG, 0], [0, SHORT]], 0.0032)
  const finger = new T3.Path()
  finger.absarc(0.062, 0.048, 0.011, 0, Math.PI * 2, true)
  shape.holes.push(finger)
  const hang = new T3.Path()
  hang.absarc(0.0115, SHORT - 0.0115, 0.0028, 0, Math.PI * 2, true)
  shape.holes.push(hang)

  const geo = extrudedShape(T3, shape, { t: T, bevel: 0.0005, bevelSegments: 2, curveSegments: 24 })
  const plate = new T3.Mesh(geo, mats.acrylic)
  plate.name = 'acrylic-plate'
  plate.castShadow = false
  plate.receiveShadow = false
  root.add(plate)

  const faceZ = T / 2 + 0.00016
  const ink = mats.ink

  // Polished edge catch-light, drawn flat on both faces just inside the rim.
  const rimPts = [[0.0015, 0.0015], [LONG - 0.002, 0.0015], [0.0015, SHORT - 0.002]]
  for (const z of [faceZ + 0.00002, -faceZ - 0.00002]) {
    for (let i = 0; i < 3; i++) {
      const a = rimPts[i], b = rimPts[(i + 1) % 3]
      const dx = b[0] - a[0], dy = b[1] - a[1]
      const len = Math.hypot(dx, dy)
      const strip = new T3.Mesh(new T3.BoxGeometry(len, 0.0007, 0.00022), mats.acrylicEdge)
      strip.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z)
      strip.rotation.z = Math.atan2(dy, dx)
      strip.castShadow = false
      root.add(strip)
    }
  }

  // Millimetre scale along the long leg.
  const s1 = linearScale(T3, {
    length: LONG - 0.008, tickStep: 0.001, majorEvery: 5, longEvery: 10, labelEvery: 10,
    tickHeight: 0.0026, majorHeight: 0.0042, longHeight: 0.0062,
    textSize: 0.0032, stroke: 0.00017, labelGap: 0.0011, labelScale: 0.01,
    material: ink, flip: true,
  })
  s1.position.set(0.004, 0.0035, faceZ)
  s1.name = 'scale-long'
  root.add(s1)

  // Scale up the short leg; rotated so numbers read bottom-to-top.
  const s2 = linearScale(T3, {
    length: SHORT - 0.012, tickStep: 0.001, majorEvery: 5, longEvery: 10, labelEvery: 10,
    tickHeight: 0.0024, majorHeight: 0.0038, longHeight: 0.0056,
    textSize: 0.0029, stroke: 0.00016, labelGap: 0.001, labelScale: 0.01,
    material: ink,
  })
  s2.rotation.z = Math.PI / 2
  s2.position.set(0.0065, 0.004, faceZ)
  s2.name = 'scale-short'
  root.add(s2)

  // Degree and identity engraving.
  const marks = [
    ['90°', 0.021, 0.021, 0.0032, 0],
    ['30-60-90', 0.17, 0.043, 0.0034, 0],
    ['D-003', 0.17, 0.032, 0.0038, 0],
    ['GRAYBOX', 0.17, 0.021, 0.0026, 0],
  ]
  for (const [text, x, y, size] of marks) {
    const m = textMesh(T3, text, ink, { size, width: 0.00016, align: 'center' })
    m.position.set(x, y, faceZ)
    root.add(m)
  }

  // A single restrained red reference line, inset from the hypotenuse.
  const hypLen = Math.hypot(LONG, SHORT)
  const red = new T3.Mesh(new T3.BoxGeometry(hypLen - 0.08, 0.0008, 0.00022), mats.red)
  const inset = 0.010
  const nx = SHORT / hypLen, ny = LONG / hypLen
  red.position.set(LONG / 2 - nx * inset, SHORT / 2 - ny * inset, faceZ)
  red.rotation.z = Math.atan2(SHORT, -LONG)
  red.castShadow = false
  root.add(red)

  // Brass eyelet in the hang hole.
  const eyeGeo = new T3.TorusGeometry(0.0031, 0.00065, 8, 28)
  for (const z of [T / 2, -T / 2]) {
    const e = new T3.Mesh(eyeGeo, mats.brass)
    e.position.set(0.0115, SHORT - 0.0115, z)
    e.castShadow = false
    root.add(e)
  }

  seatOnOrigin(T3, root)
  root.updateMatrixWorld(true)
  const box = new T3.Box3().setFromObject(root, true)
  const center = box.getCenter(new T3.Vector3())
  const focus = new T3.Object3D(); focus.name = 'focus'
  focus.position.set(center.x - root.position.x, center.y - root.position.y, center.z - root.position.z)
  root.add(focus)

  // Transparent sheet: shadows would read as solid, so shadows are left to
  // the host's contact/proxy system. Opaque marks still receive light.

  return {
    root,
    anchors: { focus, plate },
    update() {},
    dispose() { disposeTree(root); disposeMaterials(mats) },
    meta: { longLeg: LONG, shortLeg: SHORT, thickness: T },
  }
}
