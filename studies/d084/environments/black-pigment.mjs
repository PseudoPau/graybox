// S-009/S-010/S-011 · black pigment surfaces, brushwork and real cracks.
// The square stays one object: its passage is a cut crack, never a moved block.
// The far elevation reads complete; close up the crack widens and can be walked.

import { makeMaterials, disposeMaterials } from '../materials/surfaces.mjs'
import { groundMesh, flattenCorridor } from '../generators/terrain.mjs'
import { strokeLayer3D } from '../generators/carrier.mjs'
import { disposeTree, seatOnOrigin, roundedPolygon } from '../generators/geo.mjs'
import { mulberry32 } from '../materials/surfaces.mjs'

const CRACK_LEFT = [
  [-0.72, 0.02], [-0.86, 0.5], [-0.82, 1.0], [-0.98, 1.5], [-0.86, 2.0],
  [-0.95, 2.45], [-0.72, 2.9], [-0.15, 3.25],
]
const CRACK_RIGHT = [
  [0.15, 3.25], [0.62, 2.9], [0.9, 2.5], [0.78, 2.05], [0.95, 1.6],
  [0.82, 1.15], [0.86, 0.65], [0.72, 0.02],
]

function crackPath(T) {
  const p = new T.Path()
  p.moveTo(CRACK_LEFT[0][0], CRACK_LEFT[0][1])
  for (let i = 1; i < CRACK_LEFT.length; i++) p.lineTo(CRACK_LEFT[i][0], CRACK_LEFT[i][1])
  for (let i = 0; i < CRACK_RIGHT.length; i++) p.lineTo(CRACK_RIGHT[i][0], CRACK_RIGHT[i][1])
  p.closePath()
  return p
}

function smoothPath(T, pts) {
  // Keep the crack silhouette, but soften the polygon slightly for the render.
  const out = []
  for (let i = 0; i < pts.length; i++) out.push(new T.Vector2(pts[i][0], pts[i][1]))
  return out
}

export function create({ THREE: T, id = 'S-009', seed = 83, variant = 'world' }) {
  const mats = makeMaterials(T, { seed, variant })
  const root = new T.Group(); root.name = id
  const rnd = mulberry32(seed + 401)

  const black = new T.MeshPhysicalMaterial({
    color: 0x0c0c0d, roughness: 0.4, metalness: 0.02,
    clearcoat: 0.35, clearcoatRoughness: 0.5, side: T.DoubleSide,
  })
  const gloss = new T.MeshPhysicalMaterial({
    color: 0x070708, roughness: 0.16, metalness: 0.02,
    clearcoat: 0.7, clearcoatRoughness: 0.2, side: T.DoubleSide,
  })
  const matte = new T.MeshStandardMaterial({ color: 0x030303, roughness: 0.96, metalness: 0 })
  const under = new T.MeshStandardMaterial({ color: 0x5a1f1a, roughness: 0.55, metalness: 0.04 })
  const groundMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.02 })

  // Black ground with faint pigment ridges, flattened in the corridor.
  const groundH = (x, z) => {
    const h = 0.018 * Math.sin(x * 0.55 + 1.2) * Math.cos(z * 0.33) +
      0.012 * Math.sin(x * 1.7 - z * 0.8) + 0.006 * Math.cos(x * 3.1 + z * 2.3)
    return flattenCorridor(x, z, h)
  }
  const ground = new T.Mesh(groundMesh(T, {
    w: 18, d: 26, segX: 96, segZ: 140, height: groundH,
    color: (x, z, y) => {
      const k = 0.5 + 0.5 * Math.sin(x * 0.8 + z * 0.45)
      const c = new T.Color(0x0a0a0b)
      c.lerp(new T.Color(0x1b1b1d), k * 0.55)
      return c.getHex()
    },
  }), groundMat)
  ground.position.y = -0.001
  ground.name = 'ground'
  root.add(ground)

  // Long gloss brush ridges on the ground, kept outside the corridor.
  for (let i = 0; i < 10; i++) {
    const x = (rnd() > 0.5 ? 1 : -1) * (1.8 + rnd() * 4.5)
    const z = -8 + rnd() * 15
    const len = 0.8 + rnd() * 2.4
    const ridge = new T.Mesh(new T.BoxGeometry(0.025 + rnd() * 0.04, 0.004, len), gloss)
    ridge.position.set(x, 0.004, z)
    ridge.rotation.y = (rnd() - 0.5) * 0.5
    ridge.castShadow = true
    root.add(ridge)
  }

  const makeSlab = (depth, zCenter) => {
    const s = roundedPolygon(T, [[-4.5, 0], [4.5, 0], [4.5, 6.5], [-4.5, 6.5]], 0.016)
    s.holes.push(crackPath(T))
    const g = new T.ExtrudeGeometry(s, {
      depth: depth - 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008,
      bevelSegments: 2, curveSegments: 4, steps: 1,
    })
    g.translate(0, 0, -(depth - 0.02) / 2)
    const mesh = new T.Mesh(g, black)
    mesh.position.z = zCenter
    mesh.name = 'black-square'
    mesh.castShadow = true
    mesh.receiveShadow = true
    return mesh
  }

  if (id === 'S-011') {
    // A lifted paint fissure: two plates with a jagged top edge and a red
    // underlayer exposed at the base. The corridor is between them.
    for (const side of [-1, 1]) {
      const shape = roundedPolygon(T, [[-4, 0], [4, 0], [4, 2.4], [2.4, 2.9], [0.8, 2.5], [-0.6, 2.85], [-2.2, 2.4], [-4, 2.7]], 0.02)
      const g = new T.ExtrudeGeometry(shape, { depth: 0.45, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 4 })
      g.translate(0, 0, -0.225)
      g.rotateY(Math.PI / 2)
      const wall = new T.Mesh(g, black)
      wall.position.set(side * 1.15, 0, 0)
      wall.rotation.y = side * 0.03
      wall.name = side < 0 ? 'fissure-left' : 'fissure-right'
      wall.castShadow = true
      wall.receiveShadow = true
      root.add(wall)
      const seam = new T.Mesh(new T.BoxGeometry(0.46, 0.08, 7.8), under)
      seam.position.set(side * 1.15, 0.05, 0)
      root.add(seam)
    }
    // Floor of the fissure.
    const floor = new T.Mesh(new T.BoxGeometry(2.4, 0.06, 8.2), gloss)
    floor.position.set(0, 0.03, 0)
    floor.receiveShadow = true
    root.add(floor)
  } else {
    const depth = id === 'S-010' ? 4.0 : 1.4
    const slab = makeSlab(depth, id === 'S-010' ? -0.5 : -3.5)
    root.add(slab)

    if (id === 'S-009') {
      // A dark chamber behind the square: the crack reads as a deep seam from
      // a distance instead of a hole onto the background.
      const back = roundedPolygon(T, [[-4.5, 0], [4.5, 0], [4.5, 5.2], [-4.5, 5.2]], 0.02)
      const rear = new T.Path()
      rear.moveTo(1.4, 0.02)
      rear.lineTo(1.4, 2.7)
      rear.lineTo(3.0, 2.7)
      rear.lineTo(3.0, 0.02)
      rear.closePath()
      back.holes.push(rear)
      const bg = new T.ExtrudeGeometry(back, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2, curveSegments: 4 })
      bg.translate(0, 0, -0.175)
      const backWall = new T.Mesh(bg, black)
      backWall.position.set(0, 0, -7.35)
      backWall.name = 'chamber-back'
      root.add(backWall)

      for (const side of [-1, 1]) {
        const w = new T.Mesh(new T.BoxGeometry(0.3, 4.6, 3.8), black)
        w.position.set(side * 4.2, 2.3, -5.5)
        w.name = 'chamber-side'
        root.add(w)
      }
      const ceil = new T.Mesh(new T.BoxGeometry(8.7, 0.3, 3.8), black)
      ceil.position.set(0, 4.55, -5.5)
      ceil.name = 'chamber-ceiling'
      root.add(ceil)
      const chamberFloor = new T.Mesh(new T.BoxGeometry(8.6, 0.12, 3.8), matte)
      chamberFloor.position.set(0, 0.06, -5.5)
      chamberFloor.name = 'chamber-floor'
      chamberFloor.receiveShadow = true
      root.add(chamberFloor)

      // A dim red underlayer at the rear opening is the only colour inside.
      const glow = new T.Mesh(new T.BoxGeometry(1.7, 0.04, 0.35), new T.MeshStandardMaterial({ color: 0x5e1f1a, roughness: 0.4, metalness: 0.02 }))
      glow.position.set(0, 2.78, -7.2)
      root.add(glow)
    }

    // Broad brush marks on the front face, gloss over matte black.
    const frontZ = slab.position.z + depth / 2 + 0.004
    const strokes = []
    for (let i = 0; i < 11; i++) {
      const y = 0.4 + rnd() * 5.6
      const x0 = -4.0 + rnd() * 2.4
      const pts = []
      for (let k = 0; k < 5; k++) pts.push([x0 + k * (0.28 + rnd() * 0.22), 1 - (y + (rnd() - 0.5) * 0.4 + k * 0.05) / 6.5])
      strokes.push(pts)
    }
    const brush = strokeLayer3D(T, strokes, { w: 9, h: 6.5, zAt: () => 0, width: 0.008, lift: 0.0018, material: gloss })
    if (brush) { brush.position.set(0, 0, frontZ); root.add(brush) }

    // Micro-cracks: only legible close up, radiating from the opening.
    const cracks = []
    for (let i = 0; i < 14; i++) {
      const y = 0.2 + rnd() * 2.8
      const side = rnd() > 0.5 ? 1 : -1
      const pts = [[side * (0.85 + rnd() * 0.12), 1 - y / 6.5]]
      for (let k = 1; k < 5; k++) pts.push([pts[0][0] + side * k * (0.12 + rnd() * 0.2), pts[0][1] + (rnd() - 0.5) * 0.05])
      cracks.push(pts)
    }
    const crackLines = strokeLayer3D(T, cracks, { w: 9, h: 6.5, zAt: () => 0, width: 0.0018, lift: 0.0018, material: matte })
    if (crackLines) { crackLines.position.set(0, 0, frontZ + 0.0002); root.add(crackLines) }

    // One restrained red brush stroke on the lower left.
    const red = new T.MeshStandardMaterial({ color: 0x7e2a22, roughness: 0.45, metalness: 0.03 })
    const accent = strokeLayer3D(T, [[[0.17, 0.93], [0.25, 0.9], [0.31, 0.86]]], {
      w: 9, h: 6.5, zAt: () => 0, width: 0.008, lift: 0.0019, material: red,
    })
    if (accent) { accent.position.set(0, 0, frontZ + 0.0004); root.add(accent) }

    // Pigment chips on the floor near the square.
    const chipGeo = new T.CircleGeometry(0.018, 8)
    const chipMat = new T.MeshStandardMaterial({ color: 0x161617, roughness: 0.7, metalness: 0.04 })
    const chips = new T.InstancedMesh(chipGeo, chipMat, 46)
    const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3()
    for (let i = 0; i < 46; i++) {
      const px = (rnd() - 0.5) * 5.4
      const pz = slab.position.z + depth / 2 + 0.2 + rnd() * 2.2
      e.set(-Math.PI / 2 + (rnd() - 0.5) * 0.5, 0, rnd() * Math.PI)
      q.setFromEuler(e)
      s.set(0.6 + rnd() * 1.4, 0.6 + rnd() * 1.4, 1)
      m4.compose(new T.Vector3(px, 0.006, pz), q, s)
      chips.setMatrixAt(i, m4)
    }
    chips.instanceMatrix.needsUpdate = true
    chips.name = 'pigment-chips'
    root.add(chips)
  }

  seatOnOrigin(T, root)
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })

  root.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(root, true)
  const center = box.getCenter(new T.Vector3())
  const focus = new T.Object3D(); focus.name = 'focus'
  focus.position.set(center.x - root.position.x, center.y - root.position.y, center.z - root.position.z)
  root.add(focus)

  return {
    root,
    anchors: { focus },
    update() {},
    dispose() { disposeTree(root); disposeMaterials(mats) },
    meta: { crackWidth: 1.5, crackHeight: 2.78, slab: id === 'S-010' ? 4.0 : 1.2 },
  }
}
