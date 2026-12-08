import * as THREE from 'three';
import {layout,lineageEdges,weather,positionOf} from './model.js';
import {neighbors} from '../genesis-lab/ecology.js';
import {makeNavigation} from './navigation.js';
import {frameAt,composition,PART_COUNT,MAX_DETAIL_DEPTH} from './scale.js';
import {validPath} from './detail-path.js';
import {makeOverview} from './representation.js';
import {makePassageField} from './passage-scene.js';
import {createRegions,recognition,smooth} from './recognition.js';
import {makeRecognitionScene,surfaceMaterial} from './recognition-scene.js';
import {makeContinuityScene,CONTINUITY_SOURCE} from './continuity-scene.js';
const palette=['#c9c0a4','#ac775e','#80a7a5','#8dad65'];
export function makeScene(canvas,fixture,{partsStudy=false,passages=null,natural=false,continuity=false,continuitySource=CONTINUITY_SOURCE}={}){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene();scene.background=new THREE.Color('#11181b');
 const camera=new THREE.PerspectiveCamera(58,1,.015,200);camera.position.set(8,5,11);
 let target=new THREE.Vector3();const look=()=>camera.lookAt(target);look();
 const ambient=new THREE.HemisphereLight('#eee8d9','#364449',3);scene.add(ambient);const light=new THREE.DirectionalLight('#fff3d1',3);light.position.set(4,8,10);scene.add(light);
 const cells=new THREE.InstancedMesh(fixture.renderStyle==='fragments'?new THREE.IcosahedronGeometry(.55,0):new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({roughness:.85,metalness:.06}),fixture.cells.length);cells.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(cells);
 const context=new THREE.InstancedMesh(cells.geometry,new THREE.MeshBasicMaterial({color:'#9aaea0',wireframe:true,transparent:true,opacity:.12,depthWrite:false}),fixture.cells.length);scene.add(context);
 const seeds=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.10,0),new THREE.MeshBasicMaterial({color:'#e9c36e'}),fixture.cells.length);scene.add(seeds);
 const growth=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.4,0),new THREE.MeshStandardMaterial({color:'#9abd6c',roughness:1}),fixture.cells.length);scene.add(growth);
 const marker=new THREE.LineSegments(new THREE.EdgesGeometry(natural?cells.geometry:new THREE.BoxGeometry(1.16,1.16,1.16)),new THREE.LineBasicMaterial({color:'#e6d9ac'}));scene.add(marker);
 const lines=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:'#91aaa0',transparent:true,opacity:.22}));scene.add(lines);
 const relations=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:'#b4cac0',transparent:true,opacity:0}));scene.add(relations);
 const boundary=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(6.5,5.4,9.6)),new THREE.LineBasicMaterial({color:'#b8bc9b',transparent:true,opacity:.4}));scene.add(boundary);
 const groups=new THREE.Group();scene.add(groups);for(let j=0;j<6;j++){const m=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(5.5,4.3,1.08)),new THREE.LineBasicMaterial({color:'#98b9ad',transparent:true,opacity:0}));m.position.z=(j-2.5)*1.12;groups.add(m);}
 const ground=new THREE.GridHelper(fixture.renderStyle==='fragments'?100:40,50,'#31433e','#1e2b2b');ground.position.set(0,-6,fixture.renderStyle==='fragments'?-15:0);scene.add(ground);
 const rainPositions=new Float32Array(280*6),rain=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(rainPositions,3)),new THREE.LineBasicMaterial({color:'#a2c9d4',transparent:true,opacity:0,depthWrite:false}));scene.add(rain);
 const ruleGroup=new THREE.Group();scene.add(ruleGroup);for(let j=0;j<3;j++){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.35),new THREE.MeshBasicMaterial({color:['#c3af8d','#87b9c7','#a0b878'][j],wireframe:true}));m.position.set((j-1)*5,-3,0);ruleGroup.add(m);}
 const noteObjects=new Map(),dummy=new THREE.Object3D(),color=new THREE.Color(),ray=new THREE.Raycaster(),motionRay=new THREE.Raycaster();
 const navigationMotion=makeNavigation(),batches=[],shells=[];
 for(let d=0;d<MAX_DETAIL_DEPTH;d++){
  const batch=new THREE.InstancedMesh(cells.geometry,new THREE.MeshStandardMaterial({roughness:.9,transparent:true}),PART_COUNT);batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(batch);batches.push(batch);
  const shell=new THREE.Mesh(cells.geometry,new THREE.MeshStandardMaterial({roughness:.9,transparent:true,depthWrite:false}));shell.matrixAutoUpdate=false;scene.add(shell);shells.push(shell);
 }
 const continuityScene=continuity?makeContinuityScene(scene,cells.geometry,continuitySource):null;
 const passageField=passages?makePassageField(scene,fixture,passages,{natural}):null;
 const regions=natural?createRegions(fixture):null,recognitionScene=natural?makeRecognitionScene(scene,fixture,regions,{quiet:continuity}):null;
 const surfaceState=natural?surfaceMaterial(cells.material,{instanced:true}):null,surfaceArray=natural?new Float32Array(fixture.cells.length*3):null;
 if(natural)cells.geometry.setAttribute('instanceSurfaceState',new THREE.InstancedBufferAttribute(surfaceArray,3));
 const overview=makeOverview(fixture);let representation=overview(camera.position.toArray()),relationEdges=[];
 for(const mesh of [cells,seeds,growth])mesh.material.transparent=true;
 let current=[],world,observer,hover=null,lastTopology='',frameCount=0,navigation=null,frameHint=null,detail=null,lastFocus=null,lastZoom=null,readView=null;

 const path=[[26,16,30],[21,12,26],[16,9,21],[13,7,17],[10,6,14],[8,5,11],[5.8,3.8,8.4],[4.2,2.7,6.8]];
 function navigationPose(travel,focus){const lo=Math.floor(travel),hi=Math.min(7,lo+1),t=travel-lo,weight=Math.max(0,Math.min(1,(travel-2)/2));
  const center=fixture.cells.reduce((a,c)=>a.map((v,k)=>v+positionOf(c)[k]/fixture.cells.length),[0,0,0]),p=positionOf(fixture.cells[focus]);
  const target=center.map((v,k)=>v+(p[k]-v)*weight),position=path[lo].map((v,k)=>v+(path[hi][k]-v)*t+target[k]);return {position,target};}
 function pose(){return {position:camera.position.toArray(),target:target.toArray(),frame:detail?{root:detail.root,path:detail.path}:null};}
 function resolvePose(value){
  if(partsStudy||!value?.frame?.path?.length||!Number.isInteger(value.frame.root)||!fixture.cells[value.frame.root])return value;
  const f=frameAt(world,fixture,value.frame.root),direction=new THREE.Vector3(...value.position).sub(new THREE.Vector3(...f.center));if(direction.length()<1e-8)direction.set(0,0,1);direction.normalize();
  return {...value,position:f.center.map((v,k)=>v+direction.getComponent(k)*f.radius*5),target:f.center,frame:{root:f.root,path:[]}};
 }
 function restore(value){if(!value)return;value=resolvePose(value);navigationMotion.stop();navigation=null;camera.position.fromArray(value.position);target.fromArray(value.target);if(value.frame&&Number.isInteger(value.frame.root)&&fixture.cells[value.frame.root]&&validPath(value.frame.path))frameHint=structuredClone(value.frame);look();}
 function rotate(dx,dy,preserveZoom=false){if(!preserveZoom)navigationMotion.stop();navigation=null;if(natural)lastZoom=null;const spherical=new THREE.Spherical().setFromVector3(target.clone().sub(camera.position));spherical.theta-=dx/innerHeight*Math.PI*2;spherical.phi=THREE.MathUtils.clamp(spherical.phi-dy/innerHeight*Math.PI*2,.02,Math.PI-.02);target.copy(camera.position).add(new THREE.Vector3().setFromSpherical(spherical));look();}
 function dolly(amount,x=innerWidth/2,y=innerHeight/2){
  navigation=null;const hit=pick(x,y),old=navigationMotion.stats().anchor,reuse=amount<0&&old&&lastZoom&&Math.hypot(x-lastZoom.x,y-lastZoom.y)<60;
  let anchor=null;if(reuse)anchor=old;else if(hit){const f=frameAt(world,fixture,hit.index,hit.path??[]);anchor={root:hit.index,path:f.path,point:f.center,radius:f.radius};frameHint={root:hit.index,path:f.path};}
  else if(detail?.depth){const f=frameAt(world,fixture,detail.root,detail.path);anchor={root:detail.root,path:f.path,point:f.center,radius:f.radius};}
  ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);navigationMotion.zoom(amount,natural||passageField&&(hit?.passage||passageField.active())?null:anchor,ray.ray.direction.toArray());lastZoom={x,y};return anchor;
 }
 function cruise(dt,direction,paused=false){if(natural&&direction)lastZoom=null;
  let unit=30;for(const p of current)if(p.visible)unit=Math.min(unit,Math.hypot(...p.position.map((v,k)=>v-camera.position.getComponent(k)))*.7);
  const hit=pick(innerWidth/2,innerHeight/2);if(hit){const f=frameAt(world,fixture,hit.index,hit.path??[]);unit=Math.min(unit,Math.max(.00001,camera.position.distanceTo(new THREE.Vector3(...hit.point))*.75));if(direction>0){frameHint={root:hit.index,path:f.path};if(f.path.length===MAX_DETAIL_DEPTH)unit=Math.min(unit,Math.max(.00001,(camera.position.distanceTo(new THREE.Vector3(...f.center))-f.radius*3)*.7));}}
  unit=passageField?.unit(camera.position.toArray())??unit;
  if(natural&&hit&&!hit.passage&&hit.kind!=='relation')unit=Math.max(continuity?.00001:.003,Math.min(unit,hit.distance*.9));
  if(natural&&!passageField?.active()&&!hit)unit=Math.max(.04,unit);
  const before=pose(),next=navigationMotion.step(before,dt,direction,unit);
  if(natural){
   const move=new THREE.Vector3(...next.position).sub(new THREE.Vector3(...before.position)),length=move.length();
   if(length>1e-12){scene.updateMatrixWorld(true);motionRay.set(new THREE.Vector3(...before.position),move.clone().normalize());motionRay.far=length+.01;
    const substrate=motionRay.intersectObject(cells,false).find(h=>current[h.instanceId]?.visible&&!passageField?.has(h.instanceId)),micro=continuityScene?.pick(motionRay),obstruction=micro&&(!substrate||micro.distance<substrate.distance)?{...micro,instanceId:continuitySource}:substrate;
    if(obstruction){const clearance=continuity?Math.max(.000015,frameAt(world,fixture,obstruction.instanceId).radius*.00004):Math.max(.001,frameAt(world,fixture,obstruction.instanceId).radius*.008),ratio=Math.min(1,Math.max(0,obstruction.distance-clearance)/length);next.position=before.position.map((v,k)=>v+move.getComponent(k)*ratio);next.target=before.target.map((v,k)=>v+move.getComponent(k)*ratio);if(ratio<1)navigationMotion.stop();}
   }
  }
  if(passageField){const r=passageField.constrain(before.position,next.position,world.eco.tick,dt,direction,paused);next.target=next.target.map((v,k)=>v+r.position[k]-next.position[k]);next.position=r.position;if(r.blocked)navigationMotion.stop();}
  camera.position.fromArray(next.position);target.fromArray(next.target);look();
 }
 function beginNavigation(travel,focus,path=[],place=null,visit=false){navigationMotion.stop();if(natural)lastZoom=null;if(!partsStudy)path=[];frameHint={root:focus,path};let to=navigationPose(travel,focus);if(path.length){const f=frameAt(world,fixture,focus,path),v=target.clone().sub(camera.position).normalize();to={position:f.center.map((n,k)=>n-v.getComponent(k)*f.radius*5),target:f.center};}if(natural&&!place&&!visit){
   const direction=camera.position.clone().sub(target).normalize(),f=frameAt(world,fixture,focus),region=regions.find(r=>r.members.includes(focus));
   if(travel<2)to=pose();
   else if(travel===2){const o=overview(camera.position.toArray());to={target:o.center,position:o.center.map((v,k)=>v+direction.getComponent(k)*o.radius*2.45)};}
   else if(travel===3)to={target:region.center,position:region.center.map((v,k)=>v+direction.getComponent(k)*region.radius*1.2)};
   else{
    const origin=f.center.map((v,k)=>v+direction.getComponent(k)*Math.max(5,f.radius*20));scene.updateMatrixWorld(true);ray.set(new THREE.Vector3(...origin),new THREE.Vector3(...f.center).sub(new THREE.Vector3(...origin)).normalize());
    const objectHit=ray.intersectObject(cells,false).find(h=>h.instanceId===focus),surface=objectHit?.point.toArray()??f.center.map((v,k)=>v+direction.getComponent(k)*f.radius);
    const ratio={4:5,5:1.6,6:.18,7:.018}[travel];
    to={target:f.center,position:surface.map((v,k)=>v+direction.getComponent(k)*f.radius*ratio)};
   }
  }
  if(passageField&&(place||visit))to=passageField.destination(focus,place)??to;navigation={from:pose(),to};}
 function navigate(p){if(!navigation)return;const {from,to}=navigation;camera.position.fromArray(from.position.map((v,k)=>v+(to.position[k]-v)*p));target.fromArray(from.target.map((v,k)=>v+(to.target[k]-v)*p));look();if(p===1)navigation=null;}
 function reset(){restore({position:[11,8,16],target:[0,0,0]});}
 function update(nextWorld,nextObserver){
  world=nextWorld;observer=nextObserver;const lo=Math.floor(observer.travel),hi=Math.min(7,lo+1),t=observer.travel-lo;
  const visibleObserver=natural?{...observer,scope:[]}:observer,a=layout(world,fixture,visibleObserver,lo),b=layout(world,fixture,visibleObserver,hi);
  current=a.map((p,i)=>({...p,position:p.position.map((v,k)=>v+(b[i].position[k]-v)*t),scale:p.scale+(b[i].scale-p.scale)*t,visible:t<.5?p.visible:b[i].visible}));
  if(!frameHint||lastFocus!==null&&lastFocus!==observer.focus&&frameHint.root!==observer.focus)frameHint={root:observer.focus,path:[]};lastFocus=observer.focus;
  detail=composition(world,fixture,camera.position.toArray(),frameHint.root,frameHint.path,partsStudy);const rootMix=detail.frames[0]?.mix??0;
  representation=overview(camera.position.toArray());const body=representation.bodies;
  for(const mesh of [cells,seeds,growth]){mesh.visible=body>.001;mesh.material.opacity=body;mesh.material.depthWrite=body>.99;}
  context.visible=body>.001;context.material.opacity=.12*body;
  relations.material.opacity=natural?0:representation.relations*.65;relations.visible=representation.relations>.001;
  ground.visible=!continuity&&body>.001;ground.material.transparent=true;ground.material.opacity=body;
  const localUnit=passageField?.unit(camera.position.toArray());camera.near=continuity?Math.max(.000001,Math.min(.015,(readView?.ratio??1)*detail.frames[0].radius*.025)):Math.max(.000001,Math.min(.015,detail.leaf.radius*.003,(localUnit??7.5)/500));camera.updateProjectionMatrix();
  for(let d=0;d<MAX_DETAIL_DEPTH;d++){
   const batch=batches[d],parent=detail.frames[d],parts=detail.parts[d]??[],next=detail.frames[d+1];batch.visible=parts.length>0;
   for(let i=0;i<PART_COUNT;i++){const part=parts[i];if(part&&!(next?.mix>0&&next.path.at(-1)===i))dummy.matrix.copy(part.matrix);else dummy.matrix.makeScale(0,0,0);batch.setMatrixAt(i,dummy.matrix);
    color.set(palette[world.eco.cells[detail.root].kind]).multiplyScalar(.8+(i%5)*.075);if(observer.lens==='water')color.set('#334849').lerp(new THREE.Color('#7ed6e7'),world.eco.cells[detail.root].wet);if(world.eco.cells[detail.root].growth>0)color.lerp(new THREE.Color('#99bd70'),world.eco.cells[detail.root].growth);batch.setColorAt(i,color);
   }batch.instanceMatrix.needsUpdate=true;if(batch.instanceColor)batch.instanceColor.needsUpdate=true;batch.computeBoundingSphere();batch.material.opacity=parent?.mix??0;batch.material.depthWrite=(parent?.mix??0)>.99;
   const shell=shells[d];shell.visible=!!parent&&parent.mix>0&&parent.mix<1;if(parent){shell.matrix.copy(parent.matrix);shell.material.color.set(palette[world.eco.cells[detail.root].kind]).multiplyScalar(1-world.eco.cells[detail.root].wet*.3);shell.material.opacity=1-parent.mix;}
  }
  lines.material.opacity=natural?0:.22*(1-rootMix)*body;marker.visible=rootMix<.1&&body>.1;

  current.forEach((p,i)=>{
   const c=world.eco.cells[i],shape=fixture.cells[i].shape??[1,1,1];dummy.position.fromArray(p.position);dummy.rotation.fromArray(fixture.cells[i].rotation??[0,0,0]);dummy.scale.fromArray(shape.map(v=>v*(p.visible&&!passageField?.has(i)&&!(i===detail.root&&rootMix>0)?p.scale:0)));dummy.updateMatrix();cells.setMatrixAt(i,dummy.matrix);
   dummy.scale.fromArray(shape.map(v=>v*(p.context&&!passageField?.has(i)?p.scale:0)));dummy.updateMatrix();context.setMatrixAt(i,dummy.matrix);dummy.rotation.set(0,0,0);
   color.set(palette[c.kind]).multiplyScalar(1-c.wet*.3);if(observer.lens==='water')color.set('#334849').lerp(new THREE.Color('#7ed6e7'),c.wet);
   if(observer.lens==='lineage')color.set(c.parent==='visitor'?'#d7d799':c.parent?'#9aca87':'#354348');
   if(i===observer.focus)color.lerp(new THREE.Color('#fff3c8'),.3);if(natural&&readView?.intent==='space'&&readView.level>3.5&&!readView.local.includes(i))color.multiplyScalar(.45+.55*(1-smooth(3.5,5.2,readView.level)));
   cells.setColorAt(i,color);if(natural)surfaceArray.set([c.scar,c.wet,c.kind],i*3);
   dummy.position.y+=p.scale*.6;dummy.scale.setScalar(p.visible&&!(continuity&&i===continuitySource)&&!(i===detail.root&&rootMix>.5)&&(c.seeded||c.failed)?(c.failed?.5:1):0);dummy.updateMatrix();seeds.setMatrixAt(i,dummy.matrix);
   dummy.scale.set(p.visible&&!(continuity&&i===continuitySource)&&!(i===detail.root&&rootMix>.5)?Math.sqrt(c.growth)*p.scale:0,p.visible&&!(continuity&&i===continuitySource)&&!(i===detail.root&&rootMix>.5)?Math.sqrt(c.growth)*p.scale*2:0,p.visible&&!(continuity&&i===continuitySource)&&!(i===detail.root&&rootMix>.5)?Math.sqrt(c.growth)*p.scale:0);dummy.updateMatrix();growth.setMatrixAt(i,dummy.matrix);
  });
  for(const mesh of [cells,seeds,growth,context]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}cells.instanceColor.needsUpdate=true;
  const markIndex=hover??(natural?readView?.root:null)??observer.focus,selected=current[markIndex];marker.visible=!continuity&&!!selected?.visible&&!passageField?.has(markIndex)&&rootMix<.1&&body>.1;if(selected){marker.position.fromArray(selected.position);if(natural){marker.rotation.fromArray(fixture.cells[markIndex].rotation??[0,0,0]);marker.scale.fromArray((fixture.cells[markIndex].shape??[1,1,1]).map(v=>v*selected.scale*1.03));}else marker.scale.setScalar(selected.scale);}
  boundary.visible=!natural&&fixture.renderStyle!=='fragments'&&!observer.scope.length&&body>.001;boundary.material.opacity=Math.max(0,1-Math.abs(observer.travel-3))*.4*body;
  ruleGroup.visible=!natural&&Math.abs(observer.travel-1)<.8&&body>.001;for(const m of ruleGroup.children){m.material.transparent=true;m.material.opacity=Math.max(0,1-Math.abs(observer.travel-1))*body;}
  for(const m of groups.children)m.material.opacity=fixture.renderStyle==='fragments'?0:Math.max(0,1-Math.abs(observer.travel-2))*.35*body;
  const topology=Math.round(observer.travel)+':'+observer.travel.toFixed(3)+':'+observer.focus+':'+observer.scope.join()+':'+world.eco.seq+':'+observer.lens;
  if(topology!==lastTopology){
   const vertices=[],node=Math.round(observer.travel);
   if(observer.lens==='lineage'){
    for(const [child,parent] of lineageEdges(world,fixture))if(current[child].visible&&current[parent].visible)vertices.push(...current[child].position,...current[parent].position);
   }else for(const p of current)if(p.visible){
    if(!natural&&node===1){for(let j=0;j<3;j++)if(j!==2||world.eco.cells[p.index].growth===0)vertices.push(...p.position,(j-1)*5,-3,0);}
    else if(!natural&&[2,4,7].includes(node))for(const j of neighbors(fixture,p.index))if(j>p.index&&current[j].visible)vertices.push(...p.position,...current[j].position);
   }
   lines.geometry.dispose();lines.geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));lastTopology=topology;
   const relationVertices=[];relationEdges=[];for(const p of current)if(p.visible)for(const j of neighbors(fixture,p.index))if(j>p.index&&current[j].visible){relationVertices.push(...p.position,...current[j].position);relationEdges.push([p.index,j]);}
   relations.geometry.dispose();relations.geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(relationVertices,3));
  }
  passageField?.update(world,camera.position.toArray(),body,observer);
  if(continuityScene){const p=current[continuitySource];dummy.position.fromArray(p.position);dummy.rotation.fromArray(fixture.cells[continuitySource].rotation??[0,0,0]);dummy.scale.fromArray((fixture.cells[continuitySource].shape??[1,1,1]).map(v=>v*p.scale));dummy.updateMatrix();const outward=new THREE.Vector3(...p.position).normalize();continuityScene.update(world,dummy.matrix,outward);}
  if(natural){
   const hit=lastZoom?pick(lastZoom.x,lastZoom.y):pick(innerWidth/2,innerHeight/2),root=hit?.index??frameHint.root,f=frameAt(world,fixture,root),gap=hit?.index===root&&hit.kind!=='relation'?hit.distance:Math.max(0,camera.position.distanceTo(new THREE.Vector3(...f.center))-f.radius);
   const next=recognition(fixture,regions,world,camera.position.toArray(),root,gap,f.radius,passageField?.active(),observer.intent??'space');
   if(next.intent==='space'&&readView?.intent==='space'&&Math.abs(next.level-readView.nodeView)<.64)next.nodeView=readView.nodeView;
   readView=next;recognitionScene.update(world,readView);surfaceState.strength=readView.surface;passageField?.reveal(readView.surface);
   cells.geometry.attributes.instanceSurfaceState.needsUpdate=true;
  }
  for(const note of world.notes){
   if(!noteObjects.has(note.id)){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.18),new THREE.MeshBasicMaterial({color:'#f0d488',wireframe:true}));m.userData.note=note.id;scene.add(m);noteObjects.set(note.id,m);}
   const m=noteObjects.get(note.id),f=frameAt(world,fixture,note.target,partsStudy?note.path??[]:[]);const anchor=note.place&&passageField?.point(note.place);m.position.fromArray(anchor??f.center);if(!anchor)m.position.y+=f.radius*1.4;m.scale.setScalar(partsStudy&&note.path?.length?f.radius/.5:1);
   // A note remains at its source even if that substrate has fractured.
   if(anchor)m.scale.setScalar(.08);
   m.visible=body>.1&&(!observer.scope.length||observer.scope.at(-1)===note.target||neighbors(fixture,observer.scope.at(-1)).includes(note.target));
  }
 }
 function setMode(){}
 function select(index){hover=index;const p=current[index??observer?.focus];marker.visible=!continuity&&!!p?.visible&&!passageField?.has(index??observer?.focus)&&!(detail?.depth)&&representation.bodies>.1;if(p){marker.position.fromArray(p.position);if(natural){const i=index??observer.focus;marker.rotation.fromArray(fixture.cells[i].rotation??[0,0,0]);marker.scale.fromArray((fixture.cells[i].shape??[1,1,1]).map(v=>v*p.scale*1.03));}else marker.scale.setScalar(p.scale);}}
 function pick(x,y){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);
  if(representation.bodies<.15){if(natural)return recognitionScene.pick(ray);ray.params.Line.threshold=.25;const hit=ray.intersectObject(relations,false)[0],edge=hit&&relationEdges[Math.floor(hit.index/2)];if(!edge)return null;const index=edge.reduce((a,b)=>hit.point.distanceTo(new THREE.Vector3(...current[a].position))<hit.point.distanceTo(new THREE.Vector3(...current[b].position))?a:b);return {index,path:[],point:hit.point.toArray(),distance:hit.distance,kind:'relation'};}
  const note=ray.intersectObjects([...noteObjects.values()].filter(m=>m.visible),false)[0];
  const hits=[],microHit=continuityScene?.pick(ray);if(microHit)hits.push(microHit);const passageHit=passageField?.pick(ray);if(passageHit)hits.push(passageHit);if(note){const n=world.notes.find(n=>n.id===note.object.userData.note);hits.push({note:n.id,index:n.target,path:partsStudy?n.path??[]:[],point:note.point.toArray(),distance:note.distance,place:n.place});}
  for(let d=0;d<batches.length;d++)if(batches[d].visible&&batches[d].material.opacity>.5){const next=detail.frames[d+1],hit=ray.intersectObject(batches[d],false).find(h=>!(next?.mix>0&&next.path.at(-1)===h.instanceId));if(hit){const f=detail.parts[d][hit.instanceId];if(f)hits.push({index:detail.root,path:f.path,point:hit.point.toArray(),distance:hit.distance});}}
  const hit=ray.intersectObject(cells,false).find(h=>current[h.instanceId]?.visible&&!passageField?.has(h.instanceId)&&!(h.instanceId===detail.root&&detail.frames[0].mix>0));if(hit)hits.push({index:hit.instanceId,path:[],point:hit.point.toArray(),distance:hit.distance});
  for(let d=0;d<shells.length;d++)if(shells[d].visible&&shells[d].material.opacity>.5){const hit=ray.intersectObject(shells[d],false)[0];if(hit)hits.push({index:detail.root,path:detail.frames[d].path,point:hit.point.toArray(),distance:hit.distance});}
  return hits.sort((a,b)=>a.distance-b.distance)[0]??null;
 }
 function project(index){const p=current[index];if(!p)return null;const v=new THREE.Vector3().fromArray(p.position).project(camera);return {x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2,visible:p.visible&&v.z>=-1&&v.z<=1};}
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}resize();addEventListener('resize',resize);
 function render(){frameCount++;
  if(world){const w=weather(world);scene.background.set('#091216').lerp(new THREE.Color('#293e42'),w.daylight);ambient.intensity=(continuity?1.1:.45)+w.daylight*2.5;light.intensity=.1+w.daylight*3.7;
   const angle=w.phase*Math.PI*2;light.position.set(Math.cos(angle)*16,Math.sin(angle)*15,8);rain.material.opacity=w.rain*.65*representation.bodies;
   for(let i=0;i<280;i++){const spread=fixture.renderStyle==='fragments',x=Math.sin(i*127.1+world.eco.seed)*(spread?15:7),z=Math.cos(i*71.7)*(spread?25:7)-(spread?15:0),y=8-((world.eco.tick*.16+i*.617)%14);rainPositions.set([x,y,z,x-.035,y-.38,z],i*6);}rain.geometry.attributes.position.needsUpdate=true;
  }renderer.render(scene,camera);}
 function ruleLabels(){return ruleGroup.children.map(m=>{const p=m.position.clone().project(camera);return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2,visible:representation.bodies>.1&&p.z>=-1&&p.z<=1};});}
 return {continuityRayCheck:(x,y,far=Infinity)=>{scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const probe=new THREE.Raycaster();probe.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);probe.far=far;return continuityScene?.verify(probe);},continuityHome:d=>{navigationMotion.stop();navigation={from:pose(),to:continuityScene.startPose(d)};},continuityStart:d=>continuityScene?.startPose(d),continuityAddress:p=>continuityScene?.address(p),recognition:()=>readView,passage:()=>passageField?.active()??null,passageProject:(kind,name)=>{scene.updateMatrixWorld(true);return passageField?.project(kind,name,camera);},passageSelect:id=>passageField?.select(id),update,pick,project,select,setMode,pose,restore,resolvePose,reset,render,ruleLabels,cruise,dolly,rotate,detail:()=>detail?{root:detail.root,source:detail.source,depth:detail.depth,path:detail.path}:null,beginNavigation,navigate,cancelNavigation:()=>{navigation=null;},stopFlight:()=>navigationMotion.stop(),stats:()=>({navigating:!!navigation,frames:frameCount,drawCalls:renderer.info.render.calls,visible:current.filter(p=>p.visible).length,positions:current.map(p=>p.position),weather:world?weather(world):null,motion:navigationMotion.stats(),representation:{...representation,renderedBodies:cells.visible?current.filter(p=>p.visible).length:0,relationEdges:relationEdges.length},natural,continuity:continuityScene?.stats()??null,recognition:readView?{...readView,render:recognitionScene.stats()}:null,partsStudy,passages:passageField?.stats()??[],activePassage:passageField?.active()??null,scale:detail?{root:detail.root,source:detail.source,depth:detail.depth,path:detail.path,rootRadius:detail.frames[0].radius,leafRadius:detail.leaf.radius}:null,fov:camera.fov}),dispose:()=>{renderer.dispose();}};
}
