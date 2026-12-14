// S-012 · 彩色沼泽与沙丘 / coloured swamp and dunes. A single height field
// carries both: ochre/rust dunes on the right, a shallow teal basin on the
// left. The standard corridor is flattened; no floating lattices or pipes.

import { makeMaterials, disposeMaterials, mulberry32 } from '../materials/surfaces.mjs'
import { groundMesh, waterMesh, flattenCorridor, valueNoise } from '../generators/terrain.mjs'
import { tube, disposeTree } from '../generators/geo.mjs'
import { strokeLayer3D } from '../generators/carrier.mjs'

export function create({ THREE: T, id = 'S-012', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id
  const noise = valueNoise(seed + 5)
  const rnd = mulberry32(seed + 77)

  const baseH = (x, z) => {
    const duneMask = Math.min(1, Math.max(0, (x - 1.1) / 1.4))
    const dune = (0.45 + 0.55 * Math.sin(x * 0.62 + z * 0.27) * Math.cos(z * 0.18) +
      0.22 * Math.sin(x * 1.15 - z * 0.7)) * duneMask
    const swampMask = Math.min(1, Math.max(0, (-x - 1.0) / 1.3))
    const swamp = (-0.34 + 0.07 * Math.sin(x * 0.9 + z * 0.4) + 0.05 * noise(x, z)) * swampMask
    const path = 0.04 * Math.exp(-Math.pow(x / 1.1, 2))
    return dune + swamp + path
  }
  const height = (x, z) => flattenCorridor(x, z, baseH(x, z), 1.9, 1.0)

  const stops = [
    [0.00, 0x4f6f66], [0.12, 0x8a5238], [0.30, 0xb87345],
    [0.50, 0x9a4f36], [0.70, 0xc9975f], [0.86, 0xdcc49a], [1.00, 0xe6d6b6],
  ]
  const lerpStop = (t) => {
    for (let i = 0; i < stops.length - 1; i++) {
      const [a, ca] = stops[i], [b, cb] = stops[i + 1]
      if (t <= b) {
        const f = Math.min(1, Math.max(0, (t - a) / (b - a)))
        const k = f * f * (3 - 2 * f)
        const c = new T.Color(ca).lerp(new T.Color(cb), k)
        return c
      }
    }
    return new T.Color(stops[stops.length - 1][1])
  }
  const color = (x, z, y) => {
    const t = Math.min(1, Math.max(0, (y + 0.42) / 1.55))
    const c = lerpStop(t)
    if (x < -0.8) c.lerp(new T.Color(0x4f6f66), 0.35)
    if (y < -0.08) c.lerp(new T.Color(0x5b6f60), 0.4)
    return c.getHex()
  }

  const groundMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.02 })
  const ground = new T.Mesh(groundMesh(T, { w: 20, d: 24, segX: 140, segZ: 168, height, color }), groundMat)
  ground.name = 'terrain'
  root.add(ground)

  // Shallow coloured water in the left basin.
  const waterMat = new T.MeshPhysicalMaterial({
    color: 0x4f7f78, roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.82,
    clearcoat: 0.5, clearcoatRoughness: 0.15, envMapIntensity: 1.1, side: T.DoubleSide,
  })
  const water = new T.Mesh(waterMesh(T, {
    w: 21, d: 25, level: -0.12, x0: -1.5, z0: 0, segX: 64, segZ: 96,
    wave: (x, z) => 0.008 * Math.sin(x * 2.2 + z * 0.8),
  }), waterMat)
  water.name = 'swamp-water'
  root.add(water)

  // Dune ripple lines: laid on the height field, outside the corridor.
  const rippleMat = new T.MeshStandardMaterial({ color: 0x6e4b30, roughness: 0.9, transparent: true, opacity: 0.5 })
  for (let i = 0; i < 14; i++) {
    const pts = []
    const z0 = -9 + rnd() * 18
    for (let k = 0; k <= 18; k++) {
      const x = 1.8 + k * 0.24
      const z = z0 + Math.sin(k * 0.6 + i) * 0.6
      pts.push([x, height(x, z) + 0.012, z])
    }
    const line = new T.Mesh(tube(T, pts, { r: 0.012, tubular: 40, radial: 3 }), rippleMat)
    line.castShadow = false
    root.add(line)
  }

  // Reed tufts: one instanced blade, varied by scale, rotation and colour.
  const bladeGeo = new T.ConeGeometry(0.013, 0.42, 4, 1)
  bladeGeo.translate(0, 0.21, 0)
  const bladeMat = new T.MeshStandardMaterial({ vertexColors: false, roughness: 0.85, metalness: 0, side: T.DoubleSide })
  const blades = new T.InstancedMesh(bladeGeo, bladeMat, 340)
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(), p = new T.Vector3()
  const colors = []
  for (let i = 0; i < 340; i++) {
    const side = rnd() > 0.35 ? -1 : 1
    const x = side < 0 ? -1.4 - rnd() * 3.8 : 1.4 + rnd() * 3.4
    const z = -9 + rnd() * 18
    const y = height(x, z)
    e.set((rnd() - 0.5) * 0.35, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.35)
    q.setFromEuler(e)
    const sc = 0.7 + rnd() * 1.5
    s.set(0.8 + rnd() * 0.6, sc, 0.8 + rnd() * 0.6)
    p.set(x, y, z)
    m4.compose(p, q, s)
    blades.setMatrixAt(i, m4)
    const c = new T.Color(i % 3 === 0 ? 0x6f7f5a : i % 3 === 1 ? 0x9c8a5c : 0x4f6f66)
    colors.push(c)
  }
  blades.instanceMatrix.needsUpdate = true
  blades.instanceColor = new T.InstancedBufferAttribute(new Float32Array(colors.flatMap(c => [c.r, c.g, c.b])), 3)
  blades.instanceColor.needsUpdate = true
  blades.name = 'reeds'
  root.add(blades)

  // Two high-saturation survey props outside the corridor.
  const stake = new T.Group()
  const stakePole = new T.Mesh(new T.CylinderGeometry(0.012, 0.014, 1.1, 8), mats.wood)
  stakePole.position.y = 0.55
  stake.add(stakePole)
  const flag = new T.Mesh(new T.BoxGeometry(0.22, 0.13, 0.004), mats.red)
  flag.position.set(0.11, 1.02, 0)
  stake.add(flag)
  stake.position.set(2.1, height(2.1, 3.2), 3.2)
  root.add(stake)

  const rod = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.9, 8), mats.brass)
  rod.position.set(-1.25, height(-1.25, -2.4) + 0.45, -2.4)
  root.add(rod)

  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })

  root.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(root, true)
  const center = box.getCenter(new T.Vector3())
  const focus = new T.Object3D(); focus.name = 'focus'
  focus.position.set(center.x - root.position.x, center.y - root.position.y, center.z - root.position.z)
  root.add(focus)

  return {
    root,
    anchors: { focus, ground },
    update() {},
    dispose() { disposeTree(root); disposeMaterials(mats) },
    meta: { corridor: 'x=0, z +7..-7, flat', waterLevel: -0.12, dunesRight: true },
  }
}
