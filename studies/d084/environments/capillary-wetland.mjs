// S-013 · 毛细湿地 / capillary wetland. A thin water film over peat, reed
// fibres, and branching capillary channels that climb a small stack of paper
// layers. Channels are irregular ribbons with a meniscus edge, not pipes.

import { makeMaterials, disposeMaterials, mulberry32 } from '../materials/surfaces.mjs'
import { groundMesh, waterMesh, flattenCorridor, valueNoise } from '../generators/terrain.mjs'
import { tube, disposeTree } from '../generators/geo.mjs'

export function create({ THREE: T, id = 'S-013', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id
  const noise = valueNoise(seed + 17)
  const rnd = mulberry32(seed + 211)

  const baseH = (x, z) => -0.03 + 0.06 * noise(x * 1.4, z * 0.8) + 0.02 * Math.sin(x * 0.8 + z * 0.3)
  const height = (x, z) => flattenCorridor(x, z, baseH(x, z), 1.6, 1.0)

  const color = (x, z, y) => {
    const c = new T.Color(0x8f7d5c)
    c.lerp(new T.Color(0x4f6f5f), Math.min(1, Math.max(0, (-x - 0.8) / 3)) * 0.7)
    c.lerp(new T.Color(0x8a6a4c), Math.min(1, Math.max(0, (y + 0.05) * 4)) * 0.25)
    return c.getHex()
  }
  const groundMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.02 })
  const ground = new T.Mesh(groundMesh(T, { w: 16, d: 20, segX: 128, segZ: 150, height, color }), groundMat)
  ground.name = 'peat'
  root.add(ground)

  const waterMat = new T.MeshPhysicalMaterial({
    color: 0x4f7f78, roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.38,
    clearcoat: 0.6, clearcoatRoughness: 0.1, envMapIntensity: 1.2, side: T.DoubleSide,
  })
  const film = new T.Mesh(waterMesh(T, {
    w: 16, d: 21, level: 0.008, segX: 72, segZ: 88,
    wave: (x, z) => 0.004 * Math.sin(x * 3.1 + z * 1.7),
  }), waterMat)
  film.name = 'water-film'
  root.add(film)

  // Capillary channels: irregular, tapered, with a bright meniscus edge.
  const channelMats = [
    new T.MeshPhysicalMaterial({ color: 0x2f6f68, roughness: 0.1, metalness: 0.08, transparent: true, opacity: 0.9, clearcoat: 0.5 }),
    new T.MeshPhysicalMaterial({ color: 0x7e2a22, roughness: 0.14, metalness: 0.05, transparent: true, opacity: 0.88, clearcoat: 0.5 }),
    new T.MeshPhysicalMaterial({ color: 0x9a6a2f, roughness: 0.12, metalness: 0.06, transparent: true, opacity: 0.88, clearcoat: 0.5 }),
  ]
  const meniscusMat = new T.MeshBasicMaterial({ color: 0xe8f2ea, transparent: true, opacity: 0.55, depthWrite: false })
  const channels = []
  function wetRibbon(pts, halfWidth, mat, lift = 0.012) {
    const pos = [], idx = []
    let v = 0
    for (let k = 0; k < pts.length - 1; k++) {
      const [x1, z1] = pts[k], [x2, z2] = pts[k + 1]
      const dx = x2 - x1, dz = z2 - z1
      const l = Math.hypot(dx, dz) || 1
      const nx = (-dz / l), nz = (dx / l)
      const w1 = halfWidth * (0.75 + 0.25 * Math.sin(k * 1.7))
      const w2 = halfWidth * (0.75 + 0.25 * Math.sin((k + 1) * 1.7))
      const a = [x1 - nx * w1, height(x1, z1) + lift, z1 - nz * w1]
      const b = [x1 + nx * w1, height(x1, z1) + lift, z1 + nz * w1]
      const c = [x2 + nx * w2, height(x2, z2) + lift, z2 + nz * w2]
      const d = [x2 - nx * w2, height(x2, z2) + lift, z2 - nz * w2]
      for (const p of [a, b, c, d]) pos.push(p[0], p[1], p[2])
      idx.push(v, v + 2, v + 1, v, v + 3, v + 2)
      v += 4
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    const mesh = new T.Mesh(g, mat)
    mesh.receiveShadow = true
    return mesh
  }
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? 1 : -1
    const z0 = -7 + i * 2.1
    const pts = []
    const n = 9
    for (let k = 0; k <= n; k++) {
      const x = side * (1.05 + k * 0.36 + Math.sin(k * 1.3 + i) * 0.08)
      const z = z0 + Math.sin(k * 0.55 + i * 1.7) * 0.55
      pts.push([x, height(x, z) + 0.028, z])
    }
    const mat = channelMats[i % channelMats.length]
    const halo = wetRibbon(pts, 0.075 + (i % 3) * 0.015, new T.MeshBasicMaterial({ color: 0x3f5a50, transparent: true, opacity: 0.25, depthWrite: false }), 0.02)
    root.add(halo)
    const main = wetRibbon(pts, 0.05 + (i % 3) * 0.016, mat, 0.032)
    main.name = 'capillary-' + i
    root.add(main)
    channels.push(main)
    const edgePts = pts.map(([x, y, z]) => [x + 0.018, y + 0.014, z])
    const edge = wetRibbon(edgePts, 0.009, meniscusMat, 0.034)
    edge.castShadow = false
    root.add(edge)
    // A terminal pool.
    const end = pts[pts.length - 1]
    const pool = new T.Mesh(new T.CircleGeometry(0.16 + rnd() * 0.12, 28), channelMats[(i + 1) % 3])
    pool.rotation.x = -Math.PI / 2
    pool.position.set(end[0] + side * 0.1, height(end[0], end[2]) + 0.016, end[2])
    pool.scale.set(1, 0.6 + rnd() * 0.5, 1)
    root.add(pool)
    const ring = new T.Mesh(new T.TorusGeometry(0.16 + rnd() * 0.1, 0.006, 4, 40), meniscusMat)
    ring.rotation.x = -Math.PI / 2
    ring.position.copy(pool.position)
    ring.position.y += 0.004
    root.add(ring)
  }

  // Paper stack at the edge of the wet ground: water climbs the cut edges.
  const stack = new T.Group()
  const layerCols = [0xece3cf, 0xd9c9ae, 0xbba27f]
  for (let i = 0; i < 3; i++) {
    const b = new T.Mesh(new T.BoxGeometry(1.0, 0.028, 1.5), new T.MeshStandardMaterial({ color: layerCols[i], roughness: 0.9 }))
    b.position.set(0.02 * (i % 2 ? 1 : -1), 0.014 + i * 0.032, 0)
    stack.add(b)
  }
  const wetEdge = new T.Mesh(new T.BoxGeometry(1.005, 0.1, 0.06), new T.MeshPhysicalMaterial({
    color: 0x5f7f76, roughness: 0.2, transmission: 0.2, transparent: true, opacity: 0.6,
  }))
  wetEdge.position.set(0, 0.05, 0.735)
  stack.add(wetEdge)
  stack.position.set(1.7, height(1.7, -1.1), -1.1)
  stack.scale.set(1.6, 1.25, 1.6)
  stack.rotation.y = 0.18
  root.add(stack)

  // Reed / fibre tufts.
  const bladeGeo = new T.ConeGeometry(0.009, 0.34, 3, 1)
  bladeGeo.translate(0, 0.15, 0)
  const bladeMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 })
  const blades = new T.InstancedMesh(bladeGeo, bladeMat, 460)
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(), p = new T.Vector3()
  const cols = []
  for (let i = 0; i < 460; i++) {
    const side = rnd() > 0.5 ? 1 : -1
    const x = side * (1.0 + rnd() * 4.2)
    const z = -8 + rnd() * 16
    e.set((rnd() - 0.5) * 0.4, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.4)
    q.setFromEuler(e)
    const sc = 0.4 + rnd() * 1.1
    s.set(0.7 + rnd() * 0.6, sc, 0.7 + rnd() * 0.6)
    p.set(x, height(x, z), z)
    m4.compose(p, q, s)
    blades.setMatrixAt(i, m4)
    const c = new T.Color(i % 3 === 0 ? 0x8e8a62 : i % 3 === 1 ? 0x6f8271 : 0xb0a37e)
    cols.push(c)
  }
  blades.instanceMatrix.needsUpdate = true
  blades.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cols.flatMap(c => [c.r, c.g, c.b])), 3)
  blades.instanceColor.needsUpdate = true
  bladeMat.vertexColors = false
  blades.name = 'fibres'
  root.add(blades)

  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })

  root.updateMatrixWorld(true)
  const b = new T.Box3().setFromObject(root, true)
  const center = b.getCenter(new T.Vector3())
  const focus = new T.Object3D(); focus.name = 'focus'
  focus.position.set(center.x - root.position.x, center.y - root.position.y, center.z - root.position.z)
  root.add(focus)

  return {
    root,
    anchors: { focus, ground },
    update() {},
    dispose() { disposeTree(root); disposeMaterials(mats) },
    meta: { corridor: 'x=0, z +7..-7, flat', filmLevel: 0.008, channels: channels.length },
  }
}
