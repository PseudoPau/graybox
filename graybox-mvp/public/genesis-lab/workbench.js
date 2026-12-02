import {initialState,applyAction,matter,restoreState} from './model.js';
import {makeScene} from './scene.js';
const $=id=>document.getElementById(id),names=['时代','制度','城市','建筑','房间','方块','表面','材料'];
const variant=new URLSearchParams(location.search).get('variant')==='b'?'b':'a',key='graybox-g1-material-lab-v1';
const fixture=await fetch('fixture.json').then(r=>{if(!r.ok)throw Error('Fixture unavailable');return r.json();});
let state=initialState();try{state=restoreState(JSON.parse(localStorage.getItem(key)));}catch{}
let scene,reading=false,savedPose=null,demo=null,demoTime=0,paused=false,last=performance.now(),pendingFrame=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
$('variant-label').textContent=variant==='a'?'STUDY A / CONTINUOUS MATTER':'STUDY B / ASSEMBLED MATTER';
$('study-title').innerHTML=variant==='a'?'一块物质，<br>不止一个世界。':'当整体散开，<br>还留下什么？';
$('study-copy').textContent=variant==='a'?'接近同一个对象。让表面显出构成，也让你的眼睛显出它所遗漏的东西。':'同一组单元、同一组条件。改变它们聚在一起的方式，再看整体如何成立。';
function persist(){try{localStorage.setItem(key,JSON.stringify(state));}catch{$('status').textContent='本机存储不可用；本次变化仅留在当前页面。';}}
function refresh(){
  for(const field of ['world','eye']){$(field).value=state[field];$(field+'-value').textContent=state[field];}
  $('travel').value=state.progress;$('travel-value').textContent=state.progress<.35?'整体':state.progress<.8?'表面':'材料';
  $('node-label').textContent=names[state.node];$('node-note').textContent=state.node<5?'导航占位 / 当前仍观察同一组物质，不是该层级的完成场景':'同一物质 / 接近，直到表面成为环境';
  document.querySelectorAll('#nodes button').forEach((b,i)=>b.setAttribute('aria-pressed',i===state.node));
  $('facts').textContent=`120 单元 · 可见 ${fixture.cells.filter(p=>p.rank>=state.eye).length} · t${state.t} · ${state.seq} 次作用`;
  $('history').textContent=state.events.slice(-12).map(e=>`#${e.id} · t${e.tick} · ${e.type} = ${e.value}`).join('\n')||'尚无作用。观看和转向不会写入世界历史。';
  scene?.update(state,matter(fixture,state));
}
function act(type,value){state=applyAction(state,type,value);persist();refresh();}
function stop(){paused=true;$('demo').textContent=demo?'继续对照':'播放 36 秒对照';$('status').textContent='已暂停，位置与物质状态保留。';}
names.forEach((name,i)=>{const b=document.createElement('button');b.textContent=name;b.dataset.placeholder=i<5;b.onclick=()=>{stop();act('node',i);};$('nodes').append(b);});
for(const field of ['world','eye','travel']){
  $(field).oninput=()=>{if(reading)return;stop();const value=Number($(field).value);if(field==='travel'){state.progress=value;state.node=value<.35?5:value<.8?6:7;}else state[field]=value;refresh();};
  $(field).onchange=()=>{if(!reading)act(field,Number($(field).value));};
}
$('tick').onclick=()=>{stop();act('tick',1);};
$('reset').onclick=()=>{demo=null;demoTime=0;state=initialState();persist();stop();refresh();};
$('compare').onclick=()=>{persist();location.href='?workbench=1&variant='+(variant==='a'?'b':'a');};
$('pause').onclick=stop;
$('demo').onclick=()=>{
  if(!demo){state=initialState();demoTime=0;demo={eye:false,world:false,tick:false,read:false,close:false};persist();refresh();}
  paused=false;$('demo').textContent='对照播放中';$('status').textContent='预设动作演示；参数变化与事件都在当前试验中实际发生。';
};
async function openReader(){
  if(reading)return;
  const data=await fetch('../exhibition/content.json').then(r=>{if(!r.ok)throw Error('Author text unavailable');return r.json();});
  const c=data.chapters[0];$('reader-title').textContent=c.title;$('reader-body').innerHTML=c.bodyHtml;
  $('reader-body').querySelectorAll('img').forEach(img=>img.src=new URL('../exhibition/'+img.getAttribute('src'),location.href).href);
  $('reader-source').textContent='原文快照 / Spark · '+c.id+' · '+data.version;
  savedPose=scene?.pose();reading=true;scene?.setControls(false);$('reader').showModal();
}
function closeReader(){if(!reading)return;$('reader').close();reading=false;scene?.setControls(true);if(savedPose)scene?.restore(savedPose);$('read').focus();}
$('read').onclick=()=>{stop();openReader().catch(e=>$('status').textContent=e.message);};
$('close-reader').onclick=closeReader;$('reader').addEventListener('cancel',e=>{e.preventDefault();closeReader();});
addEventListener('keydown',e=>{if(reading||e.target.matches('input,button,summary'))return;if(e.key==='Escape')stop();if(['w','s'].includes(e.key.toLowerCase())){e.preventDefault();stop();act('travel',Math.max(0,Math.min(1,state.progress+(e.key.toLowerCase()==='w'?.03:-.03))));}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
try{scene=makeScene($('world-view'),fixture,variant);refresh();$('status').textContent='本地可丢弃实验 · A/B 共用状态 · 非最终视觉';}catch(e){$('fallback').hidden=false;$('status').textContent=e.message;throw e;}
function frame(now){
  const dt=Math.min((now-last)/1000,.1);last=now;
  if(demo&&!paused){
    demoTime+=dt;
    if(demoTime<11&&!reading){state.progress=demoTime/11*.75;state.node=state.progress<.35?5:6;refresh();}
    if(demoTime>=12&&!demo.eye){demo.eye=true;act('eye',65);}
    if(demoTime>=17&&!demo.world){demo.world=true;act('world',75);}
    if(demoTime>=21&&!demo.tick){demo.tick=true;act('tick',1);}
    if(demoTime>=24&&!demo.read){demo.read=true;openReader().catch(e=>{$('status').textContent=e.message;});}
    if(demoTime>=29&&!demo.close){demo.close=true;closeReader();}
    if(demoTime>=30&&!reading){state.progress=Math.max(0,.75*(1-(demoTime-30)/6));state.node=state.progress<.35?5:6;refresh();}
    if(demoTime>=36){act('travel',0);demo=null;paused=true;$('demo').textContent='重播 36 秒对照';$('status').textContent='对照完成；改变仍在，可重置或继续观察。';}
  }
  if(!document.hidden)scene?.render();
  pendingFrame=requestAnimationFrame(frame);
}
pendingFrame=requestAnimationFrame(frame);
window.__materialLab={snapshot:()=>structuredClone(state),matter:()=>matter(fixture,state),pose:()=>scene?.pose(),stats:()=>scene?.stats(),measureStart:()=>scene?.resetSamples(),variant,reading:()=>reading,demo:()=>({time:demoTime,running:!!demo&&!paused}),fixture:()=>structuredClone(fixture)};
