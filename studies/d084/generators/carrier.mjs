// Graybox D084 · paper / image carrier engine.
// Strokes arrive as polylines in UV with the origin at the top-left, exactly
// as specified by ABI v1. Geometry is authored in metres, origin bottom-centre.
// Nothing here stores or transmits user data; strokes live only in the caller's
// state object and in transient geometry owned by the carrier instance.

import { segmentsGeometry } from './stroke-font.mjs'
import { mulberry32 } from '../materials/surfaces.mjs'

export function clampStrokes(strokes, maxStrokes = 24, maxPoints = 160) {
  if (!Array.isArray(strokes)) return []
  const out = []
  for (const s of strokes.slice(0, maxStrokes)) {
    if (!Array.isArray(s)) continue
    const pts = []
    for (const p of s.slice(0, maxPoints)) {
      if (!Array.isArray(p) || p.length < 2) continue
      const u = Number(p[0]), v = Number(p[1])
      if (!Number.isFinite(u) || !Number.isFinite(v)) continue
      pts.push([Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))])
    }
    if (pts.length > 1) out.push(pts)
  }
  return out
}

export function uvToLocal(u, v, w, h) {
  return [(u - 0.5) * w, (1 - v) * h]
}

export function makeSheet(T, { w, h, segX = 96, segY = 128, zAt = null } = {}) {
  const g = new T.PlaneGeometry(w, h, segX, segY)
  g.translate(0, h / 2, 0)
  if (zAt) {
    const p = g.attributes.position
    const uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i), vTop = 1 - uv.getY(i)
      p.setZ(i, zAt((u - 0.5) * w, (1 - vTop) * h))
    }
    g.computeVertexNormals()
  }
  return g
}

export function sheetBaseZ(geometry) {
  const p = geometry.attributes.position
  const arr = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) arr[i] = p.getZ(i)
  return arr
}

// Builds raised stroke ribbons on top of a (possibly curved) sheet.
export function strokeLayer3D(T, strokes, {
  w, h, zAt = () => 0, width = 0.00045, lift = 0.00035, material, pressure = 1,
} = {}) {
  const list = clampStrokes(strokes)
  if (!list.length || !material) return null
  const pos = [], idx = []
  let vbase = 0
  const hw = width * 0.5 * pressure
  for (const stroke of list) {
    for (let i = 0; i < stroke.length - 1; i++) {
      const [u1, v1] = stroke[i], [u2, v2] = stroke[i + 1]
      const [x1, y1] = uvToLocal(u1, v1, w, h)
      const [x2, y2] = uvToLocal(u2, v2, w, h)
      const dx = x2 - x1, dy = y2 - y1
      const l = Math.hypot(dx, dy)
      if (l < 1e-9) continue
      const nx = (-dy / l) * hw, ny = (dx / l) * hw
      const ex = (dx / l) * hw * 1.2, ey = (dy / l) * hw * 1.2
      const ax = x1 - ex, ay = y1 - ey, bx = x2 + ex, by = y2 + ey
      const corners = [[ax + nx, ay + ny], [ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny]]
      for (const [x, y] of corners) pos.push(x, y, zAt(x, y) + lift)
      idx.push(vbase, vbase + 1, vbase + 2, vbase, vbase + 2, vbase + 3)
      vbase += 4
    }
  }
  if (!pos.length) return null
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, material)
  mesh.name = 'stroke-layer'
  mesh.userData.isStrokeLayer = true
  return mesh
}

// Deterministic short fibres scattered along the strokes: the paper is bruised
// where the nib pressed, not merely painted.
export function fiberLayer(T, strokes, {
  w, h, zAt = () => 0, seed = 83, material, count = 220, maxPerStroke = 90, lift = 0.00018,
} = {}) {
  const list = clampStrokes(strokes)
  if (!list.length || !material) return null
  const rnd = mulberry32(seed + 7717)
  const segs = []
  for (const stroke of list) {
    const n = Math.min(maxPerStroke, Math.max(6, Math.floor(count / list.length)))
    for (let i = 0; i < n; i++) {
      const t = rnd() * (stroke.length - 1)
      const i0 = Math.floor(t), f = t - i0
      const a = stroke[i0], b = stroke[Math.min(stroke.length - 1, i0 + 1)]
      const u = a[0] + (b[0] - a[0]) * f, v = a[1] + (b[1] - a[1]) * f
      const [x, y] = uvToLocal(u, v, w, h)
      const ang = rnd() * Math.PI * 2
      const len = 0.0006 + rnd() * 0.0022
      const ox = (rnd() - 0.5) * 0.0016, oy = (rnd() - 0.5) * 0.0016
      segs.push([x + ox, y + oy, x + ox + Math.cos(ang) * len, y + oy + Math.sin(ang) * len])
    }
  }
  if (!segs.length) return null
  const g = segmentsGeometry(T, segs, 0.00007)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, zAt(p.getX(i), p.getY(i)) + lift)
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, material)
  mesh.name = 'fiber-layer'
  mesh.userData.isFiberLayer = true
  return mesh
}

// Soft emboss: displacement of the sheet itself. Vertices near a stroke are
// lifted, which gives a real profile in raking light.
export function embossSheet(mesh, strokes, { w, h, baseZ, depth = 0.00055, radius = 0.0022 } = {}) {
  const list = clampStrokes(strokes)
  const g = mesh.geometry
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, baseZ ? baseZ[i] : 0)
  if (!list.length) { g.computeVertexNormals(); return }
  const segs = []
  for (const s of list) for (let i = 0; i < s.length - 1; i++) {
    const [x1, y1] = uvToLocal(s[i][0], s[i][1], w, h)
    const [x2, y2] = uvToLocal(s[i + 1][0], s[i + 1][1], w, h)
    segs.push([x1, y1, x2, y2])
  }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    let best = 0
    for (const [x1, y1, x2, y2] of segs) {
      const dx = x2 - x1, dy = y2 - y1
      const l2 = dx * dx + dy * dy
      let t = l2 > 1e-12 ? ((x - x1) * dx + (y - y1) * dy) / l2 : 0
      t = Math.max(0, Math.min(1, t))
      const d = Math.hypot(x - (x1 + dx * t), y - (y1 + dy * t))
      if (d < radius) best = Math.max(best, 1 - d / radius)
    }
    if (best > 0) p.setZ(i, p.getZ(i) + best * best * depth)
  }
  g.computeVertexNormals()
}

export function makeStainTexture(T, { seed = 83, size = 256, base = [238, 231, 214], stain = [176, 150, 118], amount = 10 } = {}) {
  const rnd = mulberry32(seed)
  const data = new Uint8Array(size * size * 4)
  const blobs = []
  for (let i = 0; i < amount; i++) blobs.push({ x: rnd(), y: rnd(), r: 0.03 + rnd() * 0.12, s: 0.3 + rnd() * 0.7 })
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1), v = y / (size - 1)
      let k = 0
      for (const b of blobs) {
        const dx = (u - b.x) * 1.6, dy = v - b.y
        const d = Math.hypot(dx, dy) / b.r
        if (d < 1) k = Math.max(k, (1 - d) * b.s)
      }
      k = Math.min(1, k)
      const edge = 0.04 * Math.sin(u * 40 + v * 31)
      const i = (y * size + x) * 4
      const t = Math.max(0, Math.min(1, k + edge))
      data[i] = Math.max(0, Math.min(255, base[0] + (stain[0] - base[0]) * t))
      data[i + 1] = Math.max(0, Math.min(255, base[1] + (stain[1] - base[1]) * t))
      data[i + 2] = Math.max(0, Math.min(255, base[2] + (stain[2] - base[2]) * t))
      data[i + 3] = 255
    }
  }
  const tex = new T.DataTexture(data, size, size, T.RGBAFormat)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

export function makeWeaveTexture(T, { seed = 83, size = 128, base = [232, 224, 208], thread = [212, 202, 184] } = {}) {
  const rnd = mulberry32(seed)
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const warp = 0.5 + 0.5 * Math.sin(x * 0.7)
      const weft = 0.5 + 0.5 * Math.sin(y * 0.7)
      const k = ((x + y) % 4 < 2 ? warp : weft) * 0.7 + rnd() * 0.08
      const i = (y * size + x) * 4
      data[i] = base[0] + (thread[0] - base[0]) * k
      data[i + 1] = base[1] + (thread[1] - base[1]) * k
      data[i + 2] = base[2] + (thread[2] - base[2]) * k
      data[i + 3] = 255
    }
  }
  const tex = new T.DataTexture(data, size, size, T.RGBAFormat)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 3)
  tex.needsUpdate = true
  return tex
}

export function replaceStrokeLayers(root, T, strokes, spec) {
  for (const child of [...root.children]) {
    if ((child.userData.isStrokeLayer || child.userData.isFiberLayer) && !child.userData.staticDecoration) {
      root.remove(child)
      child.geometry.dispose()
    }
  }
  if (spec.material) {
    const line = strokeLayer3D(T, strokes, spec)
    if (line) root.add(line)
  }
  if (spec.fiberMaterial) {
    const fibers = fiberLayer(T, strokes, { ...spec, lift: spec.fiberLift ?? spec.lift ?? 0.00018 })
    if (fibers) root.add(fibers)
  }
}
