// RC1 · full ordinary-speed forward + reverse capture, no debug/seek.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const out=process.argv[2]||'graybox-mvp/public/final/studies/living-archive';
 const url=process.argv[3]||'http://127.0.0.1:8050/final/studies/living-archive/LivingArchive.html';
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:960,height:540}});const errs=[];page.on('pageerror',e=>errs.push('P:'+e.message));page.on('console',m=>{if(m.type()==='error')errs.push('C:'+m.text())});
 await page.goto(url+'?v='+Date.now(),{waitUntil:'load'});await page.waitForTimeout(800);
 const pos=()=>page.evaluate(()=>parseFloat(document.getElementById('progress').style.width)/100*17.86);
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 async function waitFor(fn,limit=260000){const t=Date.now();while(Date.now()-t<limit){if(await fn())return true;await sleep(30)}throw new Error('waitFor timeout')}
 let current=null;await page.exposeFunction('writeChunk',data=>{if(current)fs.appendFileSync(current,Buffer.from(data,'base64'))});
 async function startRec(file){current=path.resolve(out,file);fs.writeFileSync(current,'');await page.evaluate(()=>{
  const rec=window.__rec=new MediaRecorder(document.getElementById('flight').captureStream(30),{mimeType:'video/webm;codecs=vp8'});window.__recDone=false;
  rec.ondataavailable=e=>{window.__recChain=(window.__recChain||Promise.resolve()).then(async()=>{const b=new Uint8Array(await e.data.arrayBuffer());for(let i=0;i<b.length;i+=32768)await window.writeChunk(btoa(String.fromCharCode(...b.subarray(i,i+32768))))})};
  rec.onstop=()=>{window.__recDone=true};rec.start(1000);})}
 async function stopRec(){await page.evaluate(()=>new Promise(resolve=>{const rec=window.__rec;if(!rec)return resolve();if(!rec.state||rec.state==='inactive')return resolve();rec.stop();const t=setInterval(()=>{if(window.__recDone&&window.__recChain){clearInterval(t);window.__recChain.then(resolve)}},50)}));current=null}
 // forward
 await startRec('forward.webm');await page.click('#begin');const f0=Date.now();await waitFor(async()=>await pos()>=17.859);const fw={sec:(Date.now()-f0)/1000,pos:await pos()};await stopRec();
 // reverse from the arrived state, using the ordinary reverse button
 await page.click('#reverse');const r0=Date.now();await startRec('reverse.webm');await waitFor(async()=>await pos()<=.01);const rv={sec:(Date.now()-r0)/1000,pos:await pos()};await stopRec();
 fs.writeFileSync(path.join(out,'voyage.json'),JSON.stringify({viewport:'960x540',mode:'ordinary speed; UI buttons only; no debug/seek',forward:fw,reverse:rv,errors:errs,finishedAt:new Date().toISOString()},null,2));console.log(JSON.stringify({forward:fw,reverse:rv,errors:errs}));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
