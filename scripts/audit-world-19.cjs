// P1 / actual D032 complete-world run — +9 → −9 and back, with per-scale stills.
//
//   PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright \
//     node scripts/audit-world-19.cjs
//
// Real keyboard input (W in, S back). Captures one still per integer scale on
// the inward run and a few on the reverse, plus per-scale stats from the world's
// own `stats()`. Screenshots are JPEG to keep the evidence light. Writes
// manifest.json to SHOT_DIR (default /tmp/world-audit).
const fs = require('node:fs');
const path = require('node:path');
const { requirePlaywright, resolveBrowser } = require('../graybox-mvp/tests/browser.cjs');

const URL = 'http://127.0.0.1:4350/final/studies/production-recollection/world.html';
const SHOT_DIR = process.env.SHOT_DIR || '/tmp/world-audit';
const RATE_WAIT = Number(process.env.RATE_WAIT || 120); // ms between polls
const MAX_SECONDS = Number(process.env.MAX_SECONDS || 300);

// e = -state * 2/3 maps the +9…−9 marks onto the world's internal −6…6 exponent.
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
  const failures = [];
  const fail = (m) => failures.push(m);
  const manifest = { url: URL, startedAt: new Date().toISOString(), inward: [], reverse: [] };

  const pw = requirePlaywright();
  const exe = resolveBrowser();
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

  await page.goto(URL, { waitUntil: 'networkidle', timeout: 40000 });
  await page.waitForFunction(() => window.world && typeof window.world.setPosition === 'function', null, { timeout: 30000 });
  await sleep(3500);

  const exp = () => page.evaluate(() => window.world.position);
  const stats = () => page.evaluate(() => { const s = window.world.stats(); return {
    fps: +s.fps.toFixed(1), ms: +s.ms.toFixed(2), p95: +s.p95.toFixed(2), calls: s.calls,
    triangles: s.triangles, textures: s.textures, geometries: s.geometries,
    stage: s.stage, exponent: +s.position.toFixed(4),
  }; });
  const snap = async (name, entry) => {
    await page.screenshot({ path: path.join(SHOT_DIR, name + '.jpg'), type: 'jpeg', quality: 82 });
    entry.screenshot = name + '.jpg';
    entry.errorCount = errors.length;
  };

  // Start at +9.
  await page.evaluate(() => window.world.setPosition(-6));
  await sleep(900);
  const startExp = await exp();
  manifest.start = { exponent: startExp, stats: await stats() };

  // Inward run: hold W and capture each integer scale as it is crossed.
  await page.keyboard.down('w');
  const t0 = Date.now();
  let index = 0;
  while (index < marks.length && (Date.now() - t0) / 1000 < MAX_SECONDS) {
    const e = await exp();
    const mark = marks[index];
    // the first mark (+9) is captured at the start; later marks when crossed
    const crossed = index === 0 ? e >= mark.e - 0.02 : e >= mark.e - 0.005;
    if (!crossed) { await sleep(RATE_WAIT); continue; }
    await sleep(60);
    const entry = { state: mark.state, name: mark.name, targetExponent: +mark.e.toFixed(3) };
    entry.actualExponent = +(await exp()).toFixed(4);
    entry.stats = await stats();
    await snap(`inward-${String(mark.state).replace('-', 'm')}`, entry);
    manifest.inward.push(entry);
    index++;
  }
  await page.keyboard.up('w');
  await sleep(400);
  manifest.inwardEnd = { exponent: await exp(), stats: await stats(), seconds: ((Date.now() - t0) / 1000).toFixed(1) };
  if (manifest.inward.length !== marks.length) fail(`inward captured ${manifest.inward.length}/${marks.length} scales`);
  if (manifest.inwardEnd.exponent < 5.9) fail(`inward did not reach the end (${manifest.inwardEnd.exponent})`);

  // Reverse run: hold S back to +9, capture a few marks.
  await page.keyboard.down('s');
  const t1 = Date.now();
  const reverseMarks = [4, 0, -4];
  let ri = 0;
  while ((Date.now() - t1) / 1000 < MAX_SECONDS) {
    const e = await exp();
    if (e <= -5.97) break;
    if (ri < reverseMarks.length && e <= reverseMarks[ri]) {
      await sleep(60);
      const entry = { targetExponent: reverseMarks[ri] };
      entry.actualExponent = +(await exp()).toFixed(4);
      entry.stats = await stats();
      await snap(`reverse-e${String(reverseMarks[ri]).replace('-', 'm')}`, entry);
      manifest.reverse.push(entry);
      ri++;
    }
    await sleep(RATE_WAIT);
  }
  await page.keyboard.up('s');
  await sleep(400);
  manifest.reverseEnd = { exponent: await exp(), stats: await stats(), seconds: ((Date.now() - t1) / 1000).toFixed(1) };
  if (manifest.reverseEnd.exponent > -5.9) fail(`reverse did not return to +9 (${manifest.reverseEnd.exponent})`);

  manifest.errors = errors.slice(0, 10);
  manifest.finishedAt = new Date().toISOString();
  if (errors.length) fail('console/page errors: ' + errors.slice(0, 5).join(' | '));
  fs.writeFileSync(path.join(SHOT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  await browser.close();

  console.log('inward scales:', manifest.inward.length, 'in', manifest.inwardEnd.seconds + 's');
  console.log('reverse scales:', manifest.reverse.length, 'in', manifest.reverseEnd.seconds + 's');
  console.log('final exponent:', manifest.reverseEnd.exponent);
  if (failures.length) { console.error('FAIL\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('PASS: 19 scales captured inward with real W, reverse with real S, no console errors');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
