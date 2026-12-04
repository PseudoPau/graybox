// Spatial recognition follows actual approach; time/rules are contextual views.
import {Vector3} from '../exhibition/vendor/three.module.js';
import {positionOf} from './model.js';
import {neighbors} from '../genesis-lab/ecology.js';
export const RECOGNITION_KEY='graybox-genesis-recognition-v7';
export const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
export const distance=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));
export function createRegions(fixture){
 const ids=[...new Set(fixture.cells.map(c=>c.group??0))];
 return ids.map(id=>{
  const members=fixture.cells.flatMap((c,i)=>(c.group??0)===id?[i]:[]),center=[0,1,2].map(k=>members.reduce((n,i)=>n+positionOf(fixture.cells[i])[k],0)/members.length);
  const vertices=members.map(i=>{const p=positionOf(fixture.cells[i]),d=distance(p,center)||1;return p.map((v,k)=>v+(v-center[k])*.9/d);});
  const faces=[];
  for(let a=0;a<vertices.length-2;a++)for(let b=a+1;b<vertices.length-1;b++)for(let c=b+1;c<vertices.length;c++){
   const va=new Vector3(...vertices[a]),n=new Vector3(...vertices[b]).sub(va).cross(new Vector3(...vertices[c]).sub(va));if(n.length()<1e-7)continue;n.normalize();
   const signed=vertices.map(p=>n.dot(new Vector3(...p).sub(va))),positive=signed.some(d=>d>1e-6),negative=signed.some(d=>d< -1e-6);if(positive&&negative)continue;
   if(positive)n.negate();faces.push({indices:[a,b,c],normal:n.toArray(),offset:n.dot(va)});
  }
  return {id,members,center,vertices,faces,radius:Math.max(...vertices.map(p=>distance(p,center)))};
 });
}
export const regionDepth=(region,eye)=>Math.max(...region.faces.map(f=>eye.reduce((n,v,k)=>n+v*f.normal[k],0)-f.offset));
export function spatialLevel(ratio){
 const anchors=[[40,2],[13,3],[5,4],[1.6,5],[.18,6],[.018,7]];
 if(ratio>=40)return 2;if(ratio<=.018)return 7;
 for(let i=0;i<anchors.length-1;i++){const [a,x]=anchors[i],[b,y]=anchors[i+1];if(ratio<=a&&ratio>=b)return x+(y-x)*smooth(Math.log(a),Math.log(b),Math.log(Math.max(ratio,1e-8)));}
 return 2;
}
export function recognition(fixture,regions,world,eye,root,gap,radius,passage=null,intent='space'){
 const region=regions.find(r=>r.members.includes(root)),ratio=Math.max(0,gap)/Math.max(.0001,radius);
 let level=spatialLevel(ratio),namespace='field';
 if(passage?.kind==='boundary'&&passage.phase!=='outside'){
  const r=Math.hypot(...passage.local.map((v,k)=>v/[6,4.8,9][k]));level=6-2*smooth(.72,.45,r);namespace='interior';
 }
 const weights=Array(8).fill(0),lo=Math.floor(level),hi=Math.min(7,lo+1);weights[lo]=1-(level-lo);weights[hi]+=level-lo;
 const local=new Set([root,...neighbors(fixture,root)]);
 return {level,node:Math.round(level),root,source:fixture.cells[root].id,region:region.id,regionDepth:regionDepth(region,eye),ratio,weights,namespace,intent,nodeView:intent==='time'?0:intent==='rules'?1:Math.round(level),local:[...local],boundary:smooth(2,3.1,level)*(1-smooth(3.8,4.6,level)),adjacency:smooth(3.2,4.1,level)*(1-smooth(5,6,level)),surface:smooth(5.2,6.5,level),material:smooth(6,7,level),wet:world.eco.cells[root].wet,scar:world.eco.cells[root].scar};
}
