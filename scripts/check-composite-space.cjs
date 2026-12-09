// Composite Space Lab check.
//
//   PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright \
//     node scripts/check-composite-space.cjs
//
// Verifies: config-driven assembly (two G01 kernels + one GLB), bound asset
// hashes, anchor-to-anchor connections, fixed cameras, travel forward/stop/
// reverse, reproducible layout hash, screenshots, no console/page errors.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { requirePlaywright, resolveBrowser } = require('../graybox-mvp/tests/browser.cjs');

const URL = 'http://127.0.0.1:4350/final/studies/composite-space/index.html';
const SHOT_DIR = process.env.SHOT_DIR || '/tmp/composite-space';
const GLB = path.join(__dirname, '../graybox-mvp/public/final/studies/visual-lab/paper-specimen.glb');
const LAYOUT = path.join(__dirname, '../graybox-mvp/public/final/studies/composite-space/layout.json');
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

(async () => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const glbSha = sha(fs.readFileSync(GLB));
  const layoutSha = sha(fs.readFileSync(LAYOUT));
  const failures = [];
  const fail = (m) => failures.push(m);
  const manifest = [];

  const pw = requirePlaywright();
  const exe = resolveBrowser();
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

  await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForFunction(() => !!window.compositeSpace, null, { timeout: 25000 });
  await page.waitForTimeout(1200);

  const shot = async (name) => {
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOT_DIR, name + '.png') });
    manifest.push({ name, stats: await page.evaluate(() => window.compositeSpace.stats) });
  };

  // 1. assembly + bound hashes
  const info = await page.evaluate(() => ({
    objects: window.compositeSpace.objects,
    stats: window.compositeSpace.stats,
  }));
  if (info.objects.length !== 3) fail(`objects ${info.objects.length} != 3`);
  const glb = info.objects.find((o) => o.meta.type === 'glb');
  if (!glb) fail('no GLB object assembled');
  else {
    if (glb.meta.assetSha256 !== glbSha) fail(`GLB hash ${glb.meta.assetSha256} != file ${glbSha}`);
    if (glb.meta.bytes !== fs.statSync(GLB).size) fail('GLB byte length mismatch');
  }
  const kernels = info.objects.filter((o) => o.meta.type === 'paper-geology');
  if (kernels.length !== 2) fail(`paper-geology objects ${kernels.length} != 2`);
  for (const k of kernels) if (!k.meta.geometryHash) fail(`${k.id}: no kernel geometry hash`);
  if (info.stats.objects !== 3) fail('stats.objects mismatch');

  // 2. layout hash reproducible
  const cfg = await page.evaluate(() => window.compositeSpace.exportConfig());
  if (cfg.layoutSha256 !== layoutSha) fail(`layout hash ${cfg.layoutSha256} != file ${layoutSha}`);
  if ((cfg.layout.connections || []).length !== 2) fail('expected 2 configured connections');

  // 3. fixed cameras move
  const camPos = async (mode) => {
    await page.evaluate((m) => window.compositeSpace.setCamera(m), mode);
    await page.waitForTimeout(200);
    return page.evaluate(() => window.compositeSpace.stats.camera);
  };
  const near = await camPos('near');
  const far = await camPos('far');
  if (Math.abs(near.position[2] - far.position[2]) < 5) fail(`near/far cameras do not differ: ${near.position} vs ${far.position}`);
  await shot('01-near');
  await page.evaluate(() => window.compositeSpace.setCamera('mid'));
  await shot('02-mid');
  await page.evaluate(() => window.compositeSpace.setCamera('far'));
  await shot('03-far');

  // 4. travel forward / stop / reverse with real keys
  await page.evaluate(() => window.compositeSpace.setTravel(0));
  await page.waitForTimeout(200);
  await page.keyboard.down('w');
  await page.waitForTimeout(700);
  await page.keyboard.up('w');
  const tFwd = await page.evaluate(() => window.compositeSpace.stats.camera.travel);
  if (!(tFwd > 0.01)) fail(`W did not advance travel (${tFwd})`);
  await shot('04-travel-forward');
  await page.evaluate(() => window.compositeSpace.setTravel(0.42));
  await page.waitForTimeout(250);
  const tStop = await page.evaluate(() => window.compositeSpace.stats.camera.travel);
  if (Math.abs(tStop - 0.42) > 0.001) fail(`non-keyframe stop ${tStop} != 0.42`);
  await shot('05-travel-stop042');
  await page.evaluate(() => window.compositeSpace.setTravel(1));
  await page.waitForTimeout(200);
  await page.keyboard.down('s');
  await page.waitForTimeout(700);
  await page.keyboard.up('s');
  const tBack = await page.evaluate(() => window.compositeSpace.stats.camera.travel);
  if (!(tBack < 0.99)) fail(`S did not reverse travel (${tBack})`);
  await shot('06-travel-reverse');

  if (errors.length) fail('console/page errors: ' + errors.slice(0, 5).join(' | '));
  fs.writeFileSync(path.join(SHOT_DIR, 'manifest.json'), JSON.stringify({ glbSha, layoutSha, manifest }, null, 2));
  await browser.close();

  console.log('glb sha256:', glbSha);
  console.log('layout sha256:', layoutSha);
  console.log('shots:', manifest.length, 'in', SHOT_DIR);
  if (failures.length) { console.error('FAIL\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('PASS: assembly, bound hashes, connections, cameras, travel forward/stop/reverse, no console errors');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
