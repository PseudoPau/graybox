const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 const out=process.argv[2]||'release/living-archive-rc1/evidence/interaction/all36.json';
 fs.mkdirSync(require('path').dirname(out),{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push('P:'+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('C:'+m.text())});
 await page.goto('http://127.0.0.1:8050/final/studies/living-archive/LivingArchive.html?debug=1&all36='+Date.now(),{waitUntil:'load'});await page.waitForTimeout(900);
 const rec={source:'http://127.0.0.1:8050/final/studies/living-archive/LivingArchive.html',method:'debug seek every 0.1 pos, wait 700ms; real pointer clicks on every visible #finds button; retry alternate points if counter does not increase',startedAt:new Date().toISOString(),steps:0,clicks:[],errors};
 const all=await page.evaluate(()=>[...new Set([...document.querySelectorAll('#finds > button')].map(e=>e.getAttribute('aria-label')))]);
 const foundLabels=new Set();
 for(let i=0;i<=178;i++){
  const pos=Math.round(i*0.1*10)/10;
  await page.evaluate(p=>window.__dsh.seek(p),pos);await page.waitForTimeout(700);
  const labels=await page.evaluate(()=>[...document.querySelectorAll('#finds > button')].filter(e=>!e.hidden).map(e=>e.getAttribute('aria-label')));
  for(const label of labels){
   if(foundLabels.has(label))continue;
   const before=await page.locator('#counter').textContent();
   const loc=page.locator(`#finds > button[aria-label="${label}"]`);
   let ok=false;
   for(const pt of [{x:.5,y:.5},{x:.6,y:.6},{x:.4,y:.4},{x:.5,y:.7},{x:.35,y:.55}]){
    try{await loc.click({force:true,position:pt,timeout:1200});}catch(e){continue}
    await page.waitForTimeout(140);
    const after=await page.locator('#counter').textContent();
    if(after!==before){ok=true;foundLabels.add(label);break}
   }
   rec.clicks.push({label,pos,ok,before,after:await page.locator('#counter').textContent()});
  }
  rec.steps++;
  if(foundLabels.size===36)break;
 }
 rec.counter=await page.locator('#counter').textContent();
 rec.found=await page.evaluate(()=>window.__dsh.state().found.slice());
 rec.clickedLabels=[...foundLabels];rec.allLabels=all;rec.missingLabels=all.filter(x=>!foundLabels.has(x));
 rec.finishedAt=new Date().toISOString();
 await page.screenshot({path:out.replace(/\.json$/,'-36.png')});
 fs.writeFileSync(out,JSON.stringify(rec,null,2));console.log(JSON.stringify({counter:rec.counter,missing:rec.missingLabels,steps:rec.steps,clicks:rec.clicks.length,errors:rec.errors},null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
