import {makeScene} from './scene.js';
import {createEcology,intervene,evolve,ecologyMatter} from './ecology.js';
const params=new URLSearchParams(location.search),variant=params.get('variant')==='b'?'b':'a',key='graybox-g1-reaction-study-v1';
const fixture=await fetch('fixture.json').then(r=>r.json());
document.title='Graybox / 材料反应试验';
const requested=params.has('seed')?Number(params.get('seed'))>>>0:null;
let eco;try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.schema===1&&saved.cells?.length===120&&(requested===null||saved.seed===requested))eco=saved;}catch{}
if(!eco)eco=createEcology(fixture,requested??crypto.getRandomValues(new Uint32Array(1))[0]);
const scene=makeScene(document.getElementById('world-view'),fixture,variant,{explore:true});
const navState={world:30,eye:0,progress:0};
const tools=document.createElement('div');tools.className='simple-tools';tools.setAttribute('aria-label','施加作用');
tools.innerHTML='<button data-tool="touch" aria-pressed="true" title="持续接触会磨损材料">触碰</button><button data-tool="wet" aria-pressed="false" title="浸润，再观察材料的不同反应">浸润</button><button data-tool="seed" aria-pressed="false" title="让生长从这里尝试">播撒</button>';
document.body.append(tools);
const pause=document.createElement('button');pause.className='simple-pause';pause.textContent='Ⅱ';pause.setAttribute('aria-label','暂停材料变化');document.body.append(pause);
const hint=document.createElement('p');hint.className='gesture-hint';hint.textContent=matchMedia('(pointer:coarse)').matches?'按住材料施加作用 · 双指转向':'按住材料施加作用 · 滚轮接近 · 右键转向';document.body.append(hint);
const notice=document.createElement('output');notice.className='reaction-notice';notice.setAttribute('aria-live','polite');document.body.append(notice);
let tool='touch',paused=false,held=false,pointer={x:0,y:0},last=performance.now(),accumulator=0,lastSave=0,lastAction=0,noticeUntil=0,lastNoticeSeq=0,pinchDistance=null;
const activePointers=new Map();
function refresh(){scene.update(navState,ecologyMatter(fixture,eco));}
function save(){try{localStorage.setItem(key,JSON.stringify(eco));}catch{notice.textContent='本机存储不可用';}}
tools.querySelectorAll('button').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;tools.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',button===b));});
pause.onclick=()=>{paused=!paused;pause.textContent=paused?'▷':'Ⅱ';pause.setAttribute('aria-label',paused?'继续材料变化':'暂停材料变化');save();};
const canvas=document.getElementById('world-view');
canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});held=activePointers.size===1;pointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);hint.hidden=true;});
canvas.addEventListener('pointermove',e=>{pointer={x:e.clientX,y:e.clientY};if(activePointers.has(e.pointerId))activePointers.set(e.pointerId,pointer);if(activePointers.size>=2){held=false;const [a,b]=[...activePointers.values()],distance=Math.hypot(a.x-b.x,a.y-b.y);if(pinchDistance!==null){navState.progress=Math.max(0,Math.min(1,navState.progress+(distance-pinchDistance)*.002));refresh();}pinchDistance=distance;}});
const release=e=>{activePointers.delete(e.pointerId);held=false;pinchDistance=null;save();};
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
canvas.addEventListener('wheel',e=>{e.preventDefault();navState.progress=Math.max(0,Math.min(1,navState.progress-e.deltaY*.0008));refresh();},{passive:false});
document.addEventListener('visibilitychange',()=>{held=false;if(document.hidden)save();});
addEventListener('pagehide',save);refresh();
function frame(now){
  const dt=Math.min((now-last)/1000,.1);last=now;
  if(!document.hidden&&!paused){
    accumulator+=dt;
    if(held&&now-lastAction>130){const hit=scene.pick(pointer.x,pointer.y);if(hit){intervene(eco,fixture,hit.index,tool);lastAction=now;refresh();}else held=false;}
    while(accumulator>=.125){evolve(eco,fixture);accumulator-=.125;refresh();}
    const latest=eco.events.at(-1);
    if(latest&&latest.seq>lastNoticeSeq&&['fracture','sprout'].includes(latest.kind)){notice.textContent=latest.kind==='fracture'?'一处表面松脱了':'新的生长从邻近处出现';noticeUntil=now+3000;lastNoticeSeq=latest.seq;}
  }
  if(now>noticeUntil)notice.textContent='';
  if(now-lastSave>1000){save();lastSave=now;}
  scene.render();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__reactionStudy={snapshot:()=>structuredClone(eco),pose:()=>scene.pose(),project:index=>scene.project(index),pick:(x,y)=>scene.pick(x,y),paused:()=>paused,stats:()=>scene.stats(),variant};
