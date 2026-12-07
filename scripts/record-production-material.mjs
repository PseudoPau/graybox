// Re-record only the verified study when correcting native capture bounds.
// Prior model/control/still report is retained; no scene code changes here.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {testBrowser,bounded} from '../graybox-mvp/tests/final-browser-session.mjs';
const out=new URL('../docs/final/evidence/production-material/',import.meta.url),assets=new URL('../graybox-mvp/public/final/studies/production-material/evidence/',import.meta.url),url='http://127.0.0.1:4350/final/studies/production-material/passage.html?ui=0';
const prior=JSON.parse(await fs.readFile(new URL('check.json',out),'utf8'));assert.equal(prior.status,'PASS');
const report={date:'2026-12-07',scope:'Native recording bounds correction only; same source as passing model/control/still checks',errors:[]},session=await bounded(testBrowser(),'record browser',20000);
try{
 const context=await session.browser.newContext({viewport:{width:1280,height:800},recordVideo:{dir:new URL('video-work/',out).pathname,size:{width:1280,height:800}}}),p=await context.newPage();
 const cdp=await context.newCDPSession(p),{windowId}=await cdp.send('Browser.getWindowForTarget');
 // Current local Chrome's native screencast includes an 87px chrome inset;
 // this is a measured capture setting, not an artwork/camera dimension.
 await cdp.send('Browser.setWindowBounds',{windowId,bounds:{width:1280,height:887}});await p.setViewportSize({width:1280,height:800});
 p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});p.on('response',r=>{if(r.status()>=400)report.errors.push(`${r.status()} ${r.url()}`);});
 await p.goto(url);await p.waitForFunction(()=>window.bde);report.journey={stops:[],viewport:await p.evaluate(()=>({inner:[innerWidth,innerHeight],outer:[outerWidth,outerHeight]}))};const start=Date.now();
 for(const target of [1.26,1.72,2.65,3.15,4]){await p.keyboard.down('w');await p.waitForFunction(e=>bde.snapshot().exponent>=e,target,{timeout:25000});await p.keyboard.up('w');const e=await p.evaluate(()=>bde.snapshot().exponent);await p.waitForTimeout(750);assert.equal(await p.evaluate(()=>bde.snapshot().exponent),e);report.journey.stops.push(e);}
 await p.keyboard.down('s');await p.waitForFunction(()=>bde.snapshot().exponent===0,{},{timeout:55000});await p.keyboard.up('s');report.journey.seconds=(Date.now()-start)/1000;report.journey.returned=await p.evaluate(()=>bde.snapshot().exponent);report.journey.input='W/release at throat, reversal, coexistence, climax, end; S all the way back. No position setter.';
 const v=p.video();await p.close();await context.close();await v.saveAs(new URL('continuous-return.webm',out).pathname);await v.saveAs(new URL('continuous-return.webm',assets).pathname);await fs.rm(new URL('video-work/',out),{recursive:true,force:true});assert.deepEqual(report.errors,[]);report.status='PASS';
}catch(e){report.status='FAIL';report.failure=e.stack;}finally{report.cleanup=await session.close();}
await fs.writeFile(new URL('recording-check.json',out),JSON.stringify(report,null,2)+'\n');if(report.status==='PASS'){prior.journey=report.journey;prior.recordingRecheck='recording-check.json; model/control/stills from the preceding full check, same scene source';await fs.writeFile(new URL('check.json',out),JSON.stringify(prior,null,2)+'\n');}
console.log(JSON.stringify(report));if(report.status!=='PASS')process.exitCode=1;
