import * as THREE from 'three';
import {neighbors} from '../genesis-lab/ecology.js';
import {weather,positionOf} from './model.js';
import {smooth} from './recognition.js';
const makeLines=color=>new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color,transparent:true,opacity:0,depthWrite:false}));
function points(mesh,array){mesh.geometry.dispose();mesh.geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(array,3));}
export function surfaceMaterial(material,{instanced=false}={}){
 const state={strength:0,scar:0,wet:0,kind:0};
 material.onBeforeCompile=shader=>{
  shader.uniforms.uReveal={get value(){return state.strength;}};
  shader.uniforms.uSurfaceState={get value(){return new THREE.Vector3(state.scar,state.wet,state.kind);}};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMatterPoint; varying vec3 vMatterState;\n'+(instanced?'attribute vec3 instanceSurfaceState;':'uniform vec3 uSurfaceState;'));
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMatterPoint=position;vMatterState='+(instanced?'instanceSurfaceState':'uSurfaceState')+';');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMatterPoint;varying vec3 vMatterState;uniform float uReveal;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
   float matterBand(vec3 p,float f){float aa=1.0-smoothstep(.15,1.2,length(fwidth(p))*f);return sin(p.x*f+sin(p.z*f*.41))*cos(p.y*f*.83+p.z*f*.57)*aa;}
   float matterGrain(vec3 p){return matterBand(p,137.0)*.42+matterBand(p,517.0)*.28+matterBand(p,1801.0)*.18+matterBand(p,7243.0)*.12;}
   vec3 matterNormal(vec3 pos,vec3 n,float h){vec3 x=dFdx(pos),y=dFdy(pos),a=cross(y,n),b=cross(n,x);float det=dot(x,a);return normalize(abs(det)*n-sign(det)*(dFdx(h)*a+dFdy(h)*b));}
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float grain=matterGrain(vMatterPoint);
   float scars=smoothstep(.86,.99,sin(vMatterPoint.x*23.0+vMatterPoint.y*17.0)*sin(vMatterPoint.z*19.0-vMatterPoint.y*11.0));
   diffuseColor.rgb*=1.0+uReveal*(grain*.28-scars*vMatterState.x*.65);
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
   normal=matterNormal(-vViewPosition,normal,matterGrain(vMatterPoint)*uReveal*.00012*(1.0-vMatterState.y*.55));
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor+matterGrain(vMatterPoint)*uReveal*.18-vMatterState.y*.25,.08,1.0);
  `);
 };
 material.customProgramCacheKey=()=>instanced?'matter-instances-116':'matter-source-116';
 return state;
}
export function makeRecognitionScene(scene,fixture,regions,{quiet=false}={}){
 const root=new THREE.Group();scene.add(root);const regional=makeLines('#b3c3b0'),local=makeLines('#cfcc9a'),rules=makeLines('#8fbdc9');root.add(regional,local,rules);
 const borders=regions.map(region=>{
  const vertices=[],edges=[],seen=new Set();
  for(const f of region.faces){for(const i of f.indices)vertices.push(...region.vertices[i]);for(let j=0;j<3;j++){const edge=[f.indices[j],f.indices[(j+1)%3]].sort((a,b)=>a-b).join(':');if(seen.has(edge))continue;seen.add(edge);edges.push(...region.vertices[f.indices[j]],...region.vertices[f.indices[(j+1)%3]]);}}
  const shell=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(vertices,3)),new THREE.MeshBasicMaterial({color:'#809c94',side:THREE.DoubleSide,transparent:true,opacity:0,depthWrite:false}));
  const line=makeLines('#9eb4a4');points(line,edges);root.add(shell,line);return {region,shell,line};
 });
 let macroEdges=[];
 const sun=new THREE.Mesh(new THREE.SphereGeometry(.7,12,8),new THREE.MeshBasicMaterial({color:'#e4d7a9'})),orbit=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:'#bfc8a0',transparent:true,opacity:0,depthWrite:false}));root.add(sun,orbit);
 const center=fixture.cells.reduce((a,c)=>a.map((v,k)=>v+positionOf(c)[k]/fixture.cells.length),[0,0,0]);let metrics={},last=performance.now(),timeMix=0,ruleMix=0;
 function update(world,view){
  const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;const blend=1-Math.exp(-dt*9);timeMix+=((view.intent==='time'?1:0)-timeMix)*blend;ruleMix+=((view.intent==='rules'?1:0)-ruleMix)*blend;const w=weather(world),v=[],flow=[],active=[];
  const macro=[],visited=new Set();macroEdges=[];
  for(let start=0;start<fixture.cells.length;start++){if(visited.has(start)||!world.eco.cells[start].alive)continue;const queue=[start];visited.add(start);
   while(queue.length){const i=queue.shift();for(const j of neighbors(fixture,i))if(world.eco.cells[j].alive&&!visited.has(j)){visited.add(j);queue.push(j);macro.push(...positionOf(fixture.cells[i]),...positionOf(fixture.cells[j]));macroEdges.push([i,j]);}}
  }
  points(regional,macro);regional.material.opacity=(1-smooth(2.6,3.4,view.level))*.65;
  for(const b of borders){const same=b.region.id===view.region,strength=quiet?0:view.boundary*(same?1:.15);b.shell.material.opacity=strength*.055;b.line.material.opacity=strength*.36;b.shell.visible=b.line.visible=strength>.005;}
  const localSet=new Set(view.local);for(const i of view.local)for(const j of neighbors(fixture,i))if(j>i&&localSet.has(j)&&world.eco.cells[i].alive&&world.eco.cells[j].alive)v.push(...positionOf(fixture.cells[i]),...positionOf(fixture.cells[j]));
  points(local,v);local.material.opacity=view.adjacency*.7;local.visible=!quiet&&view.adjacency>.005;
  for(let i=0;i<fixture.cells.length;i++){
   const p=positionOf(fixture.cells[i]),c=world.eco.cells[i];if(!c.alive)continue;
   if(c.rainTick===world.eco.tick-1&&w.raining)flow.push(p[0],p[1]+1.8,p[2],...p);
   for(const j of neighbors(fixture,i))if(j>i&&world.eco.cells[j].alive&&Math.abs(c.wet-world.eco.cells[j].wet)>.03)flow.push(...p,...positionOf(fixture.cells[j]));
   if(c.seeded)active.push({index:i,wet:c.wet,ready:c.wet>.12,age:c.seedAge});
  }
  points(rules,flow);rules.material.opacity=ruleMix*.7;rules.visible=ruleMix>.001;
  const orbitPoints=[];for(let n=0;n<=100;n++){const a=n/100*Math.PI*2;orbitPoints.push(new THREE.Vector3(center[0]+Math.cos(a)*48,Math.sin(a)*48,center[2]+8));}orbit.geometry.dispose();orbit.geometry=new THREE.BufferGeometry().setFromPoints(orbitPoints);
  sun.position.set(center[0]+Math.cos(w.phase*Math.PI*2)*48,Math.sin(w.phase*Math.PI*2)*48,center[2]+8);sun.visible=orbit.visible=timeMix>.001;sun.material.transparent=true;sun.material.opacity=timeMix;orbit.material.opacity=.2*timeMix;
  metrics={regionalEdges:macroEdges.length,region:view.region,boundaryOpacity:view.boundary,localEdges:v.length/6,localOpacity:view.adjacency,ruleEdges:flow.length/6,conditions:active,timePhase:w.phase,timeOpacity:timeMix,ruleOpacity:ruleMix,view:view.intent};
 }
 return {update,pick:ray=>{if(regional.material.opacity<.05)return null;ray.params.Line.threshold=.18;const h=ray.intersectObject(regional,false)[0],edge=h&&macroEdges[Math.floor(h.index/2)];if(!edge)return null;const index=edge.reduce((a,b)=>h.point.distanceTo(new THREE.Vector3(...positionOf(fixture.cells[a])))<h.point.distanceTo(new THREE.Vector3(...positionOf(fixture.cells[b])))?a:b);return {index,point:h.point.toArray(),distance:h.distance,path:[],kind:'relation'};},stats:()=>metrics};
}
