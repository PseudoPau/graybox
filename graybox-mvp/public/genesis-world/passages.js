// Reversible integration of three source-specific experiments, never a generic interior.
import {Matrix4,Vector3,Quaternion,Euler} from '../exhibition/vendor/three.module.js';
import {STUDIES,createStudies,restoreStudies,JUNCTIONS,FRAGMENTS,emit,cut,connect} from '../genesis-entry/model.js';
export const PASSAGE_KEY='graybox-genesis-mainline-v6';
export const PASSAGES={boundary:{source:0,scale:.10,name:'有厚度的边界'},aperture:{source:12,scale:.14,name:'遮挡的表面'},fracture:{source:24,scale:.18,name:'可以分开的物体'}};
export const kindOf=index=>Object.keys(PASSAGES).find(k=>PASSAGES[k].source===index)??null;
export function sourceFrame(fixture,kind){const spec=PASSAGES[kind],cell=fixture.cells[spec.source];return new Matrix4().compose(new Vector3(...(cell.position??cell.home.map(v=>v*1.12))),new Quaternion().setFromEuler(new Euler(...(cell.rotation??[0,0,0]))),new Vector3().setScalar(spec.scale));}
export const toWorld=(matrix,point)=>new Vector3(...point).applyMatrix4(matrix).toArray();
export const toLocal=(matrix,point)=>toWorld(matrix.clone().invert(),point);
export function restorePassages(value,tick){
 const restored=restoreStudies(value,tick);if(!restored)return null;
 const valid=restored.events.every(e=>e.study==='boundary'?e.kind==='signal'&&Number.isInteger(e.node)&&e.node>=0&&e.node<6:
  e.study==='aperture'?['cut','impact-opening'].includes(e.kind)&&vector(e.point)&&Number.isFinite(e.radius)&&e.radius>=.35&&e.radius<=1.1:
  e.kind==='fracture-impact'?vector(e.impulse)&&e.fragments===20:e.kind==='connect'&&Number.isInteger(e.a)&&Number.isInteger(e.b)&&e.a>=0&&e.a<e.b&&e.b<20);
 return valid?restored:null;
}
export {createStudies as createPassages};
const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&Math.hypot(...v)<200;
export function validPlace(p){return !!p&&Object.hasOwn(PASSAGES,p.kind)&&vector(p.point)&&(p.fragment===undefined||p.kind==='fracture'&&Number.isInteger(p.fragment)&&p.fragment>=0&&p.fragment<20);}
export function pointAt(passages,place){if(!validPlace(place))return null;return place.point.map((v,k)=>v+(place.fragment===undefined?0:passages.objects.fracture.pieces[place.fragment]?.position[k]??FRAGMENTS[place.fragment].center[k]));}
export function addressOf(passages,kind,point,fragment){const place={kind,point:[...point]};if(kind==='fracture'&&Number.isInteger(fragment)){place.fragment=fragment;place.point=point.map((v,k)=>v-(passages.objects.fracture.pieces[fragment]?.position[k]??FRAGMENTS[fragment].center[k]));}return place;}
export function visitPose(passages,kind,place=null){
 const p=place&&pointAt(passages,place);
 if(p&&kind==='boundary')return {position:[0,0,4.8],target:p};
 if(p&&kind==='aperture')return {position:[p[0],p[1],3.2],target:[p[0],p[1],-4]};
 if(p&&kind==='fracture')return {position:p.map((v,k)=>v+(k===2?6:0)),target:p};
 return {position:[0,0,14],target:[0,0,0]};
}
export function actOnPassage(passages,hit,tick,first=null){
 const kind=hit.passage;
 if(kind==='boundary'&&hit.kind==='junction'&&hit.phase==='inside')return {changed:emit(passages,hit.id,tick),selected:null};
 if(kind==='aperture'&&hit.kind==='wall')return {changed:cut(passages,hit.local[0],hit.local[1],tick),selected:null};
 if(kind==='fracture'&&hit.kind==='fragment'&&passages.objects.fracture.broken){
  if(first===null)return {changed:false,selected:hit.id};
  return {changed:connect(passages,first,hit.id,tick),selected:null};
 }
 return {changed:false,selected:null};
}
// One history, one timestamp. Health/scar coupling is a bounded production experiment.
export function collectPassages(world,passages){
 const cursor=Number.isInteger(world.passageSeq)?world.passageSeq:0;
 for(const e of passages.events.filter(e=>e.id>cursor)){
  let place;
  if(e.study==='boundary')place={kind:e.study,point:[...JUNCTIONS[e.node]]};
  else if(e.study==='aperture')place={kind:e.study,point:[...e.point]};
  else place={kind:e.study,point:[0,0,0],...(e.kind==='connect'?{fragment:e.a}:{})};
  const c=world.eco.cells[STUDIES[e.study].source];
  // The source remains the same ecological cell. Breaking geometry never deletes lineage.
  if(['cut','impact-opening','fracture-impact'].includes(e.kind)){
   const damage=e.kind==='fracture-impact'?.25:.04;
   c.health=Math.max(c.alive?.04:0,c.health-damage);c.scar=Math.min(1,c.scar+damage);
  }
  world.events.push({id:++world.seq,tick:e.tick,kind:e.kind,target:e.source,from:null,actor:'visitor',place,passageEvent:e.id});
  world.events=world.events.slice(-200);
 }
 world.passageSeq=passages.seq;
}
export function coherentPassages(world,passages){
 return passages&&Number.isInteger(world.passageSeq??0)&&(world.passageSeq??0)>=0&&(world.passageSeq??0)<=passages.seq;
}
export function noteAnchor(fixture,passages,note){const kind=kindOf(note.target);return kind&&note.place?.kind===kind&&validPlace(note.place)?toWorld(sourceFrame(fixture,kind),pointAt(passages,note.place)):null;}
export const passageLabel=e=>({signal:'信号沿内部连接传播',cut:'切开缺口，改变了观看与通行','impact-opening':'撞开了缺口','fracture-impact':'对象破碎，碎片保留来源',connect:'连接碎片，改变了它们的运动'})[e.kind];
