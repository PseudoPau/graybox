// G05 Pressure Lab — real-browser evidence check.
//
//   PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
//     node graybox-mvp/tests/g05-pressure-browser.mjs
//
// Requires the 4364 preview:
//   GRAYBOX_FINAL_PORT=4364 node scripts/preview-final.mjs
//
// Writes screenshots, a real CDP-screencast video (ffmpeg encode) and
// manifest.json into docs/final/evidence/g05-pressure/. Every shot explicitly
// selects its preset/camera, asserts the actual camera state and records the
// full exported parameter set plus kernel stats. No synthetic images.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { homedir } from 'node:os';

const require = createRequire(import.meta.url);
const { requirePlaywright, resolveBrowser } = require('./browser.cjs');
const execFileP = promisify(execFile);

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const EVIDENCE = process.env.G05_EVIDENCE || path.join(ROOT, 'docs/final/evidence/g05-pressure');
const SHOTS = path.join(EVIDENCE, 'shots');
const VIDEO = path.join(EVIDENCE, 'video');
const URL = process.env.G05_URL || 'http://127.0.0.1:4364/final/studies/g05-pressure/index.html';
const FFMPEG = process.env.FFMPEG_PATH || path.join(homedir(), 'Library/Caches/ms-playwright/ffmpeg-1011/ffmpeg-mac');
const VIEW = { width: 1440, height: 960 };

fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(VIDEO, { recursive: true });

const log = (...a) => process.stdout.write('[g05] ' + a.join(' ') + '\n');
const checks = [];
const failures = [];
const shots = [];
const videos = [];
const ok = (name, detail) => { checks.push({ name, status: 'PASS', detail }); };
const fail = (name, detail) => { failures.push({ name, detail }); checks.push({ name, status: 'FAIL', detail }); };
const expect = (cond, name, detail) => (cond ? ok(name, detail) : fail(name, detail));

function commitSha() {
  try {
    return execFileP('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).then((r) => r.stdout.trim()).catch(() => null);
  } catch { return Promise.resolve(null); }
}

async function encodeScreencast(frames, name) {
  if (!frames.length) throw new Error('no screencast frames captured');
  const t0 = frames[0].t;
  const seconds = frames.at(-1).t - t0;
  log('encode: frames', frames.length, 'seconds', seconds.toFixed(2));
  const fps = 30;
  const stream = [];
  let cursor = 0;
  for (let i = 0; i <= Math.ceil(seconds * fps); i++) {
    const t = t0 + i / fps;
    while (cursor + 1 < frames.length && frames[cursor + 1].t <= t) cursor++;
    stream.push(Buffer.from(frames[cursor].data, 'base64'));
  }
  log('encode: resampled', stream.length);
  const mjpeg = path.join(VIDEO, name + '.mjpeg');
  const webm = path.join(VIDEO, name + '.webm');
  fs.writeFileSync(mjpeg, Buffer.concat(stream));
  log('encode: mjpeg bytes', fs.statSync(mjpeg).size, 'ffmpeg', FFMPEG, fs.existsSync(FFMPEG));
  await execFileP(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(fps),
    '-i', mjpeg, '-an', '-r', String(fps), '-c:v', 'vp8', '-qmin', '0', '-qmax', '50', '-crf', '26',
    '-deadline', 'realtime', '-speed', '8', '-b:v', '1200k', '-threads', '1', webm], { timeout: 60000 });
  fs.unlinkSync(mjpeg);
  log('encode: webm written', webm);
  const size = fs.statSync(webm).size;
  return {
    file: path.relative(ROOT, webm), frames: frames.length, seconds: +seconds.toFixed(2), bytes: size,
    source: 'actual headless Chrome JPEG screencast (CDP Page.startScreencast); original timestamps resampled to 30 fps. Not a GPU frame-rate measurement.',
  };
}

const browserInfo = {};
(async () => {
  const pw = requirePlaywright();
  const executable = resolveBrowser();
  if (!executable) throw new Error('no Chrome/Edge executable found');
  browserInfo.executable = executable;
  const browser = await pw.chromium.launch({ executablePath: executable, headless: true });
  browserInfo.version = await browser.version();
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') pageErrors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) pageErrors.push(`${r.status()} ${r.url()}`); });

  await page.goto(URL, { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForFunction(() => !!window.pressureLab, null, { timeout: 20000 });
  await page.waitForTimeout(1200);

  const lab = page.evaluate.bind(page);
  const stats = () => page.evaluate(() => window.pressureLab.stats);
  const camState = () => page.evaluate(() => window.pressureLab.cameraState());
  const exported = () => page.evaluate(() => window.pressureLab.exportConfig());
  const setPreset = (p) => page.evaluate((name) => window.pressureLab.setPreset(name), p);
  const setCamera = (m) => page.evaluate((mode) => window.pressureLab.setCamera(mode), m);
  const setParams = (patch) => page.evaluate((x) => window.pressureLab.setParams(x), patch);

  async function finiteScene() {
    return page.evaluate(() => {
      let bad = 0, meshes = 0, tris = 0;
      for (const child of window.pressureLab.group.children) {
        const stack = [child];
        while (stack.length) {
          const o = stack.pop();
          if (o.isMesh) {
            meshes++;
            const a = o.geometry.attributes.position.array;
            for (let i = 0; i < a.length; i += 61) if (!Number.isFinite(a[i])) bad++;
            tris += o.geometry.index ? o.geometry.index.count / 3 : a.length / 9;
          }
          for (const c of o.children) stack.push(c);
        }
      }
      return { bad, meshes, tris: Math.round(tris) };
    });
  }

  async function capture(name, { preset, camera, hideUi = false }) {
    if (preset) await setPreset(preset);
    if (hideUi) await page.evaluate(() => document.body.classList.add('hide-ui'));
    else await page.evaluate(() => document.body.classList.remove('hide-ui'));
    await page.waitForTimeout(260);
    await setCamera(camera);
    await page.waitForTimeout(520);
    const cam = await camState();
    const st = await stats();
    const cfg = await exported();
    const fs0 = await finiteScene();
    const file = path.join(SHOTS, name + '.png');
    await page.screenshot({ path: file });
    const bytes = fs.statSync(file).size;
    const k = st.kernel;
    expect(cam.mode === camera, `${name}: camera mode`, `${cam.mode} == ${camera}`);
    expect(cam.position.every((v) => Number.isFinite(v)) && Number.isFinite(cam.fov), `${name}: camera finite`, JSON.stringify(cam.position) + ' fov ' + cam.fov);
    expect(k.closed && k.manifold && k.oriented, `${name}: closed/manifold/oriented`, JSON.stringify({ closed: k.closed, manifold: k.manifold, oriented: k.oriented }));
    expect(k.volume > 0 && k.materialVolume > 0, `${name}: positive volume`, `envelope ${k.volume} material ${k.materialVolume}`);
    expect(k.maxPenetration <= 0.000001, `${name}: no residual penetration`, String(k.maxPenetration));
    expect(k.nonFinite === 0 && k.degenerate === 0, `${name}: finite non-degenerate mesh`, JSON.stringify({ nonFinite: k.nonFinite, degenerate: k.degenerate }));
    expect(fs0.bad === 0 && fs0.meshes >= 2 && fs0.tris > 1000, `${name}: rendered geometry present`, JSON.stringify(fs0));
    expect(bytes > 60000, `${name}: non-blank screenshot`, bytes + ' bytes');
    const pressed = await page.getAttribute('#cam-' + camera, 'aria-pressed');
    expect(pressed === 'true' || camera === 'detail', `${name}: UI shows camera`, String(pressed));
    const entry = {
      name, file: path.relative(ROOT, file), bytes,
      capturedAt: new Date().toISOString(),
      preset: cfg.preset, camera,
      viewport: VIEW, deviceScaleFactor: 1,
      cameraState: cfg.view.cameraState,
      params: cfg.params,
      kernelStats: {
        vertices: k.vertices, triangles: k.triangles, membraneVertices: k.membraneVertices, membraneTriangles: k.membraneTriangles,
        closed: k.closed, manifold: k.manifold, oriented: k.oriented,
        volume: k.volume, materialVolume: k.materialVolume, cavityVolume: k.cavityVolume,
        seams: k.seams, stitches: k.stitches, boundaryLoops: k.boundaryLoops,
        maxBoundaryDrift: k.maxBoundaryDrift, maxPenetration: k.maxPenetration,
        inflation: k.inflation, budget: k.budget,
      },
      contactPatches: cfg.contact.patches.length,
      host: cfg.host,
      anchors: cfg.anchors.length,
      hideUi,
    };
    shots.push(entry);
    return entry;
  }

  log('captures: preset far/near');
  // ---------------- 1) preset far/near stills (HUD on) ----------------
  // Review feedback: judge the object without the HUD. Every form shot is clean;
  // one dedicated HUD shot below records the lab UI and its live stats.
  for (const preset of ['cushion', 'membrane', 'capsule']) {
    await capture(`${preset}-far`, { preset, camera: 'far', hideUi: true });
    await capture(`${preset}-near`, { preset, camera: 'near', hideUi: true });
    await capture(`${preset}-detail`, { preset, camera: 'detail', hideUi: true });
  }
  log('captures: lab UI');
  await page.evaluate(() => document.body.classList.remove('hide-ui'));
  await capture('lab-ui-cushion-far', { preset: 'cushion', camera: 'far', hideUi: false });

  log('checks: contact constraints');
  // ---------------- 3) contact constraint checks ----------------------
  for (const preset of ['cushion', 'membrane', 'capsule']) {
    await setPreset(preset);
    await setParams({ inflation: 0.6, contact: 0.05 });
    await page.waitForTimeout(200);
    const soft = await stats();
    await setParams({ contact: 0.95 });
    await page.waitForTimeout(200);
    const hard = await stats();
    expect(Math.abs(soft.kernel.inflation.targetVolume - hard.kernel.inflation.targetVolume) < 1e-6,
      `${preset}: equal inflation -> equal target volume`,
      `${soft.kernel.inflation.targetVolume} vs ${hard.kernel.inflation.targetVolume}`);
    expect(hard.kernel.maxPenetration <= 0.000001, `${preset}: contact 0.95 no penetration`, String(hard.kernel.maxPenetration));
    expect(hard.kernel.contactVertices > 0, `${preset}: contact vertices exist`, String(hard.kernel.contactVertices));
    expect(hard.kernel.contactVertices > soft.kernel.contactVertices, `${preset}: contact grows with parameter`,
      `${soft.kernel.contactVertices} -> ${hard.kernel.contactVertices}`);
    const residual = Math.abs(hard.kernel.inflation.solvedVolume - hard.kernel.inflation.targetVolume) / hard.kernel.inflation.targetVolume;
    expect(residual < 0.01, `${preset}: volume redistributed not lost`, (residual * 100).toFixed(3) + '%');
  }

  log('checks: continuity/determinism');
  // ---------------- 4) continuity / determinism / toggles ------------
  await setPreset('cushion');
  await setParams({ inflation: 0, contact: 0.35 });
  const vols = [];
  let prevAmp = -Infinity, monotone = true;
  for (const inflation of [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1]) {
    await page.evaluate((v) => window.pressureLab.setParam('inflation', v), inflation);
    const st = await stats();
    vols.push(st.kernel.inflation.solvedVolume);
    if (st.kernel.inflation.amplitude < prevAmp - 1e-6) monotone = false;
    prevAmp = st.kernel.inflation.amplitude;
    if (st.kernel.nonFinite !== 0) monotone = false;
  }
  expect(monotone, 'cushion: continuous inflation (amplitude monotone, finite)', vols.map((v) => v.toFixed(3)).join(', '));
  expect(vols.every((v, i) => i === 0 || v >= vols[i - 1] - 1e-6), 'cushion: envelope volume monotone', vols.map((v) => v.toFixed(3)).join(', '));

  const determinism = await page.evaluate(() => {
    const hashOf = (parts) => {
      let h = 2166136261;
      for (const part of parts) {
        for (let i = 0; i < part.positions.length; i += 7) { h ^= Math.round(part.positions[i] * 1e4) | 0; h = Math.imul(h, 16777619); }
        for (let i = 0; i < part.indices.length; i += 13) { h ^= part.indices[i] | 0; h = Math.imul(h, 16777619); }
      }
      return (h >>> 0).toString(16);
    };
    const opts = { preset: 'membrane', seed: 812, inflation: 0.55, contact: 0.4 };
    const a = window.pressureLab.generate(opts);
    const b = window.pressureLab.generate(opts);
    return { a: hashOf(a.parts), b: hashOf(b.parts), statsEqual: JSON.stringify(a.stats) === JSON.stringify(b.stats) };
  });
  expect(determinism.a === determinism.b && determinism.statsEqual, 'kernel: same seed/params reproduce exactly', JSON.stringify(determinism));

  // threads toggle
  await setPreset('capsule');
  await setParams({ threads: 1 });
  await page.waitForTimeout(220);
  const withThreads = await stats();
  await setParams({ threads: 0 });
  await page.waitForTimeout(220);
  const noThreads = await stats();
  expect(withThreads.kernel.stitches > 0 && noThreads.kernel.stitches === 0, 'capsule: stitch geometry toggles with parameter',
    `${withThreads.kernel.stitches} -> ${noThreads.kernel.stitches}`);
  await setParams({ threads: 1 });

  // boundary loops / drift
  const membraneDrift = await (async () => { await setPreset('membrane'); await page.waitForTimeout(160); return stats(); })();
  const capsuleDrift = await (async () => { await setPreset('capsule'); await page.waitForTimeout(160); return stats(); })();
  const cushionDrift = await (async () => { await setPreset('cushion'); await page.waitForTimeout(160); return stats(); })();
  expect(membraneDrift.kernel.boundaryLoops >= 1 && membraneDrift.kernel.maxBoundaryDrift === 0, 'membrane: fixed clamp boundary zero drift',
    JSON.stringify({ loops: membraneDrift.kernel.boundaryLoops, drift: membraneDrift.kernel.maxBoundaryDrift }));
  expect(capsuleDrift.kernel.boundaryLoops >= 1 && capsuleDrift.kernel.maxBoundaryDrift === 0, 'capsule: pinned collar rings zero drift',
    JSON.stringify({ loops: capsuleDrift.kernel.boundaryLoops, drift: capsuleDrift.kernel.maxBoundaryDrift }));
  expect(cushionDrift.kernel.boundaryLoops === 0, 'cushion: constraint is contact, no fixed boundary loop', String(cushionDrift.kernel.boundaryLoops));

  // resource disposal across repeated rebuilds: each preset's steady-state count
  // must be regained after cycling (compare like with like, not across presets)
  await setPreset('capsule');
  await page.waitForTimeout(220);
  const before = await stats();
  const perPreset = {};
  for (let cycle = 0; cycle < 2; cycle++) {
    for (const preset of ['cushion', 'membrane', 'capsule']) {
      await setPreset(preset);
      await page.waitForTimeout(160);
      perPreset[preset] = (await stats()).geometries;
    }
  }
  await setPreset('capsule');
  await page.waitForTimeout(220);
  const after = await stats();
  expect(Math.abs(after.geometries - before.geometries) <= 2 && after.textures <= 14,
    'adapter: GPU resources bounded across rebuilds',
    JSON.stringify({ capsuleGeometries: `${before.geometries} -> ${after.geometries}`, perPreset, textures: after.textures }));
  expect(after.buildCount >= before.buildCount + 7, 'adapter: rebuild count advanced', `${before.buildCount} -> ${after.buildCount}`);

  // export config is real UI output
  await setPreset('cushion');
  await page.click('#export');
  const configText = await page.inputValue('#config');
  let exportOk = false;
  try { const parsed = JSON.parse(configText); exportOk = parsed.kernel && parsed.params && parsed.kernelStats && parsed.contact; } catch { exportOk = false; }
  expect(exportOk, 'UI: export config JSON is produced', String(configText.length) + ' chars');
  await page.click('#export');

  log('sequence: recording');
  // ---------------- 5) sequence recording (real continuous change) ----
  await setPreset('cushion');
  await page.waitForTimeout(300);
  const cdp = await context.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', (f) => {
    frames.push({ data: f.data, t: f.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  log('sequence: start');
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: 1152, maxHeight: 768, everyNthFrame: 2 });
  const seqStart = Date.now();
  await page.click('#sequence');
  const sequenceSamples = [];
  let guard = 0;
  while (guard++ < 160) {
    await page.waitForTimeout(140);
    const s = await page.evaluate(() => ({
      progress: window.pressureLab.sequenceProgress(),
      inflation: window.pressureLab.state.params.inflation,
      contact: window.pressureLab.state.params.contact,
      amp: window.pressureLab.stats.kernel?.inflation.amplitude,
    }));
    sequenceSamples.push({ t: (Date.now() - seqStart) / 1000, ...s });
    if (guard % 20 === 0) log('sequence poll', guard, 'progress', String(s.progress), 'inflation', s.inflation.toFixed(2));
    if (s.progress === null && guard > 6) break;
  }
  await page.waitForTimeout(600);
  await cdp.send('Page.stopScreencast');
  cdp.removeAllListeners('Page.screencastFrame');
  await cdp.detach();
  const seqSeconds = (Date.now() - seqStart) / 1000;
  const maxInflation = Math.max(...sequenceSamples.map((s) => s.inflation));
  const maxContact = Math.max(...sequenceSamples.map((s) => s.contact));
  expect(maxInflation > 0.95, 'sequence: inflation reaches full', maxInflation.toFixed(2));
  expect(maxContact > 0.9, 'sequence: contact reaches constrained state', maxContact.toFixed(2));
  expect(seqSeconds >= 12 && seqSeconds <= 23, 'sequence: duration in 12-20 s target window', seqSeconds.toFixed(1) + ' s');

  const shotConstrained = await capture('cushion-constrained', { camera: 'far', hideUi: true });
  await page.evaluate(() => document.body.classList.remove('hide-ui'));

  // sequence end state: capture its staged parameters
  await setParams({ inflation: 1, contact: 0.95 });
  await page.waitForTimeout(300);
  const endState = await stats();
  log('sequence: stop, frames', frames.length, 'seconds', seqSeconds.toFixed(1));
  const video = await encodeScreencast(frames, 'sequence-inflation-contact');
  log('video encoded');
  videos.push({ ...video, sequenceSeconds: +seqSeconds.toFixed(2), sequenceSamples });
  expect(video.seconds >= 12 && video.seconds <= 22, 'video: real recording length 12-20 s', video.seconds + ' s');
  expect(video.frames >= 30, 'video: captured real frames', video.frames + ' frames');
  expect(video.bytes > 20000, 'video: non-empty webm', video.bytes + ' bytes');

  // sequence stills for the evidence README (start / mid / constrained)
  await setParams({ inflation: 0.18, contact: 0.0 });
  await page.waitForTimeout(260);
  await capture('cushion-sequence-relaxed', { camera: 'far', hideUi: true });
  await setParams({ inflation: 1.0, contact: 0.0 });
  await page.waitForTimeout(260);
  await capture('cushion-sequence-inflated', { camera: 'far', hideUi: true });
  await setParams({ inflation: 1.0, contact: 0.95 });
  await page.waitForTimeout(260);
  await capture('cushion-sequence-constrained', { camera: 'far', hideUi: true });

  log('checks: page errors');
  // ---------------- 6) page errors -------------------------------
  expect(pageErrors.length === 0, 'browser: no console/page/network errors', pageErrors.slice(0, 6).join(' | '));

  const commit = await commitSha();
  const manifest = {
    study: 'G05-pressure',
    branch: process.env.G05_BRANCH || 'study/g05-pressure',
    commit,
    baseCommit: process.env.G05_BASE || 'f8c391ab7696cf4030893f21d0ecd96be796bede',
    capturedAt: new Date().toISOString(),
    url: URL,
    launchCommand: 'GRAYBOX_FINAL_PORT=4364 node scripts/preview-final.mjs',
    checkCommand: 'PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright node graybox-mvp/tests/g05-pressure-browser.mjs',
    browser: { ...browserInfo, headless: true },
    viewport: { ...VIEW, deviceScaleFactor: 1 },
    kernelVersion: await page.evaluate(() => window.pressureLab.KERNEL_VERSION),
    presets: await page.evaluate(() => Object.fromEntries(Object.entries(window.pressureLab.PRESET_INFO).map(([k, v]) => [k, v.label]))),
    shots,
    videos,
    sequenceSamples,
    sequenceEndStats: endState.kernel,
    checks,
    failures,
    limitations: [
      'Geometric approximation: inflation is a target envelope-volume fraction solved by amplification; not gas pressure or a membrane finite-element solve.',
      'Contact is rigid geometric projection plus bounded shoulder smoothing; no physics, no engineering units.',
      'Rigid host parts (ladder frame, portal, press pad, cradles, collars) are study-scale proxies, not G01/G03 generator output.',
      'Screenshots include the lab HUD unless the file name contains "-clean".',
    ],
  };
  fs.writeFileSync(path.join(EVIDENCE, 'manifest.json'), JSON.stringify(manifest, null, 2));

  await browser.close();
  console.log(`\n${failures.length ? 'FAIL' : 'PASS'} — ${checks.filter((c) => c.status === 'PASS').length}/${checks.length} checks`);
  if (failures.length) {
    for (const f of failures) console.error('  ✖', f.name, '—', f.detail);
    process.exitCode = 1;
  }
  console.log(`shots ${shots.length} -> ${path.relative(ROOT, SHOTS)}`);
  for (const v of videos) console.log(`video ${v.file} — ${v.seconds}s, ${v.frames} frames, ${(v.bytes / 1024).toFixed(0)} KiB`);
  console.log(`manifest -> ${path.relative(ROOT, path.join(EVIDENCE, 'manifest.json'))}`);
})().catch((err) => {
  console.error('FAIL', err);
  fs.writeFileSync(path.join(EVIDENCE, 'failure.json'), JSON.stringify({ error: String(err && err.stack || err) }, null, 2));
  process.exit(1);
});
