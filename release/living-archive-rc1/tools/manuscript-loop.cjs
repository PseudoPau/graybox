// RC1 interaction loop: end → open book → real stroke → seal → second voyage H-001 → refresh → reset → refresh.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const url=process.argv[2]||'http://127.0.0.1:8050/final/studies/living-archive/LivingArchive.html';
 const out=process.argv[3]||'release/living-archive-rc1/evidence/interaction/manuscript.json';
 const shots=path.join(path.dirname(out),'manuscript-shots');fs.mkdirSync(shots,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push('P:'+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('C:'+m.text())});
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));const urlWithParam=url+'?debug=1&manuscript='+Date.now();
 await page.goto(urlWithParam,{waitUntil:'load'});await page.waitForTimeout(900);
 const rec={url,method:'debug end() for deterministic arrival; real library/paper/seal/reset UI; refresh via page.reload()',errors,steps:[]};
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('graybooks.archive.1')||'null'));
 const pos=()=>page.evaluate(()=>parseFloat(document.getElementById('progress').style.width)/100*17.86);
 // Deterministic arrival only; the complete ordinary route is separately recorded.
 await page.evaluate(()=>window.__dsh.end());await page.waitForTimeout(700);rec.arrival={pos:await pos(),begin:await page.locator('#begin').textContent(),saved:await saved()};await page.screenshot({path:path.join(shots,'arrival.png')});
 await page.click('#library');await sleep(400);rec.bookOpen=await page.evaluate(()=>document.getElementById('log').open);rec.bookItems=await page.locator('#grid button').count();
 await page.click('#seal');await sleep(300);rec.paperVisible=await page.locator('#paper').isVisible();
 const b=await page.locator('#paper').boundingBox();await page.mouse.move(b.x+b.width*.18,b.y+b.height*.35);await page.mouse.down();
 for(let i=1;i<=18;i++)await page.mouse.move(b.x+b.width*(.18+.55*i/18),b.y+b.height*(.35+.22*Math.sin(i/18*Math.PI)));await page.mouse.up();await sleep(250);await page.screenshot({path:path.join(shots,'paper-before-seal.png')});
 await page.click('#seal');await sleep(700);rec.afterSeal={pos:await pos(),counter:await page.locator('#counter').textContent(),saved:await saved()};await page.screenshot({path:path.join(shots,'after-seal.png')});
 // Second voyage: H-001 enters the world at 2.39 in the normal run.
 for(let i=0;i<260;i++){if(await pos()>=2.36)break;await sleep(50)}await page.evaluate(()=>document.getElementById('hold').click());await sleep(700);
 rec.secondRun={pos:await pos(),counter:await page.locator('#counter').textContent(),visibleButtons:await page.evaluate(()=>[...document.querySelectorAll('#finds > button')].filter(e=>!e.hidden).map(e=>e.getAttribute('aria-label'))),saved:await saved()};await page.screenshot({path:path.join(shots,'second-voyage-H001.png')});
 await page.click('#library');await sleep(400);rec.secondBook={open:await page.evaluate(()=>document.getElementById('log').open),items:await page.locator('#grid button').count()};await page.screenshot({path:path.join(shots,'second-book-H001.png')});
 // Refresh: H-001 and found state survive.
 await page.reload({waitUntil:'load'});await page.waitForTimeout(900);rec.afterRefresh={saved:await saved(),counter:await page.locator('#counter').textContent()};
 await page.click('#library');await sleep(400);rec.refreshBook={open:await page.evaluate(()=>document.getElementById('log').open),items:await page.locator('#grid button').count()};await page.screenshot({path:path.join(shots,'after-refresh-book.png')});
 // Reset: clears found/imprint, preserves sealed manuscripts.
 await page.click('#reset');await sleep(300);rec.resetDialog=await page.evaluate(()=>document.getElementById('verify').open);await page.click('#confirmReset');await sleep(700);rec.afterReset={saved:await saved(),bookOpen:await page.evaluate(()=>document.getElementById('log').open)};
 await page.reload({waitUntil:'load'});await page.waitForTimeout(900);rec.afterResetRefresh={saved:await saved(),counter:await page.locator('#counter').textContent()};
 await page.click('#library');await sleep(400);rec.afterResetBook={open:await page.evaluate(()=>document.getElementById('log').open),items:await page.locator('#grid button').count()};await page.screenshot({path:path.join(shots,'after-reset-refresh-book.png')});
 rec.finishedAt=new Date().toISOString();fs.writeFileSync(out,JSON.stringify(rec,null,2));console.log(JSON.stringify({arrival:rec.arrival,afterSeal:{run:rec.afterSeal?.saved?.run,drawings:rec.afterSeal?.saved?.drawings?.map(d=>({id:d.id,base:d.base?.length,strokes:d.strokes?.length,lines:d.lines?.length}))},secondVisible:rec.secondRun?.['visibleButtons'],secondBook:rec.secondBook,afterRefresh:rec.afterRefresh,afterReset:rec.afterReset?.saved,afterResetRefresh:rec.afterResetRefresh,afterResetBook:rec.afterResetBook,errors:rec.errors},null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
