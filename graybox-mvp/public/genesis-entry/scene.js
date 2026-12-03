import * as THREE from 'three';
import {makeNavigation} from '../genesis-world/navigation.js';
import {weather} from '../genesis-world/model.js';
import {makeObject} from './objects.js';
import {initialCamera} from './model.js';
export function makeScene(canvas,kind){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(58,1,.015,180),target=new THREE.Vector3(),ray=new THREE.Raycaster(),navigation=makeNavigation();
 const ambient=new THREE.HemisphereLight('#d6dfd0','#1b2b31',2),sun=new THREE.DirectionalLight('#f7e8c7',3);sun.position.set(8,9,12);scene.add(ambient,sun);
 const context=new THREE.Group();scene.add(context);for(let i=0;i<8;i++){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.2+i%3*.1),new THREE.MeshBasicMaterial({color:'#839b91',wireframe:true}));m.position.set((i%2?1:-1)*(8+i%3*2),(i%3-1)*4,-i*3);context.add(m);}
 const object=makeObject(kind,scene);let frames=0,currentWorld,currentStudies,returning=null;
 function pose(){return {position:camera.position.toArray(),target:target.toArray()};}
 function restore(p){camera.position.fromArray(p.position);target.fromArray(p.target);camera.lookAt(target);navigation.stop();}restore(initialCamera());
 function rotate(dx,dy){navigation.stop();returning=null;const s=new THREE.Spherical().setFromVector3(target.clone().sub(camera.position));s.theta-=dx/innerHeight*Math.PI*2;s.phi=THREE.MathUtils.clamp(s.phi-dy/innerHeight*Math.PI*2,.02,Math.PI-.02);target.copy(camera.position).add(new THREE.Vector3().setFromSpherical(s));camera.lookAt(target);}
 function wheel(amount,x,y){returning=null;ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);navigation.zoom(amount,null,ray.ray.direction.toArray());}
 function goOutside(){navigation.stop();returning={from:pose(),to:initialCamera(),elapsed:0};}
 function step(dt,direction,paused){if(returning){returning.elapsed+=Math.min(dt,.05);const t=Math.min(1,returning.elapsed/2),p=t*t*(3-2*t);camera.position.fromArray(returning.from.position.map((v,k)=>v+(returning.to.position[k]-v)*p));target.fromArray(returning.from.target.map((v,k)=>v+(returning.to.target[k]-v)*p));if(t===1)returning=null;}
  else{const before=pose(),p=navigation.step(before,dt,direction,kind==='boundary'?4:5);if(object.constrain){const speed=!paused&&direction>0?Math.hypot(...p.position.map((v,k)=>v-before.position[k]))/Math.max(.001,Math.min(dt,.05)):0,result=object.constrain(currentStudies,before.position,p.position,currentWorld.eco.tick,speed);p.target=p.target.map((v,k)=>v+result.position[k]-p.position[k]);p.position=result.position;if(result.blocked)navigation.stop();}camera.position.fromArray(p.position);target.fromArray(p.target);}camera.lookAt(target);
 }
 function update(world,studies){currentWorld=world;currentStudies=studies;const w=weather(world);scene.background=new THREE.Color('#0b1317').lerp(new THREE.Color('#263b40'),w.daylight);ambient.intensity=.6+w.daylight*2;sun.intensity=.2+w.daylight*3;sun.position.set(Math.cos(w.phase*Math.PI*2)*14,Math.sin(w.phase*Math.PI*2)*15,10);object.update(studies,world.eco.tick);}
 function pick(x,y){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);const h=ray.intersectObjects(object.pickables(),false)[0];return h?{...h.object.userData,point:h.point.toArray()}:null;}
 function project(name){const m=object.targets.get(name);if(!m)return null;const p=m.getWorldPosition(new THREE.Vector3()).project(camera);return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2,visible:p.z>=-1&&p.z<=1};}
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}resize();addEventListener('resize',resize);
 return {pose,restore,rotate,wheel,step,update,pick,project,goOutside,select:id=>object.select?.(id),stop:()=>navigation.stop(),render:()=>{frames++;renderer.render(scene,camera);},stats:()=>({frames,fov:camera.fov,phase:object.phase(camera.position.toArray()),object:object.stats(),motion:navigation.stats(),returning:!!returning,source:currentStudies?currentWorld.eco.cells[{boundary:0,aperture:12,fracture:24}[kind]].id:null})};
}
