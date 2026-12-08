import * as THREE from '../exhibition/vendor/three.module.js';
import {seeded} from './model.js';
import {createSuprematistComposition} from './suprematist-scene.js';
import {createSquareField} from './field-scene.js';

// Finite authored families; no general-purpose generator or time-dependent state.
export function createArtifact(root,config,shared){
  const {mesh,plane,box,grain,material,keepGeometry,canvasTexture,label,palette}=shared;
  const random=seeded(config.seed),range=(a,b)=>a+(b-a)*random();
  const slab=(mat,p,s,r=[0,0,0])=>mesh(root,box,palette[mat],p,s,r);
  const field=config.field?createSquareField(root,config,shared):null;
  const suprematist=config.suprematist&&!field?createSuprematistComposition(root,config,shared):null;
  if(config.kind==='extent'){
    if(!suprematist&&!field){
      const count=Math.round(9*config.sparsity);
      for(let i=0;i<count;i++){
        const side=i%2?-1:1;
        slab(i%3?'plaster':'dark',[side*range(1.7,6),range(-3.4,3.4),range(-6,-.5)],
          [range(1.2,5),range(.025,.09),range(.2,1.4)],[range(-.2,.2),range(-.4,.4),range(-.7,.7)]);
      }
      slab('stone',[-1.8,-1.8,-3],[2.8,.045,1.7],[.04,.1,.17]);
      if(config.exponent<9)slab('oxide',[2.3,.8,-2],[.7,.045,.06],[0,.1,-.5]);
    }
    label(root,config.exponent===9?'THE KNOWN EXTENT':'A WORLD IS ALSO A CONSTRUCTION',[-2.4,-2.3,-3],3.2);
  }
  if(config.kind==='structure'){
    if(!suprematist&&!field){
      for(let i=0;i<config.density;i++){
        const side=i%2?-1:1,step=Math.floor(i/2);
        const x=.65+(i%3-1)*.7+step*.12,y=Math.sin(step*.8)*1.1,z=-step*.42;
        slab(i%5===0?'oxide':i%3?'plaster':'stone',[x,y,z],
          [range(.05,.17),range(3,6),range(.4,1.2)],[range(-.08,.08),side*.22,side*(.12+step*.016)]);
        if(i%4===0)slab('dark',[x,y-1.5,z],[range(1.5,3),.045,.14],[.04,side*.2,.18]);
      }
      slab('stone',[-.4,-2.25,-2],[7,.075,4],[.03,-.1,-.07]);
      slab('celluloid',[1.7,.4,1],[.75,2.2,.018],[0,-.3,-.2]);
    }
    label(root,'SECTION / ORGANISATION / VOID',[-2.7,2.7,-2],3.5);
  }
  if(config.kind==='terrain'){
    // Two cut banks, triangulated in depth. The axis passes through their void.
    for(const side of [-1]){
      const rows=24,cols=6,positions=[],colors=[],indices=[];
      for(let y=0;y<=rows;y++)for(let z=0;z<=cols;z++){
        const depth=-3.8+z*.8,vertical=-4+y/3;
        const ridge=.95+.28*Math.sin(y*.65+side)+.16*Math.cos(z*.9+y*.2)+range(0,.11);
        positions.push(side*(ridge+z*.15),vertical,depth);
        const band=y%6===0?.55:y%3===0?.73:.87;
        colors.push(band,band*.94,band*.79);
        if(y<rows&&z<cols){const a=y*(cols+1)+z,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1);}
      }
      const geometry=keepGeometry(new THREE.BufferGeometry());geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();
      mesh(root,geometry,material('#c8c3af',null,{vertexColors:true,flatShading:true}),[0,0,0],[1,1,1]);
    }
    for(let i=0;i<(field?Math.min(6,config.density):config.density);i++){
      const side=i%2?-1:1;
      slab(i%4?'stone':'dark',[side*range(1.3,3.8),range(-3,3),range(-2.5,.2)],
        [range(.3,1.4),range(.025,.1),range(.2,1.2)],[range(-.15,.15),range(-.3,.3),range(-.3,.3)]);
    }
    slab('paper',[-.4,-2.5,-1],[4,.035,2.5],[.03,.06,.04]);
  }
  if(config.kind==='crystal'||config.kind==='traces'){
    const count=config.density,geometry=config.kind==='crystal'?grain:box;
    const grains=new THREE.InstancedMesh(geometry,palette[config.kind==='crystal'?'stone':'paper'],count),dummy=new THREE.Object3D();root.add(grains);
    for(let i=0;i<count;i++){
      const side=i%2?-1:1,angle=i*2.399963;
      // Biased banks leave a readable central path, rather than a particle tunnel.
      dummy.position.set(side*range(.75,3.2),Math.sin(angle)*range(.9,3),range(-2,1.2));
      dummy.rotation.set(range(-.6,.6),range(-.6,.6),angle);
      const size=range(.08,.32);dummy.scale.set(size,config.kind==='crystal'?size*range(1,3):range(.6,1.5),size*.28);dummy.updateMatrix();grains.setMatrixAt(i,dummy.matrix);
    }
    grains.computeBoundingSphere();
    const formulas=['x(s) = x₀ · 10⁻ˢ','a fragment of a fragment','∂ / ∂s','[ trace ]','return(x) = x'];
    for(let i=0;i<config.fragments;i++){
      const side=i%2?-1:1,x=side*range(1.1,2.4),y=range(-2,2),z=range(-1.5,.4);
      slab(i%2?'celluloid':'paper',[x,y,z],[range(.4,.8),range(.5,1.2),.018],[0,side*.25,side*.15]);
      label(root,formulas[i],[x-.4,y+.12,z+.04],1.4,i%2?'#4f493a':'#454b40');
    }
    if(config.kind==='crystal')slab('dark',[-1.3,.5,-2],[.08,4.6,.2],[.06,.12,-.3]);
  }
  if(config.kind==='ledger'){
    slab('dark',[0,0,-.12],[3.5,2.3,.08]);
    slab('paper',[0,0,-.065],[3.36,2.16,.025]);
    const c=document.createElement('canvas');c.width=1024;c.height=640;const ctx=c.getContext('2d');
    ctx.fillStyle='#eee8da';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#303a31';
    ctx.font='18px monospace';ctx.fillText('GRAYBOX / THE VISITORS’ LEDGER',72,80);
    ctx.font='54px Georgia, "PingFang SC", serif';ctx.fillText('留言处',72,185);
    ctx.font='24px Georgia, serif';ctx.fillText('Every passage leaves a trace.',72,240);
    ctx.strokeStyle='#92947e';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(72,300);ctx.lineTo(952,300);ctx.stroke();
    ctx.font='19px "PingFang SC", sans-serif';ctx.fillText('你已抵达这次穿越的最深处。',72,367);ctx.fillText('在这里停留，或沿原路返回。',72,412);
    const face=mesh(root,plane,material('#ffffff',canvasTexture(c)),[0,0,-.04],[3.32,2.075,1]);
    label(root,'10⁻⁹ / A PLACE TO LEAVE A WORD',[-1.6,-1.42,0],3.2);
    slab('oxide',[-1.48,1.07,.02],[.24,.07,.025]);
    return {ledger:face};
  }
  return {suprematist,field};
}
