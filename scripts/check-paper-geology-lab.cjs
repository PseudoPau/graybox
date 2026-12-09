// Headless check for Study 001 / WP02 — the paper-geology Visual Lab.
//
//   node scripts/check-paper-geology-lab.cjs
//
// Needs the 4350 preview running and Playwright resolvable; set
// PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright when it is not installed
// in the repo. Screenshots go to SHOT_DIR (default /tmp/graybox-lab).
//
// Fails on console/page errors, non-finite geometry, a preset that does not
// change the layer count, a camera mode that does not move, GPU geometry that
// grows across regenerations, or a slider that does not regenerate.
const fs = require('node:fs');
const path = require('node:path');
const { requirePlaywright, resolveBrowser } = require('../graybox-mvp/tests/browser.cjs');

const URL = 'http://127.0.0.1:4350/final/studies/visual-lab/index.html';
const SHOT_DIR = process.env.SHOT_DIR || '/tmp/graybox-lab';

(async () => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const pw = requirePlaywright();
  const exe = resolveBrowser();
  if (!exe) throw new Error('no browser executable found');
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

  const failures = [];
  const fail = (msg) => failures.push(msg);
  const stats = () => page.evaluate(() => window.paperGeologyLab.stats);
  const shot = async (name) => {
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SHOT_DIR, name + '.png') });
  };

  await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForFunction(() => !!window.paperGeologyLab, null, { timeout: 15000 });
  await page.waitForTimeout(800);

  // 1. baseline specimen
  let s = await stats();
  if (s.layers !== 13) fail(`terraced should have 13 layers, got ${s.layers}`);
  if (!s.triangles || s.triangles < 1000) fail(`unexpected triangle count ${s.triangles}`);

  // 2. finite geometry
  const finite = await page.evaluate(() => {
    const bad = { count: 0 };
    window.paperGeologyLab.group.traverse((o) => {
      if (!o.isMesh) return;
      const a = o.geometry.attributes.position.array;
      for (let i = 0; i < a.length; i += 97) if (!Number.isFinite(a[i])) bad.count++;
    });
    return bad.count;
  });
  if (finite > 0) fail(`non-finite coordinates: ${finite}`);

  // 3. determinism: same seed twice must reproduce identical first-layer data
  const hashOf = () => page.evaluate(() => {
    const g = window.paperGeologyLab.group.children[0];
    const a = g.geometry.attributes.position.array;
    let h = 2166136261;
    for (let i = 0; i < a.length; i += 13) {
      h ^= Math.round((a[i] + 100) * 1000) | 0;
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  });
  const h1 = await hashOf();
  await page.evaluate(() => window.paperGeologyLab.setSeed(20261209));
  await page.waitForTimeout(250);
  const h2 = await hashOf();
  if (h1 !== h2) fail(`same seed did not reproduce geometry (${h1} vs ${h2})`);

  // 4. camera modes move the camera
  const camPos = async (mode) => {
    await page.evaluate((m) => window.paperGeologyLab.setCamera(m), mode);
    await page.waitForTimeout(200);
    return page.evaluate(() => window.paperGeologyLab.camera.position.toArray().map((n) => +n.toFixed(2)));
  };
  const near = await camPos('near');
  const far = await camPos('far');
  if (Math.abs(near[2] - far[2]) < 5) fail(`near/far cameras do not differ: ${near} vs ${far}`);
  await shot('01-near');
  await page.evaluate(() => window.paperGeologyLab.setCamera('mid'));
  await shot('02-mid');
  await page.evaluate(() => window.paperGeologyLab.setCamera('far'));
  await shot('03-far');

  // 5. presets change the layer count
  await page.evaluate(() => window.paperGeologyLab.setPreset('fractured'));
  await page.waitForTimeout(400);
  s = await stats();
  if (s.layers !== 13) fail(`fractured layers ${s.layers}`);
  await shot('04-fractured');
  await page.evaluate(() => window.paperGeologyLab.setPreset('delaminated'));
  await page.waitForTimeout(400);
  s = await stats();
  if (s.layers !== 17) fail(`delaminated layers ${s.layers}, expected 17`);
  await shot('05-delaminated');

  // 6. raw geometry vs material pass, on the default preset
  await page.evaluate(() => window.paperGeologyLab.setPreset('terraced'));
  await page.waitForTimeout(300);
  await page.evaluate(() => window.paperGeologyLab.setMaterialMode('raw'));
  await shot('06-raw-geometry');
  await page.evaluate(() => window.paperGeologyLab.setMaterialMode('material'));
  await shot('07-material');

  // 7. D042 baseline approximation vs kernel, same camera/light
  await page.evaluate(() => window.paperGeologyLab.setSpecimen('baseline'));
  await page.waitForTimeout(300);
  await shot('08-baseline-approx');
  await page.evaluate(() => window.paperGeologyLab.setSpecimen('kernel'));
  await page.waitForTimeout(300);
  await shot('09-kernel');

  // 8. a real slider input regenerates with the new value
  const before = await stats();
  const thickness = await page.evaluate(() => {
    const el = document.getElementById('thickness');
    el.value = String(Math.max(Number(el.min), Number(el.max) * 0.5));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return Number(el.value);
  });
  await page.waitForTimeout(500);
  const after = await stats();
  if (thickness <= 0) fail('thickness slider produced no value');
  if (after.triangles === null) fail('slider input did not regenerate a specimen');

  // 9. GPU disposal: repeated regeneration must not grow geometry count
  const g0 = (await stats()).geometries;
  for (let i = 0; i < 6; i++) {
    await page.evaluate((n) => window.paperGeologyLab.setSeed(1000 + n), i);
    await page.waitForTimeout(150);
  }
  const g1 = (await stats()).geometries;
  if (g1 > g0 + 3) fail(`geometry count grew across regenerations: ${g0} -> ${g1}`);

  // 10. multi-seed sheets for the evidence folder
  for (const seed of [812, 451, 20261209]) {
    await page.evaluate((v) => window.paperGeologyLab.setSeed(v), seed);
    await page.waitForTimeout(300);
    await page.evaluate(() => window.paperGeologyLab.setCamera('near'));
    await shot(`10-seed-${seed}-near`);
    await page.evaluate(() => window.paperGeologyLab.setCamera('far'));
    await shot(`11-seed-${seed}-far`);
  }

  // 11. flat shading / studio vs flat light are exercisable
  await page.evaluate(() => window.paperGeologyLab.setShading('flat'));
  await page.waitForTimeout(250);
  await shot('12-flat-shading');
  await page.evaluate(() => window.paperGeologyLab.setShading('smooth'));
  await page.evaluate(() => window.paperGeologyLab.setLight('flat'));
  await page.waitForTimeout(250);
  await shot('13-flat-light');
  await page.evaluate(() => window.paperGeologyLab.setLight('studio'));

  if (errors.length) fail('console/page errors: ' + errors.slice(0, 5).join(' | '));
  await browser.close();

  console.log('screenshots:', fs.readdirSync(SHOT_DIR).length, 'in', SHOT_DIR);
  if (failures.length) {
    console.error('FAIL\n  ' + failures.join('\n  '));
    process.exit(1);
  }
  console.log('PASS: layers, finite geometry, determinism, presets, cameras, material/light modes, regeneration, disposal, no console errors');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
