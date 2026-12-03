import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {layout,lineageEdges,weather,positionOf} from './model.js';
import {neighbors} from '../genesis-lab/ecology.js';
import {makeFlight} from './flight.js';
const palette=['#c9c0a4','#ac775e','#80a7a5','#8dad65'];
export function makeScene(canvas,fixture){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene();scene.background=new THREE.Color('#11181b');
 const camera=new THREE.PerspectiveCamera(58,1,.015,200);camera.position.set(8,5,11);
 const controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.enablePan=true;controls.minDistance=2;controls.maxDistance=55;controls.mouseButtons.RIGHT=THREE.MOUSE.ROTATE;
 controls.touches.ONE=THREE.TOUCH.ROTATE;controls.touches.TWO=THREE.TOUCH.DOLLY_PAN;
 const ambient=new THREE.HemisphereLight('#eee8d9','#364449',3);scene.add(ambient);const light=new THREE.DirectionalLight('#fff3d1',3);light.position.set(4,8,10);scene.add(light);
 const cells=new THREE.InstancedMesh(fixture.renderStyle==='fragments'?new THREE.IcosahedronGeometry(.55,0):new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({roughness:.85,metalness:.06}),fixture.cells.length);cells.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(cells);
 const context=new THREE.InstancedMesh(cells.geometry,new THREE.MeshBasicMaterial({color:'#9aaea0',wireframe:true,transparent:true,opacity:.12,depthWrite:false}),fixture.cells.length);scene.add(context);
 const seeds=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.10,0),new THREE.MeshBasicMaterial({color:'#e9c36e'}),fixture.cells.length);scene.add(seeds);
 const growth=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.4,0),new THREE.MeshStandardMaterial({color:'#9abd6c',roughness:1}),fixture.cells.length);scene.add(growth);
 const marker=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.16,1.16,1.16)),new THREE.LineBasicMaterial({color:'#e6d9ac'}));scene.add(marker);
 const lines=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:'#91aaa0',transparent:true,opacity:.22}));scene.add(lines);
 const boundary=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(6.5,5.4,9.6)),new THREE.LineBasicMaterial({color:'#b8bc9b',transparent:true,opacity:.4}));scene.add(boundary);
 const groups=new THREE.Group();scene.add(groups);for(let j=0;j<6;j++){const m=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(5.5,4.3,1.08)),new THREE.LineBasicMaterial({color:'#98b9ad',transparent:true,opacity:0}));m.position.z=(j-2.5)*1.12;groups.add(m);}
 const ground=new THREE.GridHelper(fixture.renderStyle==='fragments'?100:40,50,'#31433e','#1e2b2b');ground.position.set(0,-6,fixture.renderStyle==='fragments'?-15:0);scene.add(ground);
 const rainPositions=new Float32Array(280*6),rain=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(rainPositions,3)),new THREE.LineBasicMaterial({color:'#a2c9d4',transparent:true,opacity:0,depthWrite:false}));scene.add(rain);
 const ruleGroup=new THREE.Group();scene.add(ruleGroup);for(let j=0;j<3;j++){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.35),new THREE.MeshBasicMaterial({color:['#c3af8d','#87b9c7','#a0b878'][j],wireframe:true}));m.position.set((j-1)*5,-3,0);ruleGroup.add(m);}
 const noteObjects=new Map(),dummy=new THREE.Object3D(),color=new THREE.Color(),ray=new THREE.Raycaster();
 let current=[],world,observer,hover=null,lastTopology='',frameCount=0,flight=null,navigation=null;
 controls.addEventListener('start',()=>{flight=null;});
 const path=[[26,16,30],[21,12,26],[16,9,21],[13,7,17],[10,6,14],[8,5,11],[5.8,3.8,8.4],[4.2,2.7,6.8]];
 function navigationPose(travel,focus){const lo=Math.floor(travel),hi=Math.min(7,lo+1),t=travel-lo,weight=Math.max(0,Math.min(1,(travel-2)/2));
  const center=fixture.cells.reduce((a,c)=>a.map((v,k)=>v+positionOf(c)[k]/fixture.cells.length),[0,0,0]),p=positionOf(fixture.cells[focus]);
  const target=center.map((v,k)=>v+(p[k]-v)*weight),position=path[lo].map((v,k)=>v+(path[hi][k]-v)*t+target[k]);return {position,target};}
 function pose(){return {position:camera.position.toArray(),target:controls.target.toArray()};}
 function restore(value){if(!value)return;flight=null;navigation=null;camera.position.fromArray(value.position);controls.target.fromArray(value.target);camera.lookAt(controls.target);controls.update();}
 function cruise(dt,direction){if(!flight){if(!direction)return;flight=makeFlight(pose(),fixture.renderStyle!=='fragments');}if(!direction&&Math.abs(flight.stats().speed)<.001)return;const next=flight.step(dt,direction);camera.position.fromArray(next.position);controls.target.fromArray(next.target);controls.update();}
 function beginNavigation(travel,focus){flight=null;navigation={from:pose(),to:navigationPose(travel,focus)};}
 function navigate(p){if(!navigation)return;const {from,to}=navigation;camera.position.fromArray(from.position.map((v,k)=>v+(to.position[k]-v)*p));controls.target.fromArray(from.target.map((v,k)=>v+(to.target[k]-v)*p));controls.update();if(p===1)navigation=null;}
 function reset(){restore({position:[11,8,16],target:[0,0,0]});}
 function update(nextWorld,nextObserver){
  world=nextWorld;observer=nextObserver;const lo=Math.floor(observer.travel),hi=Math.min(7,lo+1),t=observer.travel-lo;
  const a=layout(world,fixture,observer,lo),b=layout(world,fixture,observer,hi);
  current=a.map((p,i)=>({...p,position:p.position.map((v,k)=>v+(b[i].position[k]-v)*t),scale:p.scale+(b[i].scale-p.scale)*t,visible:t<.5?p.visible:b[i].visible}));
  current.forEach((p,i)=>{
   const c=world.eco.cells[i],shape=fixture.cells[i].shape??[1,1,1];dummy.position.fromArray(p.position);dummy.rotation.fromArray(fixture.cells[i].rotation??[0,0,0]);dummy.scale.fromArray(shape.map(v=>v*(p.visible?p.scale:0)));dummy.updateMatrix();cells.setMatrixAt(i,dummy.matrix);
   dummy.scale.fromArray(shape.map(v=>v*(p.context?p.scale:0)));dummy.updateMatrix();context.setMatrixAt(i,dummy.matrix);dummy.rotation.set(0,0,0);
   color.set(palette[c.kind]).multiplyScalar(1-c.wet*.3);if(observer.lens==='water')color.set('#334849').lerp(new THREE.Color('#7ed6e7'),c.wet);
   if(observer.lens==='lineage')color.set(c.parent==='visitor'?'#d7d799':c.parent?'#9aca87':'#354348');
   if(i===observer.focus)color.lerp(new THREE.Color('#fff3c8'),.3);cells.setColorAt(i,color);
   dummy.position.y+=p.scale*.6;dummy.scale.setScalar(p.visible&&(c.seeded||c.failed)?(c.failed?.5:1):0);dummy.updateMatrix();seeds.setMatrixAt(i,dummy.matrix);
   dummy.scale.set(p.visible?Math.sqrt(c.growth)*p.scale:0,p.visible?Math.sqrt(c.growth)*p.scale*2:0,p.visible?Math.sqrt(c.growth)*p.scale:0);dummy.updateMatrix();growth.setMatrixAt(i,dummy.matrix);
  });
  for(const mesh of [cells,seeds,growth,context]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}cells.instanceColor.needsUpdate=true;
  const selected=current[hover??observer.focus];marker.visible=!!selected?.visible;if(selected){marker.position.fromArray(selected.position);marker.scale.setScalar(selected.scale);}
  boundary.visible=fixture.renderStyle!=='fragments'&&!observer.scope.length;boundary.material.opacity=Math.max(0,1-Math.abs(observer.travel-3))*.4;
  ruleGroup.visible=Math.abs(observer.travel-1)<.8;for(const m of ruleGroup.children){m.material.transparent=true;m.material.opacity=Math.max(0,1-Math.abs(observer.travel-1));}
  for(const m of groups.children)m.material.opacity=fixture.renderStyle==='fragments'?0:Math.max(0,1-Math.abs(observer.travel-2))*.35;
  const topology=Math.round(observer.travel)+':'+observer.travel.toFixed(3)+':'+observer.focus+':'+observer.scope.join()+':'+world.eco.seq+':'+observer.lens;
  if(topology!==lastTopology){
   const vertices=[],node=Math.round(observer.travel);
   if(observer.lens==='lineage'){
    for(const [child,parent] of lineageEdges(world,fixture))if(current[child].visible&&current[parent].visible)vertices.push(...current[child].position,...current[parent].position);
   }else for(const p of current)if(p.visible){
    if(node===1){for(let j=0;j<3;j++)if(j!==2||world.eco.cells[p.index].growth===0)vertices.push(...p.position,(j-1)*5,-3,0);}
    else if([2,4,7].includes(node))for(const j of neighbors(fixture,p.index))if(j>p.index&&current[j].visible)vertices.push(...p.position,...current[j].position);
   }
   lines.geometry.dispose();lines.geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));lastTopology=topology;
  }
  for(const note of world.notes){
   if(!noteObjects.has(note.id)){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.18),new THREE.MeshBasicMaterial({color:'#f0d488',wireframe:true}));m.userData.note=note.id;scene.add(m);noteObjects.set(note.id,m);}
   const m=noteObjects.get(note.id),p=current[note.target];m.position.fromArray(p.position);m.position.y+=p.scale*.85+.25;
   // A note remains at its source even if that substrate has fractured.
   m.visible=!observer.scope.length||observer.scope.at(-1)===note.target||neighbors(fixture,observer.scope.at(-1)).includes(note.target);
  }
 }
 function setMode(mode){const viewing=mode==='observe';controls.mouseButtons.LEFT=viewing?THREE.MOUSE.ROTATE:null;controls.touches.ONE=viewing?THREE.TOUCH.ROTATE:null;}
 function select(index){hover=index;const p=current[index??observer?.focus];marker.visible=!!p?.visible;if(p){marker.position.fromArray(p.position);marker.scale.setScalar(p.scale);}}
 function pick(x,y){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);
  const note=ray.intersectObjects([...noteObjects.values()].filter(m=>m.visible),false)[0];if(note)return {note:note.object.userData.note,index:world.notes.find(n=>n.id===note.object.userData.note).target};
  const hit=ray.intersectObject(cells,false)[0];return hit&&current[hit.instanceId]?.visible?{index:hit.instanceId,point:hit.point.toArray()}:null;
 }
 function project(index){const p=current[index];if(!p)return null;const v=new THREE.Vector3().fromArray(p.position).project(camera);return {x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2,visible:p.visible&&v.z>=-1&&v.z<=1};}
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}resize();addEventListener('resize',resize);
 function render(){frameCount++;
  if(world){const w=weather(world);scene.background.set('#091216').lerp(new THREE.Color('#293e42'),w.daylight);ambient.intensity=.45+w.daylight*2.5;light.intensity=.1+w.daylight*3.7;
   const angle=w.phase*Math.PI*2;light.position.set(Math.cos(angle)*16,Math.sin(angle)*15,8);rain.material.opacity=w.rain*.65;
   for(let i=0;i<280;i++){const spread=fixture.renderStyle==='fragments',x=Math.sin(i*127.1+world.eco.seed)*(spread?15:7),z=Math.cos(i*71.7)*(spread?25:7)-(spread?15:0),y=8-((world.eco.tick*.16+i*.617)%14);rainPositions.set([x,y,z,x-.035,y-.38,z],i*6);}rain.geometry.attributes.position.needsUpdate=true;
  }renderer.render(scene,camera);}
 function ruleLabels(){return ruleGroup.children.map(m=>{const p=m.position.clone().project(camera);return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2,visible:p.z>=-1&&p.z<=1};});}
 return {update,pick,project,select,setMode,pose,restore,reset,render,ruleLabels,cruise,beginNavigation,navigate,cancelNavigation:()=>{navigation=null;},stopFlight:()=>flight?.stop(),stats:()=>({frames:frameCount,drawCalls:renderer.info.render.calls,visible:current.filter(p=>p.visible).length,positions:current.map(p=>p.position),weather:world?weather(world):null,flight:flight?.stats()??null}),dispose:()=>{controls.dispose();renderer.dispose();}};
}
