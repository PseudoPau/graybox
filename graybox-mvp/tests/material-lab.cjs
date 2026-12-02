const {chromium}=require('./browser.cjs').requirePlaywright();
const {resolveBrowser}=require('./browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const BASE=process.env.GRAYBOX_BASE_URL||'http://127.0.0.1:4320';
const OUT=path.resolve(process.env.GRAYBOX_EVIDENCE_DIR||path.join(__dirname,'../output/material-lab'));
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
  const browser=await chromium.launch({headless:process.env.GRAYBOX_HEADED!=='1',executablePath:resolveBrowser()});
  const checks=[],errors=[],failures=[],network=[],measurements=[];
  let failure;
  const context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'no-preference'});
  const page=await context.newPage();page.setDefaultTimeout(20000);
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failures.push(r.url()));
  page.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url());});
  page.on('request',r=>network.push(r.url()));
  const ready=()=>page.waitForFunction(()=>!!window.__materialLab);
  const snapshot=()=>page.evaluate(()=>window.__materialLab.snapshot());
  const matter=()=>page.evaluate(()=>window.__materialLab.matter());
  const pose=()=>page.evaluate(()=>window.__materialLab.pose());
  const samePose=(a,b)=>{for(const key of ['camera','target'])for(let i=0;i<3;i++)assert(Math.abs(a[key][i]-b[key][i])<1e-9,'Reader must preserve pose within floating-point precision');};
  const shot=name=>page.screenshot({path:path.join(OUT,name+'.png'),fullPage:true});
  const reset=async()=>{const details=page.locator('details');if(!await details.evaluate(el=>el.open))await page.locator('summary').click();await page.locator('#reset').click();await page.locator('summary').click();};
  try{
    for(const variant of ['a','b']){
      await page.goto(BASE+'/genesis-lab/index.html?workbench=1&variant='+variant);await ready();
      await reset();await page.waitForTimeout(500);
      assert.equal(await page.locator('#nodes button').count(),8);assert.equal((await matter()).length,120);
      await shot('study-'+variant+'-whole');const original=await matter();
      await page.locator('#eye').fill('65');assert.deepEqual(await matter(),original);
      assert.equal((await snapshot()).seq,1);assert.match(await page.locator('#history').textContent(),/#1.*eye = 65/);
      await shot('study-'+variant+'-observer');
      await page.locator('#world').fill('75');assert.notDeepEqual(await matter(),original);
      assert.equal((await snapshot()).eye,65);const clustered=await matter();
      await shot('study-'+variant+'-world');
      await reset();
      const wholePose=await pose();await page.locator('#nodes button').nth(6).click();
      assert.notDeepEqual(await pose(),wholePose);await shot('study-'+variant+'-surface');
      await page.locator('#nodes button').nth(7).click();await shot('study-'+variant+'-material');
      for(let i=0;i<8;i++){await page.locator('#nodes button').nth(i).click();assert.equal((await snapshot()).node,i);}
      assert.deepEqual(await matter(),original);
      checks.push(variant+': 120 stable cells; observer/world separation; immediate ordered event; eight direct nodes; actual close camera');
      await page.locator('#travel').fill('0.6');const before=await pose(),beforeState=await snapshot();
      await page.locator('#read').click();await page.locator('#reader').waitFor({state:'visible'});assert(await page.locator('#reader').isVisible());
      assert((await page.locator('#reader-body').innerText()).length>1600);
      assert.equal(await page.locator('#reader-body h2').count(),5);await shot('study-'+variant+'-reading');
      await page.keyboard.press('Escape');samePose(await pose(),before);assert.deepEqual(await snapshot(),beforeState);
      await page.reload();await ready();assert.deepEqual(await snapshot(),beforeState);
      await page.locator('#tick').click();assert.notDeepEqual(await matter(),original);
      checks.push(variant+': full pinned author text; close preserves camera/state; localStorage restore; time changes matter');
      await page.locator('#compare').click();await ready();assert.equal(await page.evaluate(()=>window.__materialLab.variant),variant==='a'?'b':'a');
      assert.equal((await snapshot()).t,1);checks.push(variant+': comparison preserves the exact shared experimental state');
      await page.goto(BASE+'/genesis-lab/index.html?workbench=1&variant='+variant);await ready();await reset();
      await page.waitForTimeout(1000);await page.evaluate(()=>window.__materialLab.measureStart());const start=Date.now();await page.waitForTimeout(30000);
      const stats=await page.evaluate(()=>window.__materialLab.stats());
      const frames=stats.frames.sort((a,b)=>a-b);
      measurements.push({variant,mode:process.env.GRAYBOX_HEADED==='1'?'headed':'headless',durationMs:Date.now()-start,samples:frames.length,p50Ms:frames[Math.floor(frames.length*.5)],p95Ms:frames[Math.floor(frames.length*.95)],drawCalls:stats.drawCalls,webgl:stats.webgl,viewport:{width:1440,height:960},devicePixelRatio:await page.evaluate(()=>devicePixelRatio)});
      await page.setViewportSize({width:390,height:844});await page.waitForTimeout(300);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await shot('study-'+variant+'-mobile');
      await page.locator('#read').click();await page.locator('#reader').waitFor({state:'visible'});assert(await page.locator('#reader').isVisible());
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await shot('study-'+variant+'-mobile-reading');
      await page.keyboard.press('Escape');await page.setViewportSize({width:1440,height:960});
      checks.push(variant+': narrow viewport and complete reader fit; measured 30-second frame interval sample (not device qualification)');
    }
    assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
    assert(network.every(url=>new URL(url).origin===new URL(BASE).origin));
    assert(!network.some(url=>new URL(url).pathname.startsWith('/api/')));
    checks.push('No page errors, failed resources, third-party network requests or model/project API calls');
  }catch(e){failure=e;await shot('material-lab-failure').catch(()=>{});}
  finally{
    const result={status:failure?'FAIL':'PASS',checks,passed:checks.length,measurements,errors,failures,browser:browser.version(),at:new Date().toISOString(),failure:failure?.stack||null};
    fs.writeFileSync(path.join(OUT,'material-lab-result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));await browser.close();
  }
  if(failure)throw failure;
})().catch(e=>{console.error(e);process.exitCode=1});
