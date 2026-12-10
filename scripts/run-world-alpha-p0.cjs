// D064 P0 — run the complete world on the Alpha candidate, capture evidence.
//
//   PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright \
//     node scripts/run-world-alpha-p0.cjs
//
// Runs the isolated Alpha entry (which reuses the D032 backbone) with real W/S
// input: 19 integer states, an off-keyframe stop/reverse, the full return leg,
// and records one continuous forward/back video. Then runs the D032 control for
// comparison stills and compares the current stats against the D051 P1 audit to
// find code/measurement mismatches. Writes stills + manifest to SHOT_DIR.

const fs = require('node:fs');
const path = require('node:path');
const { requirePlaywright, resolveBrowser } = require('../graybox-mvp/tests/browser.cjs');

const ROOT = path.resolve(__dirname, '..');
const SHOT_DIR = process.env.SHOT_DIR || '/tmp/world-alpha-p0';
const ALPHA = 'http://127.0.0.1:4350/final/studies/world-alpha/world.html?ui=0';
const CONTROL = 'http://127.0.0.1:4350/final/studies/production-recollection/world.html?ui=0';
const OLD_MANIFEST = path.join(ROOT, 'docs/final/evidence/world-audit/manifest.json');
const NAMES = {
  9: '已知世界的边界', 8: '人造宇宙', 7: '组织的外部', 6: '巨构', 5: '空间的编织',
  4: '建筑的切面', 3: '材料地貌', 2: '峡谷与切层', 1: '场所的外部', 0: '黑色方块',
  '-1': '表面成为空间', '-2': '印迹与纤维', '-3': '材料内部', '-4': '纤维的断面',
  '-5': '晶体与颗粒', '-6': '表征与符号', '-7': '残余的痕迹', '-8': '最后的表面', '-9': '留言处',
};
const STATES = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6, -7, -8, -9];
const marks = STATES.map((state) => ({ state, e: -state * (2 / 3), name: NAMES[String(state)] }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  fs.mkdirSync(path.join(SHOT_DIR, 'video'), { recursive: true });
  const failures = [];
  const fail = (m) => failures.push(m);
  const manifest = { alpha: ALPHA, control: CONTROL, startedAt: new Date().toISOString(), inward: [], reverse: [], stops: [], controlCompare: [] };

  const pw = requirePlaywright();
  const exe = resolveBrowser();
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true });

  // ---------------------------------------------------------------- alpha ---
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: path.join(SHOT_DIR, 'video'), size: { width: 960, height: 600 } },
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(ALPHA, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForFunction(() => window.world && typeof window.world.setPosition === 'function', null, { timeout: 30000 });
  await sleep(4500);

  const exp = () => page.evaluate(() => window.world.position);
  const stats = () => page.evaluate(() => { const s = window.world.stats(); return {
    fps: +s.fps.toFixed(1), ms: +s.ms.toFixed(2), p95: +s.p95.toFixed(2), calls: s.calls,
    triangles: s.triangles, textures: s.textures, geometries: s.geometries,
    stage: s.stage, exponent: +s.position.toFixed(4),
  }; });
  const shot = async (name) => {
    await sleep(80);
    await page.screenshot({ path: path.join(SHOT_DIR, name + '.jpg'), type: 'jpeg', quality: 88 });
  };

  // normal entry (position 0, as a visitor arrives)
  const entryStats = await stats();
  await shot('entry-0');
  manifest.entry = { exponent: +(await exp()).toFixed(4), stats: entryStats };

  // inward run
  await page.evaluate(() => window.world.setPosition(-6));
  await sleep(1200);
  const t0 = Date.now();
  await page.keyboard.down('w');
  let index = 0;
  let stopDone = false;
  while (index < marks.length && (Date.now() - t0) / 1000 < 400) {
    const e = await exp();
    const mark = marks[index];
    const crossed = index === 0 ? e >= mark.e - 0.02 : e >= mark.e - 0.005;
    if (!crossed) {
      // off-keyframe stop test between +5 and +4
      if (!stopDone && index >= 4 && e > 2.2) {
        await page.keyboard.up('w');
        await sleep(200);
        const stopExp = await exp();
        await page.waitForTimeout(400);
        const holdExp = await exp();
        const stopStats = await stats();
        await page.screenshot({ path: path.join(SHOT_DIR, 'stop-offkey.jpg'), type: 'jpeg', quality: 88 });
        manifest.stops.push({ kind: 'off-keyframe stop', exponent: +stopExp.toFixed(4), held: +holdExp.toFixed(4), stats: stopStats });
        if (Math.abs(holdExp - stopExp) > 0.005) fail(`off-keyframe stop did not hold (${stopExp} -> ${holdExp})`);
        // reverse briefly from the stop, then resume
        await page.keyboard.down('s');
        await sleep(350);
        await page.keyboard.up('s');
        await sleep(150);
        const backExp = await exp();
        manifest.stops.push({ kind: 'reverse from stop', exponent: +backExp.toFixed(4), stats: await stats() });
        if (!(backExp < stopExp - 0.01)) fail(`reverse from stop did not move back (${stopExp} -> ${backExp})`);
        await page.keyboard.down('w');
        stopDone = true;
      }
      await sleep(110);
      continue;
    }
    await sleep(60);
    const entry = { state: mark.state, name: mark.name, targetExponent: +mark.e.toFixed(3), actualExponent: +(await exp()).toFixed(4), stats: await stats() };
    await shot(`inward-${String(mark.state).replace('-', 'm')}`);
    entry.screenshot = `inward-${String(mark.state).replace('-', 'm')}.jpg`;
    manifest.inward.push(entry);
    index++;
  }
  await page.keyboard.up('w');
  await sleep(400);
  manifest.inwardEnd = { exponent: +(await exp()).toFixed(4), stats: await stats(), seconds: +((Date.now() - t0) / 1000).toFixed(1) };
  if (manifest.inward.length !== marks.length) fail(`inward captured ${manifest.inward.length}/${marks.length}`);
  if (manifest.inwardEnd.exponent < 5.9) fail(`inward did not reach the end (${manifest.inwardEnd.exponent})`);

  // reverse leg with intermediate captures
  const t1 = Date.now();
  await page.keyboard.down('s');
  const revMarks = [4, 0, -4];
  let ri = 0;
  while ((Date.now() - t1) / 1000 < 400) {
    const e = await exp();
    if (e <= -5.97) break;
    if (ri < revMarks.length && e <= revMarks[ri]) {
      await sleep(60);
      const entry = { targetExponent: revMarks[ri], actualExponent: +(await exp()).toFixed(4), stats: await stats() };
      await shot(`reverse-${String(revMarks[ri]).replace('-', 'm')}`);
      entry.screenshot = `reverse-${String(revMarks[ri]).replace('-', 'm')}.jpg`;
      manifest.reverse.push(entry);
      ri++;
    }
    await sleep(110);
  }
  await page.keyboard.up('s');
  await sleep(400);
  manifest.reverseEnd = { exponent: +(await exp()).toFixed(4), stats: await stats(), seconds: +((Date.now() - t1) / 1000).toFixed(1) };
  if (manifest.reverseEnd.exponent > -5.9) fail(`reverse did not return (${manifest.reverseEnd.exponent})`);
  manifest.errors = errors.slice(0, 10);
  if (errors.length) fail('console/page errors: ' + errors.slice(0, 4).join(' | '));
  await ctx.close();

  // -------------------------------------------------------------- control ---
  const cctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const cpage = await cctx.newPage();
  await cpage.goto(CONTROL, { waitUntil: 'networkidle', timeout: 60000 });
  await cpage.waitForFunction(() => window.world && typeof window.world.setPosition === 'function', null, { timeout: 30000 });
  await sleep(4500);
  for (const [state, e] of [[9, -6], [0, 0], [-9, 6]]) {
    await cpage.evaluate((v) => window.world.setPosition(v), e);
    await sleep(900);
    await cpage.screenshot({ path: path.join(SHOT_DIR, `control-${String(state).replace('-', 'm')}.jpg`), type: 'jpeg', quality: 88 });
    const st = await cpage.evaluate(() => { const s = window.world.stats(); return { stage: s.stage, exponent: +s.position.toFixed(4), triangles: s.triangles, calls: s.calls, textures: s.textures, geometries: s.geometries }; });
    manifest.controlCompare.push({ state, exponent: +e, stats: st });
  }
  await cctx.close();
  await browser.close();

  // --------------------------------------------------- old-measurement diff ---
  const mismatches = [];
  try {
    const old = JSON.parse(fs.readFileSync(OLD_MANIFEST, 'utf8'));
    const oldByState = new Map(old.inward.map((r) => [r.state, r.stats]));
    for (const row of manifest.inward) {
      const o = oldByState.get(row.state);
      if (!o) continue;
      const same = o.triangles === row.stats.triangles && o.calls === row.stats.calls && o.textures === row.stats.textures && o.geometries === row.stats.geometries;
      if (!same) mismatches.push({ state: row.state, old: { triangles: o.triangles, calls: o.calls, textures: o.textures, geometries: o.geometries }, now: { triangles: row.stats.triangles, calls: row.stats.calls, textures: row.stats.textures, geometries: row.stats.geometries } });
    }
    manifest.oldAuditCompared = true;
  } catch (e) {
    manifest.oldAuditCompared = false;
    mismatches.push({ error: 'old manifest not readable: ' + e.message });
  }
  manifest.oldMeasurementMismatches = mismatches;

  const videos = fs.existsSync(path.join(SHOT_DIR, 'video')) ? fs.readdirSync(path.join(SHOT_DIR, 'video')).filter((f) => f.endsWith('.webm')) : [];
  manifest.videos = videos;
  fs.writeFileSync(path.join(SHOT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('inward states:', manifest.inward.length, 'in', manifest.inwardEnd.seconds + 's');
  console.log('reverse states:', manifest.reverse.length, 'in', manifest.reverseEnd.seconds + 's');
  console.log('stops:', JSON.stringify(manifest.stops));
  console.log('old-measurement mismatches:', mismatches.length ? JSON.stringify(mismatches) : 'none');
  console.log('videos:', videos.join(', ') || 'none');
  if (failures.length) { console.error('FAIL\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('PASS: alpha P0 run, stops/reverse, control comparison, old-measurement check, no console errors');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
