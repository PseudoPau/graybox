// D-010 · 放大镜 / brass-rim magnifier with a turned wood handle and a real
// glass lens. Lens faces +Z; the handle is seated at the origin.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { lathe, cylinder, seatOnOrigin, disposeTree } from '../../generators/geo.mjs'

export function create({ THREE: T, id = 'D-010', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id

  const handle = new T.Mesh(lathe(T, [
    [0, 0], [0.0080, 0.0015], [0.0076, 0.012], [0.0060, 0.062],
    [0.0054, 0.094], [0.0048, 0.10], [0, 0.10],
  ], 48), mats.wood)
  handle.name = 'handle'
  root.add(handle)

  const ferrule = new T.Mesh(lathe(T, [
    [0, 0.010], [0.0080, 0.010], [0.0082, 0.012], [0.0082, 0.021], [0.0078, 0.023], [0, 0.023],
  ], 40), mats.brass)
  root.add(ferrule)

  const neck = new T.Mesh(lathe(T, [
    [0, 0.096], [0.0060, 0.096], [0.0046, 0.108], [0.0046, 0.114], [0, 0.114],
  ], 32), mats.brass)
  root.add(neck)

  const rim = new T.Mesh(new T.TorusGeometry(0.036, 0.0024, 12, 72), mats.brass)
  rim.position.y = 0.139
  rim.name = 'rim'
  root.add(rim)
  const rimInner = new T.Mesh(new T.TorusGeometry(0.0332, 0.0009, 8, 64), mats.brassDark)
  rimInner.position.y = 0.139
  root.add(rimInner)

  const lens = new T.Mesh(new T.CylinderGeometry(0.0334, 0.0334, 0.0018, 64, 1), mats.glass)
  lens.rotation.x = Math.PI / 2
  lens.position.y = 0.139
  lens.name = 'lens'
  lens.castShadow = false
  root.add(lens)

  const red = new T.Mesh(new T.BoxGeometry(0.0007, 0.004, 0.0003), mats.red)
  red.position.set(0, 0.1725, 0.0027)
  red.castShadow = false
  root.add(red)

  seatOnOrigin(T, root)
  root.traverse(o => { if (o.isMesh && o.material !== mats.glass) { o.castShadow = true; o.receiveShadow = true } })

  root.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(root, true)
  const center = box.getCenter(new T.Vector3())
  const focus = new T.Object3D(); focus.name = 'focus'
  focus.position.set(center.x - root.position.x, center.y - root.position.y, center.z - root.position.z)
  root.add(focus)

  return {
    root,
    anchors: { focus, rim, lens, handle },
    update() {},
    dispose() { disposeTree(root); disposeMaterials(mats) },
    meta: { height: 0.178, lensDiameter: 0.0672 },
  }
}
