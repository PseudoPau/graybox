import * as THREE from '../../../exhibition/vendor/three.module.js';
import {space as C,hostPoint,hostEnd,vaultPoint,sectionPoint,ribbonPoint,attachment,projectSection,cameraAt,stageAt,seeded,smooth,material as M,leafPoint,lipPoint,bandPoint,bandEnd,projectRest,projectPoint,restSectionPoint,skinPoint,cacheSizes} from './material-model.js';
import {score,worldCamera,stage,states,narrative} from './world-model.js';
import {extendWorld} from './world-scene.js';
const isWorld=location.pathname.endsWith('world.html'),minPosition=isWorld?score.min:0,maxPosition=isWorld?score.max:4;
const canvas=document.querySelector('canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,logarithmicDepthBuffer:!new URLSearchParams(location.search).has('linear-depth')});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1,.0002,isWorld?70000:85);
const ambient=new THREE.HemisphereLight(0xfff5df,0x6c7b66,.95);scene.add(ambient);
const sun=new THREE.DirectionalLight(0xfff0cf,3.4);sun.position.set(-3,6,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-5,near:.1,far:30});sun.shadow.bias=-.0008;scene.add(sun);
const frontFill=new THREE.DirectionalLight(0xe8ebd8,1.4);frontFill.position.set(.1,.1,4);scene.add(frontFill);
const back=new THREE.DirectionalLight(0xa6c0ab,1.5);back.position.set(1,-.1,-4);scene.add(back);
const materials=[],geometries=[],strokes=new Map(),dynamic=[],movingStrokes=new Map();
function movingLine(fn,count,m){if(!movingStrokes.has(m))movingStrokes.set(m,[]);movingStrokes.get(m).push({fn,count});}
function material(color,grain=true){const m=new THREE.MeshStandardMaterial({color,roughness:.94,side:THREE.DoubleSide,vertexColors:grain});materials.push(m);return m;}
const black=material(0x080a09,false),stone=material(0xb4b8a4,false),chalk=material(0xd5d0b7),olive=material(0x788b79),cut=material(0xb3a27c),deep=material(0x566b5e),pigment=material(0xb6c5b0);
for(const [m,density,depth] of [[chalk,97,.16],[olive,132,.13],[cut,63,.11],[deep,149,.20]]){
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 materialUV;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nmaterialUV=uv;');
  shader.fragmentShader='varying vec2 materialUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float strand=abs(fract(materialUV.y*${density.toFixed(1)}+materialUV.x*.13)-.5)*2.;
   float bundle=pow(1.-strand,18.);diffuseColor.rgb*=1.-bundle*${depth.toFixed(2)};`);
 };
 m.customProgramCacheKey=()=>`layer-fiber-${density}`;
}
function ink(color){const m=new THREE.LineBasicMaterial({color});materials.push(m);return m;}
const graphite=ink(0x3c554c),pencil=ink(0x778c79),ochre=ink(0x9b6649),pale=ink(0xbdc3a8);
function line(points,m=graphite){if(!strokes.has(m))strokes.set(m,[]);const a=strokes.get(m);for(let i=1;i<points.length;i++)a.push(...points[i-1],...points[i]);}
function mesh(nu,nv,point,mat,mask=null,moving=false){const positions=[],indices=[],colors=[],uvs=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){positions.push(...point(i/nu,j/nv,0));uvs.push(i/nu,j/nv);const a=.96;colors.push(a,a*.99,a*.96);}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){if(mask&&!mask((i+.5)/nu,(j+.5)/nv))continue;const a=j*(nu+1)+i,b=a+1,c=a+nu+1;indices.push(a,c,b,b,c,c+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();geometries.push(g);
 const o=new THREE.Mesh(g,mat);o.receiveShadow=false;scene.add(o);if(moving){
 if(typeof moving==='object'){
  const target=new Float32Array(positions.length);for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)target.set(point(i/nu,j/nv,4),(j*(nu+1)+i)*3);
  dynamic.push({g,base:new Float32Array(positions),target,morph:moving});
 }else dynamic.push({g,nu,nv,point});
 }return o;
}
function box(data,mat=stone){const [x,y,z,w,h,d,roll=0]=data,g=new THREE.BoxGeometry(w,h,d);geometries.push(g);const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);o.rotation.z=roll;o.castShadow=true;o.receiveShadow=true;scene.add(o);return o;}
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
const extension=isWorld?extendWorld({THREE,scene,mesh,line,box,materials,geometries,palette:{chalk,olive,cut,deep,stone,graphite,pencil,ochre,pale}}):null;
for(const [m,p] of strokes){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geometries.push(g);scene.add(new THREE.LineSegments(g,m));}
for(const [m,lines] of movingStrokes){
 const size=lines.reduce((n,l)=>n+l.count*6,0),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(size),3));geometries.push(g);scene.add(new THREE.LineSegments(g,m));dynamic.push({g,lines});
}
// Check actual float32 free-edge samples against actual host rim buffers.
let rimError=0;for(const side of [-1,1])for(let l=0;l<4;l++){const a=leafMeshes[l].geometry.attributes.position.array,b=hosts.get(`${side}/${l}`).geometry.attributes.position.array;for(let j=0;j<=nv;j++){const i=side<0?j:96-j;for(let k=0;k<3;k++)rimError=Math.max(rimError,Math.abs(a[(48*97+i)*3+k]-b[j*(nu+1)*3+k]));}}
let exponent=0,wheel=0,yaw=0,pitch=0,last=performance.now(),dead=false,lastGeometry=-1;
const keys=new Set(),pointers=new Map(),events=new AbortController(),on=(o,e,f,opt={})=>o.addEventListener(e,f,{...opt,signal:events.signal});
const range=document.querySelector('#position'),readout=document.querySelector('#readout');
function stop(){keys.clear();pointers.clear();wheel=0;}
function draw(){
 camera.position.fromArray(isWorld?worldCamera(exponent):cameraAt(exponent));camera.rotation.set(pitch,yaw,0,'YXZ');
 if(exponent!==lastGeometry){for(const {g,nu,nv,point,lines,base,target,morph} of dynamic){const p=g.attributes.position;if(morph){const a=smooth((exponent-morph.start)/morph.span);for(let i=0;i<base.length;i++)p.array[i]=base[i]+(target[i]-base[i])*a;g.computeVertexNormals();}else if(lines){let n=0;for(const {fn,count} of lines)for(let i=1;i<=count;i++){p.setXYZ(n++,...fn((i-1)/count,exponent));p.setXYZ(n++,...fn(i/count,exponent));}}else{for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)p.setXYZ(j*(nu+1)+i,...point(i/nu,j/nv,exponent));g.computeVertexNormals();}p.needsUpdate=true;g.computeBoundingSphere();}lastGeometry=exponent;}
 const deepState=smooth((exponent-.85)/.6)*(1-smooth((exponent-2.8)/.7));
 renderer.setClearColor(new THREE.Color(0xe9e5d7).lerp(new THREE.Color(0xb1b8a5),deepState*.7));ambient.intensity=1.15-deepState*.12;back.intensity=1.3+deepState*.8;
 renderer.render(scene,camera);range.value=exponent;readout.textContent=isWorld?`${stage(exponent)} · ${(-exponent*1.5).toFixed(2)}`:`${stageAt(exponent)} · ${exponent.toFixed(3)}`;
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);draw();}
function direction(){if(document.querySelector('#reader')?.open)return 0;return Math.sign((keys.has('w')||keys.has('ArrowUp')?1:0)-(keys.has('s')||keys.has('ArrowDown')?1:0)+[...pointers.values()].reduce((a,b)=>a+b,0));}
on(window,'resize',resize);on(window,'blur',stop);on(document,'visibilitychange',()=>{if(document.hidden)stop();});
on(window,'keydown',e=>{if(e.target.matches('input,textarea,[contenteditable="true"]'))return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(['w','s','ArrowUp','ArrowDown'].includes(k)){e.preventDefault();if(!e.repeat)keys.add(k);}if(k==='h')document.body.classList.toggle('clean');if(k==='Escape')stop();});
on(window,'keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
on(canvas,'wheel',e=>{e.preventDefault();wheel=Math.max(-.8,Math.min(.8,wheel+e.deltaY*.001));},{passive:false});
on(canvas,'pointermove',e=>{if(e.pointerType==='touch')return;yaw=-(e.clientX/innerWidth-.5)*.12;pitch=-(e.clientY/innerHeight-.5)*.10;});
for(const b of document.querySelectorAll('[data-direction]')){on(b,'pointerdown',e=>{b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,+b.dataset.direction);});for(const k of ['pointerup','pointercancel','lostpointercapture'])on(b,k,e=>pointers.delete(e.pointerId));}
on(document.querySelector('#stop'),'click',stop);on(range,'input',()=>{stop();exponent=+range.value;yaw=0;pitch=0;draw();});
function tick(now){if(dead)return;const dt=Math.min(.05,(now-last)/1000);last=now;exponent=Math.max(minPosition,Math.min(maxPosition,exponent+direction()*dt*4/C.duration+wheel*dt));wheel*=Math.exp(-dt*15);if(Math.abs(wheel)<.0001)wheel=0;yaw*=Math.exp(-dt*3);pitch*=Math.exp(-dt*3);draw();requestAnimationFrame(tick);}
window.bde={setPosition(e){stop();exponent=Math.max(minPosition,Math.min(maxPosition,e));yaw=0;pitch=0;draw();},snapshot(){return {exponent,coordinate:-exponent*1.5,world:isWorld,depthMode:renderer.capabilities.logarithmicDepthBuffer?'logarithmic':'linear',readableCenters:extension?.readables.map(o=>{const a=o.geometry.attributes.position,v=new THREE.Vector3().fromBufferAttribute(a,10*49+24).project(camera);return {x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2,z:v.z};}),stage:isWorld?stage(exponent):stageAt(exponent),states:isWorld?states:undefined,wheel,geometryCache:cacheSizes(),camera:camera.position.toArray(),rotation:camera.rotation.toArray(),rimError,opacities:materials.map(m=>m.opacity),samples:samples.map(({points,...s})=>({...s,start:points[0],end:points.at(-1)})),bundleEnds,tearTies,displacementSamples,projectionSamples:projectionSamples.map(s=>({...s,target:projectSection(s.index,s.u,s.plane,exponent)})),sectionCenters:C.sections.map(t=>sectionPoint(t,.5)),ribbonCenters:C.sections.map((_,i)=>ribbonPoint(i,.5,.5,exponent)),geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}};
on(window,'pagehide',()=>{dead=true;stop();events.abort();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());extension?.dispose();sun.shadow.map?.dispose();renderer.dispose();});
window.world=window.bde;
const reader=document.querySelector('#reader');
if(isWorld&&reader){
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
 function openRecord(index){stop();const n=narrative[index];reader.querySelector('h2').textContent=n.title;reader.querySelector('p').textContent=n.body+' '+n.kind;reader.querySelector('img').src=n.image;reader.querySelector('a').href=n.source;reader.showModal();}
 on(canvas,'click',e=>{pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(extension.readables);if(hits.length)openRecord(hits[0].object.userData.record);});
 on(reader.querySelector('button'),'click',()=>reader.close());on(reader,'close',()=>{stop();last=performance.now();});
 window.world.openRecord=openRecord;
}
if(new URLSearchParams(location.search).get('ui')==='0')document.body.classList.add('clean');resize();requestAnimationFrame(tick);
