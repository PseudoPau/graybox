#!/usr/bin/env node
// B04 scene audit: corridor clearance by triangle-plane sectioning, bounds
// coverage, and two section diagrams per scene (longitudinal x=0 and a cross
// section). Outputs JSON plus SVG/PNG evidence.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawn } from 'node:child_process'
import * as THREE from 'three'

const DIR = resolve(fileURLToPath(new URL('../', import.meta.url)))
const reg = JSON.parse(readFileSync(resolve(DIR, 'registry/dsh-scenes.json'), 'utf8'))
const outDir = resolve(DIR, 'handoff/dsh/evidence/B04/sections')
mkdirSync(outDir, { recursive: true })
mkdirSync(resolve(DIR, 'asset-tests/metrics'), { recursive: true })

function trianglesOf(root) {
  const out = []
  root.updateMatrixWorld(true)
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return
    const g = o.geometry
    const p = g.attributes.position
    if (!p) return
    const idx = g.index
    const v = new THREE.Vector3()
    const count = idx ? idx.count : p.count
    for (let i = 0; i < count; i += 3) {
      const ia = idx ? idx.getX(i) : i, ib = idx ? idx.getX(i + 1) : i + 1, ic = idx ? idx.getX(i + 2) : i + 2
      const pts = [[], [], []]
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(p, [ia, ib, ic][k]).applyMatrix4(o.matrixWorld)
        pts[k] = [v.x, v.y, v.z]
      }
      out.push({ mesh: o.name || o.type, p: pts })
    }
  })
  return out
}

function planeHits(tris, axis, at) {
  const hits = []
  for (const t of tris) {
    const d = t.p.map(p => p[axis] - at)
    if ((d[0] > 0 && d[1] > 0 && d[2] > 0) || (d[0] < 0 && d[1] < 0 && d[2] < 0)) continue
    const pts = []
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      const da = d[a], db = d[b]
      if (da === db) continue
      if ((da <= 0 && db >= 0) || (da >= 0 && db <= 0)) {
        const f = da / (da - db)
        const P = t.p[a], Q = t.p[b]
        pts.push([P[0] + (Q[0] - P[0]) * f, P[1] + (Q[1] - P[1]) * f, P[2] + (Q[2] - P[2]) * f])
      }
    }
    if (pts.length) hits.push({ mesh: t.mesh, pts })
  }
  return hits
}

function sceneSvg(scene, tris, bounds) {
  const W = 1400, H = 900
  const zMin = -9.5, zMax = 8.5
  const yMax = Math.min(7, Math.max(2.6, bounds.max[1]))
  const longX = z => 90 + ((z - zMin) / (zMax - zMin)) * 1220
  const longY = y => 70 + (1 - y / yMax) * 500
  const crossX = x => 120 + ((x + 3) / 6) * 600
  const crossY = y => 640 + (1 - y / 4.2) * 220
  const meshColor = name => {
    if (name.includes('black-square')) return '#141414'
    if (name.includes('ground') || name.includes('terrain') || name.includes('peat')) return '#6b6459'
    if (name.includes('chamber')) return '#2e2e2e'
    if (name.includes('fissure')) return '#242424'
    if (name.includes('water') || name.includes('swamp')) return '#5f8f8a'
    if (name.includes('stroke') || name.includes('capillary')) return '#a05a4a'
    return '#8f7a5f'
  }
  const parts = []
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`)
  parts.push(`<rect width="${W}" height="${H}" fill="#efe9dc"/>`)
  parts.push(`<text x="90" y="38" font-family="monospace" font-size="20" fill="#1f1d19">${scene.id} · ${scene.name} · 剖面 / section audit</text>`)
  parts.push(`<text x="90" y="600" font-family="monospace" font-size="13" fill="#4a4740">纵向剖面 x=0：z 向右，y 向上；绿色带 = 通道净空 y 0.15–2.0，z +7…−7</text>`)
  parts.push(`<text x="90" y="622" font-family="monospace" font-size="13" fill="#4a4740">横剖面 z=${scene._sectionZ}：绿色框 = ±0.65 m，y 0.15–2.0；灰点 = 三角面与切面的交点</text>`)
  // corridor band
  parts.push(`<rect x="${longX(7)}" y="${longY(2.0)}" width="${longX(-7) - longX(7)}" height="${longY(0.15) - longY(2.0)}" fill="#3f7f5a" opacity="0.16" stroke="#3f7f5a" stroke-width="1"/>`)
  // axes
  parts.push(`<line x1="90" y1="${longY(0)}" x2="1320" y2="${longY(0)}" stroke="#8a8375" stroke-width="1"/>`)
  parts.push(`<line x1="90" y1="70" x2="90" y2="${longY(0)}" stroke="#8a8375" stroke-width="1"/>`)
  for (let z = -9; z <= 8; z += 1) {
    const x = longX(z)
    parts.push(`<line x1="${x.toFixed(1)}" y1="${longY(0)}" x2="${x.toFixed(1)}" y2="${longY(0) + 5}" stroke="#8a8375"/>`)
    if (z % 2 === 0) parts.push(`<text x="${x.toFixed(1)}" y="${longY(0) + 18}" font-family="monospace" font-size="10" fill="#6a6458" text-anchor="middle">${z}</text>`)
  }
  for (let y = 0; y <= yMax; y += 1) {
    parts.push(`<line x1="84" y1="${longY(y)}" x2="90" y2="${longY(y)}" stroke="#8a8375"/>`)
    parts.push(`<text x="78" y="${(longY(y) + 3).toFixed(1)}" font-family="monospace" font-size="10" fill="#6a6458" text-anchor="end">${y}</text>`)
  }
  // true longitudinal section at x=0
  for (const h of planeHits(tris, 0, 0)) {
    if (h.pts.length < 2) continue
    const c = meshColor(h.mesh)
    for (let i = 0; i < h.pts.length - 1; i++) {
      const a = h.pts[i], b = h.pts[i + 1]
      parts.push(`<line x1="${longX(a[2]).toFixed(1)}" y1="${longY(a[1]).toFixed(1)}" x2="${longX(b[2]).toFixed(1)}" y2="${longY(b[1]).toFixed(1)}" stroke="${c}" stroke-width="1.4" opacity="0.85"/>`)
    }
  }
  // cross section
  parts.push(`<rect x="${crossX(-0.65)}" y="${crossY(2.0)}" width="${crossX(0.65) - crossX(-0.65)}" height="${crossY(0.15) - crossY(2.0)}" fill="#3f7f5a" opacity="0.16" stroke="#3f7f5a" stroke-width="1"/>`)
  for (const h of planeHits(tris, 2, scene._sectionZ)) {
    const c = meshColor(h.mesh)
    for (const p of h.pts) parts.push(`<circle cx="${crossX(p[0]).toFixed(1)}" cy="${crossY(p[1]).toFixed(1)}" r="1.6" fill="${c}" opacity="0.85"/>`)
  }
  parts.push(`<line x1="120" y1="${crossY(0)}" x2="720" y2="${crossY(0)}" stroke="#8a8375"/>`)
  parts.push(`<line x1="${crossX(0)}" y1="640" x2="${crossX(0)}" y2="860" stroke="#d8d0c0"/>`)
  parts.push(`<text x="120" y="884" font-family="monospace" font-size="11" fill="#6a6458">x −3 … +3, y 0 … 4.2</text>`)
  parts.push('</svg>')
  return parts.join('\n')
}

function screenshot(svgPath, pngPath) {
  return new Promise(resolveP => {
    const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    const profile = `/tmp/gb-section-${process.pid}-${Math.random().toString(36).slice(2, 8)}`
    const child = spawn(chrome, [
      '--headless=new', '--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1400,900',
      '--user-data-dir=' + profile, '--screenshot=' + pngPath,
      '--virtual-time-budget=1500', 'file://' + svgPath,
    ], { stdio: 'ignore' })
    child.on('close', () => resolveP(true))
    setTimeout(() => { child.kill('SIGKILL'); resolveP(false) }, 30000)
  })
}

const results = []
for (const scene of reg.scenes) {
  const mod = await import(pathToFileURL(resolve(DIR, scene.entry)).href)
  const m = await mod.create({ THREE, id: scene.id, seed: 83, variant: 'world' })
  const tris = trianglesOf(m.root)
  m.root.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(m.root, true)
  const bounds = { min: box.min.toArray(), max: box.max.toArray() }
  const b = scene.bounds
  const inside = bounds.min[0] >= b.min[0] - 0.01 && bounds.max[0] <= b.max[0] + 0.01 &&
    bounds.min[1] >= b.min[1] - 0.01 && bounds.max[1] <= b.max[1] + 0.01 &&
    bounds.min[2] >= b.min[2] - 0.01 && bounds.max[2] <= b.max[2] + 0.01

  const corridor = scene.corridor
  const z0 = corridor.z[0], z1 = corridor.z[1]
  const samples = []
  let violations = 0
  const badMeshes = {}
  const step = 0.25
  for (let z = z1; z <= z0 + 1e-6; z += step) {
    const hits = planeHits(tris, 2, z)
    let worst = 9
    let bad = null
    for (const h of hits) {
      for (const p of h.pts) {
        if (Math.abs(p[0]) < corridor.radius && p[1] > 0.3 && p[1] < 2.0) {
          violations++
          badMeshes[h.mesh] = (badMeshes[h.mesh] || 0) + 1
          if (!bad) bad = { mesh: h.mesh, x: +p[0].toFixed(3), y: +p[1].toFixed(3) }
        }
        if (p[1] > 0.3 && p[1] < 2.0) worst = Math.min(worst, Math.abs(p[0]))
      }
    }
    samples.push({ z: +z.toFixed(2), minAbsX: worst === 9 ? null : +worst.toFixed(3), bad })
  }
  const worstSample = samples.filter(s => s.minAbsX !== null).sort((a, b2) => a.minAbsX - b2.minAbsX)[0] || null
  scene._sectionZ = scene.id === 'S-009' || scene.id === 'S-010' ? -3.5 : 0
  const svg = sceneSvg(scene, tris, bounds)
  const svgPath = resolve(outDir, scene.id + '-section.svg')
  writeFileSync(svgPath, svg)
  const pngPath = resolve(outDir, scene.id + '-section.png')
  await screenshot(svgPath, pngPath)

  const rec = {
    id: scene.id, name: scene.name, triangles: tris.length,
    rootBounds: { min: bounds.min.map(n => +n.toFixed(2)), max: bounds.max.map(n => +n.toFixed(2)) },
    registryBounds: scene.bounds, boundsCovered: inside,
    corridor: { radius: corridor.radius, z: [z0, z1], samples: samples.length },
    violations, worstSample, badMeshes, section: `handoff/dsh/evidence/B04/sections/${scene.id}-section.png`,
  }
  rec.ok = violations === 0 && inside
  results.push(rec)
  console.log(`${rec.ok ? 'OK  ' : 'FAIL'} ${scene.id} · ${tris.length} tris · violations ${violations} · bounds ${inside ? 'ok' : 'OUT'} · worst ${worstSample ? worstSample.minAbsX : '—'} m @z=${worstSample ? worstSample.z : '—'}`)
  m.dispose()
}

writeFileSync(resolve(DIR, 'asset-tests/metrics/scenes-B04.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  note: 'Clearance sampled every 0.25 m along the standard corridor; ground below 0.15 m and ceiling above 2.0 m excluded.',
  results,
}, null, 2))
const failures = results.filter(r => !r.ok).length
console.log(`\n${results.length} scenes · ${failures} failures`)
if (failures) process.exitCode = 1
