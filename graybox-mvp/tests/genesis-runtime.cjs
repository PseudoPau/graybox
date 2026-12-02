// GBG-101: real-browser acceptance of the preserved scale probe and Observer Lab.
// Uses existing read-only debug APIs for assertions; all mutations use the UI.
const {chromium} = require('./browser.cjs').requirePlaywright();
const {resolveBrowser} = require('./browser.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const BASE = process.env.GRAYBOX_BASE_URL || 'http://127.0.0.1:4320';
const OUTPUT = path.resolve(process.env.GRAYBOX_EVIDENCE_DIR || path.join(__dirname, '../output/genesis-runtime'));
fs.mkdirSync(OUTPUT, {recursive:true});

(async () => {
  const browser = await chromium.launch({headless:true, executablePath:resolveBrowser()});
  const context = await browser.newContext({viewport:{width:1440,height:960}, reducedMotion:'no-preference'});
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const checks = [], errors = [], requests = [], httpErrors = [], apiRequests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', r => requests.push({url:r.url(),error:r.failure()?.errorText}));
  page.on('response', r => {if(r.status() >= 400) httpErrors.push({url:r.url(),status:r.status()});});
  page.on('request', r => {if(new URL(r.url()).pathname.startsWith('/api/')) apiRequests.push(r.url());});
  const shot = name => page.screenshot({path:path.join(OUTPUT, name+'.png'),fullPage:true});
  const scale = () => page.evaluate(() => document.getElementById('graybox-scale-probe').grayboxScaleProbe.getState());
  const snapshot = () => page.evaluate(() => window.__probe.snapshot());
  const matter = () => page.evaluate(() => window.__probe.matter());
  // Playwright fill on a range already emits input and change, once each.
  const slider = (selector, value) => page.locator(selector).fill(String(value));
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1);
  const result = {base:BASE,viewport:{width:1440,height:960},browser:browser.version(),checks,observations:{}};
  let failure;
  try {
    await page.goto(BASE+'/scale-probe/index.html');
    await page.waitForFunction(() => !!document.getElementById('graybox-scale-probe').grayboxScaleProbe);
    assert.equal((await scale()).layer,'object');
    await shot('scale-object');
    const stages = [[-3.2,'deep'],[-2,'unit'],[-1,'mark'],[0,'object'],[1,'group'],[2.4,'outside']];
    for (const [value,layer] of stages) {
      await slider('#gp-scale-range', value);
      assert.equal((await scale()).layer, layer);
      if(layer==='unit'||layer==='outside') await shot('scale-'+layer);
    }
    checks.push('Scale: all six geometric stages reached through the slider (not eight Genesis scenes)');
    const beforeRead = await scale();
    await page.locator('[data-action=read]').click();
    assert(await page.locator('.gp-reader').isVisible());
    assert(await page.locator('#gp-scale-range').isDisabled());
    assert.equal(await page.locator('[data-reader-body] p').count(),2);
    await shot('scale-reader');
    await page.keyboard.press('Escape');
    assert.deepEqual(await scale(),beforeRead);
    checks.push('Scale: reading pauses flight, disables navigation and Escape preserves the exact position');
    await slider('#gp-scale-range',0);
    await page.locator('[data-hold=in]').focus();
    await page.keyboard.down('w');
    await page.waitForFunction(() => document.getElementById('graybox-scale-probe').grayboxScaleProbe.getState().exponent < -.05);
    await page.keyboard.up('w');
    await page.locator('[data-action=pause]').click();
    assert.equal((await scale()).velocity,0);
    const button = page.locator('[data-hold=out]');
    const box = await button.boundingBox();
    const beforeOut = (await scale()).exponent;
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();
    await page.waitForFunction(e => document.getElementById('graybox-scale-probe').grayboxScaleProbe.getState().exponent > e+.05,beforeOut);
    await page.mouse.up();
    await page.locator('[data-action=pause]').click();
    checks.push('Scale: real keyboard approach and pointer-held reverse change scale; pause stops velocity');
    await page.locator('[data-action=home]').click();
    await page.waitForFunction(() => {const s=document.getElementById('graybox-scale-probe').grayboxScaleProbe.getState();return s.auto===null && s.exponent===0;});
    await page.locator('[data-action=tour]').click();
    await page.waitForFunction(() => document.getElementById('graybox-scale-probe').grayboxScaleProbe.getState().layer==='unit');
    await page.locator('[data-action=pause]').click();
    const paused = await scale();
    await page.waitForTimeout(200);
    assert.deepEqual(await scale(),paused);
    await page.locator('[data-action=tour]').click();
    await page.waitForFunction(() => {const s=document.getElementById('graybox-scale-probe').grayboxScaleProbe.getState();return s.auto===null && s.exponent===0;},null,{timeout:60000});
    checks.push('Scale: home returns to 1; full tour pauses, resumes and finishes at the original scale');
    await page.setViewportSize({width:390,height:844});
    assert(await fits());
    await page.locator('[data-action=read]').click();
    assert(await fits());
    await shot('scale-mobile-reader');
    await page.keyboard.press('Escape');
    await shot('scale-mobile');
    checks.push('Scale: mobile scene and reader fit 390×844');

    await page.setViewportSize({width:1440,height:960});
    await page.goto(BASE+'/genesis-probe/index.html');
    await page.waitForFunction(() => !!window.__probe);
    const initial = await snapshot();
    assert.equal(initial.node,5);assert.equal(initial.seq,0);assert.equal((await matter()).length,120);
    await shot('observer-initial');
    const initialMatter = await matter();
    await slider('#eye',65);
    assert.deepEqual(await matter(),initialMatter);
    const visible = initialMatter.filter(p => p.rank >= 65).length;
    assert((await page.locator('#facts').innerText()).includes('可见 '+visible));
    result.observations.threshold = {visible,storedEvents:(await snapshot()).events,displayedHistory:await page.locator('#history').innerText()};
    await shot('observer-threshold');
    await slider('#world',75);
    assert.notDeepEqual(await matter(),initialMatter);
    assert.equal((await snapshot()).eye,65);
    await shot('observer-world');
    checks.push('Observer: threshold changes visible set without moving matter; world parameter changes matter independently');
    const worldMatter = await matter();
    await page.locator('#lens').click();
    assert.equal(await page.locator('#lens').getAttribute('aria-pressed'),'true');
    assert.deepEqual(await matter(),worldMatter);
    await shot('observer-lens');
    for(let i=0;i<8;i++) {
      await page.locator('#nodes button').nth(i).click();
      assert.equal((await snapshot()).node,i);
      assert.deepEqual(await matter(),worldMatter);
    }
    await page.locator('#step').click();
    assert.equal((await snapshot()).t,1);
    assert.notDeepEqual(await matter(),worldMatter);
    const saved = await snapshot();
    result.observations.beforeReload = saved;
    assert.deepEqual(saved.events.map(e => e.id),Array.from({length:12},(_,i) => i+1));
    await page.reload();
    assert.deepEqual(await snapshot(),saved);
    checks.push('Observer: lens preserves matter; all eight placeholder nodes freely selectable; time step moves matter; 12 ordered events and state survive real localStorage reload');
    await page.setViewportSize({width:390,height:844});
    assert(await fits());
    await shot('observer-mobile');
    for(let i=0;i<85;i++) await page.locator('#step').click();
    const capped = await snapshot();
    assert.equal(capped.events.length,80);assert.equal(capped.seq,97);
    assert.equal(capped.events[0].id,18);
    await page.locator('#reset').click();
    assert.deepEqual(await snapshot(),initial);
    await page.reload();
    assert.deepEqual(await snapshot(),initial);
    checks.push('Observer: mobile fits; event retention is capped at 80 (not an archival ledger); local reset persists');
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);assert.deepEqual(httpErrors,[]);assert.deepEqual(apiRequests,[]);
    checks.push('Both probes: no runtime errors, failed resources, HTTP errors or /api/ calls');
  } catch(e) {
    failure=e;
    await shot('probe-failure').catch(()=>{});
  } finally {
    Object.assign(result,{status:failure?'FAIL':'PASS',passed:checks.length,errors,requests,httpErrors,apiRequests,at:new Date().toISOString(),failure:failure?.stack||null});
    fs.writeFileSync(path.join(OUTPUT,'genesis-runtime-result.json'),JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify(result,null,2));
    await browser.close();
  }
  if(failure) throw failure;
})().catch(e => {console.error(e);process.exitCode=1;});
