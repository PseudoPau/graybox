// G04 — Fold study browser check + evidence capture.
//
// Real Chromium (system Chrome), real WebGL renders, real CDP screencast.
// It loads the study page, runs the kernel through the page for full geometry
// checks, captures far/near/detail screenshots at 1440×960, records the actual
// Paper Interior enter/exit camera move and writes manifest/result JSON.
//
// Usage: PLAYWRIGHT_MODULE=/path/to/playwright node graybox-mvp/tests/g04-fold-browser.mjs
// Requires the Final Edition preview: GRAYBOX_FINAL_PORT=4363 node scripts/preview-final.mjs

import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {homedir} from 'node:os';
import {join} from 'node:path';

const PLAYWRIGHT = process.env.PLAYWRIGHT_MODULE
  ? (process.env.PLAYWRIGHT_MODULE.endsWith('.mjs') || process.env.PLAYWRIGHT_MODULE.endsWith('.js')
      ? process.env.PLAYWRIGHT_MODULE
      : join(process.env.PLAYWRIGHT_MODULE, 'index.mjs'))
  : join(homedir(), 'Documents/dev/graybox/eyes/node_modules/playwright/index.mjs');
const {chromium} = await import(PLAYWRIGHT);
const BASE = process.env.G04_URL || 'http://127.0.0.1:4363/final/studies/g04-fold/index.html';
const OUT = new URL('../../docs/final/evidence/g04-fold/', import.meta.url);
const FFMPEG = process.env.FFMPEG_PATH || join(homedir(), 'Library/Caches/ms-playwright/ffmpeg-1011/ffmpeg-mac');
const VIEWPORT = {width: 1440, height: 960};

await fs.mkdir(new URL('screenshots/', OUT), {recursive: true});
await fs.mkdir(new URL('recording/', OUT), {recursive: true});

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
});
const context = await browser.newContext({viewport: VIEWPORT, deviceScaleFactor: 1});
const page = await context.newPage();
const errors = [];
const checks = [];
const screenshots = [];
const presetRuns = {};
let recording = null;
let failure = null;

page.on('pageerror', (error) => errors.push('pageerror: ' + error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push('console: ' + message.text());
});
page.on('response', (response) => {
  if (response.status() >= 400) errors.push(`http ${response.status()} ${response.url()}`);
});

const api = (fn, ...args) => page.evaluate(fn, ...args);
const wait = (ms) => page.waitForTimeout(ms);
async function capture(pathname) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await page.screenshot({path: pathname});
    } catch (error) {
      lastError = error;
      await wait(600);
    }
  }
  throw lastError;
}

async function encode(frames, name) {
  assert.ok(frames.length > 20, 'screencast captured real frames');
  const seconds = frames.at(-1).t - frames[0].t;
  const stream = [];
  let frame = 0;
  for (let i = 0; i <= Math.ceil(seconds * 30); i++) {
    const target = frames[0].t + i / 30;
    while (frame + 1 < frames.length && frames[frame + 1].t <= target) frame += 1;
    stream.push(Buffer.from(frames[frame].data, 'base64'));
  }
  const input = new URL(`${name}.mjpeg`, OUT);
  await fs.writeFile(input, Buffer.concat(stream));
  const output = new URL(`recording/${name}.webm`, OUT);
  await promisify(execFile)(
    FFMPEG,
    ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '30', '-i', input.pathname,
      '-an', '-r', '30', '-c:v', 'vp8', '-qmin', '0', '-qmax', '50', '-crf', '25', '-deadline', 'realtime',
      '-speed', '8', '-b:v', '1200k', '-threads', '1', output.pathname],
    {timeout: 60000},
  );
  await fs.unlink(input);
  return {
    file: output.pathname,
    frames: frames.length,
    seconds: Number(seconds.toFixed(2)),
    source: 'actual Chrome JPEG screencast; original timestamps resampled to 30 fps for encoding; not a GPU frame-rate measurement',
  };
}

try {
  await page.goto(BASE, {waitUntil: 'load'});
  await page.waitForFunction(() => window.g04fold?.ready === true, {timeout: 30000});
  await page.evaluate(() => window.g04fold.setUI(false));
  await wait(400);
  checks.push('Study page loaded, kernel built, WebGL rendered and window.g04fold.ready became true.');

  // ---- per-preset full geometry checks and evidence stills
  const plans = {
    'peeling-square': {
      views: [
        ['far', 'peeling-square-far'],
        ['near', 'peeling-square-near'],
        ['scroll', 'peeling-square-scroll'],
        ['hem', 'peeling-square-hem'],
      ],
    },
    'folded-image': {
      views: [
        ['far', 'folded-image-far'],
        ['near', 'folded-image-near'],
        ['detail', 'folded-image-detail'],
        ['pins', 'folded-image-pins'],
      ],
    },
    'paper-interior': {
      views: [
        ['far', 'paper-interior-far'],
        ['entry', 'paper-interior-entry'],
        ['inside', 'paper-interior-inside'],
        ['flap', 'paper-interior-flap'],
        ['threshold', 'paper-interior-threshold'],
        ['exit', 'paper-interior-exit'],
      ],
    },
  };

  for (const [preset, plan] of Object.entries(plans)) {
    await page.evaluate((name) => window.g04fold.setPreset(name), preset);
    await wait(350);
    const full = await api(async () => {
      const data = await window.g04fold.geometryCheckSync();
      return data;
    });
    const snapshot = await api(() => window.g04fold.snapshot());
    presetRuns[preset] = {fullCheck: full, snapshot: snapshot.stats, camera: snapshot.camera, params: snapshot.params, bounds: snapshot.bounds};
    assert.ok(snapshot.stats.triangles > 40000, preset + ' builds a real shell');
    for (const surface of full.surfaces) {
      assert.equal(surface.degenerateTriangles, 0, preset + '/' + surface.id + ' degenerate triangles');
      assert.ok(surface.positiveOrientation, preset + '/' + surface.id + ' positive orientation');
      assert.equal(surface.boundaryEdges, 0, preset + '/' + surface.id + ' closed shell');
      assert.equal(surface.nonManifoldEdges, 0, preset + '/' + surface.id + ' manifold');
      assert.equal(surface.inconsistentEdges, 0, preset + '/' + surface.id + ' consistent winding');
      assert.equal(surface.selfIntersection.hits, 0, preset + '/' + surface.id + ' sampled self-intersections');
    }
    checks.push(`${preset}: full geometry check passed (closed shells, consistent winding, 0 degenerate, 0 sampled self-intersections).`);
    for (const [view, name] of plan.views) {
      await page.evaluate((name) => window.g04fold.setView(name), view);
      await wait(420);
      const shot = await capture(new URL(`screenshots/${name}.png`, OUT).pathname);
      const state = await api(() => window.g04fold.snapshot());
      screenshots.push({
        file: `screenshots/${name}.png`,
        bytes: shot.length,
        preset,
        view,
        print: state.print,
        camera: state.camera,
        params: state.params,
        stats: {vertices: state.stats.vertices, triangles: state.stats.triangles, boundaryLoops: state.stats.boundaryLoops},
        render: state.render,
      });
    }
    if (preset === 'folded-image') {
      // The calibration chart is evidence, not the hero: capture it separately
      // so the UV continuity test stays inspectable while the preset itself is
      // presented with the printed landscape image.
      await page.evaluate(() => {
        window.g04fold.setPrint('test');
        window.g04fold.setView('uv');
      });
      await wait(420);
      await capture(new URL('screenshots/folded-image-test-grid.png', OUT).pathname);
      screenshots.push({file: 'screenshots/folded-image-test-grid.png', preset, view: 'uv', print: 'test', note: 'calibration grid used as UV continuity evidence'});
      await page.evaluate(() => window.g04fold.setPrint('auto'));
      checks.push('Folded Image hero uses the printed landscape; the calibration grid is captured separately as UV evidence (folded-image-test-grid.png).');
    }
  }

  // ---- enter/exit camera path clearance (real rendered path)
  await page.evaluate(() => window.g04fold.setPreset('paper-interior'));
  await wait(350);
  const clearance = await api(() => window.g04fold.cameraPathClearance(96));
  assert.ok(clearance, 'tour exists');
  assert.ok(clearance.min > 0.8, `camera path clearance ${clearance.min} m`);
  checks.push(`Paper Interior entry/exit camera path: min clearance ${clearance.min} m to the nearest surface over 97 samples.`);

  // ---- determinism through the page
  const detA = await api(() => {
    window.g04fold.setPreset('folded-image');
    return window.g04fold.snapshot();
  });
  const detB = await api(() => {
    window.g04fold.setPreset('peeling-square');
    window.g04fold.setPreset('folded-image');
    return window.g04fold.snapshot();
  });
  assert.deepEqual(detA.bounds, detB.bounds);
  const geometryStats = (snapshot) => {
    const {buildMs, ...rest} = snapshot.stats;
    return rest;
  };
  assert.deepEqual(geometryStats(detA), geometryStats(detB));
  checks.push('Determinism: rebuilding the same preset through the page returns identical bounds/stats.');

  // ---- actual enter/exit recording (16 s authored camera path, real frames)
  await page.evaluate(() => window.g04fold.setPreset('paper-interior'));
  await wait(350);
  const cdp = await context.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', (frame) => {
    frames.push({data: frame.data, t: frame.metadata.timestamp});
    cdp.send('Page.screencastFrameAck', {sessionId: frame.sessionId}).catch(() => {});
  });
  await cdp.send('Page.startScreencast', {format: 'jpeg', quality: 82, maxWidth: 1280, maxHeight: 854, everyNthFrame: 1});
  const started = Date.now();
  await page.evaluate(() => window.g04fold.startTour(1));
  const tourSamples = [];
  while (Date.now() - started < 26000) {
    await wait(350);
    const state = await api(() => window.g04fold.snapshot());
    tourSamples.push({t: +((Date.now() - started) / 1000).toFixed(2), progress: state.tour.progress, active: state.tour.active, camera: state.camera.position});
    if (!state.tour.active && state.tour.progress >= 1) break;
  }
  await wait(300);
  await cdp.send('Page.stopScreencast');
  cdp.removeAllListeners('Page.screencastFrame');
  await cdp.detach();
  const finalState = await api(() => window.g04fold.snapshot());
  assert.equal(finalState.tour.progress, 1, 'tour reached the outside exit');
  assert.equal(finalState.tour.active, false, 'tour finished');
  assert.ok(tourSamples.some((s) => s.camera[2] < -8), 'camera started outside the entrance');
  assert.ok(tourSamples.some((s) => s.camera[2] > 2 && s.camera[2] < 9), 'camera travelled through the interior');
  assert.ok(tourSamples.some((s) => s.camera[2] > 10), 'camera exited the far opening');
  recording = await encode(frames, 'paper-interior-enter-exit');
  recording.tour = {
    duration: 16,
    samples: tourSamples.filter((_, i) => i % 3 === 0),
    startedOutside: true,
    passedInterior: true,
    exitedFarOpening: true,
  };
  checks.push(`Recording: ${recording.frames} real frames over ${recording.seconds}s of the continuous outside→inside→outside camera path.`);

  // ---- UI screenshot for the lab page itself
  await page.evaluate(() => window.g04fold.setUI(true));
  await page.evaluate(() => window.g04fold.setView('far'));
  await wait(350);
  await capture(new URL('screenshots/lab-ui.png', OUT).pathname);
  screenshots.push({file: 'screenshots/lab-ui.png', preset: 'peeling-square', view: 'far', note: 'study page with HUD'});

  assert.deepEqual(errors, [], 'no console/page errors or failed requests');
  checks.push('No console errors, page errors or failed HTTP responses.');
} catch (error) {
  failure = error;
  try {
    await capture(new URL('screenshots/failure.png', OUT).pathname);
  } catch {}
} finally {
  try {
    await browser.close();
  } catch (error) {
    failure ??= error;
  }
}

const result = {
  status: failure ? 'FAIL' : 'PASS',
  startedAt: new Date().toISOString(),
  base: BASE,
  viewport: VIEWPORT,
  browser: 'system Google Chrome (headless) via Playwright',
  checks,
  screenshots,
  recording,
  presetRuns,
  errors,
  failure: failure?.stack ?? null,
};
await fs.writeFile(new URL('browser-result.json', OUT), JSON.stringify(result, null, 2));
console.log(JSON.stringify({
  status: result.status,
  checks,
  screenshots: screenshots.map((s) => s.file),
  recording: recording ? {file: recording.file, seconds: recording.seconds, frames: recording.frames} : null,
  errors,
  failure: result.failure,
}, null, 2));
if (failure) process.exitCode = 1;
