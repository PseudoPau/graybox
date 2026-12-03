import * as THREE from 'three';
import {BOUNDARY_AXES,JUNCTIONS,CHANNELS,boundaryPhase,signalAt} from './model.js';
function line(points,color,opacity=1){return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p))),new THREE.LineBasicMaterial({color,transparent:opacity<1,opacity}));}
export function makeObject(kind,scene){
 const group=new THREE.Group();scene.add(group);const targets=new Map();
 if(kind==='boundary'){
  const shell=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),new THREE.MeshStandardMaterial({color:'#64777a',roughness:.9,side:THREE.FrontSide}));shell.scale.fromArray(BOUNDARY_AXES);group.add(shell);
  const inward=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),new THREE.MeshBasicMaterial({color:'#020405',side:THREE.BackSide}));inward.scale.fromArray(BOUNDARY_AXES);group.add(inward);
  const dark=new THREE.Mesh(new THREE.SphereGeometry(.72,48,32),new THREE.MeshBasicMaterial({color:'#020405',side:THREE.FrontSide}));dark.scale.fromArray(BOUNDARY_AXES);group.add(dark);
  const outerThreads=[];for(let j=0;j<3;j++){const points=[];for(let n=0;n<=90;n++){const a=n/90*Math.PI*2;points.push([Math.cos(a)*6.02,Math.sin(a)*4.82*Math.cos(j*.7),Math.sin(a)*9.02*Math.sin(j*.7)]);}const thread=line(points,'#a2b7ac',.45);outerThreads.push(thread);group.add(thread);}
  const nodes=JUNCTIONS.map((p,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.12,12,8),new THREE.MeshBasicMaterial({color:'#81a59c'}));m.position.fromArray(p);m.userData={kind:'junction',id:i};group.add(m);targets.set('junction:'+i,m);return m;});
  for(const [a,b] of CHANNELS){const from=new THREE.Vector3(...JUNCTIONS[a]),to=new THREE.Vector3(...JUNCTIONS[b]),mid=from.clone().lerp(to,.5).add(new THREE.Vector3(0,(a%2?-.4:.4),.3)),curve=new THREE.QuadraticBezierCurve3(from,mid,to),mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,30,.025,5,false),new THREE.MeshBasicMaterial({color:'#52796e'}));group.add(mesh);}
  // Dim flecks occupy the thick boundary itself, providing real near/far motion.
  for(let i=0;i<18;i++){const a=i*2.399,r=.78+(i%3)*.055,p=[Math.cos(a)*r*BOUNDARY_AXES[0]*.8,Math.sin(a)*r*BOUNDARY_AXES[1]*.8,(i%2?1:-1)*Math.sqrt(1-.64)*r*BOUNDARY_AXES[2]],m=new THREE.Mesh(new THREE.SphereGeometry(.035,5,4),new THREE.MeshBasicMaterial({color:'#172b2a'}));m.position.fromArray(p);group.add(m);}
  for(const [i,p] of [[-.14,.08,7.05],[.21,-.13,7.25],[-.08,-.21,7.5],[.35,.15,6.95]].entries()){const m=new THREE.Mesh(new THREE.SphereGeometry(.012,5,4),new THREE.MeshBasicMaterial({color:'#263d38'}));m.position.fromArray(p);group.add(m);targets.set('fleck:'+i,m);}
  return {group,targets,pickables:()=>nodes,phase:eye=>boundaryPhase(eye),update:(studies,tick)=>{nodes.forEach((m,i)=>{const s=signalAt(studies,i,tick);m.material.color.set('#81a59c').lerp(new THREE.Color('#f3dca0'),s);m.scale.setScalar(1+s*.8);});const echo=Math.max(...nodes.map((_,i)=>signalAt(studies,i,tick)));outerThreads.forEach(m=>m.material.color.set('#a2b7ac').lerp(new THREE.Color('#f3dca0'),echo));},stats:()=>({junctions:6,channels:6}),dispose:()=>{}};
 }
 throw Error('Study is not implemented: '+kind);
}
