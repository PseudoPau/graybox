// D-009 · 针管笔 / technical pen, cap posted on the barrel end so the
// 0.6 mm steel tube stays visible. Warm-white barrel, dark knurled grip,
// brass nib holder, restrained red joint ring.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { lathe, flutedCylinder, cylinder, seatOnOrigin, disposeTree } from '../../generators/geo.mjs'
import { textMesh } from '../../generators/stroke-font.mjs'

export function create({ THREE: T, id = 'D-009', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id

  const cap = new T.Mesh(lathe(T, [
    [0, 0], [0.0072, 0], [0.0092, 0.0035], [0.0092, 0.044],
    [0.0088, 0.046], [0, 0.046],
  ], 48), mats.enamel)
  cap.name = 'cap'
  root.add(cap)

  const barrel = new T.Mesh(lathe(T, [
    [0, 0.044], [0.0078, 0.044], [0.0078, 0.106], [0.0071, 0.118], [0, 0.118],
  ], 48), mats.enamel)
  barrel.name = 'barrel'
  root.add(barrel)

  const grip = new T.Mesh(flutedCylinder(T, { r: 0.0072, h: 0.03, flutes: 26, amp: 0.0005, segments: 96 }), mats.rubber)
  grip.position.y = 0.127
  grip.name = 'grip'
  root.add(grip)

  const holder = new T.Mesh(lathe(T, [
    [0, 0.142], [0.0071, 0.142], [0.0062, 0.146], [0.0034, 0.155], [0.0026, 0.159], [0, 0.159],
  ], 40), mats.brass)
  root.add(holder)

  const tube = new T.Mesh(cylinder(T, { r: 0.00062, h: 0.012, seg: 14 }), mats.steel)
  tube.position.y = 0.165
  tube.name = 'nib-tube'
  root.add(tube)
  const nibTip = new T.Object3D(); nibTip.name = 'nib-tip'
  nibTip.position.y = 0.171
  root.add(nibTip)

  // Red joint rings, very thin.
  for (const y of [0.0455, 0.1115]) {
    const ring = new T.Mesh(new T.TorusGeometry(y > 0.08 ? 0.0079 : 0.0092, 0.00025, 6, 48), mats.red)
    ring.rotation.x = Math.PI / 2
    ring.position.y = y
    root.add(ring)
  }

  // Brass clip on the posted cap.
  const clip = new T.Mesh(new T.BoxGeometry(0.0032, 0.03, 0.0008), mats.brass)
  clip.position.set(0, 0.026, 0.0096)
  root.add(clip)
  const clipTip = new T.Mesh(new T.SphereGeometry(0.0016, 12, 10), mats.brass)
  clipTip.position.set(0, 0.041, 0.0096)
  root.add(clipTip)

  // A small flat maker's plaque avoids clipping text onto the curved barrel.
  const plaque = new T.Mesh(new T.BoxGeometry(0.0135, 0.0048, 0.0005), mats.brass)
  plaque.position.set(0, 0.082, 0.00765)
  root.add(plaque)
  const label = textMesh(T, 'D-009', mats.ink, { size: 0.0018, width: 0.00012, align: 'center' })
  label.position.set(0, 0.0805, 0.00795)
  root.add(label)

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
    anchors: { focus, cap, barrel, nibTip },
    update() {},
    dispose() { disposeTree(root); disposeMaterials(mats) },
    meta: { length: 0.171, maxDiameter: 0.0184, nib: 0.0006 },
  }
}
