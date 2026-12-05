import * as THREE from '../exhibition/vendor/three.module.js';
import {seeded} from './model.js';
import {fieldSquareParts} from './field-model.js';
import {laminaPoint,relationPoint,spatialPose} from './spatial-model.js';

// Three authored sections sharing the existing renderer, ownership and scale score.
export function createSpatialStudy(root,config,shared){
  const {mesh,box,plane,grain,material,keepGeometry,keepMaterial,canvasTexture,palette}=shared;
  const rand=seeded(config.seed),group=new THREE.Group();root.add(group);
  const anchors=[],dynamic=[],core=[];let attachments=0;
  const basic=(color,extra={})=>keepMaterial(new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,...extra}));
  const slab=(p,s,color,r=[0,0,0],parent=group)=>mesh(parent,box,material(color,palette.stone.map),p,s,r);
  const curve=(points,color,width=.01,parent=group)=>{
    const c=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    return mesh(parent,keepGeometry(new THREE.TubeGeometry(c,64,width,4,false)),basic(color),[0,0,0],[1,1,1]);
  };
  function surface(fn,nu,nv,mat,parent=group){
    const p=[],uv=[],idx=[];
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){p.push(...fn(i/nu,j/nv));uv.push(i/nu,j/nv);if(i<nu&&j<nv){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1);}}
    const g=keepGeometry(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    return mesh(parent,g,mat,[0,0,0],[1,1,1]);
  }
  function text(str,p,w,color='#e4e5d8',rotation=[0,0,0],parent=group){
    // A fixed text atlas, without the older labels' long underline.
    const c=document.createElement('canvas');c.width=1024;c.height=128;const ctx=c.getContext('2d');
    ctx.font='54px Georgia, serif';
    ctx.fillStyle=color;ctx.fillText(str,8,84,1008);
    const t=canvasTexture(c),m=basic('#ffffff',{map:t,transparent:true,depthWrite:false});
    return mesh(parent,plane,m,p,[w,w*128/1024,1],rotation);
  }
  function instance(geometry,mat,records,parent=group){
    const m=new THREE.InstancedMesh(geometry,mat,records.length),d=new THREE.Object3D();parent.add(m);
    for(const [i,r] of records.entries()){d.position.set(...r.p);d.scale.set(...r.s);d.rotation.set(...(r.r??[0,0,0]));d.updateMatrix();m.setMatrixAt(i,d.matrix);}m.computeBoundingSphere();return m;
  }
  if(config.spatial==='site'){
    const sky=document.createElement('canvas');sky.width=8;sky.height=512;const ctx=sky.getContext('2d');
    const gradient=ctx.createLinearGradient(0,0,0,512);gradient.addColorStop(0,'#76969e');gradient.addColorStop(.58,'#c9d4cc');gradient.addColorStop(1,'#e8dfc5');ctx.fillStyle=gradient;ctx.fillRect(0,0,8,512);
    mesh(group,plane,basic('#ffffff',{map:canvasTexture(sky)}),[0,14,-67],[190,120,1]);
    for(const b of config.masses)slab(b.p,b.s,b.color,b.r);
    // A continuous, asymmetrical ground recedes 65 local units.
    const terrain=surface((u,v)=>{const x=(u-.5)*75,z=7-v*65;
      return [x,-3.4-.014*x*x+1.3*Math.sin(x*.19+v*5)+.6*Math.cos(v*19+x*.3),z];},60,55,material('#acb2a3',palette.stone.map,{flatShading:true}));
    const pos=terrain.geometry.attributes.position,colors=[];
    for(let i=0;i<pos.count;i++){const y=pos.getY(i),z=pos.getZ(i),t=.56+.18*Math.sin(y*2+z*.21);colors.push(t+.11,t+.12,t+.06);}
    terrain.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));terrain.material.vertexColors=true;
    // Thin distant cut face, interrupted strata, walkway / small survey posts.
    for(let i=0;i<7;i++)slab([14-i*.7,-4+i*.6,-32-i*1.5],[24,.1,1.2],'#8c9e9b',[0,.12,.025]);
    for(let i=0;i<14;i++){const z=4-i*.72;slab([-1.4,-1.94-i*.014,z],[1.1,.035,.12],'#d3c8aa');}
    instance(box,basic('#313e39'),Array.from({length:17},(_,i)=>({p:[-2.65,-1.65,4-i*1.1],s:[.025,.65,.025]})));
    curve([[-2.65,-1.36,4],[-2.65,-1.36,-5],[-2.65,-1.36,-14]],'#5f6b59',.014);
    slab([3,-1.66,-8],[.15,.72,.14],'#a13e25');slab([3,-1.25,-8],[.38,.035,.14],'#a13e25');
    text('660 / SECTION',[-3,-1.5,4.9],1.3,'#283b32');
    // Object → square aperture. Four real pieces open, exposing a material slit.
    const frame=new THREE.Group();group.add(frame);frame.position.set(0,.05,1.3);
    const ink=basic('#222622');for(let i=0;i<4;i++)core.push(mesh(frame,box,ink,[0,0,0],[1,1,.045]));
    anchors.push({name:'near cut',object:group.children[1]},{name:'distant cantilever',object:group.children[3]},{name:'square / aperture',object:frame});
  }else if(config.spatial==='interior'){
    const scan=document.createElement('canvas');scan.width=scan.height=512;const ctx=scan.getContext('2d');
    ctx.fillStyle='#c7b791';ctx.fillRect(0,0,512,512);
    for(let i=0;i<3800;i++){const x=rand()*512,y=rand()*512;ctx.strokeStyle=i%3?'#564a3024':'#fff2d13c';ctx.lineWidth=.3+rand()*.9;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+rand()*9,y+6,x-4,y+10,x+rand()*5,y+18+rand()*35);ctx.stroke();}
    for(let i=0;i<12;i++){const x=rand()*512,g=ctx.createLinearGradient(x,0,x+18,0);g.addColorStop(0,'#40342000');g.addColorStop(.5,'#40342019');g.addColorStop(1,'#40342000');ctx.fillStyle=g;ctx.fillRect(x,0,18,512);}
    const fiberMap=canvasTexture(scan);
    const shell=new THREE.Group();group.add(shell);dynamic.push(shell);
    for(const sheet of config.sheets){
      surface((u,v)=>laminaPoint(sheet,(u-.5)*18,-22+v*33),52,64,material(sheet.color,fiberMap,{roughness:1}),shell);
      // Side strata follow their host wall instead of floating independently.
      const records=[],grains=[];
      for(let i=0;i<190;i++){
        const u=(rand()-.5)*15,z=-20+rand()*29,p=laminaPoint(sheet,u,z);
        p[0]-=sheet.side*.035;
        records.push({p,s:[.018,.13+rand()*.48,.025],r:[rand()*.5,0,(rand()-.5)*.6]});
        if(i%4===0)grains.push({p:[p[0]-sheet.side*.025,p[1],p[2]],s:[.035,.05,.045]});
      }
      instance(box,material('#e8d3a1'),records,shell);instance(grain,material('#5b503b'),grains,shell);attachments+=records.length+grains.length;
      for(let i=0;i<5;i++){const y=-3+i*1.5,pts=Array.from({length:20},(_,j)=>{const z=-20+j*1.55,p=laminaPoint(sheet,y+.16*Math.sin(j*.7),z);p[0]-=sheet.side*.05;return p;});curve(pts,i%2?'#68553c':'#c5ab7c',.012,shell);}
    }
    // Staggered transverse membranes leave a nonuniform slit and exceed the frame.
    surface((u,v)=>[(u-.5)*10,1.7+.35*Math.sin(u*5+v*7),-18+v*29],22,40,material('#bbaa84',fiberMap),shell);
    surface((u,v)=>[(u-.5)*11,-1.75+.24*Math.cos(u*6+v*9),-19+v*30],22,40,material('#766246',palette.stone.map),shell);
    for(const [x,y,z,w,h] of [[-.85,1,3.8,2.1,3],[1.1,-.9,-2,2.4,3.2],[-.8,-1,-9,2.2,3]]){
      const film=surface((u,v)=>[x+(u-.5)*w,y+(v-.5)*h,z+.22*Math.sin(v*5+u*3)],18,18,material('#be9d62',fiberMap,{transparent:true,opacity:.72,depthWrite:false}),shell);
      film.rotation.y=x<0?.3:-.2;
    }
    // This folded square is an interrupted material surface, not a second black tile.
    curve([[-1.5,1.5,-5],[1.5,1.5,-5],[1.5,-1.5,-5],[-1.5,-1.5,-5]],'#3c352b',.055,shell);
    text('a surface has an inside',[-1.3,.2,-6],2.7,'#302c21',[0,.26,.02],shell);
    anchors.push({name:'lamina beside eye',object:shell.children[0]},{name:'roof',object:shell.children.at(-6)});
  }else{
    // Graph-paper is an analytic image, not a previous solid with edges enabled.
    const c=document.createElement('canvas');c.width=c.height=1024;const ctx=c.getContext('2d');ctx.fillStyle='#102a3c';ctx.fillRect(0,0,1024,1024);
    for(let i=0;i<=32;i++){ctx.strokeStyle=i%4?'#244355':'#3f6371';ctx.lineWidth=i%4?1:2;ctx.beginPath();ctx.moveTo(i*32,0);ctx.lineTo(i*32,1024);ctx.moveTo(0,i*32);ctx.lineTo(1024,i*32);ctx.stroke();}
    ctx.strokeStyle='#c7c7a3';ctx.lineWidth=3;ctx.strokeRect(256,256,512,512);
    const graph=mesh(group,plane,basic('#ffffff',{map:canvasTexture(c)}),[0,-5.5,-6],[40,28,1],[-1.08,0,-.13]);
    // One formula produces a filled ruled surface and its sectional family.
    const manifold=surface((u,v)=>relationPoint((u-.5)*22,-15+v*23),72,54,basic('#ca7b51',{transparent:true,opacity:.84}));
    manifold.rotation.set(.16,0,-.15);manifold.position.set(2.3,.6,-4);
    for(let i=0;i<9;i++){
      const v=-14+i*2.6,pts=Array.from({length:65},(_,j)=>relationPoint(-11+j*22/64,v));
      const l=curve(pts,i%3?'#efdeab':'#dd9678',.018);l.rotation.copy(manifold.rotation);l.position.copy(manifold.position);
    }
    // Spatial text walls / strings take over the architectural role.
    text('y = 1.45 sin(0.55u) cos(0.38v)',[0,4.1,-4],9.5,'#f4e8c9',[0,-.1,-.04]);
    text('(u, v) ∈ [−11, 11] × [−15, 8]',[-1,-1.6,2.7],5,'#91b6c5',[0,.1,-.13]);
    text('∂y / ∂u = 0.7975 cos(0.55u) cos(0.38v)',[-10,-3.2,-7],18,'#daa581',[0,0,.18]);
    text('x ↦ 10⁻ˢ x',[6,1.8,-7],11,'#eee1b5',[0,-.48,.18]);
    for(let i=0;i<6;i++)text(`[${i}, ${i*i}, ${2**i}]`,[-10+i*.6,-2+i*.9,-2-i*3],4.8,'#8cabb2',[0,.35,.05]);
    // The square is a domain boundary, materially different from the initial object.
    const boundary=new THREE.Line(keepGeometry(new THREE.BufferGeometry().setFromPoints([[-5,-5,-10],[5,-5,-10],[5,5,-10],[-5,5,-10],[-5,-5,-10]].map(p=>new THREE.Vector3(...p)))),keepMaterial(new THREE.LineBasicMaterial({color:'#f4db96'})));group.add(boundary);
    text('∂Ω',[-5.2,5.2,-10],3,'#f4db96');
    anchors.push({name:'analytic plane',object:graph},{name:'formula surface',object:manifold});
  }
  let pose=null;
  function update(relative,score){
    pose=spatialPose(config.spatial,score);
    if(dynamic[0]){dynamic[0].scale.set(pose.squeeze,1,pose.depth);dynamic[0].rotation.z=score.notation*.07;}
    if(config.spatial==='relations')group.scale.set(1,.65+.35*pose.unroll,pose.depth);
    if(core.length){const parts=fieldSquareParts(score.squarePhase??relative);for(let i=0;i<4;i++){core[i].position.set(parts[i].x*1.5,parts[i].y*1.5,0);core[i].scale.set(parts[i].w*1.5,parts[i].h*1.5,.045);}}
  }
  return {spatial:{group,frame:dynamic[0]??group,kind:config.spatial,anchors,attachments,update,get pose(){return pose;}}};
}
