// F-001 · 折页 / folded leaflet. One sheet folded on the vertical centre line,
// standing as a shallow V. The named surface is a real 0..1 UV sheet; strokes
// are embossed into the paper and raise a fine fibre layer.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { makeSheet, sheetBaseZ, embossSheet, replaceStrokeLayers, makeStainTexture, strokeLayer3D } from '../../generators/carrier.mjs'
import { disposeTree, seatOnOrigin } from '../../generators/geo.mjs'

const W = 0.26
const H = 0.17
const FOLD = -0.26

export function create({ THREE: T, id = 'F-001', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id
  const zAt = (x) => FOLD * Math.abs(x)

  const paper = mats.paper.clone()
  paper.color.set(variant === 'archive' ? 0xf6efdf : 0xefe7d6)
  paper.side = T.DoubleSide
  const stainTex = makeStainTexture(T, { seed: seed + 31, base: [238, 231, 214], stain: [168, 139, 105], amount: 9 })
  const baseMap = paper.map

  const geo = makeSheet(T, { w: W, h: H, segX: 96, segY: 56, zAt })
  const baseZ = sheetBaseZ(geo)
  const surface = new T.Mesh(geo, paper)
  surface.name = 'surface'
  root.add(surface)

  const creaseMat = new T.MeshStandardMaterial({ color: 0xb9ad96, roughness: 0.9, metalness: 0 })
  const crease = new T.Mesh(new T.BoxGeometry(0.0006, H, 0.00025), creaseMat)
  crease.position.set(0, H / 2, 0.00022)
  root.add(crease)

  const redMat = new T.MeshStandardMaterial({ color: 0x9d382b, roughness: 0.55, metalness: 0 })
  const rule = strokeLayer3D(T, [[[0.07, 0.9], [0.5, 0.9], [0.93, 0.9]]], {
    w: W, h: H, zAt, width: 0.0009, lift: 0.00022, material: redMat,
  })
  if (rule) { rule.name = 'printed-rule'; rule.userData.staticDecoration = true; root.add(rule) }

  const inkMat = new T.MeshStandardMaterial({ color: 0x2c2b27, roughness: 0.72, metalness: 0.04 })
  const fiberMat = new T.MeshStandardMaterial({ color: 0xd3c7b1, roughness: 0.95, metalness: 0 })

  let lastStrokes = null
  function setStrokes(strokes) {
    lastStrokes = strokes
    replaceStrokeLayers(root, T, strokes, {
      w: W, h: H, zAt, width: 0.0006, lift: 0.0008, material: inkMat,
      fiberMaterial: fiberMat, count: 200, seed, fiberLift: 0.00062,
    })
    embossSheet(surface, strokes, { w: W, h: H, baseZ, depth: 0.00045, radius: 0.0026 })
  }

  let mode = 'still'
  function setMode(next) {
    mode = next || 'still'
    if (mode === 'stained') {
      paper.map = stainTex
      paper.color.set(0xffffff)
      paper.roughness = 0.94
    } else {
      paper.map = baseMap
      paper.color.set(variant === 'archive' ? 0xf6efdf : 0xefe7d6)
      paper.roughness = mode === 'submerged' ? 0.55 : 0.86
    }
    if (mode === 'submerged') paper.color.set(0xc4d2cd)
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
    anchors: { focus, surface },
    update({ time = 0, state = {} } = {}) {
      if (state.strokes !== lastStrokes) setStrokes(state.strokes)
      if ((state.mode || 'still') !== mode) setMode(state.mode)
      if (mode === 'drift' || mode === 'submerged') {
        root.rotation.z = Math.sin(time * 0.65 + 0.4) * (mode === 'submerged' ? 0.006 : 0.012)
        root.rotation.x = Math.sin(time * 0.47) * 0.008
      } else {
        root.rotation.z = 0
        root.rotation.x = 0
      }
    },
    dispose() {
      inkMat.dispose(); fiberMat.dispose()
      stainTex.dispose()
      disposeTree(root)
      disposeMaterials(mats)
    },
    meta: { width: W, height: H, foldAngle: '~45deg', uv: '0..1, top-left stroke origin' },
  }
}
