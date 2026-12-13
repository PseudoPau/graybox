// F-006 · 画布 / stretched canvas. A real weave, a slack primed surface, wooden
// stretcher bars and brass tacks behind it. Strokes become impasto ribbons in a
// restrained palette, with the sheet displaced underneath.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { makeSheet, sheetBaseZ, embossSheet, makeStainTexture, makeWeaveTexture, clampStrokes } from '../../generators/carrier.mjs'
import { strokeLayer3D } from '../../generators/carrier.mjs'
import { textMesh } from '../../generators/stroke-font.mjs'
import { seatOnOrigin, disposeTree } from '../../generators/geo.mjs'

const W = 0.28
const H = 0.22
const SAG = -0.0045

export function create({ THREE: T, id = 'F-006', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id
  const zAt = (x, y) => SAG * (1 - Math.pow((2 * x) / W, 2)) * (1 - Math.pow((2 * y - H) / H, 2))

  // Stretcher bars and corner braces behind the canvas.
  const barMat = mats.wood
  const bars = [
    [W + 0.024, 0.022, 0.02, 0, H - 0.011, -0.019],
    [W + 0.024, 0.022, 0.02, 0, 0.011, -0.019],
    [0.022, H - 0.024, 0.02, -W / 2 + 0.011, H / 2, -0.019],
    [0.022, H - 0.024, 0.02, W / 2 - 0.011, H / 2, -0.019],
  ]
  for (const [bw, bh, bd, x, y, z] of bars) {
    const b = new T.Mesh(new T.BoxGeometry(bw, bh, bd), barMat)
    b.position.set(x, y, z)
    root.add(b)
  }
  for (const [x, y] of [[-W / 2 + 0.032, H - 0.032], [W / 2 - 0.032, H - 0.032], [-W / 2 + 0.032, 0.032], [W / 2 - 0.032, 0.032]]) {
    const brace = new T.Mesh(new T.BoxGeometry(0.04, 0.04, 0.01), mats.woodDark)
    brace.position.set(x, y, -0.011)
    brace.rotation.z = Math.PI / 4
    root.add(brace)
  }

  const weaveTex = makeWeaveTexture(T, { seed: seed + 11, base: [236, 227, 209], thread: [216, 205, 184] })
  const canvasMat = new T.MeshStandardMaterial({ map: weaveTex, color: variant === 'archive' ? 0xf7efdc : 0xf0e6d1, roughness: 0.95, metalness: 0, side: T.DoubleSide })
  const stainTex = makeStainTexture(T, { seed: seed + 121, base: [236, 227, 209], stain: [184, 154, 116], amount: 12 })
  const baseMap = canvasMat.map

  const geo = makeSheet(T, { w: W, h: H, segX: 96, segY: 76, zAt })
  const baseZ = sheetBaseZ(geo)
  const surface = new T.Mesh(geo, canvasMat)
  surface.name = 'surface'
  root.add(surface)

  // Brass tacks, instanced for a single draw call.
  const tackGeo = new T.SphereGeometry(0.0019, 10, 8)
  tackGeo.scale(1, 0.55, 1)
  const tackMat = new T.MeshStandardMaterial({ color: 0xb08a52, metalness: 1, roughness: 0.34 })
  const positions = []
  for (let x = -W / 2 + 0.012; x <= W / 2 - 0.011; x += 0.026) { positions.push([x, H - 0.006], [x, 0.006]) }
  for (let y = 0.03; y <= H - 0.029; y += 0.026) { positions.push([-W / 2 + 0.006, y], [W / 2 - 0.006, y]) }
  const tacks = new T.InstancedMesh(tackGeo, tackMat, positions.length)
  const m4 = new T.Matrix4()
  positions.forEach(([x, y], i) => {
    m4.makeTranslation(x, y, 0.0012)
    tacks.setMatrixAt(i, m4)
  })
  tacks.instanceMatrix.needsUpdate = true
  tacks.name = 'tacks'
  root.add(tacks)

  const paintColors = [0x9d382b, 0xc08a4a, 0x4f6f6a, 0x2f2c28, 0xe8dfcb]
  const paintMats = paintColors.map(c => new T.MeshPhysicalMaterial({
    color: c, roughness: 0.62, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.5,
  }))
  const paintMeshes = []
  let lastStrokes = null
  function setStrokes(strokes) {
    lastStrokes = strokes
    for (const m of paintMeshes) { root.remove(m); m.geometry.dispose() }
    paintMeshes.length = 0
    const list = clampStrokes(strokes)
    list.forEach((stroke, i) => {
      const mesh = strokeLayer3D(T, [stroke], {
        w: W, h: H, zAt, width: 0.0024 + (i % 3) * 0.0007, lift: 0.0012,
        material: paintMats[i % paintMats.length],
      })
      if (mesh) { mesh.name = 'impasto-' + i; root.add(mesh); paintMeshes.push(mesh) }
    })
    embossSheet(surface, strokes, { w: W, h: H, baseZ, depth: 0.00055, radius: 0.003 })
  }

  // Painted signature, always present.
  const signature = textMesh(T, 'GB', mats.red, { size: 0.0075, width: 0.0005, align: 'left' })
  signature.position.set(W / 2 - 0.038, 0.024, 0.0012)
  signature.userData.staticDecoration = true
  root.add(signature)

  let mode = 'still'
  function setMode(next) {
    mode = next || 'still'
    if (mode === 'stained') { canvasMat.map = stainTex; canvasMat.roughness = 0.98 }
    else { canvasMat.map = baseMap; canvasMat.roughness = 0.95 }
    if (mode === 'submerged') { canvasMat.color.set(0xc8d4cc); canvasMat.roughness = 0.55 }
    else canvasMat.color.set(variant === 'archive' ? 0xf7efdc : 0xf0e6d1)
    canvasMat.needsUpdate = true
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
    anchors: { focus, surface, tacks },
    update({ time = 0, state = {} } = {}) {
      if (state.strokes !== lastStrokes) setStrokes(state.strokes)
      if ((state.mode || 'still') !== mode) setMode(state.mode)
      if (mode === 'drift' || mode === 'submerged') {
        root.rotation.z = Math.sin(time * 0.5 + 0.9) * 0.007
        root.rotation.x = Math.sin(time * 0.36) * 0.005
      } else { root.rotation.z = 0; root.rotation.x = 0 }
    },
    dispose() {
      for (const m of paintMats) m.dispose()
      weaveTex.dispose(); stainTex.dispose()
      for (const m of paintMeshes) m.geometry.dispose()
      disposeTree(root); disposeMaterials(mats)
    },
    meta: { width: W, height: H, sag: SAG, uv: '0..1, top-left stroke origin' },
  }
}
