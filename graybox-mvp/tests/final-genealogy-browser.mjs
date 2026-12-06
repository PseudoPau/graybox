import {testBrowser} from './final-browser-session.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {GENEALOGY_LAYERS} from '../public/final/genealogy-config.js';
import {genealogyAt,genealogyLayer,sectionPoint,carrierPoint} from '../public/final/genealogy-model.js';
const base=process.env.GRAYBOX_FINAL_URL||'http://127.0.0.1:4352';
const out=new URL('../../output/final/genealogy10/',import.meta.url);await fs.mkdir(out,{recursive:true});
const session=await testBrowser(),context=await session.browser.newContext({viewport:{width:1440,height:960}}),page=await context.newPage();
const errors=[],samples=[],uniform=[],frames=[],checks=[];let failure,cleanup,cdp;
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
const snap=()=>page.evaluate(()=>window.grayboxFinal.snapshot());
function verify(s){const score=genealogyAt(s.exponent);assert.equal(s.performance.experience.visualCoordinate,score.visualCoordinate);assert(s.performance.residentLayers<=4);
 for(const l of s.performance.layers){const config=GENEALOGY_LAYERS.find(c=>c.exponent===l.anchor);assert.equal(l.scale,genealogyLayer(config,s.exponent,score).scale);if(!l.visible)continue;
  if(l.genealogy.sectionSample){const expected=sectionPoint(0,-6,-14,-16,score.sectioning);for(let i=0;i<3;i++)assert(Math.abs(l.genealogy.sectionSample[i]-expected[i])<2e-6);}
  for(const [i,c] of (l.genealogy.generated??[]).entries()){assert.deepEqual(c.center,carrierPoint(-14+i*1.8));assert.equal(c.scale,.08+score.extraction*1.25);}
 }
}
async function go(target,key){await page.keyboard.down(key);try{await page.waitForFunction(({t,k})=>{const e=window.grayboxFinal.snapshot().exponent;return k==='w'?e<=t:e>=t;},{t:target,k:key},{timeout:45000});}finally{await page.keyboard.up(key);}await page.waitForTimeout(750);}
async function shot(name){const s=await snap();verify(s);samples.push({name,exponent:s.exponent,calls:s.performance.calls,triangles:s.performance.triangles,geometries:s.performance.geometries,textures:s.performance.textures,resident:s.performance.residentLayers,layers:s.performance.layers});await page.screenshot({path:new URL(`${name}.png`,out).pathname});}
async function encode(data,name){assert(data.length>12);const duration=data.at(-1).t-data[0].t,stream=[];let f=0;for(let i=0;i<=Math.ceil(duration*30);i++){const t=data[0].t+i/30;while(f+1<data.length&&data[f+1].t<=t)f++;stream.push(Buffer.from(data[f].data,'base64'));}const input=new URL(name+'.mjpeg',out);await fs.writeFile(input,Buffer.concat(stream));await promisify(execFile)(process.env.FFMPEG_PATH||join(homedir(),'Library/Caches/ms-playwright/ffmpeg-1011/ffmpeg-mac'),['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r','30','-i',input.pathname,'-an','-r','30','-c:v','vp8','-qmin','0','-qmax','50','-crf','25','-deadline','realtime','-speed','8','-b:v','1100k','-threads','1',new URL(name+'.webm',out).pathname],{timeout:45000});await fs.unlink(input);return {name,frames:data.length,seconds:duration,source:'actual continuous Chrome screencast, resampled at 30fps using original timestamps'};}
let videos=[];
try{
 await page.goto(base+'/final/index.html?ui=0');await page.waitForFunction(()=>window.grayboxFinal);await page.locator('#begin').click();await page.mouse.move(720,480);assert.equal((await snap()).study,'genealogy');await shot('04-black-object');await go(9,'s');await shot('01-extent');const initial=(await snap()).performance.layers.find(l=>l.anchor===9).genealogy;
 cdp=await context.newCDPSession(page);cdp.on('Page.screencastFrame',f=>{frames.push({data:f.data,t:f.metadata.timestamp});cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});});await cdp.send('Page.startScreencast',{format:'jpeg',quality:77,maxWidth:960,maxHeight:640,everyNthFrame:2});
 await page.keyboard.down('w');try{for(let i=0;i<620;i++){await page.waitForTimeout(80);const s=await snap();verify(s);uniform.push({t:Date.now()/1000,exponent:s.exponent,event:s.performance.experience.event,phase:s.performance.experience.phase,calls:s.performance.calls,triangles:s.performance.triangles,resident:s.performance.residentLayers,board:s.performance.board.visible});if(s.exponent===-9)break;}}finally{await page.keyboard.up('w');await page.waitForTimeout(300);await cdp.send('Page.stopScreencast');cdp.removeAllListeners('Page.screencastFrame');await cdp.detach();cdp=null;}
 assert.equal((await snap()).exponent,-9);await shot('07-human-ledger');
 const visited=new Set(uniform.map(s=>Math.round(s.exponent)));assert.equal(visited.size,19);
 for(const event of ['material-disclosure','structure-extraction']){const phases=new Set(uniform.filter(s=>s.event===event).map(s=>s.phase));for(const p of ['approach','gather','cross','release','reorient'])assert(phases.has(p));}
 assert(uniform.some(s=>s.exponent>-8&&s.exponent< -7&&s.board));
 videos.push(await encode(frames,'full-journey'));
 for(const [name,start,end] of [['object-to-matter',0,-3.05],['matter-to-rules',-3.05,-6.2]]){const a=uniform.find(s=>s.exponent<=start).t,b=uniform.find(s=>s.exponent<=end).t;videos.push({...await encode(frames.filter(f=>f.t>=a&&f.t<=b),name),range:[start,end],source:'standalone chronological excerpt from the same uninterrupted full journey, no transition effects'});}
 console.log('Full journey / two focused clips encoded',videos.map(v=>({name:v.name,seconds:v.seconds,frames:v.frames})));
 checks.push('Default entry and complete +9 → −9 uniform-input journey: all 19 states, five phases of both key events, early physical ledger, bounded residency and actual geometry transforms.');
 await page.evaluate(()=>document.body.classList.remove('review-no-ui'));await page.locator('#board-entry').click();await page.waitForFunction(()=>!document.querySelector('[name=signature]').disabled);const paused=(await snap()).exponent;await page.locator('[name=message]').focus();await page.keyboard.type('w');assert.equal((await snap()).exponent,paused);await page.locator('[name=message]').fill('');await page.keyboard.press('Escape');await page.waitForTimeout(150);await page.evaluate(()=>document.body.classList.add('review-no-ui'));
 for(const [e,name] of [[-8,'ledger-anticipation'],[-6,'06-rules'],[-4.5,'structure-extraction'],[-3,'05-matter'],[-2.85,'imprint-merge'],[-1.5,'material-disclosure'],[0,'04-object-return'],[3,'03-terrain'],[6,'02-organization'],[9,'01-extent-return']]){
  await go(e,'s');await shot(name);const a=await snap();await page.waitForTimeout(300);const b=await snap();assert.equal(b.exponent,a.exponent);assert.equal(b.velocity,0);assert.deepEqual(b.performance.layers,a.performance.layers);
 }
 assert.deepEqual((await snap()).performance.layers.find(l=>l.anchor===9).genealogy,initial);
 const merged=samples.find(s=>s.name==='imprint-merge'),p=merged.layers.find(l=>l.anchor===0).genealogy.imprint,q=merged.layers.find(l=>l.anchor===-3).genealogy.carrierVertex;assert.equal(p.morph,1);assert(Math.hypot(...p.vertex.map((v,i)=>v-q[i]))<2e-5);
 checks.push('Returned through every main world; stops remain stable and macro reconstruction is exact. The surface-imprint morph reaches the same actual world-space tube vertex as its internal carrier.');
 await go(0,'w');await page.keyboard.down('w');await page.waitForTimeout(400);await page.keyboard.up('w');await page.keyboard.down('s');await page.waitForTimeout(120);assert((await snap()).velocity>0);await page.keyboard.up('s');await page.waitForTimeout(700);const e=(await snap()).exponent;await page.mouse.move(1250,250);await page.waitForTimeout(250);const moved=await snap();assert.equal(moved.exponent,e);assert(Math.abs(moved.performance.perception.camera[0])>.02&&Math.abs(moved.performance.perception.camera[0])<=.28);await page.waitForTimeout(2000);assert(Math.abs((await snap()).performance.perception.camera[0])<.01);
 await page.evaluate(()=>document.body.classList.remove('review-no-ui'));await page.locator('#about').click();assert((await page.locator('#reader-content').innerText()).includes('认知'));await page.keyboard.press('s');assert.equal((await snap()).exponent,e);await page.keyboard.press('Escape');
 checks.push('Immediate reversal, finite observation/recentering and About/ledger input suspension remain functional. No test post was made into the actual review store.');
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await page.goto(base+'/final/index.html');await page.waitForFunction(()=>window.grayboxFinal);await page.keyboard.down('w');await page.waitForTimeout(500);await page.keyboard.up('w');await page.waitForTimeout(750);assert((await snap()).exponent<0);assert.equal((await snap()).velocity,0);await page.screenshot({path:new URL('narrow-reduced.png',out).pathname});assert.deepEqual(errors,[]);
}catch(e){failure=e;try{await page.screenshot({path:new URL('failure.png',out).pathname});}catch{}}
if(cdp)try{await cdp.send('Page.stopScreencast');await cdp.detach();}catch{}
try{cleanup=await session.close();}catch(e){failure??=e;}
const report={status:failure?'FAIL':'PASS',checks,samples,uniform,videos,errors,cleanup,failure:failure?.stack??null};await fs.writeFile(new URL('result.json',out),JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,checks,samples:samples.map(s=>({name:s.name,e:s.exponent,calls:s.calls,resident:s.resident})),videos,errors,cleanup,failure:report.failure},null,2));if(failure)process.exitCode=1;
