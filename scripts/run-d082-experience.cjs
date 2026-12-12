// D082 actual input, fixed-position comparisons and persistence evidence.
// PLAYWRIGHT_MODULE=... D082_BASE_URL=http://127.0.0.1:4363 node scripts/run-d082-experience.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),os=require('node:os');
const {requirePlaywright,resolveBrowser}=require('../graybox-mvp/tests/browser.cjs');
const OUT=process.env.SHOT_DIR||path.resolve('docs/final/evidence/d082/codex/runtime');
const BASE=(process.env.D082_BASE_URL||'http://127.0.0.1:4363')+'/final/studies/world-review-v2/world.html';
const manifest={base:BASE,startedAt:new Date().toISOString(),environment:{os:os.type(),release:os.release(),arch:os.arch(),cpu:os.cpus()[0]?.model,viewport:{width:1280,height:800},deviceScaleFactor:1,dpr:1},checks:{},frames:[],matched:[],errors:[]};
let runningBrowser;
if(process.env.D082_MATCHED_ONLY){const old=JSON.parse(fs.readFileSync(path.join(OUT,'manifest.json'),'utf8'));let attempt=1;while(fs.existsSync(path.join(OUT,`attempt${attempt}-manifest.json`)))attempt++;const prior=`attempt${attempt}-manifest.json`;fs.copyFileSync(path.join(OUT,'manifest.json'),path.join(OUT,prior));Object.assign(manifest,old,{matched:[],resumedAt:new Date().toISOString(),resumedFrom:prior,rerunScope:'fixed-camera comparisons, layouts and invalid saves'});delete manifest.failure;delete manifest.passed;}
const save=()=>fs.writeFileSync(path.join(OUT,'manifest.json'),JSON.stringify(manifest,null,2));
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync(path.join(OUT,'video'),{recursive:true});
 const browser=runningBrowser=await requirePlaywright().chromium.launch({executablePath:resolveBrowser(),headless:true});manifest.environment.browser=await browser.version();
 const observe=page=>{page.on('pageerror',e=>manifest.errors.push('pageerror: '+e.message));page.on('console',m=>{if(m.type()==='error')manifest.errors.push(m.text());});};
 const open=async(page,query='?experience=d082&dpr=1')=>{observe(page);await page.goto(BASE+query,{waitUntil:'networkidle',timeout:60000});await page.waitForFunction(()=>window.world&&window.grayboxV2,null,{timeout:60000});await page.waitForTimeout(600);};
 const snap=page=>page.evaluate(()=>window.grayboxExperience.snapshot());
 const shot=async(page,name)=>{await page.screenshot({path:path.join(OUT,name+'.jpg'),type:'jpeg',quality:90});};
 if(!process.env.D082_MATCHED_ONLY){
 const ctx=await browser.newContext({viewport:manifest.environment.viewport,deviceScaleFactor:1,recordVideo:{dir:path.join(OUT,'video'),size:{width:960,height:600}}});
 const page=await ctx.newPage();await open(page);
 const initial=await snap(page);assert.equal(initial.position,-6);assert.deepEqual(initial.archive.unlocked,['S00-A']);assert.equal(initial.signals.quality,'unavailable');
 manifest.checks.initial=initial;
 await shot(page,'S00-A');manifest.frames.push({id:'S00-A',file:'S00-A.jpg',state:initial});
 // The entire forward and backward journey uses real ArrowUp/ArrowDown only.
 const seen=new Set(['S00-A']);let start=Date.now();await page.keyboard.down('ArrowUp');
 let reached=false;
 while(Date.now()-start<230000){const s=await snap(page);if(s.composition?.id&&!seen.has(s.composition.id)&&s.composition.local>.25){const id=s.composition.id;seen.add(id);await shot(page,id);manifest.frames.push({id,file:id+'.jpg',state:s});}
  if(s.position>=5.995){reached=true;break;}await page.waitForTimeout(100);
 }
 await page.keyboard.up('ArrowUp');assert.ok(reached,'forward key journey reaches −9');await page.waitForTimeout(1000);
 const forward=await snap(page);assert.equal(forward.archive.unlocked.length,21);const entries=forward.archive.voyage.length;manifest.checks.keyForward={seconds:(Date.now()-start)/1000,state:forward};console.log('key forward',manifest.checks.keyForward.seconds,'seconds; beats',seen.size);save();
 start=Date.now();await page.keyboard.down('ArrowDown');
 await page.waitForFunction(()=>window.grayboxExperience.snapshot().introProgress===0&&window.world.position<=-5.999,null,{timeout:230000});await page.keyboard.up('ArrowDown');await page.waitForTimeout(1000);
 const back=await snap(page);assert.equal(back.archive.voyage.length,entries);assert.equal(back.position,-6);manifest.checks.keyReverse={seconds:(Date.now()-start)/1000,state:back};await shot(page,'key-return');save();console.log('key reverse',manifest.checks.keyReverse.seconds,'seconds');
 // Stop, environment, reversal, blur and resize; no required click.
 await page.evaluate(()=>window.world.setPosition(-4));await page.keyboard.down('ArrowUp');await page.waitForTimeout(800);await page.keyboard.up('ArrowUp');await page.waitForTimeout(1200);
 const stopped=await page.evaluate(()=>({position:world.position,time:world.time,story:grayboxExperience.snapshot().composition}));await page.waitForTimeout(900);const held=await page.evaluate(()=>({position:world.position,time:world.time,story:grayboxExperience.snapshot().composition}));assert.equal(stopped.position,held.position);assert.deepEqual(stopped.story,held.story);assert.ok(held.time>stopped.time+.5);manifest.checks.stopEnvironment={stopped,held};
 await page.keyboard.down('ArrowUp');await page.waitForTimeout(300);await page.evaluate(()=>dispatchEvent(new Event('blur')));const blur=await page.evaluate(()=>world.position);await page.waitForTimeout(500);assert.equal(await page.evaluate(()=>world.position),blur);await page.keyboard.up('ArrowUp');manifest.checks.blur={position:blur,held:true};
 for(let i=0;i<10;i++){await page.mouse.wheel(0,i%2?-2400:2400);await page.waitForTimeout(50);}await page.waitForTimeout(1500);const burst=await snap(page);assert.equal(burst.velocity,0);assert.ok(burst.position>=-6&&burst.position<=6);assert.equal(await page.evaluate(()=>scrollY),0);manifest.checks.rapidReverse=burst;
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(300);await shot(page,'mobile-390');manifest.checks.resize=await page.evaluate(()=>({width:innerWidth,canvas:document.querySelector('canvas').clientWidth,scroll:document.documentElement.scrollWidth,focusable:[...document.querySelectorAll('button,input,a')].filter(e=>!e.closest('[inert]')&&e.getClientRects().length).length}));assert.equal(manifest.checks.resize.scroll,390);assert.equal(manifest.checks.resize.focusable,0);await page.setViewportSize(manifest.environment.viewport);
 const saved=(await snap(page)).archive;await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>window.grayboxV2&&window.grayboxExperience);const restored=await snap(page);assert.deepEqual(restored.archive.unlocked,saved.unlocked);assert.equal(restored.archive.voyage.length,saved.voyage.length);manifest.checks.restore={saved,restored};
 await ctx.close();save();
 // Independent wheel-only slice, starting with a new archive.
 const wc=await browser.newContext({viewport:manifest.environment.viewport,deviceScaleFactor:1,recordVideo:{dir:path.join(OUT,'video'),size:{width:960,height:600}}}),wp=await wc.newPage();await open(wp);start=Date.now();
 const wheelTo=async(predicate,delta)=>{const t=Date.now();while(Date.now()-t<130000){if(await wp.evaluate(predicate))return;await wp.mouse.wheel(0,delta);await wp.waitForTimeout(80);}throw Error('wheel-only voyage timed out');};
 await wheelTo(()=>world.position>=-4/1.5,500);await wp.waitForTimeout(1500);const wheelForward=await snap(wp);assert.ok(wheelForward.scale<=4);await shot(wp,'wheel-at-4');
 await wheelTo(()=>world.position<=-5.999&&grayboxExperience.snapshot().introProgress===0,-500);await wp.waitForTimeout(1500);const wheelReturn=await snap(wp);assert.equal(wheelReturn.position,-6);assert.equal(wheelReturn.introProgress,0);manifest.checks.wheelOnly={seconds:(Date.now()-start)/1000,forward:wheelForward,returned:wheelReturn};console.log('wheel slice',manifest.checks.wheelOnly.seconds,'seconds');await wc.close();save();
 }
 // Matched camera/time/DPR and render geometry. Record framebuffer differences
 // separately; cross-load byte identity is not used as an art-acceptance gate.
 const fixed=await browser.newContext({viewport:manifest.environment.viewport,deviceScaleFactor:1}),fp=await fixed.newPage();await open(fp,'?dpr=1&ui=0');
 const states=Array.from({length:19},(_,i)=>9-i),seams=[-.8,-.85,-.9,-.95,-1,-1.05,-1.1,-5.4,-5.45,-5.5,-5.55,-5.6,-5.65,-5.7,-5.75,-5.8,-5.85,-5.9,-5.95];
 const frozen=async(page,s)=>{await page.evaluate(s=>{world.setTime(12);world.setPosition(-s/1.5);world.freezeMotion(true);},s);await page.waitForTimeout(130);return page.evaluate(()=>({canvas:document.querySelector('canvas').toDataURL(),camera:world.snapshot().camera,rotation:world.snapshot().rotation,stats:world.stats()}));};
 const prepare=async()=>{await fp.waitForFunction(()=>{const s=world.snapshot();return s.sourceReady===s.sourceExpected;});await fp.evaluate(()=>{world.setTime(12);world.freezeMotion(true);world.setPosition(0);});await fp.waitForTimeout(350);};
 await prepare();
 const controls=[];for(const s of [...states,...seams]){const result=await frozen(fp,s);const name=`control-${String(s).replace('-','m')}`;await shot(fp,name);controls.push({s,...result});}
 await fp.goto(BASE+'?experience=d082&dpr=1',{waitUntil:'networkidle'});await fp.waitForFunction(()=>window.grayboxExperience&&window.grayboxV2);await prepare();
 for(const c of controls){const r=await frozen(fp,c.s),identical=c.canvas===r.canvas;const pixels=await fp.evaluate(async reference=>{const img=new Image();img.src=reference;await img.decode();const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(img,0,0);const a=cx.getImageData(0,0,cv.width,cv.height).data;cx.clearRect(0,0,cv.width,cv.height);cx.drawImage(document.querySelector('canvas'),0,0);const b=cx.getImageData(0,0,cv.width,cv.height).data;let sum=0,count=0,max=0;for(let i=0;i<a.length;i+=4){let changed=false;for(let j=0;j<3;j++){const d=Math.abs(a[i+j]-b[i+j]);sum+=d;max=Math.max(max,d);if(d)changed=true;}if(changed)count++;}return {meanAbsoluteChannelError:sum/(cv.width*cv.height*3),changedPixelFraction:count/(cv.width*cv.height),maxChannelError:max};},c.canvas);manifest.matched.push({scale:c.s,time:12,identical,pixels,camera:r.camera,rotation:r.rotation,stats:r.stats,controlStats:c.stats,drawCallsMatch:r.stats.calls===c.stats.calls,trianglesMatch:r.stats.triangles===c.stats.triangles});await shot(fp,`experience-${String(c.s).replace('-','m')}`);assert.deepEqual(r.camera,c.camera);assert.deepEqual(r.rotation,c.rotation);}
 // Same position forward/reverse reinstates same arrangement, independent of history.
 await fp.evaluate(()=>world.setPosition(-4));const a=(await snap(fp)).composition;await fp.evaluate(()=>world.setPosition(-3));await fp.evaluate(()=>world.setPosition(-4));assert.deepEqual((await snap(fp)).composition,a);manifest.checks.reversibleComposition=a;
 // Foreground alternatives and clear-window frame use exactly the same world pixels.
 for(const layout of ['comic','workbench']){await fp.goto(BASE+`?experience=d082&dpr=1&layout=${layout}`,{waitUntil:'networkidle'});await fp.waitForFunction(()=>window.grayboxV2);await frozen(fp,6);await shot(fp,`layout-${layout}`);}
 await fp.goto(BASE+'?experience=d082&dpr=1&foreground=0',{waitUntil:'networkidle'});await fp.waitForFunction(()=>window.grayboxV2);await frozen(fp,6);await shot(fp,'layout-clear');
 // Invalid and old saves; denied storage remain navigable.
 for(const raw of ['{broken',JSON.stringify({schemaVersion:0,unlocked:['S06-C'],voyage:[]})]){const bad=await browser.newContext({viewport:manifest.environment.viewport});await bad.addInitScript(raw=>localStorage.setItem('graybox.d082.archive.v1',raw),raw);const bp=await bad.newPage();await open(bp);const s=await snap(bp);assert.deepEqual(s.archive.unlocked,['S00-A']);assert.equal(s.archive.issue,'archive-reset');await bad.close();}
 manifest.checks.corruptAndOldSaves=true;
 await fixed.close();
 const denied=await browser.newContext({viewport:manifest.environment.viewport});await denied.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('storage denied')}}));const dp=await denied.newPage();await open(dp);await dp.keyboard.down('ArrowUp');await dp.waitForTimeout(500);await dp.keyboard.up('ArrowUp');manifest.checks.deniedStorage=await snap(dp);assert.ok(manifest.checks.deniedStorage.introProgress>0);await denied.close();
 await browser.close();manifest.videos=fs.readdirSync(path.join(OUT,'video')).filter(x=>x.endsWith('.webm'));manifest.finishedAt=new Date().toISOString();assert.equal(manifest.errors.length,0);assert.equal(manifest.frames.length,21);manifest.visualComparison={cameraVerified:true,byteIdentical:manifest.matched.filter(x=>x.identical).length,total:manifest.matched.length,countsDiffer:manifest.matched.filter(x=>!x.drawCallsMatch||!x.trianglesMatch).map(x=>x.scale),artAcceptance:'pending'};manifest.passed=true;save();console.log('PASS',manifest.frames.length,'story frames;',manifest.matched.length,'matched states/seams;',manifest.errors.length,'errors');
})().catch(async e=>{await runningBrowser?.close().catch(()=>{});manifest.failure=String(e.stack||e);save();console.error(e);process.exitCode=1;});
