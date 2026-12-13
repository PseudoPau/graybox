// F-003 · 描图纸 / tracing paper. A translucent sheet over a faint blue
// construction drawing. Strokes sit on the tracing surface; the underlay is
// static print, not user content.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { makeSheet, sheetBaseZ, embossSheet, replaceStrokeLayers, makeStainTexture, strokeLayer3D } from '../../generators/carrier.mjs'
import { seatOnOrigin, disposeTree, box } from '../../generators/geo.mjs'

const W = 0.22
const H = 0.28

export function create({ THREE: T, id = 'F-003', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id
  const zAt = (x, y) => 0.007 * (1 - Math.pow(x / (W / 2), 2)) * (0.25 + 0.75 * (1 - y / H))

  // Underlay: heavier sheet with a blue construction drawing.
  const underPaper = mats.paper.clone()
  underPaper.color.set(0xf4edde)
  underPaper.side = T.DoubleSide
  const under = new T.Mesh(makeSheet(T, { w: W * 0.96, h: H * 0.96, segX: 24, segY: 24 }), underPaper)
  under.position.set(0, H * 0.02, -0.0022)
  under.name = 'underlay'
  root.add(under)

  const blue = new T.MeshStandardMaterial({ color: 0x3f6575, roughness: 0.8, transparent: true, opacity: 0.82 })
  const red = new T.MeshStandardMaterial({ color: 0xa04a3c, roughness: 0.7, transparent: true, opacity: 0.6 })
  for (let i = 0; i < 5; i++) {
    const pts = []
    const cx = 0.5 + (i % 2 ? 0.025 : -0.02), cy = 0.46 + i * 0.015
    const rad = 0.07 + i * 0.035
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * Math.PI * 2
      const r = rad * (1 + 0.08 * Math.sin(a * 5 + i))
      pts.push([cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r])
    }
    const loop = strokeLayer3D(T, [pts], { w: W * 0.96, h: H * 0.96, width: 0.0006, lift: 0.0001, material: blue })
    if (loop) { loop.position.set(0, H * 0.02, -0.0014); loop.userData.staticDecoration = true; root.add(loop) }
  }
  const diag = strokeLayer3D(T, [[[0.03, 0.95], [0.96, 0.06]]], {
    w: W * 0.96, h: H * 0.96, width: 0.0004, lift: 0.0001, material: red,
  })
  if (diag) { diag.position.set(0, H * 0.02, -0.0014); diag.userData.staticDecoration = true; root.add(diag) }

  // Tracing sheet.
  const traceMat = new T.MeshPhysicalMaterial({
    color: 0xf7fbf7, map: mats.paper.map, roughness: 0.34, metalness: 0,
    transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false,
    clearcoat: 0.18, clearcoatRoughness: 0.3, envMapIntensity: 0.7,
  })
  const stainTex = makeStainTexture(T, { seed: seed + 57, base: [242, 247, 242], stain: [190, 176, 143], amount: 7 })
  const baseMap = traceMat.map
  const geo = makeSheet(T, { w: W, h: H, segX: 80, segY: 96, zAt })
  const baseZ = sheetBaseZ(geo)
  const surface = new T.Mesh(geo, traceMat)
  surface.name = 'surface'
  surface.castShadow = false
  root.add(surface)

  // Two strips of amber masking tape.
  const tapeMat = new T.MeshStandardMaterial({ color: 0xc9a86a, roughness: 0.6, transparent: true, opacity: 0.65, side: T.DoubleSide })
  for (const [x, y, rz] of [[-W * 0.28, H * 0.965, 0.06], [W * 0.3, H * 0.965, -0.05]]) {
    const tape = new T.Mesh(new T.BoxGeometry(0.05, 0.013, 0.0003), tapeMat)
    tape.position.set(x, y, 0.0012)
    tape.rotation.z = rz
    root.add(tape)
  }

  // Water band, only in submerged mode.
  const waterMat = new T.MeshBasicMaterial({ color: 0x5d8f8b, transparent: true, opacity: 0.2, depthWrite: false })
  const water = new T.Mesh(new T.PlaneGeometry(W, H * 0.55), waterMat)
  water.position.set(0, H * 0.275, 0.004)
  water.visible = false
  root.add(water)
  const waterLine = new T.Mesh(new T.BoxGeometry(W, 0.001, 0.0004), new T.MeshBasicMaterial({ color: 0xd8ece6, transparent: true, opacity: 0.5 }))
  waterLine.position.set(0, H * 0.55, 0.0042)
  waterLine.visible = false
  root.add(waterLine)

  const inkMat = new T.MeshStandardMaterial({ color: 0x3d3b36, roughness: 0.7 })
  const fiberMat = new T.MeshStandardMaterial({ color: 0xd8cdb9, roughness: 0.95 })
  let lastStrokes = null
  function setStrokes(strokes) {
    lastStrokes = strokes
    replaceStrokeLayers(root, T, strokes, {
      w: W, h: H, zAt, width: 0.00042, lift: 0.00075, material: inkMat,
      fiberMaterial: fiberMat, count: 150, seed, fiberLift: 0.00058,
    })
    embossSheet(surface, strokes, { w: W, h: H, baseZ, depth: 0.00035, radius: 0.0024 })
  }

  let mode = 'still'
  function setMode(next) {
    mode = next || 'still'
    water.visible = mode === 'submerged'
    waterLine.visible = mode === 'submerged'
    if (mode === 'stained') {
      traceMat.map = stainTex
      traceMat.roughness = 0.42
    } else {
      traceMat.map = baseMap
      traceMat.roughness = 0.3
    }
    if (mode === 'submerged') traceMat.color.set(0xd3e2dc)
    else traceMat.color.set(0xf2f7f2)
    traceMat.needsUpdate = true
  }

  setStrokes([])
  setMode('still')
  seatOnOrigin(T, root)
  root.traverse(o => { if (o.isMesh && o !== surface) { o.castShadow = true; o.receiveShadow = true } })

  root.updateMatrixWorld(true)
  const b = new T.Box3().setFromObject(root, true)
  const center = b.getCenter(new T.Vector3())
  const focus = new T.Object3D(); focus.name = 'focus'
  focus.position.set(center.x - root.position.x, center.y - root.position.y, center.z - root.position.z)
  root.add(focus)

  return {
    root,
    anchors: { focus, surface, underlay: under },
    update({ time = 0, state = {} } = {}) {
      if (state.strokes !== lastStrokes) setStrokes(state.strokes)
      if ((state.mode || 'still') !== mode) setMode(state.mode)
      if (mode === 'drift' || mode === 'submerged') {
        root.rotation.z = Math.sin(time * 0.62 + 0.7) * 0.01
        root.rotation.x = Math.sin(time * 0.4) * 0.006
      } else { root.rotation.z = 0; root.rotation.x = 0 }
    },
    dispose() { inkMat.dispose(); fiberMat.dispose(); stainTex.dispose(); disposeTree(root); disposeMaterials(mats) },
    meta: { width: W, height: H, transparent: true, uv: '0..1, top-left stroke origin' },
  }
}
