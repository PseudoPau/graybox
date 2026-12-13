// Graybox D084 · shared geometry helpers. Host THREE is passed in.

export function roundedRectShape(T, w, h, r) {
  const s = new T.Shape()
  const x = -w / 2, y = -h / 2
  r = Math.min(r, w / 2, h / 2)
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

export function extrudedPlate(T, { w, h, t, radius = 0.0016, bevel = 0.00055, bevelSegments = 2, curveSegments = 10 } = {}) {
  const shape = roundedRectShape(T, w, h, radius)
  const g = new T.ExtrudeGeometry(shape, {
    depth: Math.max(0.00001, t - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel, bevelSize: bevel, bevelSegments, curveSegments,
  })
  g.translate(0, 0, -(t - bevel * 2) / 2)
  g.computeVertexNormals()
  return g
}

export function extrudedShape(T, shape, { t, bevel = 0.0005, bevelSegments = 2, curveSegments = 12 } = {}) {
  const g = new T.ExtrudeGeometry(shape, {
    depth: Math.max(0.00001, t - bevel * 2), bevelEnabled: bevel > 0,
    bevelThickness: bevel, bevelSize: bevel, bevelSegments, curveSegments,
  })
  g.translate(0, 0, -(t - bevel * 2) / 2)
  g.computeVertexNormals()
  return g
}

export function taperedBarShape(T, { length = 0.12, wTop = 0.009, wBottom = 0.004, tip = 0.002 } = {}) {
  const s = new T.Shape()
  const halfT = wTop / 2, halfB = wBottom / 2
  s.moveTo(-halfT, 0)
  s.lineTo(halfT, 0)
  s.lineTo(halfB, -length + tip)
  s.quadraticCurveTo(halfB * 1.1, -length, 0, -length)
  s.quadraticCurveTo(-halfB * 1.1, -length, -halfB, -length + tip)
  s.lineTo(-halfT, 0)
  return s
}

export function lathe(T, points, segments = 48) {
  const pts = points.map(([x, y]) => new T.Vector2(x, y))
  const g = new T.LatheGeometry(pts, segments)
  g.computeVertexNormals()
  return g
}

export function flutedCylinder(T, { r = 0.006, h = 0.01, flutes = 28, amp = 0.00045, segments = 96 } = {}) {
  const pts = [
    [0, h / 2], [r, h / 2], [r, -h / 2], [0, -h / 2],
  ]
  const g = lathe(T, pts, segments)
  const p = g.attributes.position
  const v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const rr = Math.hypot(v.x, v.z)
    if (rr > 1e-9 && Math.abs(v.y) < h / 2 - 1e-9) {
      const th = Math.atan2(v.z, v.x)
      const k = 1 - amp * (0.5 + 0.5 * Math.cos(th * flutes))
      p.setXYZ(i, v.x * k, v.y, v.z * k)
    }
  }
  g.computeVertexNormals()
  return g
}

export function ring(T, { r = 0.006, tube = 0.0008, seg = 48, arc = Math.PI * 2 } = {}) {
  return new T.TorusGeometry(r, tube, 8, seg, arc)
}

export function cylinder(T, { r = 0.005, h = 0.02, seg = 24, open = false } = {}) {
  return new T.CylinderGeometry(r, r, h, seg, 1, open)
}

export function cone(T, { r = 0.002, h = 0.012, seg = 20 } = {}) {
  return new T.ConeGeometry(r, h, seg)
}

export function tube(T, points, { r = 0.001, tubular = 64, radial = 6, closed = false } = {}) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed)
  return new T.TubeGeometry(curve, tubular, r, radial, closed)
}

export function box(T, { w, h, d }) {
  return new T.BoxGeometry(w, h, d)
}

// Moves an Object3D so its bounding box bottom-centre sits at the origin.
// Returns the measured box before the shift.
export function seatOnOrigin(T, root) {
  root.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(root, true)
  if (box.isEmpty()) return box
  const c = box.getCenter(new T.Vector3())
  root.position.x -= c.x
  root.position.z -= c.z
  root.position.y -= box.min.y
  root.updateMatrixWorld(true)
  return box
}

export function clearGroup(g) {
  while (g.children.length) g.remove(g.children[0])
}

export function disposeTree(root) {
  const geos = new Set(), mats = new Set(), tex = new Set()
  root.traverse(o => {
    if (o.geometry) geos.add(o.geometry)
    if (o.material) {
      const list = Array.isArray(o.material) ? o.material : [o.material]
      for (const m of list) {
        mats.add(m)
        for (const k of ['map', 'roughnessMap', 'metalnessMap', 'normalMap', 'alphaMap', 'emissiveMap', 'aoMap']) {
          if (m[k]?.isTexture) tex.add(m[k])
        }
      }
    }
  })
  for (const t of tex) t.dispose()
  for (const g of geos) g.dispose()
  for (const m of mats) m.dispose()
}

// Small deterministic PRNG shared by modules that need scatter.
export function rng(seed) {
  let a = (seed >>> 0) || 1
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Rounded polygon shape (points in XY, counter-clockwise).
export function roundedPolygon(T, pts, r) {
  const s = new T.Shape()
  const n = pts.length
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]
    const va = [a[0] - p[0], a[1] - p[1]], vb = [b[0] - p[0], b[1] - p[1]]
    const la = Math.hypot(...va) || 1, lb = Math.hypot(...vb) || 1
    const pa = [p[0] + (va[0] / la) * r, p[1] + (va[1] / la) * r]
    const pb = [p[0] + (vb[0] / lb) * r, p[1] + (vb[1] / lb) * r]
    if (i === 0) s.moveTo(pa[0], pa[1]); else s.lineTo(pa[0], pa[1])
    s.quadraticCurveTo(p[0], p[1], pb[0], pb[1])
  }
  s.closePath()
  return s
}
