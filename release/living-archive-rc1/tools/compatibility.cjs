// RC1 compatibility checks: hosting/subpath, plan-data vs standalone, file://,
// public iframe entry, legacy/D088 save shapes, and the public credit links.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const {pathToFileURL}=require('url');
(async()=>{
 const root=path.resolve(__dirname,'../../..');const pub=path.join(root,'graybox-mvp/public/final/studies/living-archive');
 const url='http://127.0.0.1:8050/final/studies/living-archive/LivingArchive.html';const out=process.argv[2]||path.join(root,'release/living-archive-rc1/evidence/compatibility.json');
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const results={};
 const faviconOnly=errs=>errs.filter(e=>!/favicon|404/.test(e)).length===0;
 async function pageCase(name,url,{file=false,standalone=false,fixture=null,checkH=false}={}){
  const ctx=await browser.newContext({viewport:{width:1100,height:700}});const page=await ctx.newPage();const errors=[],requests=[];
  page.on('pageerror',e=>errors.push('P:'+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('C:'+m.text())});page.on('request',r=>requests.push(r.url()));
  await page.goto(url,{waitUntil:'load'});await page.waitForTimeout(700);
  if(fixture){await page.evaluate(v=>localStorage.setItem('graybooks.archive.1',JSON.stringify(v)),fixture);await page.reload({waitUntil:'load'});await page.waitForTimeout(700)}
  let started=false,pos=0,hInBook=false,bookOpen=false,bookItems=null,sourceLicenseLinks=null;
  try{await page.click('#begin');await page.waitForTimeout(1500);pos=await page.evaluate(()=>parseFloat(document.getElementById('progress').style.width)/100*17.86);started=pos>0;}catch(e){}
  if(checkH){await page.click('#library');await page.waitForTimeout(400);bookOpen=await page.evaluate(()=>document.getElementById('log').open);bookItems=await page.locator('#grid button').count();hInBook=(await page.locator('#grid').innerText()).includes('H-001');}
  try{const details=await page.locator('#story details').count();if(details){sourceLicenseLinks=await page.locator('#story details a').count();}}catch(e){}
  results[name]={url,started,pos:+pos.toFixed(3),requests:requests.map(u=>u.split('/').pop()),planDataRequested:requests.some(u=>u.includes('plan-data.js')),errors,faviconOnly:faviconOnly(errors),bookOpen,bookItems,hInBook,sourceLicenseLinks,standalone,file};
  await ctx.close();
 }
 // hosted direct + subpath (the server root is graybox-mvp/public)
 await pageCase('http_two_file',url);
 // public iframe entry
 {
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8050/final/studies/living-archive/index.html',{waitUntil:'load'});await page.waitForTimeout(1200);
  const frames=page.frames().map(f=>f.url());let begin=false;try{const f=page.frameLocator('iframe');begin=await f.locator('#begin').isVisible();}catch(e){}
  results.public_entry={url:'http://127.0.0.1:8050/final/studies/living-archive/index.html',frames,iframeBeginVisible:begin,errors};await ctx.close();
 }
 // hosted standalone must not request plan-data.js
 await pageCase('http_standalone','http://127.0.0.1:8050/final/studies/living-archive/LivingArchive.standalone.html',{standalone:true});
 // file:// both variants
 await pageCase('file_two_file',pathToFileURL(path.join(pub,'LivingArchive.html')).href,{file:true});
 await pageCase('file_standalone',pathToFileURL(path.join(pub,'LivingArchive.standalone.html')).href,{file:true,standalone:true});
 // legacy save with only lines; RC1 must load old manuscripts.
 const legacy={run:2,found:{'A-010':1},imprint:0,drawings:[{id:'H-001',run:1,at:2.39,lines:[[[.1,.1],[.5,.6]]]}]};
 await pageCase('legacy_save_only_lines',url,{fixture:legacy,checkH:true});
 // D088 shaped save including base/strokes/lines.
 const layered={run:2,found:{'A-010':1},imprint:.4,drawings:[{id:'H-001',run:1,at:2.39,base:[[[.1,.1],[.4,.4]]],strokes:[[[.2,.2],[.6,.5]]],lines:[[[.1,.1],[.4,.4]],[[.2,.2],[.6,.5]]],profile:'trace'}]};
 await pageCase('d088_save_in_rc1',url,{fixture:layered,checkH:true});
 // RC1-shaped save in the D088 archive page (same origin/localStorage).
 await pageCase('rc1_save_in_d088','http://127.0.0.1:8050/final/studies/d088/LivingArchive.html',{fixture:layered,checkH:true});
 results.finishedAt=new Date().toISOString();fs.writeFileSync(out,JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
