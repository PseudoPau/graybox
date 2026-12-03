import * as THREE from 'three';
import {BOUNDARY_AXES,JUNCTIONS,CHANNELS,boundaryPhase,signalAt,apertureMotion,FRAGMENTS,FRACTURE_RADIUS,fractureMotion} from './model.js';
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
 if(kind==='aperture'){
  const wall=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({color:'#9b8970',roughness:.9,side:THREE.DoubleSide}));wall.userData={kind:'wall'};group.add(wall);targets.set('wall',wall);let lastHoles='',holes=[];
  const hidden=new THREE.Group();group.add(hidden);for(let j=0;j<3;j++){const points=[];for(let n=0;n<=100;n++){const a=n/100*Math.PI*2;points.push([Math.sin(a)*(1.2+j*.8),Math.cos(a)*(1.4-j*.2),-5-Math.cos(a)*.7-j*.7]);}const strand=line(points,['#8dbab5','#bb9d79','#b2c37f'][j]);hidden.add(strand);}
  const witness=new THREE.Mesh(new THREE.TorusKnotGeometry(.6,.06,100,5),new THREE.MeshBasicMaterial({color:'#d5c7a0'}));witness.position.set(0,0,-4);hidden.add(witness);targets.set('witness',witness);
  return {group,targets,pickables:()=>[wall],phase:eye=>eye[2]>.2?'outside':eye[2]<-1.1?'inside':'opening',constrain:apertureMotion,update:(studies,tick)=>{
   holes=studies.objects.aperture.holes;const key=JSON.stringify(holes);if(key!==lastHoles){const shape=new THREE.Shape();shape.moveTo(-4.5,-3.5);shape.lineTo(4.5,-3.5);shape.lineTo(4.5,3.5);shape.lineTo(-4.5,3.5);shape.closePath();for(const h of holes){const hole=new THREE.Path();hole.absarc(h.x,h.y,h.radius,0,Math.PI*2,true);shape.holes.push(hole);}wall.geometry.dispose();wall.geometry=new THREE.ExtrudeGeometry(shape,{depth:.9,bevelEnabled:false,curveSegments:28});wall.geometry.translate(0,0,-.9);lastHoles=key;}
   witness.rotation.z=tick*.004;hidden.children.forEach((m,i)=>{if(m!==witness)m.rotation.z=Math.sin(tick*.012+i)*.13;});
  },stats:()=>({openings:holes.length,holes:structuredClone(holes),thickness:.9}),dispose:()=>{}};
 }
 if(kind==='fracture'){
  const geometry=points=>{const g=new THREE.BufferGeometry(),v=[];for(const face of [[0,2,1],[0,1,3],[0,3,2],[1,2,3]])for(const i of face)v.push(...points[i]);g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();return g;};
  const pieces=FRAGMENTS.map(p=>{const m=new THREE.Mesh(geometry(p.points),new THREE.MeshStandardMaterial({color:new THREE.Color('#b68e73').multiplyScalar(.85+(p.id%4)*.08),roughness:.9,side:THREE.DoubleSide}));m.position.fromArray(p.center);m.userData={kind:'fragment',id:p.id};group.add(m);targets.set('piece:'+p.id,m);return m;});
  const bonds=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:'#e0d6a6',depthTest:false,transparent:true,opacity:.85}));bonds.renderOrder=1;group.add(bonds);let state=null,selected=null;
  return {group,targets,pickables:()=>state?.broken?pieces:[],phase:eye=>Math.hypot(...eye)>FRACTURE_RADIUS?'outside':'inside',constrain:fractureMotion,select:id=>{selected=id;},update:studies=>{state=studies.objects.fracture;pieces.forEach((m,i)=>{m.position.fromArray(state.broken?state.pieces[i].position:FRAGMENTS[i].center);m.material.color.set('#b68e73').multiplyScalar(.85+(i%4)*.08);if(i===selected)m.material.color.set('#e5dfa6');});const v=[];for(const b of state.bonds)v.push(...state.pieces[b.a].position,...state.pieces[b.b].position);bonds.geometry.dispose();bonds.geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(v,3));},stats:()=>({broken:state?.broken??false,fragments:state?.pieces.length??0,bonds:state?.bonds??[],positions:state?.pieces.map(p=>p.position)??[],mass:FRAGMENTS.reduce((s,p)=>s+p.mass,0)}),dispose:()=>{}};
 }
 throw Error('Study is not implemented: '+kind);
}
