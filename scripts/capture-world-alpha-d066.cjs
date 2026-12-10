// D066 — V01/V02 before/after pairs and the +6..0 continuous forward/back clip.
//
//   PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright node scripts/capture-world-alpha-d066.cjs
//
// Control (D032, untouched) vs Alpha candidate at the same states and viewport.
// The +6..0 clip uses real W/S input inside the Alpha.
const fs = require('node:fs');
const path = require('node:path');
const { requirePlaywright, resolveBrowser } = require('../graybox-mvp/tests/browser.cjs');
const OUT = process.env.SHOT_DIR || '/tmp/world-alpha-d066';
const ALPHA = 'http://127.0.0.1:4350/final/studies/world-alpha/world.html?ui=0';
const CONTROL = 'http://127.0.0.1:4350/final/studies/production-recollection/world.html?ui=0';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PAIRS = [[-0.667, 'v01-plus1'], [-2.0, 'v02-plus3']];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(path.join(OUT, 'video'), { recursive: true });
  const pw = requirePlaywright();
  const exe = resolveBrowser();
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true });
  const manifest = { pairs: [], clip: null, errors: [] };

  // ---- control (before) ----
  const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const cpage = await cctx.newPage();
  const cerr = [];
  cpage.on('console', (m) => { if (m.type() === 'error') cerr.push(m.text()); });
  await cpage.goto(CONTROL, { waitUntil: 'networkidle' });
  await cpage.waitForFunction(() => window.world, null, { timeout: 30000 });
  await sleep(5000);
  for (const [e, name] of PAIRS) {
    await cpage.evaluate((v) => window.world.setPosition(v), e);
    await sleep(1200);
    await cpage.screenshot({ path: path.join(OUT, `before-${name}.png`) });
    manifest.pairs.push({ name, e, side: 'control', stats: await cpage.evaluate(() => window.world.stats()) });
  }
  await cctx.close();

  // ---- alpha (after) + +6..0 clip ----
  const actx = await browser.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: path.join(OUT, 'video'), size: { width: 960, height: 600 } } });
  const apage = await actx.newPage();
  const aerr = [];
  apage.on('console', (m) => { if (m.type() === 'error') aerr.push(m.text()); });
  apage.on('pageerror', (e) => aerr.push('pageerror: ' + e.message));
  await apage.goto(ALPHA, { waitUntil: 'networkidle' });
  await apage.waitForFunction(() => window.__alphaPatch && window.world, null, { timeout: 40000 });
  await sleep(5000);
  for (const [e, name] of PAIRS) {
    await apage.evaluate((v) => window.__alpha.setExponent(v), e);
    await sleep(1200);
    await apage.screenshot({ path: path.join(OUT, `after-${name}.png`) });
    manifest.pairs.push({ name, e, side: 'alpha', stats: await apage.evaluate(() => window.world.stats()) });
  }
  // +6..0 clip: start at +6 (e=-4), real W to 0, real S back to +6
  await apage.evaluate(() => window.__alpha.setExponent(-4));
  await sleep(1500);
  const t0 = Date.now();
  await apage.keyboard.down('w');
  await apage.waitForFunction(() => window.__alpha.getExponent() >= -0.02, null, { timeout: 120000 });
  await apage.keyboard.up('w');
  await sleep(600);
  const atZero = await apage.evaluate(() => window.world.stats());
  await apage.keyboard.down('s');
  await apage.waitForFunction(() => window.__alpha.getExponent() <= -3.98, null, { timeout: 120000 });
  await apage.keyboard.up('s');
  await sleep(600);
  manifest.clip = { seconds: +((Date.now() - t0) / 1000).toFixed(1), atZero, atEnd: await apage.evaluate(() => window.world.stats()) };
  manifest.errors = [...cerr, ...aerr].slice(0, 10);
  await actx.close();
  await browser.close();
  const videos = fs.existsSync(path.join(OUT, 'video')) ? fs.readdirSync(path.join(OUT, 'video')).filter((f) => f.endsWith('.webm')) : [];
  manifest.videos = videos;
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('pairs:', manifest.pairs.length, 'clip:', JSON.stringify(manifest.clip && { seconds: manifest.clip.seconds }), 'video:', videos.join(','));
  if (manifest.errors.length) { console.error('ERRORS', manifest.errors); process.exit(1); }
  console.log('PASS: before/after pairs + +6..0 continuous forward/back clip');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
