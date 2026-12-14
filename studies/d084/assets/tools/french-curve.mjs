// D-007 · 曲线板 / acrylic French curve. A long variable-curvature template
// with three true cut-outs, 2.4 mm sheet, polished bevel.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { extrudedShape, seatOnOrigin, disposeTree } from '../../generators/geo.mjs'
import { textMesh } from '../../generators/stroke-font.mjs'

const T_AC = 0.0024

export function create({ THREE: T, id = 'D-007', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id

  const s = new T.Shape()
  s.moveTo(-0.13, 0.016)
  s.bezierCurveTo(-0.06, 0.0, 0.05, 0.0, 0.13, 0.018)
  s.bezierCurveTo(0.142, 0.028, 0.132, 0.044, 0.10, 0.052)
  s.bezierCurveTo(0.07, 0.060, 0.03, 0.064, -0.02, 0.070)
  s.bezierCurveTo(-0.06, 0.076, -0.10, 0.086, -0.125, 0.072)
  s.bezierCurveTo(-0.142, 0.060, -0.145, 0.030, -0.13, 0.016)
  s.closePath()

  const cut = (cx, cy, rx, ry, rot) => {
    const p = new T.Path()
    p.absellipse(cx, cy, rx, ry, 0, Math.PI * 2, true, rot)
    return p
  }
  s.holes.push(cut(-0.064, 0.032, 0.037, 0.0075, 0.05))
  s.holes.push(cut(0.034, 0.036, 0.031, 0.0068, -0.04))
  s.holes.push(cut(0.094, 0.041, 0.012, 0.0046, 0.22))

  const sheet = mats.acrylic.clone()
  sheet.color.set(0xdcefeb)
  sheet.transmission = 0.9
  sheet.attenuationDistance = 0.22
  sheet.roughness = 0.05
  const plate = new T.Mesh(extrudedShape(T, s, { t: T_AC, bevel: 0.00032, bevelSegments: 2, curveSegments: 32 }), sheet)
  plate.name = 'plate'
  plate.castShadow = false
  root.add(plate)

  const faceZ = T_AC / 2 + 0.00012

  // Polished edge lines: without them a clear sheet disappears against a pale
  // background. Outer silhouette and every cut-out are traced on both faces.
  const edgeMat = new T.MeshBasicMaterial({ color: 0x8fbfb4, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false })
  function rimTube(points2D, z, radius = 0.00026) {
    const pts = points2D.map(p => new T.Vector3(p.x, p.y, z))
    if (pts.length < 3) return null
    const curve = new T.CatmullRomCurve3(pts, true, 'centripetal')
    const mesh = new T.Mesh(new T.TubeGeometry(curve, 140, radius, 3, true), edgeMat)
    mesh.castShadow = false
    return mesh
  }
  const outline = s.getPoints(180)
  for (const z of [faceZ + 0.00002, -faceZ - 0.00002]) {
    const o = rimTube(outline, z, 0.00028)
    if (o) root.add(o)
    for (const h of s.holes) {
      const hp = h.getPoints(56)
      const hm = rimTube(hp, z, 0.00022)
      if (hm) root.add(hm)
    }
  }
  for (const [text, x, y, size] of [
    ['D-007', 0.058, 0.021, 0.0032],
    ['FRENCH CURVE', 0.058, 0.012, 0.0022],
    ['GRAYBOX', -0.088, 0.048, 0.0019],
  ]) {
    const m = textMesh(T, text, mats.ink, { size, width: 0.00015, align: 'center' })
    m.position.set(x, y, faceZ)
    root.add(m)
  }

  // Small red registration dot at the narrow end.
  const redGeo = new T.CylinderGeometry(0.0018, 0.0018, 0.0002, 20)
  redGeo.rotateX(Math.PI / 2)
  const red = new T.Mesh(redGeo, mats.red)
  red.position.set(-0.122, 0.0435, faceZ)
  red.castShadow = false
  root.add(red)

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
    meta: { length: 0.275, thickness: T_AC },
  }
}
