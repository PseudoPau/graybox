import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {testBrowser,bounded} from '../graybox-mvp/tests/final-browser-session.mjs';
import {construction as C,sheetPoint,connection,cameraAt,seamCenter,seamHalfWidth,bridgePoint} from '../graybox-mvp/public/final/studies/production-p01/construction.js';
const out=new URL('../docs/final/evidence/production-p01/',import.meta.url);
const assets=new URL('../graybox-mvp/public/final/studies/production-p01/evidence/',import.meta.url);
const report={date:'2026-12-07',scope:'P0.1 isolated construction/camera candidate only; technical checks are not Phase C or author art acceptance',views:[]};
for(const side of [-1,1])for(let i=0;i<=100;i++){
 const v=-.74+i/100*1.48,p=sheetPoint(side,0,0,v);
 assert.deepEqual(p,[seamCenter(v)+side*seamHalfWidth(v),v,0]);
}
let previous=Infinity;for(let i=0;i<=4000;i++){const z=cameraAt(i/1000)[2];assert(z<previous);previous=z;}
for(const upper of [false,true])for(let i=0;i<=100;i++){const t=i/100,v=upper?.43:-.46;assert.deepEqual(bridgePoint(t,0,upper),sheetPoint(-1,2,t,v));assert.deepEqual(bridgePoint(t,1,upper),sheetPoint(1,2,t,v));}
report.model={membraneToHost:'404 exact attachment edge checks PASS',frontToInteriorRim:'202 exact analytic coordinate checks PASS',camera:'4001 strictly monotone samples PASS'};
const session=await bounded(testBrowser(),'browser launch',20000),page=await session.browser.newPage({viewport:{width:1440,height:960}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
try{
 await page.goto('http://127.0.0.1:4350/final/studies/production-p01/maquette.html?ui=0',{timeout:15000});await page.waitForFunction(()=>window.p01,{timeout:15000});
 for(const [id,e] of [['B',0],['B-close',.7],['BD',1.4],['BD-enter',1.9],['D',2.55],['D-inside',2.9],['DE',3.25],['E-emerge',3.65],['E',4]].concat([['return-DE',3.25],['return-B',0]])){
   await page.evaluate(e=>p01.setPosition(e),e);await page.waitForTimeout(100);const snapshot=await page.evaluate(()=>p01.snapshot());
   assert(snapshot.opacities.every(o=>o===1));assert.equal(snapshot.renderedRimMaxError,0);
   for(const s of snapshot.samples){assert.deepEqual(s.start,s.a);assert.deepEqual(s.end,s.b);const h=s.hostA;assert(s.a.every((x,i)=>Math.abs(x-sheetPoint(h.side,h.layer,h.t,h.v)[i])<1e-12));const b=s.hostB;assert(s.b.every((x,i)=>Math.abs(x-sheetPoint(b.side,b.layer,b.t,b.v)[i])<1e-12));}
   const file=`${id}.png`;await page.screenshot({path:new URL(file,out).pathname});await fs.copyFile(new URL(file,out),new URL(file,assets));
   const {samples,...summary}=snapshot;report.views.push({id,...summary});
 }
 assert.deepEqual(report.views[0].camera,report.views[10].camera);assert.deepEqual(await fs.readFile(new URL('B.png',out)),await fs.readFile(new URL('return-B.png',out)));
 assert.deepEqual(await fs.readFile(new URL('DE.png',out)),await fs.readFile(new URL('return-DE.png',out)));
 await page.evaluate(()=>p01.setPosition(2.5));await page.keyboard.down('w');await page.waitForTimeout(550);await page.keyboard.up('w');
 const forward=await page.evaluate(()=>p01.snapshot().exponent);assert(forward>2.5);await page.waitForTimeout(180);assert.equal(await page.evaluate(()=>p01.snapshot().exponent),forward);
 await page.keyboard.down('s');await page.waitForTimeout(550);await page.keyboard.up('s');assert((await page.evaluate(()=>p01.snapshot().exponent))<forward);
 // Simultaneous opposing keys cancel; releasing one keeps the other held.
 await page.keyboard.down('w');await page.keyboard.down('s');const opposed=await page.evaluate(()=>p01.snapshot().exponent);await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>p01.snapshot().exponent),opposed);await page.keyboard.up('s');await page.waitForTimeout(180);assert((await page.evaluate(()=>p01.snapshot().exponent))>opposed);await page.keyboard.up('w');
 const before=await page.evaluate(()=>p01.snapshot());await page.mouse.move(100,140);await page.waitForTimeout(60);const observed=await page.evaluate(()=>p01.snapshot());assert.deepEqual(observed.camera,before.camera);assert.equal(observed.exponent,before.exponent);assert.notDeepEqual(observed.rotation,before.rotation);
 const wheelBefore=await page.evaluate(()=>p01.snapshot().exponent);await page.mouse.wheel(0,200);await page.waitForTimeout(750);const wheel=await page.evaluate(()=>p01.snapshot().exponent);assert(wheel>wheelBefore);await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>p01.snapshot().exponent),wheel);
 await page.evaluate(()=>p01.setPosition(4));await page.keyboard.down('w');await page.waitForTimeout(160);await page.keyboard.up('w');assert.equal(await page.evaluate(()=>p01.snapshot().exponent),4);await page.keyboard.down('s');await page.waitForTimeout(160);await page.keyboard.up('s');assert((await page.evaluate(()=>p01.snapshot().exponent))<4);
 await page.evaluate(()=>p01.setPosition(0));await page.keyboard.down('s');await page.waitForTimeout(160);await page.keyboard.up('s');assert.equal(await page.evaluate(()=>p01.snapshot().exponent),0);
 // Blurring with a held key must stop travel, even if keyup is lost.
 await page.keyboard.down('w');await page.waitForTimeout(100);await page.evaluate(()=>window.dispatchEvent(new Event('blur')));const blurred=await page.evaluate(()=>p01.snapshot().exponent);await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>p01.snapshot().exponent),blurred);await page.keyboard.up('w');
 const resources=await page.evaluate(()=>p01.snapshot());for(let i=0;i<20;i++)await page.evaluate(e=>p01.setPosition(e),i%5);const after=await page.evaluate(()=>p01.snapshot());assert.equal(resources.geometries,after.geometries);assert.equal(after.textures,0);
 report.controls='forward, release, reverse, simultaneous keys, blur, both limits, wheel settling, observation axis, exact returned pixels PASS';
 await page.keyboard.press('h');await page.setViewportSize({width:390,height:844});await page.waitForTimeout(200);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 // Pointer capture requires real input; exercise buttons with browser mouse.
 await page.evaluate(()=>p01.setPosition(2));const b=page.locator('[data-direction="1"]');await b.hover();await page.mouse.down();const touchBefore=await page.evaluate(()=>p01.snapshot().exponent);await page.waitForTimeout(250);await page.mouse.up();const touchAfter=await page.evaluate(()=>p01.snapshot().exponent);assert(touchAfter>touchBefore);
 await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>p01.snapshot().exponent),touchAfter);
 await page.keyboard.down('w');await page.waitForTimeout(150);await page.locator('#stop').click();const buttonStop=await page.evaluate(()=>p01.snapshot().exponent);await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>p01.snapshot().exponent),buttonStop);await page.keyboard.up('w');
 // A focused button must not swallow navigation keyboard input.
 await page.keyboard.down('s');await page.waitForTimeout(150);await page.keyboard.up('s');assert((await page.evaluate(()=>p01.snapshot().exponent))<buttonStop);
 await page.screenshot({path:new URL('narrow.png',out).pathname});
 await page.emulateMedia({reducedMotion:'reduce'});await page.reload();await page.waitForFunction(()=>window.p01);assert.equal(await page.evaluate(()=>p01.snapshot().exponent),0);
 // No autoplay exists under either motion preference.
 report.narrow='390×844, hold/release/stop buttons, keyboard after focused buttons, reduced-motion no-autoplay PASS';
 report.resources={geometries:after.geometries,textures:after.textures,drawCalls:after.drawCalls,triangles:after.triangles};
 if(process.env.P01_VIDEO==='1'){
  const context=await session.browser.newContext({viewport:{width:1280,height:800},recordVideo:{dir:new URL('video-work/',out).pathname,size:{width:1280,height:800}}});
  const journey=await context.newPage();journey.on('pageerror',e=>errors.push(e.message));await journey.goto('http://127.0.0.1:4350/final/studies/production-p01/maquette.html?ui=0');await journey.waitForFunction(()=>window.p01);
  const started=Date.now();await journey.keyboard.down('w');await journey.waitForFunction(()=>p01.snapshot().exponent>=2.55,{},{timeout:45000});await journey.keyboard.up('w');
  const stopped=await journey.evaluate(()=>p01.snapshot().exponent);await journey.waitForTimeout(500);assert.equal(await journey.evaluate(()=>p01.snapshot().exponent),stopped);
  await journey.keyboard.down('w');await journey.waitForFunction(()=>p01.snapshot().exponent===4,{},{timeout:25000});await journey.keyboard.up('w');await journey.waitForTimeout(500);
  await journey.keyboard.down('s');await journey.waitForFunction(()=>p01.snapshot().exponent===0,{},{timeout:45000});await journey.keyboard.up('s');
  report.journey={seconds:(Date.now()-started)/1000,stopExponent:stopped,returnedExponent:await journey.evaluate(()=>p01.snapshot().exponent),input:'real W / release / W / release / S / release; no position setter or runtime autoplay'};
  const video=journey.video();await journey.close();await context.close();await video.saveAs(new URL('forward-return.webm',out).pathname);await video.saveAs(new URL('forward-return.webm',assets).pathname);await fs.rm(new URL('video-work/',out),{recursive:true,force:true});
 }
 if(process.env.P01_REVIEW==='1'){
  await page.goto('http://127.0.0.1:4350/final/studies/production-p01/index.html',{timeout:15000});await page.evaluate(()=>document.querySelectorAll('img').forEach(i=>i.loading='eager'));await bounded(page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode()))),'review images',20000);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.setViewportSize({width:1440,height:960});await page.screenshot({path:new URL('review.png',out).pathname,fullPage:true});await page.locator('#drawing-image').screenshot({path:new URL('construction-render.png',out).pathname});report.review='images/layout PASS';
 }
 assert.deepEqual(errors,[]);report.status='PASS';
}catch(e){report.status='FAIL';report.failure=e.stack;}
report.errors=errors;report.cleanup=await session.close();await fs.writeFile(new URL('check.json',out),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,model:report.model,views:report.views.map(v=>v.id),controls:report.controls,resources:report.resources,review:report.review,failure:report.failure,errors}));if(report.status!=='PASS')process.exitCode=1;
