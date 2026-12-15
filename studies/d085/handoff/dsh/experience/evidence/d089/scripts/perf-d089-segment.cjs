// D089 · same-machine, same-settings frame-time measurement for 13.5–16.4.
// Ordinary route only; no debug, no seek. rAF intervals are collected while
// the visible progress UI is inside the segment; the route is allowed to finish there.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const pct=(a,p)=>{const b=[...a].sort((x,y)=>x-y);return b[Math.min(b.length-1,Math.floor((b.length-1)*p))]};
(async()=>{
 const url=process.argv[2]||'http://127.0.0.1:8031/LivingArchive.html';
 const out=process.argv[3]||'handoff/dsh/experience/evidence/d089/performance/final.json';
 fs.mkdirSync(path.dirname(out),{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errs=[];page.on('pageerror',e=>errs.push('P:'+e.message));page.on('console',m=>{if(m.type()==='error')errs.push('C:'+m.text())});
 await page.goto(url+'?perf='+Date.now(),{waitUntil:'load'});
 await page.waitForTimeout(800);
 const renderer=await page.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl2')||c.getContext('webgl');const e=gl&&gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):''});
 await page.click('#begin');
 const result=await page.evaluate(()=>new Promise(resolve=>{
  const intervals=[];let last=null, first=null, lastPos=0, frames=0;
  function tick(now){
   const pos=parseFloat(document.getElementById('progress').style.width)/100*17.86;
   if(pos>=13.5){
    if(first===null)first=pos;
    lastPos=pos;
    if(last!==null)intervals.push(now-last);
    last=now;frames++;
   }
   if(pos>=16.4){resolve({intervals,first,lastPos,frames});return}
   requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
 }));
 const iv=result.intervals;const sorted=[...iv].sort((a,b)=>a-b);const med=sorted[Math.floor((sorted.length-1)*.5)];
 const rec={url,renderer,userAgent:await page.evaluate(()=>navigator.userAgent),viewport:'1440x900',mode:'ordinary route; no debug/seek; rAF intervals inside 13.5–16.4',first:result.first,lastPos:result.lastPos,frames:sorted.length,medianMs:+med.toFixed(3),p95Ms:+pct(sorted,.95).toFixed(3),maxMs:+Math.max(...sorted).toFixed(3),meanMs:+(iv.reduce((a,b)=>a+b,0)/iv.length).toFixed(3),errors:errs,finishedAt:new Date().toISOString()};
 fs.writeFileSync(out,JSON.stringify(rec,null,2));console.log(JSON.stringify(rec));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
