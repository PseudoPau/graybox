const {chromium}=require('./browser.cjs').requirePlaywright(),{resolveBrowser}=require('./browser.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const BASE=process.env.GRAYBOX_BASE_URL||'http://127.0.0.1:4322',OUT=path.resolve(process.env.GRAYBOX_EVIDENCE_DIR||'graybox-mvp/output/mainline-compatibility');fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch({headless:true,executablePath:resolveBrowser()}),m=await import('../public/genesis-world/model.js'),f=require('../public/genesis-world/field.json'),checks=[],errors=[];let failure;
try{
 for(const [name,url,key,fixture] of [['legacy','?world=legacy','graybox-genesis-passage-v5',f],['parts','?study=parts','graybox-genesis-parts-wip-v1',f],['grid','?field=grid','graybox-genesis-framework-v2',require('../public/genesis-lab/fixture.json')]]){
  const c=await b.newContext({viewport:{width:1200,height:900}}),p=await c.newPage(),initial={world:m.createWorld(fixture,115),observer:m.createObserver(),paused:true};
  await c.addInitScript(({key,initial})=>localStorage.setItem(key,JSON.stringify(initial)),{key,initial});p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  await p.goto(BASE+'/genesis-world/index.html'+url);await p.waitForFunction(()=>window.__genesisWorld);assert.equal(await p.evaluate(()=>window.__genesisWorld.storageKey),key);assert.equal(await p.evaluate(()=>window.__genesisWorld.stats().passages.length),0);assert(await p.locator('#objects').isHidden());
  const before=await p.evaluate(()=>({world:window.__genesisWorld.snapshot().world,pose:window.__genesisWorld.pose()}));await p.keyboard.down('w');await p.waitForTimeout(450);await p.keyboard.up('w');await p.waitForTimeout(500);const after=await p.evaluate(()=>({world:window.__genesisWorld.snapshot().world,pose:window.__genesisWorld.pose(),calls:window.__genesisWorld.stats().drawCalls}));
  assert.deepEqual(after.world,before.world);assert.notDeepEqual(after.pose,before.pose);assert(after.calls>0);assert.equal(await p.evaluate(()=>localStorage.getItem('graybox-genesis-mainline-v6')),null);await p.screenshot({path:path.join(OUT,name+'.png')});await c.close();
  checks.push(name+' retains its own key and world; actual W moves and renders, no mainline geometry or save leaks into the historical entry');
 }
 assert.deepEqual(errors,[]);
}catch(e){failure=e;}finally{const result={status:failure?'FAIL':'PASS',checks,errors,failure:failure?.stack??null};fs.writeFileSync(path.join(OUT,'compatibility-result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));await b.close();}if(failure)throw failure;
})().catch(e=>{console.error(e);process.exitCode=1});
