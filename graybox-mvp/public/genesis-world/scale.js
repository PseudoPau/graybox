import {Matrix4,Vector3,Quaternion,Euler} from '../exhibition/vendor/three.module.js';
import {PART_COUNT,MAX_DETAIL_DEPTH,validPath} from './detail-path.js';
export {PART_COUNT,MAX_DETAIL_DEPTH};
const smooth=x=>{const p=Math.max(0,Math.min(1,x));return p*p*(3-2*p);};
// Finite geometric composition of one existing source, never independent ecology.
export function frameAt(world,fixture,root,path=[]){
 if(!Number.isInteger(root)||!fixture.cells[root]||!validPath(path))throw Error('Invalid source frame');
 const p=fixture.cells[root],cell=world.eco.cells[root],size=.85*(.5+.5*Math.sqrt(cell.health)),matrix=new Matrix4().compose(new Vector3(...(p.position??p.home.map(v=>v*1.12))),new Quaternion().setFromEuler(new Euler(...(p.rotation??[0,0,0]))),new Vector3(...(p.shape??[1,1,1]).map(v=>v*size)));
 for(const i of path){
  const a=(i-1)*Math.PI/4,ring=i<9?.62:.38,offset=i===0?[0,0,0]:[Math.cos(a)*ring*.55,Math.sin(a)*ring*.55,(i<9?Math.sin(i*2.3)*.22:(i%2?1:-1)*.58)*.55],factor=i===0?.18:.14+(i%3)*.012;
  matrix.multiply(new Matrix4().compose(new Vector3(...offset),new Quaternion().setFromEuler(new Euler(Math.sin(i*1.9)*.3,i*.27,Math.cos(i)*.25)),new Vector3(factor,factor*(.7+(i%4)*.12),factor)));
 }
 const center=new Vector3().setFromMatrixPosition(matrix).toArray(),scale=new Vector3().setFromMatrixScale(matrix),radius=.55*Math.max(scale.x,scale.y,scale.z);
 return {root,source:cell.id,path:[...path],matrix,center,radius,alive:cell.alive};
}
export function composition(world,fixture,eye,root,path=[],expand=true){
 const frames=[],parts=[];let parent=frameAt(world,fixture,root),chosen=[];
 if(!expand)return {root,source:parent.source,frames:[{...parent,mix:0}],parts,depth:0,path:[],leaf:parent};
 for(let depth=0;depth<MAX_DETAIL_DEPTH;depth++){
  const distance=Math.hypot(...eye.map((v,k)=>v-parent.center[k])),mix=parent.alive?smooth((parent.radius*8-distance)/(parent.radius*5)):0;
  frames.push({...parent,mix});if(mix<=0)break;
  const children=Array.from({length:PART_COUNT},(_,i)=>frameAt(world,fixture,root,[...chosen,i]));parts.push(children);
  chosen.push(path[depth]??0);parent=children[chosen.at(-1)];
 }
 const depth=frames.filter(f=>f.mix>.5).length;
 return {root,source:fixture.cells[root].id,frames,parts,depth,path:chosen.slice(0,depth),leaf:parent};
}
