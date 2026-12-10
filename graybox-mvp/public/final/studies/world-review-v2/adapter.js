// D032 review candidate. Original scene stays intact; only render-time visibility is overridden outside the protected band.
export async function installV2({THREE,scene,camera,renderer,getExponent,getTime}){
 const response=await fetch(new URL('./graybox-v2-patch.glb',import.meta.url));if(!response.ok)throw Error(`GLB ${response.status}`);
 const bytes=await response.arrayBuffer(),dv=new DataView(bytes);if(dv.getUint32(0,true)!==0x46546c67)throw Error('Not GLB');
 const jsonLen=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,jsonLen))),start=28+jsonLen;
 const arr=id=>{const a=j.accessors[id],v=j.bufferViews[a.bufferView],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType];if(!T||v.byteStride)throw Error('Unsupported accessor');return new T(bytes,start+(v.byteOffset||0)+(a.byteOffset||0),a.count*({SCALAR:1,VEC3:3}[a.type]));};
 const original=[];scene.traverse(o=>{if(o.geometry)original.push(o)});
 const outer=new THREE.Group(),final=new THREE.Group();outer.name='D070 exterior';final.name='D070 terminal';scene.add(outer,final);
 const motions=await (await fetch(new URL('./motions.json',import.meta.url))).json(),anim=[];
 for(const n of j.nodes){if(n.mesh===undefined)continue;const p=j.meshes[n.mesh].primitives[0],m=j.materials[p.material],v=m.pbrMetallicRoughness,c=v.baseColorFactor;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(arr(p.attributes.POSITION).slice(),3));if(p.attributes.NORMAL!==undefined)g.setAttribute('normal',new THREE.BufferAttribute(arr(p.attributes.NORMAL),3));else g.computeVertexNormals();g.setIndex(new THREE.BufferAttribute(arr(p.indices),1));g.computeBoundingSphere();
  const col=new THREE.Color().setRGB(c[0],c[1],c[2],THREE.SRGBColorSpace);const mat=new THREE.MeshStandardMaterial({color:col,roughness:v.roughnessFactor??.8,metalness:v.metallicFactor??0,side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide,transparent:c[3]<1,opacity:c[3]});
  if(n.name==='V2_black_square_full'){mat.color.setHex(0x121416);mat.roughness=1;}
  const o=new THREE.Mesh(g,mat);o.name=n.name;o.userData.reviewV2=true;
  // Existing macro/Field/actor objects and black square are outer. All newly authored ending objects are terminal.
  const end=n.name.startsWith('V2_')&&!n.name.startsWith('V2_black')&&!n.name.startsWith('V2_square');(end?final:outer).add(o);
  if(motions[n.name]){const m=motions[n.name];anim.push({o,m,base:g.attributes.position.array.slice()});}
 }
 window.__seamDebug={outer:null,final:null};window.grayboxV2Groups={outer,final};
 window.__visOriginal=original;window.__visOuter=outer;window.__visFinal=final;
 window.grayboxV2Pick=(nx,ny)=>{const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(nx,ny),camera);const hits=ray.intersectObjects([outer,final],true);return hits.slice(0,6).map(h=>({name:h.object.name,dist:+h.distance.toFixed(2),point:h.point.toArray().map(v=>+v.toFixed(2))}));};
 window.grayboxV2Camera=()=>({pos:camera.position.toArray().map(v=>+v.toFixed(2)),fov:camera.fov});
 window.grayboxV2OriginalInfo=()=>original.map((o,i)=>{const b=new THREE.Box3().setFromObject(o);const m=o.material;return {i,name:o.name||'',visible:o.visible,color:m&&m.color?m.color.getHexString():'',opacity:m&&m.opacity!==undefined?+m.opacity.toFixed(2):1,min:b.min.toArray().map(v=>+v.toFixed(2)),max:b.max.toArray().map(v=>+v.toFixed(2)),tris:o.geometry&&o.geometry.attributes&&o.geometry.attributes.position?Math.round(o.geometry.attributes.position.count/3):0};});
 window.grayboxV2ProjectAll=()=>{const v=new THREE.Vector3();return original.map((o,i)=>{const b=new THREE.Box3().setFromObject(o);b.getCenter(v);const p=v.clone().project(camera);return {i,color:o.material&&o.material.color?o.material.color.getHexString():'',visible:o.visible,ndc:[+p.x.toFixed(3),+p.y.toFixed(3),+p.z.toFixed(3)]};});};
 window.grayboxV2ScreenBoxes=()=>original.map((o,i)=>{const b=new THREE.Box3().setFromObject(o);const cs=[];for(let k=0;k<8;k++){const v=new THREE.Vector3((k&1)?b.max.x:b.min.x,(k&2)?b.max.y:b.min.y,(k&4)?b.max.z:b.min.z).project(camera);cs.push([v.x,v.y]);}const xs=cs.map(c=>c[0]),ys=cs.map(c=>c[1]);const m=o.material;return {i,color:m&&m.color?m.color.getHexString():'',visible:o.visible,minx:+Math.min(...xs).toFixed(2),maxx:+Math.max(...xs).toFixed(2),miny:+Math.min(...ys).toFixed(2),maxy:+Math.max(...ys).toFixed(2)};});
 window.grayboxV2PickVisible=(nx,ny)=>{
  const scale=-1.5*getExponent();
  const useOuter=scale>-.9, useFinal=scale< -5.55;
  const targets=useOuter?[outer]:(useFinal?[final]:original);
  const ray=new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(nx,ny),camera);
  const hits=ray.intersectObjects(targets,true);
  return hits.slice(0,8).map(h=>{let idx=-1;if(targets===original){let q=h.object;while(q){const i=original.indexOf(q);if(i>=0){idx=i;break;}q=q.parent;}}const g=h.object.geometry;const m=h.object.material;return {name:h.object.name||('#'+idx),idx,dist:+h.distance.toFixed(2),tris:g&&g.attributes&&g.attributes.position?Math.round(g.attributes.position.count/3):0,color:m&&m.color?m.color.getHexString():'',point:h.point.toArray().map(v=>+v.toFixed(1))};});
 };
  const real=renderer.render.bind(renderer);
 renderer.render=(s,c)=>{if(s!==scene)return real(s,c);const scale=-1.5*getExponent(),t=getTime();const D=window.__seamDebug||{};let useOuter=D.outer!==null?D.outer:scale>-.9,useFinal=D.final!==null?D.final:scale< -5.55;if(D.outer!==null||D.final!==null){useOuter=D.outer===true;useFinal=D.final===true;}const fullyFinal=useFinal&&(D.final===true||scale<=-5.8);
  outer.visible=useOuter;final.visible=useFinal;if(!window.__noForceVisible)for(const g of [outer,final])for(const o of g.children)o.visible=true;
  for(const {o,m,base} of anim){if(!useOuter)continue;if(m.type==='cloth'){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=base[3*i],q=Math.max(0,Math.min(1,(x-m.pivot[0]-37)/m.length));a.setY(i,base[3*i+1]+m.amplitude*q*Math.sin(t*2.4-q*4));}a.needsUpdate=true;}else if(m.type==='gate'){const a=m.amplitude*Math.sin(t*.67),p=new THREE.Vector3(...m.pivot);o.rotation.y=a;o.position.copy(p).sub(p.clone().applyAxisAngle(new THREE.Vector3(0,1,0),a));}else{o.position.set(m.amplitude*Math.sin(t*.6+m.phase),m.amplitude*.18*Math.sin(t*1.7+m.phase),m.amplitude*.5*Math.cos(t*.6+m.phase));}}
  const hidden=[];if(useOuter||fullyFinal)for(const o of original){if(o.visible){hidden.push(o);o.visible=false;}}
  try{return real(s,c);}finally{for(const o of hidden)o.visible=true;}
 };
 // Author-requested removals (2026-12-10): the two circled source sheets at
// scale -5.42 and -2.26. Identified by the exact bbox centres measured from the
// runtime; removed from the scene (the supplied files are untouched).
const REMOVE_IDX=[380,382];
const removedSheets=[];
const removeObjs=[];
for(const i of REMOVE_IDX){const o=original[i];if(o)removeObjs.push({i,o});}
for(const {i,o} of removeObjs){
  const m=o.material;
  const ok=!!(m&&m.color&&m.color.getHexString()==='ffffff'&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position&&Math.round(o.geometry.attributes.position.count/3)===375);
  if(o.parent)o.parent.remove(o);
  const k=original.indexOf(o);if(k>=0)original.splice(k,1);
  removedSheets.push({idx:i,verified:ok});
}
window.grayboxV2RemovedSheets=removedSheets;
window.grayboxV2={outer:outer.children.length,final:final.children.length,original:original.length,protectedBand:[-5,-1],getScale:()=>-1.5*getExponent()};
}
