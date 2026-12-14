// Shared terrain / water helpers for the D084 environments. All geometry is
// in metres with the corridor centred on x=0 and running along Z.

import { mulberry32 } from '../materials/surfaces.mjs'

export function groundMesh(T, { w, d, segX = 96, segZ = 128, height, color, x0 = 0, z0 = 0 } = {}) {
  const g = new T.PlaneGeometry(w, d, segX, segZ)
  g.rotateX(-Math.PI / 2)
  g.translate(x0, 0, z0)
  const p = g.attributes.position
  const colors = new Float32Array(p.count * 3)
  const c = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    p.setY(i, height ? height(x, z) : 0)
    const col = color ? color(x, z, p.getY(i)) : 0x777777
    c.set(col)
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}

export function waterMesh(T, { w, d, level = 0, x0 = 0, z0 = 0, segX = 48, segZ = 64, wave = null } = {}) {
  const g = new T.PlaneGeometry(w, d, segX, segZ)
  g.rotateX(-Math.PI / 2)
  g.translate(x0, level, z0)
  if (wave) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, level + wave(p.getX(i), p.getZ(i)))
    g.computeVertexNormals()
  }
  return g
}

export function valueNoise(seed = 83) {
  const rnd = mulberry32(seed)
  const grid = []
  const N = 64
  for (let i = 0; i < N * N; i++) grid.push(rnd())
  return (x, z) => {
    const sx = x * 0.35, sz = z * 0.35
    const x0 = Math.floor(sx), z0 = Math.floor(sz)
    const fx = sx - x0, fz = sz - z0
    const tx = fx * fx * (3 - 2 * fx), tz = fz * fz * (3 - 2 * fz)
    const at = (ix, iz) => grid[((iz % N) + N) % N * N + (((ix % N) + N) % N)]
    const a = at(x0, z0), b = at(x0 + 1, z0), c = at(x0, z0 + 1), d = at(x0 + 1, z0 + 1)
    return (a + (b - a) * tx) + ((c + (d - c) * tx) - (a + (b - a) * tx)) * tz
  }
}

// Keeps a flat, clear strip around x=0 so the standard corridor stays empty.
export function flattenCorridor(x, z, h, radius = 1.5, flat = 0.65) {
  const k = Math.min(1, Math.max(0, (Math.abs(x) - flat) / radius))
  const s = k * k * (3 - 2 * k)
  return h * s
}
