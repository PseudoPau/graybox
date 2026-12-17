// Quick compatibility run in a real visible Chrome window on the MacBook.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const root=path.resolve(__dirname,'../../..');const out=process.argv[2]||path.join(root,'release/living-archive-rc1/evidence/compatibility-headful.json');
 const browser=await chromium.launch({headless:false,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[],requests=[];page.on('pageerror',e=>errors.push('P:'+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('C:'+m.text())});page.on('request',r=>requests.push(r.url()));
 await page.goto('http://127.0.0.1:8050/final/studies/living-archive/LivingArchive.html?headful='+Date.now(),{waitUntil:'load'});await page.waitForTimeout(1200);
 const renderer=await page.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl2')||c.getContext('webgl');const e=gl&&gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):''});
 await page.click('#begin');await page.waitForTimeout(2000);const pos=await page.evaluate(()=>parseFloat(document.getElementById('progress').style.width)/100*17.86);
 await page.mouse.wheel(0,400);await page.waitForTimeout(500);const pos2=await page.evaluate(()=>parseFloat(document.getElementById('progress').style.width)/100*17.86);
 await page.mouse.move(720,470);await page.mouse.down();await page.mouse.move(900,470,{steps:10});await page.mouse.up();await page.waitForTimeout(300);
 await page.screenshot({path:path.join(path.dirname(out),'headful-chrome.png')});
 const rec={url:page.url(),renderer,userAgent:await page.evaluate(()=>navigator.userAgent),headless:false,posAfter2s:pos,posAfterWheel:pos2,requests:requests.map(u=>u.split('/').pop()),errors};fs.writeFileSync(out,JSON.stringify(rec,null,2));console.log(JSON.stringify(rec,null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
