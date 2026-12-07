import * as THREE from '../../../exhibition/vendor/three.module.js';
import {construction as C,sheetPoint,materialEnd,connection,cameraAt,stageAt,seamCenter,seamHalfWidth,seeded,bridgePoint} from './construction.js';
const canvas=document.querySelector('canvas');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setClearColor(0xe6e4d9);
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(49,1,.00045,90);
scene.add(new THREE.HemisphereLight(0xfff9e7,0x566c62,2));
const sun=new THREE.DirectionalLight(0xfff5da,2.7);sun.position.set(-3,4,6);scene.add(sun);
const fill=new THREE.DirectionalLight(0xa9c4b6,1.1);fill.position.set(2,-2,-3);scene.add(fill);
const materials=[],geometries=[];
function surfaceMaterial(color){const m=new THREE.MeshStandardMaterial({color,roughness:.88,metalness:0,side:THREE.DoubleSide});materials.push(m);return m;}
const black=surfaceMaterial(0x080a09),stone=surfaceMaterial(0xa6aa99),warm=surfaceMaterial(0xc9bd9e);
const sheets=C.colors.map(surfaceMaterial);
function ink(color){const m=new THREE.LineBasicMaterial({color});materials.push(m);return m;}
const graphite=ink(0x465e55),faint=ink(0x8a9984),ochre=ink(0x9e6845),dark=ink(0x1e302d);
const strokes=new Map();
function curve(points,material=graphite){if(!strokes.has(material))strokes.set(material,[]);const positions=strokes.get(material);for(let i=1;i<points.length;i++)positions.push(...points[i-1],...points[i]);}
function meshGrid(nu,nv,point,material){const pos=[],indices=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)pos.push(...point(i/nu,j/nv));
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1;indices.push(a,c,b,b,c,c+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();geometries.push(g);
 const o=new THREE.Mesh(g,material);scene.add(o);return o;
}
function box(x,y,z,w,h,d,material,roll=0){const g=new THREE.BoxGeometry(w,h,d);geometries.push(g);const o=new THREE.Mesh(g,material);o.position.set(x,y,z);o.rotation.z=roll;scene.add(o);return o;}
// Broad intact face, finite perimeter thickness and one local open seam.
// Front halves meet outside the short seam; no independent black frame.
const frontMeshes=new Map(),sheetMeshes=new Map();
const [cx,cy,cz]=C.source.center,half=C.source.side/2;
for(const side of [-1,1]){
 const mesh=meshGrid(56,C.crossSteps+2,(u,q)=>{
  const row=Math.round(q*(C.crossSteps+2));
  const y=row===0?cy-half:row===C.crossSteps+2?cy+half:-.74+1.48*(row-1)/C.crossSteps;
  const edge=seamCenter(y)+side*seamHalfWidth(y),outer=cx+side*half;
  return [edge+(outer-edge)*u,y,0];
 },black);frontMeshes.set(side,mesh);
}
box(cx-half,cy,cz,.012,C.source.side,C.source.thickness,black);box(cx+half,cy,cz,.012,C.source.side,C.source.thickness,black);
box(cx,cy+half,cz,C.source.side,.012,C.source.thickness,black);box(cx,cy-half,cz,C.source.side,.012,C.source.thickness,black);
// Bodily-scale bearing construction. Finite edges crop away naturally.
box(-.9,-1.13,-.5,9.4,.32,4.8,stone,.02);
box(-4.3,1,-1.1,.34,5,1.2,stone,-.12);box(2.8,2,-1.5,.16,6,.75,warm,.2);
box(-1.6,4.65,-1,10,.17,1.3,warm,-.08);
box(-2.7,-.79,.1,.16,.24,.48,stone);box(.2,-.79,-.05,.12,.24,.48,stone);
for(const x of [-5,-3.7,1.8,4])curve([[x,-.96,1.6],[x,-.96,-5]],faint);
curve([[-4.3,-.9,-.4],[-4.3,4.8,-.4],[3.4,4.1,-.4]],graphite);
const rng=seeded(C.seed),samples=[];
for(const side of [-1,1])for(let layer=0;layer<4;layer++){
 const sheet=meshGrid(C.surfaceSteps,C.crossSteps,(u,q)=>{const v=-.74+1.48*q;return sheetPoint(side,layer,u*materialEnd(side,layer,v),v);},sheets[layer]);if(layer===0)sheetMeshes.set(side,sheet);
 // Edge trajectories and sampled cross-sections are not switched on by scale.
 for(const v of [-.65,-.48,-.13,.37,.64])curve(Array.from({length:181},(_,i)=>sheetPoint(side,layer,i/150,v)),layer===0?graphite:faint);
 for(const t of [.08,.17,.29,.44,.61,.82,1.04])curve(Array.from({length:61},(_,i)=>sheetPoint(side,layer,t,-.74+1.48*i/60)),t>.65?graphite:faint);
 // Lines on actual surfaces show lamination; density belongs to the host.
 for(let i=0;i<13;i++){const v=-.68+rng()*1.30,end=materialEnd(side,layer,v);curve(Array.from({length:70},(_,j)=>sheetPoint(side,layer,j/69*end,v)),faint);}
 if(layer<3)for(const t of [.19,.43,.68,.94])for(const v of [-.57,.23,.54]){
   const c=connection(side,layer,t,v);samples.push(c);curve(c.points,ochre);
   for(const p of [c.a,c.b]){const r=.0025+.004*t;curve([[p[0]-r,p[1],p[2]],[p[0]+r,p[1],p[2]]],dark);}
 }
}
// Local fibres tie opposing lips. Endpoints belong to the same sheet function.
for(let i=0;i<32;i++){
 const t=.18+.20*rng(),v=.14+.22*rng(),a=sheetPoint(-1,1,t,v),b=sheetPoint(1,1,t+.02,v+.05);
 curve(Array.from({length:33},(_,j)=>{const q=j/32;return a.map((x,k)=>x+(b[k]-x)*q+(k===1?.02*Math.sin(q*Math.PI):0));}),i%5===0?ochre:faint);
}
// The lower membrane and upper peel are attached to the same host lips.
// Their unequal ends preserve a material remnant as sections become primary.
for(const upper of [false,true]){
 const end=upper?.57:.84;
 meshGrid(98,45,(t,u)=>bridgePoint(.055+t*(end-.055),u,upper),upper?sheets[0]:sheets[2]);
 for(const t of [.12,.24,.38,.55,.74,.96,1.16,1.36])curve(Array.from({length:81},(_,i)=>bridgePoint(t,i/80,upper)),t>end?graphite:faint);
 for(const u of [.05,.16,.27,.56,.82,.95])curve(Array.from({length:121},(_,i)=>bridgePoint(.055+i/120*1.28,u,upper)),faint);
}
// Three local sections project to an oblique measurement plane in E.
const projections=[];
for(const t of [.72,.86,1.02]){
 const source=Array.from({length:61},(_,i)=>sheetPoint(-1,1,t,-.62+i/60*1.24));
 const projected=source.map(p=>[p[0]+.22,p[1]-.09,-2.42+.14*p[1]]);
 curve(projected,ochre);for(const i of [0,22,60]){curve([source[i],projected[i]],faint);projections.push({source:source[i],projected:projected[i]});}
}
for(const [material,positions] of strokes){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometries.push(g);scene.add(new THREE.LineSegments(g,material));}
// Compare actual uploaded float32 boundary vertices, not just analytic claims.
let renderedRimMaxError=0;
for(const side of [-1,1]){
 const front=frontMeshes.get(side).geometry.attributes.position.array,inner=sheetMeshes.get(side).geometry.attributes.position.array;
 for(let j=0;j<=C.crossSteps;j++)for(let k=0;k<3;k++)renderedRimMaxError=Math.max(renderedRimMaxError,Math.abs(front[((j+1)*57)*3+k]-inner[(j*(C.surfaceSteps+1))*3+k]));
}
let exponent=0,wheelVelocity=0,yaw=0,pitch=0,last=performance.now(),dead=false;
const keys=new Set(),pointers=new Map(),events=new AbortController(),on=(o,e,f,options={})=>o.addEventListener(e,f,{...options,signal:events.signal});
const readout=document.querySelector('#readout'),range=document.querySelector('#position');
function direction(){return (keys.has('w')||keys.has('ArrowUp')?1:0)-(keys.has('s')||keys.has('ArrowDown')?1:0)+[...pointers.values()].reduce((s,n)=>s+n,0);}
function stop(){keys.clear();pointers.clear();wheelVelocity=0;}
function draw(){camera.position.fromArray(cameraAt(exponent));camera.rotation.set(pitch,yaw,0,'YXZ');renderer.render(scene,camera);range.value=exponent;readout.textContent=`${stageAt(exponent)}  ·  研究指数 ${exponent.toFixed(3)}  ·  W 深入 / S 返回`;}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);draw();}
on(window,'resize',resize);
on(window,'keydown',e=>{if(e.target.matches('input,textarea,[contenteditable="true"]'))return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(['w','s','ArrowUp','ArrowDown'].includes(k)){e.preventDefault();if(!e.repeat)keys.add(k);}if(k==='h')document.body.classList.toggle('clean');if(k==='Escape')stop();});
on(window,'keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
on(window,'blur',stop);on(document,'visibilitychange',()=>{if(document.hidden)stop();});
on(canvas,'wheel',e=>{e.preventDefault();wheelVelocity=Math.max(-.8,Math.min(.8,wheelVelocity+e.deltaY*.001));},{passive:false});
on(canvas,'pointermove',e=>{if(e.pointerType==='touch')return;yaw=-(e.clientX/innerWidth-.5)*.10;pitch=-(e.clientY/innerHeight-.5)*.08;});
for(const b of document.querySelectorAll('[data-direction]')){
 on(b,'pointerdown',e=>{b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,Number(b.dataset.direction));});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(b,ev,e=>pointers.delete(e.pointerId));
}
on(document.querySelector('#stop'),'click',stop);on(range,'input',()=>{stop();exponent=Number(range.value);yaw=0;pitch=0;draw();});
function tick(now){if(dead)return;const dt=Math.min(.05,(now-last)/1000);last=now;exponent=Math.max(0,Math.min(C.maxExponent,exponent+Math.sign(direction())*dt*C.maxExponent/C.duration+wheelVelocity*dt));wheelVelocity*=Math.exp(-dt*15);if(Math.abs(wheelVelocity)<.0001)wheelVelocity=0;yaw*=Math.exp(-dt*3);pitch*=Math.exp(-dt*3);draw();requestAnimationFrame(tick);}
window.p01={setPosition(e){stop();exponent=Math.max(0,Math.min(C.maxExponent,e));yaw=0;pitch=0;draw();},snapshot(){return {exponent,renderedRimMaxError,camera:camera.position.toArray(),rotation:camera.rotation.toArray(),opacities:materials.map(m=>m.opacity),samples:samples.map(({points,...s})=>({...s,start:points[0],end:points.at(-1)})),projections,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures};}};
on(window,'pagehide',()=>{dead=true;stop();events.abort();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();window.p01Disposed=true;});
if(new URLSearchParams(location.search).get('ui')==='0')document.body.classList.add('clean');resize();requestAnimationFrame(tick);
