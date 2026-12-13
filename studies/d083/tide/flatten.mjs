import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {Vector3} from 'three'
import fs from 'node:fs'
for(let id of ['Tide']){
let bytes=fs.readFileSync(id+'.glb')
let {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
scene.updateMatrixWorld(true);let out=[]
scene.traverse(o=>{if(!o.isMesh)return;let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=geo.attributes.position
for(let i=0;i<p.count;i++){out.push(...new Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray());if(i%3==2)out.push(...o.material.color.toArray())}})
console.log(id,out.length/12);fs.writeFileSync(id+'.bin',Buffer.from(new Float32Array(out).buffer))}
