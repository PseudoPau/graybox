const {chromium}=require('./browser.cjs').requirePlaywright(),{resolveBrowser}=require('./browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const BASE=process.env.GRAYBOX_BASE_URL||'http://127.0.0.1:4320',OUT=path.resolve(process.env.GRAYBOX_EVIDENCE_DIR||path.join(__dirname,'../output/reaction-study'));
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'../public/genesis-lab/fixture.json')));
const KEY='graybox-g1-reaction-study-v2',OLD='graybox-g1-reaction-study-v1';
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const {createEcology}=await import('../public/genesis-lab/ecology.js');
 const b=await chromium.launch({headless:true,executablePath:resolveBrowser()});
 const c=await b.newContext({viewport:{width:1440,height:960},hasTouch:true,...(process.env.GRAYBOX_RECORD?{recordVideo:{dir:OUT,size:{width:960,height:640}}}:{})}),p=await c.newPage(),errors=[],checks=[];let failure;
 await c.addInitScript(({key,initial})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(initial));},{key:KEY,initial:createEcology(fixture,20261203)});
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 const ready=()=>p.waitForFunction(()=>!!window.__reactionStudy),snapshot=()=>p.evaluate(()=>window.__reactionStudy.snapshot());
 const shot=name=>p.screenshot({path:path.join(OUT,name+'.png'),fullPage:true});
 const target=(exclude=-1)=>p.evaluate(exclude=>{
  const s=window.__reactionStudy,state=s.snapshot();
  for(let i=0;i<120;i++){const q=s.project(i);if(i!==exclude&&state.cells[i].kind===0&&q.visible&&q.x>250&&q.x<innerWidth-180&&q.y>180&&q.y<innerHeight-250){const hit=s.pick(q.x,q.y);if(hit?.index===i)return {x:q.x,y:q.y,index:i};}}
  return null;
 },exclude);
 try{
  await p.goto(BASE+'/genesis-lab/index.html');await ready();
  assert.equal(await p.locator('input[type=range]:visible').count(),0);assert.equal(await p.locator('button:visible').count(),4);
  assert(!(await p.locator('#read').isVisible()));assert(!(await p.locator('.intro').isVisible()));assert(!(await p.locator('#nodes').isVisible()));
  assert.match(await p.locator('.gesture-hint').innerText(),/按住表面磨蚀/);
  const hit=await target();assert(hit,'Visible chalk must be pointer accessible');await p.mouse.move(hit.x,hit.y);await shot('01-contact-target');
  checks.push('Four default controls, contextual verb and real raycast target; no sliders, unrelated text or placeholder navigation');
  const actionCount=(await snapshot()).actions.length;await p.mouse.click(hit.x,hit.y);assert.equal((await snapshot()).actions.length,actionCount+1,'Short contact must leave one real intervention');
  await p.mouse.down();await p.waitForTimeout(600);await p.mouse.up();const worn=await snapshot();assert(worn.cells[hit.index].scar>0&&worn.cells[hit.index].health<.85);
  assert.match(await p.locator('.material-inspect').innerText(),/磨痕|松脱/);await shot('02-scar');
  await p.mouse.down();await p.waitForFunction(i=>!window.__reactionStudy.snapshot().cells[i].alive,hit.index,{timeout:7000});await p.mouse.up();
  assert((await snapshot()).events.some(e=>e.kind==='fracture'&&e.id===worn.cells[hit.index].id));await shot('03-exposed-interior');
  checks.push('Held contact leaves visible/local scar, then recorded fracture and exposed interior; release is not required to see feedback');
  const dry=await target(hit.index);assert(dry);await p.locator('[data-tool=seed]').click();await p.mouse.click(dry.x,dry.y);
  let state=await snapshot();assert(state.cells[dry.index].seeded);assert.equal(state.actions.filter(a=>a.index===dry.index&&a.tool==='seed').length,1);assert.equal(state.cells[dry.index].growth,0);assert.equal(state.cells[dry.index].kind,0);assert.equal(state.cells[dry.index].wet,0);
  await shot('04-dry-seed-attached');await p.waitForFunction(i=>window.__reactionStudy.snapshot().cells[i].failed,dry.index,{timeout:16000});
  assert((await snapshot()).events.some(e=>e.kind==='seed-failed'));await shot('05-dry-seed-failed');
  checks.push('A real short seed click deposits once without instant material conversion or free water; dry seed visibly fails after waiting');
  await p.locator('[data-tool=wet]').click();await p.mouse.move(dry.x,dry.y);await p.mouse.down();await p.waitForTimeout(800);await p.mouse.up();
  assert((await snapshot()).cells[dry.index].wet>.5);await shot('06-water-and-spread');
  await p.locator('[data-tool=seed]').click();await p.mouse.click(dry.x,dry.y);assert.equal((await snapshot()).cells[dry.index].growth,0);
  await p.waitForFunction(i=>window.__reactionStudy.snapshot().cells[i].growth>0,dry.index,{timeout:12000});await shot('07-germination');
  // Re-wet the same root: enough time and moisture for a measurable living structure.
  await p.locator('[data-tool=wet]').click();await p.mouse.move(dry.x,dry.y);await p.mouse.down();await p.waitForTimeout(900);await p.mouse.up();await p.waitForTimeout(5000);
  const grown=await snapshot();assert(grown.cells[dry.index].growth>.12);assert.equal(grown.cells[dry.index].parent,'visitor');assert.equal(grown.cells[dry.index].kind,0);await shot('08-growing-on-substrate');
  checks.push('Same failed location can be wetted and reseeded; delayed germination and growth preserve the substrate and visitor provenance');
  // Multi-touch camera gesture must not paint. CDP drives Chromium input, not DOM event mocks.
  const client=await c.newCDPSession(p),beforeGesture=(await snapshot()).actions.length;
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:dry.x,y:dry.y,id:1},{x:dry.x+60,y:dry.y,id:2}]});
  await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:dry.x-20,y:dry.y,id:1},{x:dry.x+90,y:dry.y+30,id:2}]});
  await p.waitForTimeout(250);await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal((await snapshot()).actions.length,beforeGesture);
  const beforePose=await p.evaluate(()=>window.__reactionStudy.pose());await p.mouse.move(700,400);await p.mouse.wheel(0,-160);assert.notDeepEqual(await p.evaluate(()=>window.__reactionStudy.pose()),beforePose);
  checks.push('Real browser two-finger input does not deposit matter; wheel approaches without a slider');
  await p.locator('.simple-pause').click();const saved=await snapshot();await p.waitForTimeout(400);assert.deepEqual(await snapshot(),saved);await shot('09-paused-traces');
  await p.reload();await ready();await p.locator('.simple-pause').click();const restored=await snapshot();assert.equal(restored.seed,saved.seed);assert.deepEqual(restored.actions,saved.actions);assert(restored.cells[dry.index].growth>0);
  checks.push('Pause freezes all simulation; reload retains intervention history, attached growth and original seed');
  await p.locator('.another').click();const next=await snapshot();assert.notEqual(next.seed,saved.seed);await p.locator('.simple-pause').click();await p.locator('.previous').click();const back=await snapshot();assert.equal(back.seed,saved.seed);assert.deepEqual(back.actions,saved.actions);
  checks.push('New material archives the current experiment; swapping back restores it without deleting the earlier version');
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(250);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(await p.locator('button:visible').count(),4);await shot('10-narrow-viewport');
  await p.goto(BASE+'/genesis-lab/index.html?seed=91');await ready();
  // Normal pagehide saves the final live tick; compare after that boundary.
  const stored=await p.evaluate(key=>localStorage.getItem(key),KEY);
  await p.waitForTimeout(1200);assert.equal((await snapshot()).seed,91);assert.equal(await p.evaluate(key=>localStorage.getItem(key),KEY),stored,'Isolated review must not write the normal save slot');
  checks.push('Narrow viewport keeps four controls; an explicit seed query is isolated and cannot overwrite the normal saved experiment');
  // A separate browser origin store verifies migration through the real loader.
  const old=createEcology(fixture,66);old.schema=1;old.cells[57].kind=3;old.cells[57].parent='visitor';old.cells[58].alive=false;
  for(const cell of old.cells)for(const k of ['scar','seeded','seedAge','growth','failed'])delete cell[k];
  const c2=await b.newContext(),p2=await c2.newPage();await c2.addInitScript(({key,old})=>localStorage.setItem(key,JSON.stringify(old)),{key:OLD,old});await p2.goto(BASE+'/genesis-lab/index.html');await p2.waitForFunction(()=>window.__reactionStudy);
  const migrated=await p2.evaluate(()=>window.__reactionStudy.snapshot());assert.equal(migrated.schema,2);assert.equal(migrated.seed,66);assert.equal(migrated.cells[58].alive,false);assert(migrated.cells[57].growth>0);assert.equal(await p2.evaluate(key=>localStorage.getItem(key),OLD),JSON.stringify(old));await c2.close();
  assert.deepEqual(errors,[]);checks.push('Real v1 loader preserves the old entry and provenance while creating v2; no page/resource errors');
 }catch(e){failure=e;await shot('reaction-failure').catch(()=>{});}
 finally{const video=p.video();await c.close();if(video)fs.renameSync(await video.path(),path.join(OUT,'readable-reactions.webm'));const result={status:failure?'FAIL':'PASS',passed:checks.length,checks,errors,at:new Date().toISOString(),failure:failure?.stack||null};fs.writeFileSync(path.join(OUT,'reaction-result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));await b.close();}
 if(failure)throw failure;
})().catch(e=>{console.error(e);process.exitCode=1});
