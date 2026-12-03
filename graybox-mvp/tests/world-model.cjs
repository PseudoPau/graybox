const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'../public/genesis-lab/fixture.json'))),api=()=>import('../public/genesis-world/model.js');
test('Navigation, camera, scope and three lenses do not mutate world or event history',async()=>{
 const m=await api(),w=m.createWorld(fixture,101),before=JSON.stringify(w);let o=m.createObserver();
 for(let n=0;n<8;n++){o=m.observe(o,'jump',n,fixture);o=m.observe(o,'lens',['form','water','lineage'][n%3],fixture);o=m.observe(o,'travel',n+.13,fixture);}
 o=m.observe(o,'enter',null,fixture);o=m.observe(o,'exit',null,fixture);o=m.observe(o,'camera',{position:[1,2,3],target:[0,0,0]},fixture);
 assert.equal(JSON.stringify(w),before);assert.equal(w.events.length,0);
});
test('All recognition layers preserve world coordinates, identity and real surface/adjacency data',async()=>{
 const m=await api(),w=m.createWorld(fixture,101),o=m.createObserver(),signatures=new Set();
 for(let n=0;n<8;n++){const view=m.layout(w,fixture,o,n);assert.equal(view.length,120);assert.deepEqual(view.map(p=>p.index),Array.from({length:120},(_,i)=>i));signatures.add(JSON.stringify(view.map(p=>p.position)));}
 assert.equal(signatures.size,1);const room=m.layout(w,fixture,o,4);assert(room.filter(p=>p.local).length<=7);
 const surface=m.layout(w,fixture,o,6);for(const p of surface)assert.equal(p.surface,m.exposed(w,fixture,p.index));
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

test('One shared clock drives daylight, rain exposure and world events without visitor actions',async()=>{
 const m=await api(),w=m.createWorld(fixture,20261203),top=m.rainExposed(w,fixture),lower=fixture.cells.findIndex((p,i)=>w.eco.cells[i].alive&&!top.includes(i));
 const before=m.weather(w);for(let t=0;t<160;t++)m.advance(w,fixture);
 assert(m.weather(w).raining);assert(top.some(i=>w.eco.cells[i].wet>.12));assert(top.some(i=>w.eco.cells[i].rainTick!==undefined));assert.equal(w.eco.cells[lower].rainTick,undefined);
 assert.equal(w.eco.actions.length,0);assert(w.events.some(e=>e.kind==='rain-start'&&e.target===null));
 for(let t=160;t<400;t++)m.advance(w,fixture);assert(m.weather(w).night);assert(m.weather(w).daylight<before.daylight+.01);
 for(let t=400;t<513;t++)m.advance(w,fixture);assert(w.events.some(e=>e.kind==='rain-end'));assert(w.events.some(e=>e.kind==='sunset'));assert(w.events.some(e=>e.kind==='sunrise'));
 assert(m.restoreWorld(JSON.parse(JSON.stringify(w)),fixture));
});
test('Migration adds a shared climate while preserving old text, clock and sources',async()=>{
 const m=await api(),old=m.createWorld(fixture,11);m.inscribe(old,fixture,57,'已有的字条');old.schema=1;delete old.climate;
 const before=JSON.stringify(old),next=m.restoreWorld(old,fixture);assert.equal(JSON.stringify(old),before);assert.equal(next.schema,2);assert.deepEqual(next.notes,old.notes);assert.equal(next.climate.epoch,old.eco.tick);
});
test('Sparse field retains source identity, short local bonds and one stable spatial embedding across recognition views',async()=>{
 const m=await api(),{neighbors}=await import('../public/genesis-lab/ecology.js'),f=JSON.parse(fs.readFileSync(path.join(__dirname,'../public/genesis-world/field.json'))),w=m.createWorld(f,20261203),o=m.createObserver();
 assert.deepEqual(f.cells.map(c=>c.id),fixture.cells.map(c=>c.id));assert(f.cells.some(c=>c.shape.some(v=>v!==1)));assert(Math.max(...f.cells.map(c=>c.position[2]))-Math.min(...f.cells.map(c=>c.position[2]))>30);
 const positions=m.layout(w,f,o,0).map(p=>p.position);for(let n=1;n<8;n++)assert.deepEqual(m.layout(w,f,o,n).map(p=>p.position),positions);
 for(let i=0;i<f.cells.length;i++)for(const j of neighbors(f,i)){assert.equal(f.cells[i].group,f.cells[j].group);assert(Math.hypot(...f.cells[i].position.map((v,k)=>v-f.cells[j].position[k]))<1.9);}
 const exposed=m.rainExposed(w,f),sheltered=f.cells.findIndex((c,i)=>w.eco.cells[i].alive&&!exposed.includes(i));assert(sheltered>=0);
 for(let i=0;i<160;i++)m.advance(w,f);assert(exposed.some(i=>w.eco.cells[i].rainTick!==undefined&&w.eco.cells[i].wet>.1));assert.equal(w.eco.cells[sheltered].rainTick,undefined);
 const note=m.inscribe(w,f,57,'来源保留');const copy=m.restoreWorld(w,fixture);assert.equal(copy.notes[0].source,note.source);assert.equal(copy.eco.tick,w.eco.tick);
});
