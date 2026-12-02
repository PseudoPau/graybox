const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const fixture=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../public/genesis-lab/fixture.json')));
test('Seed and interventions reproduce all material consequences',async()=>{
  const {createEcology,intervene,evolve}=await import('../public/genesis-lab/ecology.js');
  const run=seed=>{const s=createEcology(fixture,seed);for(let t=0;t<80;t++){if(t===5)intervene(s,fixture,57,'wet');if(t===10)intervene(s,fixture,57,'seed');evolve(s,fixture);}return s;};
  assert.deepEqual(run(41),run(41));assert.notDeepEqual(run(41).cells,run(42).cells);
});
test('Contact removes material; wetness diffuses; seeding has provenance',async()=>{
  const {createEcology,intervene,evolve,neighbors}=await import('../public/genesis-lab/ecology.js');const s=createEcology(fixture,10),i=57;
  for(let n=0;n<12;n++)intervene(s,fixture,i,'touch');evolve(s,fixture);
  assert.equal(s.cells[i].alive,false);assert(s.events.some(e=>e.kind==='fracture'&&e.id===s.cells[i].id));
  const j=neighbors(fixture,i).find(j=>s.cells[j].alive);intervene(s,fixture,j,'wet');const wet=s.cells[j].wet;evolve(s,fixture);
  assert(s.cells[j].wet<wet);intervene(s,fixture,j,'seed');
  assert.equal(s.cells[j].kind,3);assert.equal(s.cells[j].parent,'visitor');
  const child=s.cells.find(c=>c.parent===s.cells[j].id);assert(child);assert(child.alive);
});
test('Simulation persists at a bounded size and never invents lost events',async()=>{
  const {createEcology,evolve}=await import('../public/genesis-lab/ecology.js');const s=createEcology(fixture,2);
  for(let i=0;i<400;i++)evolve(s,fixture);assert.equal(s.cells.length,120);assert(s.events.length<=80);assert(s.cells.every(c=>c.health>=0&&c.health<=1&&c.wet>=0&&c.wet<=1));
  const restored=JSON.parse(JSON.stringify(s));evolve(s,fixture);evolve(restored,fixture);assert.deepEqual(restored,s);
});
