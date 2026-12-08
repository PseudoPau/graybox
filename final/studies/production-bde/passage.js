import * as THREE from '../../../exhibition/vendor/three.module.js';
import {space as C,hostPoint,hostEnd,vaultPoint,occupied,sectionPoint,ribbonPoint,attachment,projectSection,cameraAt,stageAt,seamCenter,seamHalfWidth,seeded,smooth} from './space-model.js';
const canvas=document.querySelector('canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1,.0002,85);
const ambient=new THREE.HemisphereLight(0xfff5df,0x6c7b66,.95);scene.add(ambient);
const sun=new THREE.DirectionalLight(0xfff0cf,3.4);sun.position.set(-3,6,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-5,near:.1,far:30});sun.shadow.bias=-.0008;scene.add(sun);
const frontFill=new THREE.DirectionalLight(0xe8ebd8,1.4);frontFill.position.set(.1,.1,4);scene.add(frontFill);
const back=new THREE.DirectionalLight(0xa6c0ab,1.5);back.position.set(1,-.1,-4);scene.add(back);
const materials=[],geometries=[],strokes=new Map(),dynamic=[],movingStrokes=new Map();
function movingLine(fn,count,m){if(!movingStrokes.has(m))movingStrokes.set(m,[]);movingStrokes.get(m).push({fn,count});}
function material(color,grain=true){const m=new THREE.MeshStandardMaterial({color,roughness:.94,side:THREE.DoubleSide,vertexColors:grain});materials.push(m);return m;}
const black=material(0x080a09,false),stone=material(0xb4b8a4,false),chalk=material(0xd5d0b7),olive=material(0x788b79),cut=material(0xb3a27c),deep=material(0x566b5e),pigment=material(0xb6c5b0);
function ink(color){const m=new THREE.LineBasicMaterial({color});materials.push(m);return m;}
const graphite=ink(0x3c554c),pencil=ink(0x778c79),ochre=ink(0x9b6649),pale=ink(0xbdc3a8);
function line(points,m=graphite){if(!strokes.has(m))strokes.set(m,[]);const a=strokes.get(m);for(let i=1;i<points.length;i++)a.push(...points[i-1],...points[i]);}
function mesh(nu,nv,point,mat,mask=null,moving=false){const positions=[],indices=[],colors=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){positions.push(...point(i/nu,j/nv,0));const a=.91+.035*Math.sin(i*2.19+j*.72)*Math.sin(i*.29-j*1.7)+.015*Math.sin(i*.08+j*.13);colors.push(a,a*.99,a*.96);}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){if(mask&&!mask((i+.5)/nu,(j+.5)/nv))continue;const a=j*(nu+1)+i,b=a+1,c=a+nu+1;indices.push(a,c,b,b,c,c+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();geometries.push(g);
 const o=new THREE.Mesh(g,mat);o.receiveShadow=false;scene.add(o);if(moving)dynamic.push({g,nu,nv,point});return o;
}
function box(data,mat=stone){const [x,y,z,w,h,d,roll=0]=data,g=new THREE.BoxGeometry(w,h,d);geometries.push(g);const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);o.rotation.z=roll;o.castShadow=true;o.receiveShadow=true;scene.add(o);return o;}
// B: a continuous bearing bay, with cropped near members and two deep spans.
for(const b of C.bearings)box(b);
for(const [x,z,w] of [[-2.9,5.3,1.7],[.8,1.7,1.2],[-1.6,-2.5,2.6]]){
 box([x,-.91,z,w,.09,1.8,.06],stone);line([[x-w/2,-.858,z-.9],[x+w/2,-.858,z-.9]],graphite);
}
line([[-4,4,6],[-4,4,-2],[3.5,4,-2]],graphite);
const fronts=new Map(),hosts=new Map(),nu=110,nv=64;
for(const side of [-1,1]){
 const o=mesh(32,nv+2,(u,q)=>{const row=Math.round(q*(nv+2)),v=row===0?-.85:row===nv+2?3.95:-.74+1.48*(row-1)/nv;const edge=seamCenter(v)+side*seamHalfWidth(v);return [edge+(-1.55+side*2.4-edge)*u,v,0];},black);o.castShadow=true;fronts.set(side,o);
}
box([-3.95,1.55,-.10,.02,4.8,.20],black);box([.85,1.55,-.10,.02,4.8,.20],black);box([-1.55,3.95,-.10,4.8,.02,.20],black);box([-1.55,-.85,-.10,4.8,.02,.20],black);
box([-2.9,-.76,.04,.23,.32,.56],stone);box([.26,-.76,.03,.17,.32,.56],stone);
// D: unequal layered walls, a perforated vault and an attached lower basin.
const samples=[],layerM=[chalk,olive,cut,deep];
for(const side of [-1,1])for(let l=0;l<4;l++){
 const o=mesh(nu,nv,(u,q)=>{const v=-.74+1.48*q;return hostPoint(side,l,u*hostEnd(side,l,v),v);},layerM[l]);if(l===0)hosts.set(side,o);
 for(const v of [-.64,-.41,-.16,.24,.48,.67]){
  const end=hostEnd(side,l,v);line(Array.from({length:150},(_,i)=>hostPoint(side,l,end*i/149,v)),l===0?graphite:pencil);
 }
 // Fine etched strands stay on the actual host and vary with its local span.
 for(const v of C.materialSamples){const end=hostEnd(side,l,v);line(Array.from({length:90},(_,j)=>hostPoint(side,l,end*j/89,v)),pale);}
 if(l<3)for(const t of [.13,.32,.49,.73,.96])for(const v of [-.56,.19,.58]){const a=attachment(side,l,t,v);samples.push(a);line(a.points,ochre);}
}
for(const upper of [false,true]){
 const start=.035,end=upper?.95:1.72;
 mesh(150,90,(a,u)=>vaultPoint(start+a*(end-start),u,upper),upper?chalk:olive,(a,u)=>occupied(start+a*(end-start),u,upper));
 // A second skin gives holes and folds real thickness and parallax.
 mesh(150,90,(a,u)=>{const p=vaultPoint(start+a*(end-start),u,upper);return [p[0],p[1]+(upper?.004:-.005),p[2]];},upper?cut:deep,(a,u)=>occupied(start+a*(end-start),u,upper));
 for(const h of C.holes){const u=upper?h.u:1-h.u,rt=h.rt*(upper?1:.8);line(Array.from({length:81},(_,i)=>{const a=i/80*Math.PI*2;return vaultPoint(h.t+rt*Math.cos(a),u+h.ru*Math.sin(a),upper);}),graphite);}
 for(const t of [.10,.21,.35,.52,.73,.92,1.18,1.49])if(t<end)line(Array.from({length:101},(_,i)=>vaultPoint(t,i/100,upper)),pencil);
 for(const u of [.07,.18,.43,.79,.94])line(Array.from({length:151},(_,i)=>vaultPoint(start+(end-start)*i/150,u,upper)),pale);
}
// The prominent bundle is attached between the basin and vault, not floating.
const bundleEnds=[];
for(let i=0;i<44;i++){
 const t=.34+i/43*.055,a=vaultPoint(t,.16+i*.0013,false),b=vaultPoint(t+.025,.25+i*.0012,true);
 const pts=Array.from({length:49},(_,j)=>{if(!j)return a;if(j===48)return b;const q=j/48;return a.map((x,k)=>x+(b[k]-x)*q+(k===0?Math.hypot(...b.map((x,k)=>x-a[k]))*.12*4*q*(1-q):0));});
 line(pts,i%7===0?ochre:pale);bundleEnds.push({a,b,start:pts[0],end:pts.at(-1)});
 if(i%7===0){const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),40,.0014,4,false);geometries.push(g);scene.add(new THREE.Mesh(g,chalk));}
}
// D→E climax: selected measured skins contract geometrically onto their own
// three central sections. Those central samples are invariant during travel.
for(let k=0;k<3;k++){
 mesh(14,120,(q,u,e)=>ribbonPoint(k,q,u,e),k===1?cut:chalk,null,true);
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
 for(const [lo,hi] of [[.08,.16],[.82,.90]])if(plane>0)mesh(6,80,(a,b,e)=>{const u=lo+(hi-lo)*b,p=projectSection(k,u,plane-1,e),q=projectSection(k,u,plane,e);return p.map((x,i)=>x+(q[i]-x)*a);},(plane+k)%2?pigment:cut,null,true);
}
// Correspondence strips join identical u samples between the three measured
// sections. They create depth and crossing directions, not a decorative net.
for(let plane=0;plane<3;plane++)for(let k=0;k<2;k++){
 for(const u of [.06,.19,.38,.62,.86,.97])movingLine((q,e)=>{const a=projectSection(k,u,plane,e),b=projectSection(k+1,u,plane,e);return a.map((x,i)=>x+(b[i]-x)*q);},1,plane===1?graphite:pencil);
 if(plane===1)for(const [lo,hi] of [[.24,.32],[.64,.69]])mesh(14,55,(q,v,e)=>{const u=lo+(hi-lo)*v,a=projectSection(k,u,plane,e),b=projectSection(k+1,u,plane,e);return a.map((x,i)=>x+(b[i]-x)*q);},k?pigment:chalk,null,true);
}
for(const [m,p] of strokes){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geometries.push(g);scene.add(new THREE.LineSegments(g,m));}
for(const [m,lines] of movingStrokes){
 const size=lines.reduce((n,l)=>n+l.count*6,0),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(size),3));geometries.push(g);scene.add(new THREE.LineSegments(g,m));dynamic.push({g,lines});
}
let rimError=0;for(const side of [-1,1]){const a=fronts.get(side).geometry.attributes.position.array,b=hosts.get(side).geometry.attributes.position.array;for(let j=0;j<=nv;j++)for(let k=0;k<3;k++)rimError=Math.max(rimError,Math.abs(a[(j+1)*33*3+k]-b[j*(nu+1)*3+k]));}
let exponent=0,wheel=0,yaw=0,pitch=0,last=performance.now(),dead=false,lastGeometry=-1;
const keys=new Set(),pointers=new Map(),events=new AbortController(),on=(o,e,f,opt={})=>o.addEventListener(e,f,{...opt,signal:events.signal});
const range=document.querySelector('#position'),readout=document.querySelector('#readout');
function stop(){keys.clear();pointers.clear();wheel=0;}
function draw(){
 camera.position.fromArray(cameraAt(exponent));camera.rotation.set(pitch,yaw,0,'YXZ');
 if(exponent!==lastGeometry){for(const {g,nu,nv,point,lines} of dynamic){const p=g.attributes.position;if(lines){let n=0;for(const {fn,count} of lines)for(let i=1;i<=count;i++){p.setXYZ(n++,...fn((i-1)/count,exponent));p.setXYZ(n++,...fn(i/count,exponent));}}else{for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)p.setXYZ(j*(nu+1)+i,...point(i/nu,j/nv,exponent));g.computeVertexNormals();}p.needsUpdate=true;g.computeBoundingSphere();}lastGeometry=exponent;}
 const deepState=smooth((exponent-.85)/.6)*(1-smooth((exponent-2.8)/.7));
 renderer.setClearColor(new THREE.Color(0xe9e5d7).lerp(new THREE.Color(0xb1b8a5),deepState*.7));ambient.intensity=1.15-deepState*.12;back.intensity=1.3+deepState*.8;
 renderer.render(scene,camera);range.value=exponent;readout.textContent=`${stageAt(exponent)} · ${exponent.toFixed(3)}`;
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);draw();}
function direction(){return Math.sign((keys.has('w')||keys.has('ArrowUp')?1:0)-(keys.has('s')||keys.has('ArrowDown')?1:0)+[...pointers.values()].reduce((a,b)=>a+b,0));}
on(window,'resize',resize);on(window,'blur',stop);on(document,'visibilitychange',()=>{if(document.hidden)stop();});
on(window,'keydown',e=>{if(e.target.matches('input,textarea,[contenteditable="true"]'))return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(['w','s','ArrowUp','ArrowDown'].includes(k)){e.preventDefault();if(!e.repeat)keys.add(k);}if(k==='h')document.body.classList.toggle('clean');if(k==='Escape')stop();});
on(window,'keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
on(canvas,'wheel',e=>{e.preventDefault();wheel=Math.max(-.8,Math.min(.8,wheel+e.deltaY*.001));},{passive:false});
on(canvas,'pointermove',e=>{if(e.pointerType==='touch')return;yaw=-(e.clientX/innerWidth-.5)*.12;pitch=-(e.clientY/innerHeight-.5)*.10;});
for(const b of document.querySelectorAll('[data-direction]')){on(b,'pointerdown',e=>{b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,+b.dataset.direction);});for(const k of ['pointerup','pointercancel','lostpointercapture'])on(b,k,e=>pointers.delete(e.pointerId));}
on(document.querySelector('#stop'),'click',stop);on(range,'input',()=>{stop();exponent=+range.value;yaw=0;pitch=0;draw();});
function tick(now){if(dead)return;const dt=Math.min(.05,(now-last)/1000);last=now;exponent=Math.max(0,Math.min(4,exponent+direction()*dt*4/C.duration+wheel*dt));wheel*=Math.exp(-dt*15);if(Math.abs(wheel)<.0001)wheel=0;yaw*=Math.exp(-dt*3);pitch*=Math.exp(-dt*3);draw();requestAnimationFrame(tick);}
window.bde={setPosition(e){stop();exponent=Math.max(0,Math.min(4,e));yaw=0;pitch=0;draw();},snapshot(){return {exponent,camera:camera.position.toArray(),rotation:camera.rotation.toArray(),rimError,opacities:materials.map(m=>m.opacity),samples:samples.map(({points,...s})=>({...s,start:points[0],end:points.at(-1)})),bundleEnds,projectionSamples:projectionSamples.map(s=>({...s,target:projectSection(s.index,s.u,s.plane,exponent)})),sectionCenters:C.sections.map(t=>sectionPoint(t,.5)),ribbonCenters:C.sections.map((_,i)=>ribbonPoint(i,.5,.5,exponent)),geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}};
on(window,'pagehide',()=>{dead=true;stop();events.abort();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());sun.shadow.map?.dispose();renderer.dispose();});
if(new URLSearchParams(location.search).get('ui')==='0')document.body.classList.add('clean');resize();requestAnimationFrame(tick);
