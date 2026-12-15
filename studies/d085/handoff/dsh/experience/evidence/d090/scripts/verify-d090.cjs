// D090 · real interaction check on the ordinary route (no debug/seek).
// The foreground paper works (F-003/F-004/F-005) and the studio anchor (B-004) must still be clickable after the scale/bridge/room refinements.
// Then: seal, second voyage, find H-001 again in the world and in the book.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const out=process.argv[2]||'handoff/dsh/experience/evidence/d090/verify';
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
 // 1) F-003 / F-004 / F-005 and B-004, all as real mouse clicks on the ordinary route.
 async function collectAt(target,label,file){
  rec['arrive_'+label]=await pauseAt(target);await page.screenshot({path:path.join(out,label+'-before.png')});
  const loc=page.locator(`#finds > button[aria-label="${label}"]`);rec[label+'_visible']=await loc.isVisible();
  await loc.click({force:true});await sleep(250);
  rec['after_'+label]={counter:await page.locator('#counter').textContent(),saved:await page.evaluate(()=>JSON.parse(localStorage.getItem('graybooks.archive.1')))};
  await page.screenshot({path:path.join(out,label+'-collected.png')});await resume();
 }
 await collectAt(14.23,'描图纸','F003');
 await collectAt(15.23,'蓝晒图','F004');
 await collectAt(15.6,'底片','F005');
 await collectAt(17.25,'无尽之屋','B004');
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
 console.log(JSON.stringify({arriveF003:rec['arrive_描图纸'],f003Visible:rec['描图纸_visible'],f003After:rec.after_描图纸.counter,arriveF004:rec['arrive_蓝晒图'],f004Visible:rec['蓝晒图_visible'],f004After:rec.after_蓝晒图.counter,arriveF005:rec['arrive_底片'],f005Visible:rec['底片_visible'],f005After:rec.after_底片.counter,arriveB004:rec['arrive_无尽之屋'],b004Visible:rec['无尽之屋_visible'],b004After:rec.after_无尽之屋.counter,bookOpen:rec.bookOpen,paperVisible:rec.paperVisible,afterSealRun:rec.afterSeal.saved.run,afterSealFound:Object.keys(rec.afterSeal.saved.found),afterSealDrawings:rec.afterSeal.saved.drawings.map(d=>({id:d.id,base:d.base.length,strokes:d.strokes.length})),secondButtons:rec.secondRun.visibleButtons,errors:errs}));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
