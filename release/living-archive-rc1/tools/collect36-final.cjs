// RC1 independent collection test: every collection is a real pointer click on
// the visible #finds button. Positions are reached with the runtime debug seek
// only to make the 36-stop verification repeatable; no db fields are injected.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const out=process.argv[2]||'release/living-archive-rc1/evidence/interaction/all36.json';
 const url=process.argv[3]||'http://127.0.0.1:8050/final/studies/living-archive/LivingArchive.html';
 fs.mkdirSync(path.dirname(out),{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push('P:'+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('C:'+m.text())});
 await page.goto(url+'?debug=1&all36final='+Date.now(),{waitUntil:'load'});await page.waitForTimeout(900);
 const rec={url,method:'debug seek to repeatable stations; real pointer clicks on #finds buttons; click-point fallback grids; no localStorage or db injection',startedAt:new Date().toISOString(),steps:0,clicks:[],errors};
 const all=await page.evaluate(()=>[...new Set([...document.querySelectorAll('#finds > button')].map(e=>e.getAttribute('aria-label')))]);
 const found=new Set();
 const hard=new Set(['林地','麦田与丝柏','孤树','睡莲','构图八号 · 圆','Proun 93']);
 async function tryClicks(label,pos,points){
  await page.evaluate(z=>window.__dsh.seek(z),pos);await page.waitForTimeout(900);
  const loc=page.locator(`#finds > button[aria-label="${label}"]`);if(!(await loc.isVisible()))return false;
  const before=await page.locator('#counter').textContent();
  for(const pt of points){const lb=await loc.boundingBox();if(!lb)break;await page.mouse.click(lb.x+lb.width*pt.x,lb.y+lb.height*pt.y);await page.waitForTimeout(80);const after=await page.locator('#counter').textContent();if(after!==before){found.add(label);rec.clicks.push({label,pos,point:pt,ok:true,after});return true}}
  rec.clicks.push({label,pos,ok:false,before,after:await page.locator('#counter').textContent()});return false;
 }
 // Dense, deterministic traversal; 36 visible items have windows c. 1.1 units.
 for(let i=0;i<=356 && found.size<36;i++){
  const pos=Math.round(i*0.05*100)/100; // 0.05 spacing: stations like 12.52/14 need off-grid positions
  await page.evaluate(z=>window.__dsh.seek(z),pos);await page.waitForTimeout(220);
  const labels=await page.evaluate(()=>[...document.querySelectorAll('#finds > button')].filter(e=>!e.hidden).map(e=>e.getAttribute('aria-label')));
  for(const label of labels){if(found.has(label))continue;
   const loc=page.locator(`#finds > button[aria-label="${label}"]`);if(!(await loc.isVisible()))continue;
   const before=await page.locator('#counter').textContent();let ok=false;
   for(const pt of [{x:.5,y:.5},{x:.6,y:.6},{x:.4,y:.4},{x:.5,y:.7},{x:.66,y:.18},{x:.6,y:.13}]){try{await loc.click({force:true,position:pt,timeout:1000});}catch(e){continue}await page.waitForTimeout(80);const after=await page.locator('#counter').textContent();if(after!==before){ok=true;found.add(label);rec.clicks.push({label,pos,point:pt,ok:true,after});break}}
   if(!ok)rec.clicks.push({label,pos,ok:false,before});
  }
  rec.steps++;
 }
 // Recovery grid for any item whose pointer hit area needs a different point.
 const recover={
  '林地':[1.05,1.15,1.2], '麦田与丝柏':[1.175,1.2], '孤树':[1.471,1.4],
  '睡莲':[2.12,2.0], '构图八号 · 圆':[10.89,10.8], 'Proun 93':[11.49,11.4]
 };
 for(const label of all){
  if(found.has(label))continue;
  const positions=recover[label]||[];
  for(const pos of positions){
   const pts=[];for(let iy=2;iy<=10;iy++)for(let ix=2;ix<=10;ix++)pts.push({x:.05*ix,y:.05*iy});
   if(await tryClicks(label,pos,pts))break;
  }
 }
 rec.counter=await page.locator('#counter').textContent();
 rec.found=await page.evaluate(()=>window.__dsh.state().found.slice());
 rec.clickedLabels=[...found];rec.allLabels=all;rec.missingLabels=all.filter(x=>!found.has(x));
 // Open the collection book and count the entries the same UI presents.
 await page.click('#library');await page.waitForTimeout(500);
 rec.bookItems=await page.locator('#grid button').count();
 rec.bookOpen=await page.evaluate(()=>document.getElementById('log').open);
 rec.finishedAt=new Date().toISOString();
 await page.screenshot({path:out.replace(/\.json$/,'-36.png')});
 fs.writeFileSync(out,JSON.stringify(rec,null,2));console.log(JSON.stringify({counter:rec.counter,bookItems:rec.bookItems,missing:rec.missingLabels,steps:rec.steps,clicks:rec.clicks.length,errors:rec.errors},null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
