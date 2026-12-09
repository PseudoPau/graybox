// Headless check for Study 001 / S5–S6 — the paper-geology Visual Lab.
//
//   PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright \
//     node scripts/check-paper-geology-lab.cjs
//
// Needs the 4350 preview and Playwright. Screenshots + manifest.json go to
// SHOT_DIR (default /tmp/graybox-lab-s5).
//
// Corrects the WP02 capture bug: every shot explicitly selects its camera and
// asserts the actual camera position, target, FOV and selected UI state before
// capturing, and records that state in manifest.json.
//
// Covers: baseline checks, geometry hash invariance across material recipes,
// E1 (M00/M01/M02 × near/far), E2 (light L0/L1 and cavity on/off), E3 (recipe
// reuse on a second seed), S6 travel (forward, stop, reverse), resource bounds,
// and console/page errors.
const fs = require('node:fs');
const path = require('node:path');
const { requirePlaywright, resolveBrowser } = require('../graybox-mvp/tests/browser.cjs');

const URL = 'http://127.0.0.1:4350/final/studies/visual-lab/index.html';
const SHOT_DIR = process.env.SHOT_DIR || '/tmp/graybox-lab-s5';
const NEAR = [0, 2.7, 9.6];
const FAR = [0, 4.7, 25];
const MID = [0, 3.5, 15.6];
const EXPECT_FOV = { near: 40, mid: 36, far: 32, travel: 36 };
const EXPECT_POS = { near: NEAR, mid: MID, far: FAR };

(async () => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const manifest = [];
  const failures = [];
  const fail = (m) => failures.push(m);
  const pw = requirePlaywright();
  const exe = resolveBrowser();
  if (!exe) throw new Error('no browser executable found');
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

  const lab = (fn, arg) => page.evaluate(fn, arg);
  const stats = () => lab(() => window.paperGeologyLab.stats);
  const camState = () => lab(() => window.paperGeologyLab.cameraState());

  // Capture with an explicit camera select and full state assertion.
  async function capture(name, mode) {
    await lab((m) => window.paperGeologyLab.setCamera(m), mode);
    await page.waitForTimeout(320);
    const cs = await camState();
    if (mode !== 'orbit' && mode !== 'travel') {
      if (cs.mode !== mode) fail(`${name}: camera mode ${cs.mode} != ${mode}`);
      const want = EXPECT_POS[mode];
      if (Math.abs(cs.position[0] - want[0]) > 0.01 || Math.abs(cs.position[1] - want[1]) > 0.01 || Math.abs(cs.position[2] - want[2]) > 0.01) {
        fail(`${name}: camera position ${JSON.stringify(cs.position)} != ${JSON.stringify(want)}`);
      }
      if (Math.abs(cs.fov - EXPECT_FOV[mode]) > 0.01) fail(`${name}: fov ${cs.fov} != ${EXPECT_FOV[mode]}`);
      if (cs.target.some((v, i) => Math.abs(v - [0, 2.25, 0][i]) > 0.01)) fail(`${name}: target ${JSON.stringify(cs.target)}`);
      const pressed = await page.getAttribute('#cam-' + mode, 'aria-pressed');
      if (pressed !== 'true') fail(`${name}: UI does not show ${mode} as selected`);
    }
    await page.screenshot({ path: path.join(SHOT_DIR, name + '.png') });
    manifest.push({ name, camera: cs, stats: await stats(), config: await lab(() => window.paperGeologyLab.exportConfig()) });
  }

  async function material(recipe) {
    await lab((r) => window.paperGeologyLab.setRecipe(r), recipe);
    await page.waitForTimeout(350);
  }

  await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForFunction(() => !!window.paperGeologyLab, null, { timeout: 20000 });
  await page.waitForTimeout(900);

  // ---- baseline ----------------------------------------------------------
  const s0 = await stats();
  if (s0.layers !== 13) fail(`baseline layers ${s0.layers} != 13`);
  const finite = await lab(() => {
    let bad = 0;
    window.paperGeologyLab.group.traverse((o) => {
      if (!o.isMesh) return;
      const a = o.geometry.attributes.position.array;
      for (let i = 0; i < a.length; i += 97) if (!Number.isFinite(a[i])) bad++;
    });
    return bad;
  });
  if (finite) fail(`non-finite coordinates: ${finite}`);
  const baseHash = s0.geometryHash;

  // ---- E1 material identity: same geometry, M00/M01/M02 × near/far --------
  for (const recipe of ['M00', 'M01', 'M02']) {
    await material(recipe);
    const s = await stats();
    if (s.geometryHash !== baseHash) fail(`${recipe}: geometry hash changed ${s.geometryHash} != ${baseHash}`);
    if (s.triangles !== s0.triangles) fail(`${recipe}: triangle count changed`);
    await capture(`E1-${recipe}-near`, 'near');
    await capture(`E1-${recipe}-far`, 'far');
  }

  // ---- E2 light/depth on the chosen material (M01) -----------------------
  await material('M01');
  await capture('E2-M01-L0-near', 'near');
  await capture('E2-M01-L0-far', 'far');
  await lab(() => window.paperGeologyLab.setLight('L1'));
  await page.waitForTimeout(250);
  await capture('E2-M01-L1-near', 'near');
  await capture('E2-M01-L1-far', 'far');
  await lab(() => window.paperGeologyLab.setLight('L0'));
  await lab(() => window.paperGeologyLab.setCavity(true));
  await page.waitForTimeout(250);
  await capture('E2-M01-cavity-near', 'near');
  await capture('E2-M01-cavity-far', 'far');
  await lab(() => window.paperGeologyLab.setCavity(false));

  // ---- E3 reuse on a second seed -----------------------------------------
  await material('M01');
  await lab(() => window.paperGeologyLab.setSeed(812));
  await page.waitForTimeout(350);
  const s3 = await stats();
  if (s3.geometryHash === baseHash) fail('E3: second seed did not change geometry');
  await capture('E3-M01-seed812-near', 'near');
  await capture('E3-M01-seed812-far', 'far');
  await lab(() => window.paperGeologyLab.setSeed(20261209));
  await page.waitForTimeout(300);

  // ---- E4 optional: Blender GLB smoke test (DCC route) -------------------
  await page.evaluate(() => window.paperGeologyLab.setSpecimen('blender'));
  await page.waitForTimeout(2500);
  const s4 = await stats();
  if (s4.geometryHash !== 'blender-glb') fail(`E4: GLB did not load (hash ${s4.geometryHash})`);
  if (s4.layers < 13) fail(`E4: GLB layers ${s4.layers}, expected 13`);
  await capture('E4-blender-glb-near', 'near');
  await capture('E4-blender-glb-far', 'far');
  await page.evaluate(() => window.paperGeologyLab.setSpecimen('kernel'));
  await page.waitForTimeout(500);

  // ---- S6 travel: forward, non-keyframe stop, reverse --------------------
  await material('M01');
  await lab(() => window.paperGeologyLab.setTravel(0));
  await page.waitForTimeout(250);
  const t0 = (await camState()).travel;
  await page.keyboard.down('w');
  await page.waitForTimeout(650);
  await page.keyboard.up('w');
  await page.waitForTimeout(150);
  const tForward = (await camState()).travel;
  if (!(tForward > t0 + 0.01)) fail(`S6: W did not advance travel (${t0} -> ${tForward})`);
  await capture('S6-travel-forward', 'travel');
  // non-keyframe stop
  await lab(() => window.paperGeologyLab.setTravel(0.37));
  await page.waitForTimeout(300);
  const stopState = await camState();
  if (Math.abs(stopState.travel - 0.37) > 0.001) fail(`S6: stop at 0.37 reports ${stopState.travel}`);
  await capture('S6-travel-stop037', 'travel');
  // reverse with S
  await lab(() => window.paperGeologyLab.setTravel(1));
  await page.waitForTimeout(250);
  await page.keyboard.down('s');
  await page.waitForTimeout(650);
  await page.keyboard.up('s');
  await page.waitForTimeout(150);
  const tBack = (await camState()).travel;
  if (!(tBack < 0.99)) fail(`S6: S did not reverse travel (1 -> ${tBack})`);
  await capture('S6-travel-reverse', 'travel');
  await capture('S6-travel-far-end', 'far');
  // nearest approach of the rail to the specimen bounds (no clipping within the rail)
  const clearance = await lab(() => {
    const b = window.paperGeologyLab.group.userData.specimen?.bounds;
    if (!b) return null;
    const near = [0, 2.7, 9.6], far = [0, 4.7, 25];
    let min = Infinity;
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const p = [0, near[1] + (far[1] - near[1]) * t, near[2] + (far[2] - near[2]) * t];
      const dx = Math.max(b.min[0] - p[0], 0, p[0] - b.max[0]);
      const dy = Math.max(b.min[1] - p[1], 0, p[1] - b.max[1]);
      const dz = Math.max(b.min[2] - p[2], 0, p[2] - b.max[2]);
      min = Math.min(min, Math.hypot(dx, dy, dz));
    }
    return { min, bounds: b };
  });
  if (clearance && clearance.min < 1) fail(`S6: rail clearance ${clearance.min} too small`);
  manifest.push({ name: 'S6-rail-clearance', clearance });

  // ---- resources bounded across recipe toggles ---------------------------
  const r0 = await stats();
  for (let i = 0; i < 6; i++) {
    await material(i % 2 ? 'M01' : 'M02');
  }
  const r1 = await stats();
  if (r1.geometries > r0.geometries + 4) fail(`geometry count grew ${r0.geometries} -> ${r1.geometries}`);
  if (r1.textures > 8) fail(`texture count unbounded: ${r1.textures}`);

  // ---- determinism of the exported config / geometry hash ----------------
  const cfgA = await lab(() => window.paperGeologyLab.exportConfig());
  await material('M00');
  await material('M01');
  const cfgB = await lab(() => window.paperGeologyLab.exportConfig());
  if (cfgA.geometryHash !== cfgB.geometryHash) fail('config: geometry hash not reproducible');

  if (errors.length) fail('console/page errors: ' + errors.slice(0, 5).join(' | '));
  fs.writeFileSync(path.join(SHOT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  await browser.close();

  console.log('shots:', manifest.length, 'in', SHOT_DIR);
  if (failures.length) {
    console.error('FAIL\n  ' + failures.join('\n  '));
    process.exit(1);
  }
  console.log('PASS: capture assertions, geometry hash invariance, E1/E2/E3, S6 forward/stop/reverse + clearance, bounded resources, no console errors');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
