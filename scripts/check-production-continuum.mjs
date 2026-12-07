import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {testBrowser,bounded} from '../graybox-mvp/tests/final-browser-session.mjs';
import * as m from '../graybox-mvp/public/final/studies/production-continuum/material-model.js';
import * as old from '../graybox-mvp/public/final/studies/production-material/material-model.js';
import {worldCamera,states,semantics,generatedPoint,bearingCorner} from '../graybox-mvp/public/final/studies/production-continuum/world-model.js';
const out=new URL('../docs/final/evidence/production-continuum/',import.meta.url),assets=new URL('../graybox-mvp/public/final/studies/production-continuum/evidence/',import.meta.url),url='http://127.0.0.1:4350/final/studies/production-continuum/';
const report={date:'2026-12-07',scope:'D030 local corrections then authorized continuous ACB/EF/Reference Book production candidate, not art acceptance',views:[]};
for(let i=0;i<=4000;i++)assert.deepEqual(worldCamera(i/1000),old.cameraAt(i/1000));
let previous=Infinity;for(let i=0;i<=12000;i++){const z=worldCamera(-6+i/1000)[2];assert(z<previous);previous=z;}
assert.equal(states.length,19);assert.equal(semantics.length,7);
for(let k=0;k<3;k++)for(let i=0;i<=100;i++){
 const u=i/100;assert.deepEqual(m.sectionPoint(m.space.sections[k],u),old.sectionPoint(old.space.sections[k],u));
 for(let plane=0;plane<3;plane++)assert.deepEqual(m.projectSection(k,u,plane),old.projectSection(k,u,plane));
 assert.deepEqual(m.restSectionPoint(m.space.sections[k],u),old.restSectionPoint(old.space.sections[k],u));
 for(const e of [2.1,2.65,3.4,4])for(let plane=0;plane<3;plane++){
  assert.deepEqual(m.projectRest(k,u,plane,e),old.projectRest(k,u,plane,e));
  assert.deepEqual(m.projectSection(k,u,plane,e),old.projectSection(k,u,plane,e));
 }
 const a=generatedPoint(k,u,-5.8),b=old.projectSection(k,u,2);assert(a.every((x,j)=>Math.abs(x-b[j])<1e-12));
}
for(const side of [-1,1])for(let l=0;l<4;l++)for(let i=0;i<=100;i++)assert.deepEqual(m.hostPoint(side,l,0,-.74+1.48*i/100),m.lipPoint(side,l,-.74+1.48*i/100));
assert.deepEqual(m.projectionOrigin(),old.projectionOrigin());
report.model='19 states / 7 semantics; exact D028 4001 camera positions; full-axis 12001 monotone samples; 808 corrected lip inheritance; D029 E reference/actual samples and 4 event-state projections unchanged; E/F 303 exact projection-plane samples PASS';
const session=await bounded(testBrowser(),'launch',20000),p=await session.browser.newPage({viewport:{width:1440,height:960}}),errors=[];
p.on('pageerror',e=>errors.push(e.message));p.on('console',x=>{if(x.type()==='error')errors.push(x.text());});p.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
try{
 for(const route of ['passage','world']){
  await p.goto(url+route+'.html?ui=0');await p.waitForFunction(()=>window.world);
  const shots=route==='passage'?[['B',0],['B-near',.48],['lip',.88],['throat',1.26],['D',2.12],['E',3.73]]:[['A',-6],['A-C',-4.5],['C',-2.7],['C-B',-.65],['EF',4.15],['F',4.65],['rules',5.15],['archive-approach',5.5],['Reference-Book',6]];
  for(const [id,e] of shots){await p.evaluate(e=>world.setPosition(e),e);await p.waitForTimeout(160);const s=await p.evaluate(()=>world.snapshot());assert.equal(s.rimError,0);assert.equal(s.depthMode,'logarithmic');assert(s.opacities.every(x=>x===1));await p.screenshot({path:new URL(id+'.png',out).pathname});await fs.copyFile(new URL(id+'.png',out),new URL(id+'.png',assets));report.views.push({id,exponent:s.exponent,camera:s.camera,geometry:s.geometry,triangles:s.triangles,drawCalls:s.drawCalls,textures:s.textures});}
 }
 if(process.env.CONTINUUM_PROBE!=='1'){
  for(const [id,e] of [['return-B',0],['return-F',4.65],['return-A',-6]]){await p.evaluate(e=>world.setPosition(e),e);await p.waitForTimeout(120);await p.screenshot({path:new URL(id+'.png',out).pathname});}
  assert((await fs.readFile(new URL('A.png',out))).equals(await fs.readFile(new URL('return-A.png',out))));assert((await fs.readFile(new URL('F.png',out))).equals(await fs.readFile(new URL('return-F.png',out))));
  await p.evaluate(()=>world.setPosition(2));await p.keyboard.down('w');await p.waitForTimeout(400);await p.keyboard.up('w');const a=await p.evaluate(()=>world.snapshot().exponent);assert(a>2);await p.waitForTimeout(120);assert.equal(await p.evaluate(()=>world.snapshot().exponent),a);await p.keyboard.down('s');await p.waitForTimeout(400);await p.keyboard.up('s');assert((await p.evaluate(()=>world.snapshot().exponent))<a);
  await p.evaluate(()=>world.setPosition(5.5));const hit=await p.evaluate(()=>world.snapshot().readableCenters[1]);await p.mouse.click(hit.x,hit.y);assert(await p.locator('#reader').evaluate(d=>d.open));await p.screenshot({path:new URL('reader.png',out).pathname});await p.locator('#reader button').click();await p.evaluate(()=>world.setPosition(2));await p.evaluate(()=>world.openRecord(1));assert(await p.locator('#reader').evaluate(d=>d.open));await p.keyboard.down('w');const paused=await p.evaluate(()=>world.snapshot().exponent);await p.waitForTimeout(150);assert.equal(await p.evaluate(()=>world.snapshot().exponent),paused);await p.keyboard.up('w');await p.locator('#reader button').click();assert.equal(await p.locator('#reader').evaluate(d=>d.open),false);
  const before=await p.evaluate(()=>world.snapshot());await p.mouse.move(100,150);await p.waitForTimeout(60);assert.deepEqual(await p.evaluate(()=>world.snapshot().camera),before.camera);
  for(const end of [-6,6]){await p.evaluate(e=>world.setPosition(e),end);const key=end===6?'w':'s';await p.keyboard.down(key);await p.waitForTimeout(150);await p.keyboard.up(key);assert.equal(await p.evaluate(()=>world.snapshot().exponent),end);}
  await p.setViewportSize({width:390,height:844});await p.keyboard.press('h');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.evaluate(()=>world.setPosition(1));await p.locator('[data-direction="1"]').hover();await p.mouse.down();await p.waitForTimeout(180);await p.mouse.up();assert((await p.evaluate(()=>world.snapshot().exponent))>1);await p.screenshot({path:new URL('narrow.png',out).pathname});
  const mem=await p.evaluate(()=>world.snapshot());for(const e of [-6,6,0,5.1,-3,2,6,0])await p.evaluate(e=>world.setPosition(e),e);const after=await p.evaluate(()=>world.snapshot());assert.equal(mem.geometry,after.geometry);assert.equal(mem.textures,after.textures);report.resources={geometry:after.geometry,textures:after.textures};
  report.controls='stop/reverse, boundaries, exact return A/F, observation-axis isolation, source reader pausing, narrow hold/release PASS';
 }
 assert.deepEqual(errors,[]);report.status='PASS';
}catch(e){report.status='FAIL';report.failure=e.stack;}
report.errors=errors;report.cleanup=await session.close();await fs.writeFile(new URL(process.env.CONTINUUM_PROBE==='1'?'probe.json':'check.json',out),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));if(report.status==='FAIL')process.exitCode=1;
