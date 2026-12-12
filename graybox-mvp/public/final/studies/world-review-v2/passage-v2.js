import {createExperience} from './story/experience.js';
import {installV2} from './adapter.js';
import * as THREE from '../../../exhibition/vendor/three.module.js';
import {space as C,hostPoint,hostEnd,vaultPoint,sectionPoint,ribbonPoint,attachment,projectSection,cameraAt,stageAt,seeded,smooth,material as M,leafPoint,lipPoint,bandPoint,bandEnd,projectRest,projectPoint,restSectionPoint,skinPoint,cacheSizes} from '../production-recollection/material-model.js';
import {score,worldCamera,stage,states,climatePair,disclosureDepth,blackWarp,overlapPoint} from '../production-recollection/world-model.js';
import {records,storyOrder} from '../production-recollection/sources.js';
import {extendWorld} from '../production-recollection/world-scene.js';
import {exteriorFraming,flightClimate,flightSpeed} from '../production-recollection/flight-style.js';
const isWorld=location.pathname.endsWith('world.html'),minPosition=isWorld?score.min:0,maxPosition=isWorld?score.max:4;
const d082=isWorld&&new URLSearchParams(location.search).get('experience')==='d082';
const experience=d082?createExperience({min:minPosition,max:maxPosition,speed:score.speed}):null;
const flightView=location.pathname.endsWith('/hud-world.html');
const canvas=document.querySelector('canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,logarithmicDepthBuffer:!new URLSearchParams(location.search).has('linear-depth')});
const pixelCap=()=>Math.min(devicePixelRatio,1.5,Math.sqrt(2100000/(innerWidth*innerHeight)));
// Adaptive render scale: the frame is fill-rate bound on integrated GPUs, so
// trade a little sharpness for a steady 60 Hz instead of dropping the world.
// ?dpr=0.8 pins a scale for review and measurement.
let pixelScale=Math.max(.7,Math.min(1,parseFloat(new URLSearchParams(location.search).get('dpr'))||1));
const pixelRatio=()=>Math.max(.7,pixelCap()*pixelScale);
renderer.setPixelRatio(pixelRatio());renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
renderer.localClippingEnabled=true;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1,.0002,isWorld?260000:85);
const ambient=new THREE.HemisphereLight(0xfff5df,0x6c7b66,.95);scene.add(ambient);
const sun=new THREE.DirectionalLight(0xfff0cf,3.4);sun.position.set(-3,6,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-5,near:.1,far:30});sun.shadow.bias=-.0008;scene.add(sun);
const frontFill=new THREE.DirectionalLight(0xe8ebd8,1.4);frontFill.position.set(.1,.1,4);scene.add(frontFill);
const back=new THREE.DirectionalLight(0xa6c0ab,1.5);back.position.set(1,-.1,-4);scene.add(back);
const materials=[],geometries=[],strokes=new Map(),dynamic=[],movingStrokes=new Map();
let constructionScope='B';const scopeCache=new Map(),frontF=new THREE.Plane(new THREE.Vector3(0,0,1),1.3),frontE=new THREE.Plane(new THREE.Vector3(0,0,1),1.3),frontArchive=new THREE.Plane(new THREE.Vector3(0,0,1),1.3);
function withScope(id,fn){const before=constructionScope;constructionScope=id;try{return fn();}finally{constructionScope=before;}}
function scopeMaterial(m,scope=constructionScope){const key=m.uuid+'/'+scope;if(scopeCache.has(key))return scopeCache.get(key);const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.userData.scope=scope;if(scope==='F')c.clippingPlanes=[frontF];if(scope==='Archive')c.clippingPlanes=[frontArchive];if(scope==='E')c.clippingPlanes=[frontE];materials.push(c);scopeCache.set(key,c);return c;}
scene.fog=new THREE.Fog(0xe9e3d6,5,18);
let worldTime=0,motionPaused=false,manualTime=false,frameDeltas=[],renderCosts=[],lastRenderCost=0,lastClimate=NaN,lodCounter=0,lodExponent=NaN,lastUiKey='',dynamicCursor=0,settlePending=false,wasMoving=false;

function movingLine(fn,count,m){m=scopeMaterial(m);if(!movingStrokes.has(m))movingStrokes.set(m,[]);movingStrokes.get(m).push({fn,count});}
function material(color,grain=true){const diffuse=grain&&!new URLSearchParams(location.search).has('pbr'),Constructor=diffuse?THREE.MeshLambertMaterial:THREE.MeshStandardMaterial;const m=new Constructor({color,...(diffuse?{}:{roughness:.94}),side:THREE.DoubleSide,vertexColors:grain});materials.push(m);return m;}
const black=new THREE.MeshBasicMaterial({color:0x050706,side:THREE.DoubleSide});materials.push(black);const stone=material(flightView?0xb9c5cb:0xb4b8a4,false),chalk=material(flightView?0xe2dec9:0xd5d0b7),olive=material(flightView?0x78949a:0x788b79),cut=material(flightView?0xc6a385:0xb3a27c),deep=material(flightView?0x465762:0x566b5e),pigment=material(0xb6c5b0);
for(const [m,density,depth] of [[chalk,97,.16],[olive,132,.13],[cut,63,.11],[deep,149,.20]]){
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 materialUV;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nmaterialUV=uv;');
  shader.fragmentShader='varying vec2 materialUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float strand=abs(fract(materialUV.y*${density.toFixed(1)}+materialUV.x*.13)-.5)*2.;
   float bundle=pow(1.-strand,18.);diffuseColor.rgb*=1.-bundle*${(flightView?depth*1.8:depth).toFixed(2)};`);
 };
 m.customProgramCacheKey=()=>`layer-fiber-${density}`;
}
function ink(color){const m=new THREE.LineBasicMaterial({color});materials.push(m);return m;}
const graphite=ink(0x3c554c),pencil=ink(0x778c79),ochre=ink(0x9b6649),pale=ink(0xbdc3a8);
function line(points,m=graphite){m=scopeMaterial(m);if(!strokes.has(m))strokes.set(m,[]);const a=strokes.get(m);for(let i=1;i<points.length;i++)a.push(...points[i-1],...points[i]);}
function mesh(nu,nv,point,mat,mask=null,moving=false){const original=point;if(mat===black&&constructionScope==='B')point=(...args)=>blackWarp(original(...args));mat=scopeMaterial(mat);const positions=[],indices=[],colors=[],uvs=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){positions.push(...point(i/nu,j/nv,0));uvs.push(i/nu,j/nv);const a=.96;colors.push(a,a*.99,a*.96);}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){if(mask&&!mask((i+.5)/nu,(j+.5)/nv))continue;const a=j*(nu+1)+i,b=a+1,c=a+nu+1;indices.push(a,c,b,b,c,c+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();geometries.push(g);
 const o=new THREE.Mesh(g,mat);o.receiveShadow=false;o.userData.scope=constructionScope;scene.add(o);if(moving){
 if(typeof moving==='object'){
  const target=new Float32Array(positions.length);for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)target.set(point(i/nu,j/nv,4),(j*(nu+1)+i)*3);
  dynamic.push({g,base:new Float32Array(positions),target,morph:moving,o});
 }else dynamic.push({g,nu,nv,point,o});
 }return o;
}
function box(data,mat=stone){const isBlack=mat===black;mat=scopeMaterial(mat);const [x,y,z,w,h,d,roll=0]=data,g=new THREE.BoxGeometry(w,h,d);geometries.push(g);const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);o.rotation.z=roll;o.castShadow=true;o.receiveShadow=true;o.userData.scope=constructionScope;scene.add(o);if(isBlack){o.updateMatrixWorld();const inverse=o.matrixWorld.clone().invert(),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);v.fromArray(blackWarp(v.toArray())).applyMatrix4(inverse);p.setXYZ(i,...v.toArray());}g.computeVertexNormals();}return o;}
// B: a continuous bearing bay, with cropped near members and two deep spans.
for(const b of C.bearings)box(b);
for(const [x,z,w] of [[-2.9,5.3,1.7],[.8,1.7,1.2],[-1.6,-2.5,2.6]]){
 box([x,-.91,z,w,.09,1.8,.06],stone);line([[x-w/2,-.858,z-.9],[x+w/2,-.858,z-.9]],graphite);
}
line([[-4,4,6],[-4,4,-2],[3.5,4,-2]],graphite);
const hosts=new Map(),nu=84,nv=48;
// A continuous face. A lower-edge leaf rolls up while its left and upper
// boundaries remain fixed. There is no cut slit or camera-shaped aperture.
mesh(40,34,(u,v)=>[-3.95+4.8*u,M.leaf.clamp+(3.95-M.leaf.clamp)*v,0],black).castShadow=true;
mesh(30,32,(u,v)=>[-3.95+(M.leaf.left+3.95)*u,-.85+(M.leaf.clamp+.85)*v,0],black).castShadow=true;

const layerM=[chalk,olive,cut,deep],leafMeshes=[];
// Upload one shared rim parameterization to both meshes. Algebraically equal
// endpoint expressions otherwise produce tiny subnormal float32 differences.
function leafGridPoint(l,u,q,underside=false){
 if(q!==1)return leafPoint(l,M.leaf.left+(M.leaf.right-M.leaf.left)*u,q,underside);
 const i=Math.round(u*96),side=i<=48?-1:1,j=side<0?i:96-i,p=lipPoint(side,l,-.74+1.48*j/48);
 return [p[0],p[1],p[2]-(underside?M.leaf.thickness[l]:0)];
}

for(let l=3;l>=0;l--){
 const face=mesh(96,48,(u,q)=>leafGridPoint(l,u,q),l===0?black:layerM[l]);face.castShadow=true;leafMeshes[l]=face;
 mesh(96,48,(u,q)=>leafGridPoint(l,u,q,true),l===0?deep:layerM[l]);
 // Thickness at the actual free edge, rather than a drawn highlight.
 mesh(96,1,(u,q)=>{const a=leafPoint(l,M.leaf.left+(M.leaf.right-M.leaf.left)*u,1),b=leafPoint(l,M.leaf.left+(M.leaf.right-M.leaf.left)*u,1,true);return a.map((x,i)=>x+(b[i]-x)*q);},l===0?deep:cut);
 // The free side is also material, with a visible section at the rolled corner.
 mesh(1,48,(u,q)=>{const a=leafPoint(l,.85,q),b=leafPoint(l,.85,q,true);return a.map((x,i)=>x+(b[i]-x)*u);},l===0?deep:cut);
 if(l>0)line(Array.from({length:160},(_,i)=>leafPoint(l,M.leaf.left+(M.leaf.right-M.leaf.left)*i/159,1)),pencil);
}
box([-3.95,1.55,-.10,.02,4.8,.20],black);box([.85,(3.95+M.leaf.clamp)/2,-.10,.02,3.95-M.leaf.clamp,.20],black);box([-1.55,3.95,-.10,4.8,.02,.20],black);
// Bottom perimeter stops under the peeling leaf; its edge, not a false crack,
// exposes the layered interior. Broad face and original bearing bay remain.
box([(-3.95+M.leaf.left)/2,-.85,-.10,M.leaf.left+3.95,.02,.20],black);
box([-2.9,-.76,.04,.23,.32,.56],stone);
// D031: two staggered material shingles keep a narrow real seam on the axis.
// At entry it is subpixel; near/far focus and parallax disclose its depth.
for(const side of [-1,1])mesh(40,36,(u,v)=>overlapPoint(side,u,v,side>0),black).castShadow=true;
constructionScope='D';
// D: unequal layered walls, a perforated vault and an attached lower basin.
const samples=[];
for(const side of [-1,1])for(let l=0;l<4;l++){
 const o=mesh(nu,nv,(u,q)=>{const v=-.74+1.48*q;return hostPoint(side,l,u*hostEnd(side,l,v),v);},layerM[l]);hosts.set(`${side}/${l}`,o);
 for(const v of [-.64,-.41,-.16,.24,.48,.67]){
  const end=hostEnd(side,l,v);line(Array.from({length:150},(_,i)=>hostPoint(side,l,end*i/149,v)),l===0?graphite:pencil);
 }
 // Fine etched strands stay on the actual host and vary with its local span.
 for(const v of C.materialSamples){const end=hostEnd(side,l,v);line(Array.from({length:90},(_,j)=>hostPoint(side,l,end*j/89,v)),pale);}
 if(l<3)for(const t of [.13,.29,.46,.61,.73])for(const v of [-.56,.19,.58]){const a=attachment(side,l,t,v);samples.push(a);line(a.points,ochre);}
}
// Removed rectangular coating patches: they overlapped the inherited skin
// and read as a rendering defect near the lip. The real black leaf remains.
// The former homogeneous vault/basin is now five bonded lamellae. Their
// envelope stays; unequal tear fronts, curled edges and thickness make matter.
const tearTies=[];
for(const upper of [false,true])for(let index=0;index<M.bands.length;index++){
 const start=.035,end=bandEnd(index,upper),mat=[deep,chalk,olive,cut,chalk][index];
 for(const underside of [false,true])mesh(80,20,(a,q)=>bandPoint(index,start+a*(end-start),q,upper,underside),underside?cut:mat);
 for(const edge of [0,1]){
  mesh(80,1,(a,q)=>{const t=start+a*(end-start),p=bandPoint(index,t,edge,upper),b=bandPoint(index,t,edge,upper,true);return p.map((x,i)=>x+(b[i]-x)*q);},cut);
  line(Array.from({length:120},(_,i)=>bandPoint(index,start+(end-start)*i/119,edge,upper)),graphite);
 }
 mesh(1,20,(a,q)=>{const p=bandPoint(index,end,q,upper),b=bandPoint(index,end,q,upper,true);return p.map((x,i)=>x+(b[i]-x)*a);},deep);
 // Laminated grain follows real material coordinates. Denser beside a tear,
 // quiet within the intact plate; no noise-driven scatter or drilled holes.
 for(const q of [.025,.06,.12,.29,.51,.74,.91,.96])line(Array.from({length:120},(_,i)=>bandPoint(index,start+(end-start)*i/119,q,upper)),index%2?pencil:pale);
 if(index<4)for(const t of [.32,.39,.47,.55,.64,.70]){
  if(t>=Math.min(end,bandEnd(index+1,upper)))continue;
  const a=bandPoint(index,t,1,upper),b=bandPoint(index+1,t,0,upper),length=Math.hypot(...b.map((x,i)=>x-a[i]));
  for(let f=0;f<4;f++){
   const tt=t+f*.0018,aa=bandPoint(index,tt,1,upper),bb=bandPoint(index+1,tt,0,upper);
   const points=Array.from({length:17},(_,j)=>{if(!j)return aa;if(j===16)return bb;const q=j/16;return aa.map((x,k)=>x+(bb[k]-x)*q+(k===2?length*.18*4*q*(1-q):0));});
   line(points,f===0?ochre:pale);tearTies.push({a:aa,b:bb,start:points[0],end:points.at(-1)});
  }
 }
}
// The prominent bundle is attached between the basin and vault, not floating.
const bundleEnds=[];
for(let i=0;i<44;i++){
 const t=.34+i/43*.055,a=bandPoint(0,t,.76+i*.0023,false),b=bandPoint(1,t+.025,.20+i*.003,true);
 const pts=Array.from({length:49},(_,j)=>{if(!j)return a;if(j===48)return b;const q=j/48;return a.map((x,k)=>x+(b[k]-x)*q+(k===0?Math.hypot(...b.map((x,k)=>x-a[k]))*.12*4*q*(1-q):0));});
 line(pts,i%7===0?ochre:pale);bundleEnds.push({a,b,start:pts[0],end:pts.at(-1)});
 if(i%7===0){const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),40,.0014,4,false);geometries.push(g);scene.add(new THREE.Mesh(g,chalk));}
}
// D→E climax: selected measured skins contract geometrically onto their own
// three central sections. Those central samples are invariant during travel.
for(let k=0;k<3;k++){
 for(const underside of [false,true])mesh(32,180,(q,u,e)=>skinPoint(k,q,u,e,underside),underside?deep:k===1?cut:chalk,null,{start:2.1,span:.75});
 for(const edge of [0,1])mesh(1,200,(q,u,e)=>{const a=skinPoint(k,edge,u,e),b=skinPoint(k,edge,u,e,true);return a.map((x,i)=>x+(b[i]-x)*q);},cut,null,{start:2.1,span:.75});
 // Fracture-side strands still attach to this exact skin. Some bridge the
 // weak zones; others end where the binder no longer holds them.
 for(let i=0;i<45;i++){
  const u=.045+i*.0205;
  movingLine((q,e)=>skinPoint(k,.08+.84*q,u,e),32,i%6===0?ochre:pale);
 }

 line(Array.from({length:161},(_,i)=>sectionPoint(C.sections[k],i/160)),graphite);
 for(const u of [.08,.24,.48,.76,.94]){
  const a=sectionPoint(C.sections[k],u),b=sectionPoint(C.sections[Math.min(2,k+1)],u);if(k<2)line([a,b],ochre);
 }
}
constructionScope='E';
// E is a perspective volume made by actual rays from a sampled attachment
// through the three sections, onto successive drawing depths. No F content.
const origin=hostPoint(-1,1,.22,.05),projectionSamples=[];
for(let k=0;k<3;k++)for(let plane=0;plane<3;plane++){
 movingLine((u,e)=>projectSection(k,u,plane,e),160,k===1?ochre:graphite);
 for(const u of [.02,.13,.34,.58,.79,.98]){
  const source=sectionPoint(C.sections[k],u),target=projectSection(k,u,plane);projectionSamples.push({index:k,u,plane,source,origin});movingLine((q,e)=>{const b=projectSection(k,u,plane,e);return source.map((x,i)=>x+(b[i]-x)*q);},1,plane===2?pencil:pale);
  const r=.008*(plane+1);movingLine((q,e)=>{const b=projectSection(k,u,plane,e);return [b[0]+r*(q*2-1),b[1],b[2]];},1,graphite);
 }
 // Narrow, opaque drawing sails occupy the sides of the projected volume.
 for(const [lo,hi] of [[.08,.16],[.82,.90]])if(plane>0)mesh(6,80,(a,b,e)=>{const u=lo+(hi-lo)*b,p=projectSection(k,u,plane-1,e),q=projectSection(k,u,plane,e);return p.map((x,i)=>x+(q[i]-x)*a);},(plane+k)%2?pigment:cut,null,{start:2.1,span:1.2});
}
// Correspondence strips join identical u samples between the three measured
// sections. They create depth and crossing directions, not a decorative net.
for(let plane=0;plane<3;plane++)for(let k=0;k<2;k++){
 for(const u of [.06,.19,.38,.62,.86,.97])movingLine((q,e)=>{const a=projectSection(k,u,plane,e),b=projectSection(k+1,u,plane,e);return a.map((x,i)=>x+(b[i]-x)*q);},1,plane===1?graphite:pencil);
 if(plane===1)for(const [lo,hi] of [[.24,.32],[.64,.69]])mesh(14,55,(q,v,e)=>{const u=lo+(hi-lo)*v,a=projectSection(k,u,plane,e),b=projectSection(k+1,u,plane,e);return a.map((x,i)=>x+(b[i]-x)*q);},k?pigment:chalk,null,{start:2.1,span:1.2});
}
// E: measured deformation, not merely a line-rendered D. Each amber vector
// links the undeformed constrained sample to the corresponding actual sample;
// pale reference traces and real remaining material can be read together.
const displacementSamples=[];
for(let k=0;k<3;k++)for(let plane=0;plane<3;plane++){
 movingLine((u,e)=>projectRest(k,u,plane,e),120,pencil);
 for(const u of M.gauges){
  const rest=restSectionPoint(C.sections[k],u),actual=sectionPoint(C.sections[k],u);displacementSamples.push({k,plane,u,rest,actual});
  movingLine((q,e)=>{const a=projectRest(k,u,plane,e),b=projectSection(k,u,plane,e);return a.map((x,i)=>x+(b[i]-x)*q);},1,ochre);
  for(const side of [-1,1])movingLine((q,e)=>{const a=projectRest(k,u,plane,e),b=projectSection(k,u,plane,e),d=b.map((x,i)=>x-a[i]),len=Math.hypot(...d),r=Math.min(.018,len*.25);return b.map((x,i)=>x-q*(len?d[i]/len*r:0)+(i===0?side*r*q*.35:0));},1,ochre);
 }
 // Bonded endpoints remain invariant: paired marks locate actual constraints.
 for(const u of [0,1])for(const shift of [-.004,.004])movingLine((q,e)=>{const p=projectSection(k,u,plane,e);return [p[0]+shift,p[1]+(q-.5)*.032,p[2]];},1,graphite);
}
// Constraint bridges are measured from the D hosts, then projected by the same
// origin/plane construction. Retained endpoints explain the different motions.
for(const tie of [samples[1],samples[31],samples[58],tearTies[20],tearTies[78],tearTies[140]]){
 const {a,b}=tie;
 for(let plane=0;plane<3;plane++)movingLine((q,e)=>{const p=projectPoint(a,plane,e),r=projectPoint(b,plane,e);return p.map((x,i)=>x+(r[i]-x)*q);},1,ochre);
}
const extension=isWorld?extendWorld({THREE,scene,mesh,line,box,materials,geometries,palette:{chalk,olive,cut,deep,stone,graphite,pencil,ochre,pale},withScope,scopeMaterial,flightView}):null;
for(const [m,p] of strokes){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geometries.push(g);const o=new THREE.LineSegments(g,m);o.userData.scope=m.userData.scope;scene.add(o);}
for(const [m,lines] of movingStrokes){
 const size=lines.reduce((n,l)=>n+l.count*6,0),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(size),3));geometries.push(g);const o=new THREE.LineSegments(g,m);o.userData.scope=m.userData.scope;scene.add(o);dynamic.push({g,lines});
}
// Check actual float32 free-edge samples against actual host rim buffers.
let rimError=0;for(const side of [-1,1])for(let l=0;l<4;l++){const a=leafMeshes[l].geometry.attributes.position.array,b=hosts.get(`${side}/${l}`).geometry.attributes.position.array;for(let j=0;j<=nv;j++){const i=side<0?j:96-j;for(let k=0;k<3;k++)rimError=Math.max(rimError,Math.abs(a[(48*97+i)*3+k]-b[j*(nu+1)*3+k]));}}
let exponent=d082?minPosition:0,wheel=0,yaw=0,pitch=0,last=performance.now(),dead=false,lastGeometry=-1;
const keys=new Set(),pointers=new Map(),events=new AbortController(),on=(o,e,f,opt={})=>o.addEventListener(e,f,{...opt,signal:events.signal});
const range=document.querySelector('#position'),readout=document.querySelector('#readout');
function stop(){keys.clear();pointers.clear();wheel=0;experience?.stop();}
function draw(){
 camera.position.fromArray(isWorld?worldCamera(exponent):cameraAt(exponent));camera.rotation.set(pitch,yaw,0,'YXZ');
 if(flightView&&exponent<-.55){
  const frame=exteriorFraming(exponent,camera.position.z);
  camera.position.x=frame.x;
  camera.position.y=frame.y;
  camera.rotation.set(pitch+frame.pitch,yaw+frame.yaw,0,'YXZ');
 }
 if(exponent!==lastGeometry||settlePending){const stride=settlePending?1:2;for(let k=0;k<dynamic.length;k+=stride){const d=dynamic[(dynamicCursor+k)%dynamic.length];if(d.o&&!d.o.visible)continue;const {g,nu,nv,point,lines,base,target,morph}=d;const p=g.attributes.position;if(morph){const a=smooth((exponent-morph.start)/morph.span);for(let i=0;i<base.length;i++)p.array[i]=base[i]+(target[i]-base[i])*a;g.computeVertexNormals();}else if(lines){let n=0;for(const {fn,count} of lines)for(let i=1;i<=count;i++){p.setXYZ(n++,...fn((i-1)/count,exponent));p.setXYZ(n++,...fn(i/count,exponent));}}else{for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)p.setXYZ(j*(nu+1)+i,...point(i/nu,j/nv,exponent));g.computeVertexNormals();}p.needsUpdate=true;g.computeBoundingSphere();}dynamicCursor=(dynamicCursor+stride)%dynamic.length;settlePending=false;lastGeometry=exponent;}
 const climateChanged=exponent!==lastClimate;if(climateChanged){lastClimate=exponent;const c=(flightView?flightClimate:climatePair)(exponent),color=(key)=>new THREE.Color(c.a[key]).lerp(new THREE.Color(c.b[key]),c.q),value=key=>c.a[key]+(c.b[key]-c.a[key])*c.q;
 renderer.setClearColor(color('bg'));scene.fog.color.copy(color('fog'));scene.fog.near=value('reach')*.30;scene.fog.far=value('reach');camera.far=Math.max(5,value('reach'));camera.updateProjectionMatrix();ambient.color.copy(color('hemi'));ambient.groundColor.copy(color('ground'));ambient.intensity=value('ambient');sun.color.copy(color('sun'));renderer.toneMappingExposure=value('exposure');back.intensity=exponent>1&&exponent<2.6?2.1:1.3;
 frontArchive.constant=1.3+180*smooth((exponent-4.9)/1.1);frontF.constant=-disclosureDepth(exponent);frontE.constant=-disclosureDepth(Math.min(exponent,4));}extension?.update(worldTime,exponent);
 // Subpixel object residency saves draw/vertex work without fading scenes. The
 // finite foreground depth and measured extraction plane hide later media.
 const residencyDue=climateChanged||(lodExponent!==exponent&&lodCounter++%6===0);if(residencyDue){lodExponent=exponent;scene.traverse(o=>{if(!o.geometry)return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const sphere=o.geometry.boundingSphere,center=sphere.center.clone().applyMatrix4(o.matrixWorld),distance=Math.max(.0001,center.distanceTo(camera.position)),size=sphere.radius*Math.max(...new THREE.Vector3().setFromMatrixScale(o.matrixWorld).toArray())/distance*innerHeight;const scope=o.userData.scope;o.visible=size>.55&&(!['A','C'].includes(scope)||exponent<.92)&&(scope!=='F'||exponent>2.5)&&(scope!=='Archive'||exponent>4.9);});}
 renderer.render(scene,camera);
 experience?.render(exponent,performance.now());
 const uiKey=exponent+'|'+motionPaused;
 if(uiKey!==lastUiKey){lastUiKey=uiKey;range.value=exponent;readout.textContent=`${stage(exponent)} · ${(-exponent*1.5).toFixed(2)}${motionPaused?' · 运动暂停':''}`;}

}
function applyResolution(){renderer.setPixelRatio(pixelRatio());renderer.setSize(innerWidth,innerHeight,false);}
function resize(){applyResolution();camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();draw();}
function direction(){if(document.querySelector('#reader')?.open)return 0;return Math.sign((keys.has('w')||keys.has('ArrowUp')?1:0)-(keys.has('s')||keys.has('ArrowDown')?1:0)+[...pointers.values()].reduce((a,b)=>a+b,0));}
on(window,'resize',resize);on(window,'blur',stop);on(document,'visibilitychange',()=>{if(document.hidden)stop();});
on(window,'keydown',e=>{if(e.target.matches('input,textarea,[contenteditable="true"]'))return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(flightView&&k==='Shift')keys.add(k);if(['w','s','ArrowUp','ArrowDown'].includes(k)){e.preventDefault();if(!document.querySelector('#reader')?.open&&!e.repeat)keys.add(k);}if(k==='h'&&!d082)document.body.classList.toggle('clean');if(k==='Escape')stop();});
on(window,'keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
on(d082?window:canvas,'wheel',e=>{e.preventDefault();if(experience)experience.impulse(e.deltaY,e.deltaMode);else wheel=Math.max(-.8,Math.min(.8,wheel+e.deltaY*.001));},{passive:false});
on(canvas,'pointermove',e=>{if(d082||e.pointerType==='touch')return;yaw=-(e.clientX/innerWidth-.5)*.12;pitch=-(e.clientY/innerHeight-.5)*.10;});
for(const b of document.querySelectorAll('[data-direction]')){on(b,'pointerdown',e=>{b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,+b.dataset.direction);});for(const k of ['pointerup','pointercancel','lostpointercapture'])on(b,k,e=>pointers.delete(e.pointerId));}
on(document.querySelector('#stop'),'click',stop);on(range,'input',()=>{stop();exponent=+range.value;yaw=0;pitch=0;settlePending=true;draw();});
// Keep the flight at its refresh rate on weaker GPUs: after a sustained run of
// dropped frames lower the render scale, and climb back when there is headroom.
let qualityClock=0,slowFrames=0,fastFrames=0;
const pinnedScale=new URLSearchParams(location.search).has('dpr');
function adaptResolution(ms){
 if(pinnedScale||document.hidden)return;
 qualityClock+=ms/1000;
 if(ms>19.5){slowFrames++;fastFrames=0;}else if(ms<13.5){fastFrames++;slowFrames=0;}else{slowFrames=0;fastFrames=0;}
 if(qualityClock<1.6)return;
 const costMedian=[...renderCosts.slice(-24)].sort((a,b)=>a-b)[11]||0;
 if(slowFrames>10&&pixelScale>.7&&costMedian<7){pixelScale=Math.max(.7,Math.round((pixelScale-.1)*100)/100);applyResolution();slowFrames=0;fastFrames=0;}
 else if(fastFrames>75&&pixelScale<1){pixelScale=Math.min(1,Math.round((pixelScale+.05)*100)/100);applyResolution();slowFrames=0;fastFrames=0;}
 qualityClock=0;
}
function tick(now){if(dead)return;const elapsed=(now-last)/1000,dt=Math.min(.05,elapsed);last=now;const reading=document.querySelector('#reader')?.open;if(!reading){const travel=direction()*dt*4/C.duration+wheel*dt;const rate=flightView?flightSpeed(exponent,keys.has('Shift')):1;exponent=experience?experience.step(exponent,direction(),dt).position:Math.max(minPosition,Math.min(maxPosition,exponent+travel*rate));if(!motionPaused&&!manualTime)worldTime+=dt;}const movingNow=direction()!==0||wheel!==0||pointers.size>0||experience?.moving();if(wasMoving&&!movingNow)settlePending=true;wasMoving=movingNow;wheel*=Math.exp(-dt*15);if(Math.abs(wheel)<.0001)wheel=0;yaw*=Math.exp(-dt*3);pitch*=Math.exp(-dt*3);const started=performance.now();draw();lastRenderCost=performance.now()-started;frameDeltas.push(elapsed*1000);renderCosts.push(lastRenderCost);if(frameDeltas.length>300)frameDeltas.shift();if(renderCosts.length>300)renderCosts.shift();adaptResolution(elapsed*1000);requestAnimationFrame(tick);}

window.bde={stats(){const d=frameDeltas;if(!d.length)return{fps:0,ms:0,p95:0,calls:0,triangles:0,textures:0,geometries:0,scale:renderer.getPixelRatio(),resolution:pixelScale,position:exponent,coordinate:-exponent*1.5,boost:keys.has('Shift'),stage:stage(exponent)};const tail=[...d.slice(-30)].sort((a,b)=>a-b),wide=[...d.slice(-120)].sort((a,b)=>a-b),ms=tail[Math.floor(tail.length*.5)],p95=wide[Math.min(wide.length-1,Math.floor(wide.length*.95))];return{fps:1000/ms,ms,p95,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,scale:renderer.getPixelRatio(),resolution:pixelScale,position:exponent,coordinate:-exponent*1.5,boost:keys.has('Shift'),stage:stage(exponent)};},setPosition(e){stop();experience?.seek();exponent=Math.max(minPosition,Math.min(maxPosition,e));yaw=0;pitch=0;settlePending=true;draw();},snapshot(){return {recollection:extension?.audit(),pixelRatio:renderer.getPixelRatio(),renderSize:[renderer.domElement.width,renderer.domElement.height],motionTime:worldTime,motionPaused,textureStats:extension?.textureStats(),sourceReady:extension?.ready(),sourceExpected:extension?.expectedTextures,motionCount:extension?.motionCount,motions:extension?.snapshot(),frameDeltas:[...frameDeltas],renderCosts:[...renderCosts],fog:[scene.fog.near,scene.fog.far],disclosureDepth:disclosureDepth(exponent),visibleByScope:(()=>{const counts={};scene.traverse(o=>{if(o.geometry&&o.visible){const key=o.userData.scope||o.material?.userData.scope||'other';counts[key]=(counts[key]||0)+1;}});return counts;})(),visibleObjects:scene.children.filter(o=>o.visible&&o.geometry).length,exponent,coordinate:-exponent*1.5,world:isWorld,depthMode:renderer.capabilities.logarithmicDepthBuffer?'logarithmic':'linear',readableCenters:extension?.readables.map(o=>{const a=o.geometry.attributes.position,v=new THREE.Vector3().fromBufferAttribute(a,12*45+22);o.localToWorld(v);v.project(camera);return {record:o.userData.record,visible:o.visible,clipped:(o.material.clippingPlanes||[]).some(p=>p.distanceToPoint(new THREE.Vector3().fromBufferAttribute(a,12*45+22).applyMatrix4(o.matrixWorld))<0),x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2,z:v.z};}),stage:isWorld?stage(exponent):stageAt(exponent),states:isWorld?states:undefined,wheel,geometryCache:cacheSizes(),camera:camera.position.toArray(),rotation:camera.rotation.toArray(),rimError,opacities:materials.map(m=>m.opacity),samples:samples.map(({points,...s})=>({...s,start:points[0],end:points.at(-1)})),bundleEnds,tearTies,displacementSamples,projectionSamples:projectionSamples.map(s=>({...s,target:projectSection(s.index,s.u,s.plane,exponent)})),sectionCenters:C.sections.map(t=>sectionPoint(t,.5)),ribbonCenters:C.sections.map((_,i)=>ribbonPoint(i,.5,.5,exponent)),geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}};
on(window,'pagehide',()=>{dead=true;stop();experience?.dispose();events.abort();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());extension?.dispose();sun.shadow.map?.dispose();renderer.dispose();});
window.world=window.bde;
if(experience)window.grayboxExperience={snapshot:()=>experience.snapshot()};
window.world.resetPerformance=()=>{frameDeltas=[];renderCosts=[];};
Object.defineProperties(window.world,{position:{get:()=>exponent},time:{get:()=>worldTime}});
if(flightView)Object.defineProperty(window.world,'boosting',{get:()=>keys.has('Shift')&&!!direction()});
window.world.setTime=t=>{worldTime=t;manualTime=true;draw();};
window.world.freezeMotion=v=>{motionPaused=!!v;manualTime=false;};
const reader=document.querySelector('#reader');let readingIndex=0;
function openRecord(index){if(d082)return;stop();readingIndex=(index+records.length)%records.length;const n=records[readingIndex];reader.querySelector('h2').textContent=n.title;reader.querySelector('[data-body]').textContent=n.body;reader.querySelector('[data-credit]').textContent=n.creator+' · '+n.kind;reader.querySelector('[data-provenance]').textContent=n.provenance;reader.querySelector('[data-rights]').textContent=n.rights;reader.querySelector('img').src=n.image;reader.querySelector('[data-original]').href=n.image;reader.querySelector('[data-source]').href=n.source;reader.querySelector('[data-count]').textContent=`${storyOrder.indexOf(n.id)+1} / ${storyOrder.length}`;if(!reader.open)reader.showModal();}
if(reader&&!d082){const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();on(canvas,'click',e=>{pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(extension.readables);const hit=hits.find(h=>{if(!h.object.visible||(h.object.material.clippingPlanes||[]).some(p=>p.distanceToPoint(h.point)<0))return false;const uv=h.uv;if(!uv)return true;if(h.object.userData.liquid)return 1-((uv.x-.48)/.55)**2-((uv.y-.52)/.55)**2>.015;if(h.object.userData.fragment){const lo=.02+.12*uv.y+.07*Math.sin(uv.y*Math.PI),hi=.96-.09*(1-uv.y)**2,bottom=.02+.08*(1-uv.x)**2,top=.98-.12*uv.x*uv.x;return uv.x>lo&&uv.x<hi&&uv.y>bottom&&uv.y<top;}return true;});if(hit){const blockers=[];scene.traverse(o=>{if(o.isMesh&&o.visible&&!extension.readables.includes(o)&&!o.material.transparent)blockers.push(o);});const blocked=raycaster.intersectObjects(blockers).find(h=>!(h.object.material.clippingPlanes||[]).some(p=>p.distanceToPoint(h.point)<0));if(blocked&&blocked.distance<hit.distance-.0001*Math.max(1,hit.distance))return;}if(hit)openRecord(hit.object.userData.record);});
 on(reader.querySelector('[data-close]'),'click',()=>{stop();reader.close();last=performance.now();});on(reader,'cancel',stop);on(reader,'close',()=>{last=performance.now();});for(const direction of [-1,1])on(reader.querySelector(direction<0?'[data-previous]':'[data-next]'),'click',()=>{const current=storyOrder.indexOf(records[readingIndex].id),next=storyOrder[(current+direction+storyOrder.length)%storyOrder.length];openRecord(records.findIndex(r=>r.id===next));});
 window.world.openRecord=openRecord;
}
on(document.querySelector('#motion'),'click',()=>{motionPaused=!motionPaused;manualTime=false;document.querySelector('#motion').textContent=motionPaused?'继续运动':'暂停运动';});
await installV2({THREE,scene,camera,renderer,getExponent:()=>exponent,getTime:()=>worldTime});
if(new URLSearchParams(location.search).get('ui')==='0')document.body.classList.add('clean');resize();requestAnimationFrame(tick);
