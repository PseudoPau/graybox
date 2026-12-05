import * as THREE from '../exhibition/vendor/three.module.js';
import {fieldBodyPose,fieldDetails,fieldSquareParts} from './field-model.js';

export function createSquareField(root,config,shared){
  const {mesh,box,material,keepMaterial,palette}=shared,field=config.field;
  const group=new THREE.Group();group.userData.role='midground';root.add(group);
  const outline=field.outline?shared.keepGeometry(new THREE.EdgesGeometry(box)):null;
  const outlineMaterial=outline?keepMaterial(new THREE.LineBasicMaterial({color:'#42665c',transparent:true})):null;
  const hosts=field.bodies.map(b=>{
    const host=new THREE.Group();group.add(host);
    if(field.notation||field.outline)host.userData.role='skin';
    mesh(host,box,material(b.color,palette.stone.map),[0,0,0],b.size);
    if(outline){const trace=new THREE.LineSegments(outline,outlineMaterial);trace.userData.role='contour';trace.scale.set(...b.size);host.add(trace);}
    return host;
  });
  for(const l of field.lines){
    const points=l.points.map(p=>new THREE.Vector3(...p));
    const geometry=shared.keepGeometry(new THREE.BufferGeometry().setFromPoints(points));
    const line=new THREE.Line(geometry,keepMaterial(new THREE.LineBasicMaterial({color:l.color})));group.add(line);
  }
  const details=fieldDetails(field,config.seed);
  for(const d of details)mesh(hosts[d.host],box,d.tone==='oxide'?palette.oxide:palette.dark,d.position,d.size);
  if(field.notation){
    const notation=new THREE.Group();notation.userData.role='notation';root.add(notation);
    for(const n of field.notation)shared.label(notation,n.text,n.position,n.width,'#203f38');
  }
  let core=null;
  if(field.square&&!config.square&&config.kind!=='ledger'){
    const front=keepMaterial(new THREE.MeshBasicMaterial({color:field.square.color,side:THREE.FrontSide}));
    core=new THREE.Group();core.position.set(0,0,1.35);core.scale.set(field.square.side,field.square.side,.035);
    core.userData.role='axisSquare';root.add(core);
    for(let i=0;i<4;i++)mesh(core,box,[palette.edgePaper,palette.edgePaper,palette.edgePaper,palette.edgePaper,front,front],[0,0,0],[1,1,1]);
  }
  return {hosts,core,details,update(relative,score=null){
    hosts.forEach((h,i)=>{const p=fieldBodyPose(field.bodies[i],relative);h.position.set(p.position[0]*(score?.clearX??1),p.position[1]*(score?.clearY??1),p.position[2]*(score?.depth??1));h.scale.z=score?.depth??1;h.rotation.set(...p.rotation);});
    if(core){core.position.z=score?.coreZ??1.35;fieldSquareParts(score?.squarePhase??relative).forEach((p,i)=>{const part=core.children[i];part.position.set(p.x,p.y,0);part.scale.set(p.w,p.h,1);part.visible=p.w*p.h>.000001;});}
  }};
}
