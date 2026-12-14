// D-012 · 取景器 / folding director's viewfinder. Brass outer frame with a
// thread crosshair; the inner frame is hinged at the bottom and folds open.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { lathe, cylinder, seatOnOrigin, disposeTree } from '../../generators/geo.mjs'

const BAR = 0.004
const OUT_W = 0.14
const OUT_H = 0.088
const IN_W = 0.095
const IN_H = 0.056
const FRAME_Y = 0.104
const PIVOT_Y = FRAME_Y - OUT_H / 2 + BAR / 2

function rectFrame(T, w, h, bar, mat) {
  const g = new T.Group()
  const ht = new T.BoxGeometry(w, bar, bar)
  const vt = new T.BoxGeometry(bar, h, bar)
  for (const y of [-h / 2 + bar / 2, h / 2 - bar / 2]) {
    const m = new T.Mesh(ht, mat); m.position.y = y; g.add(m)
  }
  for (const x of [-w / 2 + bar / 2, w / 2 - bar / 2]) {
    const m = new T.Mesh(vt, mat); m.position.x = x; g.add(m)
  }
  return g
}

export function create({ THREE: T, id = 'D-012', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id

  const handle = new T.Mesh(lathe(T, [
    [0, 0], [0.0072, 0.002], [0.0066, 0.014], [0.0054, 0.034], [0.0050, 0.046], [0, 0.046],
  ], 48), mats.wood)
  handle.name = 'handle'
  root.add(handle)
  const ferrule = new T.Mesh(lathe(T, [
    [0, 0.030], [0.0067, 0.030], [0.0067, 0.043], [0.0060, 0.045], [0, 0.045],
  ], 40), mats.brass)
  root.add(ferrule)
  const stem = new T.Mesh(cylinder(T, { r: 0.0042, h: 0.016, seg: 24 }), mats.brass)
  stem.position.y = 0.053
  root.add(stem)

  const outer = new T.Group()
  outer.name = 'outer-frame'
  outer.position.y = FRAME_Y
  const outerFrame = rectFrame(T, OUT_W, OUT_H, BAR, mats.brass)
  outer.add(outerFrame)
  root.add(outer)

  // Crosshair threads in the outer frame.
  for (const rot of [0, Math.PI / 2]) {
    const thread = new T.Mesh(new T.CylinderGeometry(0.00016, 0.00016, rot ? OUT_W - BAR * 2 : OUT_H - BAR * 2, 6), mats.ink)
    thread.rotation.z = rot
    thread.position.z = 0.0004
    outer.add(thread)
  }

  // Inner frame, hinged along the bottom bar.
  const hinge = new T.Group()
  hinge.name = 'hinge'
  hinge.position.set(0, PIVOT_Y, 0)
  root.add(hinge)
  const inner = new T.Group()
  inner.name = 'inner-frame'
  const innerFrame = rectFrame(T, IN_W, IN_H, BAR * 0.8, mats.blueSteel)
  innerFrame.position.y = IN_H / 2
  inner.add(innerFrame)
  hinge.add(inner)

  const hingeGeo = cylinder(T, { r: 0.0032, h: 0.026, seg: 20 })
  hingeGeo.rotateZ(Math.PI / 2)
  const hingeBarrel = new T.Mesh(hingeGeo, mats.brassDark)
  hingeBarrel.position.y = PIVOT_Y
  root.add(hingeBarrel)

  const red = new T.Mesh(new T.BoxGeometry(0.001, 0.008, 0.0003), mats.red)
  red.position.set(0.018, PIVOT_Y, BAR / 2 + 0.0003)
  root.add(red)

  let current = -1
  function apply(open) {
    current = Math.max(0, Math.min(1, open))
    inner.rotation.x = -current * 1.15
  }
  const defaultOpen = variant === 'archive' ? 0.28 : 0.5
  apply(defaultOpen)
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
    anchors: { focus, outer, inner, hinge: hingeBarrel },
    update({ state = {} } = {}) {
      if (typeof state.open === 'number' && Number.isFinite(state.open)) apply(state.open)
    },
    dispose() { disposeTree(root); disposeMaterials(mats) },
    meta: { defaultOpen, outer: [OUT_W, OUT_H], inner: [IN_W, IN_H] },
  }
}
