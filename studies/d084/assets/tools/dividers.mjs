// D-002 · 分规 / spring dividers. A continuous sprung bow carries two
// needle legs; a centre wheel on a threaded rod sets the opening. Both tips
// are steel needles. Slimmer and longer than D-001.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { extrudedShape, extrudedPlate, taperedBarShape, lathe, flutedCylinder, cylinder, seatOnOrigin, disposeTree } from '../../generators/geo.mjs'
import { textMesh } from '../../generators/stroke-font.mjs'

const BOW_R = 0.0165
const BOW_Y = 0.163
const LEG_LEN = 0.158
const THICK = 0.0036

export function create({ THREE: T, id = 'D-002', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id
  const body = new T.Group(); body.name = 'dividers'; root.add(body)

  /* ---------- sprung bow ---------- */
  const bow = new T.Group(); bow.name = 'spring-bow'; bow.position.set(0, BOW_Y, 0); body.add(bow)
  const bowGeo = new T.TorusGeometry(BOW_R, 0.0017, 8, 48, Math.PI)
  const bowMesh = new T.Mesh(bowGeo, mats.blueSteel); bowMesh.name = 'bow'
  bow.add(bowMesh)

  /* ---------- legs ---------- */
  const tmpA = new T.Vector3(), tmpB = new T.Vector3()
  function makeLeg(side) {
    const leg = new T.Group()
    leg.name = side > 0 ? 'leg-left' : 'leg-right'
    leg.position.set(side * BOW_R, 0, 0)
    bow.add(leg)
    const shape = taperedBarShape(T, { length: LEG_LEN, wTop: 0.0062, wBottom: 0.0034, tip: 0.002 })
    const mesh = new T.Mesh(extrudedShape(T, shape, { t: THICK, bevel: 0.00055, bevelSegments: 2 }), mats.enamel)
    mesh.name = 'leg-body'
    leg.add(mesh)

    // Forked bow joint: a small brass ferrule wrapping the spring end.
    const ferGeo = lathe(T, [
      [0, 0.007], [0.0035, 0.007], [0.0046, 0.004], [0.0046, -0.004],
      [0.0037, -0.007], [0, -0.007],
    ], 40)
    const fer = new T.Mesh(ferGeo, mats.brass)
    fer.position.z = 0
    leg.add(fer)
    const pinGeo = cylinder(T, { r: 0.0011, h: THICK + 0.004, seg: 16 })
    pinGeo.rotateX(Math.PI / 2)
    const pin = new T.Mesh(pinGeo, mats.steel)
    pin.position.y = 0.002
    leg.add(pin)

    // Hairline red index on the inner face of one leg.
    if (side < 0) {
      const idx = new T.Mesh(new T.BoxGeometry(0.0004, 0.02, 0.0002), mats.red)
      idx.position.set(-0.0022, -0.058, THICK / 2 + 0.0001)
      leg.add(idx)
    }

    // Needle chuck.
    const chuckGeo = lathe(T, [
      [0, -LEG_LEN + 0.026], [0.003, -LEG_LEN + 0.026], [0.0036, -LEG_LEN + 0.021],
      [0.0036, -LEG_LEN + 0.003], [0.0022, -LEG_LEN], [0, -LEG_LEN],
    ], 40)
    leg.add(new T.Mesh(chuckGeo, mats.brass))
    const knurlGeo = flutedCylinder(T, { r: 0.0039, h: 0.005, flutes: 20, amp: 0.0005, segments: 64 })
    const knurl = new T.Mesh(knurlGeo, mats.brassDark)
    knurl.position.y = -LEG_LEN + 0.014
    leg.add(knurl)
    const needle = new T.Mesh(new T.ConeGeometry(0.00095, 0.018, 16), mats.steel)
    needle.position.y = -LEG_LEN - 0.009
    needle.rotation.x = Math.PI
    leg.add(needle)
    const tip = new T.Object3D()
    tip.name = side > 0 ? 'needle-left' : 'needle-right'
    tip.position.set(0, -LEG_LEN - 0.018, 0)
    leg.add(tip)

    if (side > 0) {
      const label = textMesh(T, 'D-002', mats.ink, { size: 0.0018, width: 0.00013, align: 'center' })
      label.position.set(0, -0.036, THICK / 2 + 0.00025)
      leg.add(label)
    }
    return leg
  }

  const left = makeLeg(1)
  const right = makeLeg(-1)

  /* ---------- adjuster ---------- */
  const tabGeo = new T.BoxGeometry(0.0042, 0.0065, 0.0052)
  const tabL = new T.Mesh(tabGeo, mats.brassDark); tabL.position.set(0, -0.052, 0); left.add(tabL)
  const tabR = new T.Mesh(tabGeo, mats.brassDark); tabR.position.set(0, -0.052, 0); right.add(tabR)

  const rodGeo = new T.CylinderGeometry(0.00075, 0.00075, 1, 10)
  rodGeo.rotateZ(Math.PI / 2)
  const rod = new T.Mesh(rodGeo, mats.steel); rod.name = 'adjust-rod'; bow.add(rod)

  const wheel = new T.Group(); wheel.name = 'adjust-wheel'
  const wheelGeo = flutedCylinder(T, { r: 0.0048, h: 0.0028, flutes: 26, amp: 0.00055, segments: 80 })
  wheelGeo.rotateX(Math.PI / 2)
  wheel.add(new T.Mesh(wheelGeo, mats.brass))
  const wheelLine = new T.Mesh(new T.BoxGeometry(0.0006, 0.0034, 0.00018), mats.red)
  wheelLine.position.set(0, 0.0022, 0.0015)
  wheel.add(wheelLine)
  const hubGeo = cylinder(T, { r: 0.0015, h: 0.0062, seg: 14 })
  hubGeo.rotateX(Math.PI / 2)
  wheel.add(new T.Mesh(hubGeo, mats.brassDark))
  bow.add(wheel)

  function updateRod() {
    left.updateMatrix(); right.updateMatrix()
    tmpA.set(0, -0.052, 0).applyMatrix4(left.matrix)
    tmpB.set(0, -0.052, 0).applyMatrix4(right.matrix)
    const dx = tmpB.x - tmpA.x, dy = tmpB.y - tmpA.y
    rod.position.set((tmpA.x + tmpB.x) / 2, (tmpA.y + tmpB.y) / 2, 0)
    rod.rotation.z = Math.atan2(dy, dx)
    rod.scale.x = Math.max(0.001, Math.hypot(dx, dy))
    wheel.position.set(rod.position.x, rod.position.y, 0.0042)
  }

  /* ---------- pose ---------- */
  const defaultOpen = variant === 'archive' ? 0.2 : 0.1
  function apply(open) {
    const o = Math.max(0.02, Math.min(0.8, open))
    left.rotation.z = o
    right.rotation.z = -o
    updateRod()
    bow.updateMatrix()
    seatOnOrigin(T, root)
  }
  apply(defaultOpen)

  const focus = new T.Object3D(); focus.name = 'focus'
  root.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(root, true)
  const center = box.getCenter(new T.Vector3())
  focus.position.set(center.x - root.position.x, center.y - root.position.y, center.z - root.position.z)
  root.add(focus)
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })

  return {
    root,
    anchors: { focus, bow, leftLeg: left, rightLeg: right, needleLeft: left.getObjectByName('needle-left'), needleRight: right.getObjectByName('needle-right') },
    update({ state = {} } = {}) {
      if (typeof state.open === 'number' && Number.isFinite(state.open)) apply(state.open)
    },
    dispose() { disposeTree(root); disposeMaterials(mats) },
    meta: { defaultOpen, legLength: LEG_LEN, bowRadius: BOW_R },
  }
}
