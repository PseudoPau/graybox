// D089 · ordinary-speed stop stills. No debug/seek; only progress UI and #begin/#hold.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const out=process.argv[2]||'handoff/dsh/experience/evidence/d089/baseline',url=process.argv[3]||'http://127.0.0.1:8031/LivingArchive.html';
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push('C:'+m.text())});
 await page.goto(url+'?v='+Date.now(),{waitUntil:'load'});await page.waitForTimeout(800);
 const renderer=await page.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl2')||c.getContext('webgl');const e=gl&&gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):''});
 await page.click('#begin');
 const pos=()=>page.evaluate(()=>parseFloat(document.getElementById('progress').style.width)/100*17.86);
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 async function waitFor(fn,limit=260000){const t=Date.now();while(Date.now()-t<limit){if(await fn())return true;await sleep(20)}throw new Error('timeout')}
 const targets=[13.5,14.2,14.4,14.6,14.9,15.0,15.2,15.4,15.6,15.8,16.0,16.2,16.4];const positions={};
 for(const target of targets){
  await waitFor(async()=>await pos()>=target);
  await page.evaluate(()=>document.getElementById('hold').click());
  await sleep(750);
  const actual=await pos();positions[String(target)]=actual;
  await page.screenshot({path:path.join(out,`pos-${String(target).replace('.','_')}.png`)});
  if(target===16.4)break;
  await page.evaluate(()=>document.getElementById('hold').click());
 }
 fs.writeFileSync(path.join(out,'stills.json'),JSON.stringify({viewport:'1440x900',renderer,userAgent:await page.evaluate(()=>navigator.userAgent),mode:'ordinary route; progress UI only; no debug/seek',targets,actual:positions,errors:errs},null,2));console.log(JSON.stringify({positions,errs}));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
