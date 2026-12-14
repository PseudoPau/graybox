#!/usr/bin/env node
// Graybox D084 · production audit beyond contracts/check.mjs.
// Checks origin seating, joint extremes, double-instantiation determinism,
// texture/material/geometry disposal and reports real geometry budgets.
//
// Usage: node asset-tests/audit.mjs --batch B01 [--out asset-tests/metrics/audit-B01.json]

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import * as THREE from 'three'

const DIR = resolve(fileURLToPath(new URL('../', import.meta.url)))
const args = process.argv.slice(2)
const opt = (n, d = null) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d }
const batch = opt('batch', 'B01')
const out = resolve(DIR, opt('out', `asset-tests/metrics/audit-${batch}.json`))

const reg = JSON.parse(readFileSync(resolve(DIR, 'registry/dsh.json'), 'utf8'))
const items = reg.items.filter(i => i.batch === batch)
if (!items.length) { console.error('no items in batch ' + batch); process.exit(1) }

const near = (a, b, eps) => Math.abs(a - b) <= eps
const results = []
let failed = 0

function count(root) {
  let meshes = 0, tris = 0, points = 0
  const mats = new Set(), texs = new Set()
  root.traverse(o => {
    if (!o.isMesh) return
    meshes++
    const g = o.geometry
    if (g) tris += (g.index ? g.index.count : g.attributes.position.count) / 3
    const list = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of list) {
      if (!m) continue
      mats.add(m)
      for (const k of ['map', 'roughnessMap', 'metalnessMap', 'normalMap', 'alphaMap', 'emissiveMap']) if (m[k]?.isTexture) texs.add(m[k])
    }
  })
  return { meshes, triangles: Math.round(tris), materials: mats.size, textures: texs.size }
}

function box(root) {
  root.updateMatrixWorld(true)
  return new THREE.Box3().setFromObject(root, true)
}

for (const item of items) {
  const entry = pathToFileURL(resolve(DIR, item.entry)).href
  const mod = await import(entry)
  const rec = { id: item.id, name: item.name, entry: item.entry, batch: item.batch }
  try {
    for (const variant of ['world', 'archive']) {
      const a = await mod.create({ THREE, id: item.id, seed: 83, variant })
      a.update({ time: 0, dt: 0, state: {} })
      const b0 = box(a.root)
      const c = count(a.root)
      const size = b0.getSize(new THREE.Vector3())
      const center = b0.getCenter(new THREE.Vector3())
      const v = { variant, ...c, size: size.toArray(), min: b0.min.toArray(), max: b0.max.toArray(), origin: {
        bottom: +b0.min.y.toFixed(6), centerX: +center.x.toFixed(6), centerZ: +center.z.toFixed(6),
      } }
      const problems = []
      if (!near(b0.min.y, 0, 0.002)) problems.push(`bottom not at y=0: ${b0.min.y}`)
      if (!near(center.x, 0, 0.003)) problems.push(`x centre ${center.x}`)
      if (!near(center.z, 0, 0.003)) problems.push(`z centre ${center.z}`)
      for (const n of [...b0.min.toArray(), ...b0.max.toArray()]) if (!Number.isFinite(n)) problems.push('non-finite bbox')
      // Joint extremes, when the asset exposes an opening.
      if (['D-001','D-002','D-008','D-011','D-012'].includes(item.id)) {
        const extremes = []
        for (const open of [0, 0.5, 1]) {
          a.update({ time: 1, dt: 0, state: { open } })
          const bb = box(a.root)
          extremes.push({ open, size: bb.getSize(new THREE.Vector3()).toArray().map(n => +n.toFixed(5)) })
        }
        v.extremes = extremes
        const dx = Math.abs(extremes[2].size[0] - extremes[0].size[0])
        const dy = Math.abs(extremes[2].size[1] - extremes[0].size[1])
        const dz = Math.abs(extremes[2].size[2] - extremes[0].size[2])
        if (Math.max(dx, dy, dz) < 0.001) problems.push('open 0..1 produces no measurable travel')
      }
      // Determinism: a fresh instance must match at t=2.
      const d = await mod.create({ THREE, id: item.id, seed: 83, variant })
      for (const t of [0, 1 / 60, 2]) d.update({ time: t, dt: t ? 1 / 60 : 0, state: {} })
      const b1 = box(d.root)
      if (b0.min.distanceTo(b1.min) > 1e-6 || b0.max.distanceTo(b1.max) > 1e-6) problems.push('non-deterministic bbox')
      d.dispose()
      // Disposal: every geometry and material must emit 'dispose'.
      const geos = new Set(), matsSet = new Set()
      const geoDone = new Set(), matDone = new Set()
      a.root.traverse(o => {
        if (o.geometry) { geos.add(o.geometry); o.geometry.addEventListener('dispose', () => geoDone.add(o.geometry)) }
        if (o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
          matsSet.add(m); m.addEventListener('dispose', () => matDone.add(m))
        }
      })
      const geoCount = geos.size, matCount = matsSet.size
      a.dispose()
      v.dispose = { geometries: `${geoDone.size}/${geoCount}`, materials: `${matDone.size}/${matCount}` }
      if (geoDone.size !== geoCount || matDone.size !== matCount) problems.push('dispose incomplete')
      v.ok = problems.length === 0
      v.problems = problems
      if (problems.length) failed++
      rec[variant] = v
    }
    results.push(rec)
    console.log(`${rec.world.ok && rec.archive.ok ? 'OK  ' : 'FAIL'} ${item.id} ${item.name} · ${rec.world.triangles} tris · ${rec.world.meshes} draws · ${rec.world.size.map(n => n.toFixed(3)).join('×')} m`)
    for (const variant of ['world', 'archive']) if (!rec[variant].ok) console.log('     ' + variant + ': ' + rec[variant].problems.join('; '))
  } catch (e) {
    rec.error = String(e && e.stack || e)
    results.push(rec); failed++
    console.log('FAIL ' + item.id + ' ' + e.message)
  }
}

mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify({ generatedAt: new Date().toISOString(), batch, three: THREE.REVISION, items: results }, null, 2))
console.log(`\n${results.length} items · ${failed} failures · ${out}`)
if (failed) process.exitCode = 1
