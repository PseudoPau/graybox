// D-011 · 卷尺 / 3 m pocket tape. The blade is built in 10 mm segments, so
// state.open reveals a real length instead of stretching the graduations.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { flutedCylinder, cylinder, seatOnOrigin, disposeTree } from '../../generators/geo.mjs'
import { textSegments } from '../../generators/stroke-font.mjs'

const MAX_CM = 30
const CM = 0.01
const CASE_R = 0.032
const CASE_D = 0.026

function xzStrokeGeometry(T, segs, width) {
  const pos = [], idx = []
  let v = 0
  for (const [x1, y1, x2, y2] of segs) {
    const dx = x2 - x1, dy = y2 - y1
    const l = Math.hypot(dx, dy)
    if (l < 1e-9) continue
    const nx = (dy / l) * width * 0.5, ny = (-dx / l) * width * 0.5
    const ex = (dx / l) * width * 0.62, ey = (dy / l) * width * 0.62
    const ax = x1 - ex, ay = y1 - ey, bx = x2 + ex, by = y2 + ey
    const p = [[ax + nx, ay + ny], [ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny]]
    for (const [x, y] of p) pos.push(x, 0, y)
    idx.push(v, v + 1, v + 2, v, v + 2, v + 3)
    v += 4
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const normals = []
  for (let i = 0; i < pos.length / 3; i++) normals.push(0, 1, 0)
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setIndex(idx)
  g.computeBoundingSphere()
  return g
}

function bladeMarks(T, cm) {
  const segs = []
  for (let i = 0; i <= cm * 10; i++) {
    const x = i * 0.001
    const h = i % 10 === 0 ? 0.0042 : i % 5 === 0 ? 0.0030 : 0.0017
    segs.push([x, 0.0055, x, 0.0055 - h])
  }
  for (let c = 0; c <= cm; c += 5) {
    const t = textSegments(String(c), { size: 0.0024, tracking: 0.2, align: 'center' })
    for (const [x1, y1, x2, y2] of t) segs.push([c * CM + x1, 0.0006 + y1, c * CM + x2, 0.0006 + y2])
  }
  return segs
}

export function create({ THREE: T, id = 'D-011', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id

  // Case shell, axis Z.
  const caseGeo = new T.CylinderGeometry(CASE_R, CASE_R, CASE_D, 72, 1)
  caseGeo.rotateX(Math.PI / 2)
  const shell = new T.Mesh(caseGeo, mats.enamel)
  shell.position.y = CASE_R
  shell.name = 'case'
  root.add(shell)

  for (const z of [CASE_D / 2, -CASE_D / 2]) {
    const rim = new T.Mesh(new T.TorusGeometry(CASE_R - 0.0012, 0.0022, 8, 72), mats.rubber)
    rim.position.set(0, CASE_R, z)
    root.add(rim)
  }

  const frontPlate = new T.Mesh(new T.TorusGeometry(0.0255, 0.0012, 6, 64), mats.brass)
  frontPlate.position.set(0, CASE_R, CASE_D / 2 + 0.0004)
  root.add(frontPlate)

  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.5
    const screwGeo = cylinder(T, { r: 0.0018, h: 0.0012, seg: 14 })
    screwGeo.rotateX(Math.PI / 2)
    const s = new T.Mesh(screwGeo, mats.brassDark)
    s.position.set(Math.cos(a) * 0.020, CASE_R + Math.sin(a) * 0.020, CASE_D / 2 + 0.0012)
    root.add(s)
    const slot = new T.Mesh(new T.BoxGeometry(0.0026, 0.0005, 0.00025), mats.ink)
    slot.position.set(s.position.x, s.position.y, CASE_D / 2 + 0.0019)
    root.add(slot)
  }

  // Folding crank on the front.
  const crankBaseGeo = cylinder(T, { r: 0.0072, h: 0.004, seg: 28 })
  crankBaseGeo.rotateX(Math.PI / 2)
  const crankBase = new T.Mesh(crankBaseGeo, mats.brass)
  crankBase.position.set(0, CASE_R, CASE_D / 2 + 0.0034)
  root.add(crankBase)
  const crankArm = new T.Mesh(new T.BoxGeometry(0.018, 0.0045, 0.0024), mats.brassDark)
  crankArm.position.set(0.007, CASE_R, CASE_D / 2 + 0.0063)
  root.add(crankArm)
  const crankKnob = new T.Mesh(new T.CylinderGeometry(0.0026, 0.0026, 0.006, 18), mats.wood)
  crankKnob.rotation.x = Math.PI / 2
  crankKnob.position.set(0.016, CASE_R, CASE_D / 2 + 0.009)
  root.add(crankKnob)

  // Lock button and belt clip.
  const lock = new T.Mesh(new T.BoxGeometry(0.014, 0.006, 0.009), mats.red)
  lock.position.set(-0.005, CASE_R * 2 - 0.001, 0)
  lock.rotation.z = -0.12
  root.add(lock)
  const clip = new T.Mesh(new T.BoxGeometry(0.016, 0.024, 0.0015), mats.brass)
  clip.position.set(0, CASE_R, -CASE_D / 2 - 0.0008)
  root.add(clip)

  // Tape exit slot.
  const slot = new T.Mesh(new T.BoxGeometry(0.003, 0.014, 0.014), mats.rubber)
  slot.position.set(CASE_R - 0.0005, CASE_R, 0)
  root.add(slot)

  const tapeRoot = new T.Group()
  tapeRoot.name = 'tape'
  tapeRoot.position.set(CASE_R, CASE_R + 0.0006, 0)
  root.add(tapeRoot)

  const cache = new Map()
  let shown = null
  const stripMat = mats.whitePaint
  const markMat = mats.ink
  const hookMat = mats.brass
  function build(n) {
    if (cache.has(n)) return cache.get(n)
    const g = new T.Group()
    g.name = 'tape-' + n
    if (n > 0) {
      const len = n * CM
      const strip = new T.Mesh(new T.BoxGeometry(len, 0.0005, 0.012), stripMat)
      strip.position.set(len / 2, 0, 0)
      strip.castShadow = true
      g.add(strip)
      const marks = new T.Mesh(xzStrokeGeometry(T, bladeMarks(T, n), 0.00013), markMat)
      marks.position.y = 0.00028
      g.add(marks)
      const hook = new T.Mesh(new T.BoxGeometry(0.002, 0.0006, 0.013), hookMat)
      hook.position.set(len + 0.001, 0.0001, 0)
      g.add(hook)
      const lip = new T.Mesh(new T.BoxGeometry(0.0012, 0.006, 0.013), hookMat)
      lip.position.set(len + 0.0016, 0.0032, 0)
      g.add(lip)
    }
    cache.set(n, g)
    return g
  }

  function show(n) {
    if (shown === n) return
    if (tapeRoot.children.length) tapeRoot.remove(tapeRoot.children[0])
    tapeRoot.add(build(n))
    shown = n
  }

  const defaultOpen = variant === 'archive' ? 0.47 : 0.3
  let current = -1
  function apply(open) {
    const o = Math.max(0, Math.min(1, open))
    const n = Math.round(o * MAX_CM)
    if (n !== current) { current = n; show(n) }
  }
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
    anchors: { focus, case: shell, tape: tapeRoot },
    update({ state = {} } = {}) {
      if (typeof state.open === 'number' && Number.isFinite(state.open)) apply(state.open)
    },
    dispose() {
      for (const g of cache.values()) disposeTree(g)
      disposeTree(root)
      disposeMaterials(mats)
    },
    meta: { defaultOpen, maxLength: MAX_CM * CM, caseDiameter: CASE_R * 2 },
  }
}
