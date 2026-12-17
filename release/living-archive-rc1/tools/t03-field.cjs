// Independent T03/T04 field-feedback walkthrough at four conditions.
// Real pointer click for A-010 and real look drag at the bridge; seek only for stations.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const url=process.argv[2]||'http://127.0.0.1:8050/final/studies/living-archive/LivingArchive.html';
 const out=process.argv[3]||'release/living-archive-rc1/evidence/walkthrough/t03-field.json';
 const shotDir=path.dirname(out);fs.mkdirSync(shotDir,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 const rec={url,method:'debug seek for repeatable stations; real A-010 #finds click; real mouse drag over the scene at 5.84 to create signed observation imprint; no localStorage injection',conditions:{},errors:[]};
 async function run(cond,{disc,side}){
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  page.on('pageerror',e=>rec.errors.push(cond+':P:'+e.message));page.on('console',m=>{if(m.type()==='error')rec.errors.push(cond+':C:'+m.text())});
  await page.goto(url+'?debug=1&field='+cond+'-'+Date.now(),{waitUntil:'load'});await page.waitForTimeout(800);
  if(disc){
   await page.evaluate(()=>window.__dsh.seek(10.89));await page.waitForTimeout(1300);
   const btn=page.locator('#finds > button[aria-label="构图八号 · 圆"]');await btn.click({force:true});await page.waitForTimeout(300);
  }
  if(side){
   await page.evaluate(()=>window.__dsh.seek(5.84));await page.waitForTimeout(1500);
   await page.mouse.move(720,470);await page.mouse.down();await page.mouse.move(720+side*150,470,{steps:12});await page.mouse.up();await page.waitForTimeout(1500);
  }
  const states=[];for(const pos of [12.4,13.7,14.7,15.4,15.9]){
   await page.evaluate(z=>window.__dsh.seek(z),pos);await page.waitForTimeout(900);
   states.push({pos,state:await page.evaluate(()=>window.__dsh.state()),deposit:await page.evaluate(()=>({disc:window.__dshDeposit?.disc?.value,imprint:window.__dshDeposit?.imprint?.value})),stream:await page.evaluate(()=>window.__dshStream?.get?.())});
   await page.screenshot({path:path.join(shotDir,`t03-${cond}-${String(pos).replace('.','_')}.png`)});
  }
  rec.conditions[cond]={disc,side,states};await page.close();
 }
 await run('A',{disc:false,side:0});
 await run('B',{disc:true,side:0});
 await run('C',{disc:true,side:-1});
 await run('D',{disc:true,side:1});
 rec.finishedAt=new Date().toISOString();fs.writeFileSync(out,JSON.stringify(rec,null,2));
 console.log(JSON.stringify({conditions:Object.fromEntries(Object.entries(rec.conditions).map(([k,v])=>[k,v.states.map(s=>({pos:s.pos,imprint:s.state.imprint,stream:s.state.stream,deposit:s.deposit}))])),errors:rec.errors},null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
