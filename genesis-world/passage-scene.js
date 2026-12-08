import * as THREE from 'three';
import {makeObject} from '../genesis-entry/objects.js';
import {surfaceMaterial} from './recognition-scene.js';
import {PASSAGES,sourceFrame,toWorld,toLocal,kindOf,addressOf,pointAt,visitPose} from './passages.js';
export function makePassageField(scene,fixture,passages,{natural=false}={}){
 const entries=Object.entries(PASSAGES).map(([kind,spec])=>{const frame=sourceFrame(fixture,kind),object=makeObject(kind,scene);if(natural)object.group.traverse(m=>{if(m.material?.isMeshStandardMaterial)m.userData.surface=surfaceMaterial(m.material);});object.group.matrixAutoUpdate=false;object.group.matrix.copy(frame);return {kind,spec,frame,object};});
 let eye=[0,0,0],body=1;
 function near(position=eye){return entries.map(e=>({...e,local:toLocal(e.frame,position)})).filter(e=>Math.hypot(...e.local)<20).sort((a,b)=>Math.hypot(...a.local)-Math.hypot(...b.local))[0];}
 function update(world,position,opacity,observer){eye=position;body=opacity;for(const e of entries){e.object.update(passages,world.eco.tick);e.object.group.visible=body>.5;
  const c=world.eco.cells[e.spec.source];e.object.group.traverse(m=>{if(!m.material?.isMeshStandardMaterial)return;if(m.userData.surface)Object.assign(m.userData.surface,{scar:c.scar,wet:c.wet,kind:c.kind});
   if(e.kind!=='fracture'){m.userData.substrateColor??=m.material.color.clone();m.material.color.copy(m.userData.substrateColor);}
   if(observer.lens==='water')m.material.color.set('#334849').lerp(new THREE.Color('#7ed6e7'),c.wet);
   else if(observer.lens==='lineage')m.material.color.set(c.parent?'#9aca87':'#354348');
   else m.material.color.multiplyScalar(1-c.wet*.3);
  });
 }}
 function constrain(from,to,tick,dt,direction,paused){if(from.every((v,k)=>v===to[k]))return {position:[...to],blocked:false};let position=to,blocked=false;for(const e of entries){if(!e.object.constrain)continue;const a=toLocal(e.frame,from),b=toLocal(e.frame,position),speed=!paused&&direction>0?Math.hypot(...b.map((v,k)=>v-a[k]))/Math.max(.001,Math.min(dt,.05)):0,r=e.object.constrain(passages,a,b,tick,speed);if(r.blocked)blocked=true;position=toWorld(e.frame,r.position);}return {position,blocked};}
 function pick(ray){const hits=[];for(const e of entries){if(!e.object.group.visible)continue;const h=ray.intersectObjects(e.object.group.children.flatMap(m=>m.isMesh?[m]:m.children.filter(n=>n.isMesh)),false)[0];if(!h)continue;const local=toLocal(e.frame,h.point.toArray()),data=h.object.userData;hits.push({index:e.spec.source,passage:e.kind,path:[],point:h.point.toArray(),local,distance:h.distance,kind:data.kind??'structure',id:data.id,phase:e.object.phase(toLocal(e.frame,eye)),place:addressOf(passages,e.kind,local,data.kind==='fragment'?data.id:undefined)});}return hits.sort((a,b)=>a.distance-b.distance)[0]??null;}
 function destination(index,place){const kind=kindOf(index);if(!kind)return null;const e=entries.find(e=>e.kind===kind),p=visitPose(passages,kind,place);return {position:toWorld(e.frame,p.position),target:toWorld(e.frame,p.target)};}
 function project(kind,name,camera){const e=entries.find(e=>e.kind===kind),mesh=e?.object.targets.get(name);if(!mesh)return null;const p=mesh.getWorldPosition(new THREE.Vector3()).project(camera);return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2,visible:p.z>=-1&&p.z<=1};}
 function active(){const e=near();return e?{kind:e.kind,source:e.spec.source,name:e.spec.name,phase:e.object.phase(e.local),local:e.local,object:e.object.stats()}:null;}
 function point(place){const e=entries.find(e=>e.kind===place.kind),p=pointAt(passages,place);return e&&p?toWorld(e.frame,p):null;}
 return {reveal:strength=>entries.forEach(e=>e.object.group.traverse(m=>{if(m.userData.surface)m.userData.surface.strength=strength;})),update,constrain,pick,destination,project,active,point,has:index=>!!kindOf(index),unit:position=>{const n=near(position);return n?n.spec.scale*5:null;},select:id=>entries.find(e=>e.kind==='fracture').object.select(id),stats:()=>entries.map(e=>({kind:e.kind,source:e.spec.source,center:toWorld(e.frame,[0,0,0]),scale:e.spec.scale,...e.object.stats()}))};
}
