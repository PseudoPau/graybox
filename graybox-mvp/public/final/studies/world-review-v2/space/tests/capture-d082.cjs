// D082 — actual-runtime evidence capture for the dsh/d082-space slice.
//
//   PLAYWRIGHT_MODULE=/path/to/playwright node space/tests/capture-d082.cjs
//
// Writes stills, A/B pairs, signals, performance, protected-band diffs and a
// manifest into docs/final/evidence/d082/dsh/. No source file is modified.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { requirePlaywright, resolveBrowser } = require('../../../../../../tests/browser.cjs');

const HERE = __dirname;
const REPO = path.resolve(HERE, '../../../../../../..');
const STUDY = path.resolve(HERE, '..', '..');
const OUT = process.env.D082_OUT || path.join(REPO, 'docs/final/evidence/d082/dsh');
const BASE_URL = process.env.D082_BASE || 'http://127.0.0.1:4372/final/studies/world-review-v2/world.html';
const VARIANT_QUERY = 'variant=d082-space';
const BASE_SHA = '7ee2d05b212500a9502bb3cb482245c3e7360bd7';
const STATES = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6, -7, -8, -9];
const SEAM_S02 = [0, -0.15, -0.3, -0.45, -0.6, -0.75, -0.9, -1.0];
const SEAM_S04 = [-5.0, -5.2, -5.4, -5.55, -5.6, -5.8, -6.0, -6.2];
const MID = [];
for (let s = 7; s >= 3.0001; s -= 0.25) MID.push(+s.toFixed(2));
const PROTECTED = [9, 8, 7, 2, 1, 0, -1, -3, -5, -6];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const ensure = (d) => fs.mkdirSync(d, { recursive: true });
const jpg = (file, opts = {}) => ({ path: file, type: 'jpeg', quality: 88, ...opts });

function record() {
  return { files: [], states: [], checks: {}, errors: [] };
}

async function openPage(browser, variant, viewport = { width: 1280, height: 800 }) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  const url = BASE_URL + '?ui=0&debug=1&dpr=1' + (variant ? '&' + VARIANT_QUERY : '');
  await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction((v) => !!window.world && (v ? !!window.grayboxD082 : !!window.grayboxV2Debug), variant, { timeout: 120000 });
  await sleep(1500);
  await page.evaluate(() => { window.world.freezeMotion(true); window.world.setTime(3); });
  return { ctx, page, errors, url };
}

async function still(page, scale, file) {
  await page.evaluate((v) => { window.world.setPosition(v); window.world.setTime(3); }, -scale / 1.5);
  await sleep(320);
  await page.screenshot(jpg(file));
}

async function main() {
  ensure(OUT);
  for (const d of ['baseline', 'variant', 'ab', 'seams', 'mid', 'protected', 'perf']) ensure(path.join(OUT, d));
  const pw = requirePlaywright();
  const browser = await pw.chromium.launch({ executablePath: resolveBrowser(), headless: true });
  const manifest = {
    task: 'D082-W / dsh/d082-space evidence',
    generatedAt: new Date().toISOString(),
    baseSha: BASE_SHA,
    branch: 'dsh/d082-space',
    worktree: REPO,
    study: 'graybox-mvp/public/final/studies/world-review-v2',
    urls: { baseline: BASE_URL + '?ui=0', variant: BASE_URL + '?ui=0&' + VARIANT_QUERY },
    environment: {},
    hashes: {},
    stateEvidence: {},
    ab: [],
    midFrames: [],
    seams: { s02: SEAM_S02, s04: SEAM_S04 },
    signals: null,
    performance: null,
    protected: null,
    consoleErrors: {},
  };

  const base = await openPage(browser, false);
  const variant = await openPage(browser, true);
  await base.page.evaluate(() => { window.world.resetPerformance(); });
  await variant.page.evaluate(() => { window.world.resetPerformance(); });

  // renderer / device metadata
  const env = await base.page.evaluate(() => {
    const r = window.grayboxV2Debug.renderer, gl = r.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
      viewport: [innerWidth, innerHeight], dpr: devicePixelRatio,
      pixelRatio: r.getPixelRatio(), logarithmicDepth: r.capabilities.logarithmicDepthBuffer,
      browser: navigator.userAgent, platform: navigator.platform,
    };
  });
  manifest.environment = { ...env, headless: true };

  // --- 19 scales, both candidates -----------------------------------------
  for (const [tag, page] of [['baseline', base.page], ['variant', variant.page]]) {
    const rows = [];
    for (const s of STATES) {
      const name = String(s).replace('-', 'm');
      await still(page, s, path.join(OUT, tag, `state-${name}.jpg`));
      rows.push({ scale: s, name: `state-${name}.jpg`, stats: await page.evaluate(() => window.world.stats()) });
    }
    manifest.stateEvidence[tag] = rows;
  }

  // --- seams + mid frames --------------------------------------------------
  for (const [tag, page] of [['baseline', base.page], ['variant', variant.page]]) {
    for (const s of SEAM_S02) await still(page, s, path.join(OUT, 'seams', `${tag}-s02-${String(s).replace('-', 'm')}.jpg`));
    for (const s of SEAM_S04) await still(page, s, path.join(OUT, 'seams', `${tag}-s04-${String(s).replace('-', 'm')}.jpg`));
    for (const s of MID) await still(page, s, path.join(OUT, 'mid', `${tag}-${String(s).replace('-', 'm')}.jpg`));
  }

  // --- same-camera A/B at +6…+3 -------------------------------------------
  for (const s of [6, 5, 4, 3]) {
    await still(base.page, s, path.join(OUT, 'ab', `baseline-${s}.jpg`));
    await still(variant.page, s, path.join(OUT, 'ab', `variant-${s}.jpg`));
    const a = await base.page.evaluate(() => window.world.stats());
    const b = await variant.page.evaluate(() => window.world.stats());
    manifest.ab.push({ scale: s, baseline: a, variant: b });
  }
  // M01 close-ups: same camera, clipped to the arch / footing region.
  for (const [tag, page] of [['baseline', base.page], ['variant', variant.page]]) {
    await page.evaluate(() => { window.world.setPosition(-4 / 1.5); window.world.setTime(3); });
    await sleep(320);
    await page.screenshot(jpg(path.join(OUT, 'ab', `${tag}-m01-closeup-plus6.jpg`), { clip: { x: 160, y: 0, width: 960, height: 560 } }));
    await page.evaluate(() => { window.world.setPosition(-3 / 1.5); window.world.setTime(3); });
    await sleep(320);
    await page.screenshot(jpg(path.join(OUT, 'ab', `${tag}-m01-closeup-plus4.jpg`), { clip: { x: 160, y: 0, width: 960, height: 560 } }));
    // water / bank close-up at +4
    await page.evaluate(() => { window.world.setPosition(-4 / 1.5); window.world.setTime(3); });
    await sleep(320);
    await page.screenshot(jpg(path.join(OUT, 'ab', `${tag}-water-plus4.jpg`), { clip: { x: 0, y: 480, width: 800, height: 320 } }));
  }

  // --- signals -------------------------------------------------------------
  if (variant.page) {
    const samples = [];
    for (const s of [6, 5, 4, 3]) {
      await variant.page.evaluate((v) => { window.world.setPosition(v); window.world.setTime(3); }, -s / 1.5);
      await sleep(250);
      samples.push({ scale: s, reading: await variant.page.evaluate(() => window.grayboxSceneSignals()) });
    }
    manifest.signals = {
      contract: 'interface.schema.json (version 1)',
      samples,
      stableIds: ['vessel-aureole', 'arch-threshold', 'pond-mirror', 'ring-observatory'],
      bearingRule: '0° = camera forward, clockwise; right = +90°',
      distanceUnit: 'Three.js scene units (not metres)',
      occlusion: 'optical signals are ray-tested; blocked strength is multiplied by 0.15 and the signal is still reported',
    };
  }

  // --- protected / outside-slice comparison --------------------------------
  if (true) {
    const diffPage = await browser.newPage();
    await diffPage.goto('about:blank');
    const rows = [];
    for (const s of PROTECTED) {
      const name = String(s).replace('-', 'm');
      const pf = path.join(OUT, 'protected', `baseline-${name}.png`);
      const vf = path.join(OUT, 'protected', `variant-${name}.png`);
      for (const [page, file] of [[base.page, pf], [variant.page, vf]]) {
        await page.evaluate((v) => { window.world.setPosition(v); window.world.setTime(3); }, -s / 1.5);
        await sleep(300);
        await page.screenshot({ path: file });
      }
      const b64 = (f) => fs.readFileSync(f).toString('base64');
      const metric = await diffPage.evaluate(async ([b, v]) => {
        const load = (d) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,' + d; });
        const [ib, iv] = await Promise.all([load(b), load(v)]);
        const c = document.createElement('canvas'); c.width = ib.width; c.height = ib.height;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, c.width, c.height);
        x.clearRect(0, 0, c.width, c.height); x.drawImage(iv, 0, 0); const dv = x.getImageData(0, 0, c.width, c.height);
        let sum = 0, max = 0, n = 0;
        for (let i = 0; i < db.data.length; i += 4) {
          const d = Math.abs(db.data[i] - dv.data[i]) + Math.abs(db.data[i + 1] - dv.data[i + 1]) + Math.abs(db.data[i + 2] - dv.data[i + 2]);
          sum += d; if (d > max) max = d; if (d) n++;
          const amp = Math.min(255, d * 4);
          db.data[i] = amp; db.data[i + 1] = amp; db.data[i + 2] = amp; db.data[i + 3] = 255;
        }
        x.putImageData(db, 0, 0);
        return { mad: +(sum / (db.data.length / 4)).toFixed(4), max, diffPct: +(100 * n / (db.data.length / 4)).toFixed(2), diffPng: c.toDataURL('image/png').split(',')[1] };
      }, [b64(pf), b64(vf)]);
      fs.writeFileSync(path.join(OUT, 'protected', `diff-${name}.png`), Buffer.from(metric.diffPng, 'base64'));
      delete metric.diffPng;
      rows.push({ scale: s, ...metric, classification: s >= 3 || s >= -5.01 && s <= -0.99 ? 'outside slice / protected' : 'outside slice' });
    }
    await diffPage.close();
    manifest.protected = { scales: PROTECTED, rows };
  }

  // Close the still pages first: concurrent rAF loops would halve the GPU
  // throughput measured in the performance pass.
  await base.ctx.close();
  await variant.ctx.close();

  // --- performance at the D081 evidence viewport --------------------------
  {
    const perfCtx = await browser.newContext({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: 1 });
    const perfPage = await perfCtx.newPage();
    const perf = { viewport: [1100, 700], dpr: 1, method: '5 s steady state after setPosition; world.stats() median of last 30 frames', rows: [] };
    for (const [tag, variantFlag] of [['baseline', false], ['variant', true]]) {
      await perfPage.goto(BASE_URL + '?ui=0&debug=1&dpr=1' + (variantFlag ? '&' + VARIANT_QUERY : ''), { waitUntil: 'networkidle', timeout: 120000 });
      await perfPage.waitForFunction((v) => !!window.world && (v ? !!window.grayboxD082 : !!window.grayboxV2Debug), variantFlag, { timeout: 120000 });
      await sleep(1500);
      for (const s of [6, 5, 4, 3]) {
        await perfPage.evaluate((v) => window.world.setPosition(v), -s / 1.5);
        // warm up shader compilation for the newly visible layers before the
        // steady-state window (first-entry frames are not representative)
        await sleep(2500);
        await perfPage.evaluate(() => window.world.resetPerformance());
        await sleep(5000);
        perf.rows.push({ tag, scale: s, stats: await perfPage.evaluate(() => window.world.stats()) });
      }
    }
    await perfCtx.close();
    manifest.performance = perf;
  }

  manifest.consoleErrors = { baseline: base.errors, variant: variant.errors };
  manifest.hashes = {
    baselineGlb: sha256(path.join(STUDY, 'graybox-v2-patch.glb')),
    variantGlb: sha256(path.join(STUDY, 'variant-d082-space.glb')),
    manifest: sha256(path.join(STUDY, 'd082-manifest.json')),
    adapter: sha256(path.join(STUDY, 'adapter.js')),
    passage: sha256(path.join(STUDY, 'passage-v2.js')),
    worldHtml: sha256(path.join(STUDY, 'world.html')),
    runtime: sha256(path.join(STUDY, 'space/runtime.js')),
    build: sha256(path.join(STUDY, 'space/build-variant.mjs')),
  };
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  fs.writeFileSync(path.join(OUT, 'signals.json'), JSON.stringify(manifest.signals, null, 2) + '\n');
  fs.writeFileSync(path.join(OUT, 'performance.json'), JSON.stringify(manifest.performance, null, 2) + '\n');
  fs.writeFileSync(path.join(OUT, 'protected.json'), JSON.stringify(manifest.protected, null, 2) + '\n');
  console.log(JSON.stringify({ out: OUT, states: STATES.length, ab: manifest.ab.length, protected: manifest.protected.rows, perf: manifest.performance.rows.map((r) => [r.tag, r.scale, +r.stats.fps.toFixed(1)]), errors: manifest.consoleErrors }, null, 2));
  await browser.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
