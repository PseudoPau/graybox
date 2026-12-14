const fs=require('fs'),assert=require('assert'),path=require('path')
const ids=new Set(),sources=new Set(),dir=path.join(__dirname,'../library')
const point=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1)
function check(w,folder){
 for(const k of ['workId','title','artist','date','source','license','rights','credit','image'])assert(typeof w[k]==='string'&&w[k].trim(),k)
 assert(/^https:\/\//.test(w.source)&&/^https:\/\//.test(w.rights)&&['PD','CC0','CC BY'].includes(w.license))
 assert(!sources.has(w.source));sources.add(w.source)
 function file(n){assert(/^[\w.-]+\.(jpg|jpeg|png|webp)$/i.test(n));if(folder)return fs.readFileSync(path.join(folder,n))}
 const raw=file(w.image);if(folder)assert(raw.length>1000)
 assert(w.parts.length)
 for(const p of w.parts){
  assert(!ids.has(p.id)&&p.id.startsWith(w.workId+'-'));ids.add(p.id)
  assert(['water','cloud','mountain','architecture','abstract','plant','industry','nature'].includes(p.kind))
  assert(point(p.anchor)&&p.outline.length>=3&&p.outline.every(point)&&/^#[\da-f]{6}$/i.test(p.color)&&p.motion)
  const b=file(p.file)
  if(folder)assert(b.toString('hex',0,8)==='89504e470d0a1a0a'&&([4,6].includes(b[25])||b.includes(Buffer.from('tRNS'))),p.file)
 }
}
if(process.argv[2]==='--example')check(require('./example.json'))
else for(const f of fs.readdirSync(dir,{withFileTypes:true}).filter(e=>e.isDirectory())){
 const folder=path.join(dir,f.name),w=JSON.parse(fs.readFileSync(path.join(folder,'work.json')))
 assert(w.workId===f.name&&w.workId!=='sample');check(w,folder)
}
console.log(sources.size,'works',ids.size,'parts')
assert(ids.size>=Number(process.argv[2]==='--example'?1:process.argv[2]||0))
