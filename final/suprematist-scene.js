import * as THREE from '../exhibition/vendor/three.module.js';
import {suprematistRecords,suprematistPose} from './suprematist-model.js';

export function createSuprematistComposition(root,config,shared){
  const {mesh,box,material,keepGeometry,keepMaterial,palette}=shared;
  const records=suprematistRecords(config.suprematist,config.seed),group=new THREE.Group();
  group.userData.role='midground';root.add(group);
  // Neutral printed fronts and warm material edges: flat composition becomes
  // a shallow spatial object, rather than a book-page texture inside the model.
  const ink=keepMaterial(new THREE.MeshBasicMaterial({color:'#151816',side:THREE.DoubleSide}));
  const gray=keepMaterial(new THREE.MeshBasicMaterial({color:'#84877f',side:THREE.DoubleSide}));
  const edge=material('#bab8a9');
  const circle=keepGeometry(new THREE.CylinderGeometry(.5,.5,1,32));circle.rotateX(Math.PI/2);
  const shape=new THREE.Shape();shape.moveTo(-.5,-.5);shape.lineTo(.5,-.5);shape.lineTo(-.12,.5);shape.closePath();
  const wedge=keepGeometry(new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,steps:1}));wedge.translate(0,0,-.5);
  const objects=records.map(r=>{
    const front=r.tone==='ink'?ink:gray;
    return mesh(group,r.shape==='circle'?circle:r.shape==='wedge'?wedge:box,
      r.shape==='rect'?[edge,edge,edge,edge,front,palette.paper]:r.shape==='circle'?[edge,front,front]:[front,edge],
      [r.x,r.y,0],[r.width,r.height,r.thickness]);
  });
  return {records,objects,update(relative){records.forEach((r,i)=>{const p=suprematistPose(r,relative),o=objects[i];o.position.set(p.x,p.y,p.z);o.rotation.set(0,p.tilt,p.rotation);});}};
}
