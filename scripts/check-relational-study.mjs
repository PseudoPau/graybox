// Integrity + browser evidence for the Phase A page. Never claims a Design Gate pass.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {testBrowser} from '../graybox-mvp/tests/final-browser-session.mjs';
import {worlds,joints,materialSurface,peeledSurface,recordSurface} from '../graybox-mvp/public/final/studies/relational-phase-a/construction-data.js';
const base=process.env.GRAYBOX_FINAL_URL||'http://127.0.0.1:4350';
const entry=base+'/final/studies/relational-phase-a/';
const archive=new URL('../docs/final/evidence/relational-phase-a/',import.meta.url);await fs.mkdir(archive,{recursive:true});
const session=await testBrowser(),context=await session.browser.newContext({viewport:{width:1600,height:1080}}),page=await context.newPage();
const errors=[],drawings=[],checks=[];let failure,cleanup;
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
try{
 await page.goto(entry+'index.html');await page.waitForFunction(()=>document.documentElement.dataset.studyReady==='ready');await page.evaluate(()=>document.fonts.ready);
 assert.equal(await page.locator('.drawing svg').count(),9);assert.equal(await page.locator('.world').count(),7);assert.equal(await page.locator('.joint').count(),6);assert.equal(await page.locator('.state-list>div').count(),19);assert.equal(await page.locator('.gate').count(),8);
 await page.screenshot({path:new URL('study-entry.png',archive).pathname});
 await page.locator('#route').check();assert.equal(await page.locator('.drawing .route').first().evaluate(n=>getComputedStyle(n).visibility),'visible');
 await page.locator('#annotations').uncheck();assert.equal(await page.locator('.drawing .annotations').first().evaluate(n=>getComputedStyle(n).display),'none');await page.locator('#annotations').check();await page.locator('#route').uncheck();
 await page.locator('#zoom').selectOption('200');assert(await page.locator('.drawing').first().evaluate(n=>n.scrollWidth>n.clientWidth));await page.locator('#zoom').selectOption('100');
 const svgLinks=await page.locator('.drawing-links a').evaluateAll(nodes=>nodes.map(n=>n.href));for(const url of svgLinks){const r=await context.request.get(url);assert(r.ok(),url);}
 checks.push('Page loads 9 drawings / 7 worlds / 6 joints / 19 states / 8 gates; source links resolve; annotation/path controls and 200% horizontal zoom work.');
 const names=['00-whole-body',...worlds.map(w=>`${w.n}-${w.id}`),'08-continuous-section'];
 for(const name of names){await page.setViewportSize({width:name==='00-whole-body'?1800:name.startsWith('08')?2940:1600,height:name.startsWith('08')?1020:name==='00-whole-body'?1100:1080});await page.goto(entry+`drawings/${name}.svg`);await page.evaluate(()=>document.fonts.ready);
  const bounds=await page.evaluate(()=>{const svg=document.querySelector('svg'),v=svg.viewBox.baseVal;const overflow=[];for(const n of svg.querySelectorAll('text')){const b=n.getBBox();if(b.x<0||b.y<0||b.x+b.width>v.width||b.y+b.height>v.height)overflow.push(n.textContent);}const geometryBounds=[...svg.querySelectorAll('.construction-geometry')].map(n=>{const b=n.getBBox();return {x:b.x,y:b.y,width:b.width,height:b.height};});return {texts:svg.querySelectorAll('text').length,polygons:svg.querySelectorAll('polygon').length,overflow,geometryBounds};});
  for(const b of bounds.geometryBounds){assert(b.x>=40&&b.y>=200&&b.x+b.width<=(name==='00-whole-body'?1752:1150)&&b.y+b.height<=1000,name+' construction crosses drawing region');if(name!=='00-whole-body')assert(b.y+b.height<=780,name+' construction overlaps material notes');}
  assert.deepEqual(bounds.overflow,[],name+' text overflow');drawings.push({name,...bounds});await page.screenshot({path:new URL(`${name}.png`,archive).pathname});
 }
 const frames=await (await context.request.get(entry+'drawings/local-frames.json')).json();
 function rotate(p,angles,inverse=false){let[x,y,z]=p;const [a,b,c]=angles.map(v=>v*Math.PI/180);if(inverse){[x,y]=[x*Math.cos(c)+y*Math.sin(c),-x*Math.sin(c)+y*Math.cos(c)];[x,z]=[x*Math.cos(b)-z*Math.sin(b),x*Math.sin(b)+z*Math.cos(b)];[y,z]=[y*Math.cos(a)+z*Math.sin(a),-y*Math.sin(a)+z*Math.cos(a)];return[x,y,z];}[y,z]=[y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];[x,z]=[x*Math.cos(b)+z*Math.sin(b),-x*Math.sin(b)+z*Math.cos(b)];return[x*Math.cos(c)-y*Math.sin(c),x*Math.sin(c)+y*Math.cos(c),z];}
 for(const j of joints){const point=[.27,-.18,1.35],mapped=rotate(point,j.rotation).map((v,i)=>j.origin[i]+j.scale*v),back=rotate(mapped.map((v,i)=>(v-j.origin[i])/j.scale),j.rotation,true);assert(Math.hypot(...back.map((v,i)=>v-point[i]))<1e-10);const p=frames.frames[j.from],q=frames.frames[j.to],mappedLine=rotate(q.origin,j.rotation).map((v,i)=>j.origin[i]+j.scale*v);assert(Math.hypot(...mappedLine.map((v,i)=>v-p.origin[i]))<1e-10);const d=rotate(q.direction,j.rotation);assert(Math.hypot(...d.map((v,i)=>v-p.direction[i]))<1e-10);}
 for(let i=0;i<=30;i++){const u=-3+5*i/30;for(const v of [0,11])assert(Math.hypot(...materialSurface(u,v).map((n,k)=>n-peeledSurface(u,v)[k]))<1e-12);}
 assert.deepEqual(joints[4].origin,materialSurface(.7,4.1));assert.deepEqual(joints[5].origin,recordSurface(.8,10).map((v,i)=>v-joints[4].origin[i]));
 checks.push('All 6 local frame maps invert within 1e−10 and register one straight line. Both peeled-membrane attachment edges coincide with their actual base surface within 1e−12; F03/R02 frames derive from those source coordinates. Drawing checks only, not runtime seam/collision tests.');
 await page.setViewportSize({width:390,height:844});await page.goto(entry+'index.html');await page.waitForFunction(()=>document.documentElement.dataset.studyReady==='ready');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:new URL('study-narrow.png',archive).pathname});
 checks.push('390×844 page has no document-level horizontal overflow; drawings retain their own scroll/zoom. No artwork runtime/API changed or exercised by this study check.');assert.deepEqual(errors,[]);
}catch(error){failure=error;try{await page.screenshot({path:new URL('check-failure.png',archive).pathname});}catch{}}
try{cleanup=await session.close();}catch(error){failure??=error;}
const report={date:'2026-12-06',status:failure?'FAIL':'PASS',scope:'Phase A static construction page + affine drawing data; no artistic acceptance, runtime journey or public backend validation',checks,drawings,errors,cleanup,failure:failure?.stack??null};await fs.writeFile(new URL('browser-check.json',archive),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));if(failure)process.exitCode=1;
