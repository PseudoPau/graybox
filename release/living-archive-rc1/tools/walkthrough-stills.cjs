// RC1 walkthrough stills for T02 bridge, T03 field area and T04 membrane/studio.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const url=process.argv[2]||'http://127.0.0.1:8050/final/studies/living-archive/LivingArchive.html';
 const outDir=process.argv[3]||'release/living-archive-rc1/evidence/walkthrough/stills';fs.mkdirSync(outDir,{recursive:true});
 const targets=[5.84,5.95,6.0,6.05,6.1,6.15,6.2,6.3,6.5,9.4,10.0,10.4,10.89,11.4,11.49,13.5,14.2,14.4,14.6,14.9,15.2,15.4,15.6,15.8,16.2,17.25];
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push('P:'+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('C:'+m.text())});
 await page.goto(url+'?debug=1&walk='+Date.now(),{waitUntil:'load'});await page.waitForTimeout(900);
 const rec={url,method:'debug seek for stills; ordinary-speed motion evidence is separate full-route video',viewport:'1440x900',shots:[],errors};
 for(const pos of targets){await page.evaluate(z=>window.__dsh.seek(z),pos);await page.waitForTimeout(800);const file=`pos-${String(pos).replace('.','_')}.png`;await page.screenshot({path:path.join(outDir,file)});rec.shots.push({pos,file,state:await page.evaluate(()=>window.__dsh.state())});}
 rec.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(outDir,'..','walkthrough.json'),JSON.stringify(rec,null,2));console.log(JSON.stringify({shots:rec.shots.length,errors},null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
