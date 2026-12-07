import * as THREE from '../../../exhibition/vendor/three.module.js';
import {materialSurface,peeledSurface} from '../relational-phase-a/construction-data.js';

// Phase B candidate only. Reuses Phase A's actual surface functions; the
// shell gap/trim are authored study choices, not an approved physical model.
export function sheetPoint(u,v,layer=0){
  const p=materialSurface(u,v),lift=peeledSurface(u,v)[1]-p[1];
  return [p[0],p[1]+(layer?2.3+.55*lift:0),p[2]];
}
const canvas=document.querySelector('canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0xe8e5d9);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(58,1,.035,110);
scene.add(new THREE.HemisphereLight(0xfff9e9,0x738275,2.1));
const sun=new THREE.DirectionalLight(0xffefd5,2.3);sun.position.set(-5,9,-2);scene.add(sun);
const materials=[0xc5bd9e,0x718779].map(color=>new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.96}));
const lineM=new THREE.LineBasicMaterial({color:0x53675c}),relationM=new THREE.LineBasicMaterial({color:0xa26c47}),fineM=new THREE.LineBasicMaterial({color:0x9ca793});
function line(points,material=lineM){const g=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));const mesh=new THREE.Line(g,material);scene.add(mesh);return mesh;}
const sheetMeshes=[];
function occupied(u,v,layer){return v<(layer?8.3:9.6)+.58*u || (u< -2.65&&v<14.7);}
for(let layer=0;layer<2;layer++){
  const positions=[],indices=[],nu=96,nv=190;
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)positions.push(...sheetPoint(-4+8*i/nu,1+17*j/nv,layer));
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
    const u=-4+8*(i+.5)/nu,v=1+17*(j+.5)/nv;if(!occupied(u,v,layer))continue;
    const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;indices.push(a,c,b,b,c,d);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,materials[layer]);sheetMeshes.push(mesh);scene.add(mesh);
  // Actual sections of the exact same function continue past the authored
  // material boundary. They are geometric extrapolations, not hidden matter.
  for(let v=2;v<=18;v+=.75)line(Array.from({length:97},(_,i)=>sheetPoint(-4+8*i/96,v,layer)),v>10?lineM:fineM);
  for(const u of [-3.3,-1.8,.65,2.2,3.4])line(Array.from({length:200},(_,i)=>sheetPoint(u,1+17*i/199,layer)),fineM);
}
const samples=[];
for(const v of [3.2,5.8,8.4,11,13.6,16.2])for(const u of [-2.9,-.9,1.45,3.1]){
  const a=sheetPoint(u,v,0),b=sheetPoint(u,v,1),gap=b[1]-a[1];
  // Bow is derived from the same local gap; t=0/1 are exact sheet points.
  const points=Array.from({length:37},(_,i)=>{if(i===0)return [...a];if(i===36)return [...b];const t=i/36;return [u+.17*gap*Math.sin(Math.PI*t),a[1]+gap*t,v+.12*gap*Math.sin(Math.PI*t)];});
  line(points,relationM);samples.push({id:`${u}/${v}`,u,v,a,b,start:points[0],end:points.at(-1)});
  const r=.032;for(const p of [a,b]){
    line([[p[0]-r,p[1],p[2]],[p[0]+r,p[1],p[2]]],relationM);
    line([[p[0],p[1]-r,p[2]],[p[0],p[1]+r,p[2]]],relationM);
  }
}
// A few finer attached fibers are local to the material overlap, not a
// uniform cloud. Every endpoint is still sampled on the two host surfaces.
for(let i=0;i<31;i++){
  const u=-3.4+6.8*i/30,v=5.1+.38*Math.sin(i*1.7),a=sheetPoint(u,v,0),b=sheetPoint(u,v,1);
  line(Array.from({length:24},(_,j)=>{if(j===0)return [...a];if(j===23)return [...b];const t=j/23;return [u+.08*Math.sin(t*Math.PI),a[1]+(b[1]-a[1])*t,v+.08*Math.sin(t*Math.PI)];}),fineM);
}
let position=0,direction=0,wheel=0,yaw=0,pitch=0,last=performance.now(),disposed=false;
const slider=document.querySelector('#position'),readout=document.querySelector('#readout');
function render(){
  camera.position.set(.35,1.55,2.2+position*12.2);
  camera.lookAt(.35+yaw,1.45+pitch,camera.position.z+4);
  renderer.render(scene,camera);slider.value=position;
  readout.textContent=`${position<.36?'D / 内部':position<.7?'D + E / 共存':'E / 关系为主'}  ·  z=${camera.position.z.toFixed(2)}  ·  实体不透明度 1.00`;
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);render();}
const events=new AbortController(),on=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal:events.signal});
on(window,'resize',resize);
on(window,'keydown',e=>{if(e.target===slider)return;if(['w','W','ArrowUp','s','S','ArrowDown','h','H'].includes(e.key))e.preventDefault();if(['w','W','ArrowUp'].includes(e.key))direction=1;if(['s','S','ArrowDown'].includes(e.key))direction=-1;if(e.key.toLowerCase()==='h')document.body.classList.toggle('clean');});
on(window,'keyup',e=>{if(['w','W','ArrowUp','s','S','ArrowDown'].includes(e.key))direction=0;});
on(window,'blur',()=>{direction=0;wheel=0;});
on(window,'wheel',e=>{e.preventDefault();wheel=Math.max(-.03,Math.min(.03,e.deltaY*.00008));},{passive:false});
on(canvas,'pointermove',e=>{yaw=(e.clientX/innerWidth-.5)*.22;pitch=-(e.clientY/innerHeight-.5)*.15;});
for(const b of document.querySelectorAll('[data-direction]')){
  on(b,'pointerdown',e=>{b.setPointerCapture(e.pointerId);direction=Number(b.dataset.direction);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(b,event,()=>direction=0);
}
on(document.querySelector('#stop'),'click',()=>{direction=0;wheel=0;});
on(slider,'input',()=>{position=Number(slider.value);direction=0;wheel=0;render();});
function tick(now){if(disposed)return;const dt=Math.min(.05,(now-last)/1000);last=now;position=Math.max(0,Math.min(1,position+direction*dt/15+wheel));wheel*=Math.exp(-dt*18);yaw*=Math.exp(-dt*3);pitch*=Math.exp(-dt*3);render();requestAnimationFrame(tick);}
window.deStudy={
  setPosition(value){position=Math.max(0,Math.min(1,value));direction=0;wheel=0;yaw=0;pitch=0;render();},
  snapshot(){return {position,camera:camera.position.toArray(),samples,opacities:materials.map(m=>m.opacity),triangles:sheetMeshes.map(m=>m.geometry.index.count/3),drawCalls:renderer.info.render.calls};},
};
on(window,'pagehide',()=>{disposed=true;events.abort();scene.traverse(o=>{o.geometry?.dispose();});for(const m of [...materials,lineM,relationM,fineM])m.dispose();renderer.dispose();});
if(new URLSearchParams(location.search).get('ui')==='0')document.body.classList.add('clean');
resize();requestAnimationFrame(tick);
