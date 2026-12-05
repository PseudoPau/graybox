import {testBrowser} from './final-browser-session.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {experienceAt,scoredLayer} from '../public/final/experience-score.js';
import {spatialPose} from '../public/final/spatial-model.js';
const out=new URL('../../output/final/spatial09/',import.meta.url);await fs.mkdir(out,{recursive:true});
const session=await testBrowser(),browser=session.browser,context=await browser.newContext({viewport:{width:1440,height:960}}),page=await context.newPage();
const errors=[],checks=[],journeys=[],samples=[];let failure,cleanup;
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
const snap=()=>page.evaluate(()=>window.grayboxFinal.snapshot());
function verify(s){
 const e=experienceAt(s.exponent);assert.equal(s.performance.experience.visualExponent,e.visualExponent);assert.equal(s.performance.experience.renderedFov,e.fov);assert(s.performance.residentLayers<=3);
 for(const l of s.performance.layers.filter(l=>l.visible)){
  const p=spatialPose(l.spatial.kind,{...e,...scoredLayer(l.anchor,e)});assert.deepEqual(l.spatial.pose,p);
  if(l.spatial.kind==='interior'){assert.deepEqual(l.spatial.scale,[p.squeeze,1,p.depth]);assert(l.spatial.attachments>900);}
  if(l.spatial.kind==='relations')assert.deepEqual(l.spatial.scale,[1,.65+.35*p.unroll,p.depth]);
 }
}
async function go(target,key){await page.keyboard.down(key);try{await page.waitForFunction(({t,k})=>{const e=window.grayboxFinal.snapshot().exponent;return k==='w'?e<=t:e>=t;},{t:target,k:key},{timeout:35000});}finally{await page.keyboard.up(key);}await page.waitForTimeout(850);}
async function shot(name){const s=await snap();verify(s);samples.push({name,exponent:s.exponent,calls:s.performance.calls,triangles:s.performance.triangles,geometries:s.performance.geometries,textures:s.performance.textures,layers:s.performance.layers});await page.screenshot({path:new URL(`${name}.png`,out).pathname});}
async function encode(frames,name){
 assert(frames.length>20);const seconds=frames.at(-1).t-frames[0].t,stream=[];let f=0;
 for(let i=0;i<=Math.ceil(seconds*30);i++){const t=frames[0].t+i/30;while(f+1<frames.length&&frames[f+1].t<=t)f++;stream.push(Buffer.from(frames[f].data,'base64'));}
 const input=new URL(`${name}.mjpeg`,out);await fs.writeFile(input,Buffer.concat(stream));
 await promisify(execFile)(process.env.FFMPEG_PATH||join(homedir(),'Library/Caches/ms-playwright/ffmpeg-1011/ffmpeg-mac'),['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r','30','-i',input.pathname,'-an','-r','30','-c:v','vp8','-qmin','0','-qmax','50','-crf','25','-deadline','realtime','-speed','8','-b:v','1100k','-threads','1',new URL(`${name}.webm`,out).pathname],{timeout:30000});
 await fs.unlink(input);return {frames:frames.length,seconds,source:'actual Chrome JPEG screencast; original timestamps resampled to 30 fps, not a GPU frame-rate measurement'};
}
try{
 for(const pace of ['current','12','20']){
  await page.goto(`http://127.0.0.1:4350/final/index.html?study=spatial&ui=0${pace==='current'?'':`&pace=${pace}`}`);await page.waitForFunction(()=>window.grayboxFinal);if(await page.locator('#begin').isVisible())await page.locator('#begin').click();await page.mouse.move(720,480);
  if(pace==='current')await shot('01-site');await go(.55,'s');
  const cdp=await context.newCDPSession(page),frames=[],uniform=[];
  cdp.on('Page.screencastFrame',f=>{frames.push({data:f.data,t:f.metadata.timestamp});cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});});
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:79,maxWidth:960,maxHeight:640,everyNthFrame:2});const start=Date.now();
  await page.keyboard.down('w');try{
   for(let i=0;i<430;i++){await page.waitForTimeout(80);const s=await snap();verify(s);uniform.push({exponent:s.exponent,velocity:s.velocity,event:s.performance.experience.event,phase:s.performance.experience.phase,calls:s.performance.calls,triangles:s.performance.triangles,resident:s.performance.residentLayers});if(s.exponent===-2.2)break;}
  }finally{await page.keyboard.up('w');await page.waitForTimeout(300);await cdp.send('Page.stopScreencast');cdp.removeAllListeners('Page.screencastFrame');await cdp.detach();}
  assert.equal((await snap()).exponent,-2.2);
  for(const event of ['aperture','inscription']){const phases=new Set(uniform.filter(s=>s.event===event).map(s=>s.phase));for(const phase of ['approach','gather','cross','release','reorient'])assert(phases.has(phase));}
  const seconds=(Date.now()-start-300)/1000;assert(Math.abs(seconds-(pace==='current'?2.75/.42:Number(pace)))<2);
  journeys.push({pace,seconds,uniform,video:await encode(frames,`journey-${pace}`)});console.log(`Journey ${pace}: ${seconds.toFixed(2)} seconds, ${frames.length} actual captured frames`);
  if(pace==='current'){
   await shot('03-relations');
   for(const [e,name] of [[-1.82,'event-02-release'],[-1.5,'event-02-cross'],[-.85,'02-interior'],[-.45,'event-01-cross']]){
    await go(e,'s');await shot(name);const a=await snap();await page.waitForTimeout(350);const b=await snap();assert.equal(a.exponent,b.exponent);assert.equal(b.velocity,0);assert.deepEqual(a.performance.layers,b.performance.layers);
   }
   const a=await snap();await page.keyboard.down('w');await page.waitForTimeout(120);await page.keyboard.up('w');await page.waitForTimeout(850);assert((await snap()).exponent<a.exponent);await go(0,'s');await shot('01-return');
   const before=(await snap()).exponent;await page.mouse.move(1250,250);await page.waitForTimeout(250);const moved=await snap();assert.equal(moved.exponent,before);assert(Math.abs(moved.performance.perception.camera[0])>.02&&Math.abs(moved.performance.perception.camera[0])<=.28);await page.waitForTimeout(2000);assert(Math.abs((await snap()).performance.perception.camera[0])<.01);
   await page.evaluate(()=>document.body.classList.remove('review-no-ui'));await page.locator('#about').click();assert((await page.locator('#reader-content').innerText()).includes('公式'));const paused=(await snap()).exponent;await page.keyboard.press('w');assert.equal((await snap()).exponent,paused);await page.keyboard.press('Escape');
   checks.push('Actual rendered shell compression / representation transforms match the unchanged score; stop in both events, immediate reverse, finite observation/recentering and reader suspension pass.');
  }
 }
 // A slower comparison still responds immediately to reverse / release.
 const end=(await snap()).exponent;await page.keyboard.down('s');await page.waitForTimeout(220);await page.keyboard.up('s');await page.waitForTimeout(850);assert((await snap()).exponent>end);assert.equal((await snap()).velocity,0);
 checks.push('Three complete uniform-input outer-to-inner journeys cover all five phases of both events; current / 12 / 20 pace stay bounded and respond to release / reversal.');
 // Narrow and reduced motion are functional checks, not mobile art acceptance.
 await page.setViewportSize({width:390,height:844});await page.goto('http://127.0.0.1:4350/final/index.html?study=spatial&pace=20');await page.waitForFunction(()=>window.grayboxFinal);await page.screenshot({path:new URL('narrow-entry.png',out).pathname});await page.emulateMedia({reducedMotion:'reduce'});await page.keyboard.down('w');await page.waitForTimeout(500);await page.keyboard.up('w');await page.waitForTimeout(850);const reduced=await snap();assert(reduced.exponent<0&&reduced.exponent>-.1);assert.equal(reduced.velocity,0);await page.screenshot({path:new URL('narrow-reduced.png',out).pathname});
 checks.push('Narrow 390×844 entry and reduced-motion keyboard travel render without errors; no claim of mobile artistic acceptance.');assert.deepEqual(errors,[]);
}catch(e){failure=e;try{await page.screenshot({path:new URL('failure.png',out).pathname});}catch{}}
try{cleanup=await session.close();}catch(e){failure??=e;}
const report={status:failure?'FAIL':'PASS',checks,journeys,samples,errors,cleanup,failure:failure?.stack??null};await fs.writeFile(new URL('result.json',out),JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,checks,journeys:journeys.map(j=>({pace:j.pace,seconds:j.seconds,video:j.video})),samples:samples.map(s=>({name:s.name,exponent:s.exponent,calls:s.calls,triangles:s.triangles})),errors,cleanup,failure:report.failure},null,2));if(failure)process.exitCode=1;
