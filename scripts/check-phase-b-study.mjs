import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {testBrowser,bounded} from '../graybox-mvp/tests/final-browser-session.mjs';
const out=new URL('../docs/final/evidence/relational-phase-b/development/',import.meta.url);
const base='http://127.0.0.1:4350/final/studies/relational-phase-b/';
const session=await bounded(testBrowser(),'owned browser launch',20000);
const page=await session.browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
const report={date:'2026-12-07',scope:'Independent Phase B prototype and review page; technical evidence only, not art acceptance',views:[]};
try{
 await page.goto(base+'de-study.html?ui=0',{timeout:15000});await page.waitForFunction(()=>window.deStudy,{timeout:15000});
 for(const [name,t] of [['de-01-matter',0],['de-02-overlap',.35],['de-03-handover',.62],['de-04-relations',1],['de-05-return',.35]]){
   await page.evaluate(t=>deStudy.setPosition(t),t);await page.waitForTimeout(100);
   const snapshot=await page.evaluate(()=>deStudy.snapshot());
   assert(snapshot.opacities.every(x=>x===1));
   assert(snapshot.samples.every(s=>s.a.every((x,i)=>x===s.start[i])&&s.b.every((x,i)=>x===s.end[i])));
   // Floating sin(pi) introduces a sub-ulp endpoint offset: see exact clamp
   // in the actual study rather than accepting a fabricated matching claim.
   report.views.push({name,...snapshot});await page.screenshot({path:new URL(name+'.png',out).pathname});
 }
 assert.deepEqual(report.views[1].camera,report.views[4].camera);assert.deepEqual(report.views[1].samples,report.views[4].samples);
 const canvas=await page.locator('canvas').screenshot();await page.evaluate(()=>deStudy.setPosition(.35));const repeat=await page.locator('canvas').screenshot();assert(canvas.equals(repeat));
 await page.keyboard.press('h');await page.evaluate(()=>deStudy.setPosition(.4));await page.keyboard.down('w');await page.waitForTimeout(600);await page.keyboard.up('w');
 const forward=await page.evaluate(()=>deStudy.snapshot().position);assert(forward>.4);
 await page.waitForTimeout(220);const stop=await page.evaluate(()=>deStudy.snapshot().position);assert.equal(stop,forward);
 await page.keyboard.down('s');await page.waitForTimeout(600);await page.keyboard.up('s');assert((await page.evaluate(()=>deStudy.snapshot().position))<stop);
 await page.mouse.wheel(0,90);await page.waitForTimeout(450);const wheelStop=await page.evaluate(()=>deStudy.snapshot().position);await page.waitForTimeout(200);assert(Math.abs((await page.evaluate(()=>deStudy.snapshot().position))-wheelStop)<.00005);
 report.controls='Forward/stop/reverse/wheel settle and exact returned view PASS';
 await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth+1,{timeout:5000});
 await page.goto(base+'index.html',{timeout:15000});
 await page.evaluate(()=>{document.querySelectorAll('details').forEach(d=>d.open=true);document.querySelectorAll('img').forEach(i=>i.loading='eager');});
 await bounded(page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode()))),'review images decode',20000);
 report.images=await page.locator('img').evaluateAll(nodes=>nodes.map(n=>({src:n.getAttribute('src'),width:n.naturalWidth,height:n.naturalHeight})));assert(report.images.every(i=>i.width>0));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.setViewportSize({width:1440,height:900});await page.evaluate(()=>{document.querySelectorAll('details').forEach(d=>d.open=false);scrollTo(0,0);});await page.screenshot({path:new URL('review-entry.png',out).pathname});
 assert.deepEqual(errors,[]);report.status='PASS';
}catch(e){report.status='FAIL';report.failure=e.stack;}
report.sharedSampling={checkedEndpointPairsPerView:report.views[0]?.samples.length??0,examples:report.views[0]?.samples.filter((_,i)=>[8,12].includes(i))??[],result:report.status==='PASS'?'All sampled endpoints exactly match the shared analytic surface function':'See failure'};report.views=report.views.map(({samples,...view})=>view);
report.errors=errors;report.cleanup=await session.close();await fs.writeFile(new URL('study-check.json',out),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,views:report.views.map(v=>v.name),controls:report.controls,failure:report.failure,errors}));if(report.status!=='PASS')process.exitCode=1;
