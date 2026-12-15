// D089 · real interaction check on the ordinary route (no debug/seek).
// F-005 is the paper work sewn into the membrane tear; B-004 is the studio anchor.
// Then: seal, second voyage, find H-001 again in the world and in the book.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const out=process.argv[2]||'handoff/dsh/experience/evidence/d089/verify';
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errs=[];page.on('pageerror',e=>errs.push('P:'+e.message));page.on('console',m=>{if(m.type()==='error')errs.push('C:'+m.text())});
 await page.goto('http://127.0.0.1:8031/LivingArchive.html?v='+Date.now(),{waitUntil:'load'});
 await page.waitForTimeout(800);
 const renderer=await page.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl2')||c.getContext('webgl');const e=gl&&gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):''});
 const pos=()=>page.evaluate(()=>parseFloat(document.getElementById('progress').style.width)/100*17.86);
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 async function waitFor(fn,limit=260000){const t=Date.now();while(Date.now()-t<limit){if(await fn())return true;await sleep(25)}throw new Error('waitFor timeout')}
 async function pauseAt(target){await waitFor(async()=>await pos()>=target);await page.evaluate(()=>document.getElementById('hold').click());await sleep(800);return await pos()}
 async function resume(){await page.evaluate(()=>document.getElementById('hold').click())}
 const rec={renderer,userAgent:await page.evaluate(()=>navigator.userAgent),mode:'ordinary route; no debug/seek',steps:[]};
 await page.click('#begin');
 // 1) F-005 at its new station, on the membrane tear.
 rec.arriveF005=await pauseAt(15.6);await page.screenshot({path:path.join(out,'f005-on-tear.png')});
 const f=page.locator('#finds > button[aria-label="底片"]');rec.f005Visible=await f.isVisible();await f.click({force:true});await sleep(250);
 rec.afterF005={counter:await page.locator('#counter').textContent(),saved:await page.evaluate(()=>JSON.parse(localStorage.getItem('graybooks.archive.1')))};await page.screenshot({path:path.join(out,'f005-collected.png')});
 await resume();
 // 2) B-004 in the studio.
 rec.arriveB004=await pauseAt(17.25);await page.screenshot({path:path.join(out,'b004-before.png')});
 const q=page.locator('#finds > button[aria-label="无尽之屋"]');rec.b004Visible=await q.isVisible();await q.click({force:true});await sleep(250);
 rec.afterB004={counter:await page.locator('#counter').textContent(),saved:await page.evaluate(()=>JSON.parse(localStorage.getItem('graybooks.archive.1')))};await page.screenshot({path:path.join(out,'b004-collected.png')});
 await resume();
 // 3) Arrival, open the book, draw one stroke, seal.
 rec.arrival=await waitFor(async()=>{const t=await page.locator('#begin').textContent();return (await pos())>=17.85&&/收藏册/.test(t)});
 await page.waitForTimeout(700);await page.screenshot({path:path.join(out,'arrival.png')});
 rec.arrivalState={pos:await pos(),begin:await page.locator('#begin').textContent(),counter:await page.locator('#counter').textContent()};
 await page.click('#library');await sleep(300);
 rec.bookOpen=await page.evaluate(()=>document.getElementById('log').open);
 await page.click('#seal');await sleep(300);
 rec.paperVisible=await page.locator('#paper').isVisible();
 const b=await page.locator('#paper').boundingBox();
 await page.mouse.move(b.x+b.width*.18,b.y+b.height*.35);await page.mouse.down();
 for(let i=1;i<=18;i++)await page.mouse.move(b.x+b.width*(.18+.55*i/18),b.y+b.height*(.35+.22*Math.sin(i/18*Math.PI)));
 await page.mouse.up();await sleep(200);await page.screenshot({path:path.join(out,'paper-before-seal.png')});
 await page.click('#seal');await sleep(700);
 rec.afterSeal={bookOpen:await page.evaluate(()=>document.getElementById('log').open),pos:await pos(),counter:await page.locator('#counter').textContent(),saved:await page.evaluate(()=>JSON.parse(localStorage.getItem('graybooks.archive.1')))};
 // 4) Second voyage: H-001 enters the world at 2.39.
 rec.arriveSecond=await pauseAt(2.39);await page.screenshot({path:path.join(out,'second-voyage-H001.png')});
 rec.secondRun={pos:await pos(),counter:await page.locator('#counter').textContent(),visibleButtons:await page.evaluate(()=>[...document.querySelectorAll('#finds > button')].filter(e=>!e.hidden).map(e=>e.getAttribute('aria-label'))),saved:await page.evaluate(()=>JSON.parse(localStorage.getItem('graybooks.archive.1')))};
 // Open the book again to confirm H-001 is in the archive, not only in the scene.
 await page.click('#library');await sleep(300);
 rec.bookAfterSecond={open:await page.evaluate(()=>document.getElementById('log').open),grid:await page.locator('#grid').innerText()};
 await page.screenshot({path:path.join(out,'second-voyage-book.png')});
 rec.errors=errs;rec.finishedAt=new Date().toISOString();
 fs.writeFileSync(path.join(out,'verify.json'),JSON.stringify(rec,null,2));
 console.log(JSON.stringify({arriveF005:rec.arriveF005,f005Visible:rec.f005Visible,fAfter:rec.afterF005.counter,arriveB004:rec.arriveB004,bVisible:rec.b004Visible,bAfter:rec.afterB004.counter,bookOpen:rec.bookOpen,paperVisible:rec.paperVisible,afterSealRun:rec.afterSeal.saved.run,afterSealFound:Object.keys(rec.afterSeal.saved.found),afterSealDrawings:rec.afterSeal.saved.drawings.map(d=>({id:d.id,base:d.base.length,strokes:d.strokes.length})),secondButtons:rec.secondRun.visibleButtons,errors:errs}));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
