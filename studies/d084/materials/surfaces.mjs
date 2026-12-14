// Graybox D084 · shared material library.
// No Three import: every factory takes the host THREE namespace.
// All textures are procedural (DataTexture), deterministic for a given seed,
// and disposed by the owning module's dispose().

export function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function valueNoise(rnd, size, octaves = 3) {
  // Tileable value noise, returned as a 0..1 Float32Array.
  const out = new Float32Array(size * size)
  let amp = 1, norm = 0, cell = 4
  for (let o = 0; o < octaves; o++) {
    const n = Math.max(2, cell)
    const grid = new Float32Array(n * n)
    for (let i = 0; i < grid.length; i++) grid[i] = rnd()
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * n
      const y0 = Math.floor(fy) % n, y1 = (y0 + 1) % n, ty = fy - Math.floor(fy)
      const sy = ty * ty * (3 - 2 * ty)
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * n
        const x0 = Math.floor(fx) % n, x1 = (x0 + 1) % n, tx = fx - Math.floor(fx)
        const sx = tx * tx * (3 - 2 * tx)
        const a = grid[y0 * n + x0], b = grid[y0 * n + x1]
        const c = grid[y1 * n + x0], d = grid[y1 * n + x1]
        const v = (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy
        out[y * size + x] += v * amp
      }
    }
    norm += amp; amp *= 0.5; cell *= 2
  }
  for (let i = 0; i < out.length; i++) out[i] /= norm
  return out
}

function dataTexture(T, data, w, h, { srgb = false, repeat = [1, 1] } = {}) {
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(repeat[0], repeat[1])
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  if (srgb) tex.colorSpace = T.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function makeWoodTexture(T, { seed = 11, size = 512, light = [216, 190, 150], dark = [188, 156, 114] } = {}) {
  const rnd = mulberry32(seed)
  const noise = valueNoise(rnd, size, 4)
  const data = new Uint8Array(size * size * 4)
  const warp = valueNoise(mulberry32(seed + 91), size, 3)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x
      // Long grain along U with warped fine rings; boxwood-like, calm.
      const g = y / size
      const ring = 0.5 + 0.5 * Math.sin((g * 42 + warp[i] * 3.1 + noise[i] * 0.55) * Math.PI * 2)
      const fibers = 0.5 + 0.5 * Math.sin((g * 310 + warp[i] * 9) * Math.PI * 2)
      const t = Math.min(1, Math.max(0, ring * 0.55 + fibers * 0.1 + noise[i] * 0.35))
      const k = t * t
      const r = light[0] + (dark[0] - light[0]) * k
      const gg = light[1] + (dark[1] - light[1]) * k
      const b = light[2] + (dark[2] - light[2]) * k
      data[i * 4] = r; data[i * 4 + 1] = gg; data[i * 4 + 2] = b; data[i * 4 + 3] = 255
    }
  }
  return dataTexture(T, data, size, size, { srgb: true, repeat: [2, 1] })
}

export function makePatinaRoughness(T, { seed = 21, size = 128, base = 0.34, spread = 0.18 } = {}) {
  const noise = valueNoise(mulberry32(seed), size, 4)
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const v = Math.round(Math.min(1, Math.max(0, base + (noise[i] - 0.5) * spread)) * 255)
    data[i * 4] = v; data[i * 4 + 1] = v; data[i * 4 + 2] = v; data[i * 4 + 3] = 255
  }
  return dataTexture(T, data, size, size, { srgb: false, repeat: [2, 2] })
}

export function makePaperTexture(T, { seed = 31, size = 256, tone = [242, 235, 220] } = {}) {
  const noise = valueNoise(mulberry32(seed), size, 4)
  const fiber = valueNoise(mulberry32(seed + 7), size, 2)
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const v = (noise[i] - 0.5) * 10 + (fiber[i] - 0.5) * 7
    data[i * 4] = tone[0] + v; data[i * 4 + 1] = tone[1] + v; data[i * 4 + 2] = tone[2] + v * 0.9; data[i * 4 + 3] = 255
  }
  return dataTexture(T, data, size, size, { srgb: true, repeat: [1, 1] })
}

export function makeMaterials(T, { seed = 83, variant = 'world' } = {}) {
  const worn = variant !== 'archive'
  const patina = makePatinaRoughness(T, { seed: seed + 3, base: worn ? 0.44 : 0.3, spread: worn ? 0.3 : 0.12 })
  const brassRough = patina
  const steelRough = makePatinaRoughness(T, { seed: seed + 9, base: worn ? 0.3 : 0.2, spread: worn ? 0.18 : 0.08 })

  const brass = new T.MeshStandardMaterial({
    color: worn ? 0xb08a52 : 0xc19b62,
    metalness: 1, roughness: worn ? 0.42 : 0.3,
    roughnessMap: brassRough, envMapIntensity: 1.15,
  })
  const brassDark = new T.MeshStandardMaterial({
    color: worn ? 0x7d6038 : 0x8f6f42,
    metalness: 1, roughness: worn ? 0.5 : 0.36, roughnessMap: brassRough, envMapIntensity: 1.1,
  })
  const steel = new T.MeshStandardMaterial({
    color: worn ? 0x9ea4a6 : 0xb9bec0,
    metalness: 1, roughness: worn ? 0.32 : 0.2, roughnessMap: steelRough, envMapIntensity: 1.2,
  })
  const blueSteel = new T.MeshStandardMaterial({
    color: worn ? 0x39424a : 0x434d55, metalness: 1, roughness: worn ? 0.42 : 0.34,
    roughnessMap: steelRough, envMapIntensity: 0.85,
  })
  const enamel = new T.MeshPhysicalMaterial({
    color: worn ? 0xe7decb : 0xf0e8d7,
    roughness: worn ? 0.46 : 0.34, metalness: 0,
    clearcoat: 0.32, clearcoatRoughness: 0.36, envMapIntensity: 0.8,
  })
  const enamelSoft = new T.MeshStandardMaterial({
    color: worn ? 0xd9d0bd : 0xe6ddcb, roughness: 0.62, metalness: 0, envMapIntensity: 0.7,
  })
  const wood = new T.MeshStandardMaterial({
    map: makeWoodTexture(T, { seed: seed + 17 }),
    color: worn ? 0xd4bd9c : 0xdec9a9,
    roughness: worn ? 0.56 : 0.46, metalness: 0, envMapIntensity: 0.55,
  })
  const woodDark = wood.clone()
  woodDark.color.set(worn ? 0xa07a52 : 0xb08a60)
  woodDark.roughness = worn ? 0.62 : 0.52

  const acrylic = new T.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0,
    roughness: 0.045, transmission: 0.97, thickness: 0.0028, ior: 1.49,
    attenuationColor: new T.Color(0xd6ece6), attenuationDistance: 0.9,
    transparent: true, opacity: 1, side: T.DoubleSide,
    clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 1.2,
    depthWrite: false,
  })
  const acrylicEdge = new T.MeshBasicMaterial({
    color: 0xfff6e2, transparent: true, opacity: worn ? 0.42 : 0.55,
    depthWrite: false, side: T.DoubleSide, toneMapped: false,
  })
  const red = new T.MeshStandardMaterial({
    color: worn ? 0x9d382b : 0xad3d2e, roughness: worn ? 0.44 : 0.34, metalness: 0.05, envMapIntensity: 0.8,
  })
  const graphite = new T.MeshStandardMaterial({ color: 0x37373a, roughness: 0.82, metalness: 0.1 })
  const rubber = new T.MeshStandardMaterial({ color: worn ? 0x2b2b28 : 0x343430, roughness: 0.94, metalness: 0 })
  const glass = new T.MeshPhysicalMaterial({
    color: 0xf4fbfa, metalness: 0, roughness: 0.02, transmission: 0.99,
    thickness: 0.006, ior: 1.52, transparent: true, opacity: 1,
    attenuationColor: new T.Color(0xd8eee9), attenuationDistance: 0.25,
    envMapIntensity: 1.4, side: T.DoubleSide,
  })
  const paper = new T.MeshStandardMaterial({
    map: makePaperTexture(T, { seed: seed + 23 }), color: 0xffffff,
    roughness: 0.86, metalness: 0, side: T.DoubleSide, envMapIntensity: 0.35,
  })
  const ink = new T.MeshStandardMaterial({ color: 0x24262a, roughness: 0.7, metalness: 0.05 })
  const plaster = new T.MeshStandardMaterial({ color: worn ? 0xd6cdba : 0xe3dac8, roughness: 0.92, metalness: 0 })
  const whitePaint = new T.MeshStandardMaterial({ color: 0xefe7d6, roughness: 0.5, metalness: 0 })

  const all = [brass, brassDark, steel, blueSteel, enamel, enamelSoft, wood, woodDark, acrylic, acrylicEdge,
    red, graphite, rubber, glass, paper, ink, plaster, whitePaint]
  return { brass, brassDark, steel, blueSteel, enamel, enamelSoft, wood, woodDark, acrylic, acrylicEdge,
    red, graphite, rubber, glass, paper, ink, plaster, whitePaint, all }
}

export function disposeMaterials(mats) {
  if (!mats) return
  const list = Array.isArray(mats) ? mats : mats.all || Object.values(mats)
  const seen = new Set()
  for (const m of list) {
    if (!m || seen.has(m)) continue
    seen.add(m)
    for (const key of ['map', 'roughnessMap', 'metalnessMap', 'normalMap', 'alphaMap', 'emissiveMap']) {
      if (m[key] && m[key].isTexture) m[key].dispose()
    }
    m.dispose()
  }
}
