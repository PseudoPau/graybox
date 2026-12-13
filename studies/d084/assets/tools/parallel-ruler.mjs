// D-008 · 平行尺 / rolling parallel ruler. Two boxwood bars held parallel by
// two brass links; opening the linkage translates the upper bar without
// rotating it. Real parallelogram travel, 90 mm links.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { extrudedPlate, flutedCylinder, cylinder, seatOnOrigin, disposeTree } from '../../generators/geo.mjs'
import { textMesh } from '../../generators/stroke-font.mjs'
import { linearScale } from '../../generators/marks.mjs'

const BAR_L = 0.4
const BAR_H = 0.045
const BAR_T = 0.006
const LINK_L = 0.09
const PIVOT_X = 0.12
const BAR_A_Y = BAR_H / 2
const S_MIN = 0.052
const S_MAX = 0.082

export function create({ THREE: T, id = 'D-008', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id

  const barGeo = extrudedPlate(T, { w: BAR_L, h: BAR_H, t: BAR_T, radius: 0.0018, bevel: 0.0005 })
  const lower = new T.Group(); lower.name = 'lower-bar'
  lower.position.y = BAR_A_Y
  const lowerMesh = new T.Mesh(barGeo, mats.wood); lowerMesh.name = 'lower-body'
  lower.add(lowerMesh)
  root.add(lower)

  const upper = new T.Group(); upper.name = 'upper-bar'
  const upperMesh = new T.Mesh(barGeo, mats.wood); upperMesh.name = 'upper-body'
  upper.add(upperMesh)
  root.add(upper)

  // Brass end bands.
  for (const bar of [lower, upper]) {
    for (const x of [-BAR_L / 2 + 0.0045, BAR_L / 2 - 0.0045]) {
      const band = new T.Mesh(new T.BoxGeometry(0.007, BAR_H + 0.0008, BAR_T + 0.0008), mats.brass)
      band.position.x = x
      bar.add(band)
    }
  }

  // Scale on the lower bar.
  const scale = linearScale(T, {
    length: BAR_L - 0.04, tickStep: 0.005, majorEvery: 2, longEvery: 10, labelEvery: 20,
    tickHeight: 0.0022, majorHeight: 0.0034, longHeight: 0.005, textSize: 0.0023,
    stroke: 0.00014, labelGap: 0.0009, labelScale: 0.01, flip: true, material: mats.ink,
  })
  scale.position.set(-(BAR_L - 0.04) / 2, BAR_H / 2 - 0.0015, BAR_T / 2 + 0.00015)
  lower.add(scale)

  const label = textMesh(T, 'D-008', mats.ink, { size: 0.003, width: 0.00015, align: 'center' })
  label.position.set(0.13, -0.012, BAR_T / 2 + 0.00015)
  lower.add(label)

  // Linkage: two brass straps, pivoting on both bars.
  const links = []
  for (const side of [-1, 1]) {
    const link = new T.Group()
    link.name = side < 0 ? 'link-left' : 'link-right'
    const strap = new T.Mesh(new T.BoxGeometry(LINK_L, 0.0075, 0.0018), mats.brass)
    strap.castShadow = true
    link.add(strap)
    const pivotGeo = flutedCylinder(T, { r: 0.0022, h: 0.0012, flutes: 14, amp: 0.0003, segments: 40 })
    pivotGeo.rotateX(Math.PI / 2)
    for (const x of [-LINK_L / 2, LINK_L / 2]) {
      const p = new T.Mesh(pivotGeo, mats.brassDark)
      p.position.set(x, 0, BAR_T / 2 + 0.001)
      link.add(p)
    }
    root.add(link)
    links.push({ side, group: link })
  }

  // Roller knob on the upper bar.
  const roller = new T.Mesh(flutedCylinder(T, { r: 0.006, h: 0.008, flutes: 30, amp: 0.0006, segments: 80 }), mats.brass)
  roller.rotation.x = Math.PI / 2
  roller.name = 'roller'
  upper.add(roller)
  const rollerRed = new T.Mesh(new T.BoxGeometry(0.0006, 0.0048, 0.0002), mats.red)
  rollerRed.position.z = 0.0042
  upper.add(rollerRed)

  // Index line at the zero end of the upper bar.
  const index = new T.Mesh(new T.BoxGeometry(0.0008, 0.03, 0.0002), mats.red)
  index.position.set(-BAR_L / 2 + 0.014, 0, BAR_T / 2 + 0.00015)
  upper.add(index)

  let current = 0
  function apply(open) {
    current = Math.max(0, Math.min(1, open))
    const s = S_MIN + (S_MAX - S_MIN) * current
    const off = -Math.sqrt(Math.max(0, LINK_L * LINK_L - s * s))
    upper.position.set(off, BAR_A_Y + s, 0)
    for (const { side, group } of links) {
      const x = side * PIVOT_X
      group.position.set(x + off / 2, BAR_A_Y + s / 2, 0)
      group.rotation.z = Math.atan2(s, off)
    }
    // Pivot screws sit on the bars, not on the straps.
    roller.position.set(BAR_L / 2 - 0.045, 0, 0)
    rollerRed.position.set(BAR_L / 2 - 0.045, 0, BAR_T / 2 + 0.0043)
  }

  const defaultOpen = variant === 'archive' ? 0.55 : 0.35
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
    anchors: { focus, lower, upper, links: links.map(l => l.group), roller },
    update({ state = {} } = {}) {
      if (typeof state.open === 'number' && Number.isFinite(state.open)) apply(state.open)
    },
    dispose() { disposeTree(root); disposeMaterials(mats) },
    meta: { defaultOpen, barLength: BAR_L, linkLength: LINK_L, travel: S_MAX - S_MIN },
  }
}
