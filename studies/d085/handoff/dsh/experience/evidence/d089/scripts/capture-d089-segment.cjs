// D089 · ordinary-speed segment capture. No debug parameter and no seek:
// position is read from the existing progress UI; movement uses only #begin/#reverse/#hold.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const out=process.argv[2]||'handoff/dsh/experience/evidence/d089/baseline',url=process.argv[3]||'http://127.0.0.1:8031/LivingArchive.html';
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 let current=null;const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push('C:'+m.text())});
 await page.exposeFunction('writeRecChunk',data=>{if(current)fs.appendFileSync(current,Buffer.from(data,'base64'))});
 await page.goto(url+'?v='+Date.now(),{waitUntil:'load'});
 await page.waitForTimeout(800);
 const renderer=await page.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl2')||c.getContext('webgl');const e=gl&&gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):''});
 await page.click('#begin');
 const pos=()=>page.evaluate(()=>parseFloat(document.getElementById('progress').style.width)/100*17.86);
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 async function waitFor(fn,limit=240000){const t=Date.now();while(Date.now()-t<limit){if(await fn())return true;await sleep(25)}throw new Error('waitFor timeout')}
 async function startRec(file){
  current=path.resolve(out,file);fs.writeFileSync(current,'');
  await page.evaluate(()=>{
   const canvas=document.getElementById('flight');const stream=canvas.captureStream(30);
   const rec=window.__rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});window.__recDone=false;
   rec.ondataavailable=e=>{window.__recChain=(window.__recChain||Promise.resolve()).then(async()=>{
    const bytes=new Uint8Array(await e.data.arrayBuffer());for(let i=0;i<bytes.length;i+=32768)await window.writeRecChunk(btoa(String.fromCharCode(...bytes.subarray(i,i+32768))));
   })};
   rec.onstop=()=>{window.__recDone=true};
   rec.start(1000);
  });
 }
 async function stopRec(){await page.evaluate(()=>new Promise(resolve=>{const rec=window.__rec;if(!rec)return resolve();const done=window.__recDone;if(!rec.state||rec.state==='inactive')return resolve();rec.stop();const t=setInterval(()=>{if(window.__recDone&&window.__recChain){clearInterval(t);window.__recChain.then(resolve)}},50);}));current=null}
 // Wait until ordinary cruise reaches 13.5; no seek.
 await waitFor(async()=>await pos()>=13.5);
 const fwdStart=await pos(),fwdT0=Date.now();await startRec('forward.webm');
 await waitFor(async()=>await pos()>=16.4);
 const fwdEnd=await pos(),fwdT1=Date.now();await stopRec();
 // Pause with the ordinary button, then reverse with the ordinary button.
 await page.click('#hold');await sleep(900);await page.click('#reverse');
 const revStart=await pos(),revT0=Date.now();await startRec('reverse.webm');
 await waitFor(async()=>await pos()<=13.5);
 const revEnd=await pos(),revT1=Date.now();await stopRec();
 const meta={viewport:'1440x900',renderer,userAgent:await page.evaluate(()=>navigator.userAgent),speed:'1x default',mode:'ordinary route; progress UI only; no debug/seek',forward:{targetStart:13.5,targetEnd:16.4,actualStart:fwdStart,actualEnd:fwdEnd,wallMs:fwdT1-fwdT0},reverse:{actualStart:revStart,actualEnd:revEnd,wallMs:revT1-revT0},errors:errs,finishedAt:new Date().toISOString()};
 fs.writeFileSync(path.join(out,'capture.json'),JSON.stringify(meta,null,2));console.log(JSON.stringify(meta));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
