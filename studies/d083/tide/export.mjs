import * as T from 'three'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import fs from 'node:fs'
global.FileReader=class{readAsArrayBuffer(blob){blob.arrayBuffer().then(x=>{this.result=x;this.onloadend()})}}
const s=new T.Scene()
const parts = new Map()
let tris=0
for(let [name,rgb,v,f] of JSON.parse(fs.readFileSync('assets/tide.json'))){
 const clean=[];for(let j=0;j<f.length;j+=3){const [a,b,c]=f.slice(j,j+3).map(i=>new T.Vector3().fromArray(v,3*i));if(b.sub(a).cross(c.sub(a)).lengthSq()>1e-20)clean.push(f[j],f[j+1],f[j+2])}f=clean
 let geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(v,3)).setIndex(f).toNonIndexed()
 geo.computeVertexNormals()
 let col=new T.Color(...rgb),o=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,metalness:name.endsWith('Gold')?.48:name=="Water"?.66:0,roughness:name.endsWith('Gold')?.3:name=='Water'?.12:.82,side:T.DoubleSide,emissive:name.startsWith('Light')?col:0}))
 o.name=name
 const key=name.split('__')[0]
 if(name.includes('__')){
   if(!parts.has(key)){
     const group=new T.Group()
     group.name=key
     parts.set(key,group)
     s.add(group)
   }
   parts.get(key).add(o)
 }else s.add(o)
 tris+=f.length/3
}
let buffer=await new GLTFExporter().parseAsync(s,{binary:true})
let loaded=(await new GLTFLoader().parseAsync(buffer,'')).scene
let total=0
loaded.traverse(o=>{if(o.isMesh) total+=o.geometry.attributes.position.count/3})
if(total!==tris)throw Error('GLB')
console.log(loaded.children.length,tris)
fs.writeFileSync('Tide.glb',Buffer.from(buffer))
