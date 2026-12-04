import {createEcology,upgradeEcology,intervene,evolve,neighbors} from '../genesis-lab/ecology.js';
import {validPath} from './detail-path.js';
import {validPlace,kindOf} from './passages.js';
export const NODES=[
 {name:'时代',object:'同一世界的时间与环境节律',limit:'先观察贯穿所有位置的昼夜与降雨，不编造文明历史'},
 {name:'制度',object:'固定规则及其作用对象',limit:'反应规则关系草模，不是社会制度的完成场景'},
 {name:'城市',object:'聚集与连接',limit:'在原地显示相邻材料层的关系，不重排世界'},
 {name:'建筑',object:'边界与内外',limit:'显示同一批物质的包围与暴露关系'},
 {name:'房间',object:'一个局部的邻接关系',limit:'选中处与直接相邻物质，不是实体房间定稿'},
 {name:'方块',object:'同一块物质的整体',limit:'沿用现有有限材料规则，不精修外观'},
 {name:'表面',object:'暴露与遮挡',limit:'只显示活着且与空处接触的物质'},
 {name:'材料',object:'构成与性质',limit:'接近同一物质看性质，不搬到另一张分类图'}
];
export const MATERIALS=['浅色材料','金属材料','透光材料','新的生长'];
export const positionOf=cell=>cell.position??cell.home.map(v=>v*1.12);
export function createWorld(fixture,seed,prior=null){
 const eco=upgradeEcology(prior,fixture)||createEcology(fixture,seed);
 return {schema:2,eco,climate:{epoch:eco.tick,period:512},seq:0,ecoSeq:eco.seq,events:[],notes:[]};
}
export function createObserver(){return {travel:5,focus:57,scope:[],lens:'form',mode:'observe',tool:'touch',trail:[],camera:null};}
export function restoreWorld(value,fixture){
 if(![1,2].includes(value?.schema)||!Number.isInteger(value.seq)||value.seq<0||!Number.isInteger(value.ecoSeq)||!Array.isArray(value.events)||value.events.length>200||!Array.isArray(value.notes)||value.notes.length>32)return null;
 if(value.passageSeq!==undefined&&(!Number.isInteger(value.passageSeq)||value.passageSeq<0))return null;
 if(![...value.notes,...value.events].every(e=>e.place===undefined||validPlace(e.place)&&kindOf(e.target)===e.place.kind))return null;
 const eco=upgradeEcology(value.eco,fixture);if(!eco||value.ecoSeq!==eco.seq)return null;
 if(!value.notes.every(n=>typeof n.id==='string'&&typeof n.text==='string'&&n.text.length>0&&n.text.length<=500&&validIndex(n.target,fixture)&&Number.isInteger(n.tick)&&n.tick>=0&&(n.path===undefined||validPath(n.path))))return null;
 if(!value.events.every(e=>Number.isInteger(e.id)&&e.id>0&&e.id<=value.seq&&Number.isInteger(e.tick)&&e.tick>=0&&typeof e.kind==='string'&&(e.path===undefined||validPath(e.path))&&(validIndex(e.target,fixture)||(e.target===null&&['sunrise','sunset','rain-start','rain-end'].includes(e.kind)))))return null;
 const climate=value.schema===1?{epoch:eco.tick,period:512}:value.climate;
 if(!Number.isInteger(climate?.epoch)||climate.epoch<0||climate.epoch>eco.tick||climate.period!==512)return null;
 return {...structuredClone(value),schema:2,eco,climate};
}
const validIndex=(i,f)=>Number.isInteger(i)&&i>=0&&i<f.cells.length;
export function restoreObserver(value,fixture){
 if(!value||!Number.isFinite(value.travel)||value.travel<0||value.travel>7||!validIndex(value.focus,fixture)||!Array.isArray(value.scope)||value.scope.length>8||!value.scope.every(i=>validIndex(i,fixture))||!['form','water','lineage'].includes(value.lens)||!['observe','act','leave'].includes(value.mode)||!['touch','wet','seed'].includes(value.tool)||!Array.isArray(value.trail)||value.trail.length>24)return createObserver();
 if(!validIntent(value.intent))return createObserver();
 const v=structuredClone(value);v.trail=v.trail.filter(t=>Number.isFinite(t.travel)&&t.travel>=0&&t.travel<=7&&validIndex(t.focus,fixture)&&Array.isArray(t.scope)&&t.scope.length<=8&&t.scope.every(i=>validIndex(i,fixture))&&['form','water','lineage'].includes(t.lens)&&validIntent(t.intent));
 if(v.camera&&(![v.camera.position,v.camera.target].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))))v.camera=null;
 return v;
}
const validIntent=value=>value===undefined||['space','time','rules'].includes(value);
function bookmark(o){return {travel:o.travel,focus:o.focus,scope:[...o.scope],lens:o.lens,camera:structuredClone(o.camera),...(o.intent?{intent:o.intent}:{})};}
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
export function act(world,fixture,index,tool,path=[]){
 if(!validIndex(index,fixture)||!validPath(path))throw Error('Invalid target');
 const seq=world.seq,changed=intervene(world.eco,fixture,index,tool);collect(world,fixture);if(path.length)for(const e of world.events)if(e.id>seq&&e.actor==='visitor')e.path=[...path];return changed;
}
export function advance(world,fixture,count=1){
 if(!Number.isInteger(count)||count<1||count>80)throw Error('Invalid step count');
 for(let n=0;n<count;n++){
  const before=weather(world);
  if(before.rain>0)for(const i of rainExposed(world,fixture)){
   const cell=world.eco.cells[i];cell.wet=Math.min(1,cell.wet+before.rain*.045);cell.rainTick=world.eco.tick;
  }
  evolve(world.eco,fixture);collect(world,fixture);
  const after=weather(world);
  if(before.night!==after.night)record(world,after.night?'sunset':'sunrise',null,null,'world');
  if(before.raining!==after.raining)record(world,after.raining?'rain-start':'rain-end',null,null,'world');
 }return world;
}
// Reversible global rhythm experiment, not the author's final climate/calendar.
export function weather(world){
 const phase=((world.eco.tick-world.climate.epoch)%world.climate.period)/world.climate.period;
 const daylight=.08+.92*Math.max(0,Math.sin(phase*Math.PI*2));
 const rain=phase>.14&&phase<.40?Math.sin((phase-.14)/.26*Math.PI):0;
 return {phase,daylight,rain,raining:rain>.025,night:phase>=.5,label:rain>.025?'正在下雨':phase<.25?'天色渐亮':phase<.5?'天色渐暗':phase<.9?'夜晚':'将明'};
}
export function rainExposed(world,fixture){
 return fixture.cells.flatMap((p,i)=>{const a=positionOf(p);return world.eco.cells[i].alive&&!fixture.cells.some((q,j)=>{const b=positionOf(q);return world.eco.cells[j].alive&&b[1]>a[1]&&Math.abs(b[0]-a[0])<.4&&Math.abs(b[2]-a[2])<.4;})?[i]:[];});
}
export function inscribe(world,fixture,index,text,path=[]){
 if(!validIndex(index,fixture)||!validPath(path)||typeof text!=='string'||!text.trim()||text.trim().length>500)throw Error('请输入 1–500 字');
 if(world.notes.length>=32)throw Error('这次本机草模已保留 32 张字条，未删除旧字条');
 const note={id:'note-'+(world.seq+1),target:index,text:text.trim(),tick:world.eco.tick,actor:'visitor',source:fixture.cells[index].id,path:[...path]};
 world.notes.push(note);record(world,'inscribe',index,null,'visitor',note.id);return note;
}
export function membership(fixture,observer){
 if(!observer.scope.length)return fixture.cells.map((_,i)=>i);
 const anchor=observer.scope.at(-1);return [anchor,...neighbors(fixture,anchor)];
}
export function exposed(world,fixture,index){return neighbors(fixture,index).length<6||neighbors(fixture,index).some(i=>!world.eco.cells[i].alive);}
export function layout(world,fixture,observer,node=Math.round(observer.travel)){
 const scope=new Set(membership(fixture,observer)),near=new Set([observer.focus,...neighbors(fixture,observer.focus)]);
 return fixture.cells.map((p,i)=>{
  const c=world.eco.cells[i],visible=scope.has(i)&&c.alive;
  return {index:i,position:positionOf(p),scale:.85*(.5+.5*Math.sqrt(c.health)),visible,context:c.alive&&!scope.has(i),local:near.has(i),surface:exposed(world,fixture,i),layer:node};
 });
}
export function traces(world,index=null){return world.events.filter(e=>index===null||e.target===index||e.from===world.eco.cells[index]?.id).slice().reverse();}
export function lineageEdges(world,fixture){
 const ids=new Map(fixture.cells.map((c,i)=>[c.id,i]));
 return world.eco.cells.flatMap((cell,i)=>ids.has(cell.parent)?[[i,ids.get(cell.parent)]]:[]);
}
export function eventLabel(e){return ({touch:'留下磨痕',wet:'浸润',seed:'种子附着',fracture:'材料松脱',germinate:'种子发芽',sprout:'相邻空处长出后代','seed-failed':'种子因干燥未发芽',wither:'生长失水退去',inscribe:'留下字条',sunrise:'天色开始转亮',sunset:'日光退去', 'rain-start':'雨开始落下','rain-end':'雨停了'})[e.kind]||e.kind;}
