import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {testBrowser,bounded} from '../graybox-mvp/tests/final-browser-session.mjs';
const root=new URL('../',import.meta.url),out=new URL('docs/final/evidence/production-material/',root),url='http://127.0.0.1:4350/final/studies/production-material/';
const digest=b=>createHash('sha256').update(b).digest('hex');
// Compare retained files with the exact pre-pass development-branch commit.
const baseline='73a698f490ac7f587c14ff1e819be07a0cad4682';
const preserved=['graybox-mvp/public/final/index.html','graybox-mvp/public/final/studies/production-bde/space-model.js','graybox-mvp/public/final/studies/production-bde/passage.js','graybox-mvp/public/final/studies/production-bde/passage.html','graybox-mvp/public/final/studies/production-p01/construction.js','graybox-mvp/public/final/studies/relational-phase-b/assets/targets/storyboard-v1.png','graybox-mvp/public/final/studies/relational-phase-b/assets/targets/scroll-v2.png'];
const report={baseline,preservation:[],videoFrames:[],consoleErrors:[]};
for(const p of preserved){const current=await fs.readFile(new URL(p,root)),old=execFileSync('git',['show',`${baseline}:${p}`],{cwd:root.pathname,maxBuffer:30e6});assert.equal(digest(current),digest(old),p);report.preservation.push({path:p,sha256:digest(current)});}
const c=JSON.parse(await fs.readFile(new URL('check.json',out),'utf8'));assert.equal(c.status,'PASS');
const session=await bounded(testBrowser(),'delivery browser',20000);
try{
 const page=await session.browser.newPage({viewport:{width:1280,height:800}});
 page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});page.on('pageerror',e=>report.consoleErrors.push(e.message));
 await page.goto(url+'passage.html?ui=0');await page.waitForFunction(()=>window.bde);
 for(const e of [0,.88,2.12,2.65,3.73,4]){await page.evaluate(e=>bde.setPosition(e),e);await page.waitForTimeout(120);}
 assert.deepEqual(report.consoleErrors,[]);
 await page.goto(url+'index.html');const movie=page.locator('video');await movie.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('video').readyState>=1);
 report.video=await movie.evaluate(v=>({duration:v.duration,width:v.videoWidth,height:v.videoHeight}));assert.equal(report.video.width,1280);assert.equal(report.video.height,800);assert(report.video.duration>c.journey.seconds);
 await page.setViewportSize({width:1440,height:960});await page.evaluate(()=>document.querySelectorAll('img').forEach(i=>i.loading='eager'));await bounded(page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode()))),'final review decode',20000);await page.screenshot({path:new URL('review.png',out).pathname,fullPage:true});await page.locator('#construction-drawing').screenshot({path:new URL('construction-render.png',out).pathname});
 // Native decoder extraction: headless browser seeked can return a stale
 // compositor frame despite changed currentTime. Do not use those as evidence.
 const ffmpeg='/Users/zhwei/Library/Caches/ms-playwright/ffmpeg-1011/ffmpeg-mac',moviePath=new URL('continuous-return.webm',out).pathname,hashes=[];
 for(const t of [3,18,34,48,61,75,85,Math.floor(report.video.duration-2)]){
  const file=`movie-${String(t).padStart(2,'0')}s.png`,output=new URL(file,out).pathname;
  execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-ss',String(t),'-i',moviePath,'-frames:v','1','-y',output]);
  const bytes=await fs.readFile(output);assert.equal(bytes.readUInt32BE(16),1280);assert.equal(bytes.readUInt32BE(20),800);const sha256=digest(bytes);hashes.push(sha256);report.videoFrames.push({time:t,path:file,sha256});
 }
 assert.equal(new Set(hashes).size,hashes.length);report.decoder='Existing Playwright ffmpeg-1011 native VP8 decoder; eight distinct 1280×800 frames. Source movie unedited.';
 assert.deepEqual(report.consoleErrors,[]);report.status='PASS';
}catch(e){report.status='FAIL';report.failure=e.stack;}finally{report.cleanup=await session.close();}
await fs.copyFile(new URL('graybox-mvp/public/final/studies/production-material/construction.svg',root),new URL('construction.svg',out));
await fs.writeFile(new URL('delivery-check.json',out),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));if(report.status!=='PASS')process.exitCode=1;
