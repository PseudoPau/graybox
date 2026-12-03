const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'../public/genesis-lab/fixture.json'))),api=()=>import('../public/genesis-world/model.js');
test('Navigation, camera, scope and three lenses do not mutate world or event history',async()=>{
 const m=await api(),w=m.createWorld(fixture,101),before=JSON.stringify(w);let o=m.createObserver();
 for(let n=0;n<8;n++){o=m.observe(o,'jump',n,fixture);o=m.observe(o,'lens',['form','water','lineage'][n%3],fixture);o=m.observe(o,'travel',n+.13,fixture);}
 o=m.observe(o,'enter',null,fixture);o=m.observe(o,'exit',null,fixture);o=m.observe(o,'camera',{position:[1,2,3],target:[0,0,0]},fixture);
 assert.equal(JSON.stringify(w),before);assert.equal(w.events.length,0);
});
test('All eight data views preserve identities; their organization is distinct and exposure is real',async()=>{
 const m=await api(),w=m.createWorld(fixture,101),o=m.createObserver(),signatures=new Set();
 for(let n=0;n<8;n++){const view=m.layout(w,fixture,o,n);assert.equal(view.length,120);assert.deepEqual(view.map(p=>p.index),Array.from({length:120},(_,i)=>i));signatures.add(JSON.stringify(view));}
 assert.equal(signatures.size,8);const room=m.layout(w,fixture,o,4);assert(room.filter(p=>p.visible).length<=7);
 const surface=m.layout(w,fixture,o,6);for(const p of surface)if(p.visible)assert(m.exposed(w,fixture,p.index));
 w.eco.cells[58].parent=w.eco.cells[57].id;w.eco.cells[59].parent='visitor';
 assert.deepEqual(m.lineageEdges(w,fixture),[[58,57]],'Source edges must come from actual parent IDs, never adjacency or an invented visitor cell');
});
test('Jump back restores prior scope, selection, lens and exact camera',async()=>{
 const m=await api();let o=m.createObserver();o=m.observe(o,'focus',58,fixture);o=m.observe(o,'enter',null,fixture);o=m.observe(o,'lens','water',fixture);o=m.observe(o,'camera',{position:[2,4,8],target:[1,0,0]},fixture);
 const before=structuredClone(o);o=m.observe(o,'jump',0,fixture);o=m.observe(o,'back',null,fixture);
 assert.equal(o.travel,before.travel);assert.deepEqual(o.scope,before.scope);assert.equal(o.focus,58);assert.equal(o.lens,'water');assert.deepEqual(o.camera,before.camera);
});
test('Remote action changes the same material regardless of recognition node; time produces real consequences',async()=>{
 const m=await api(),w=m.createWorld(fixture,101),before=w.eco.cells[57].health;
 let o=m.observe(m.createObserver(),'jump',0,fixture);assert.equal(o.travel,0);m.act(w,fixture,57,'touch');assert(w.eco.cells[57].health<before);assert.equal(w.events.at(-1).kind,'touch');
 m.act(w,fixture,57,'wet');m.act(w,fixture,57,'seed');m.advance(w,fixture,24);assert(w.eco.cells[57].growth>0);assert(w.events.some(e=>e.kind==='germinate'&&e.actor==='world'));
});
test('Writing creates a persistent source-bound object; text remains literal and traceable across fracture',async()=>{
 const m=await api(),w=m.createWorld(fixture,101),text='<img src=x onerror=alert(1)> 我看见了什么？';
 const note=m.inscribe(w,fixture,57,text);assert.equal(note.source,fixture.cells[57].id);assert.equal(note.text,text);assert.equal(w.events.at(-1).note,note.id);
 for(let i=0;i<30;i++)m.act(w,fixture,57,'touch');m.advance(w,fixture);assert(!w.eco.cells[57].alive);assert.deepEqual(w.notes[0],note);assert(m.traces(w,57).some(e=>e.kind==='inscribe'));
 const restored=m.restoreWorld(JSON.parse(JSON.stringify(w)),fixture);assert.deepEqual(restored,w);
});
test('Invalid inputs reject, retained events bound and old notes never silently discarded',async()=>{
 const m=await api(),w=m.createWorld(fixture,101);assert.throws(()=>m.inscribe(w,fixture,57,''));assert.throws(()=>m.inscribe(w,fixture,57,'x'.repeat(501)));assert.throws(()=>m.act(w,fixture,-1,'wet'));assert.throws(()=>m.observe(m.createObserver(),'jump',8,fixture));
 for(let n=0;n<32;n++)m.inscribe(w,fixture,57,'字条 '+n);assert.throws(()=>m.inscribe(w,fixture,57,'第33张'));assert.equal(w.notes[0].text,'字条 0');
 for(let n=0;n<250;n++)m.act(w,fixture,57,'wet');assert.equal(w.events.length,200);assert(w.seq>200);assert.equal(m.restoreWorld({...w,notes:null},fixture),null);
});
test('Round trip resumes deterministic world; corrupt observer does not destroy valid material',async()=>{
 const m=await api(),w=m.createWorld(fixture,101);m.act(w,fixture,57,'wet');m.act(w,fixture,57,'seed');m.advance(w,fixture,40);
 const restored=m.restoreWorld(JSON.parse(JSON.stringify(w)),fixture);m.advance(w,fixture,30);m.advance(restored,fixture,30);assert.deepEqual(restored,w);
 assert.deepEqual(m.restoreObserver({travel:Infinity},fixture),m.createObserver());
});
