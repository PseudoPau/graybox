import {makeScene} from './scene.js';
import {createEcology,upgradeEcology,intervene,evolve,ecologyMatter} from './ecology.js';
const params=new URLSearchParams(location.search),variant=params.get('variant')==='b'?'b':'a';
const key='graybox-g1-reaction-study-v2',oldKey='graybox-g1-reaction-study-v1',archiveKey=key+'-previous';
const fixture=await fetch('fixture.json').then(r=>{if(!r.ok)throw Error('材料未能载入');return r.json();});
document.title='Graybox / 材料反应试验';
const requested=params.has('seed')?Number(params.get('seed'))>>>0:null;
const read=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}};
let eco=upgradeEcology(read(key)??read(oldKey),fixture),storageError=false;
// A seed query starts an isolated review session. It never overwrites a visitor's experiment.
const review=requested!==null;
if(review||!eco)eco=createEcology(fixture,requested??crypto.getRandomValues(new Uint32Array(1))[0]);
const scene=makeScene(document.getElementById('world-view'),fixture,variant,{explore:true});
const navState={world:30,eye:0,progress:0};
const descriptors={touch:'按住表面磨蚀，看看里面',wet:'按住表面浸润，再看水分往哪里去',seed:'点一下留下种子，湿润处才可能发芽'};
const names=['浅色材料','金属材料','透光材料','新的生长'];
const tools=document.createElement('div');tools.className='simple-tools';tools.setAttribute('aria-label','施加作用');
tools.innerHTML='<button data-tool="touch" aria-pressed="true" title="按住，磨损接触处">磨蚀</button><button data-tool="wet" aria-pressed="false" title="按住，留下水分">浸润</button><button data-tool="seed" aria-pressed="false" title="点一下，留下种子并等待">播撒</button>';
document.body.append(tools);
const pause=document.createElement('button');pause.className='simple-pause';pause.textContent='Ⅱ';pause.setAttribute('aria-label','暂停材料变化');document.body.append(pause);
const hint=document.createElement('p');hint.className='gesture-hint';hint.textContent=descriptors.touch;document.body.append(hint);
const inspect=document.createElement('output');inspect.className='material-inspect';document.body.append(inspect);
const notice=document.createElement('output');notice.className='reaction-notice';notice.setAttribute('aria-live','polite');document.body.append(notice);
const navigation=document.createElement('p');navigation.className='navigation-hint';navigation.textContent=matchMedia('(pointer:coarse)').matches?'双指转向与接近':'滚轮接近 · 右键转向';document.body.append(navigation);
const sheet=document.createElement('dialog');sheet.className='pause-sheet';sheet.setAttribute('aria-labelledby','pause-title');
sheet.innerHTML='<h2 id="pause-title">材料变化已暂停</h2><p class="save-note"></p><ol class="recent-traces"></ol><div class="pause-actions"><button class="resume">继续观察</button><button class="another">保存这块，换一块</button><button class="previous" hidden>换回上一块</button></div>';
document.body.append(sheet);
let tool='touch',paused=false,held=false,gestureApplied=false,pointer=null,last=performance.now(),accumulator=0,lastSave=0,lastAction=0,noticeUntil=0,noticeIndex=null,lastNoticeSeq=eco.seq,pinchDistance=null;
const activePointers=new Map();
function refresh(){scene.update(navState,ecologyMatter(fixture,eco));}
function save(){if(review)return true;try{localStorage.setItem(key,JSON.stringify(eco));storageError=false;return true;}catch{storageError=true;return false;}}
function say(text,index=null){notice.textContent=text;noticeUntil=performance.now()+4200;noticeIndex=index;}
function release(){activePointers.clear();held=false;pinchDistance=null;save();}
function select(next){tool=next;release();hint.textContent=descriptors[tool];tools.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===tool));}
tools.querySelectorAll('button').forEach(b=>b.onclick=()=>select(b.dataset.tool));
function describe(cell){
  const parts=[names[cell.kind],cell.wet>.3?'湿润':cell.wet>.08?'微湿':'干燥'];
  if(cell.seeded)parts.push(cell.wet>.12?'种子附着 · 等待发芽':'种子附着 · 此处偏干');
  else if(cell.growth>0)parts.push(cell.wet>.08?'生长中':'生长正在失水');
  else if(cell.failed)parts.push('留下了没有发芽的种子');
  else if(cell.scar>.05)parts.push(cell.health<.3?'快要松脱':'留有磨痕');
  return parts.join(' · ');
}
function eventText(e){
  const cell=eco.cells.find(c=>c.id===e.id),name=names[cell?.kind??0];
  return ({touch:name+'留下磨痕',wet:name+'被浸润',seed:'种子已附着',germinate:'附着的种子发芽了',sprout:'生长进入了相邻空处','seed-failed':'此处太干，种子没有发芽',wither:'生长因失水退去了',fracture:'材料松脱，露出了后面'})[e.kind]||'材料发生变化';
}
function setPause(value){
  paused=value;release();pause.textContent=paused?'▷':'Ⅱ';pause.setAttribute('aria-label',paused?'继续材料变化':'暂停材料变化');
  if(paused){
    sheet.querySelector('.save-note').textContent=storageError?'本机存储不可用，当前改变尚未保存。':review?'这是独立试验，不覆盖原来保存的材料。':'改变已保存在这台设备。回来后会从这里继续。';
    const list=sheet.querySelector('.recent-traces');list.replaceChildren();
    const seen=new Set(),recent=[];
    for(const e of eco.events.slice().reverse())if(!seen.has(e.kind+e.id)){recent.push(e);seen.add(e.kind+e.id);if(recent.length===4)break;}
    for(const e of recent){const li=document.createElement('li');li.textContent=Math.round((eco.tick-e.tick)/8)+' 秒前 · '+eventText(e);list.append(li);}
    list.hidden=!recent.length;
    sheet.querySelector('.previous').hidden=review||!upgradeEcology(read(archiveKey),fixture);
    sheet.querySelector('.another').hidden=review;
    sheet.showModal();
  }else if(sheet.open)sheet.close();
}
pause.onclick=()=>setPause(!paused);sheet.querySelector('.resume').onclick=()=>setPause(false);
sheet.addEventListener('cancel',e=>{e.preventDefault();setPause(false);});
function replaceExperiment(previous=false){
  if(review)return;
  const next=previous?upgradeEcology(read(archiveKey),fixture):createEcology(fixture,crypto.getRandomValues(new Uint32Array(1))[0]);
  if(!next)return;
  const before=eco;
  try{localStorage.setItem(archiveKey,JSON.stringify(before));localStorage.setItem(key,JSON.stringify(next));}
  catch{say('存储空间不足，当前材料已保留');return;}
  eco=next;lastNoticeSeq=eco.seq;accumulator=0;pointer=null;notice.textContent='';noticeUntil=0;refresh();scene.restore(initialPose);setPause(false);
  say(previous?'已换回上一块材料':'上一块已保存，可以在暂停时换回');
}
sheet.querySelector('.another').onclick=()=>replaceExperiment();sheet.querySelector('.previous').onclick=()=>replaceExperiment(true);
const canvas=document.getElementById('world-view');
function apply(now){
  if(paused||!pointer||(tool==='seed'&&gestureApplied))return;
  const hit=scene.pick(pointer.x,pointer.y);if(!hit)return;
  gestureApplied=true;
  if(intervene(eco,fixture,hit.index,tool)){
    lastAction=now;scene.impact(hit,tool);refresh();
    if(tool==='seed')say(eco.cells[hit.index].wet>.12?'种子已附着，留一点时间给它':'种子已附着，但这里还很干',hit.index);
  }
}
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||paused)return;
  activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});pointer={x:e.clientX,y:e.clientY};
  held=activePointers.size===1;gestureApplied=false;canvas.setPointerCapture(e.pointerId);
  // The first action waits one animation frame so a second touch can cancel painting.
  lastAction=performance.now()-90;
});
canvas.addEventListener('pointermove',e=>{
  pointer={x:e.clientX,y:e.clientY};if(activePointers.has(e.pointerId))activePointers.set(e.pointerId,pointer);
  if(activePointers.size>=2){held=false;const [a,b]=[...activePointers.values()],distance=Math.hypot(a.x-b.x,a.y-b.y);
    if(pinchDistance!==null)scene.approach((pinchDistance-distance)*2,(a.x+b.x)/2,(a.y+b.y)/2);pinchDistance=distance;}
});
const pointerEnd=e=>{
  // A short click must act once, even between animation frames.
  if(!gestureApplied&&held&&activePointers.size===1)apply(performance.now());
  activePointers.delete(e.pointerId);held=false;pinchDistance=null;save();
};
canvas.addEventListener('pointerup',pointerEnd);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',()=>{held=false;});
canvas.addEventListener('pointerleave',()=>{if(!held)pointer=null;});
canvas.addEventListener('wheel',e=>{e.preventDefault();if(!paused)scene.approach(e.deltaY,e.clientX,e.clientY);},{passive:false});
addEventListener('blur',release);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.open)setPause(true);});
document.addEventListener('visibilitychange',()=>{release();last=performance.now();accumulator=0;});
addEventListener('pagehide',save);refresh();const initialPose=scene.pose();
function frame(now){
  const dt=Math.min((now-last)/1000,.1);last=now;
  if(!document.hidden&&!paused){
    accumulator+=dt;
    if(held&&activePointers.size===1&&now-lastAction>130)apply(now);
    while(accumulator>=.125){evolve(eco,fixture);accumulator-=.125;refresh();}
    const consequential=eco.events.filter(e=>e.seq>lastNoticeSeq&&!['touch','wet','seed'].includes(e.kind));
    for(const event of consequential){
      const index=fixture.cells.findIndex(c=>c.id===event.id);
      scene.impact({index,point:fixture.cells[index].home.map(v=>v*1.12)},event.kind);
      say(eventText(event),index);
      if(event.kind==='fracture')held=false;
    }
    lastNoticeSeq=eco.seq;
  }
  const hit=pointer&&!paused?scene.pick(pointer.x,pointer.y):null;
  scene.focus(hit,tool);inspect.textContent=hit?describe(eco.cells[hit.index]):'';
  canvas.style.cursor=hit?(held?'grabbing':'crosshair'):'default';
  if(now>noticeUntil)notice.textContent='';
  if(notice.textContent&&noticeIndex!==null){const p=scene.project(noticeIndex);notice.style.left=Math.max(115,Math.min(innerWidth-115,p.x))+'px';notice.style.top=Math.max(100,Math.min(innerHeight-190,p.y-55))+'px';}
  else{notice.style.left='50%';notice.style.top='24%';}
  if(now-lastSave>1000){save();lastSave=now;if(storageError){notice.textContent='本机存储不可用，改变尚未保存';noticeUntil=now+1200;noticeIndex=null;}}
  scene.render();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__reactionStudy={snapshot:()=>structuredClone(eco),pose:()=>scene.pose(),project:index=>scene.project(index),pick:(x,y)=>scene.pick(x,y),paused:()=>paused,stats:()=>scene.stats(),variant};
