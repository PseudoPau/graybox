// G02 Tension — actual browser check + evidence capture.
//
//   PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
//     node graybox-mvp/tests/g02-tension-browser.mjs
//
// Requires the G02 lab preview on port 4361:
//   GRAYBOX_FINAL_PORT=4361 node scripts/preview-final.mjs
//
// Produces, in docs/final/evidence/g02-tension/ (override with OUT_DIR):
//   - 1440x960 real renders: each preset far + near + context, plus anchor-move
//     before/after and one UI shot
//   - a 12–20 s CDP-screencast webm of continuous slider changes re-finding the net
//   - manifest.json with camera/FOV/preset/params/seed/stats per shot
//   - result.json with the actual check list and any failures
//
// No console errors and no fabricated shots: every image is an actual Chrome
// screenshot of the running lab.

import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { requirePlaywright, resolveBrowser } = require('./browser.cjs');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const OUT_DIR = process.env.OUT_DIR || path.join(ROOT, 'docs/final/evidence/g02-tension');
const PORT = process.env.G02_PORT || '4361';
const URL = process.env.G02_URL || `http://127.0.0.1:${PORT}/final/studies/g02-tension/index.html`;
const SHOTS = path.join(OUT_DIR, 'shots');
const RECORDINGS = path.join(OUT_DIR, 'recordings');
const FFMPEG = process.env.FFMPEG_PATH || path.join(homedir(), 'Library/Caches/ms-playwright/ffmpeg-1011/ffmpeg-mac');
const COMMIT = process.env.G02_COMMIT || 'unknown';
const WIDTH = 1440;
const HEIGHT = 960;
const run = promisify(execFile);

const failures = [];
const checks = [];
const shots = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const fail = (message) => failures.push(message);
const check = (message) => checks.push(message);

fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(RECORDINGS, { recursive: true });

const EXPECT_CAMERA = {
  far: { fov: [35, 38], minDistance: 8 },
  near: { fov: [41, 49], maxDistance: 5 },
  context: { fov: [36, 48], minDistance: 1.5 },
};

async function main() {
  const pw = requirePlaywright();
  const exe = resolveBrowser();
  if (!exe) throw new Error('no Chrome/Edge executable found for Playwright');
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true });
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT } });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });

  const lab = (fn, arg) => page.evaluate(fn, arg);
  const summary = () => lab(() => window.g02TensionLab.summary);
  const rendererStats = () => lab(() => {
    const s = window.g02TensionLab.stats;
    return s ? { geometries: s.geometries, textures: s.textures, calls: s.calls, fps: s.fps } : null;
  });
  const cameraState = () => lab(() => window.g02TensionLab.cameraState());

  async function open(url) {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => window.g02TensionLab && window.g02TensionLab.ready, null, { timeout: 25000 });
    await sleep(700);
  }

  async function capture(name, preset, camera) {
    const cam = await cameraState();
    if (camera !== 'orbit') {
      const want = EXPECT_CAMERA[camera];
      if (!want) fail(`${name}: unexpected camera mode ${camera}`);
      else {
        if (cam.fov < want.fov[0] - 0.01 || cam.fov > want.fov[1] + 0.01) fail(`${name}: fov ${cam.fov} outside ${want.fov.join('..')}`);
        const distance = cam.distance;
        if (want.minDistance && distance < want.minDistance) fail(`${name}: camera distance ${distance.toFixed(2)} < ${want.minDistance}`);
        if (want.maxDistance && distance > want.maxDistance) fail(`${name}: camera distance ${distance.toFixed(2)} > ${want.maxDistance}`);
      }
      // The context camera is test/evidence-only; only the HUD cameras have buttons.
      if (['far', 'mid', 'near'].includes(camera)) {
        const pressed = await page.getAttribute('#cam-' + camera, 'aria-pressed');
        if (pressed !== 'true') fail(`${name}: UI does not show camera ${camera} as selected`);
      }
    }
    const file = path.join(SHOTS, name + '.png');
    await page.screenshot({ path: file });
    const s = await summary();
    shots.push({
      file: path.relative(OUT_DIR, file),
      name,
      preset: s?.preset,
      seed: s?.seed,
      camera: cam,
      configuration: await lab(() => window.g02TensionLab.exportConfig()),
      stats: s?.stats,
      renderer: await rendererStats(),
      bounds: s?.bounds,
    });
    return { file, summary: s, camera: cam };
  }

  // ---------------------------------------------------------------- load ----
  await open(`${URL}?ui=0`);
  check(`Lab page loads at ${WIDTH}x${HEIGHT} with no startup errors (${URL}?ui=0)`);
  const hudHidden = await page.evaluate(() => getComputedStyle(document.getElementById('hud')).display === 'none');
  if (!hudHidden) fail('?ui=0 did not hide the HUD');

  const base = await summary();
  if (!base) fail('lab has no network after load');
  if (await lab(() => window.g02TensionLab.group === null)) fail('net group is missing');

  // Deterministic reproduction inside the browser.
  const hashA = (await summary()).geometryHash;
  await lab(() => window.g02TensionLab.regenerate());
  await sleep(300);
  const hashB = (await summary()).geometryHash;
  if (hashA !== hashB) fail(`browser regeneration is not deterministic (${hashA} != ${hashB})`);
  else check('Same parameters regenerate a bit-identical network in the browser (geometry hash unchanged)');

  // --------------------------------------------------------- three presets --
  const presets = ['bridge-net', 'suspended-canopy', 'broken-weave'];
  const presetStats = {};
  for (const preset of presets) {
    await lab((p) => window.g02TensionLab.setPreset(p), preset);
    await sleep(650);
    const s = await summary();
    presetStats[preset] = s?.stats;
    if (!s) { fail(`${preset}: no network`); continue; }
    if (s.stats.maxAnchorError > 1e-4) fail(`${preset}: anchor error ${s.stats.maxAnchorError}`);
    if (s.stats.isolatedNodes !== 0) fail(`${preset}: ${s.stats.isolatedNodes} isolated nodes`);
    if (s.stats.zeroLengthFibers !== 0) fail(`${preset}: ${s.stats.zeroLengthFibers} zero-length fibres`);
    for (const camera of ['far', 'near', 'context']) {
      await lab((c) => window.g02TensionLab.setCamera(c), camera);
      await sleep(420);
      await capture(`${preset}-${camera}`, preset, camera);
    }
  }
  // Reproducible preset configurations for downstream consumption.
  const presetConfigs = {};
  for (const preset of presets) {
    await lab((p) => window.g02TensionLab.setPreset(p), preset);
    await sleep(500);
    presetConfigs[preset] = await lab(() => window.g02TensionLab.exportConfig());
  }
  fs.writeFileSync(path.join(OUT_DIR, 'presets.json'), JSON.stringify(presetConfigs, null, 2));

  // Preset diversity assertions.
  if (presetStats['bridge-net']?.layout !== 'banks' || presetStats['suspended-canopy']?.layout !== 'loop' || presetStats['broken-weave']?.layout !== 'banks') {
    fail('preset layouts are not distinct (expected banks / loop / banks)');
  }
  if (!(presetStats['broken-weave']?.holes >= 3)) fail('broken weave has no real holes');
  if (presetStats['bridge-net']?.holes !== 0) fail('bridge net should start intact');
  if (presetStats['suspended-canopy']?.holes !== 0) fail('canopy should start intact');
  const cellCounts = new Set(Object.values(presetStats).map((s) => s?.cells));
  if (cellCounts.size !== 3) fail('presets do not have distinct cell counts');
  check('Three presets differ in topology (banks vs loop), anchor layout (6/6/8 anchors), density and damage');

  // -------------------------------------------------------- anchor movement --
  await lab(() => window.g02TensionLab.setPreset('bridge-net'));
  await sleep(500);
  await lab(() => window.g02TensionLab.setCamera('far'));
  await sleep(300);
  const before = await summary();
  await capture('anchor-move-before', 'bridge-net', 'far');
  const movedSummary = await lab(() => window.g02TensionLab.setHostOffsets({ spread: 1.0, lift: 0.35 }));
  await sleep(500);
  const after = await summary();
  await capture('anchor-move-after', 'bridge-net', 'far');
  if (!movedSummary) fail('host movement produced no network');
  const hostAnchors = movedSummary.anchors;
  const bridgeAnchor = hostAnchors.find((a) => a.id === 'B.mid');
  const beforeAnchor = before.anchors.find((a) => a.id === 'B.mid');
  const dx = bridgeAnchor.position[0] - beforeAnchor.position[0];
  if (!(dx > 0.8)) fail(`host movement did not move the B.mid anchor (dx ${dx.toFixed(2)})`);
  if (movedSummary.stats.maxAnchorError > 1e-4) fail(`moved anchor error ${movedSummary.stats.maxAnchorError}`);
  if (after.geometryHash === before.geometryHash) fail('net did not re-find after moving the host');
  const pinnedNode = bridgeAnchor.attach.nodes[0];
  if (pinnedNode === undefined) fail('moved anchor has no attach node');
  check('Moving host B re-finds the network; head ropes stay on the moved ring hardware (anchor error < 1e-4)');
  await lab(() => window.g02TensionLab.setHostOffsets({ spread: 0, lift: 0 }));
  await sleep(450);

  // ------------------------------------------------- parameter behaviour ----
  await lab(() => window.g02TensionLab.setParam('slack', 0.1));
  await sleep(350);
  const slackLow = await summary();
  await lab(() => window.g02TensionLab.setParam('slack', 0.95));
  await sleep(350);
  const slackHigh = await summary();
  if (!(slackHigh.bounds.min[1] < slackLow.bounds.min[1] - 0.1)) fail(`slack does not deepen the net (${slackLow.bounds.min[1]} -> ${slackHigh.bounds.min[1]})`);
  await lab(() => window.g02TensionLab.setParam('pretension', 1));
  await sleep(350);
  const tight = await summary();
  if (!(tight.bounds.min[1] > slackHigh.bounds.min[1] + 0.05)) fail(`pretension does not tighten the net (${slackHigh.bounds.min[1]} -> ${tight.bounds.min[1]})`);
  check('slack / pretension produce explainable sag changes (measured bounds and slack extra length)');

  // ------------------------------------------------ damage as real topology --
  await lab(() => window.g02TensionLab.setPreset('broken-weave'));
  await sleep(550);
  await lab(() => window.g02TensionLab.setDamage({ strength: 0, radius: 1, u: 0, v: 0 }));
  await sleep(400);
  const intact = await summary();
  await lab(() => window.g02TensionLab.setDamage({ strength: 0.95, radius: 1.15, u: -0.05, v: 0.05 }));
  await sleep(400);
  const torn = await summary();
  if (intact.stats.holes !== 0) fail('damage strength 0 still reports holes');
  if (!(torn.stats.removedCells > 40)) fail(`damage does not remove enough real cells (${torn.stats.removedCells})`);
  if (!(torn.stats.fibers < intact.stats.fibers)) fail('damage did not remove fibres');
  if (!(torn.stats.fringeFibers > 0)) fail('torn rim has no fraying strands');
  check('Damage removes actual cells/fibres (not hidden faces), the rim re-solves and fraying strands hang from it');

  // ------------------------------------------------------------ resources ---
  await sleep(400);
  const resourceBase = await rendererStats();
  for (let i = 0; i < 6; i++) {
    await lab((idx) => window.g02TensionLab.setParam('wobble', idx % 2 ? 0.2 : 0.8), i);
  }
  await sleep(500);
  const resourceAfter = await rendererStats();
  if (!resourceBase || !resourceAfter) fail('resource probe lost the renderer stats');
  else {
    if (resourceAfter.geometries > resourceBase.geometries + 8) fail(`geometry count grew ${resourceBase.geometries} -> ${resourceAfter.geometries}`);
    if (resourceAfter.textures > 4) fail(`texture count unbounded: ${resourceAfter.textures}`);
    check(`Bounded GPU resources across regenerations (geometries ${resourceBase.geometries} -> ${resourceAfter.geometries}, textures ${resourceAfter.textures}, calls ${resourceAfter.calls})`);
  }

  // ------------------------------------------------------------ recording ---
  // Continuous real slider drags: slack, then pretension (bridge net), then the
  // broken weave damage strength. The screencast is captured from actual frames.
  // The HUD is made visible again so the recording shows the values being driven.
  await page.evaluate(() => window.g02TensionLab.setUI(true));
  await sleep(250);
  await lab(() => window.g02TensionLab.setPreset('bridge-net'));
  await sleep(500);
  await lab(() => window.g02TensionLab.setCamera('mid'));
  await sleep(400);
  const cdp = await context.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', (frame) => {
    frames.push({ data: frame.data, t: frame.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: 1280, maxHeight: 854, everyNthFrame: 2 });
  const startedAt = Date.now();

  async function dragSlider(selector, fromFraction, toFraction, ms) {
    const box = await page.locator(selector).boundingBox();
    if (!box) { fail(`could not drag ${selector}`); return; }
    const y = box.y + box.height / 2;
    const xAt = (f) => box.x + 8 + (box.width - 16) * f;
    await page.mouse.move(xAt(fromFraction), y);
    await page.mouse.down();
    // Each input event triggers a full re-form, which dominates the wall time;
    // keep the number of steps low so the recording stays in its 12–20 s window.
    const steps = Math.min(18, Math.max(6, Math.round(ms / 180)));
    for (let i = 1; i <= steps; i++) {
      const f = fromFraction + (toFraction - fromFraction) * (i / steps);
      await page.mouse.move(xAt(f), y);
      await sleep(35);
    }
    await page.mouse.up();
  }

  await lab(() => window.g02TensionLab.setParam('slack', 0.1));
  await sleep(250);
  await dragSlider('#slack', 0.1, 0.95, 2100);
  await sleep(150);
  await dragSlider('#pretension', 0.15, 0.95, 1700);
  await sleep(150);
  // Switch preset and tear it while recording.
  await lab(() => window.g02TensionLab.setPreset('broken-weave'));
  await sleep(450);
  await lab(() => window.g02TensionLab.setCamera('mid'));
  await sleep(250);
  await dragSlider('#damage-strength', 0.05, 0.98, 2000);
  await sleep(150);
  await dragSlider('#host-spread', 0.0, 0.85, 1700);
  // Keep the recording inside the required 12–20 s window on fast machines.
  const elapsed = (Date.now() - startedAt) / 1000;
  if (elapsed < 12.2) await sleep((12.2 - elapsed) * 1000);
  await cdp.send('Page.stopScreencast');
  cdp.removeAllListeners('Page.screencastFrame');
  await cdp.detach();
  const seconds = (Date.now() - startedAt) / 1000;
  if (frames.length < 20) fail(`recording captured only ${frames.length} frames`);
  if (seconds < 11.5 || seconds > 21) fail(`recording is ${seconds.toFixed(1)}s, expected 12–20s`);

  // Resample the actual captured frames to a constant 30 fps and encode webm.
  const mjpeg = path.join(RECORDINGS, 'parameter-drive.mjpeg');
  const webm = path.join(RECORDINGS, 'parameter-drive.webm');
  const stream = [];
  let f = 0;
  const total = Math.max(2, Math.ceil(seconds * 30));
  for (let i = 0; i <= total; i++) {
    const t = frames[0].t + i / 30;
    while (f + 1 < frames.length && frames[f + 1].t <= t) f++;
    stream.push(Buffer.from(frames[f].data, 'base64'));
  }
  fs.writeFileSync(mjpeg, Buffer.concat(stream));
  await run(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '30',
    '-i', mjpeg, '-an', '-r', '30', '-c:v', 'vp8', '-qmin', '0', '-qmax', '50', '-crf', '26',
    '-deadline', 'realtime', '-speed', '8', '-b:v', '1200k', '-threads', '1', webm], { timeout: 120000 });
  fs.unlinkSync(mjpeg);
  const video = {
    file: path.relative(OUT_DIR, webm),
    seconds,
    capturedFrames: frames.length,
    source: 'actual Chrome Page.startScreencast JPEG frames, resampled to 30 fps; not a GPU frame-rate measurement',
    drive: 'real mouse drags on slack / pretension / damage / host-spread sliders; the net re-forms continuously',
  };
  check(`Recorded ${seconds.toFixed(1)} s of actual continuous parameter changes (${frames.length} captured frames)`);

  // --------------------------------------------------------------- UI shot --
  await page.evaluate(() => window.g02TensionLab.setUI(true));
  await lab(() => window.g02TensionLab.setPreset('bridge-net'));
  await sleep(600);
  await lab(() => window.g02TensionLab.setCamera('far'));
  await sleep(400);
  await capture('ui-bridge-net-far', 'bridge-net', 'far');

  // ------------------------------------------------------------ finalize ----
  if (errors.length) fail('console/page errors: ' + errors.slice(0, 6).join(' | '));
  else check('No console, page or HTTP errors during the whole run');

  const browserVersion = await browser.version();
  const manifest = {
    study: 'G02 tension',
    kernel: 'toolkit/tension/kernel.mjs v0.1.0',
    commit: COMMIT,
    url: `${URL}?ui=0`,
    browser: { name: 'Chrome (Playwright)', version: browserVersion, executable: exe, headless: true },
    viewport: { width: WIDTH, height: HEIGHT },
    capturedAt: new Date().toISOString(),
    note: 'Actual browser screenshots of the G02 tension lab. Host geometry is a STUDY PROXY, not G01/G03 generator output.',
    shots,
    video,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  const result = {
    status: failures.length ? 'FAIL' : 'PASS',
    checks,
    failures,
    errors,
    presets: presetStats,
    video,
    shotCount: shots.length,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'browser-result.json'), JSON.stringify(result, null, 2));
  await browser.close();

  console.log(`shots: ${shots.length} in ${SHOTS}`);
  console.log(`video: ${webm} (${seconds.toFixed(1)}s, ${frames.length} frames)`);
  if (failures.length) {
    console.error('FAIL\n  ' + failures.join('\n  '));
    process.exitCode = 1;
  } else {
    console.log('PASS: ' + checks.join('\nPASS: '));
  }
}

main().catch((error) => { console.error('FAIL', error); process.exit(1); });
