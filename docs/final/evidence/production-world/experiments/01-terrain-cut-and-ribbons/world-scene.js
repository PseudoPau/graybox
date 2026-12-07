import {space,sectionPoint,leafPoint,material,hostPoint,bandPoint} from './material-model.js';
import {terrainPoint,terrainHeight,ridges,districts,districtPoint,bearingRelay,systems,orbitPoint,motionAngle,separation,generatedPoint,ruleDepths,ruleText,blackWarp,liquifyUV} from './world-model.js';
import {records} from './sources.js';
export function extendWorld({THREE,scene,mesh,line,box,materials,geometries,palette,withScope,scopeMaterial}){
 const {chalk,olive,cut,deep,stone,graphite,pencil,ochre,pale}=palette,readables=[],textures=[],motions=[],probes=[],textureCache=new Map(),inkCache=new Map();let disposed=false,ready=0;
 const at=id=>records.findIndex(r=>r.id===id),scope=(id,fn)=>withScope(id,fn),vec=p=>new THREE.Vector3(...p);
 const lineMat=color=>{const m=new THREE.LineBasicMaterial({color});materials.push(m);return m;};
 const fieldInk=lineMat(0xbbc9c3),fieldFine=lineMat(0x65868c),fieldWarm=lineMat(0xc48868);
 function groupAt(p){const g=new THREE.Group();g.position.fromArray(p);scene.add(g);return g;}
 function own(parent,o){parent.add(o);return o;}
 function liveLine(points,m,parent=null){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));geometries.push(g);const o=new THREE.Line(g,scopeMaterial(m));(parent||scene).add(o);return o;}
 function alterLine(o,pts){const a=o.geometry.attributes.position;pts.forEach((p,i)=>a.setXYZ(i,...p));a.needsUpdate=true;o.geometry.computeBoundingSphere();}
 function ink(text,curve,height,color='#365851',parent=null){
  const key=text+'|'+color;let t=inkCache.get(key);if(!t){const c=document.createElement('canvas');c.width=1024;c.height=96;const x=c.getContext('2d');x.font='40px system-ui, sans-serif';x.fillStyle=color;x.textBaseline='middle';x.fillText(text,10,48,1004);t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);inkCache.set(key,t);}
  const m=new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide,depthWrite:false});materials.push(m);
  const o=mesh(48,1,(q,v)=>{const p=curve(q);return [p[0],p[1]+(v-.5)*height,p[2]];},m);if(parent)parent.add(o);return o;
 }
 function load(record){if(textureCache.has(record.id))return textureCache.get(record.id);const task=new Promise((resolve,reject)=>new THREE.TextureLoader().load(record.image,source=>{
  if(disposed){source.dispose();resolve(null);return;}const c=document.createElement('canvas'),im=source.image,ratio=Math.min(1,1024/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*ratio));c.height=Math.max(1,Math.round(im.height*ratio));c.getContext('2d').drawImage(im,0,0,c.width,c.height);source.dispose();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);ready++;resolve(t);
 },undefined,reject));textureCache.set(record.id,task);return task;}
 function image(id,center,width,{turn=0,bend=.14,period=0,radii=[0,0],incline=.4,phase=0,fragment=false,liquid=false,caption=true}={}){
  const index=at(id),n=records[index],g=groupAt(center),h=width/n.aspect,m=new THREE.MeshBasicMaterial({color:0xd2cbb9,side:THREE.DoubleSide});materials.push(m);g.rotation.y=turn;
  const o=own(g,mesh(44,24,(u,v)=>{const q=u-.5,w=v-.5;return [q*width,w*h*(1-.22*q*q),width*bend*q*q+Math.sin(v*Math.PI)*width*.025];},m,fragment?((u,v)=>v<.29||(v>.39&&v<.68)||v>.82):null));o.userData.record=index;readables.push(o);
  load(n).then(t=>{if(!t||disposed)return;o.material.map=t;o.material.color.set(0xffffff);o.material.needsUpdate=true;}).catch(e=>console.error('Source image unavailable: '+n.id,e));
  if(liquid){const uniforms={worldTime:{value:0}};o.material.onBeforeCompile=s=>{s.uniforms.worldTime=uniforms.worldTime;s.fragmentShader='uniform float worldTime;\n'+s.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
 vec2 uv= vMapUv; vec2 d=uv-vec2(.14,.75);float w=pow(max(0.,1.-length(d)/.43),2.);uv+=vec2(.16,.08)*w;float a=.24*w;uv=vec2(.14,.75)+mat2(cos(a),-sin(a),sin(a),cos(a))*(uv-vec2(.14,.75));
 vec2 e=uv-vec2(.8,.89);float w2=pow(max(0.,1.-length(e)/.34),2.);uv+=vec2(-.12,.16)*w2;
 float local=step(.60,uv.x)*step(uv.x,.84)*step(.45,uv.y)*step(uv.y,.72);float beat=pow(max(0.,sin(worldTime*.53)),10.);uv.x+=local*beat*.026*sin(floor(uv.y*36.)*1.7);vec4 sampledDiffuseColor=texture2D(map,uv);diffuseColor*=sampledDiffuseColor;
 #endif`);};o.material.customProgramCacheKey=()=> 'source-liquid-brush-v1';motions.push({id:'liquid-'+id,region:'B',update:t=>uniforms.worldTime.value=t});}
  if(caption)ink(n.title.replace(/^\d+ \/ /,''),q=>[(q-.5)*width,-h*.63,width*.01],width*.065,'#5b6252',g);
  if(period){const s={center,radii,incline,turn,period,phase};motions.push({id:'image-'+id,region:n.world,update:t=>{g.position.fromArray(orbitPoint(s,t));g.rotation.set(.06*Math.sin(motionAngle(t,period*1.7)),turn+.28*Math.sin(motionAngle(t,period*1.3,phase)),.09*Math.sin(motionAngle(t,period*.8,phase)));}});}
  return {g,o};
 }
 // Continuous ground and section history: one height function from B's site
 // through ridges/basins to the coherent outer silhouette; no floating tiles.
 scope('A',()=>{
  mesh(200,200,(u,v)=>terrainPoint(u,v),olive,(u,v)=>{const p=terrainPoint(u,v);return Math.hypot(p[0],p[2])>8;});
  for(const edge of [0,1])mesh(130,12,(q,t)=>{const p=terrainPoint(edge,q);return [p[0]*(1-.10*t),p[1]-t*(1800+Math.hypot(p[0],p[2])*.18),p[2]];},deep);
  for(const edge of [0,1])mesh(130,12,(q,t)=>{const p=terrainPoint(q,edge);return [p[0],p[1]-t*(1600+Math.hypot(p[0],p[2])*.18),p[2]*(1-.12*t)];},cut);
  for(const v of [.04,.10,.17,.25,.34,.44,.57,.69,.78,.87,.94])line(Array.from({length:181},(_,i)=>terrainPoint(i/180,v)),fieldFine);
  for(const u of [.06,.13,.23,.37,.55,.69,.84,.93])line(Array.from({length:181},(_,i)=>terrainPoint(u,i/180)),fieldFine);
  for(let k=0;k<ridges.length;k++){
   const r=ridges[k];for(const shift of [-.13,0,.16]){const pts=[];for(let j=1;j<r.path.length;j++)for(let i=0;i<=30;i++){const q=i/30,x=r.path[j-1][0]*(1-q)+r.path[j][0]*q+shift*4500,z=r.path[j-1][1]*(1-q)+r.path[j][1]*q;pts.push([x,terrainHeight(x,z)+55,z]);}line(pts,k===1?fieldWarm:fieldInk);}
  }
  // Atmospheric horizon sheets have their own translucent material. The opaque
  // landscape never fades; these shallow media accumulate distance/light.
  const haze=new THREE.MeshBasicMaterial({color:0xc4d7d4,transparent:true,opacity:.07,side:THREE.DoubleSide,depthWrite:false});materials.push(haze);
  for(const shift of [-1600,900,2700])mesh(100,8,(u,v)=>{const x=(u-.5)*60000,z=-15000+v*9000;return [x,terrainHeight(x,z)+shift+2200,z];},haze);
  // Actual multiple-center orbital trajectories and their source-related bodies.
  systems.forEach((s,k)=>{
   for(const [lo,hi] of [[0,.61],[.68,.91]])line(Array.from({length:121},(_,i)=>orbitPoint(s,(lo+(hi-lo)*i/120)*s.period)),k===1?fieldWarm:fieldInk);
   const g=groupAt(orbitPoint(s,0));
   for(let j=0;j<3;j++)own(g,mesh(28,14,(u,v)=>{const x=(u-.5)*s.body*2.6,z=(v-.5)*s.body*1.65,y=s.body*(.15*Math.sin(u*Math.PI)+.09*Math.sin(v*Math.PI*2))-j*s.body*.16;return [x,y,z];},j===0?stone:j===1?cut:deep));
   const tether=liveLine(Array.from({length:41},(_,i)=>{const a=orbitPoint(s,0),b=s.center,q=i/40;return a.map((x,j)=>x+(b[j]-x)*q+(j===1?3200*4*q*(1-q):0));}),fieldWarm);
   motions.push({id:s.id,region:'A',update:t=>{const a=orbitPoint(s,t);g.position.fromArray(a);g.rotation.set(.2*Math.sin(motionAngle(t,67,k)),motionAngle(t,83+k*17),.21*Math.sin(motionAngle(t,97,k)));alterLine(tether,Array.from({length:41},(_,i)=>{const q=i/40;return a.map((x,j)=>x+(s.center[j]-x)*q+(j===1?3200*4*q*(1-q):0));}));}});
   probes.push({id:s.id,object:g});
  });
  // Two distinct attraction centers share measured correspondence curves.
  for(let k=0;k<3;k++)for(const offset of [-.20,0,.14]){
   const a=systems[k].center,b=systems[(k+1)%systems.length].center;
   line(Array.from({length:81},(_,i)=>{const q=i/80;return a.map((x,j)=>x+(b[j]-x)*q+(j===1?(1500+offset*6000)*4*q*(1-q):j===2?offset*9000*4*q*(1-q):0));}),fieldFine);
  }
  image('chamberworks',[-11000,8500,-11000],5500,{turn:.23,bend:.27,period:131,radii:[1400,550],incline:.7,phase:1.6,fragment:true});
 });
 // Neighborhoods are translated, rotated and interrupted, rather than seven
 // huge linear rails sharing a distant vanishing point. Level zero B remains.
 scope('C',()=>{
  for(let k=0;k<districts.length;k++){
   const d=districts[k];for(let level=0;level<d.levels;level++){
    for(const [lo,hi] of [[.04,.35],[.49,.92]])mesh(20,10,(u,v)=>districtPoint(k,lo+(hi-lo)*u,.10+.80*v,level),level%2?stone:chalk);
    for(const u of [.08,.42,.83]){const a=districtPoint(k,u,.10,level),b=districtPoint(k,u,.10,level+1);mesh(1,8,(q,v)=>[a[0]+(b[0]-a[0])*v+(q-.5)*d.size*.07,a[1]+(b[1]-a[1])*v,a[2]+(b[2]-a[2])*v],olive);}
    for(const v of [.10,.90])line(Array.from({length:31},(_,i)=>districtPoint(k,i/30,v,level)),graphite);
   }
   const a=districtPoint(k,.10,.10,0),b=districtPoint(k,.90,.90,d.levels);line([a,b],ochre);
  }
  for(let k=0;k<7;k++)for(const v of [0,1])line(Array.from({length:49},(_,i)=>bearingRelay(k,i/48,v)),pencil);
  for(let k=0;k<7;k++)mesh(40,3,(u,v)=>bearingRelay(k,u,v),k%2?deep:stone);
  // Embedded cuttings and floor fragments inherit the same terrain function.
  for(let k=0;k<districts.length-1;k++){
   const a=districtPoint(k,.2,.8,0),b=districtPoint(k+1,.8,.2,0);mesh(40,6,(q,v)=>{const x=a[0]+(b[0]-a[0])*q+(v-.5)*districts[k].size,z=a[2]+(b[2]-a[2])*q;return [x,terrainHeight(x,z)+districts[k].size*.07,z];},cut);
  }
  image('chamberworks',[-70,29,45],54,{turn:.32,bend:.33,period:97,radii:[12,4],incline:.8,phase:.5,fragment:true});
 });
 // The black surface and neighboring source images share bounded brush pulls.
 // The original source bytes remain unaltered and readable in the stable reader.
 scope('B',()=>{
  image('malevich',[-3.85,2.5,.20],2.7,{turn:-.31,bend:.42,liquid:true,fragment:true,caption:false});
  image('origin',[1.18,1.35,-.08],2.0,{turn:.41,bend:.5,liquid:true,fragment:true,caption:false});
 });
 scope('D',()=>{
  const a=hostPoint(1,1,.48,.16),b=bandPoint(1,.53,.55,true);
  image('material',[a[0]-.10,a[1]-.05,a[2]],.21,{turn:.48,bend:.22,period:67,radii:[.10,.035],incline:.8,phase:1.3});
  image('failure',[b[0]-.08,b[1]-.07,b[2]-.03],.15,{turn:-.31,bend:.30,period:43,radii:[.06,.022],incline:-.5,phase:3.3});
 });
 scope('E',()=>{
  const p=generatedPoint(1,.61,-4.5);image('event',[p[0]+.15,p[1]+.28,p[2]],.82,{turn:.4,bend:.25,period:59,radii:[.19,.08],incline:.7,phase:1});
 });
 scope('F',()=>{
  // Exact E-plane continuation, with strips and marks from those same samples.
  for(let k=0;k<3;k++)for(let d=0;d<ruleDepths.length;d++){
   const depth=ruleDepths[d];line(Array.from({length:161},(_,i)=>generatedPoint(k,i/160,depth)),k===1?ochre:graphite);
   if(d>0)for(const u of [.17,.34,.57,.82])line([generatedPoint(k,u,ruleDepths[d-1]),generatedPoint(k,u,depth)],pencil);
   if(d>0)for(const [lo,hi] of [[.14,.175],[.77,.795]])mesh(8,28,(q,u)=>{const a=generatedPoint(k,lo+(hi-lo)*u,ruleDepths[d-1]),b=generatedPoint(k,lo+(hi-lo)*u,depth);return a.map((x,i)=>x+(b[i]-x)*q);},k%2?chalk:olive);
  }
  for(let k=0;k<3;k++){
   const depth=ruleDepths[k+1],h=.11+Math.abs(depth)*.008,rows=ruleText(k,depth);
   rows.forEach((text,row)=>{
    const curve=(q,t=0)=>{const phase=motionAngle(t,37+k*23,row*.6),p=generatedPoint(k,.22+.35*q+.055*Math.sin(phase),depth);return [p[0],p[1]-(row+1)*h*.95+.025*Math.sin(phase+q*2),p[2]];};
    const o=ink(text,q=>curve(q),h,'#365851'),p=o.geometry.attributes.position;
    motions.push({id:'formula-'+k+'-'+row,region:'F',update:t=>{for(let v=0;v<2;v++)for(let i=0;i<=48;i++){const a=curve(i/48,t);p.setXYZ(v*49+i,a[0],a[1]+(v-.5)*h,a[2]);}p.needsUpdate=true;o.geometry.computeBoundingSphere();}});
   });
  }
  const g=groupAt([.5,-.1,-12]);for(let l=0;l<4;l++){
   const o=own(g,mesh(40,24,(u,v)=>{const p=leafPoint(l,material.leaf.left+(material.leaf.right-material.leaf.left)*u,v);return [p[0]*1.3,p[1]*1.3,p[2]*1.3];},[deep,olive,cut,chalk][l]));
   motions.push({id:'laminate-layer-'+l,region:'F',update:t=>{o.position.y=(l-1.5)*.14*separation(t,47,.7);o.rotation.z=(l-1.5)*.08*separation(t,47,.7);}});
  }
  ink('leafPoint(layer,x,q) · 分离 / 复合',q=>[(q-.5)*1.7,-1.22,0],.14,'#365851',g);
  motions.push({id:'generated-laminate-spin',region:'F',update:t=>g.rotation.y=.40*Math.sin(motionAngle(t,83))});probes.push({id:'generated-laminate',object:g});
  const p=generatedPoint(0,.36,-15);image('ef',[p[0]-1.1,p[1]+.8,p[2]],2.3,{turn:-.32,bend:.22,period:73,radii:[.65,.23],incline:-.7,phase:1.2,fragment:true});
  const q=generatedPoint(2,.35,-26);image('continuum',[q[0]+1.4,q[1]-.4,q[2]],3.8,{turn:.31,bend:.27,period:101,radii:[.7,.3],incline:.45,phase:3.1,fragment:true});
  // A live Diagram unfolds along actual source/projection pairs. Its lines and
  // source image share an attachment, never an unrelated diagram-page scene.
  const diagram=liveLine(Array.from({length:65},(_,i)=>generatedPoint(1,.18+.63*i/64,-18)),ochre);
  motions.push({id:'actual-projection-diagram',region:'F',update:t=>{const depth=-12-8*separation(t,71,1.2);alterLine(diagram,Array.from({length:65},(_,i)=>generatedPoint(1,.18+.63*i/64,depth)));}});probes.push({id:'actual-projection-diagram',object:diagram});
 });
 // The endpoint organizes the full reading path. Sources also live earlier in
 // the world; this is neither their only location nor a ring/menu/panel wall.
 scope('Archive',()=>{
  image('manual',[-4,1,-64],5.2,{turn:-.38,bend:.35,fragment:true});
  image('storyboard',[2.7,2.6,-72],6.7,{turn:.48,bend:.24,fragment:true});
  image('continuum',[-.5,-3.2,-80],7.2,{turn:-.23,bend:.31,fragment:true});
  const a=[-5,-3,-64],b=[4,5,-76];line([a,[1,-1,-68],b],graphite);
  ink('物件 → 场所 → 材料 → 作用 → 生成 → 创作',q=>[-5+q*10,-4+.9*q,-66-q*7],.42,'#365851');
  ink('点击材料 · 阅读原件与完整创作路径',q=>[-4+q*8,-5+.6*q,-67-q*6],.26,'#78664c');
 });
 const promises=[...textureCache.values()];Promise.all(promises).then(()=>{}).catch(()=>{});
 return {readables,textures,ready:()=>ready,expectedTextures:textureCache.size,motionCount:motions.length,update(time,e){for(const m of motions){const visible=m.region==='A'?e<-2.5:m.region==='B'?e>-.9&&e<1:m.region==='B/D'?e>.8&&e<2.8:m.region==='D'?e>.8&&e<2.8:m.region==='F'||m.region==='E/F'?e>2.4:m.region==='A/C'?e<-.6:true;if(visible)m.update(time);}scene.updateMatrixWorld(true);},snapshot(){return probes.map(({id,object})=>({id,position:object.position.toArray(),rotation:object.rotation.toArray(),sample:object.geometry?.attributes.position.array.slice(0,9)?Array.from(object.geometry.attributes.position.array.slice(0,9)):undefined}));},dispose(){disposed=true;textures.forEach(t=>t.dispose());}};
}
