const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const fixture=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../public/genesis-lab/fixture.json')));
const model=()=>import('../public/genesis-lab/ecology.js');
test('Seed and interventions reproduce material consequences; different seeds differ',async()=>{
  const {createEcology,intervene,evolve}=await model();
  const run=seed=>{const s=createEcology(fixture,seed);for(let t=0;t<160;t++){if(t%16===0)intervene(s,fixture,57,'wet');if(t===10)intervene(s,fixture,57,'seed');evolve(s,fixture);}return s;};
  assert.deepEqual(run(41),run(41));assert.notDeepEqual(run(41).cells,run(42).cells);
});
test('Contact leaves a scar, eventually exposes a void; copper resists more',async()=>{
  const {createEcology,intervene,evolve}=await model();const s=createEcology(fixture,10),i=57,j=58;
  s.cells[i].kind=0;s.cells[j].kind=1;s.cells[i].health=s.cells[j].health=1;
  intervene(s,fixture,i,'touch');intervene(s,fixture,j,'touch');assert(s.cells[i].health<s.cells[j].health);assert(s.cells[i].scar>0);
  for(let n=0;n<15;n++)intervene(s,fixture,i,'touch');evolve(s,fixture);
  assert.equal(s.cells[i].alive,false);assert(s.events.some(e=>e.kind==='fracture'&&e.id===s.cells[i].id));
});
test('Dry seed does not convert or wet substrate; waits, fails, can be retried',async()=>{
  const {createEcology,intervene,evolve}=await model();const s=createEcology(fixture,10),i=57,kind=s.cells[i].kind;
  intervene(s,fixture,i,'seed');assert.equal(s.cells[i].kind,kind);assert.equal(s.cells[i].wet,0);assert.equal(s.cells[i].growth,0);
  const count=s.actions.length;assert.equal(intervene(s,fixture,i,'seed'),false);assert.equal(s.actions.length,count);
  for(let t=0;t<79;t++)evolve(s,fixture);assert(s.cells[i].seeded);assert.equal(s.cells[i].growth,0);
  evolve(s,fixture);assert(s.cells[i].failed);assert(!s.cells[i].seeded);assert(s.events.some(e=>e.kind==='seed-failed'));
  intervene(s,fixture,i,'wet');intervene(s,fixture,i,'seed');for(let t=0;t<23;t++)evolve(s,fixture);assert.equal(s.cells[i].growth,0);
  evolve(s,fixture);assert(s.cells[i].growth>0);assert.equal(s.cells[i].kind,kind);assert(s.events.some(e=>e.kind==='germinate'));assert.equal(s.cells[i].parent,'visitor');
});
test('Wetness travels through living adjacency; growth enters empty neighbor with real parent',async()=>{
  const {createEcology,intervene,evolve,neighbors}=await model();const s=createEcology(fixture,10),i=57,near=neighbors(fixture,i),empty=near[0];
  Object.assign(s.cells[empty],{alive:false,wet:0,health:0});
  intervene(s,fixture,i,'wet');assert.equal(s.cells[empty].wet,0);
  const j=near.find(j=>s.cells[j].alive);assert(s.cells[j].wet>0);
  intervene(s,fixture,i,'seed');for(let t=0;t<500&&!s.events.some(e=>e.kind==='sprout');t++){if(t%8===0)intervene(s,fixture,i,'wet');evolve(s,fixture);}
  const event=s.events.find(e=>e.kind==='sprout');assert(event);const child=s.cells.find(c=>c.id===event.id);assert.equal(child.parent,s.cells[i].id);assert(child.alive&&child.growth>0);
});
test('State is bounded and JSON reload continues identical stochastic evolution',async()=>{
  const {createEcology,evolve,intervene}=await model();const s=createEcology(fixture,2);
  for(let i=0;i<700;i++){if(i%4===0)intervene(s,fixture,57,'wet');evolve(s,fixture);}
  assert.equal(s.cells.length,120);assert(s.events.length<=80&&s.actions.length<=512);assert(s.cells.every(c=>c.health>=0&&c.health<=1&&c.wet>=0&&c.wet<=1&&c.growth>=0&&c.growth<=1));
  const restored=JSON.parse(JSON.stringify(s));evolve(s,fixture);evolve(restored,fixture);assert.deepEqual(restored,s);
});
test('v1 migration preserves source, actions, empty cells and provenance; corrupt states rejected',async()=>{
  const {createEcology,upgradeEcology}=await model();const s=createEcology(fixture,42);s.schema=1;s.cells[57].kind=3;s.cells[58].alive=false;s.cells[57].parent='visitor';
  for(const c of s.cells)for(const k of ['scar','seeded','seedAge','growth','failed'])delete c[k];
  const before=JSON.stringify(s),v2=upgradeEcology(s,fixture);assert.equal(JSON.stringify(s),before);assert.equal(v2.schema,2);assert(v2.cells[57].growth>0);assert.equal(v2.cells[57].parent,'visitor');assert.equal(v2.cells[58].alive,false);
  s.cells[0].health=null;assert.equal(upgradeEcology(s,fixture),null);assert.equal(upgradeEcology({},fixture),null);
});
