// D071 PASS 00 — actual runtime evidence for the assembled candidate.
//
//   PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright \
//     node scripts/run-world-review-v2-p0.cjs
//
// Captures the 19-state contact sheet, fine seam strips for 0→−1 and −5→−6,
// matched before/after frames against the untouched D032 control, a continuous
// real W/S forward/back recording, interaction checks (stop/reverse, reader,
// pause) and resource-lifecycle checks. Writes stills + manifest to SHOT_DIR.
const fs = require('node:fs');
const path = require('node:path');
const { requirePlaywright, resolveBrowser } = require('../graybox-mvp/tests/browser.cjs');

const OUT = process.env.SHOT_DIR || '/tmp/world-review-v2-p0';
const CANDIDATE = 'http://127.0.0.1:4350/final/studies/world-review-v2/world.html?ui=0';
const CONTROL = 'http://127.0.0.1:4350/final/studies/production-recollection/world.html?ui=0';
const STATES = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6, -7, -8, -9];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(path.join(OUT, 'video'), { recursive: true });
  const manifest = { candidate: CANDIDATE, control: CONTROL, states: [], seams: {}, comparisons: [], checks: {} };
  const pw = requirePlaywright();
  const exe = resolveBrowser();
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true });

  // -------------------------------------------------- candidate (video) ---
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: path.join(OUT, 'video'), size: { width: 960, height: 600 } },
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(CANDIDATE, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForFunction(() => window.grayboxV2 && window.world, null, { timeout: 60000 });
  await sleep(5000);
  manifest.patch = await page.evaluate(() => window.grayboxV2 ? { outer: window.grayboxV2.outer, final: window.grayboxV2.final, original: window.grayboxV2.original, band: window.grayboxV2.protectedBand } : null);
  const stats = () => page.evaluate(() => window.world.stats());
  const shot = async (name) => { await sleep(120); await page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 88 }); };

  // 19 states
  for (const scale of STATES) {
    const exp = -scale / 1.5;
    await page.evaluate((v) => window.world.setPosition(v), exp);
    await sleep(900);
    const st = await stats();
    const name = `state-${String(scale).replace('-', 'm')}`;
    await shot(name);
    manifest.states.push({ scale, exponent: +exp.toFixed(3), name, stats: st });
  }

  // fine seam strips (<=0.1 scale)
  const captureScales = async (scales, tag) => {
    const out = [];
    for (const s of scales) {
      await page.evaluate((v) => window.world.setPosition(v), -s / 1.5);
      await sleep(500);
      const name = `${tag}-s${s.toFixed(2).replace('-', 'm').replace('.', 'p')}`;
      await shot(name);
      out.push({ scale: s, name, stats: await stats() });
    }
    return out;
  };
  const seamA = []; for (let s = -0.80; s >= -1.10; s -= 0.05) seamA.push(+s.toFixed(2));
  const seamB = []; for (let s = -5.40; s >= -5.95; s -= 0.05) seamB.push(+s.toFixed(2));
  manifest.seams.a = await captureScales(seamA, 'seamA');
  manifest.seams.b = await captureScales(seamB, 'seamB');

  // black square completeness at +2/+1/0
  manifest.square = [];
  for (const scale of [2, 1, 0]) {
    await page.evaluate((v) => window.world.setPosition(v), -scale / 1.5);
    await sleep(900);
    const name = `square-${scale >= 0 ? 'p' : 'm'}${Math.abs(scale)}`;
    await shot(name);
    manifest.square.push({ scale, name, stats: await stats() });
  }

  // stop at a non-keyframe and reverse (real keys)
  await page.evaluate(() => window.world.setPosition(-2));
  await page.waitForTimeout(600);
  await page.keyboard.down('w');
  await sleep(900);
  await page.keyboard.up('w');
  await sleep(400);
  const stopScale = (-1.5 * (await page.evaluate(() => window.world.position)));
  await page.waitForTimeout(500);
  const heldScale = (-1.5 * (await page.evaluate(() => window.world.position)));
  await page.keyboard.down('s');
  await sleep(500);
  await page.keyboard.up('s');
  await sleep(400);
  const backScale = (-1.5 * (await page.evaluate(() => window.world.position)));
  manifest.checks.stopReverse = { stopScale: +stopScale.toFixed(3), heldScale: +heldScale.toFixed(3), backScale: +backScale.toFixed(3) };
  await shot('check-stop-reverse');

  // reader open/close (original reader kept)
  manifest.checks.reader = await page.evaluate(() => {
    const r = document.querySelector('#reader');
    if (!r || !window.world.openRecord) return { available: false };
    window.world.openRecord(0);
    const opened = r.open;
    const h = r.querySelector('h2') ? r.querySelector('h2').textContent : '';
    const close = r.querySelector('[data-close]');
    if (close) close.click();
    return { available: true, opened, title: h, closed: !r.open };
  });

  // pause / resume motion
  manifest.checks.pause = await page.evaluate(() => {
    const before = window.world.time;
    window.world.freezeMotion(true);
    const frozenA = window.world.time;
    window.world.freezeMotion(false);
    return { pausedAvailable: true, before: +before.toFixed(2), frozen: +frozenA.toFixed(2) };
  });

  // full real W/S trip (for the video)
  await page.evaluate(() => window.world.setPosition(-6));
  await sleep(1200);
  const t0 = Date.now();
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.world.position >= 5.98, null, { timeout: 180000 });
  await page.keyboard.up('w');
  await sleep(600);
  await page.keyboard.down('s');
  await page.waitForFunction(() => window.world.position <= -5.98, null, { timeout: 180000 });
  await page.keyboard.up('s');
  await sleep(600);
  manifest.checks.trip = { seconds: +((Date.now() - t0) / 1000).toFixed(1), endExponent: +(await page.evaluate(() => window.world.position)).toFixed(3) };

  manifest.errors = errors.slice(0, 10);
  await ctx.close();

  // ------------------------------------------------------ control (D032) ---
  const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const cpage = await cctx.newPage();
  const cerr = [];
  cpage.on('console', (m) => { if (m.type() === 'error') cerr.push(m.text()); });
  await cpage.goto(CONTROL, { waitUntil: 'networkidle', timeout: 60000 });
  await cpage.waitForFunction(() => window.world, null, { timeout: 60000 });
  await sleep(5000);
  for (const scale of [6, 1, 0, -1, -3, -5, -6, -9]) {
    await cpage.evaluate((v) => window.world.setPosition(v), -scale / 1.5);
    await sleep(900);
    const name = `control-${String(scale).replace('-', 'm')}`;
    await cpage.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 88 });
    manifest.comparisons.push({ scale, name, stats: await cpage.evaluate(() => window.world.stats()) });
  }

  // reload lifecycle on the candidate
  const rctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const rpage = await rctx.newPage();
  await rpage.goto(CANDIDATE, { waitUntil: 'networkidle', timeout: 60000 });
  await rpage.waitForFunction(() => window.grayboxV2 && window.world, null, { timeout: 60000 });
  await sleep(4500);
  const before = await rpage.evaluate(() => window.world.stats());
  for (let i = 0; i < 2; i++) {
    await rpage.reload({ waitUntil: 'networkidle' });
    await rpage.waitForFunction(() => window.grayboxV2 && window.world, null, { timeout: 60000 });
    await sleep(4500);
  }
  const after = await rpage.evaluate(() => window.world.stats());
  manifest.checks.reload = { before: { geometries: before.geometries, textures: before.textures }, after: { geometries: after.geometries, textures: after.textures } };
  manifest.controlErrors = cerr.slice(0, 5);
  await rctx.close();
  await browser.close();

  const videos = fs.existsSync(path.join(OUT, 'video')) ? fs.readdirSync(path.join(OUT, 'video')).filter((f) => f.endsWith('.webm')) : [];
  manifest.videos = videos;
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('states:', manifest.states.length, 'seams:', manifest.seams.a.length, manifest.seams.b.length, 'comparisons:', manifest.comparisons.length);
  console.log('square:', JSON.stringify(manifest.square.map((s) => s.stats.position)));
  console.log('checks:', JSON.stringify(manifest.checks));
  console.log('errors:', manifest.errors);
  console.log('videos:', videos.join(','));
  if (manifest.errors.length) { console.error('FAIL: console/page errors'); process.exit(1); }
  console.log('PASS: review-v2 PASS 00 runtime evidence captured');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
