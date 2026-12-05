import {testBrowser} from './final-browser-session.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {STUDIES} from '../public/final/config.js';
import {experienceAt,scoredLayer} from '../public/final/experience-score.js';
import {fieldBodyPose} from '../public/final/field-model.js';
const out=new URL('../../output/final/rhythm/',import.meta.url);await fs.mkdir(out,{recursive:true});
const session=await testBrowser(),browser=session.browser;
const context=await browser.newContext({viewport:{width:1440,height:960}});
const page=await context.newPage(),errors=[],checks=[],samples=[],uniform=[];let failure;
const cdp=await context.newCDPSession(page),frames=[];
cdp.on('Page.screencastFrame',frame=>{frames.push({data:frame.data,t:frame.metadata.timestamp});cdp.send('Page.screencastFrameAck',{sessionId:frame.sessionId}).catch(()=>{});});
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
const snap=()=>page.evaluate(()=>window.grayboxFinal.snapshot());
function verify(s){
 const e=experienceAt(s.exponent);assert.equal(s.performance.experience.visualExponent,e.visualExponent);assert.equal(s.performance.experience.renderedFov,e.fov);assert.equal(s.performance.experience.exposure,e.light);assert(s.performance.residentLayers<=3);
 for(const layer of s.performance.layers.filter(l=>l.visible)){
  const config=STUDIES.rhythm.scenes.find(c=>c.exponent===layer.anchor),ls=scoredLayer(layer.anchor,e);
  for(const [i,p] of layer.field.hosts.entries()){
   const base=fieldBodyPose(config.field.bodies[i],layer.anchor-s.exponent).position;
   const expected=[base[0]*e.clearX,base[1]*e.clearY,base[2]*e.depth];
   assert.deepEqual(p,expected);
  }
  assert.equal(layer.field.square.position[2],ls.coreZ??1.35);
  for(const role of ['skin','contour','notation'])if(role in layer.field.roles)assert(Math.abs(layer.field.roles[role]-ls.opacity*ls[role])<1e-12);
 }
}
async function go(target,key){await page.keyboard.down(key);try{await page.waitForFunction(t=>{const e=window.grayboxFinal.snapshot().exponent;return t===-2.2||t===.55?e===t:Math.abs(e-t)<.012;},target,{timeout:15000});}finally{await page.keyboard.up(key);}await page.waitForTimeout(800);}
async function shot(name){const s=await snap();verify(s);samples.push({name,exponent:s.exponent,score:s.performance.experience,layers:s.performance.layers.map(l=>({anchor:l.anchor,visible:l.visible,scale:l.scale})),calls:s.performance.calls,textures:s.performance.textures,geometries:s.performance.geometries});await page.screenshot({path:new URL(`${name}.png`,out).pathname});}
try{
 await page.goto((process.env.GRAYBOX_FINAL_URL||'http://127.0.0.1:4350/final/index.html')+'?study=rhythm');await page.waitForFunction(()=>window.grayboxFinal);await page.locator('#begin').click();await page.mouse.move(720,480);assert.deepEqual((await snap()).bounds,{min:-2.2,max:.55});await shot('01-open-field');
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:76,maxWidth:960,maxHeight:640,everyNthFrame:2});
 await page.keyboard.down('w');try{for(let i=0;i<110;i++){await page.waitForTimeout(80);const s=await snap();verify(s);uniform.push({exponent:s.exponent,velocity:s.velocity,pressure:s.performance.experience.pressure,rate:s.performance.experience.visualRate,event:s.performance.experience.event,phase:s.performance.experience.phase});if(s.exponent===-2.2)break;}}finally{await page.keyboard.up('w');await cdp.send('Page.stopScreencast');cdp.removeAllListeners('Page.screencastFrame');await cdp.detach();}
 assert.equal((await snap()).exponent,-2.2);await shot('03-expanded-inscription');
 for(const event of ['aperture','inscription']){const phases=new Set(uniform.filter(s=>s.event===event).map(s=>s.phase));for(const phase of ['approach','gather','cross','release','reorient'])assert(phases.has(phase));}
 const rates=uniform.map(s=>s.rate);assert(Math.min(...rates)<.75&&Math.max(...rates)>1.25);checks.push('A continuous constant-input journey passes all five phases of two distinct events; visual rate gathers/releases while navigation stays controllable.');
 for(const [e,name] of [[-1.86,'jump-02-release'],[-1.48,'jump-02-gather'],[-.85,'02-compressed-interior'],[-.45,'jump-01-cross'],[-.3,'jump-01-gather']]){
  await go(e,'s');await shot(name);const before=await snap();await page.waitForTimeout(350);const after=await snap();assert.equal(after.exponent,before.exponent);assert.equal(after.velocity,0);assert.deepEqual(after.performance.experience,before.performance.experience);
 }
 checks.push('Both transitions can stop mid-event with a stable scored composition; the same host geometry follows the scale score on return.');
 const before=await snap();await page.keyboard.down('w');await page.waitForTimeout(120);await page.keyboard.up('w');await page.waitForTimeout(700);assert((await snap()).exponent<before.exponent);await go(0,'s');await shot('01-return');
 await page.mouse.move(1260,290);await page.waitForTimeout(350);assert(Math.abs((await snap()).performance.perception.camera[0])<=.28);await page.waitForTimeout(1800);await page.locator('#about').click();assert((await page.locator('#reader-content').innerText()).includes('三个'));const paused=(await snap()).exponent;await page.keyboard.press('w');assert.equal((await snap()).exponent,paused);await page.keyboard.press('Escape');await page.waitForTimeout(150);await go(.55,'s');assert.equal((await snap()).exponent,.55);
 checks.push('Immediate reversal, finite observation, reader suspension and both interval boundaries work without a forced completion.');assert.deepEqual(errors,[]);
}catch(e){failure=e;await page.screenshot({path:new URL('failure.png',out).pathname});}
try{await session.close();}catch(e){failure??=e;}
try{
 assert(frames.length>15);
 const duration=frames.at(-1).t-frames[0].t,fps=30,stream=[];let frame=0;
 for(let i=0;i<=Math.ceil(duration*fps);i++){
  const time=frames[0].t+i/fps;while(frame+1<frames.length&&frames[frame+1].t<=time)frame++;
  stream.push(Buffer.from(frames[frame].data,'base64'));
 }
 const input=new URL('journey.mjpeg',out);await fs.writeFile(input,Buffer.concat(stream));
 const ffmpeg=process.env.FFMPEG_PATH||join(homedir(),'Library/Caches/ms-playwright/ffmpeg-1011/ffmpeg-mac');
 await promisify(execFile)(ffmpeg,['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r','30','-i',input.pathname,'-an','-r','30','-c:v','vp8','-qmin','0','-qmax','50','-crf','25','-deadline','realtime','-speed','8','-b:v','900k','-threads','1',new URL('journey.webm',out).pathname],{timeout:30000});
}catch(e){failure??=e;}
const report={status:failure?'FAIL':'PASS',checks,samples,uniform,video:{frames:frames.length,seconds:frames.length?frames.at(-1).t-frames[0].t:0,source:'actual Chrome screencast frames resampled at 30 fps using original timestamps'},errors,failure:failure?.stack??null};await fs.writeFile(new URL('result.json',out),JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,checks,samples:samples.map(s=>({name:s.name,exponent:s.exponent,calls:s.calls})),uniformSamples:uniform.length,video:report.video,errors,failure:report.failure},null,2));if(failure)process.exitCode=1;
