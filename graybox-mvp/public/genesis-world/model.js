import {createEcology,upgradeEcology,intervene,evolve,neighbors} from '../genesis-lab/ecology.js';
export const NODES=[
 {name:'时代',object:'初始条件与已发生的变化',limit:'只组织这次本机试验的时间，没有编造文明历史'},
 {name:'制度',object:'固定规则及其作用对象',limit:'反应规则关系草模，不是社会制度的完成场景'},
 {name:'城市',object:'聚集与连接',limit:'按相邻材料层组成六组，不是城市设计定稿'},
 {name:'建筑',object:'边界与内外',limit:'显示同一批物质的包围与暴露关系'},
 {name:'房间',object:'一个局部的邻接关系',limit:'选中处与直接相邻物质，不是实体房间定稿'},
 {name:'方块',object:'同一块物质的整体',limit:'沿用现有有限材料规则，不精修外观'},
 {name:'表面',object:'暴露与遮挡',limit:'只显示活着且与空处接触的物质'},
 {name:'材料',object:'构成与性质',limit:'按当前材料类型展开，仍是相同的物质 ID'}
];
export const MATERIALS=['浅色材料','金属材料','透光材料','新的生长'];
export function createWorld(fixture,seed,prior=null){
 const eco=upgradeEcology(prior,fixture)||createEcology(fixture,seed);
 return {schema:1,eco,seq:0,ecoSeq:eco.seq,events:[],notes:[]};
}
export function createObserver(){return {travel:5,focus:57,scope:[],lens:'form',mode:'observe',tool:'touch',trail:[],camera:null};}
export function restoreWorld(value,fixture){
 if(value?.schema!==1||!Number.isInteger(value.seq)||value.seq<0||!Number.isInteger(value.ecoSeq)||!Array.isArray(value.events)||value.events.length>200||!Array.isArray(value.notes)||value.notes.length>32)return null;
 const eco=upgradeEcology(value.eco,fixture);if(!eco||value.ecoSeq!==eco.seq)return null;
 if(!value.notes.every(n=>typeof n.id==='string'&&typeof n.text==='string'&&n.text.length>0&&n.text.length<=500&&validIndex(n.target,fixture)&&Number.isInteger(n.tick)&&n.tick>=0))return null;
 if(!value.events.every(e=>Number.isInteger(e.id)&&e.id>0&&e.id<=value.seq&&Number.isInteger(e.tick)&&e.tick>=0&&typeof e.kind==='string'&&validIndex(e.target,fixture)))return null;
 return {...structuredClone(value),eco};
}
const validIndex=(i,f)=>Number.isInteger(i)&&i>=0&&i<f.cells.length;
export function restoreObserver(value,fixture){
 if(!value||!Number.isFinite(value.travel)||value.travel<0||value.travel>7||!validIndex(value.focus,fixture)||!Array.isArray(value.scope)||value.scope.length>8||!value.scope.every(i=>validIndex(i,fixture))||!['form','water','lineage'].includes(value.lens)||!['observe','act','leave'].includes(value.mode)||!['touch','wet','seed'].includes(value.tool)||!Array.isArray(value.trail)||value.trail.length>24)return createObserver();
 const v=structuredClone(value);v.trail=v.trail.filter(t=>Number.isFinite(t.travel)&&t.travel>=0&&t.travel<=7&&validIndex(t.focus,fixture)&&Array.isArray(t.scope)&&t.scope.length<=8&&t.scope.every(i=>validIndex(i,fixture))&&['form','water','lineage'].includes(t.lens));
 if(v.camera&&(![v.camera.position,v.camera.target].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))))v.camera=null;
 return v;
}
function bookmark(o){return {travel:o.travel,focus:o.focus,scope:[...o.scope],lens:o.lens,camera:structuredClone(o.camera)};}
export function observe(current,type,value,fixture){
 const o=structuredClone(current);
 if(type==='jump'||type==='enter'){o.trail.push(bookmark(o));o.trail=o.trail.slice(-24);}
 if(type==='jump'){if(!Number.isInteger(value)||value<0||value>7)throw Error('Invalid destination');o.travel=value;o.camera=null;}
 else if(type==='travel'){if(!Number.isFinite(value))throw Error('Invalid travel');o.travel=Math.max(0,Math.min(7,value));o.camera=null;}
 else if(type==='focus'){if(!validIndex(value,fixture))throw Error('Invalid focus');o.focus=value;}
 else if(type==='lens'){if(!['form','water','lineage'].includes(value))throw Error('Invalid lens');o.lens=value;}
 else if(type==='mode'){if(!['observe','act','leave'].includes(value))throw Error('Invalid mode');o.mode=value;}
 else if(type==='tool'){if(!['touch','wet','seed'].includes(value))throw Error('Invalid tool');o.tool=value;}
 else if(type==='enter'){
  if(o.scope.length>=8||o.scope.at(-1)===o.focus)return current;
  o.scope.push(o.focus);o.travel=4;o.camera=null;
 }else if(type==='exit'){o.scope.pop();o.camera=null;}
 else if(type==='back'){const previous=o.trail.pop();if(previous)Object.assign(o,previous);}
 else if(type==='camera'){if(![value?.position,value?.target].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)))throw Error('Invalid camera');o.camera=structuredClone(value);}
 else throw Error('Unknown observation');
 return o;
}
function record(world,kind,target,from=null,actor='visitor',note=null){
 const event={id:++world.seq,tick:world.eco.tick,kind,target,from,actor};if(note)event.note=note;
 world.events.push(event);world.events=world.events.slice(-200);
}
function collect(world,fixture){
 for(const event of world.eco.events.filter(e=>e.seq>world.ecoSeq)){
  const target=fixture.cells.findIndex(c=>c.id===event.id);if(target<0)continue;
  record(world,event.kind,target,event.from,['touch','wet','seed'].includes(event.kind)?'visitor':'world');
 }
 world.ecoSeq=world.eco.seq;
}
export function act(world,fixture,index,tool){
 if(!validIndex(index,fixture))throw Error('Invalid target');
 const changed=intervene(world.eco,fixture,index,tool);collect(world,fixture);return changed;
}
export function advance(world,fixture,count=1){
 if(!Number.isInteger(count)||count<1||count>80)throw Error('Invalid step count');
 for(let n=0;n<count;n++){evolve(world.eco,fixture);collect(world,fixture);}return world;
}
export function inscribe(world,fixture,index,text){
 if(!validIndex(index,fixture)||typeof text!=='string'||!text.trim()||text.trim().length>500)throw Error('请输入 1–500 字');
 if(world.notes.length>=32)throw Error('这次本机草模已保留 32 张字条，未删除旧字条');
 const note={id:'note-'+(world.seq+1),target:index,text:text.trim(),tick:world.eco.tick,actor:'visitor',source:fixture.cells[index].id};
 world.notes.push(note);record(world,'inscribe',index,null,'visitor',note.id);return note;
}
export function membership(fixture,observer){
 if(!observer.scope.length)return fixture.cells.map((_,i)=>i);
 const anchor=observer.scope.at(-1);return [anchor,...neighbors(fixture,anchor)];
}
export function exposed(world,fixture,index){return neighbors(fixture,index).length<6||neighbors(fixture,index).some(i=>!world.eco.cells[i].alive);}
export function layout(world,fixture,observer,node=Math.round(observer.travel)){
 const scope=new Set(membership(fixture,observer)),near=new Set([observer.focus,...neighbors(fixture,observer.focus)]);
 const latest=new Map();for(const e of world.events)latest.set(e.target,e.tick);
 return fixture.cells.map((p,i)=>{
  const c=world.eco.cells[i],[x,y,z]=p.home;let position=[x,y,z],scale=.78,visible=scope.has(i)&&c.alive;
  if(node===0){const t=latest.get(i)??0;position=[world.eco.tick?t/world.eco.tick*15-7.5:-7.5,(c.kind-1.5)*1.6+(i%5)*.18,(Math.floor(i/5)%8-3.5)*.35];scale=.22;}
  if(node===1){position=[(i%12-5.5)*.62,1+Math.floor(i/12)*.32,0];scale=.2;}
  if(node===2){const group=Math.round(z+2.5);position=[(group%3-1)*5+x*.4,y*.45,(Math.floor(group/3)-.5)*6+(i%5)*.12];scale=.32;}
  if(node===3){position=[x*1.2,y*1.2,z*1.5];scale=.7;}
  if(node===4){position=p.home.map((v,k)=>(v-fixture.cells[observer.focus].home[k])*1.7);visible=visible&&near.has(i);scale=.8;}
  if(node===5){position=p.home.map(v=>v*1.12);scale=.85;}
  if(node===6){position=p.home.map(v=>v*1.3);visible=visible&&exposed(world,fixture,i);scale=.76;}
  if(node===7){position=[(c.kind-1.5)*4+(i%5)*.32,(Math.floor(i/5)%4-1.5)*.5,(Math.floor(i/20)%6-2.5)*.42];scale=.3;}
  return {index:i,position,scale:scale*(.5+.5*Math.sqrt(c.health)),visible};
 });
}
export function traces(world,index=null){return world.events.filter(e=>index===null||e.target===index||e.from===world.eco.cells[index]?.id).slice().reverse();}
export function lineageEdges(world,fixture){
 const ids=new Map(fixture.cells.map((c,i)=>[c.id,i]));
 return world.eco.cells.flatMap((cell,i)=>ids.has(cell.parent)?[[i,ids.get(cell.parent)]]:[]);
}
export function eventLabel(e){return ({touch:'留下磨痕',wet:'浸润',seed:'种子附着',fracture:'材料松脱',germinate:'种子发芽',sprout:'相邻空处长出后代','seed-failed':'种子因干燥未发芽',wither:'生长失水退去',inscribe:'留下字条'})[e.kind]||e.kind;}
