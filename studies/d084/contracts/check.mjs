import assert from 'node:assert/strict'
import {readFileSync,realpathSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve,sep} from 'node:path'
const dir=fileURLToPath(new URL('../',import.meta.url))
const T=await import(process.env.THREE_ROOT?pathToFileURL(resolve(process.env.THREE_ROOT,'build/three.module.js')).href:'three')
assert.equal(T.REVISION,'182')
const reg=JSON.parse(readFileSync(resolve(dir,'registry/dsh.json')))
assert.equal(reg.version,1);assert(Array.isArray(reg.items))
const ids=new Set()
const n=process.argv.indexOf('--min')
if(n>=0)assert(reg.items.length>=Number(process.argv[n+1]),'insufficient registered items')
for(const item of [{id:'fixture',entry:'examples/fixture.mjs'},...reg.items]){
 const {id,entry}=item
 assert(!ids.has(id),id);ids.add(id)
 if(id!=='fixture'){
   assert(/^[A-Z]-[0-9]{3}$/.test(id),id)
   for(const key of ['name','source','rights','batch'])assert(item[key]?.trim(),key)
   assert(/^(assets|generators|environments|materials)\/[\w./-]+\.mjs$/.test(entry)&&!entry.includes('..'),entry)
 }
 const file=realpathSync(resolve(dir,entry))
 assert(file.startsWith(dir+entry.split('/')[0]+sep))
 const {create}=await import(pathToFileURL(file).href)
 for(const variant of ['world','archive']){
   let prior
   for(let run=0;run<2;run++){
    const m=await create({THREE:T,id,seed:83,variant})
    assert(m.root instanceof T.Object3D&&!m.root.parent,id)
    const a=m.anchors.focus
    assert(a?.isObject3D&&m.root.getObjectById(a.id)===a,id)
    for(const time of [0,1/60,2]){
     m.update({time,dt:time?1/60:0,state:{}})
     const box=new T.Box3().setFromObject(m.root,true)
     assert(!box.isEmpty()&&[...box.min,...box.max].every(Number.isFinite),id)
    }
    const signature=JSON.stringify(m.root.children.length)+JSON.stringify(new T.Box3().setFromObject(m.root,true))
    if(run)assert.equal(signature,prior,id)
    prior=signature;m.dispose()
   }
 }
 console.log('OK',id)
}
console.log('Registered:',reg.items.length,'(fixture excluded)')
