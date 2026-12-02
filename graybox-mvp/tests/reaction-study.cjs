const {chromium}=require('./browser.cjs').requirePlaywright(),{resolveBrowser}=require('./browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const BASE=process.env.GRAYBOX_BASE_URL||'http://127.0.0.1:4320',OUT=path.resolve(process.env.GRAYBOX_EVIDENCE_DIR||path.join(__dirname,'../output/reaction-study'));
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:resolveBrowser()});
 const c=await b.newContext({viewport:{width:1440,height:960}}),p=await c.newPage(),errors=[],checks=[];let failure;
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 const ready=()=>p.waitForFunction(()=>!!window.__reactionStudy),snapshot=()=>p.evaluate(()=>window.__reactionStudy.snapshot());
 const shot=name=>p.screenshot({path:path.join(OUT,name+'.png'),fullPage:true});
 const target=()=>p.evaluate(()=>{
  const s=window.__reactionStudy;
  for(let i=0;i<120;i++){const q=s.project(i);if(q.visible&&q.x>160&&q.x<innerWidth-80&&q.y>100&&q.y<innerHeight-150){const hit=s.pick(q.x,q.y);if(hit)return {x:q.x,y:q.y,index:hit.index};}}
  return null;
 });
 try{
  await p.goto(BASE+'/genesis-lab/index.html?seed=20261202');await ready();
  assert.equal(await p.locator('input[type=range]:visible').count(),0);assert.equal(await p.locator('button:visible').count(),4);
  assert(!(await p.locator('#read').isVisible()));assert(!(await p.locator('.intro').isVisible()));assert(!(await p.locator('#nodes').isVisible()));
  await shot('exploration-before');checks.push('Default surface: 3 actions and pause; no sliders, slogans, placeholder nodes or unrelated author-text entry');
  const first=await snapshot();await p.waitForTimeout(700);assert((await snapshot()).tick>first.tick);
  const hit=await target();assert(hit,'Real visible material must be pointer accessible');
  const before=await snapshot();await p.mouse.move(hit.x,hit.y);await p.mouse.down();await p.waitForTimeout(1600);await p.mouse.up();
  const touched=await snapshot();assert(touched.actions.some(a=>a.tool==='touch'));assert(touched.cells.some((cell,i)=>cell.health<before.cells[i].health));
  await shot('exploration-contact');checks.push('Real held contact erodes matter; simulation continues without parameter controls');
  await p.locator('[data-tool=wet]').click();const q=await target();await p.mouse.move(q.x,q.y);await p.mouse.down();await p.waitForTimeout(450);await p.mouse.up();
  assert((await snapshot()).actions.some(a=>a.tool==='wet'));await shot('exploration-wet');
  await p.locator('[data-tool=seed]').click();const r=await target();await p.mouse.move(r.x,r.y);await p.mouse.down();await p.waitForTimeout(400);await p.mouse.up();
  assert((await snapshot()).cells.some(c=>c.parent==='visitor'));await p.waitForTimeout(4000);await shot('exploration-growth');
  checks.push('Real wetting and seeding leave material state, provenance and delayed consequences');
  await p.locator('.simple-pause').click();assert(await p.evaluate(()=>window.__reactionStudy.paused()));const saved=await snapshot();
  await p.waitForTimeout(300);assert.deepEqual(await snapshot(),saved);await p.reload();await ready();await p.locator('.simple-pause').click();
  const restored=await snapshot();assert.equal(restored.seed,saved.seed);assert.deepEqual(restored.actions,saved.actions);
  checks.push('Pause freezes simulation; actual localStorage reload retains seed and interventions (visible time resumes)');
  const beforePose=await p.evaluate(()=>window.__reactionStudy.pose());await p.mouse.move(700,400);await p.mouse.wheel(0,-400);
  assert.notDeepEqual(await p.evaluate(()=>window.__reactionStudy.pose()),beforePose);
  checks.push('Wheel changes approach without a navigation slider');
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await shot('exploration-mobile');
  assert.equal(await p.locator('button:visible').count(),4);assert.deepEqual(errors,[]);checks.push('Narrow viewport fits with the same four controls; no runtime/resource errors');
 }catch(e){failure=e;await shot('reaction-failure').catch(()=>{});}
 finally{const result={status:failure?'FAIL':'PASS',passed:checks.length,checks,errors,at:new Date().toISOString(),failure:failure?.stack||null};fs.writeFileSync(path.join(OUT,'reaction-result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));await b.close();}
 if(failure)throw failure;
})().catch(e=>{console.error(e);process.exitCode=1});
