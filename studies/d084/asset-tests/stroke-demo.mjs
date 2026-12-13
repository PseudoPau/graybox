#!/usr/bin/env node
// B03 stroke/emboss/fibre demonstration. Applies the same demo polyline set to
// every carrier, verifies the named surface UV range, counts stroke and fibre
// meshes, and measures how far the sheet itself was displaced.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as THREE from 'three'

const DIR = resolve(fileURLToPath(new URL('../', import.meta.url)))
const demo = JSON.parse(readFileSync(resolve(DIR, 'asset-tests/strokes-demo.json'), 'utf8'))
const reg = JSON.parse(readFileSync(resolve(DIR, 'registry/dsh.json'), 'utf8'))
const items = reg.items.filter(i => i.batch === 'B03')
const out = []
let failures = 0

for (const item of items) {
  const mod = await import(pathToFileURL(resolve(DIR, item.entry)).href)
  const rec = { id: item.id, name: item.name }
  try {
    const a = await mod.create({ THREE, id: item.id, seed: 83, variant: 'world' })
    const surface = a.root.getObjectByName('surface')
    const uv = surface?.geometry?.attributes?.uv
    if (!surface) throw new Error('no surface mesh')
    if (!uv) throw new Error('surface has no uv')
    let umin = 1, umax = 0, vmin = 1, vmax = 0
    for (let i = 0; i < uv.count; i++) {
      umin = Math.min(umin, uv.getX(i)); umax = Math.max(umax, uv.getX(i))
      vmin = Math.min(vmin, uv.getY(i)); vmax = Math.max(vmax, uv.getY(i))
    }
    const p = surface.geometry.attributes.position
    const before = new Float32Array(p.count)
    for (let i = 0; i < p.count; i++) before[i] = p.getZ(i)
    a.update({ time: 0.5, dt: 0, state: { strokes: demo.strokes } })
    let moved = 0, maxLift = 0
    for (let i = 0; i < p.count; i++) {
      const d = Math.abs(p.getZ(i) - before[i])
      if (d > 1e-7) moved++
      maxLift = Math.max(maxLift, d)
    }
    let lines = 0, fibers = 0
    a.root.traverse(o => {
      if (o.userData?.isStrokeLayer) lines++
      if (o.userData?.isFiberLayer) fibers++
    })
    // A second identical update must be idempotent (no accumulating layers).
    a.update({ time: 1, dt: 0, state: { strokes: demo.strokes } })
    let lines2 = 0
    a.root.traverse(o => { if (o.userData?.isStrokeLayer) lines2++ })
    rec.surface = surface.name
    rec.uv = { u: [+umin.toFixed(3), +umax.toFixed(3)], v: [+vmin.toFixed(3), +vmax.toFixed(3)] }
    rec.strokes = demo.strokes.length
    rec.strokeMeshes = lines
    rec.fiberMeshes = fibers
    rec.embossedVertices = moved
    rec.maxLiftMm = +(maxLift * 1000).toFixed(3)
    rec.idempotent = lines2 === lines
    rec.ok = umin >= 0 && umax <= 1 && vmin >= 0 && vmax <= 1 && moved > 0 && rec.idempotent
    if (!rec.ok) failures++
    a.dispose()
    console.log(`${rec.ok ? 'OK  ' : 'FAIL'} ${item.id} uv[${umin.toFixed(2)}..${umax.toFixed(2)}]/${vmin.toFixed(2)}..${vmax.toFixed(2)} · stroke meshes ${lines} · fibres ${fibers} · embossed ${moved} verts · max ${rec.maxLiftMm} mm`)
  } catch (e) {
    rec.error = String(e.stack || e); failures++
    console.log('FAIL ' + item.id + ' ' + e.message)
  }
  out.push(rec)
}

mkdirSync(resolve(DIR, 'asset-tests/metrics'), { recursive: true })
writeFileSync(resolve(DIR, 'asset-tests/metrics/strokes-B03.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  note: 'Demo strokes are transient; no carrier stores or uploads user data.',
  demo: 'asset-tests/strokes-demo.json', items: out,
}, null, 2))
console.log(`\n${out.length} carriers · ${failures} failures · asset-tests/metrics/strokes-B03.json`)
if (failures) process.exitCode = 1
