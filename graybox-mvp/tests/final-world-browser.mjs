import {chromium} from '../../eyes/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {STUDIES} from '../public/final/config.js';
import {suprematistRecords,suprematistPose} from '../public/final/suprematist-model.js';
const base=process.env.GRAYBOX_FINAL_URL||'http://127.0.0.1:4350';
const out=new URL('../../output/final/world/',import.meta.url);await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:960}}),page=await context.newPage();
const errors=[],checks=[],samples=[];let failure;
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
const snapshot=()=>page.evaluate(()=>window.grayboxFinal.snapshot());
async function shot(name){
  await page.screenshot({path:new URL(`${name}.png`,out).pathname});const s=await snapshot();assert(s.performance.residentLayers<=7);
  for(const layer of s.performance.layers.filter(l=>l.visible&&l.composition)){
    const config=STUDIES.world.scenes.find(c=>c.exponent===layer.anchor),records=suprematistRecords(config.suprematist,config.seed);
    assert.equal(layer.composition.count,records.length);
    for(const [i,actual] of layer.composition.poses.entries()){
      const p=suprematistPose(records[i],layer.anchor-s.exponent);
      assert.deepEqual(actual.position,[p.x,p.y,p.z]);assert.deepEqual(actual.rotation,[0,p.tilt,p.rotation]);
    }
  }
  samples.push({name,exponent:s.exponent,resident:s.performance.residentLayers,geometries:s.performance.geometries,textures:s.performance.textures,calls:s.performance.calls,triangles:s.performance.triangles,layers:s.performance.layers.map(l=>l.anchor),compositions:s.performance.layers.filter(l=>l.visible&&l.composition).map(l=>({anchor:l.anchor,family:l.composition.family,count:l.composition.count}))});
}
async function go(target,key){await page.keyboard.down(key);try{await page.waitForFunction(t=>{const s=window.grayboxFinal.snapshot();return Math.abs(t)===9?s.exponent===t:Math.abs(s.exponent-t)<.045;},target,{timeout:45000});}finally{await page.keyboard.up(key);}await page.waitForTimeout(700);}
try{
  await page.goto(base);await page.waitForFunction(()=>window.grayboxFinal);assert(page.url().endsWith('/final/index.html'));await page.locator('#begin').click();await page.mouse.move(720,480);
  assert.equal((await snapshot()).study,'world');assert.deepEqual((await snapshot()).bounds,{min:-9,max:9});await shot('00-entry');
  checks.push('Default entry remains the black square, with a read-only +9 to -9 scale axis.');
  for(const anchor of [3,6,9]){await go(anchor,'s');await shot(`outer-${anchor}`);}
  let s=await snapshot();assert.equal(s.exponent,9);assert.equal(s.velocity,0);assert((await page.locator('#boundary').innerText()).includes('已知世界'));const outer=s.performance.layers.find(l=>l.anchor===9);assert(outer.visible);checks.push('Outward travel reaches terrain, megastructure and sparse macro boundary, stops and permits reversal.');
  for(const anchor of [6,3,0,-3,-6,-9]){await go(anchor,'w');await shot(`inward-${anchor}`);}
  s=await snapshot();assert.equal(s.exponent,-9);assert.equal(s.velocity,0);assert(await page.locator('#board-entry').isVisible());assert(s.performance.board.visible);
  await page.locator('#board-entry').click();assert(await page.locator('#reader').isVisible());assert((await page.locator('#reader-title').innerText()).includes('留言处'));assert(await page.locator('.board-form button').isDisabled());assert((await page.locator('#reader-content').innerText()).includes('没有模拟'));
  await page.keyboard.down('s');await page.mouse.wheel(0,-500);await page.waitForTimeout(300);await page.keyboard.up('s');assert.equal((await snapshot()).exponent,-9);await shot('ledger-reading');await page.keyboard.press('Escape');await page.waitForTimeout(150);
  checks.push('Named physical ledger stops at reading distance; reading pauses travel, exit resumes; disconnected public service is disclosed and submission is disabled.');
  for(const anchor of [-6,-3,0,3,6,9])await go(anchor,'s');
  assert.deepEqual((await snapshot()).performance.layers.find(l=>l.anchor===9),outer);await shot('outer-return');
  checks.push('A complete inward/outward journey reconstructs the same macro layer and PCG poses; actual mesh transforms match the seed/scale model at every sample, with at most seven resident layers.');
  await go(0,'w');await page.locator('#about').click();assert((await page.locator('#reader-content').innerText()).includes('Stage 02'));await page.keyboard.press('Escape');await page.waitForTimeout(150);
  checks.push('About accurately identifies the full-axis development build and unfinished public messaging.');
  assert.deepEqual(errors,[]);
}catch(error){failure=error;await page.screenshot({path:new URL('failure.png',out).pathname});}
await context.close();await browser.close();const report={status:failure?'FAIL':'PASS',date:'2026-12-05',checks,samples,errors,failure:failure?.stack??null};await fs.writeFile(new URL('result.json',out),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(failure)process.exitCode=1;
