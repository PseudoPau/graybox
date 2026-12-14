// D-001 · 圆规 / bow compass. Hinged legs, needle + pencil clamp,
// spring bow, centre adjusting wheel. World and archive variants share
// geometry and units; archive sits open, world as found.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { extrudedShape, taperedBarShape, lathe, flutedCylinder, cylinder, ring, seatOnOrigin, disposeTree } from '../../generators/geo.mjs'
import { textMesh } from '../../generators/stroke-font.mjs'

const HINGE_Y = 0.148
const LEG_LEN = 0.136
const THICK = 0.0052

export function create({ THREE: T, id = 'D-001', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group()
  root.name = id
  const body = new T.Group()
  body.name = 'compass'
  root.add(body)

  /* ---------- hinge ---------- */
  const hinge = new T.Group()
  hinge.name = 'hinge'
  hinge.position.set(0, HINGE_Y, 0)
  body.add(hinge)

  const barrelGeo = cylinder(T, { r: 0.0068, h: 0.0165, seg: 48 })
  barrelGeo.rotateX(Math.PI / 2)
  const barrel = new T.Mesh(barrelGeo, mats.brass)
  barrel.name = 'hinge-barrel'
  hinge.add(barrel)

  for (const z of [-0.0092, 0.0092]) {
    const washerGeo = cylinder(T, { r: 0.0084, h: 0.0014, seg: 48 })
    washerGeo.rotateX(Math.PI / 2)
    const w = new T.Mesh(washerGeo, mats.brassDark)
    w.position.z = z
    hinge.add(w)
  }
  const pinGeo = cylinder(T, { r: 0.0019, h: 0.028, seg: 18 })
  pinGeo.rotateX(Math.PI / 2)
  hinge.add(new T.Mesh(pinGeo, mats.steel))
  for (const z of [-0.0148, 0.0148]) {
    const headGeo = flutedCylinder(T, { r: 0.0034, h: 0.0015, flutes: 22, amp: 0.00035, segments: 64 })
    headGeo.rotateX(Math.PI / 2)
    const head = new T.Mesh(headGeo, mats.brass)
    head.position.z = z
    hinge.add(head)
    const slotGeo = new T.BoxGeometry(0.0042, 0.00065, 0.0006)
    const slot = new T.Mesh(slotGeo, mats.brassDark)
    slot.position.set(0, 0, z + Math.sign(z) * 0.001)
    hinge.add(slot)
  }

  /* ---------- legs ---------- */
  function makeLeg(side) {
    const leg = new T.Group()
    leg.name = side > 0 ? 'leg-left' : 'leg-right'
    hinge.add(leg)
    const shape = taperedBarShape(T, { length: LEG_LEN, wTop: 0.0105, wBottom: 0.0044, tip: 0.0025 })
    const legGeo = extrudedShape(T, shape, { t: THICK, bevel: 0.0007, bevelSegments: 2 })
    const legMesh = new T.Mesh(legGeo, mats.enamel)
    legMesh.name = 'leg-body'
    leg.add(legMesh)

    // Rounded hinge head, slightly proud of the barrel.
    const headGeo = cylinder(T, { r: 0.0062, h: THICK + 0.0008, seg: 44 })
    headGeo.rotateX(Math.PI / 2)
    const head = new T.Mesh(headGeo, mats.enamel)
    head.position.set(0, 0.0004, 0)
    leg.add(head)
    const headRingGeo = new T.TorusGeometry(0.0046, 0.0005, 6, 24)
    const headRing = new T.Mesh(headRingGeo, mats.brass)
    headRing.position.set(0, 0.0004, THICK / 2 + 0.0005)
    leg.add(headRing)

    // Ferrule at the lower end.
    const ferGeo = lathe(T, [
      [0, -LEG_LEN + 0.030], [0.0036, -LEG_LEN + 0.030], [0.0042, -LEG_LEN + 0.025],
      [0.0042, -LEG_LEN + 0.006], [0.0032, -LEG_LEN + 0.001], [0, -LEG_LEN + 0.001],
    ], 48)
    const fer = new T.Mesh(ferGeo, mats.brass)
    fer.position.z = 0
    leg.add(fer)

    // Red index ring, restrained: one thin line on the hinge head.
    const redGeo = new T.TorusGeometry(0.0052, 0.00035, 5, 22)
    const red = new T.Mesh(redGeo, mats.red)
    red.position.set(0, 0.0004, -THICK / 2 - 0.0005)
    leg.add(red)

    // Serial engraving on the front face.
    if (side > 0) {
      const label = textMesh(T, 'D-001', mats.ink, { size: 0.0021, width: 0.00016, align: 'center' })
      label.position.set(0, -0.031, THICK / 2 + 0.00028)
      leg.add(label)
    }
    return leg
  }

  const left = makeLeg(1)
  const right = makeLeg(-1)

  /* ---------- needle ---------- */
  const needleTip = new T.Object3D()
  needleTip.name = 'needle-tip'
  left.add(needleTip)
  const needle = new T.Mesh(new T.ConeGeometry(0.00115, 0.016, 18), mats.steel)
  needle.position.set(0, -LEG_LEN - 0.008, 0)
  needle.rotation.x = Math.PI
  left.add(needle)
  needleTip.position.set(0, -LEG_LEN - 0.016, 0)

  const needleColletGeo = lathe(T, [
    [0, -LEG_LEN + 0.001], [0.0026, -LEG_LEN + 0.001], [0.0026, -LEG_LEN - 0.001],
    [0.0014, -LEG_LEN - 0.002], [0, -LEG_LEN - 0.002],
  ], 40)
  left.add(new T.Mesh(needleColletGeo, mats.brassDark))

  /* ---------- pencil clamp ---------- */
  const pencilTip = new T.Object3D()
  pencilTip.name = 'graphite-tip'
  right.add(pencilTip)
  const sleeveGeo = lathe(T, [
    [0, -LEG_LEN + 0.038], [0.0044, -LEG_LEN + 0.038], [0.0048, -LEG_LEN + 0.034],
    [0.0048, -LEG_LEN - 0.012], [0.0040, -LEG_LEN - 0.018], [0, -LEG_LEN - 0.018],
  ], 48)
  right.add(new T.Mesh(sleeveGeo, mats.brass))
  const collarGeo = flutedCylinder(T, { r: 0.0056, h: 0.008, flutes: 24, amp: 0.0007, segments: 80 })
  const collar = new T.Mesh(collarGeo, mats.brassDark)
  collar.position.y = -LEG_LEN + 0.010
  collar.name = 'pencil-collar'
  right.add(collar)
  const redCollarGeo = cylinder(T, { r: 0.0050, h: 0.0016, seg: 28 })
  const redCollar = new T.Mesh(redCollarGeo, mats.red)
  redCollar.position.y = -LEG_LEN + 0.0035
  right.add(redCollar)
  const graphiteGeo = cylinder(T, { r: 0.00085, h: 0.017, seg: 14 })
  const graphite = new T.Mesh(graphiteGeo, mats.graphite)
  graphite.position.y = -LEG_LEN - 0.0255
  right.add(graphite)
  pencilTip.position.set(0, -LEG_LEN - 0.034, 0)

  /* ---------- adjusting wheel + rod ---------- */
  const tabGeo = new T.BoxGeometry(0.005, 0.007, 0.0068)
  const tabL = new T.Mesh(tabGeo, mats.brassDark)
  tabL.position.set(0, -0.075, 0)
  left.add(tabL)
  const tabR = new T.Mesh(tabGeo, mats.brassDark)
  tabR.position.set(0, -0.075, 0)
  right.add(tabR)

  const rodGeo = new T.CylinderGeometry(0.00085, 0.00085, 1, 12)
  rodGeo.rotateZ(Math.PI / 2)
  const rod = new T.Mesh(rodGeo, mats.steel)
  rod.name = 'adjust-rod'
  hinge.add(rod)

  const wheel = new T.Group()
  wheel.name = 'adjust-wheel'
  const wheelGeo = flutedCylinder(T, { r: 0.0058, h: 0.0034, flutes: 30, amp: 0.0007, segments: 96 })
  wheelGeo.rotateX(Math.PI / 2)
  const wheelMesh = new T.Mesh(wheelGeo, mats.brass)
  wheel.add(wheelMesh)
  const wheelRed = new T.Mesh(new T.BoxGeometry(0.0006, 0.0034, 0.00018), mats.red)
  wheelRed.position.set(0, 0.0022, 0.0016)
  wheel.add(wheelRed)
  const wheelHubGeo = cylinder(T, { r: 0.0018, h: 0.0075, seg: 16 })
  wheelHubGeo.rotateX(Math.PI / 2)
  wheel.add(new T.Mesh(wheelHubGeo, mats.brassDark))
  hinge.add(wheel)

  const tmpA = new T.Vector3(), tmpB = new T.Vector3()
  function updateRod() {
    left.updateMatrix(); right.updateMatrix()
    tmpA.set(0, -0.075, 0).applyMatrix4(left.matrix)
    tmpB.set(0, -0.075, 0).applyMatrix4(right.matrix)
    const dx = tmpB.x - tmpA.x, dy = tmpB.y - tmpA.y
    const len = Math.hypot(dx, dy)
    rod.position.set((tmpA.x + tmpB.x) / 2, (tmpA.y + tmpB.y) / 2, 0)
    rod.rotation.z = Math.atan2(dy, dx)
    rod.scale.x = Math.max(0.001, len)
    wheel.position.set(rod.position.x, rod.position.y, 0.0055)
  }

  /* ---------- pose ---------- */
  const defaultOpen = variant === 'archive' ? 0.52 : 0.3
  let current = defaultOpen
  function apply(open) {
    current = Math.max(0.03, Math.min(0.92, open))
    left.rotation.z = current
    right.rotation.z = -current
    updateRod()
    hinge.updateMatrix()
    seatOnOrigin(T, root)
  }
  apply(defaultOpen)

  const focus = new T.Object3D()
  focus.name = 'focus'
  root.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(root, true)
  const center = box.getCenter(new T.Vector3())
  focus.position.set(center.x - root.position.x, center.y - root.position.y, center.z - root.position.z)
  root.add(focus)

  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })

  return {
    root,
    anchors: { focus, hinge, leftLeg: left, rightLeg: right, needleTip, graphiteTip: pencilTip },
    update({ state = {} } = {}) {
      if (typeof state.open === 'number' && Number.isFinite(state.open)) apply(state.open)
    },
    dispose() { disposeTree(root); disposeMaterials(mats) },
    meta: { defaultOpen, legLength: LEG_LEN, thickness: THICK },
  }
}
