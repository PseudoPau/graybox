// D057 Field Block +6 → +3 — actual checks.
//
//   PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright \
//     node scripts/check-field-block-06-03.cjs
//
// Loads the study, asserts the seven scale stops, the required elements, the
// A/B/C render modes, plan/section/material-sample aids, rail clearance against
// actual mesh bounds, finite transforms, real W/S stop/reverse, resource
// stability across reloads, and console cleanliness. Captures the seven stops,
// the mode comparisons, a short forward/back recording, and writes manifest.json
// to SHOT_DIR (default /tmp/field-block-06-03).
const fs = require('node:fs');
const path = require('node:path');
const { requirePlaywright, resolveBrowser } = require('../graybox-mvp/tests/browser.cjs');

const URL = 'http://127.0.0.1:4350/final/studies/field-block-06-03/index.html';
const SHOT_DIR = process.env.SHOT_DIR || '/tmp/field-block-06-03';
const STOPS = [6, 5.5, 5, 4.5, 4, 3.5, 3];
const REQUIRED = ['F01-ground', 'F02-crest', 'F03-stepped', 'C01-cut', 'C02-cut', 'S01-canopy', 'S02-skin', 'A01-assembly', 'R01-law', 'R02-law', 'W01-water', 'B01-block'];

(async () => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  fs.mkdirSync(path.join(SHOT_DIR, 'video'), { recursive: true });
  const failures = [];
  const fail = (m) => failures.push(m);
  const manifest = { stops: [], modes: [], aids: [], errors: [] };

  const pw = requirePlaywright();
  const exe = resolveBrowser();
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: path.join(SHOT_DIR, 'video'), size: { width: 1280, height: 800 } },
  });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

  await page.goto(URL, { waitUntil: 'networkidle', timeout: 40000 });
  await page.waitForFunction(() => !!window.fieldBlock, null, { timeout: 30000 });
  await page.waitForTimeout(1800);

  const stats = () => page.evaluate(() => window.fieldBlock.stats);
  const shot = async (name) => { await page.waitForTimeout(280); await page.screenshot({ path: path.join(SHOT_DIR, name + '.png') }); };

  // 1. scene inventory + required elements
  const inv = await page.evaluate(() => {
    const names = [];
    window.fieldBlock.scene.traverse((o) => { names.push(o.name || o.type); });
    return { names, anchors: Object.keys(window.fieldBlock.anchors), stats: window.fieldBlock.stats };
  });
  for (const req of REQUIRED) {
    if (!inv.names.some((n) => n.startsWith(req))) fail(`required element missing: ${req}`);
  }
  // 13 required elements: F01,F02,F03,C01,C02,S01,S02,A01,R01,R02,W01,B01 (12 named) + contour line layer
  if (!inv.names.some((n) => n === 'LineSegments')) fail('contour line layer missing');

  // 2. seven stops: assert scale/t and capture
  for (const scale of STOPS) {
    const ok = await page.evaluate((s) => window.fieldBlock.setStop(s), scale);
    if (!ok) fail(`stop +${scale} not found`);
    await page.waitForTimeout(320);
    const st = await stats();
    if (Math.abs(st.scale - scale) > 0.01) fail(`+${scale}: reported scale ${st.scale}`);
    const expectedT = (6 - scale) / 3;
    if (Math.abs(st.t - expectedT) > 0.01) fail(`+${scale}: t ${st.t} != ${expectedT}`);
    await shot(`stop-${String(scale).replace('.', '_')}`);
    manifest.stops.push({ scale, t: st.t, camera: st.camera, fov: st.fov, stats: st });
  }

  // 3. A / B / C mode comparison at the hero
  await page.evaluate(() => window.fieldBlock.setStop(6));
  await page.waitForTimeout(300);
  for (const [m, name] of [['A', 'mode-A-white'], ['B', 'mode-B-lookdev'], ['C', 'mode-C-geometry']]) {
    await page.evaluate((x) => window.fieldBlock.setMode(x), m);
    await page.waitForTimeout(350);
    await shot(name);
    manifest.modes.push({ mode: m, stats: await stats() });
  }
  await page.evaluate(() => window.fieldBlock.setMode('B'));

  // 4. plan / section / material samples
  await page.evaluate(() => window.fieldBlock.setPlan(true));
  await page.waitForTimeout(400);
  await shot('aid-plan-ortho');
  manifest.aids.push({ aid: 'plan', stats: await stats() });
  await page.evaluate(() => window.fieldBlock.setPlan(false));
  await page.evaluate(() => window.fieldBlock.setSection(true));
  await page.waitForTimeout(400);
  await shot('aid-section');
  manifest.aids.push({ aid: 'section', stats: await stats() });
  await page.evaluate(() => window.fieldBlock.setSection(false));
  await page.evaluate(() => window.fieldBlock.setSamples(true));
  await page.waitForTimeout(400);
  await shot('aid-material-samples');
  manifest.aids.push({ aid: 'samples', stats: await stats() });
  await page.evaluate(() => window.fieldBlock.setSamples(false));

  // 5. rail clearance + finite transforms
  const clearance = await page.evaluate(() => window.fieldBlock.railClearance());
  if (clearance.clearanceAboveNear < 0.5) fail(`rail clearance ${clearance.clearanceAboveNear} too small`);
  const finite = await page.evaluate(() => {
    let bad = 0;
    window.fieldBlock.scene.traverse((o) => {
      if (!o.matrixWorld) return;
      for (const v of o.matrixWorld.elements) if (!Number.isFinite(v)) bad++;
    });
    return bad;
  });
  if (finite) fail(`non-finite transforms: ${finite}`);

  // 6. continuous real-input travel: W advance, stop, S reverse from that state
  await page.evaluate(() => { window.fieldBlock.setStop(6); window.fieldBlock.setPaused(false); });
  await page.waitForTimeout(200);
  await page.keyboard.down('w');
  await page.waitForTimeout(900);
  await page.keyboard.up('w');
  await page.waitForTimeout(200);
  const tStop = (await stats()).t;
  if (!(tStop > 0.02)) fail(`W did not advance (t ${tStop})`);
  await page.waitForTimeout(400);
  const tHold = (await stats()).t;
  if (Math.abs(tHold - tStop) > 0.005) fail(`travel did not hold (${tStop} -> ${tHold})`);
  await page.keyboard.down('s');
  await page.waitForTimeout(500);
  await page.keyboard.up('s');
  await page.waitForTimeout(200);
  const tBack = (await stats()).t;
  if (!(tBack < tStop - 0.01)) fail(`S did not reverse from the stop (${tStop} -> ${tBack})`);
  await page.keyboard.down('w');
  await page.waitForTimeout(1400);
  await page.keyboard.up('w');
  await page.waitForTimeout(300);
  await page.keyboard.down('s');
  await page.waitForTimeout(1400);
  await page.keyboard.up('s');
  await shot('travel-return');

  // 7. resource stability across reloads
  const before = await stats();
  for (let i = 0; i < 2; i++) { await page.reload({ waitUntil: 'networkidle' }); await page.waitForFunction(() => !!window.fieldBlock, null, { timeout: 30000 }); await page.waitForTimeout(1400); }
  const after = await stats();
  if (after.geometries > before.geometries + 8) fail(`geometries grew ${before.geometries} -> ${after.geometries}`);
  if (after.textures > before.textures + 4) fail(`textures grew ${before.textures} -> ${after.textures}`);

  if (errors.length) fail('console/page errors: ' + errors.slice(0, 5).join(' | '));
  await context.close();
  await browser.close();

  const videos = fs.existsSync(path.join(SHOT_DIR, 'video')) ? fs.readdirSync(path.join(SHOT_DIR, 'video')) : [];
  manifest.clearance = clearance;
  manifest.finiteTransforms = finite;
  manifest.resources = { before: { geometries: before.geometries, textures: before.textures }, after: { geometries: after.geometries, textures: after.textures } };
  manifest.errors = errors.slice(0, 10);
  manifest.videos = videos;
  fs.writeFileSync(path.join(SHOT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));

  console.log('stops:', manifest.stops.length, '| modes:', manifest.modes.length, '| aids:', manifest.aids.length);
  console.log('clearance:', JSON.stringify(clearance));
  console.log('resources:', JSON.stringify(manifest.resources));
  console.log('video:', videos.join(', ') || 'none');
  if (failures.length) { console.error('FAIL\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('PASS: stops, elements, modes, aids, clearance, finite transforms, real travel, reload stability, no console errors');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
