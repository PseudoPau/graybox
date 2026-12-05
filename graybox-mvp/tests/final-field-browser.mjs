import {chromium} from '../../eyes/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {STUDIES} from '../public/final/config.js';
import {fieldBodyPose,fieldDetails} from '../public/final/field-model.js';
const out=new URL('../../output/final/field/',import.meta.url);await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:960}}),errors=[],checks=[],samples=[];let failure;
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
const snap=()=>page.evaluate(()=>window.grayboxFinal.snapshot());
async function go(target,key){await page.keyboard.down(key);try{await page.waitForFunction(t=>Math.abs(window.grayboxFinal.snapshot().exponent-t)<.018,target,{timeout:10000});}finally{await page.keyboard.up(key);}await page.waitForTimeout(900);}
async function shot(name){
 const s=await snap();assert(s.performance.residentLayers===2);
 const visible=[];
 for(const layer of s.performance.layers){
  const c=STUDIES.field.scenes.find(c=>c.exponent===layer.anchor),f=layer.field;
  assert.equal(f.details,fieldDetails(c.field,c.seed).length);
  for(const [i,p] of f.hosts.entries())if(layer.visible)assert.deepEqual(p,fieldBodyPose(c.field.bodies[i],layer.anchor-s.exponent).position);
  assert.deepEqual(f.square.position,[0,0,1.35]);assert.equal(f.square.size[0],f.square.size[1]);
  if(layer.visible&&f.square.opacity>.45){
   const p=f.square.screen,cx=p.reduce((a,p)=>a+p[0],0)/4,cy=p.reduce((a,p)=>a+p[1],0)/4;
   assert(Math.hypot(cx-720,cy-480)<.5);
   const width=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]),height=Math.hypot(p[2][0]-p[1][0],p[2][1]-p[1][1]);
   assert(Math.abs(width-height)<.001);if(width>6)visible.push({anchor:layer.anchor,width});
  }
 }
 assert(visible.length>0,`no visible central square at ${s.exponent}`);
 samples.push({name,exponent:s.exponent,squares:visible,calls:s.performance.calls,geometries:s.performance.geometries});
 await page.screenshot({path:new URL(`${name}.png`,out).pathname});
}
try{
 await page.goto((process.env.GRAYBOX_FINAL_URL||'http://127.0.0.1:4350/final/index.html')+'?study=field');await page.waitForFunction(()=>window.grayboxFinal);await page.locator('#begin').click();await page.mouse.move(720,480);
 assert.equal((await snap()).study,'field');assert.deepEqual((await snap()).bounds,{min:-1,max:.55});await shot('01-suspended-field');
 for(const e of [-.3,-.6,-1]){await go(e,'w');await shot(e===-1?'02-material-cut':`transition-${e}`);}
 assert.equal((await snap()).exponent,-1);assert((await page.locator('#boundary').innerText()).includes('场景 02'));checks.push('Two scenes and fractional transitions retain a central projected square; its size changes with exponent and authored scene proportions.');
 await page.mouse.move(1250,300);await page.waitForTimeout(350);const observed=await snap();assert.equal(observed.exponent,-1);assert(Math.abs(observed.performance.perception.camera[0])>0);await page.screenshot({path:new URL('observed.png',out).pathname});await page.waitForTimeout(1800);await shot('02-recentered');
 checks.push('Finite observation leaves navigation fixed, then recenters.');
 await page.locator('#about').click();assert((await page.locator('#reader-content').innerText()).includes('两个'));const at=(await snap()).exponent;await page.keyboard.press('s');assert.equal((await snap()).exponent,at);await page.keyboard.press('Escape');await page.waitForTimeout(150);
 await go(0,'s');await page.waitForTimeout(1000);await shot('01-return');
 await go(.55,'s');await shot('01-outside');assert.equal((await snap()).exponent,.55);checks.push('Reading suspends travel, both study limits permit reverse, and the authored field reconstructs after return.');
 assert.deepEqual(errors,[]);
}catch(e){failure=e;await page.screenshot({path:new URL('failure.png',out).pathname});}
await browser.close();const report={status:failure?'FAIL':'PASS',checks,samples,errors,failure:failure?.stack??null};await fs.writeFile(new URL('result.json',out),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(failure)process.exitCode=1;
