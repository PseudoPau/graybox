// D090 baseline/after · full ordinary-speed route stills, no debug or seek.
// Position comes from the progress UI; pauses use the existing #hold button.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const out=process.argv[2]||'handoff/dsh/experience/evidence/d090/baseline';
 const url=process.argv[3]||'http://127.0.0.1:8031/LivingArchive.html';
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});const errs=[];page.on('pageerror',e=>errs.push('P:'+e.message));page.on('console',m=>{if(m.type()==='error')errs.push('C:'+m.text())});
 await page.goto(url+'?v='+Date.now(),{waitUntil:'load'});await page.waitForTimeout(800);
 const renderer=await page.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl2')||c.getContext('webgl');const e=gl&&gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):''});
 await page.click('#begin');
 const pos=()=>page.evaluate(()=>parseFloat(document.getElementById('progress').style.width)/100*17.86);
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 async function waitFor(fn,limit=300000){const t=Date.now();while(Date.now()-t<limit){if(await fn())return true;await sleep(20)}throw new Error('timeout')}
 const targets=[.5,1,1.5,2.1,2.8,3.5,4.2,4.9,5.4,5.84,6,6.2,6.3,6.5,6.7,7.3,8,8.6,9.2,9.8,10.4,11,11.6,12.2,12.8,13.4,14,14.2,14.4,14.6,14.9,15.2,15.4,15.6,15.8,16,16.2,16.4,17,17.25,17.86];
 const actual={};
 for(const target of targets){
  await waitFor(async()=>await pos()>=target);
  await page.evaluate(()=>document.getElementById('hold').click());await sleep(750);
  actual[String(target)]=await pos();
  await page.screenshot({path:path.join(out,`pos-${String(target).replace('.','_')}.png`)});
  if(target===17.86)break;
  await page.evaluate(()=>document.getElementById('hold').click());
 }
 fs.writeFileSync(path.join(out,'stills.json'),JSON.stringify({viewport:'1440x900',renderer,userAgent:await page.evaluate(()=>navigator.userAgent),mode:'ordinary route; progress UI and #hold only; no debug/seek',targets,actual,errors:errs,finishedAt:new Date().toISOString()},null,2));
 console.log(JSON.stringify({actual,errs}));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
