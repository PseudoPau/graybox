const {chromium}=require('./browser.cjs').requirePlaywright(),{resolveBrowser}=require('./browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const BASE=process.env.GRAYBOX_BASE_URL||'http://127.0.0.1:4320',OUT=path.resolve(process.env.GRAYBOX_EVIDENCE_DIR||'graybox-mvp/output/world-bookmark');fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const m=await import('../public/genesis-world/model.js'),s=await import('../public/genesis-world/scale.js'),fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'../public/genesis-world/field.json'))),world=m.createWorld(fixture,20261203),frame=s.frameAt(world,fixture,0,[0,9]);
 const camera={position:frame.center.map((v,k)=>v+(k===2?frame.radius*4:0)),target:frame.center,frame:{root:0,path:[0,9]}},initial={world,observer:{...m.createObserver(),focus:0,camera},paused:true};
 const browser=await chromium.launch({headless:true,executablePath:resolveBrowser()}),context=await browser.newContext({viewport:{width:1440,height:960},recordVideo:{dir:OUT,size:{width:960,height:640}}}),page=await context.newPage(),errors=[],checks=[];let failure;
 page.on('pageerror',e=>errors.push(e.message));await context.addInitScript(initial=>{if(!localStorage.getItem('graybox-genesis-parts-wip-v1'))localStorage.setItem('graybox-genesis-parts-wip-v1',JSON.stringify(initial));},initial);
 try{
  await page.goto(BASE+'/genesis-world/index.html?study=parts');await page.waitForFunction(()=>window.__genesisWorld);const before=await page.evaluate(()=>({pose:window.__genesisWorld.pose(),scale:window.__genesisWorld.stats().scale,world:window.__genesisWorld.snapshot().world}));assert.deepEqual(before.scale.path,[0,9]);
  await page.locator('#where').click();await page.locator('[data-node="0"]').click();await page.waitForFunction(()=>window.__genesisWorld.travel()===0);await page.locator('#back').click();await page.waitForFunction(()=>window.__genesisWorld.travel()===5);await page.waitForTimeout(100);
  const after=await page.evaluate(()=>({pose:window.__genesisWorld.pose(),scale:window.__genesisWorld.stats().scale,world:window.__genesisWorld.snapshot().world}));assert.deepEqual(after.scale.path,before.scale.path);assert(Math.hypot(...before.pose.position.map((v,k)=>v-after.pose.position[k]))<1e-8);assert.deepEqual(after.world,before.world);
  await page.screenshot({path:path.join(OUT,'local-bookmark-restored.png')});checks.push('Actual node jump and Back restore the same non-core local path, camera position and unchanged world');assert.deepEqual(errors,[]);
 }catch(e){failure=e;await page.screenshot({path:path.join(OUT,'bookmark-failure.png')}).catch(()=>{});}
 finally{const video=page.video();await context.close();fs.renameSync(await video.path(),path.join(OUT,'local-bookmark.webm'));const result={status:failure?'FAIL':'PASS',checks,errors,failure:failure?.stack||null};fs.writeFileSync(path.join(OUT,'bookmark-result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));await browser.close();}if(failure)throw failure;
})().catch(e=>{console.error(e);process.exitCode=1});
