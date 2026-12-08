import * as THREE from '../exhibition/vendor/three.module.js';

// One small, authored assemblage. The returned points belong to the actual
// three planes so diagnostics can measure their projected registration.
export function createPerceptionPanels(parent,config,shared){
  const {plane,mesh,material,texture,sourceMap}=shared;
  const group=new THREE.Group();parent.add(group);
  const targets=[];
  const cameraZ=8.4;
  const front=material('#eee4cf',null,{transparent:true,opacity:.2,depthWrite:false});
  const middle=material('#d1c2a3',null,{transparent:true,opacity:.28,depthWrite:false});
  const paper=material('#f0ecdf');
  const dark=material('#444e45');
  const imageMaterial=material('#ffffff',sourceMap,{roughness:1});

  for(let i=0;i<config.depths.length;i++){
    const z=config.depths[i],factor=(cameraZ-z)/cameraZ;
    const layer=new THREE.Group();layer.position.set(config.x*factor,config.y*factor,z);layer.scale.setScalar(factor);group.add(layer);
    const width=config.width,height=config.height;
    const surface=mesh(layer,plane,i===0?front:i===1?middle:paper,[0,0,0],[width,height,1]);
    targets.push(surface);
    if(i===2){
      // Original repository image stays intact; no recoloring or invented text.
      mesh(layer,plane,imageMaterial,[0,.08,.004],[width*.92,width*.92,1]);
    }
    const c=document.createElement('canvas');c.width=384;c.height=512;const ctx=c.getContext('2d');
    ctx.strokeStyle=i===0?'#555e4c':i===1?'#9a684a':'#5c6458';ctx.lineWidth=1.8;
    const cx=192,cy=230,radius=112;
    ctx.beginPath();ctx.arc(cx,cy,radius,i*Math.PI*2/3,(i+1)*Math.PI*2/3);ctx.stroke();
    ctx.beginPath();
    if(i===0){ctx.moveTo(38,390);ctx.lineTo(38,44);ctx.lineTo(220,44);ctx.moveTo(180,230);ctx.lineTo(206,230);}
    if(i===1){ctx.moveTo(220,44);ctx.lineTo(346,44);ctx.lineTo(346,345);ctx.moveTo(192,217);ctx.lineTo(192,243);}
    if(i===2){ctx.moveTo(346,345);ctx.lineTo(346,390);ctx.lineTo(38,390);}
    ctx.stroke();ctx.fillStyle='#475244';ctx.font='15px monospace';
    if(i===2)ctx.fillText(config.caption,38,470);
    else ctx.fillText(String(i+1),i===0?46:322,76);
    const marks=material('#ffffff',texture(c),{transparent:true,depthWrite:false});
    mesh(layer,plane,marks,[0,0,.008],[width,height,1]);
    if(i===0){
      // A physical matte strip occludes a small portion of the rear drawing.
      // Its relative coverage changes under the bounded observation offset.
      mesh(layer,plane,dark,[width*.28,-height*.04,.014],[width*.10,height*.71,1]);
    }
  }
  return {group,targets,anchor:config.anchor};
}
