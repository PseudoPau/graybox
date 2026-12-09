// Composite Space Lab check (D1).
//
//   PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright \
//     node scripts/check-composite-space.cjs
//
// Covers the D1 items: awaited config export through the actual UI click,
// repeated reload with one listener/RAF owner (movement rate stable), corrected
// per-camera capture with assertions, named anchors resolved through the full
// object matrix and recomputed after moving an endpoint, bounded resources
// across reloads, a single continuous W/S stop/reverse trip, rail clearance,
// full geometry hashes, frame-interval timing and console cleanliness.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { requirePlaywright, resolveBrowser } = require('../graybox-mvp/tests/browser.cjs');

const URL = 'http://127.0.0.1:4350/final/studies/composite-space/index.html';
const SHOT_DIR = process.env.SHOT_DIR || '/tmp/composite-space-wi02';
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
  await page.waitForFunction(() => !!window.compositeSpace, null, { timeout: 30000 });
  await page.waitForTimeout(1500);

  const stats = () => page.evaluate(() => window.compositeSpace.stats);

  // 1. assembly + bound hashes ------------------------------------------------
  const info = await page.evaluate(() => ({ objects: window.compositeSpace.objects, connections: window.compositeSpace.connections, errors: window.compositeSpace.errors }));
  if (info.objects.length !== 3) fail(`objects ${info.objects.length} != 3`);
  const glb = info.objects.find((o) => o.meta.type === 'glb');
  if (!glb) fail('no GLB object');
  else if (glb.meta.assetSha256 !== glbSha) fail(`GLB hash ${glb.meta.assetSha256} != file ${glbSha}`);
  for (const o of info.objects) {
    if (o.meta.type === 'paper-geology' && !/^[0-9a-f]{64}$/.test(o.meta.geometrySha256 || '')) fail(`${o.id}: no full geometry SHA-256`);
  }
  if (info.connections.length !== 3) fail(`connections ${info.connections.length} != 3`);
  const legacy = info.connections.find((c) => c.id === 'c3-legacy');
  if (!legacy || legacy.source !== 'synthetic') fail('legacy string connection not resolved as synthetic');
  if (info.errors.length) fail('layout errors: ' + info.errors.join(' | '));

  // 2. named anchors resolved through the full matrix + recompute on move -----
  const anchorCheck = await page.evaluate(() => {
    const h = window.compositeSpace;
    const base = {
      crownA: h.anchorWorld('geo-a', 'crown'),
      eastA: h.anchorWorld('geo-a', 'edge-east'),
      topA: h.anchorWorld('geo-a', 'top'),
      missing: h.anchorWorld('geo-a', 'no-such-anchor'),
    };
    h.setObjectTransform('geo-a', { rotation: [0, 0.42, 0], position: [-6.4, 0.75, -2.6] });
    const moved = {
      crownA: h.anchorWorld('geo-a', 'crown'),
      eastA: h.anchorWorld('geo-a', 'edge-east'),
    };
    const conns = h.connections.map((c) => ({ id: c.id, d: c.distance }));
    h.setObjectTransform('geo-a', { position: [-6.4, 0, -2.6] });
    return { base, moved, conns };
  });
  if (!anchorCheck.base.crownA || !anchorCheck.base.eastA) fail('named anchors do not resolve');
  if (anchorCheck.base.missing !== null) fail('missing anchor did not return null');
  if (!anchorCheck.base.topA) fail('synthetic top anchor missing');
  for (const k of ['crownA', 'eastA']) {
    const a = anchorCheck.base[k], b = anchorCheck.moved[k];
    if (Math.abs(b[1] - a[1] - 0.75) > 0.05) fail(`${k} did not follow object move (${a[1]} -> ${b[1]})`);
  }
  if (!anchorCheck.conns.length) fail('no resolved connection distances');

  // 3. camera capture: explicit select immediately before each shot + asserts -
  const layoutCam = await page.evaluate(() => window.compositeSpace.layout.cameras);
  async function capture(mode, name) {
    await page.evaluate((m) => window.compositeSpace.setCamera(m), mode);
    await page.waitForTimeout(350);
    const s = await stats();
    const ui = await page.getAttribute('#cam-' + mode, 'aria-pressed');
    if (s.camera.mode !== mode) fail(`${name}: mode ${s.camera.mode} != ${mode}`);
    if (ui !== 'true') fail(`${name}: UI not selected for ${mode}`);
    if (mode !== 'travel') {
      const want = layoutCam[mode];
      const pos = s.camera.position;
      for (let i = 0; i < 3; i++) if (Math.abs(pos[i] - want.position[i]) > 0.01) fail(`${name}: position[${i}] ${pos[i]} != ${want.position[i]}`);
      if (Math.abs(s.camera.fov - want.fov) > 0.01) fail(`${name}: fov ${s.camera.fov} != ${want.fov}`);
    }
    await page.screenshot({ path: path.join(SHOT_DIR, name + '.png') });
    manifest.push({ name, camera: s.camera, frameTiming: s.frameTiming });
  }
  await capture('near', '01-near');
  await capture('mid', '02-mid');
  await capture('far', '03-far');

  // 4. actual UI export click (awaited promise, parseable JSON) ---------------
  await page.click('#export');
  await page.waitForTimeout(900);
  const exported = await page.evaluate(() => {
    const el = document.getElementById('config');
    return { visible: getComputedStyle(el).display !== 'none', text: el.value };
  });
  if (!exported.visible) fail('export textarea did not open');
  let cfg = null;
  try { cfg = JSON.parse(exported.text); } catch (e) { fail('export is not valid JSON: ' + e.message); }
  if (cfg) {
    if (cfg.layoutSha256 !== layoutSha) fail(`export layout hash ${cfg.layoutSha256} != file`);
    if (!cfg.objects || Object.keys(cfg.objects).length !== 3) fail('export objects missing');
    if (!cfg.connections || cfg.connections.length !== 3) fail('export connections missing');
    if (!cfg.railClearance || cfg.railClearance.samples !== 61) fail('export rail clearance missing');
    if (!cfg.stats.frameTiming || cfg.stats.frameTiming.samples < 1) fail('export frame timing missing');
    const glbEntry = Object.values(cfg.objects).find((o) => o.meta.type === 'glb');
    if (!glbEntry || glbEntry.meta.assetSha256 !== glbSha) fail('export GLB hash mismatch');
  }

  // 5. reload lifecycle: repeated real UI reloads, one movement owner ---------
  const rate = async () => {
    await page.evaluate(() => window.compositeSpace.setTravel(0));
    await page.waitForTimeout(150);
    await page.keyboard.down('w');
    await page.waitForTimeout(600);
    await page.keyboard.up('w');
    await page.waitForTimeout(120);
    return page.evaluate(() => window.compositeSpace.stats.camera.travel);
  };
  await page.evaluate(() => { document.activeElement?.blur?.(); document.getElementById('config').style.display = 'none'; });
  await page.waitForTimeout(150);
  const rateBefore = await rate();
  const r0 = await stats();
  for (let i = 0; i < 3; i++) {
    await page.click('#reload');
    await page.waitForTimeout(1500);
  }
  const afterReload = await stats();
  if (afterReload.objects !== 3) fail(`after reloads objects ${afterReload.objects} != 3`);
  const rateAfter = await rate();
  const ratio = rateBefore > 0 ? rateAfter / rateBefore : 0;
  if (ratio < 0.5 || ratio > 1.8) fail(`movement rate changed across reloads (${rateBefore.toFixed(3)} -> ${rateAfter.toFixed(3)}, ratio ${ratio.toFixed(2)}) — possible multiple RAF/listener owners`);

  // 6. bounded resources across reloads --------------------------------------
  if (afterReload.geometries > r0.geometries + 8) fail(`geometries grew ${r0.geometries} -> ${afterReload.geometries}`);
  if (afterReload.textures > r0.textures + 2) fail(`textures grew ${r0.textures} -> ${afterReload.textures}`);

  // 7. single continuous W/S trip: stop, stable stop, reverse from that state -
  await page.evaluate(() => window.compositeSpace.setTravel(0.2));
  await page.waitForTimeout(150);
  await page.keyboard.down('w');
  await page.waitForTimeout(500);
  await page.keyboard.up('w');
  await page.waitForTimeout(150);
  const tStop = (await stats()).camera.travel;
  await page.waitForTimeout(350);
  const tHold = (await stats()).camera.travel;
  if (Math.abs(tHold - tStop) > 0.002) fail(`travel did not hold after release (${tStop} -> ${tHold})`);
  await page.keyboard.down('s');
  await page.waitForTimeout(300);
  await page.keyboard.up('s');
  await page.waitForTimeout(150);
  const tBack = (await stats()).camera.travel;
  if (!(tBack < tStop - 0.01)) fail(`S did not reverse from the stopped state (${tStop} -> ${tBack})`);
  await page.screenshot({ path: path.join(SHOT_DIR, '04-travel-stop-reverse.png') });
  manifest.push({ name: '04-travel-stop-reverse', stop: tStop, back: tBack });

  // 8. rail clearance + frame timing ----------------------------------------
  const finalCfg = await page.evaluate(() => window.compositeSpace.exportConfig());
  if (finalCfg.railClearance.min < 0.5) fail(`rail clearance ${finalCfg.railClearance.min} too small`);
  if (!(finalCfg.stats.frameTiming.meanMs > 0)) fail('frame timing missing');
  if (finalCfg.stats.fps === null) fail('fps not measured after rendering');

  if (errors.length) fail('console/page errors: ' + errors.slice(0, 5).join(' | '));
  fs.writeFileSync(path.join(SHOT_DIR, 'manifest.json'), JSON.stringify({
    glbSha, layoutSha,
    rateBefore: +rateBefore.toFixed(4), rateAfter: +rateAfter.toFixed(4), ratio: +ratio.toFixed(3),
    resources: { before: { geometries: r0.geometries, textures: r0.textures }, after: { geometries: afterReload.geometries, textures: afterReload.textures } },
    railClearance: finalCfg.railClearance,
    frameTiming: finalCfg.stats.frameTiming,
    manifest,
  }, null, 2));
  await browser.close();

  console.log('glb:', glbSha.slice(0, 16), 'layout:', layoutSha.slice(0, 16));
  console.log('movement rate before/after reload:', rateBefore.toFixed(3), '/', rateAfter.toFixed(3), 'ratio', ratio.toFixed(2));
  console.log('resources:', JSON.stringify({ before: { geometries: r0.geometries, textures: r0.textures }, after: { geometries: afterReload.geometries, textures: afterReload.textures } }));
  console.log('rail clearance:', JSON.stringify(finalCfg.railClearance));
  console.log('frame timing:', JSON.stringify(finalCfg.stats.frameTiming));
  if (failures.length) { console.error('FAIL\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('PASS: D1 export/reload/camera/anchor/travel/clearance/hash/timing checks');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
