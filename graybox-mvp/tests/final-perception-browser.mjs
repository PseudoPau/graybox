import {chromium} from '../../eyes/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const out=new URL('../../output/final/perception/',import.meta.url);await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const cases=[],errors=[];let failure;
try{
  for(const reduced of [false,true]){
    const context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:reduced?'reduce':'no-preference'});
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.goto(process.env.GRAYBOX_FINAL_URL||'http://127.0.0.1:4350/final/index.html');
    await page.waitForFunction(()=>window.grayboxFinal?.snapshot().performance.surface.enabled);
    await page.locator('#begin').click();await page.mouse.move(720,480);
    const snapshot=()=>page.evaluate(()=>window.grayboxFinal.snapshot());
    const original=await snapshot();assert.equal(original.exponent,0);assert.equal(original.performance.perception.media,'unused');assert.equal(original.performance.perception.panels.length,0);assert.equal(original.performance.surface.tiles.length,12);
    assert(original.performance.surface.registrationErrorPx<.001);
    if(!reduced)await page.screenshot({path:new URL('neutral.png',out).pathname});
    await page.mouse.move(1300,250);await page.waitForTimeout(350);
    const observed=await snapshot(),view=observed.performance.perception;
    assert.equal(observed.exponent,original.exponent);assert.equal(observed.velocity,0);
    assert(observed.performance.surface.registrationErrorPx>(reduced?1.5:3));assert(Math.abs(view.camera[0])<=.28);assert(Math.abs(view.camera[1])<=.18);
    if(!reduced)await page.screenshot({path:new URL('observed.png',out).pathname});
    await page.waitForTimeout(1800);const returned=await snapshot();
    assert(returned.performance.surface.registrationErrorPx<.001);assert.equal(returned.exponent,0);
    if(!reduced)await page.screenshot({path:new URL('returned.png',out).pathname});
    cases.push({reducedMotion:reduced,surfaceDepths:original.performance.surface.tiles.map(t=>t.depth),observedCamera:view.camera,observedRegistrationErrorPx:observed.performance.surface.registrationErrorPx,returnedRegistrationErrorPx:returned.performance.surface.registrationErrorPx,exponent:returned.exponent});
    await context.close();
  }
  assert(Math.abs(cases[1].observedCamera[0])<Math.abs(cases[0].observedCamera[0])*.7);
  assert.deepEqual(errors,[]);
}catch(error){failure=error;}
await browser.close();
const report={status:failure?'FAIL':'PASS',date:'2026-12-05',cases,errors,failure:failure?.stack??null};
await fs.writeFile(new URL('result.json',out),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(failure)process.exitCode=1;
