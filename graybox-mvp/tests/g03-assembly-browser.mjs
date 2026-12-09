// G03 Assembly — real-browser evidence run.
//
//   cd /Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly
//   GRAYBOX_FINAL_PORT=4362 node scripts/preview-final.mjs        # background
//   PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
//     node graybox-mvp/tests/g03-assembly-browser.mjs
//
// Produces into docs/final/evidence/g03-assembly/:
//   shots/*.png            1440x960 real Chrome screenshots (3 presets x far/near,
//                          anchors debug layer, HUD/stats page)
//   g03-assembly-params.webm   ~15 s real CDP screencast of parameter changes
//   manifest.json           browser, viewport, camera, params, stats, anchor counts
//   result.json             PASS/FAIL, checks, console errors, hashes
//
// Chrome is resolved by graybox-mvp/tests/browser.cjs. Playwright is not
// vendored (PLAYWRIGHT_MODULE). The video encoder is Playwright's bundled
// ffmpeg unless FFMPEG_PATH is set. This is a technical + visual-evidence run,
// not an art acceptance gate.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';

const require = createRequire(import.meta.url);
const { requirePlaywright, resolveBrowser } = require('./browser.cjs');

const BASE = process.env.G03_URL || 'http://127.0.0.1:4362/final/studies/g03-assembly/index.html';
const OUT = new URL('../../docs/final/evidence/g03-assembly/', import.meta.url);
const SHOTS = new URL('shots/', OUT);
const REPO = new URL('../../', import.meta.url);
const FFMPEG = process.env.FFMPEG_PATH
  || path.join(homedir(), 'Library/Caches/ms-playwright/ffmpeg-1011/ffmpeg-mac');
const SKIP_VIDEO = process.env.G03_SKIP_VIDEO === '1';
const SHOTS_ONLY = process.env.G03_SHOTS_ONLY === '1';
const execFileAsync = promisify(execFile);

const PRESETS = ['pipe-assembly', 'lattice-tower', 'cantilever-platform'];
const checks = [];
const errors = [];
let failure = null;
const shots = [];
const videoSamples = [];

async function gitInfo() {
  const run = async (args) => {
    try { return (await execFileAsync('git', args, { cwd: REPO.pathname })).stdout.trim(); }
    catch { return null; }
  };
  return {
    branch: await run(['rev-parse', '--abbrev-ref', 'HEAD']),
    head: await run(['rev-parse', 'HEAD']),
    baseSha: process.env.G03_BASE_SHA || 'f8c391ab7696cf4030893f21d0ecd96be796bede',
  };
}

async function encodeScreencast(frames, name, outDir, cdpTimes) {
  assert.ok(frames.length > 20, 'screencast captured enough frames');
  const seconds = cdpTimes[cdpTimes.length - 1] - cdpTimes[0];
  const stream = [];
  const targetFps = 30;
  let cursor = 0;
  for (let i = 0; i <= Math.ceil(seconds * targetFps); i++) {
    const t = cdpTimes[0] + i / targetFps;
    while (cursor + 1 < cdpTimes.length && cdpTimes[cursor + 1] <= t) cursor++;
    stream.push(Buffer.from(frames[cursor].data, 'base64'));
  }
  const mjpeg = new URL(`${name}.mjpeg`, outDir);
  const webm = new URL(`g03-assembly-${name}.webm`, outDir);
  await fs.writeFile(mjpeg, Buffer.concat(stream));
  await execFileAsync(FFMPEG, [
    '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(targetFps), '-i', mjpeg.pathname,
    '-an', '-r', String(targetFps), '-c:v', 'vp8', '-qmin', '0', '-qmax', '50', '-crf', '32',
    '-deadline', 'realtime', '-speed', '8', '-b:v', '900k', '-threads', '1', webm.pathname,
  ], { timeout: 60000 });
  await fs.unlink(mjpeg);
  return {
    file: `g03-assembly-${name}.webm`,
    frames: frames.length,
    seconds: +seconds.toFixed(2),
    source: 'actual Chrome CDP JPEG screencast; timestamps resampled to 30 fps; not a GPU frame-rate measurement',
  };
}

async function main() {
  await fs.mkdir(SHOTS, { recursive: true });
  const git = await gitInfo();
  const pw = requirePlaywright();
  const exe = resolveBrowser();
  if (!exe) throw new Error('no Chrome/Edge executable found');

  const browser = await pw.chromium.launch({ executablePath: exe, headless: true });
  const browserVersion = await browser.version();
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });

  const ready = async () => {
    await page.waitForFunction(() => window.g03Assembly && window.g03Assembly.ready, null, { timeout: 20000 });
    await page.waitForTimeout(650);
  };
  const goto = async (preset, camera, extra = '') => {
    await page.goto(`${BASE}?preset=${preset}&camera=${camera}${extra}`, { waitUntil: 'networkidle', timeout: 30000 });
    await ready();
  };
  const snapshot = () => page.evaluate(() => ({
    state: window.g03Assembly.state,
    summary: window.g03Assembly.resultSummary,
    stats: window.g03Assembly.stats,
    camera: window.g03Assembly.cameraState(),
    hash: window.g03Assembly.hash,
    anchors: window.g03Assembly.anchors,
  }));
  const shot = async (name, data) => {
    const file = `${name}.jpg`;
    // real Chrome screenshots, JPEG q92: 1440x960, lossy but compact evidence
    await page.screenshot({ path: new URL(file, SHOTS).pathname, type: 'jpeg', quality: 92 });
    shots.push({
      name, file: `shots/${file}`, preset: data.summary.preset, seed: data.summary.seed,
      camera: data.camera, params: data.summary.params, bounds: data.summary.bounds,
      stats: data.summary.stats, rendered: data.stats.rendered,
      anchors: data.anchors.length, hash: data.hash,
    });
    checks.push(`screenshot ${file} (${data.summary.preset}, camera ${data.camera.mode})`);
  };

  try {
    // ---------------------------------------------------------- screenshots --
    let shotIndex = 0;
    for (const preset of PRESETS) {
      await goto(preset, 'far', '&ui=0');
      const far = await snapshot();
      assert.ok(far.summary.stats.parts > 150, preset + ': parts generated');
      assert.ok(far.summary.stats.triangles > 5000, preset + ': triangles');
      assert.ok(far.anchors.length >= 5, preset + ': exported anchors');
      assert.ok(far.stats.rendered.instancedMeshes > 0, preset + ': instanced meshes drawn');
      assert.ok(far.stats.rendered.instances > 0, preset + ': instances drawn');
      assert.ok(far.stats.rendered.instances <= far.summary.stats.instances, preset + ': instancing does not exceed kernel count');
      assert.ok(far.stats.rendered.triangles > 4000, preset + ': real rendered triangles');
      const base = shotIndex * 3 + 1;
      await shot(`${String(base).padStart(2, '0')}-${preset}-far`, far);

      await page.evaluate(() => window.g03Assembly.setCamera('near'));
      await page.waitForTimeout(450);
      const near = await snapshot();
      assert.equal(near.camera.mode, 'near');
      assert.notDeepEqual(near.camera.position, far.camera.position);
      await shot(`${String(base + 1).padStart(2, '0')}-${preset}-near`, near);

      // context view: looser framing so the site cut / ground / water read
      await page.evaluate(() => window.g03Assembly.setCamera('context'));
      await page.waitForTimeout(450);
      const context = await snapshot();
      assert.equal(context.camera.mode, 'context');
      assert.notDeepEqual(context.camera.position, far.camera.position);
      await shot(`${String(base + 2).padStart(2, '0')}-${preset}-context`, context);
      shotIndex++;
    }

    // anchors debug layer over the tower (the G02 attachment contract)
    await goto('lattice-tower', 'far', '&ui=0&anchors=1');
    const anchorShot = await snapshot();
    assert.ok(anchorShot.anchors.some((a) => a.kind === 'ring'), 'tower has ring anchors');
    assert.ok(anchorShot.anchors.some((a) => a.kind === 'clamp'), 'tower has pipe clamp anchors');
    for (const a of anchorShot.anchors) {
      assert.ok(a.position.every(Number.isFinite) && a.normal.every(Number.isFinite), 'anchor finite: ' + a.id);
      assert.ok(Math.abs(Math.hypot(...a.normal) - 1) < 1e-3, 'unit anchor normal: ' + a.id);
      for (let d = 0; d < 3; d++) {
        assert.ok(a.position[d] >= anchorShot.summary.bounds.min[d] - 0.02, 'anchor in bounds: ' + a.id);
        assert.ok(a.position[d] <= anchorShot.summary.bounds.max[d] + 0.02, 'anchor in bounds: ' + a.id);
      }
    }
    await shot('10-lattice-tower-anchors', anchorShot);
    await page.evaluate(() => window.g03Assembly.setCamera('near'));
    await page.waitForTimeout(450);
    const anchorNear = await snapshot();
    await shot('11-lattice-tower-anchors-near', anchorNear);
    await page.evaluate(() => window.g03Assembly.setCamera('far'));
    const anchorJson = await page.evaluate(() => window.g03Assembly.exportAnchors());
    assert.equal(anchorJson.kernel, 'toolkit/assembly');
    assert.equal(anchorJson.preset, 'lattice-tower');
    assert.equal(anchorJson.anchors.length, anchorShot.anchors.length);
    assert.deepEqual(Object.keys(anchorJson.anchors[0]).sort(), ['id', 'kind', 'meta', 'normal', 'position', 'radius']);

    // HUD / stats page for review
    await goto('lattice-tower', 'far', '');
    const uiShot = await snapshot();
    await shot('12-lab-ui-stats', uiShot);

    // ------------------------------------- parameter propagation + determinism --
    await goto('pipe-assembly', 'far', '&ui=0');
    const before = await snapshot();
    const elbowBefore = await page.evaluate(() => window.g03Assembly.nodePosition('pipe.elbow'));
    const runBefore = await page.evaluate(() => window.g03Assembly.edgeLength('pipe.run.4'));
    const ok = await page.evaluate(() => window.g03Assembly.setParam('keySway', 0.8));
    assert.equal(ok, true, 'setParam accepts a valid key-node value');
    await page.waitForTimeout(300);
    const keyed = await snapshot();
    const elbowAfter = await page.evaluate(() => window.g03Assembly.nodePosition('pipe.elbow'));
    const runAfter = await page.evaluate(() => window.g03Assembly.edgeLength('pipe.run.4'));
    assert.ok(Math.abs(elbowAfter[2] - elbowBefore[2]) > 0.5, 'browser: key node moved');
    assert.notEqual(runAfter, runBefore, 'browser: incident member length re-derived');
    assert.notEqual(keyed.hash, before.hash, 'browser: geometry changed');
    assert.notDeepEqual(keyed.stats.rendered, undefined);
    const rejected = await page.evaluate(() => window.g03Assembly.setParam('span', 99));
    assert.equal(rejected, false, 'browser: invalid domain value is rejected');
    await page.evaluate(() => { window.g03Assembly.setParam('keySway', 0); window.g03Assembly.setParam('span', 9); });
    await page.waitForTimeout(350);
    const restored = await snapshot();
    assert.equal(restored.hash, before.hash, 'browser: returning to the same params restores the same construction');
    checks.push('parameter propagation: elbow node + incident member + rendered construction follow keySway; invalid span rejected; same hash on return');

    // reload reproducibility
    await goto('pipe-assembly', 'far', '&ui=0');
    const reloaded = await snapshot();
    assert.equal(reloaded.hash, before.hash, 'browser: reload reproduces the same construction hash');
    checks.push('reload with same seed/params reproduces the same construction hash');

    // ---------------------------------------------------------------- video --
    if (!SHOTS_ONLY && !SKIP_VIDEO) {
      await goto('cantilever-platform', 'far', '&ui=0');
      const cdp = await context.newCDPSession(page);
      const frames = [];
      const times = [];
      cdp.on('Page.screencastFrame', (f) => {
        frames.push({ data: f.data });
        times.push(f.metadata.timestamp);
        cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
      });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 960, maxHeight: 640, everyNthFrame: 2 });
      const start = Date.now();
      const DURATION = 15;
      const videoStart = await snapshot();
      // authored parameter animation: raise the tips, swing them, then settle
      while ((Date.now() - start) / 1000 < DURATION) {
        const t = Math.min(1, (Date.now() - start) / (DURATION * 1000));
        let keyLift;
        let keySway;
        if (t < 0.36) {
          const u = t / 0.36;
          keyLift = -0.3 + 0.85 * u;
          keySway = 0;
        } else if (t < 0.72) {
          const u = (t - 0.36) / 0.36;
          keyLift = 0.55;
          keySway = -0.85 + 1.7 * u;
        } else {
          const u = (t - 0.72) / 0.28;
          keyLift = 0.55 - 0.43 * u;
          keySway = 0.85 - 0.65 * u;
        }
        await page.evaluate(({ lift, sway }) => window.g03Assembly.setParams({ keyLift: lift, keySway: sway }), { lift: keyLift, sway: keySway });
        videoSamples.push({
          t: +((Date.now() - start) / 1000).toFixed(2),
          keyLift: +keyLift.toFixed(3), keySway: +keySway.toFixed(3),
          bounds: await page.evaluate(() => window.g03Assembly.bounds),
        });
        await page.waitForTimeout(90);
      }
      await page.waitForTimeout(200);
      await cdp.send('Page.stopScreencast');
      cdp.removeAllListeners('Page.screencastFrame');
      await cdp.detach();
      const video = await encodeScreencast(frames, 'params', OUT, times);
      assert.ok(video.seconds >= 12 && video.seconds <= 20, 'video is 12–20 s: ' + video.seconds);
      assert.ok(frames.length > 80, 'video captured real frames: ' + frames.length);
      const videoEnd = await snapshot();
      assert.notEqual(videoEnd.hash, videoStart.hash, 'video actually changed the construction');
      checks.push(`screencast: ${video.seconds}s, ${frames.length} captured frames, ${videoSamples.length} parameter samples`);
      await fs.writeFile(new URL('video-samples.json', OUT), JSON.stringify(videoSamples, null, 2));
      await fs.writeFile(new URL('config-cantilever-platform-motion.json', OUT), JSON.stringify({
        preset: 'cantilever-platform', seed: videoStart.summary.seed, params: videoStart.summary.params,
        animation: 'keyLift -0.30 -> 0.55 -> 0.12; keySway 0 -> -0.85 -> 0.85 -> 0.20 over 15 s',
        views: videoStart.summary.views, boundsStart: videoStart.summary.bounds, boundsEnd: videoEnd.summary.bounds,
      }, null, 2));
      await writeManifest({ git, browserVersion, exe, video });
    } else {
      await writeManifest({ git, browserVersion, exe, video: null });
    }
  } catch (e) {
    failure = e;
    try { await page.screenshot({ path: new URL('shots/failure.jpg', OUT).pathname, type: 'jpeg', quality: 90 }); } catch { /* ignore */ }
  }

  try { await context.close(); } catch { /* ignore */ }
  try { await browser.close(); } catch { /* ignore */ }
  if (errors.length) checks.push(`console/page errors: ${errors.join(' | ')}`);
  const report = {
    status: failure || errors.length ? 'FAIL' : 'PASS',
    study: 'g03-assembly',
    generatedAt: new Date().toISOString(),
    kernelVersion: '0.1.0',
    screenshots: shots.length,
    failures: failure ? String(failure.stack || failure) : null,
    errors,
    checks,
  };
  await fs.writeFile(new URL('result.json', OUT), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({
    status: report.status,
    screenshots: shots.map((s) => ({ file: s.file, preset: s.preset, camera: s.camera.mode, triangles: s.stats.triangles })),
    shots: shots.length,
    checks,
    errors,
    failure: report.failures,
  }, null, 2));
  if (report.status !== 'PASS') process.exitCode = 1;
}

let manifestWritten = false;
async function writeManifest({ git, browserVersion, exe, video }) {
  if (manifestWritten) return;
  manifestWritten = true;
  const manifest = {
    study: 'g03-assembly',
    kernel: 'toolkit/assembly/kernel.mjs v0.1.0',
    branch: git.branch,
    workingHead: git.head,
    baseSha: git.baseSha,
    url: BASE,
    launchCommand: 'GRAYBOX_FINAL_PORT=4362 node scripts/preview-final.mjs',
    browser: { executable: exe, version: browserVersion, headless: true },
    viewport: { width: 1440, height: 960, deviceScaleFactor: 1 },
    screenshots: shots,
    video,
    videoSamples,
    notes: [
      'Screenshots are real Chrome renders of the study page (1440x960 JPEG q92), not reference images.',
      'The video is an actual Chrome CDP JPEG screencast resampled to 30 fps and transcoded to VP8 (CRF 32); it is not a GPU frame-rate measurement.',
      'Host blocks / pads / site context are study staging proxies, not G01 strata output.',
      'Study site proxy: pale layered cut face, terraced top, wet ground sheet, shallow sheen and low hills; authored block geometry with a flat palette, NOT the G01 strata generator.',
      'Surface maps are deterministic canvas/typed-array maps mapped world-space with the shared toolkit triplanar adapter; localised wear is baked as per-vertex colour near joints, rims and ground contact.',
      'Study anchors are construction attachment points, not engineering capacities.',
      'No structural analysis is performed.',
    ],
    generatedAt: new Date().toISOString(),
  };
  await fs.writeFile(new URL('manifest.json', OUT), JSON.stringify(manifest, null, 2));
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
