#!/usr/bin/env node
// Graybox D084 · offline preview harness.
// Serves studies/d084 over localhost, renders each shot in headless Chrome
// (WebGL2 via ANGLE/SwiftShader) and writes PNG + JSON metrics.
//
// Usage:
//   node asset-tests/preview.mjs --plan asset-tests/shots-B01.json \
//        --out handoff/dsh/evidence/B01 --metrics asset-tests/metrics/B01.json
// Options: --only <substring> --concurrency <n> --sheet <label>

import { createServer } from 'node:http'
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { extname, join, resolve, normalize, sep } from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(fileURLToPath(new URL('../', import.meta.url)))
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const args = process.argv.slice(2)
const opt = (name, def = null) => {
  const i = args.indexOf('--' + name)
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def
}
const flag = name => args.includes('--' + name)

const planPath = resolve(opt('plan', 'asset-tests/shots-B01.json'))
const outDir = resolve(opt('out', 'handoff/dsh/evidence/B01'))
const metricsPath = resolve(opt('metrics', 'asset-tests/metrics/B01.json'))
const only = opt('only')
const sheetLabel = opt('sheet', '')
const concurrency = Math.max(1, Math.min(6, Number(opt('concurrency', 1))))
const sheetOnly = args.includes('--sheet-only')

const MIME = {
  '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary',
}

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1')
      let p = decodeURIComponent(url.pathname)
      if (p === '/') p = '/asset-tests/preview.html'
      const target = normalize(join(ROOT, p))
      if (!target.startsWith(ROOT + sep) && target !== ROOT) { res.writeHead(403); res.end('forbidden'); return }
      if (!existsSync(target)) { res.writeHead(404); res.end('not found ' + p); return }
      const data = await readFile(target)
      res.writeHead(200, { 'content-type': MIME[extname(target)] || 'application/octet-stream', 'cache-control': 'no-store' })
      res.end(data)
    } catch (e) {
      res.writeHead(500); res.end(String(e))
    }
  })
  return new Promise((res, rej) => {
    let port = 8933
    const tryListen = () => server.listen(port, '127.0.0.1', () => res({ server, port }))
    server.on('error', e => { if (e.code === 'EADDRINUSE' && port < 8999) { port++; tryListen() } else rej(e) })
    tryListen()
  })
}

function runChrome(url, { screenshot = null, dump = false, width = 1400, height = 1000 } = {}) {
  const profile = `/tmp/gb-d084-chrome-${process.pid}-${Math.random().toString(36).slice(2, 8)}`
  const flags = [
    '--headless=new', '--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--hide-scrollbars', '--force-device-scale-factor=1', '--no-first-run',
    '--no-default-browser-check', '--mute-audio', '--disable-extensions',
    '--user-data-dir=' + profile, `--window-size=${width},${height}`,
    '--virtual-time-budget=5000', '--run-all-compositor-stages-before-draw',
  ]
  if (screenshot) flags.push('--screenshot=' + screenshot)
  if (dump) flags.push('--dump-dom')
  flags.push(url)
  return new Promise((resolvePromise) => {
    const child = spawn(CHROME, flags, { stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = '', stderr = ''
    child.stdout.on('data', d => { stdout += d })
    child.stderr.on('data', d => { stderr += d })
    const timer = setTimeout(() => child.kill('SIGKILL'), 60000)
    child.on('close', async code => {
      clearTimeout(timer)
      await rm(profile, { recursive: true, force: true }).catch(() => {})
      resolvePromise({ code, stdout, stderr })
    })
  })
}

function shotUrl(base, shot) {
  const q = new URLSearchParams()
  q.set('id', shot.id)
  q.set('variant', shot.variant || 'world')
  q.set('view', shot.view || 'hero')
  q.set('mode', shot.mode || 'asset')
  if (shot.open !== undefined && shot.open !== null) q.set('open', String(shot.open))
  if (shot.time !== undefined) q.set('time', String(shot.time))
  if (shot.anchor) q.set('anchor', shot.anchor)
  if (shot.fit) q.set('fit', String(shot.fit))
  if (shot.detailFit) q.set('detailFit', String(shot.detailFit))
  if (shot.fov) q.set('fov', String(shot.fov))
  if (shot.hide) q.set('hide', shot.hide)
  if (shot.stage) q.set('stage', shot.stage)
  if (shot.strokes) q.set('strokes', '1')
  if (shot.raking) q.set('raking', '1')
  if (shot.clip) q.set('clip', shot.clip)
  if (shot.clipAt !== undefined) q.set('clipAt', String(shot.clipAt))
  if (shot.cam) q.set('cam', shot.cam.join(','))
  if (shot.target) q.set('target', shot.target.join(','))
  if (shot.metrics) q.set('metrics', '1')
  return `${base}/asset-tests/preview.html?${q}`
}

async function metricsFor(base, shot) {
  const { stdout } = await runChrome(shotUrl(base, { ...shot, metrics: true }), { dump: true })
  const m = stdout.match(/<pre id="metrics">([\s\S]*?)<\/pre>/)
  if (!m) return { ok: false, error: 'no metrics block', id: shot.id }
  try { return JSON.parse(m[1]) } catch (e) { return { ok: false, error: 'bad metrics json: ' + e.message } }
}

async function main() {
  if (!existsSync(CHROME)) throw new Error('Chrome not found at ' + CHROME)
  const plan = JSON.parse(await readFile(planPath, 'utf8'))
  let shots = plan.shots || plan
  if (only) shots = shots.filter(s => (s.id + ' ' + s.name + ' ' + (s.view || '')).includes(only))
  if (!shots.length) throw new Error('no shots selected')
  await mkdir(outDir, { recursive: true })
  await mkdir(resolve(metricsPath, '..'), { recursive: true })
  const { server, port } = await startServer()
  const base = `http://127.0.0.1:${port}`
  console.log(`server ${base} · ${shots.length} shots · out ${outDir}`)

  let results = []
  const seen = new Map()
  let cursor = 0
  if (sheetOnly) {
    const prior = JSON.parse(await readFile(metricsPath, 'utf8'))
    results = (prior.shots || []).map(s => ({ name: s.name, file: resolve(ROOT, s.file), ok: s.ok, metrics: s.metrics }))
  }
  async function worker() {
    while (cursor < shots.length) {
      const shot = shots[cursor++]
      const file = join(outDir, `${shot.name}.png`)
      const url = shotUrl(base, shot)
      const t0 = Date.now()
      const { code, stderr } = await runChrome(url, { screenshot: file })
      const ok = code === 0 && existsSync(file)
      let metrics = null
      const key = `${shot.id}|${shot.variant || 'world'}|${shot.view === 'joint' ? 'joint' : 'full'}`
      if (seen.has(key)) metrics = seen.get(key)
      else {
        metrics = await metricsFor(base, shot)
        seen.set(key, metrics)
      }
      results.push({ name: shot.name, file, ok, ms: Date.now() - t0, metrics, stderr: ok ? '' : stderr.slice(-800) })
      console.log(`${ok ? 'OK ' : 'FAIL'} ${shot.name} ${Date.now() - t0}ms ${metrics?.triangles ?? '?'} tris`)
    }
  }
  if (!sheetOnly) await Promise.all(Array.from({ length: concurrency }, worker))
  results.sort((a, b) => a.name.localeCompare(b.name))
  const summary = {
    generatedAt: new Date().toISOString(),
    localDate: new Date().toLocaleDateString('sv-SE'),
    renderer: results[0]?.metrics?.renderer || null,
    note: 'Headless Chrome WebGL2 / ANGLE SwiftShader (CPU rasteriser). Not a GPU benchmark.',
    shots: results.map(r => ({ name: r.name, file: r.file.replace(ROOT + '/', ''), ok: r.ok, metrics: r.metrics })),
  }
  await writeFile(metricsPath, JSON.stringify(summary, null, 2))
  const failed = results.filter(r => !r.ok)
  console.log(`metrics -> ${metricsPath}`)
  if (failed.length) { console.error('FAILED: ' + failed.map(f => f.name).join(', ')); process.exitCode = 1 }

  if (sheetLabel) {
    const rel = results.filter(r => r.ok).map(r => '/' + r.file.replace(ROOT + '/', ''))
    const cols = 3
    const cellW = 520, cellH = 390
    const rows = Math.ceil(rel.length / cols)
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#20201d;color:#efe7d6;font:13px ui-monospace,Menlo,monospace}
h1{font:600 18px ui-monospace,monospace;padding:18px 22px 6px;margin:0;color:#e8c07a}
p{padding:0 22px 12px;margin:0;opacity:.65}
.grid{display:grid;grid-template-columns:repeat(${cols},${cellW}px);gap:10px;padding:0 14px 14px}
figure{margin:0;background:#151513;border:1px solid #39362f}
img{display:block;width:${cellW}px;height:${cellH - 26}px;object-fit:cover}
figcaption{padding:6px 8px;font-size:11px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;height:20px}
</style></head><body><h1>Graybox D084 · ${sheetLabel}</h1>
<p>Headless Chrome WebGL2 / SwiftShader · ${new Date().toLocaleDateString('sv-SE')}</p>
<div class="grid">${rel.map((p, i) => `<figure><img src="${p}"><figcaption>${results.filter(r => r.ok)[i]?.name || ''}</figcaption></figure>`).join('')}</div>
</body></html>`
    const sheetHtml = resolve(ROOT, 'asset-tests/_contact.html')
    await writeFile(sheetHtml, html)
    const sheetFile = join(outDir, `contact-${sheetLabel.replace(/[^\w-]+/g, '_')}.png`)
    const sheetH = 110 + rows * 400
    const { code } = await runChrome(`${base}/asset-tests/_contact.html`, { screenshot: sheetFile, width: 1600, height: sheetH })
    await rm(sheetHtml, { force: true })
    if (code === 0) console.log('contact sheet -> ' + sheetFile)
    else console.error('contact sheet failed')
  }
  server.close()
}

main().catch(e => { console.error(e); process.exit(1) })
