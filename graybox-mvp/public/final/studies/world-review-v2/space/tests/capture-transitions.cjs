// D082 — boundary transition evidence: +6↔+7 cloud wipe, +3↔+2 paper wipe,
// and the baseline seam scales that the variant does NOT change.
const fs = require('node:fs');
const path = require('node:path');
const { requirePlaywright, resolveBrowser } = require('../../../../../../tests/browser.cjs');

const REPO = path.resolve(__dirname, '../../../../../../..');
const OUT = process.env.D082_OUT || path.join(REPO, 'docs/final/evidence/d082/dsh/transitions');
const BASE_URL = process.env.D082_BASE || 'http://127.0.0.1:4372/final/studies/world-review-v2/world.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const seq = (a, b, st) => { const r = []; for (let s = a; s >= b - 1e-6; s -= st) r.push(+s.toFixed(3)); return r; };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const pw = requirePlaywright();
  const browser = await pw.chromium.launch({ executablePath: resolveBrowser(), headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const diffPage = await browser.newPage(); await diffPage.goto('about:blank');
  const diff = async (a, b) => diffPage.evaluate(async ([a, b]) => {
    const load = (d) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = 'data:image/png;base64,' + d; });
    const [i0, i1] = await Promise.all([load(a), load(b)]);
    const c = document.createElement('canvas'); c.width = i0.width; c.height = i0.height;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(i0, 0, 0); const d0 = x.getImageData(0, 0, c.width, c.height).data;
    x.clearRect(0, 0, c.width, c.height); x.drawImage(i1, 0, 0); const d1 = x.getImageData(0, 0, c.width, c.height).data;
    let sum = 0, n = 0;
    for (let k = 0; k < d0.length; k += 4) {
      const v = Math.abs(d0[k] - d1[k]) + Math.abs(d0[k + 1] - d1[k + 1]) + Math.abs(d0[k + 2] - d1[k + 2]);
      sum += v; if (v > 12) n++;
    }
    return { mad: +(sum / (d0.length / 4)).toFixed(2), pct: +(100 * n / (d0.length / 4)).toFixed(1) };
  }, [fs.readFileSync(a).toString('base64'), fs.readFileSync(b).toString('base64')]);

  const scan = async (tag) => {
    const out = [];
    for (const [name, scales] of [
      ['A-plus6-to-plus7', seq(7.1, 6.3, 0.05)],
      ['B-plus3-to-plus2', seq(3.0, 2.2, 0.05)],
      ['S02-black-square', seq(0.2, -1.6, 0.1)],
      ['S04-minus5', seq(-4.8, -6.0, 0.1)],
    ]) {
      const rows = [], files = [];
      for (const s of scales) {
        await page.evaluate((v) => { window.world.setPosition(v); window.world.setTime(3); }, -s / 1.5);
        await sleep(250);
        const f = path.join(OUT, `${tag}-${name}-${String(s).replace('.', '_').replace('-', 'm')}.jpg`);
        await page.screenshot({ path: f, type: 'jpeg', quality: 84 });
        files.push([s, f]);
      }
      for (let i = 1; i < files.length; i++) {
        const d = await diff(files[i - 1][1], files[i][1]);
        rows.push({ from: files[i - 1][0], to: files[i][0], ...d });
      }
      out.push({ segment: name, top: rows.sort((a, b) => b.mad - a.mad).slice(0, 6) });
    }
    return out;
  };

  const result = { generatedAt: new Date().toISOString(), boundary: { upper: 6.7, lower: 2.55 }, runs: {} };
  for (const [tag, query] of [['baseline', ''], ['variant', '&variant=d082-space']]) {
    await page.goto(BASE_URL + '?ui=0&debug=1' + query, { waitUntil: 'networkidle', timeout: 120000 });
    await page.waitForFunction((v) => !!window.world && (v ? !!window.grayboxD082 : !!window.grayboxV2Debug), tag === 'variant', { timeout: 120000 });
    await sleep(1500);
    await page.evaluate(() => { window.world.freezeMotion(true); window.world.setTime(3); });
    result.runs[tag] = await scan(tag);
    if (tag === 'variant') {
      for (const s of [6.8, 6.7, 6.6, 2.6, 2.55, 2.5]) {
        await page.evaluate((v) => { window.world.setPosition(v); window.world.setTime(3); }, -s / 1.5);
        await sleep(250);
        await page.screenshot({ path: path.join(OUT, `variant-boundary-${String(s).replace('.', '_')}.jpg`), type: 'jpeg', quality: 86 });
      }
    }
  }
  fs.writeFileSync(path.join(OUT, 'transition-scan.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result.runs, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
