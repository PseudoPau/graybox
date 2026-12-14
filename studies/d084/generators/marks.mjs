// Graybox D084 · engraved measuring marks. Flat XY geometry, y=0 is the
// measuring edge and ticks extend towards -Y; the caller seats/rotates them.

import { segmentsGeometry, textGeometry } from './stroke-font.mjs'

export function linearScale(T, {
  length = 0.3,
  tickStep = 0.001,
  majorEvery = 5,
  longEvery = 10,
  labelEvery = 10,
  labelScale = 0.01,
  tickHeight = 0.0022,
  majorHeight = 0.0032,
  longHeight = 0.0044,
  textSize = 0.0021,
  stroke = 0.00014,
  labelGap = 0.0012,
  labelFormat = v => String(Math.round(v)),
  labels = true,
  flip = false,
  material = null,
} = {}) {
  const group = new T.Group()
  group.name = 'scale'
  const segs = []
  const count = Math.round(length / tickStep)
  const tickMax = Math.max(longHeight, majorHeight, tickHeight)
  const dir = flip ? 1 : -1
  for (let i = 0; i <= count; i++) {
    const x = i * tickStep
    const h = i % longEvery === 0 ? longHeight : i % majorEvery === 0 ? majorHeight : tickHeight
    segs.push([x, 0, x, dir * h])
  }
  if (segs.length) {
    const mesh = new T.Mesh(segmentsGeometry(T, segs, stroke), material)
    mesh.name = 'ticks'
    group.add(mesh)
  }
  if (labels && labelEvery > 0) {
    const labelGeos = []
    const labelStart = Math.ceil(0 / labelEvery) * labelEvery
    for (let i = labelStart; i <= count; i += labelEvery) {
      const x = i * tickStep
      const value = i * tickStep
      const text = labelFormat(value / (labelScale || 1))
      const g = textGeometry(T, text, { size: textSize, width: stroke, align: 'center' })
      g.translate(x, flip ? tickMax + labelGap : -(tickMax + labelGap + textSize), 0)
      labelGeos.push(g)
    }
    if (labelGeos.length) {
      const merged = mergeGeometries(T, labelGeos)
      for (const g of labelGeos) g.dispose()
      const mesh = new T.Mesh(merged, material)
      mesh.name = 'numbers'
      group.add(mesh)
    }
  }
  group.userData.tickMax = tickMax
  return group
}

// Semicircular scale for a protractor: flat edge on X, arc sweeping -Y.
export function arcScale(T, {
  radius = 0.09,
  step = 1,
  majorEvery = 5,
  longEvery = 10,
  labelEvery = 30,
  tickLength = 0.0035,
  majorLength = 0.005,
  longLength = 0.007,
  textSize = 0.0028,
  stroke = 0.00016,
  labelOffset = 0.002,
  material = null,
  startAngle = Math.PI, endAngle = 0,
} = {}) {
  const group = new T.Group()
  group.name = 'arc-scale'
  const segs = []
  const degSpan = (startAngle - endAngle) * 180 / Math.PI
  const n = Math.round(degSpan / step)
  const longEveryDeg = longEvery
  for (let i = 0; i <= n; i++) {
    const a = startAngle - (i * step * Math.PI / 180)
    const deg = i * step
    const h = deg % longEveryDeg === 0 ? longLength : deg % majorEvery === 0 ? majorLength : tickLength
    const c = Math.cos(a), s = Math.sin(a)
    segs.push([c * radius, s * radius, c * (radius - h), s * (radius - h)])
  }
  const tickMesh = new T.Mesh(segmentsGeometry(T, segs, stroke), material)
  tickMesh.name = 'ticks'
  group.add(tickMesh)

  if (labelEvery > 0) {
    const geos = []
    for (let i = 0; i <= n; i += labelEvery) {
      const a = startAngle - (i * step * Math.PI / 180)
      const deg = i * step
      const r = radius - longLength - labelOffset - textSize * 0.5
      const g = textGeometry(T, String(deg), { size: textSize, width: stroke, align: 'center' })
      g.translate(Math.cos(a) * r, Math.sin(a) * r - textSize * 0.5, 0)
      geos.push(g)
    }
    if (geos.length) {
      const merged = mergeGeometries(T, geos)
      for (const g of geos) g.dispose()
      const mesh = new T.Mesh(merged, material)
      mesh.name = 'numbers'
      group.add(mesh)
    }
  }
  return group
}

export function mergeGeometries(T, geometries) {
  const attrNames = ['position', 'normal']
  let total = 0, indexed = true
  for (const g of geometries) { total += g.attributes.position.count; if (!g.index) indexed = false }
  const pos = new Float32Array(total * 3)
  const nor = new Float32Array(total * 3)
  const idx = []
  let offset = 0
  for (const g of geometries) {
    const p = g.attributes.position, n = g.attributes.normal
    pos.set(p.array, offset * 3)
    if (n) nor.set(n.array, offset * 3)
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + offset)
    } else {
      for (let i = 0; i < p.count; i++) idx.push(i + offset)
    }
    offset += p.count
  }
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
  out.setIndex(idx)
  out.computeBoundingSphere()
  return out
}
