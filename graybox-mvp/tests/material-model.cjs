const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../public/genesis-lab');
const fixture=JSON.parse(fs.readFileSync(path.join(root,'fixture.json')));
const load=()=>import('../public/genesis-lab/model.js');
test('Observer and navigation preserve matter; world and time change it',async()=>{
  const {initialState,applyAction,matter}=await load();let s=initialState();const original=matter(fixture,s);
  for(const [type,value] of [['eye',65],['node',0],['node',7],['travel',.72]])s=applyAction(s,type,value);
  assert.deepEqual(matter(fixture,s),original);
  s=applyAction(s,'world',75);assert.notDeepEqual(matter(fixture,s),original);
  const clustered=matter(fixture,s);s=applyAction(s,'tick',1);assert.notDeepEqual(matter(fixture,s),clustered);
});
test('Fixture replay is deterministic, immutable and keeps stable ids',async()=>{
  const {initialState,applyAction,matter}=await load();const original=initialState();
  const replay=()=>fixture.actions.reduce((s,a)=>applyAction(s,a.type,a.value),original);
  assert.deepEqual(replay(),replay());assert.equal(original.seq,0);
  assert.deepEqual(matter(fixture,replay()).map(p=>p.id),fixture.cells.map(p=>p.id));
  assert.deepEqual(replay().events.map(e=>e.id),[1,2,3,4,5]);
});
test('Invalid inputs are rejected and malformed storage resets safely',async()=>{
  const {initialState,applyAction,restoreState}=await load();
  for(const [type,value] of [['eye',NaN],['world',101],['node',8],['travel',-1],['tick',.5],['unknown',0]])assert.throws(()=>applyAction(initialState(),type,value));
  for(const value of [null,{version:1}, {...initialState(),world:'75'},{...initialState(),progress:Infinity},{...initialState(),events:Array(81)}])assert.deepEqual(restoreState(value),initialState());
});
test('Event retention preserves absolute sequence while capping the local log',async()=>{
  const {initialState,applyAction}=await load();let s=initialState();for(let i=0;i<100;i++)s=applyAction(s,'tick',1);
  assert.equal(s.events.length,80);assert.equal(s.events[0].id,21);assert.equal(s.seq,100);
});
