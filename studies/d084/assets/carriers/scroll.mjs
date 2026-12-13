// F-002 · 卷纸 / hand scroll. A hanging sheet bows out of a paper roll with
// turned end knobs and a red ribbon. The unrolled face is the named surface.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { makeSheet, sheetBaseZ, embossSheet, replaceStrokeLayers, makeStainTexture } from '../../generators/carrier.mjs'
import { cylinder, lathe, seatOnOrigin, disposeTree } from '../../generators/geo.mjs'

const W = 0.24
const H = 0.3
const BOW = 0.013

export function create({ THREE: T, id = 'F-002', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id
  const zAt = (x, y) => BOW * (1 - Math.pow(x / (W / 2), 2)) * (0.32 + 0.68 * (1 - y / H))

  const paper = mats.paper.clone()
  paper.color.set(variant === 'archive' ? 0xf7f0e1 : 0xf0e7d5)
  paper.side = T.DoubleSide
  const stainTex = makeStainTexture(T, { seed: seed + 43, base: [240, 231, 213], stain: [162, 133, 98], amount: 8 })
  const baseMap = paper.map

  const geo = makeSheet(T, { w: W, h: H, segX: 80, segY: 128, zAt })
  const baseZ = sheetBaseZ(geo)
  const surface = new T.Mesh(geo, paper)
  surface.name = 'surface'
  root.add(surface)

  const rollY = H + 0.016
  const rollGeo = cylinder(T, { r: 0.018, h: W + 0.002, seg: 48 })
  rollGeo.rotateZ(Math.PI / 2)
  const roll = new T.Mesh(rollGeo, mats.paper)
  roll.position.set(0, rollY, -0.002)
  roll.name = 'paper-roll'
  root.add(roll)

  const seam = new T.Mesh(new T.BoxGeometry(W, 0.0005, 0.0002), mats.ink)
  seam.position.set(0, rollY, 0.0162)
  root.add(seam)

  const knobGeo = lathe(T, [[0, 0], [0.0195, 0.002], [0.0205, 0.006], [0.019, 0.01], [0, 0.01]], 40)
  const pinGeo = cylinder(T, { r: 0.0045, h: 0.006, seg: 20 })
  pinGeo.rotateZ(Math.PI / 2)
  for (const s of [-1, 1]) {
    const knob = new T.Mesh(knobGeo, mats.wood)
    knob.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2
    knob.position.set(s * (W / 2 + 0.001), rollY, 0)
    root.add(knob)
    const pin = new T.Mesh(pinGeo, mats.brass)
    pin.position.set(s * (W / 2 + 0.012), rollY, 0)
    root.add(pin)
  }

  // Red ribbon around the roll and its hanging tail.
  const ribbon = new T.Mesh(new T.TorusGeometry(0.0192, 0.0015, 6, 48), mats.red)
  ribbon.rotation.y = Math.PI / 2
  ribbon.position.set(0.07, rollY, -0.002)
  root.add(ribbon)
  const tail = new T.Mesh(new T.BoxGeometry(0.004, 0.1, 0.0005), mats.red)
  tail.position.set(0.07, rollY - 0.05, 0.0176)
  root.add(tail)

  // Bottom dowel gives the scroll weight and keeps the paper off the floor.
  const dowelGeo = cylinder(T, { r: 0.008, h: W + 0.004, seg: 36 })
  dowelGeo.rotateZ(Math.PI / 2)
  const dowel = new T.Mesh(dowelGeo, mats.wood)
  dowel.position.set(0, 0.008, 0.012)
  root.add(dowel)
  for (const s of [-1, 1]) {
    const cap = new T.Mesh(cylinder(T, { r: 0.006, h: 0.004, seg: 20 }), mats.brass)
    cap.rotation.z = Math.PI / 2
    cap.position.set(s * (W / 2 + 0.004), 0.008, 0.012)
    root.add(cap)
  }

  const inkMat = new T.MeshStandardMaterial({ color: 0x2b2925, roughness: 0.74, metalness: 0.03 })
  const fiberMat = new T.MeshStandardMaterial({ color: 0xd6cab4, roughness: 0.95 })
  let lastStrokes = null
  function setStrokes(strokes) {
    lastStrokes = strokes
    replaceStrokeLayers(root, T, strokes, {
      w: W, h: H, zAt, width: 0.00055, lift: 0.0008, material: inkMat,
      fiberMaterial: fiberMat, count: 220, seed, fiberLift: 0.00062,
    })
    embossSheet(surface, strokes, { w: W, h: H, baseZ, depth: 0.00045, radius: 0.0026 })
  }

  let mode = 'still'
  function setMode(next) {
    mode = next || 'still'
    if (mode === 'stained') {
      paper.map = stainTex; paper.color.set(0xffffff); paper.roughness = 0.94
    } else {
      paper.map = baseMap; paper.color.set(variant === 'archive' ? 0xf7f0e1 : 0xf0e7d5)
      paper.roughness = mode === 'submerged' ? 0.58 : 0.87
    }
    if (mode === 'submerged') paper.color.set(0xc7d4cf)
    paper.needsUpdate = true
  }

  setStrokes([])
  setMode('still')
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
    anchors: { focus, surface, roll, dowel },
    update({ time = 0, state = {} } = {}) {
      if (state.strokes !== lastStrokes) setStrokes(state.strokes)
      if ((state.mode || 'still') !== mode) setMode(state.mode)
      if (mode === 'drift' || mode === 'submerged') {
        root.rotation.z = Math.sin(time * 0.55 + 1.1) * (mode === 'submerged' ? 0.005 : 0.01)
        root.rotation.x = Math.sin(time * 0.43) * 0.006
      } else {
        root.rotation.z = 0; root.rotation.x = 0
      }
    },
    dispose() { inkMat.dispose(); fiberMat.dispose(); stainTex.dispose(); disposeTree(root); disposeMaterials(mats) },
    meta: { width: W, height: H, rollDiameter: 0.036, uv: '0..1, top-left stroke origin' },
  }
}
