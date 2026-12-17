// Independent final 36/36 check. All collection actions are real mouse clicks on
// the visible #finds buttons. Stations/click points are test fixtures discovered
// by pointer-click scans; db/localStorage is never written directly.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const url=process.argv[2]||'http://127.0.0.1:8050/final/studies/living-archive/LivingArchive.html';
 const out=process.argv[3]||'release/living-archive-rc1/evidence/interaction/all36.json';
 const map=JSON.parse(fs.readFileSync(path.join(__dirname,'click-map.json'),'utf8'));fs.mkdirSync(path.dirname(out),{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push('P:'+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('C:'+m.text())});
 await page.goto(url+'?debug=1&collect='+Date.now(),{waitUntil:'load'});await page.waitForTimeout(900);
 const rec={url,method:map.method,startedAt:new Date().toISOString(),steps:[],errors};
 const entries=Object.entries(map.items).sort((a,b)=>a[1].pos-b[1].pos);
 for(const [label,spec] of entries){
  await page.evaluate(z=>window.__dsh.seek(z),spec.pos);await page.waitForTimeout(1100);
  const loc=page.locator(`#finds > button[aria-label="${label}"]`);const before=await page.locator('#counter').textContent();let ok=false,used=null;
  if(await loc.isVisible()){
   for(const pt of [spec.point,{x:.5,y:.5},{x:.4,y:.4},{x:.6,y:.6},{x:.5,y:.7},{x:.5,y:.25}]){
    const b=await loc.boundingBox();if(!b)break;await page.mouse.click(b.x+b.width*pt.x,b.y+b.height*pt.y);await page.waitForTimeout(120);const after=await page.locator('#counter').textContent();if(after!==before){ok=true;used=pt;break}
   }
  }
  rec.steps.push({label,pos:spec.pos,ok,point:used,before,after:await page.locator('#counter').textContent()});
 }
 rec.counter=await page.locator('#counter').textContent();rec.found=await page.evaluate(()=>window.__dsh.state().found.slice());
 rec.missing=await page.evaluate(()=>[...new Set([...document.querySelectorAll('#finds > button')].map(e=>e.getAttribute('aria-label')))].filter(l=>!window.__dsh.state().found.length?false:false));
 // Labels are not IDs; derive expected list from DOM before opening the book.
 rec.allLabels=await page.evaluate(()=>[...new Set([...document.querySelectorAll('#finds > button')].map(e=>e.getAttribute('aria-label')))]);
 rec.foundLabels=rec.steps.filter(s=>s.ok).map(s=>s.label);rec.missingLabels=rec.allLabels.filter(l=>!rec.foundLabels.includes(l));
 await page.click('#library');await page.waitForTimeout(600);rec.bookItems=await page.locator('#grid button').count();rec.bookOpen=await page.evaluate(()=>document.getElementById('log').open);
 await page.screenshot({path:out.replace(/\.json$/,'-36.png')});rec.finishedAt=new Date().toISOString();fs.writeFileSync(out,JSON.stringify(rec,null,2));
 console.log(JSON.stringify({counter:rec.counter,found:rec.found.length,missing:rec.missingLabels,bookItems:rec.bookItems,errors:rec.errors},null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
