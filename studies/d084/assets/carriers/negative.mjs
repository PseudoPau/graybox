// F-005 · 底片 / 35 mm negative strip. Real sprocket holes cut from the strip,
// a generated negative harbour frame and a writable surface over the image.

import { makeMaterials, disposeMaterials } from '../../materials/surfaces.mjs'
import { makeStainTexture, replaceStrokeLayers, embossSheet } from '../../generators/carrier.mjs'
import { mulberry32 } from '../../materials/surfaces.mjs'
import { textMesh } from '../../generators/stroke-font.mjs'
import { seatOnOrigin, disposeTree } from '../../generators/geo.mjs'

const W = 0.3
const H = 0.09
const IMG_W = 0.24
const IMG_H = 0.056

function makeNegativeTexture(T, seed = 83) {
  const w = 256, h = 128
  const rnd = mulberry32(seed)
  const data = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1), v = y / (h - 1)
      let r, g, b
      const horizon = 0.56
      if (v < horizon) {
        const k = 1 - v / horizon
        r = 34 + k * 26; g = 28 + k * 20; b = 24 + k * 16
        // sun disc
        const dx = (u - 0.7) * 2.1, dy = (v - 0.26) * 4.6
        if (dx * dx + dy * dy < 0.012) { r = 210; g = 188; b = 140 }
      } else {
        const k = (v - horizon) / (1 - horizon)
        r = 142 + k * 40; g = 112 + k * 30; b = 78 + k * 20
      }
      // boat silhouette
      const bx = (u - 0.4) / 0.14, by = (v - 0.5) / 0.1
      if (Math.abs(bx) < 1 && by > -0.2 && by < 0.9 - Math.abs(bx) * 0.5) { r = 20; g = 17; b = 14 }
      if (u > 0.24 && u < 0.26 && v > 0.2 && v < 0.56) { r = 22; g = 18; b = 15 }
      // grain
      const n = (rnd() - 0.5) * 14
      const i = ((h - 1 - y) * w + x) * 4
      data[i] = Math.max(0, Math.min(255, r + n))
      data[i + 1] = Math.max(0, Math.min(255, g + n))
      data[i + 2] = Math.max(0, Math.min(255, b + n))
      data[i + 3] = 255
    }
  }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat)
  tex.colorSpace = T.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function roundedRectPath(T, path, x, y, w, h, r) {
  path.moveTo(x + r, y)
  path.lineTo(x + w - r, y)
  path.quadraticCurveTo(x + w, y, x + w, y + r)
  path.lineTo(x + w, y + h - r)
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  path.lineTo(x + r, y + h)
  path.quadraticCurveTo(x, y + h, x, y + h - r)
  path.lineTo(x, y + r)
  path.quadraticCurveTo(x, y, x + r, y)
  path.closePath()
}

export function create({ THREE: T, id = 'F-005', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id

  // Strip with real sprocket holes.
  const strip = new T.Shape()
  roundedRectPath(T, strip, -W / 2, -H / 2, W, H, 0.003)
  for (let i = 0; i < 12; i++) {
    const x = -W / 2 + 0.018 + i * 0.024
    for (const y of [H / 2 - 0.014, -H / 2 + 0.009]) {
      const hole = new T.Path()
      roundedRectPath(T, hole, x - 0.004, y - 0.0025, 0.008, 0.005, 0.0006)
      strip.holes.push(hole)
    }
  }
  const filmMat = new T.MeshPhysicalMaterial({
    color: 0x332016, roughness: 0.3, metalness: 0.1,
    clearcoat: 0.45, clearcoatRoughness: 0.25, side: T.DoubleSide,
  })
  const baseGeo = new T.ExtrudeGeometry(strip, { depth: 0.00025, bevelEnabled: true, bevelThickness: 0.00004, bevelSize: 0.00004, bevelSegments: 1, curveSegments: 6 })
  baseGeo.translate(0, 0, -0.000125)
  const base = new T.Mesh(baseGeo, filmMat)
  base.name = 'film-base'
  root.add(base)

  // Image frame: named surface carrying the 0..1 UV.
  const negTex = makeNegativeTexture(T, seed)
  const imgMat = new T.MeshStandardMaterial({ map: negTex, color: 0xffffff, roughness: 0.35, metalness: 0.05 })
  const imgGeo = new T.PlaneGeometry(IMG_W, IMG_H, 40, 12)
  const surface = new T.Mesh(imgGeo, imgMat)
  surface.name = 'surface'
  surface.position.z = 0.00028
  root.add(surface)

  // Frame numbers and a red end mark.
  const amber = new T.MeshStandardMaterial({ color: 0xd6a05d, roughness: 0.5 })
  for (let i = 0; i < 4; i++) {
    const n = textMesh(T, String(i + 1).padStart(2, '0'), amber, { size: 0.0026, width: 0.00014, align: 'center' })
    n.position.set(-0.075 + i * 0.05, 0.034, 0.00042)
    root.add(n)
  }
  const edgeMark = new T.Mesh(new T.BoxGeometry(0.004, H - 0.004, 0.0002), mats.red)
  edgeMark.position.set(W / 2 - 0.008, 0, 0.0004)
  root.add(edgeMark)

  const stainMat = new T.MeshBasicMaterial({ color: 0x6b4a2f, transparent: true, opacity: 0.32, depthWrite: false })
  const stainSpots = new T.Group()
  stainSpots.name = 'stains'
  const spotRnd = mulberry32(seed + 97)
  for (let i = 0; i < 5; i++) {
    const spot = new T.Mesh(new T.CircleGeometry(0.003 + spotRnd() * 0.006, 24), stainMat)
    spot.position.set((spotRnd() - 0.5) * IMG_W * 0.8, (spotRnd() - 0.5) * IMG_H * 0.7, 0.0006)
    stainSpots.add(spot)
  }
  stainSpots.visible = false
  root.add(stainSpots)
  const scratchMat = new T.MeshStandardMaterial({ color: 0xf4e6c8, roughness: 0.4, metalness: 0.1, transparent: true, opacity: 0.85 })
  let lastStrokes = null
  function setStrokes(strokes) {
    lastStrokes = strokes
    replaceStrokeLayers(root, T, strokes, {
      w: IMG_W, h: IMG_H, width: 0.00045, lift: 0.0007, material: scratchMat, fiberMaterial: null,
    })
    embossSheet(surface, strokes, { w: IMG_W, h: IMG_H, depth: 0.0003, radius: 0.0018 })
  }

  let mode = 'still'
  function setMode(next) {
    mode = next || 'still'
    stainSpots.visible = mode === 'stained'
    imgMat.map = negTex
    imgMat.roughness = mode === 'stained' ? 0.5 : 0.35
    if (mode === 'submerged') filmMat.color.set(0x2b3438)
    else filmMat.color.set(0x332016)
    imgMat.needsUpdate = true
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
    anchors: { focus, surface, base },
    update({ time = 0, state = {} } = {}) {
      if (state.strokes !== lastStrokes) setStrokes(state.strokes)
      if ((state.mode || 'still') !== mode) setMode(state.mode)
      if (mode === 'drift' || mode === 'submerged') {
        root.rotation.z = Math.sin(time * 0.6 + 0.3) * 0.008
        root.rotation.x = Math.sin(time * 0.45) * 0.004
      } else { root.rotation.z = 0; root.rotation.x = 0 }
    },
    dispose() { scratchMat.dispose(); stainMat.dispose(); negTex.dispose(); disposeTree(root); disposeMaterials(mats) },
    meta: { strip: [W, H], image: [IMG_W, IMG_H], uv: '0..1, top-left stroke origin' },
  }
}
