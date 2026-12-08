// A finite, source-bound visual rehearsal. Geometry represents the existing
// source's wet/seed/growth state; it is not a second microscopic simulation.
import * as THREE from 'three';
export const CONTINUITY_SOURCE=109;
export const CONTINUITY_KEY='graybox-genesis-continuity-study-v1';
export function makeContinuityScene(scene,baseGeometry,source=CONTINUITY_SOURCE){
 const group=new THREE.Group();group.matrixAutoUpdate=false;scene.add(group);
 const raw=baseGeometry.attributes.position,faces=[];
 for(let i=0;i<raw.count;i+=3){const a=new THREE.Vector3().fromBufferAttribute(raw,i),b=new THREE.Vector3().fromBufferAttribute(raw,i+1),c=new THREE.Vector3().fromBufferAttribute(raw,i+2),normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();faces.push({a,b,c,normal,center:a.clone().add(b).add(c).divideScalar(3)});}
 let site=faces[0],ready=false,state=null,frame=new THREE.Matrix4(),inverse=new THREE.Matrix4(),lastColor='';
 const bins=new Map(),key=p=>[p.x,p.y,p.z].map(v=>Math.floor(v/.04)).join(':'),grainProxy=new THREE.Mesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshBasicMaterial());grainProxy.matrixAutoUpdate=false;
 let rng=117;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 const grainGeometry=new THREE.IcosahedronGeometry(1,0),grainMaterial=new THREE.MeshStandardMaterial({roughness:.92,vertexColors:false}),grains=new THREE.InstancedMesh(grainGeometry,grainMaterial,faces.length*650);group.add(grains);
 const water=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,6),new THREE.MeshStandardMaterial({color:'#69b8c0',roughness:.15,metalness:.12,transparent:true,opacity:.8}),32);group.add(water);
 const shoot=new THREE.CubicBezierCurve3(new THREE.Vector3(),new THREE.Vector3(.04,.28,0),new THREE.Vector3(.25,.65,0),new THREE.Vector3(.55,1,0));
 const sprouts=new THREE.InstancedMesh(new THREE.TubeGeometry(shoot,24,.018,5,false),new THREE.MeshStandardMaterial({color:'#9abd6c',roughness:.8}),3);group.add(sprouts);
 const leaves=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),sprouts.material,18);group.add(leaves);
 const seed=new THREE.Mesh(new THREE.IcosahedronGeometry(.009,1),new THREE.MeshStandardMaterial({color:'#eed080',roughness:.7}));group.add(seed);
 const dummy=new THREE.Object3D(),color=new THREE.Color(),up=new THREE.Vector3(0,1,0),records=[],drops=Array.from({length:32},()=>({angle:random()*Math.PI*2,radius:Math.sqrt(random())*.055,size:.002+random()*.004}));
 function setup(matrix,outward){
  if(ready)return;ready=true;site=faces.reduce((a,b)=>a.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(matrix)).dot(outward)>b.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(matrix)).dot(outward)?a:b);
  const tangent=site.b.clone().sub(site.a).normalize(),bitangent=site.normal.clone().cross(tangent).normalize();
  for(const face of faces)for(let i=0;i<650;i++){
   let u=random(),v=random();if(u+v>1){u=1-u;v=1-v;}
   const p=face.a.clone().multiplyScalar(1-u-v).addScaledVector(face.b,u).addScaledVector(face.c,v),channel=Math.sin(p.x*37+Math.sin(p.z*23))*Math.cos(p.y*49-p.z*11),size=(.003+random()*.008)*(Math.abs(channel)<.16?.3:1);
   dummy.position.copy(p).addScaledVector(face.normal,size*.35);dummy.quaternion.setFromUnitVectors(up,face.normal);dummy.rotateY(random()*Math.PI);dummy.scale.set(size*(.7+random()),size*(.3+random()*.3),size*(.6+random()));dummy.updateMatrix();grains.setMatrixAt(records.length,dummy.matrix);const bin=key(dummy.position);if(!bins.has(bin))bins.set(bin,[]);bins.get(bin).push(records.length);records.push({matrix:dummy.matrix.clone(),shade:.7+random()*.5,channel});
  }
  grains.instanceMatrix.needsUpdate=true;grains.computeBoundingSphere();group.userData.tangent=tangent;group.userData.bitangent=bitangent;
 }
 function validAddress(a){return a&&Array.isArray(a.point)&&a.point.length===3&&a.point.every(n=>Number.isFinite(n)&&Math.abs(n)<2)&&Array.isArray(a.normal)&&a.normal.length===3&&a.normal.every(Number.isFinite)&&Math.abs(Math.hypot(...a.normal)-1)<.01;}
 function address(point){const p=new THREE.Vector3(...point).applyMatrix4(inverse);let best=null;
  for(const f of faces){const q=new THREE.Triangle(f.a,f.b,f.c).closestPointToPoint(p,new THREE.Vector3()),distance=q.distanceTo(p);if(!best||distance<best.distance)best={distance,point:q.toArray(),normal:f.normal.toArray()};}
  return {point:best.point,normal:best.normal};
 }
 function location(value){return validAddress(value)?{point:new THREE.Vector3(...value.point),normal:new THREE.Vector3(...value.normal)}:{point:site.center.clone(),normal:site.normal.clone()};}
 function update(world,matrix,outward){
  frame.copy(matrix);inverse.copy(frame).invert();group.matrix.copy(matrix);setup(matrix,outward);const c=world.eco.cells[source];state=c;group.visible=c.alive;
  const tint=new THREE.Color(['#c9c0a4','#ac775e','#80a7a5','#8dad65'][c.kind]).lerp(new THREE.Color('#fff3c8'),.3);
  const colorKey=c.kind+':'+c.wet;if(colorKey!==lastColor){lastColor=colorKey;for(let i=0;i<records.length;i++){color.copy(tint).multiplyScalar(records[i].shade*(1-c.wet*(.2+Math.max(0,records[i].channel)*.35)));grains.setColorAt(i,color);}grains.instanceColor.needsUpdate=true;}
  const wet=location(world.continuity117?.wet),germ=location(world.continuity117?.seed),axis=new THREE.Vector3(1,0,0).cross(wet.normal);if(axis.length()<.1)axis.set(0,0,1).cross(wet.normal);axis.normalize();const across=wet.normal.clone().cross(axis);
  drops.forEach((d,i)=>{const pulse=1+Math.sin(world.eco.tick*.08+i)*.025,p=wet.point.clone().addScaledVector(axis,Math.cos(d.angle)*d.radius).addScaledVector(across,Math.sin(d.angle)*d.radius);dummy.position.copy(p).addScaledVector(wet.normal,.005);dummy.quaternion.setFromUnitVectors(up,wet.normal);dummy.scale.set(d.size*c.wet*pulse,d.size*.24*c.wet,d.size*c.wet/pulse);dummy.updateMatrix();water.setMatrixAt(i,dummy.matrix);});water.instanceMatrix.needsUpdate=true;water.computeBoundingSphere();water.visible=c.wet>.005;
  seed.position.copy(germ.point).addScaledVector(germ.normal,.012);seed.scale.setScalar(c.failed?.55:1);seed.material.color.set(c.failed?'#615340':'#eed080');seed.visible=c.seeded||c.failed;
  const growth=c.growth,height=Math.sqrt(growth)*.18,tan=new THREE.Vector3(1,0,0).cross(germ.normal);if(tan.length()<.1)tan.set(0,0,1).cross(germ.normal);tan.normalize();const bit=germ.normal.clone().cross(tan);
  const orientation=new THREE.Quaternion().setFromUnitVectors(up,germ.normal);
  for(let branch=0;branch<3;branch++){const angle=branch*Math.PI*2/3;dummy.position.copy(germ.point).addScaledVector(germ.normal,.006);dummy.quaternion.copy(orientation);dummy.rotateY(angle);dummy.scale.setScalar(height);dummy.updateMatrix();sprouts.setMatrixAt(branch,dummy.matrix);
   for(let i=0;i<6;i++){const t=.22+i*.12,p=shoot.getPoint(t).applyAxisAngle(up,angle).multiplyScalar(height).applyQuaternion(orientation);dummy.position.copy(germ.point).addScaledVector(germ.normal,.006).add(p);dummy.quaternion.copy(orientation);dummy.rotateY(angle+(i%2?1:-1)*.8);dummy.rotateZ(.7);dummy.scale.set(height*.09,height*.16,height*.025);dummy.updateMatrix();leaves.setMatrixAt(branch*6+i,dummy.matrix);}}
  for(const m of [sprouts,leaves]){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();m.visible=growth>0;}

 }
 function pick(ray){
  if(!group.visible||!ready)return null;const localRay=ray.ray.clone().applyMatrix4(inverse),o=localRay.origin,d=localRay.direction,b=o.dot(d),discriminant=b*b-o.lengthSq()+.6*.6;if(discriminant<0)return null;
  const end=-b+Math.sqrt(discriminant);if(end<0)return null;const start=Math.max(0,-b-Math.sqrt(discriminant)),ids=new Set();
  // Walk the finite source's local grid. Neighbor bins include the entire
  // maximum grain radius, including grazing rays and finite collision rays.
  for(let t=start;t<=end+.03;t+=.03){const p=localRay.at(Math.min(t,end),new THREE.Vector3()),cell=[p.x,p.y,p.z].map(v=>Math.floor(v/.04));for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)for(const id of bins.get([cell[0]+x,cell[1]+y,cell[2]+z].join(':'))??[])ids.add(id);}
  let hit=null;for(const id of ids){grainProxy.matrixWorld.multiplyMatrices(frame,records[id].matrix);const h=ray.intersectObject(grainProxy,false)[0];if(h&&(!hit||h.distance<hit.distance))hit=h;}
  return hit?{index:source,path:[],point:hit.point.toArray(),distance:hit.distance,kind:'surface'}:null;
 }
 function verify(ray){const fast=pick(ray),full=ray.intersectObject(grains,false)[0];return {fast:fast?.distance??null,full:full?.distance??null,match:(!fast&&!full)||!!fast&&!!full&&Math.abs(fast.distance-full.distance)<1e-7};}

 function startPose(distance=3){const point=site.center.clone().applyMatrix4(frame),normal=site.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(frame));return {position:point.clone().addScaledVector(normal,distance).toArray(),target:point.toArray(),frame:{root:source,path:[]}};}
 function stats(){const p=site.center.clone().applyMatrix4(frame);return {source,grainCount:records.length,frame:frame.toArray(),site:p.toArray(),normal:site.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(frame)).toArray(),seeded:state?.seeded,growth:state?.growth,wet:state?.wet,geometrySignature:records.slice(0,4).map(r=>r.matrix.toArray()),finite:true};}
 return {update,pick,verify,address,startPose,stats,grains};
}
