import {space,sectionPoint,leafPoint,material,hostPoint,bandPoint} from './material-model.js';
import {terrainPoint,terrainHeight,ridges,districts,districtPoint,bearingRelay,systems,orbitPoint,motionAngle,separation,generatedPoint,ruleDepths,ruleText,blackWarp,liquifyUV,brushes,overlapPoint} from './world-model.js';
import {records} from './sources.js';
import {recognition,crestPoint,sectionTerrain,liftedTerrain,unfoldAt,eventRegistration,eventTargets,eventPaper,registrationPose,sea,seaHeight,columns,paperRoutes,paperPose,foldedPaper} from './recollection-model.js';
export function extendWorld({THREE,scene,mesh,line,box,materials,geometries,palette,withScope,scopeMaterial}){
 const {chalk,olive,cut,deep,stone,graphite,pencil,ochre,pale}=palette,readables=[],textures=[],motions=[],probes=[],textureCache=new Map(),inkCache=new Map();let disposed=false,ready=0,eventObject=null,terrainObject=null;
 const at=id=>records.findIndex(r=>r.id===id),scope=(id,fn)=>withScope(id,fn),vec=p=>new THREE.Vector3(...p);
 const lineMat=color=>{const m=new THREE.LineBasicMaterial({color});materials.push(m);return m;};
 const fieldInk=lineMat(0xbbc9c3),fieldFine=lineMat(0x65868c),fieldWarm=lineMat(0xc48868);
 function groupAt(p){const g=new THREE.Group();g.position.fromArray(p);scene.add(g);return g;}
 function own(parent,o){parent.add(o);return o;}
 function liveLine(points,m,parent=null){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));geometries.push(g);const o=new THREE.Line(g,scopeMaterial(m));o.userData.scope=o.material.userData.scope;(parent||scene).add(o);return o;}
 function alterLine(o,pts){const a=o.geometry.attributes.position;pts.forEach((p,i)=>a.setXYZ(i,...p));a.needsUpdate=true;o.geometry.computeBoundingSphere();}
 function ink(text,curve,height,color='#365851',parent=null){
  const key=text+'|'+color;let t=inkCache.get(key);if(!t){const c=document.createElement('canvas');c.width=1024;c.height=96;const x=c.getContext('2d');x.font='40px system-ui, sans-serif';x.fillStyle=color;x.textBaseline='middle';x.fillText(text,10,48,1004);t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);inkCache.set(key,t);}
  const m=new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide,depthWrite:false});materials.push(m);
  const o=mesh(48,1,(q,v)=>{const p=curve(q);return [p[0],p[1]+(v-.5)*height,p[2]];},m);if(parent)parent.add(o);return o;
 }
 function load(record){if(textureCache.has(record.id))return textureCache.get(record.id);const task=new Promise((resolve,reject)=>new THREE.TextureLoader().load(record.image,source=>{
  if(disposed){source.dispose();resolve(null);return;}const c=document.createElement('canvas'),im=source.image,ratio=Math.min(1,1024/Math.max(im.width,im.height));c.width=record.image.endsWith('.svg')?Math.round(1024*Math.min(1,record.aspect)):Math.max(1,Math.round(im.width*ratio));c.height=record.image.endsWith('.svg')?Math.round(1024/Math.max(1,record.aspect)):Math.max(1,Math.round(im.height*ratio));c.getContext('2d').drawImage(im,0,0,c.width,c.height);source.dispose();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);ready++;resolve(t);
 },undefined,reject));textureCache.set(record.id,task);return task;}
 function image(id,center,width,{turn=0,bend=.14,period=0,radii=[0,0],incline=.4,phase=0,fragment=false,liquid=false,caption=false,point=null,uvRect=null}={}){
  const index=at(id),n=records[index],g=groupAt(center),h=width/n.aspect,m=new THREE.MeshBasicMaterial({color:0xd2cbb9,side:THREE.DoubleSide});materials.push(m);g.rotation.y=turn;
  const o=own(g,mesh(44,24,(u,v)=>{if(point)return point(u,v);const uv=liquid?liquifyUV(u,v):[u,v],q=uv[0]-.5,w=uv[1]-.5;return [q*width,w*h*(1-.22*q*q),width*bend*q*q+Math.sin(v*Math.PI)*width*.025];},m));if(uvRect){const uv=o.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uvRect[0]+uv.getX(i)*(uvRect[2]-uvRect[0]),uvRect[1]+uv.getY(i)*(uvRect[3]-uvRect[1]));uv.needsUpdate=true;}if(fragment&&!liquid){o.material.transparent=true;o.material.alphaTest=.015;const oldCompile=o.material.onBeforeCompile;o.material.onBeforeCompile=s=>{oldCompile(s);s.vertexShader='varying vec2 mediaUV;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nmediaUV=uv;');s.fragmentShader='varying vec2 mediaUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float lo=.02+.12*mediaUV.y+.07*sin(mediaUV.y*3.14159);float hi=.96-.09*pow(1.-mediaUV.y,2.);float bottom=.02+.08*pow(1.-mediaUV.x,2.);float top=.98-.12*mediaUV.x*mediaUV.x;diffuseColor.a*=smoothstep(0.,.035,mediaUV.x-lo)*smoothstep(0.,.035,hi-mediaUV.x)*smoothstep(0.,.035,mediaUV.y-bottom)*smoothstep(0.,.035,top-mediaUV.y);
 `);};o.material.customProgramCacheKey=()=> 'attached-media-edge-v1';}o.userData.record=index;o.userData.liquid=liquid;o.userData.fragment=fragment;readables.push(o);
  load(n).then(t=>{if(!t||disposed)return;o.material.map=t;o.material.color.set(0xffffff);o.material.needsUpdate=true;}).catch(e=>console.error('Source image unavailable: '+n.id,e));
  if(liquid){o.material.transparent=true;o.material.depthWrite=false;o.material.alphaTest=.02;const uniforms={worldTime:{value:0}},brushCode=brushes.map(b=>`uv=brush(uv,vec2(${b.center.join(',')}),${b.radius},vec2(${b.pull.join(',')}),${b.twist});`).join('');
   o.material.onBeforeCompile=s=>{s.uniforms.worldTime=uniforms.worldTime;s.fragmentShader=`uniform float worldTime;
 vec2 brush(vec2 uv,vec2 center,float radius,vec2 pull,float twist){vec2 d=uv-center;float w=pow(max(0.,1.-length(d)/radius),2.);float a=twist*w;return center+mat2(cos(a),sin(a),-sin(a),cos(a))*d+pull*w;}
 `+s.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
 vec2 uv=vMapUv;${brushCode}
 float local=step(.60,uv.x)*step(uv.x,.84)*step(.45,uv.y)*step(uv.y,.72);float beat=pow(max(0.,sin(worldTime*${id==='malevich'?'.53':'.37'}+${id==='malevich'?'0.':'1.8'})),10.);uv.x+=local*beat*.026*sin(floor(uv.y*36.)*1.7);vec4 sampledDiffuseColor=texture2D(map,uv);diffuseColor*=sampledDiffuseColor;
 float support=max(0.,1.-pow((vMapUv.x-.48)/.55,2.)-pow((vMapUv.y-.52)/.55,2.));diffuseColor.a*=smoothstep(0.,.16,support);
 float inkEdge=${id==='malevich'?'vMapUv.x':'1.-vMapUv.x'}+.10*sin(vMapUv.y*6.)+(uv.x-vMapUv.x);float ink=smoothstep(.44,.80,inkEdge);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0015,.0021,.0018),ink);
 #endif`);};o.material.customProgramCacheKey=()=> 'source-liquid-brush-'+id;motions.push({id:'liquid-'+id,region:'B',update:t=>uniforms.worldTime.value=t});}

  if(caption)ink(n.title.replace(/^\d+ \/ /,''),q=>[(q-.5)*width,-h*.63,width*.01],width*.065,'#5b6252',g);
  if(period){const s={center,radii,incline,turn,period,phase};motions.push({id:'image-'+id,region:n.world,update:t=>{g.position.fromArray(orbitPoint(s,t));g.rotation.set(.06*Math.sin(motionAngle(t,period*1.7)),turn+.28*Math.sin(motionAngle(t,period*1.3,phase)),.09*Math.sin(motionAngle(t,period*.8,phase)));}});}
  return {g,o};
 }
 // Continuous ground and section history: one height function from B's site
 // through ridges/basins to the coherent outer silhouette; no floating tiles.
 function tintTerrain(o){const p=o.geometry.attributes.position,c=o.geometry.attributes.color;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=y+.42*z+.16*Math.hypot(x,z),q=Math.max(0,Math.min(1,r/6500)),color=new THREE.Color(0x395b60).lerp(new THREE.Color(0x81958a),Math.min(1,q*1.5));if(q>.50)color.lerp(new THREE.Color(0xcbd0bc),(q-.50)*1.6);c.setXYZ(i,color.r,color.g,color.b);}c.needsUpdate=true;}
 scope('A',()=>{
  const groundMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,side:THREE.DoubleSide,vertexColors:true});materials.push(groundMat);const ground=mesh(200,200,(u,v)=>terrainPoint(u,v),groundMat,(u,v)=>{const p=terrainPoint(u,v);return Math.hypot(p[0],p[2])>8;});
  const positions=ground.geometry.attributes.position,colors=ground.geometry.attributes.color;
  for(let i=0;i<positions.count;i++){const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i),relative=y+.42*z+.16*Math.hypot(x,z),q=Math.max(0,Math.min(1,relative/6500)),c=new THREE.Color(0x395b60).lerp(new THREE.Color(0x81958a),Math.min(1,q*1.5));if(q>.50)c.lerp(new THREE.Color(0xcbd0bc),(q-.50)*1.6);colors.setXYZ(i,c.r,c.g,c.b);}colors.needsUpdate=true;
  // Elevation sections are computed from this actual ground, not a decorative grid.
  const cells=72,grid=Array.from({length:cells+1},(_,j)=>Array.from({length:cells+1},(_,i)=>terrainPoint(i/cells,j/cells)));
  for(const h of [-7000,-4000,-2000,0,2000,4000,6500])for(let j=0;j<cells;j++)for(let i=0;i<cells;i++)for(const tri of [[grid[j][i],grid[j+1][i],grid[j][i+1]],[grid[j][i+1],grid[j+1][i],grid[j+1][i+1]]]){const hits=[];for(let k=0;k<3;k++){const a=tri[k],b=tri[(k+1)%3];if((a[1]<h)===(b[1]<h))continue;const t=(h-a[1])/(b[1]-a[1]);hits.push([a[0]+(b[0]-a[0])*t,h+22,a[2]+(b[2]-a[2])*t]);}if(hits.length===2)line(hits,h===0?fieldWarm:fieldInk);}

  for(const edge of [0,1])mesh(130,12,(q,t)=>{const p=terrainPoint(edge,q);return [p[0]*(1-.10*t),p[1]-t*(1800+Math.hypot(p[0],p[2])*.18),p[2]];},deep);
  for(const edge of [0,1])mesh(130,12,(q,t)=>{const p=terrainPoint(q,edge);return [p[0],p[1]-t*(1600+Math.hypot(p[0],p[2])*.18),p[2]*(1-.12*t)];},deep);
  for(const v of [.04,.10,.17,.25,.34,.44,.57,.69,.78,.87,.94])line(Array.from({length:181},(_,i)=>terrainPoint(i/180,v)),fieldFine);
  for(const u of [.06,.13,.23,.37,.55,.69,.84,.93])line(Array.from({length:181},(_,i)=>terrainPoint(u,i/180)),fieldFine);
  for(let k=0;k<ridges.length;k++){
   const r=ridges[k];for(const shift of [-.13,0,.16]){const pts=[];for(let j=1;j<r.path.length;j++)for(let i=0;i<=30;i++){const q=i/30,x=r.path[j-1][0]*(1-q)+r.path[j][0]*q+shift*4500,z=r.path[j-1][1]*(1-q)+r.path[j][1]*q;pts.push([x,terrainHeight(x,z)+55,z]);}line(pts,k===1?fieldWarm:fieldInk);}
  }
  line(Array.from({length:181},(_,i)=>crestPoint(i/180)),fieldWarm);
  // Tributaries follow the gradient of the actual authored terrain. Their
  // starting stations are ridge samples, not random decorative splines.
  ridges.forEach((r,k)=>{for(let n=0;n<15;n++){const seg=n%(r.path.length-1),q=(n+1)/16,a=r.path[seg],b=r.path[seg+1];let x=a[0]+(b[0]-a[0])*q+180,z=a[1]+(b[1]-a[1])*q;const pts=[];for(let step=0;step<58;step++){pts.push([x,terrainHeight(x,z)+30,z]);const dx=(terrainHeight(x+35,z)-terrainHeight(x-35,z))/70,dz=(terrainHeight(x,z+35)-terrainHeight(x,z-35))/70,d=Math.hypot(dx,dz);if(d<.02)break;x-=dx/d*175;z-=dz/d*175;if(Math.abs(x)>22000||Math.abs(z)>20000)break;}line(pts,k===1?fieldWarm:fieldFine);}});
  // Three dense organizations derive from ridge elevations and their oblique
  // section projections. Distinct centers and unequal extents preserve voids.
  for(let k=0;k<ridges.length;k++){
   const r=ridges[k],anchor=r.path[1],size=[700,950,480][k],h=terrainHeight(...anchor);
   for(let j=0;j<6;j++){
    const turn=(k===1?-.6:.3)+j*.17,c=Math.cos(turn),d=Math.sin(turn),cx=anchor[0]+(j-2.5)*size*.65,cz=anchor[1]+Math.sin(j*.7)*size;
    mesh(24,6,(u,v)=>{const a=(u-.5)*size*3,b=(v-.5)*size*.75,x=cx+a*c-b*d,z=cz+a*d+b*c;return [x,terrainHeight(x,z)+size*(.15+j*.16)+size*.25*Math.sin(u*Math.PI),z];},j%3?stone:deep);
    const p=[cx,terrainHeight(cx,cz),cz],q=[cx+size*.4,h+size*(1+j*.19),cz-size*.4];line([p,q],fieldWarm);
   }
   const path=r.path;for(let j=0;j<4;j++)line(Array.from({length:101},(_,i)=>{const t=i/100*(path.length-1),n=Math.min(path.length-2,Math.floor(t)),q=t-n,x=path[n][0]*(1-q)+path[n+1][0]*q,z=path[n][1]*(1-q)+path[n+1][1]*q;return [x+j*size*.25,terrainHeight(x,z)+size*(1.5+j*.55),z-j*size*.36];}),j===2?fieldWarm:fieldInk);
  }
  // Atmospheric horizon sheets have their own translucent material. The opaque
  // landscape never fades; these shallow media accumulate distance/light.
  const haze=new THREE.MeshBasicMaterial({color:0xc4d7d4,transparent:true,opacity:.07,side:THREE.DoubleSide,depthWrite:false});materials.push(haze);haze.onBeforeCompile=s=>{s.vertexShader='varying vec2 atmosphereUV;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\natmosphereUV=uv;');s.fragmentShader='varying vec2 atmosphereUV;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=pow(max(0.,sin(atmosphereUV.x*3.14159)*sin(atmosphereUV.y*3.14159)),2.);');};
  for(const shift of [-1600,900,2700])mesh(100,8,(u,v)=>{const x=(u-.5)*60000,z=-15000+v*9000;return [x,terrainHeight(x,z)+shift+2200,z];},haze);
  // Actual multiple-center orbital trajectories and their source-related bodies.
  systems.forEach((s,k)=>{
   for(const [lo,hi] of [[0,.61],[.68,.91]])line(Array.from({length:121},(_,i)=>orbitPoint(s,(lo+(hi-lo)*i/120)*s.period)),k===1?fieldWarm:fieldInk);
   const g=groupAt(orbitPoint(s,0));
   const body=(u,v)=>{const a=u*Math.PI*2,b=v*Math.PI,r=s.body*(1+.07*Math.cos(a*3)*Math.sin(b));return [Math.cos(a)*Math.sin(b)*r,Math.cos(b)*r*.66+.12*r*Math.sin(a)*Math.sin(b),Math.sin(a)*Math.sin(b)*r*.86];};
   own(g,mesh(40,26,body,k%2?stone:deep));for(const v of [.22,.47,.73]){const o=liveLine(Array.from({length:81},(_,i)=>body(i/80,v)),fieldFine,g);}
   for(let j=0;j<2;j++)own(g,mesh(20,12,(u,v)=>{const p=body(u,v);return [p[0]*.22+s.body*(1.2+j*.4),p[1]*.22+s.body*(.5-j*.7),p[2]*.22];},j?cut:stone));

   const tether=liveLine(Array.from({length:41},(_,i)=>{const a=orbitPoint(s,0),b=s.center,q=i/40;return a.map((x,j)=>x+(b[j]-x)*q+(j===1?3200*4*q*(1-q):0));}),fieldWarm);
   motions.push({id:s.id,region:'A',update:t=>{const a=orbitPoint(s,t);g.position.fromArray(a);g.rotation.set(.2*Math.sin(motionAngle(t,67,k)),motionAngle(t,83+k*17),.21*Math.sin(motionAngle(t,97,k)));alterLine(tether,Array.from({length:41},(_,i)=>{const q=i/40;return a.map((x,j)=>x+(s.center[j]-x)*q+(j===1?3200*4*q*(1-q):0));}));}});
   probes.push({id:s.id,object:g});
  });
  // Two distinct attraction centers share measured correspondence curves.
  for(let k=0;k<3;k++)for(const offset of [-.20,0,.14]){
   const a=systems[k].center,b=systems[(k+1)%systems.length].center;
   line(Array.from({length:81},(_,i)=>{const q=i/80;return a.map((x,j)=>x+(b[j]-x)*q+(j===1?(1500+offset*6000)*4*q*(1-q):j===2?offset*9000*4*q*(1-q):0));}),fieldFine);
  }
  image('chamberworks',[-10000,3300,-11000],4400,{turn:.23,bend:.27,period:131,radii:[1400,550],incline:.7,phase:1.6,fragment:true});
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
   for(let j=0;j<3;j++){const p=districtPoint(k,[.16,.53,.84][j],[.20,.70,.34][j],0),height=d.size*[1.1,2.2,1.6][j],o=box([p[0],terrainHeight(p[0],p[2])+height*.5,p[2],d.size*[.65,1.1,.50][j],height,d.size*.6],j===1?deep:stone);o.rotation.y=d.turn+j*.13;o.rotation.z=d.lean*.12;o.castShadow=false;o.receiveShadow=false;}
   const a=districtPoint(k,.10,.10,0),b=districtPoint(k,.90,.90,d.levels);line([a,b],ochre);
  }
  for(let k=0;k<7;k++)for(const v of [0,1])line(Array.from({length:49},(_,i)=>bearingRelay(k,i/48,v)),pencil);
  for(let k=0;k<7;k++)mesh(40,3,(u,v)=>bearingRelay(k,u,v),k%2?deep:stone);
  // Embedded cuttings and floor fragments inherit the same terrain function.
  for(let k=0;k<districts.length-1;k++){
   const a=districtPoint(k,.2,.8,0),b=districtPoint(k+1,.8,.2,0);mesh(40,6,(q,v)=>{const x=a[0]+(b[0]-a[0])*q+(v-.5)*districts[k].size,z=a[2]+(b[2]-a[2])*q;return [x,terrainHeight(x,z)+districts[k].size*.07,z];},cut);
  }
  image('chamberworks',[-70,9,45],42,{turn:.32,bend:.33,period:97,radii:[12,4],incline:.8,phase:.5,fragment:true});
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
  const crop=eventRegistration.crop,paper=image('event',[0,0,0],1,{caption:false,uvRect:crop,point:(u,v)=>{const p=eventPaper(crop[0]+u*(crop[2]-crop[0]),crop[1]+v*(crop[3]-crop[1]));return [p[0],p[1],p[2]-.004];}}),targets=eventTargets();
  eventObject=paper.o;const rose=lineMat(0xa14866);
  // The same measured 3D points also belong to the actual E section curves.
  for(const a of eventRegistration.anchors){const p=generatedPoint(a.k,a.u,-4.6);line(Array.from({length:33},(_,i)=>generatedPoint(a.k,a.u-.035+i*.07/32,-4.6)),rose);line([sectionPoint(space.sections[a.k],a.u),p],ochre);}
  for(const p of targets)line(Array.from({length:49},(_,i)=>[p[0]+.028*Math.cos(i/48*Math.PI*2),p[1]+.028*Math.sin(i/48*Math.PI*2),p[2]]),rose);
  line([targets[1],targets[0],targets[2]],rose);
  motions.push({id:'event-registration',region:'E',update:(t,e)=>{const p=registrationPose(e);paper.g.position.fromArray(p.shift);paper.g.rotation.set(0,p.turn,0);}});probes.push({id:'event-registration',object:paper.g});
 });
 scope('F',()=>{
  // Exact E-plane continuation, with strips and marks from those same samples.
  for(let k=0;k<3;k++)for(let d=0;d<ruleDepths.length;d++){
   const depth=ruleDepths[d];line(Array.from({length:161},(_,i)=>generatedPoint(k,i/160,depth)),k===1?ochre:graphite);
   if(d>0)for(const u of [.17,.34,.57,.82])line([generatedPoint(k,u,ruleDepths[d-1]),generatedPoint(k,u,depth)],pencil);
   if(d>0)for(const [lo,hi] of [[.14,.175],[.77,.795]])mesh(8,28,(q,u)=>{const a=generatedPoint(k,lo+(hi-lo)*u,ruleDepths[d-1]),b=generatedPoint(k,lo+(hi-lo)*u,depth);return a.map((x,i)=>x+(b[i]-x)*q);},k%2?chalk:olive);
  }
  for(let k=0;k<3;k++){
   const depth=ruleDepths[k+1],h=(.11+Math.abs(depth)*.008)*.60,rows=ruleText(k,depth),measured=Array.from({length:1025},(_,i)=>generatedPoint(k,i/1024,depth));const sample=u=>{const t=Math.max(0,Math.min(1023.999999,u*1024)),i=Math.floor(t),a=t-i;return measured[i].map((x,j)=>x+(measured[i+1][j]-x)*a);};
   rows.forEach((text,row)=>{
    const curve=(q,t=0)=>{const phase=motionAngle(t,37+k*23,row*.6),p=sample(.66+.25*q+.025*Math.sin(phase));return [p[0],p[1]-(row+1)*h*.95+.025*Math.sin(phase+q*2),p[2]];};
    const o=ink(text,q=>curve(q),h,'#365851'),p=o.geometry.attributes.position;if(row===0)probes.push({id:'formula-'+k+'-0',object:o});
    motions.push({id:'formula-'+k+'-'+row,region:'F',update:t=>{for(let v=0;v<2;v++)for(let i=0;i<=48;i++){const a=curve(i/48,t);p.setXYZ(v*49+i,a[0],a[1]+(v-.5)*h,a[2]);}p.needsUpdate=true;o.geometry.computeBoundingSphere();}});
   });
  }
  const g=groupAt([.5,-.1,-12]);for(let l=0;l<4;l++){
   const o=own(g,mesh(40,24,(u,v)=>{const p=leafPoint(l,material.leaf.left+(material.leaf.right-material.leaf.left)*u,v);return [p[0]*1.3,p[1]*1.3,p[2]*1.3];},[deep,olive,cut,chalk][l]));
   motions.push({id:'laminate-layer-'+l,region:'F',update:t=>{o.position.y=(l-1.5)*.14*separation(t,47,.7);o.rotation.z=(l-1.5)*.08*separation(t,47,.7);}});
  }
  ink('leafPoint(layer,x,q)',q=>[(q-.5)*1.7,-1.22,0],.14,'#365851',g);
  motions.push({id:'generated-laminate-spin',region:'F',update:t=>g.rotation.y=.40*Math.sin(motionAngle(t,83))});probes.push({id:'generated-laminate',object:g});
  const terrainResult=groupAt(recognition.center),terrainMat=new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide});materials.push(terrainMat);
  const sample=own(terrainResult,mesh(160,160,(u,v)=>terrainPoint(u,v),terrainMat));tintTerrain(sample);sample.scale.setScalar(recognition.scale);terrainObject=sample;const erase=new THREE.Plane(new THREE.Vector3(0,1,0),20);sample.material.clippingPlanes=[...(sample.material.clippingPlanes||[]),erase];motions.push({id:"terrain-to-data",region:"F",update:(t,e)=>erase.constant=4-10*Math.max(0,Math.min(1,(e-4.85)/.25))});
  own(terrainResult,liveLine(Array.from({length:181},(_,i)=>crestPoint(i/180).map(x=>x*recognition.scale)),ochre));
  for(let row=0;row<4;row++){
   const cut=liveLine(Array.from({length:129},(_,i)=>liftedTerrain(row,i/128,4.7)),row===1?ochre:graphite,terrainResult);
   const walls=liveLine([liftedTerrain(row,0,4.7),liftedTerrain(row,0,4.7),liftedTerrain(row,1,4.7),liftedTerrain(row,1,4.7)],pencil,terrainResult);
   const texts=['ridges[0] : height = 6500, width = 2400','h = terrainHeight(x,z)','d = distanceToPath(x,z,ridges[0].path)','h += root · height · exp(−(d/width)²)'];
   const formula=ink(texts[row],q=>{const p=liftedTerrain(row,.16+q*.74,4.7);return [p[0],p[1]+.16,p[2]];},.16,'#365851',terrainResult),pos=formula.geometry.attributes.position;
   motions.push({id:'terrain-section-'+row,region:'F',update:(t,e)=>{const unfold=unfoldAt(e);alterLine(cut,Array.from({length:129},(_,i)=>liftedTerrain(row,i/128,e)));alterLine(walls,[liftedTerrain(row,0,4.7),liftedTerrain(row,0,e),liftedTerrain(row,1,e),liftedTerrain(row,1,4.7)]);for(let v=0;v<2;v++)for(let i=0;i<=48;i++){const p=liftedTerrain(row,.16+i/48*.74+.012*unfold*Math.sin(t*.11+row),e);pos.setXYZ(v*49+i,p[0],p[1]+.17+(v-.5)*.16,p[2]);}pos.needsUpdate=true;formula.geometry.computeBoundingSphere();}});
  }
  probes.push({id:'terrain-generator-sample',object:terrainResult},{id:'terrain-same-vertices',object:sample});
  const p=generatedPoint(0,.36,-15);image('ef',[p[0]-1.1,p[1]+.8,p[2]],2.3,{turn:-.32,bend:.22,period:73,radii:[.65,.23],incline:-.7,phase:1.2,fragment:true});
  const q=generatedPoint(2,.35,-26);image('continuum',[q[0]+1.4,q[1]-.4,q[2]],3.8,{turn:.31,bend:.27,period:101,radii:[.7,.3],incline:.45,phase:3.1,fragment:true});
  // A live Diagram unfolds along actual source/projection pairs. Its lines and
  // source image share an attachment, never an unrelated diagram-page scene.
  const diagram=liveLine(Array.from({length:65},(_,i)=>generatedPoint(1,.18+.63*i/64,-18)),ochre);
  motions.push({id:'actual-projection-diagram',region:'F',update:t=>{const depth=-12-8*separation(t,71,1.2);alterLine(diagram,Array.from({length:65},(_,i)=>generatedPoint(1,.18+.63*i/64,depth)));}});probes.push({id:'actual-projection-diagram',object:diagram});
 });
 // The endpoint organizes the full reading path. Sources also live earlier in
 // the world; this is neither their only location nor a ring/menu/panel wall.
 scope('F',()=>{
  const field=groupAt([0,-.1,-2]),before=new Set(scene.children);field.scale.setScalar(.08);
  // A connected sea of unequal folded slopes, below a clear navigation axis.
  for(const [x,z,w,h] of columns){const y=seaHeight(x,z);for(const dx of [-w/2,w/2])liveLine([[x+dx,y,z],[x+dx,y+h,z]],graphite,field);liveLine([[x-w/2,y+h,z],[x+w/2,y+h,z]],ochre,field);}
  // A surviving framework holds a bank of stranded folded sheets at its toe.
  for(const x of [-28,-20,-12]){const z=-115,y=seaHeight(x,z);liveLine([[x,y,z],[x,y+16,z]],pencil,field);}
  for(const y of [-2,3,8])liveLine([[-28.5,y,-115],[-11.5,y,-115]],pencil,field);
  for(const x of [-28,-12])liveLine([[x,5,-115],[x,5,-133]],pencil,field);
  function folded(type,parent,size){const sheet=own(parent,mesh(12,12,(u,v)=>foldedPaper(type,u,v).map(x=>x*size),chalk)),pts=[];for(const u of [0,.5,1])for(let i=1;i<=24;i++)pts.push(...foldedPaper(type,u,(i-1)/24).map(x=>x*size),...foldedPaper(type,u,i/24).map(x=>x*size));const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));geometries.push(geometry);const lines=new THREE.LineSegments(geometry,scopeMaterial(graphite));lines.userData.scope='F';parent.add(lines);return sheet;}
  for(const route of paperRoutes){const g=groupAt([0,0,0]);folded(route.type,g,route.size);motions.push({id:'paper-'+route.id,region:'F',update:t=>{const p=paperPose(route,t);g.position.fromArray(p.position);g.rotation.set(p.rock,p.turn,p.rock*.35);}});probes.push({id:'paper-'+route.id,object:g});}
  // Two restrained contacts retain a free edge; they do not pass through posts.
  for(const [i,c] of columns.slice(0,3).entries()){const [x,z,w]=c,type=i%2?'plane':'boat',g=groupAt([0,0,0]),turn=-.4+i*.9;folded(type,g,.95);g.rotation.y=turn;let tip=[-Infinity,0,0];for(let a=0;a<=24;a++)for(let b=0;b<=24;b++){const p=foldedPaper(type,a/24,b/24).map(x=>x*.95),q=[p[0]*Math.cos(turn)+p[2]*Math.sin(turn),p[1],-p[0]*Math.sin(turn)+p[2]*Math.cos(turn)];if(q[0]>tip[0])tip=q;}g.position.set(x-w/2-tip[0]-.008,seaHeight(x,z)+.52,z-tip[2]);motions.push({id:'paper-contact-'+i,region:'F',update:t=>g.rotation.x=.018*Math.sin(t*.12+i)});}
  for(let i=0;i<9;i++){const x=-27+i*1.55,z=-113+(i%3)*1.1,g=groupAt([x,seaHeight(x,z)+.38+(i%3)*.25,z]);folded(i%3?'plane':'boat',g,.7+(i%2)*.18);g.rotation.set(.08*(i%3),-.5+i*.31,-.1*(i%2));}
  // A sampled interval becomes a light stroke rather than architectural walls.
  const glow=lineMat(0xe8c298);liveLine([[-17,-5,-128],[-17,12,-128]],glow,field);
  // Two ring drawings measure actual local correspondence spans. They are
  // flotation-like graphic media, not new thick torus objects or fake sources.
  for(const [j,route] of paperRoutes.slice(0,2).entries()){
   const pose=paperPose(route,0),r=Math.hypot(route.b[0]-route.a[0],route.b[1]-route.a[1])*.12,g=groupAt([pose.position[0]+4,pose.position[1]+2,pose.position[2]-3]);
   for(const scale of [.74,1])own(g,liveLine(Array.from({length:97},(_,i)=>{const a=i/96*Math.PI*2;return [Math.cos(a)*r*scale,Math.sin(a)*r*scale*.42,Math.sin(a)*r*scale*.7];}),j?ochre:graphite));
   liveLine([[route.a[0],seaHeight(...route.a),route.a[1]],[route.b[0],seaHeight(...route.b),route.b[1]]],pencil,field);
   motions.push({id:'float-ring-'+j,region:'F',update:t=>g.rotation.y=.13*Math.sin(t/(31+j*13))});
  }
  // Static sea section strokes are explicitly transformed to this transition.
  for(const x of sea.xs)liveLine(sea.zs.map(z=>[x,seaHeight(x,z)+.015,z]),pencil,field);
  for(const z of sea.zs)liveLine(sea.xs.map(x=>[x,seaHeight(x,z)+.015,z]),pale,field);
  for(const o of [...scene.children])if(!before.has(o)&&o!==field)field.add(o);
  probes.push({id:'EF-folded-media',object:field});
 });
 scope('Archive',()=>{
  // The ending is one documented change in the construction, not an index wall.
  image('failure',[-6.0,3.2,-73],5.8,{turn:.38,bend:.55,caption:false,fragment:true});
  image('storyboard',[3.3,5.8,-82],6.8,{turn:-.40,bend:.60,caption:false,fragment:true});
  const current=image('entry',[4.8,-4.4,-74],5.2,{turn:-.12,bend:.45,caption:false,fragment:true});current.g.rotation.x=-.85;
  const entry=groupAt([3.5,-.9,-73]);entry.rotation.y=-.42;entry.scale.setScalar(3.0);
  for(const back of [true,false])for(const side of [-1,1]){
   for(const u of [0,1])own(entry,liveLine(Array.from({length:49},(_,i)=>overlapPoint(side,u,i/48,back)),ochre));
   for(const v of [0,1])own(entry,liveLine(Array.from({length:49},(_,i)=>overlapPoint(side,i/48,v,back)),graphite));
  }
  probes.push({id:'ending-actual-entry',object:entry});
  line([[-7,1,-73],[-1,1.7,-76],[3,3,-82],[6,-3.8,-73]],ochre);
 });
 const promises=[...textureCache.values()];Promise.all(promises).then(()=>{}).catch(()=>{});
 return {readables,textures,audit:()=>({eventImagePoints:eventObject?eventRegistration.anchors.map(a=>{const r=eventRegistration.crop,u=(a.uv[0]-r[0])/(r[2]-r[0])*44,v=(a.uv[1]-r[1])/(r[3]-r[1])*24,i=Math.floor(u),j=Math.floor(v),x=u-i,y=v-j,p=eventObject.geometry.attributes.position,out=new THREE.Vector3();for(const [dx,dy,w] of [[0,0,(1-x)*(1-y)],[1,0,x*(1-y)],[0,1,(1-x)*y],[1,1,x*y]])out.addScaledVector(new THREE.Vector3().fromBufferAttribute(p,(j+dy)*45+i+dx),w);return out.applyMatrix4(eventObject.matrixWorld).toArray();}):[],eventTargets:eventTargets(),terrainClipConstant:terrainObject?.material.clippingPlanes.at(-1).constant,terrainUploaded:terrainObject?[0,4012,11000,20000,25920].map(i=>new THREE.Vector3().fromBufferAttribute(terrainObject.geometry.attributes.position,i).applyMatrix4(terrainObject.matrixWorld).toArray()):[]}),textureStats:()=>textures.map(t=>({width:t.image.width,height:t.image.height,mipmaps:t.generateMipmaps})),ready:()=>ready,expectedTextures:textureCache.size,motionCount:motions.length,update(time,e){for(const m of motions){const visible=m.region==='A'?e<-2.5:m.region==='B'?e>-.9&&e<1:m.region==='B/D'?e>.8&&e<2.8:m.region==='D'?e>.8&&e<2.8:m.region==='F'||m.region==='E/F'?e>2.4:m.region==='A/C'?e<-.6:true;if(visible)m.update(time,e);}scene.updateMatrixWorld(true);},snapshot(){return probes.map(({id,object})=>({id,position:object.position.toArray(),rotation:object.rotation.toArray(),sample:object.geometry?.attributes.position.array.slice(0,9)?Array.from(object.geometry.attributes.position.array.slice(0,9)):undefined}));},dispose(){disposed=true;textures.forEach(t=>t.dispose());}};
}
