// RC1 full-route frame-time sample at a requested viewport. Ordinary UI, no debug.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const pct=(a,p)=>a[Math.min(a.length-1,Math.floor((a.length-1)*p))];
const stat=a=>{const s=[...a].sort((x,y)=>x-y);return{n:s.length,medianMs:+s[Math.floor((s.length-1)*.5)].toFixed(3),p95Ms:+pct(s,.95).toFixed(3),meanMs:+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(3),maxMs:+Math.max(...a).toFixed(3)}};
(async()=>{
 const url=process.argv[2]||'http://127.0.0.1:8050/final/studies/living-archive/LivingArchive.html';
 const out=process.argv[3]||'release/living-archive-rc1/evidence/performance/full-1440x900.json';
 const viewport=process.argv[4]||'1440x900'; const [width,height]=viewport.split('x').map(Number);
 fs.mkdirSync(path.dirname(out),{recursive:true});
 const browser=await chromium.launch({headless:process.env.HEADFUL!=='1',executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width,height}});const errors=[];page.on('pageerror',e=>errors.push('P:'+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('C:'+m.text())});
 const loadStart=Date.now();await page.goto(url+'?perf='+Date.now(),{waitUntil:'load'});const loadMs=Date.now()-loadStart;await page.waitForTimeout(1000);
 const renderer=await page.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl2')||c.getContext('webgl');const e=gl&&gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):''});
 await page.click('#begin');
 const result=await page.evaluate(()=>new Promise(resolve=>{
  const intervals=[],positions=[];let last=null,first=null,lastPos=0,prevPos=0,n=0;
  function tick(now){
   const pos=parseFloat(document.getElementById('progress').style.width)/100*17.86;
   if(first===null)first=pos; lastPos=pos;
   if(last!==null){intervals.push(now-last);positions.push((pos+prevPos)/2)} prevPos=pos; last=now;n++;
   if(pos>=17.85){resolve({intervals,positions,first,lastPos,frames:n});return}
   requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
 }));
 const intervals=result.intervals.slice(2),positions=result.positions.slice(2);
 const bins=[];const binMs=.5;for(let i=0;i<36;i++){const lo=i*binMs,hi=lo+binMs;const a=[];for(let j=0;j<intervals.length;j++){if(positions[j]>=lo&&positions[j]<hi)a.push(intervals[j])}if(a.length){const s=[...a].sort((x,y)=>x-y);bins.push({pos:[lo,hi],frames:a.length,medianMs:+s[Math.floor((s.length-1)*.5)].toFixed(2),p95Ms:+pct(s,.95).toFixed(2),maxMs:+Math.max(...s).toFixed(1)})}}
 const long=[];for(let j=0;j<intervals.length;j++)if(intervals[j]>=50)long.push({pos:+positions[j].toFixed(2),ms:+intervals[j].toFixed(1)});
 const rec={url,viewport,renderer,userAgent:await page.evaluate(()=>navigator.userAgent),mode:'ordinary 1x full route; no debug/seek; rAF intervals; first two frames dropped',loadMs,first:result.first,lastPos:result.lastPos,frames:result.frames,totalFramesWithIntervals:result.intervals.length,startedAt:new Date().toISOString(),summary:stat(intervals),over50Ms:long.length,over100Ms:long.filter(x=>x.ms>=100).length,longFrames:long.sort((a,b)=>b.ms-a.ms).slice(0,20),slowBins:bins.filter(b=>b.p95Ms>=20||b.maxMs>=100).sort((a,b)=>b.p95Ms-a.p95Ms).slice(0,20),bins,errors};
 fs.writeFileSync(out,JSON.stringify(rec,null,2));console.log(JSON.stringify({viewport,summary:rec.summary,over50Ms:rec.over50Ms,over100Ms:rec.over100Ms,slowBins:rec.slowBins.length,loadMs,errors},null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
