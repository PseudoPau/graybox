// P0 / DCC evidence completion — bind the current GLB and inspect transfer.
//
//   PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright \
//     node scripts/capture-dcc-evidence.cjs
//
// Loads the 1.89 MB GLB in the Visual Lab, records its SHA-256 / byte length /
// version, checks the color space of normal and roughness maps and the side-UV
// quality (UV-area vs world-area spread per triangle), and captures web
// near/far stills for the Cycles↔Web comparison. Writes manifest.json + PNGs to
// SHOT_DIR (default /tmp/dcc-evidence).
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { requirePlaywright, resolveBrowser } = require('../graybox-mvp/tests/browser.cjs');

const URL = 'http://127.0.0.1:4350/final/studies/visual-lab/index.html';
const SHOT_DIR = process.env.SHOT_DIR || '/tmp/dcc-evidence';
const GLB = path.join(__dirname, '../graybox-mvp/public/final/studies/visual-lab/paper-specimen.glb');

(async () => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const bytes = fs.readFileSync(GLB);
  const sha = crypto.createHash('sha256').update(bytes).digest('hex');
  const failures = [];
  const fail = (m) => failures.push(m);

  const pw = requirePlaywright();
  const exe = resolveBrowser();
  const browser = await pw.chromium.launch({ executablePath: exe, headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

  await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForFunction(() => !!window.paperGeologyLab, null, { timeout: 25000 });
  await page.waitForTimeout(700);
  await page.evaluate(() => window.paperGeologyLab.setSpecimen('blender'));
  await page.waitForTimeout(2600);

  const report = await page.evaluate(() => {
    const h = window.paperGeologyLab;
    const maps = [];
    const uvRatio = [];
    let meshes = 0, triangles = 0, uvMeshes = 0;
    const vA = (a, b, c) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      return Math.hypot(cx, cy, cz) / 2;
    };
    h.group.traverse((o) => {
      if (!o.isMesh) return;
      meshes++;
      const g = o.geometry;
      const m = o.material;
      const mapsOf = m ? {
        material: m.name || o.name,
        normalMap: m.normalMap ? { colorSpace: m.normalMap.colorSpace, repeat: m.normalMap.repeat.toArray(), flipY: m.normalMap.flipY } : null,
        roughnessMap: m.roughnessMap ? { colorSpace: m.roughnessMap.colorSpace, repeat: m.roughnessMap.repeat.toArray() } : null,
        map: m.map ? { colorSpace: m.map.colorSpace } : null,
        roughness: m.roughness, metalness: m.metalness,
      } : null;
      if (mapsOf) maps.push(mapsOf);
      const uv = g.attributes.uv;
      if (!uv) return;
      uvMeshes++;
      const pos = g.attributes.position;
      const idx = g.index;
      const count = idx ? idx.count : pos.count;
      for (let i = 0; i < count; i += 3) {
        const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
        const pa = [pos.getX(a), pos.getY(a), pos.getZ(a)];
        const pb = [pos.getX(b), pos.getY(b), pos.getZ(b)];
        const pc = [pos.getX(c), pos.getY(c), pos.getZ(c)];
        const wa = vA(pa, pb, pc);
        if (wa < 1e-9) continue;
        const ua = [uv.getX(a), uv.getY(a)], ub = [uv.getX(b), uv.getY(b)], uc = [uv.getX(c), uv.getY(c)];
        const uva = Math.abs((ub[0] - ua[0]) * (uc[1] - ua[1]) - (uc[0] - ua[0]) * (ub[1] - ua[1])) / 2;
        uvRatio.push(uva / wa);
      }
      triangles += count / 3;
    });
    uvRatio.sort((x, y) => x - y);
    const median = uvRatio.length ? uvRatio[Math.floor(uvRatio.length / 2)] : 0;
    const p10 = uvRatio.length ? uvRatio[Math.floor(uvRatio.length * 0.1)] : 0;
    const p90 = uvRatio.length ? uvRatio[Math.floor(uvRatio.length * 0.9)] : 0;
    const extreme = uvRatio.filter((r) => median > 0 && (r > median * 8 || r < median / 8)).length;
    return {
      specimen: h.stats.specimen,
      geometryHash: h.stats.geometryHash,
      meshes, triangles: Math.round(triangles), uvMeshes,
      maps,
      uv: { samples: uvRatio.length, p10, median, p90, extreme, spread: median > 0 ? p90 / Math.max(p10, 1e-12) : null },
    };
  });

  if (report.meshes !== 13) fail(`GLB meshes ${report.meshes} != 13`);
  if (report.uvMeshes !== 13) fail(`GLB UV meshes ${report.uvMeshes} != 13`);
  for (const m of report.maps) {
    if (m.normalMap && m.normalMap.colorSpace !== '') fail(`normalMap colorSpace ${m.normalMap.colorSpace} (expected none/linear)`);
    if (m.roughnessMap && m.roughnessMap.colorSpace !== '') fail(`roughnessMap colorSpace ${m.roughnessMap.colorSpace} (expected none/linear)`);
  }
  if (!report.maps.some((m) => m.normalMap)) fail('no normal map after GLB load');
  if (!report.maps.some((m) => m.roughnessMap)) fail('no roughness map after GLB load');

  const shots = [];
  for (const mode of ['near', 'far']) {
    await page.evaluate((m) => window.paperGeologyLab.setCamera(m), mode);
    await page.waitForTimeout(400);
    const name = `web-glb-${mode}`;
    await page.screenshot({ path: path.join(SHOT_DIR, name + '.png') });
    shots.push({ name, camera: await page.evaluate(() => window.paperGeologyLab.cameraState()) });
  }

  if (errors.length) fail('console/page errors: ' + errors.slice(0, 5).join(' | '));
  const manifest = {
    generatedAt: new Date().toISOString(),
    asset: { path: 'graybox-mvp/public/final/studies/visual-lab/paper-specimen.glb', sha256: sha, bytes: bytes.length },
    version: {
      blender: '4.2.9 LTS x86_64',
      gltfLoader: 'three@0.180.0 examples/jsm GLTFLoader (MIT)',
      three: 'vendored r180',
      script: 'scripts/blender/make-paper-specimen.py',
    },
    report,
    shots,
  };
  fs.writeFileSync(path.join(SHOT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  await browser.close();

  console.log('asset sha256:', sha, `(${bytes.length} bytes)`);
  console.log('meshes:', report.meshes, 'uvMeshes:', report.uvMeshes, 'triangles:', report.triangles);
  console.log('map color spaces:', JSON.stringify(report.maps[0]));
  console.log('uv area ratio p10/median/p90:', report.uv.p10.toExponential(2), report.uv.median.toExponential(2), report.uv.p90.toExponential(2), 'extreme:', report.uv.extreme, 'spread:', report.uv.spread?.toFixed(1));
  console.log('shots:', shots.length, 'in', SHOT_DIR);
  if (failures.length) { console.error('FAIL\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('PASS: asset bound, maps linear, UVs present, web stills captured');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
