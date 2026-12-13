// F-004 · 蓝晒图 / cyanotype. A Prussian-blue print on a white paper margin,
// with a bleached harbour image built from designed strokes, not a photo.
// User strokes bleach the blue in the same way.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { makeSheet, sheetBaseZ, embossSheet, replaceStrokeLayers, makeStainTexture, strokeLayer3D } from '../../generators/carrier.mjs'
import { textMesh } from '../../generators/stroke-font.mjs'
import { seatOnOrigin, disposeTree } from '../../generators/geo.mjs'

const W = 0.21
const H = 0.27
const BACK_W = 0.25
const BACK_H = 0.31

export function create({ THREE: T, id = 'F-004', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id
  const zAt = (x, y) => 0.0035 * (1 - Math.pow(x / (W / 2), 2)) * (0.4 + 0.6 * (1 - y / H))

  const backing = new T.Mesh(makeSheet(T, { w: BACK_W, h: BACK_H, segX: 12, segY: 12 }), mats.paper)
  backing.position.z = -0.0012
  backing.name = 'paper-margin'
  root.add(backing)

  const blueTex = makeStainTexture(T, {
    seed: seed + 71, base: [31, 62, 102], stain: [52, 88, 128], amount: 14,
  })
  const blueMat = new T.MeshStandardMaterial({ map: blueTex, color: 0xffffff, roughness: 0.82, metalness: 0.02 })
  const geo = makeSheet(T, { w: W, h: H, segX: 72, segY: 96, zAt })
  const baseZ = sheetBaseZ(geo)
  const surface = new T.Mesh(geo, blueMat)
  surface.name = 'surface'
  surface.position.z = 0.0002
  root.add(surface)

  const bleach = new T.MeshStandardMaterial({ color: 0xf1e9d6, roughness: 0.9, metalness: 0, transparent: true, opacity: 0.9 })

  // Designed harbour image: horizon, sun, hull, mast, sail, pier, waves.
  const harbour = [
    [[0.06, 0.62], [0.25, 0.615], [0.45, 0.62], [0.65, 0.617], [0.85, 0.62], [0.95, 0.618]],
    [[0.31, 0.62], [0.33, 0.70], [0.37, 0.735], [0.46, 0.738], [0.50, 0.70], [0.51, 0.62]],
    [[0.40, 0.735], [0.405, 0.86]],
    [[0.405, 0.84], [0.48, 0.79], [0.47, 0.748]],
    [[0.10, 0.62], [0.10, 0.70]],
    [[0.14, 0.62], [0.14, 0.69]],
    [[0.18, 0.62], [0.18, 0.68]],
    [[0.06, 0.73], [0.14, 0.745], [0.22, 0.73], [0.30, 0.745], [0.38, 0.735]],
    [[0.07, 0.80], [0.16, 0.815], [0.25, 0.80], [0.34, 0.815], [0.42, 0.805]],
    [[0.60, 0.72], [0.68, 0.735], [0.76, 0.72], [0.84, 0.735], [0.92, 0.725]],
  ]
  const art = strokeLayer3D(T, harbour, { w: W, h: H, zAt, width: 0.0016, lift: 0.0004, material: bleach })
  if (art) { art.name = 'harbour-print'; art.userData.staticDecoration = true; root.add(art) }
  const sun = new T.Mesh(new T.CircleGeometry(0.018, 32), new T.MeshBasicMaterial({ color: 0xf7efdc, transparent: true, opacity: 0.95 }))
  sun.position.set((0.72 - 0.5) * W, (1 - 0.30) * H, zAt((0.72 - 0.5) * W, (1 - 0.30) * H) + 0.00045)
  sun.userData.staticDecoration = true
  root.add(sun)

  const label = textMesh(T, 'D-084 · HARBOUR', bleach, { size: 0.005, width: 0.00026, align: 'center' })
  label.position.set(0, 0.016, zAt(0, 0.016) + 0.0004)
  label.userData.staticDecoration = true
  root.add(label)
  const sub = textMesh(T, 'CYANOTYPE 1:1', mats.ink, { size: 0.0022, width: 0.00014, align: 'center' })
  sub.position.set(0, 0.008, zAt(0, 0.008) + 0.00038)
  sub.userData.staticDecoration = true
  root.add(sub)

  const stainTex = makeStainTexture(T, { seed: seed + 83, base: [31, 62, 102], stain: [88, 66, 48], amount: 10 })
  const userBleach = new T.MeshStandardMaterial({ color: 0xf6efdd, roughness: 0.85, transparent: true, opacity: 0.92 })
  let lastStrokes = null
  function setStrokes(strokes) {
    lastStrokes = strokes
    replaceStrokeLayers(root, T, strokes, {
      w: W, h: H, zAt, width: 0.0007, lift: 0.0008, material: userBleach,
      fiberMaterial: null, count: 0, seed,
    })
    embossSheet(surface, strokes, { w: W, h: H, baseZ, depth: 0.0004, radius: 0.0024 })
  }

  let mode = 'still'
  function setMode(next) {
    mode = next || 'still'
    if (mode === 'stained') {
      blueMat.map = stainTex; blueMat.roughness = 0.9
    } else {
      blueMat.map = blueTex; blueMat.roughness = 0.82
    }
    if (mode === 'submerged') blueMat.color.set(0x9fb6b5)
    else blueMat.color.set(0xffffff)
    blueMat.needsUpdate = true
  }

  setStrokes([])
  setMode('still')
  seatOnOrigin(T, root)
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })

  root.updateMatrixWorld(true)
  const b = new T.Box3().setFromObject(root, true)
  const center = b.getCenter(new T.Vector3())
  const focus = new T.Object3D(); focus.name = 'focus'
  focus.position.set(center.x - root.position.x, center.y - root.position.y, center.z - root.position.z)
  root.add(focus)

  return {
    root,
    anchors: { focus, surface, margin: backing },
    update({ time = 0, state = {} } = {}) {
      if (state.strokes !== lastStrokes) setStrokes(state.strokes)
      if ((state.mode || 'still') !== mode) setMode(state.mode)
      if (mode === 'drift' || mode === 'submerged') {
        root.rotation.z = Math.sin(time * 0.5 + 0.2) * 0.01
        root.rotation.x = Math.sin(time * 0.37) * 0.006
      } else { root.rotation.z = 0; root.rotation.x = 0 }
    },
    dispose() { userBleach.dispose(); blueTex.dispose(); stainTex.dispose(); disposeTree(root); disposeMaterials(mats) },
    meta: { image: [W, H], margin: [BACK_W, BACK_H], uv: '0..1, top-left stroke origin' },
  }
}
