import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createLedger} from '../ledger.mjs';
import {createGrayboxServer} from '../server.mjs';
const secret='a'.repeat(64);
async function fixture(t){const directory=await fs.mkdtemp(path.join(os.tmpdir(),'graybox-ledger-'));t.after(()=>fs.rm(directory,{recursive:true,force:true}));let clock=Date.now();const options={directory,secret,now:()=>clock};return {directory,options,store:await createLedger(options),advance(ms){clock+=ms;}};}
test('real disk persistence, pending moderation and public-field privacy',async t=>{
 const f=await fixture(t),token=f.store.challenge('visitor');f.advance(3000);const posted=await f.store.submit({signature:'Visitor',message:'A real persisted test entry.',token},'visitor');assert.equal(posted.status,'pending');assert.deepEqual(f.store.list(),[]);
 const restarted=await createLedger(f.options);assert.equal(restarted.pending(secret).length,1);await restarted.moderate(secret,posted.id,'approved');const messages=restarted.list();assert.equal(messages.length,1);assert.deepEqual(Object.keys(messages[0]),['id','signature','message','createdAt']);assert.equal((await createLedger(f.options)).list()[0].message,'A real persisted test entry.');assert.equal((await fs.stat(path.join(f.directory,'messages.json'))).mode&0o777,0o600);
});
test('signed wait/replay/client checks and serialized concurrent submissions',async t=>{
 const f=await fixture(t),token=f.store.challenge('visitor'),input={signature:'Name',message:'Body',token};await assert.rejects(f.store.submit(input,'visitor'),{status:400});f.advance(3000);await assert.rejects(f.store.submit(input,'other visitor'),{status:400});
 const results=await Promise.allSettled([f.store.submit(input,'visitor'),f.store.submit(input,'visitor')]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(results.find(r=>r.status==='rejected').reason.status,429);assert.equal(f.store.pending(secret).length,1);
 f.advance(61000);const newer=f.store.challenge('visitor');f.advance(3000);await f.store.submit({...input,token:newer},'visitor');assert.equal(f.store.pending(secret).length,2);
});
test('server validation, honeypot and moderation authorization',async t=>{
 const f=await fixture(t),token=f.store.challenge('visitor');f.advance(3000);
 for(const patch of [{signature:''},{message:'x'.repeat(801)},{website:'spam'},{message:'https://one.example https://two.example'}])await assert.rejects(f.store.submit({signature:'Name',message:'Body',token,...patch},'visitor'),{status:400});
 assert.throws(()=>f.store.pending('wrong'),{status:401});assert.throws(()=>f.store.moderate('wrong','missing','approved'),{status:401});assert.throws(()=>f.store.moderate(secret,'missing','other'),{status:400});assert.deepEqual(f.store.list(),[]);
});
test('corrupt data fails closed and the original bytes are retained',async t=>{
 const f=await fixture(t),file=path.join(f.directory,'messages.json');await fs.writeFile(file,'not json');await assert.rejects(createLedger(f.options));assert.equal(await fs.readFile(file,'utf8'),'not json');
});
test('HTTP origin enforcement, actual storage submission, private admin and unavailable mode',async t=>{
 const f=await fixture(t),app=createGrayboxServer({port:0,ledger:f.store,publicOrigin:'http://graybox.test'});await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));t.after(()=>app.close());const base=`http://127.0.0.1:${app.server.address().port}`;
 let r=await fetch(base+'/api/graybox/ledger');assert.equal(r.status,200);assert.equal((await r.json()).available,true);const {token}=await (await fetch(base+'/api/graybox/ledger/challenge')).json();f.advance(3000);const body=JSON.stringify({signature:'HTTP visitor',message:'Persisted via HTTP.',token});
 r=await fetch(base+'/api/graybox/ledger',{method:'POST',headers:{Origin:'http://other.test','Content-Type':'application/json'},body});assert.equal(r.status,403);
 r=await fetch(base+'/api/graybox/ledger',{method:'POST',headers:{Origin:'http://graybox.test','Content-Type':'application/json'},body});assert.equal(r.status,202);const posted=await r.json();assert.equal((await (await fetch(base+'/api/graybox/ledger')).json()).messages.length,0);
 assert.equal((await fetch(base+'/api/graybox/moderation')).status,401);r=await fetch(base+`/api/graybox/moderation/${posted.id}`,{method:'POST',headers:{Authorization:`Bearer ${secret}`,'Content-Type':'application/json'},body:JSON.stringify({status:'approved'})});assert.equal(r.status,200);assert.equal((await (await fetch(base+'/api/graybox/ledger')).json()).messages[0].message,'Persisted via HTTP.');
});
test('legacy static entry and assets remain available with the ledger disabled',async t=>{
 const app=createGrayboxServer({port:0});await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));t.after(()=>app.close());const base=`http://127.0.0.1:${app.server.address().port}`;
 const root=await fetch(base+'/',{redirect:'manual'});assert.equal(root.status,302);assert.equal(root.headers.get('location'),'/exhibition/index.html');assert.equal((await fetch(base+'/exhibition/index.html')).status,200);assert.equal((await fetch(base+'/final/index.html')).status,200);
 const unavailable=await fetch(base+'/api/graybox/ledger');assert.equal(unavailable.status,200);assert.equal((await unavailable.json()).available,false);assert.equal((await fetch(base+'/api/graybox/ledger',{method:'POST'})).status,503);
});
