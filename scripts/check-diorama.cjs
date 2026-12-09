// Headless check for the +4 -> +3 diorama study.
//
//   node scripts/check-diorama.cjs
//
// Needs the 4350 preview running (`node scripts/preview-final.mjs`) and
// Playwright available locally; PLAYWRIGHT_MODULE points at it when it is not
// installed in the repo, e.g.
//   PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright node scripts/check-diorama.cjs
//
// It fails on console/page errors, on a camera that does not advance under real
// W input, and on storyboard anchors that fall outside the frame at a stop.
const { requirePlaywright, resolveBrowser } = require('../graybox-mvp/tests/browser.cjs');

const STOPS = [
  { progress: 0, label: '+4 face' },
  { progress: 0.85, label: '+3 landform' },
];
// Inside frame (NDC) at each stop; measured composition targets from the
// flight storyboard frames.
const EXPECT = {
  0: { faceNear: [-0.6, 0.6], cave: [-0.9, 0.6], clamp: [-0.9, 0.9], terracesNear: [-1.1, 0.1] },
  '0.85': { faceNear: [-1, 0.1], cave: [-1, 0.1], archesApex: [-0.5, 0.6], cantilever: [0.3, 1.1] },
};

(async () => {
  const pw = requirePlaywright();
  const exe = resolveBrowser();
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.goto('http://127.0.0.1:4350/final/studies/production-recollection/diorama.html', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const failures = [];

  for (const stop of STOPS) {
    await page.evaluate(p => { window['diorama'].progress = p; }, stop.progress);
    await page.waitForTimeout(1500);
    const state = await page.evaluate(() => {
      const h = window['diorama'];
      const { THREE } = h.stage;
      const cam = h.stage.camera;
      const anchors = h.stage.scene.userData.anchors;
      const out = { camera: h.camera.map(n => +n.toFixed(2)), anchors: {} };
      for (const [k, v] of Object.entries(anchors)) {
        const n = new THREE.Vector3(...v).project(cam);
        out.anchors[k] = [+n.x.toFixed(2), +n.y.toFixed(2), +n.z.toFixed(2)];
      }
      return out;
    });
    const table = EXPECT[String(stop.progress)];
    for (const [k, [lo, hi]] of Object.entries(table || {})) {
      const a = state.anchors[k];
      if (!a || a[2] > 1 || a[0] < lo || a[0] > hi) failures.push(`${stop.label}: ${k} at ${a}`);
    }
    console.log(stop.label, 'camera', JSON.stringify(state.camera));
  }

  await page.evaluate(() => { window['diorama'].progress = 0; });
  await page.waitForTimeout(500);
  await page.keyboard.down('w');
  await page.waitForTimeout(600);
  await page.keyboard.up('w');
  const advanced = await page.evaluate(() => window['diorama'].progress);
  if (!(advanced > 0.005)) failures.push('real W input did not advance the axis: ' + advanced);

  if (errors.length) failures.push('console/page errors: ' + errors.slice(0, 5).join(' | '));
  await browser.close();
  if (failures.length) {
    console.error('FAIL\n  ' + failures.join('\n  '));
    process.exit(1);
  }
  console.log('PASS: anchors in frame, real W advances, no console/page errors');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
