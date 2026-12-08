import * as THREE from '../exhibition/vendor/three.module.js';
import {seeded,smooth,squareRecords} from './model.js';
import {SPATIAL_SCENES} from './spatial-config.js';
import {MATERIAL_GENE} from './genealogy-config.js';
import {materialSamples,materialPoint,carrierPoint,sectionPoint,textFragmentOffset} from './genealogy-model.js';
import {createArtifact} from './world-artifacts.js';

// Six handcrafted render roots. The seventh world is the same matter in a new
// representation, not an independently placed mathematical scene.
export function createGenealogy(root,config,shared){
  const {mesh,box,plane,grain,material,keepGeometry,keepMaterial,canvasTexture,palette}=shared;
  const random=seeded(config.seed),bands=[],peels=[],witnesses=[],growth=[],cages=[],textBits=[];
  let sectioning=-1,lastDecay=-1,board=null,imprint=null,carrierMesh=null;
  const group=new THREE.Group();root.add(group);
  const role=(name,parent=group)=>{const g=new THREE.Group();g.userData.role=name;parent.add(g);return g;};
  const basic=(color,extra={})=>keepMaterial(new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,...extra}));
  const slab=(p,s,color,r=[0,0,0],parent=group)=>mesh(parent,box,material(color,palette.stone.map),p,s,r);
  const stroke=(points,color='#3b4a49',parent=group)=>{const g=keepGeometry(new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p))));const l=new THREE.Line(g,keepMaterial(new THREE.LineBasicMaterial({color})));parent.add(l);return l;};
  const tube=(points,radius,color,parent=group)=>mesh(parent,keepGeometry(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),64,radius,5,false)),material(color,palette.stone.map),[0,0,0],[1,1,1]);
  function surface(fn,nu,nv,mat,parent=group){
    const p=[],uv=[],idx=[];
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){p.push(...fn(i/nu,j/nv));uv.push(i/nu,j/nv);if(i<nu&&j<nv){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1);}}
    const g=keepGeometry(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(parent,g,mat,[0,0,0],[1,1,1]);
  }
  function instances(geo,mat,records,parent=group){const m=new THREE.InstancedMesh(geo,mat,records.length),d=new THREE.Object3D();parent.add(m);for(const [i,r] of records.entries()){d.position.set(...r.p);d.scale.set(...r.s);d.rotation.set(...(r.r??[0,0,0]));d.updateMatrix();m.setMatrixAt(i,d.matrix);}m.computeBoundingSphere();return m;}
  function frame(p,size,color,parent=group){const [w,h]=size;return stroke([[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0],[-w/2,-h/2,0]].map(q=>q.map((n,i)=>n+p[i])),color,parent);}
  // Transparent ink bends through actual depth. No rectangular board/background.
  function curvedText(str,fn,height,color,parent=group){
    const c=document.createElement('canvas');c.width=1024;c.height=96;const ctx=c.getContext('2d');ctx.font='46px monospace';ctx.fillStyle=color;ctx.textAlign='center';const chars=Array.from(str),n=chars.length;
    for(let i=0;i<n;i++)ctx.fillText(chars[i],(i+.5)*1024/n,66,1024/n*.9);
    const p=[],uv=[],idx=[];
    for(let i=0;i<n;i++){const a=fn(i/n),b=fn((i+1)/n);p.push(a[0],a[1]-height/2,a[2],b[0],b[1]-height/2,b[2],a[0],a[1]+height/2,a[2],b[0],b[1]+height/2,b[2]);uv.push(i/n,0,(i+1)/n,0,i/n,1,(i+1)/n,1);const k=i*4;idx.push(k,k+1,k+2,k+1,k+3,k+2);}
    const g=keepGeometry(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();if(config.genealogy==='matter')textBits.push({geometry:g,base:Float32Array.from(p),count:n});return mesh(parent,g,basic('#ffffff',{map:canvasTexture(c),transparent:true,depthWrite:false}),[0,0,0],[1,1,1]);
  }
  if(config.genealogy==='extent'){
    // A selected containing unit surrounds the actual organization root (.1x).
    frame([0,0,.1],[1.8,1.8],'#a5b9b7');frame([0,0,-.8],[1.8,1.8],'#607d81');
    for(const x of [-.9,.9])for(const y of [-.9,.9])stroke([[x,y,.1],[x,y,-.8]],'#829c9c');
    for(let i=0;i<13;i++){const side=i%2?-1:1,x=side*(2.7+random()*14),y=(random()-.5)*15,z=-4-random()*31;slab([x,y,z],[1+random()*4,.04,1+random()*3],i%3?'#768f91':'#a86e50',[0,(random()-.5),i*.23]);if(i%3===0)frame([x,y,z],[2,2],'#789293');}
    witnesses.push({id:'organization-in-unit',point:[0,0,0],child:6,ratio:.1});
  }else if(config.genealogy==='organization'){
    // Asymmetric load-bearing grid: the terrain is the central constituent slab.
    for(let i=0;i<7;i++){const z=4-i*2.5;
      slab([-3.2+i*.14,.5,z],[.22,7.8,.35],'#718b8b',[0,0,-.08]);
      slab([3.6-i*.1,-1,z],[.18,5,.45],'#bbc2b0',[0,0,.12]);
      slab([-.4,3.4,z],[7.8,.14,.4],'#c3c8b7',[0,.08,.035]);
      stroke([[-3,2.6,z],[0,.2,z-1],[3.3,1.8,z]],i%2?'#935f43':'#567678');
    }
    for(const x of [-2.6,2.5])slab([x,-1.4,-3],[2,.18,14],'#a0aa98');
    frame([0,-.05,.8],[2.1,1.6],'#a66543');
    for(let i=0;i<9;i++)stroke([[-3.5,-1.3,3-i*1.7],[3.2,-1.3,2.5-i*1.7]],'#8f9d8e');
    witnesses.push({id:'terrain-as-constituent-slab',point:[0,0,0],child:3,ratio:.1});
  }else if(config.genealogy==='terrain'){
    // The site below is literally visible in this relief's central cleft.
    for(const side of [-1,1])surface((u,v)=>{const x=side*(1.5+u*18),z=7-v*43;
      return [x,-2.3+1.1*Math.sin(u*10+v*3)+.3*Math.cos(v*22)+u*3,z];},36,46,material(side<0?'#967e62':'#bdab85',palette.stone.map,{flatShading:true}));
    for(let i=0;i<12;i++){const z=2-i*2;slab([-2.8-i*.22,-.8-i*.04,z],[3,.07,1.2],i%3?'#c6b08b':'#675d4f',[.08,.15,.03]);}
    slab([4.2,.2,-13],[.14,8,3],'#98664a',[0,-.1,.13]);
    stroke([[-1.8,-1.5,6],[-.9,-.4,1],[.2,-.2,-4]],'#555e4e');
    witnesses.push({id:'place-in-cut',point:[0,0,0],child:0,ratio:.1});
  }else if(config.genealogy==='object'){
    const place=role('genePlace');
    for(const b of SPATIAL_SCENES[0].masses)slab(b.p,b.s,b.color,b.r,place);
    surface((u,v)=>[(u-.5)*32,-2.6+.35*Math.sin(u*9+v*6),5-v*32],28,30,material('#a5aa92',palette.stone.map),place);
    for(let i=0;i<15;i++){const z=4-i*.85;slab([-1.35,-1.95,z],[1.2,.04,.13],'#d9c9a7',[0,0,0],place);slab([-2.6,-1.6,z],[.025,.65,.025],'#4a6154',[0,0,0],place);}
    // This is an opaque laminated object, not a ring with a waiting scene behind it.
    const body=role('geneObject');
    slab([-1.52,0,-.15],[.12,3.1,1.9],'#363d36',[0,0,0],body);slab([1.52,0,-.15],[.12,3.1,1.9],'#363d36',[0,0,0],body);
    slab([0,-1.52,-.15],[3.1,.12,1.9],'#5c5945',[0,0,0],body);
    for(const [i,tile] of squareRecords(11).entries()){
      const panel=surface((u,v)=>[(u-.5)*(tile.width-.007),(v-.5)*(tile.height-.007),.012*Math.sin(v*14+u*2+i)],3,6,material(i%3?'#252b26':'#30362e',palette.stone.map),body);
      panel.position.set(tile.x,tile.y,.96);peels.push({mesh:panel,x:tile.x,y:tile.y,side:tile.x<0?-1:1,index:i});
    }
    const source=Array.from({length:81},(_,i)=>carrierPoint(-15+i*23/80));
    const a=keepGeometry(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(source.map(p=>new THREE.Vector3(p[0]*.7,p[2]*.095,1.005))),64,.012,5,false));
    const b=keepGeometry(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(source.map(p=>new THREE.Vector3(...p.map(v=>v*.1)))),64,.0055,5,false));
    a.morphAttributes.position=[b.attributes.position];imprint=mesh(role('geneImprint'),a,basic('#bc8150'),[0,0,0],[1,1,1]);imprint.updateMorphTargets();
    // Same material sample coordinates, reduced by exactly .1, are the tiny
    // visible weft seam in the black face. The actual child supplies the seam.
    witnesses.push({id:'lamina-23-in-black-object',point:materialPoint(0,0,6).map(v=>v*.1),child:-3,ratio:.1});
  }else if(config.genealogy==='matter'){
    const skin=role('geneSkin'),sections=role('geneSection'),points=role('geneSamples'),fibers=role('geneFiber'),ink=role('geneText');
    const scan=document.createElement('canvas');scan.width=scan.height=512;const ctx=scan.getContext('2d');ctx.fillStyle='#c6b690';ctx.fillRect(0,0,512,512);
    for(let i=0;i<3300;i++){ctx.fillStyle=i%3?'#302c201c':'#fff5d438';const x=random()*512,y=random()*512;ctx.fillRect(x,y,.3+random(),3+random()*17);}
    const map=canvasTexture(scan),tones=['#ae966c','#61503a','#d7c297','#b59a71'];
    for(let s=0;s<4;s++)for(const center of MATERIAL_GENE.sections){
      const m=surface((u,v)=>sectionPoint(s,(u-.5)*12,center,center+(v-.5)*4,0),12,8,material(tones[s],map),skin);
      bands.push({mesh:m,s,center});
      const pts=Array.from({length:41},(_,i)=>materialPoint(s,-6+i*.3,center));stroke(pts,'#38535a',sections);
    }
    // Connected top/bottom membranes preserve enclosure while sections emerge.
    for(const y of [-1.5,1.7]){
      const m=surface((u,v)=>[(u-.5)*5,y+.2*Math.cos(v*8+u*3),-16+v*25],18,32,material(y<0?'#736044':'#bca77e',map),skin);
      bands.push({roof:m,y});
    }
    const records=materialSamples();
    instances(box,material('#dfc69a'),records.map(r=>({p:[r.point[0]-MATERIAL_GENE.sheets[r.sheet].side*.025,r.point[1],r.point[2]],s:[.018,r.length,.025],r:[0,0,.13*Math.sin(r.z)]})),fibers);
    instances(grain,basic('#36545d'),records.map(r=>({p:r.point,s:[.04,.04,.04]})),points);
    for(let s=0;s<4;s++)for(const u of [-3,0,3])stroke(Array.from({length:65},(_,i)=>materialPoint(s,u,-16+i*25/64)),'#41616a',sections);
    const carrier=role('geneCarrier');carrierMesh=tube(Array.from({length:81},(_,i)=>carrierPoint(-15+i*23/80)),.055,'#a65c3b',carrier);
    // The rule generates rings around exactly the same sampled carrier centres.
    const generated=role('geneGenerated');
    for(let i=0;i<12;i++){const t=-14+i*1.8,p=carrierPoint(t),ring=frame([0,0,0],[1,1],'#996346',generated);ring.position.set(...p);cages.push({mesh:ring,t,point:p});}
    const main=role('geneText');main.position.set(...carrierPoint(-1));growth.push(main);
    curvedText(MATERIAL_GENE.carrierFormula,t=>[(t-.5)*4.6,.85+.18*Math.cos(t*5),.3*Math.sin(t*5)],.42,'#253f48',main);
    curvedText('C(t,q) = K(t) + r(qx, qy, 0)',t=>[(t-.5)*4.2,-1.45+.15*Math.sin(t*5),-.6+.5*t],.4,'#9b5336',main);
    curvedText('q ∈ ∂[−½, ½]²',t=>[(t-.5)*2.1,-1.9+.06*Math.sin(t*4),-1+t*.3],.22,'#795d47',main);
    const formula=role('geneText');formula.position.set(...materialPoint(0,0,-6));growth.push(formula);
    curvedText(MATERIAL_GENE.formula,t=>[.2+.65*Math.sin(t*3),(t-.5)*8,.4*Math.cos(t*3)],.34,'#334e55',formula);
    const print=role('genePrint');curvedText('lamina / 23 · K(t)',t=>{const p=carrierPoint(-3+t*2);return [p[0]+.15,p[1]+.1,p[2]];},.09,'#70523a',print);
    for(const [n,r] of records.filter((r,i)=>i%42===0).entries()){
      const g=role('geneText');g.position.set(...r.point);g.rotation.set(0,n%2?.4:-.25,n%2?.2:-.3);growth.push(g);
      curvedText(`(${r.u.toFixed(1)}, ${r.z.toFixed(1)})`,t=>[(t-.5)*1.2,.08*Math.sin(t*5),t*.25],.18,'#3d626b',g);
    }
    witnesses.push(...records.filter((r,i)=>i%84===0).map(r=>({id:r.id,point:r.point,sheet:r.sheet,u:r.u,z:r.z})),{id:'carrier-knot',point:carrierPoint(-1)});
  }else if(config.genealogy==='human'){
    const artifact=createArtifact(group,{kind:'ledger',seed:91},shared);board=artifact.ledger;
    const name=role('geneHuman');
    curvedText('Every passage leaves a trace.',t=>[(t-.5)*3.3,1.75+.1*Math.sin(t*4),-.6+.25*Math.cos(t*5)],.28,'#75503d',name);
    witnesses.push({id:'surface-to-human-expression',point:[0,0,0]});
  }
  function update(e,score){
    for(const p of peels){const amount=smooth(.15+(p.index%4)*.07,2.15,-e);p.mesh.position.set(p.x+p.side*amount*(.16+(p.index%3)*.12),p.y+amount*.2*Math.sin(p.index),.96-amount*.65);p.mesh.rotation.y=-p.side*amount*(1.2+(p.index%3)*.1);p.mesh.rotation.z=p.side*amount*.1;}
    if(imprint)imprint.morphTargetInfluences[0]=smooth(.2,2.8,-e);
    if(bands.length&&sectioning!==score.sectioning){sectioning=score.sectioning;
      for(const b of bands){if(b.roof){b.roof.scale.set(1+sectioning*1.6,1,1-sectioning*.97);b.roof.position.y=Math.sign(b.y)*sectioning*1.7;continue;}
        const a=b.mesh.geometry.attributes.position;let k=0;for(let i=0;i<=12;i++)for(let j=0;j<=8;j++)a.setXYZ(k++,...sectionPoint(b.s,(i/12-.5)*12,b.center,b.center+(j/8-.5)*4,sectioning));a.needsUpdate=true;b.mesh.geometry.computeVertexNormals();b.mesh.geometry.computeBoundingSphere();
      }
    }
    for(const g of growth){g.scale.setScalar(.08+.92*score.extraction);g.rotation.z=(1-score.extraction)*.18;}
    if(lastDecay!==score.decay){lastDecay=score.decay;for(const text of textBits){const a=text.geometry.attributes.position;for(let i=0;i<text.count;i++){const d=textFragmentOffset(i,text.count,score.decay);for(let v=0;v<4;v++){const k=(i*4+v)*3;a.setXYZ(i*4+v,text.base[k]+d[0],text.base[k+1]+d[1],text.base[k+2]+d[2]);}}a.needsUpdate=true;text.geometry.computeBoundingSphere();}}
    for(const c of cages){const r=.08+score.extraction*1.25;c.mesh.scale.set(r,r,r);c.mesh.rotation.z=score.extraction*.3*Math.sin(c.t);}
  }
  return {ledger:board,genealogy:{group,bands,peels,witnesses,cages,imprint,carrierMesh,update,kind:config.genealogy}};
}
