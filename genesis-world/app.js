import {NODES,MATERIALS,createWorld,createObserver,restoreWorld,restoreObserver,observe,act,advance,inscribe,traces,eventLabel,membership,weather} from './model.js';
import {makeScene} from './scene.js';
import {PASSAGE_KEY,PASSAGES,kindOf,createPassages,restorePassages,coherentPassages,collectPassages,actOnPassage,passageLabel} from './passages.js';
import {evolveStudies} from '../genesis-entry/model.js';
import {RECOGNITION_KEY} from './recognition.js';
import {CONTINUITY_KEY,CONTINUITY_SOURCE} from './continuity-scene.js';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),grid=params.get('field')==='grid',partsStudy=!grid&&params.get('study')==='parts',integrated=!grid&&!partsStudy&&params.get('world')!=='legacy',natural=integrated&&params.get('world')!=='mainline-v6',continuity=natural&&params.get('study')==='continuous',KEY=continuity?CONTINUITY_KEY:natural?RECOGNITION_KEY:integrated?PASSAGE_KEY:grid?'graybox-genesis-framework-v2':partsStudy?'graybox-genesis-parts-wip-v1':'graybox-genesis-passage-v5',review=params.has('seed');
const read=key=>{try{return JSON.parse(localStorage.getItem(key));}catch{return null;}};
const fixture=await fetch(grid?'../genesis-lab/fixture.json':'field.json').then(r=>{if(!r.ok)throw Error('物质数据无法载入');return r.json();});
const current=review?null:read(KEY),mainline=review?null:read(PASSAGE_KEY),passage=review?null:read('graybox-genesis-passage-v5'),scale=review?null:read('graybox-genesis-scale-v4'),spatial=review?null:read('graybox-genesis-spatial-v3'),stored=review?null:current??(continuity?read(RECOGNITION_KEY):null)??(natural?mainline:null)??(!grid?(partsStudy?scale??spatial:passage??scale??spatial):null)??read('graybox-genesis-framework-v2')??read('graybox-genesis-framework-v1');
let world=restoreWorld(stored?.world,fixture)||createWorld(fixture,review?Number(params.get('seed'))>>>0:crypto.getRandomValues(new Uint32Array(1))[0],review?null:read('graybox-g1-reaction-study-v2'));
const studySource=current&&Number.isInteger(current.studySource)&&world.eco.cells[current.studySource]&&!kindOf(current.studySource)?current.studySource:world.eco.cells[CONTINUITY_SOURCE].alive?CONTINUITY_SOURCE:Math.max(0,world.eco.cells.findIndex((c,i)=>c.alive&&!kindOf(i)));
let observer=!grid&&!current&&!mainline&&!passage&&!scale&&!spatial?createObserver():restoreObserver(stored?.observer,fixture);if(observer.tool==='wet'&&!continuity)observer.tool='touch';if(continuity){observer.mode='act';if(!['wet','seed'].includes(observer.tool))observer.tool='wet';}
let passages=integrated?restorePassages(stored?.passages,world.eco.tick):null;
if(integrated&&!coherentPassages(world,passages)){passages=createPassages();world.passageSeq=0;}
if(natural)observer.intent??='space';
let paused=stored?.paused===true,scene;
try{scene=makeScene($('world-view'),fixture,{partsStudy,passages,natural,continuity,continuitySource:studySource});}catch(error){$('failure').hidden=false;$('failure').textContent='无法启动三维草模：'+error.message;throw error;}
if(partsStudy)document.querySelector('.brand small').textContent='两级构成实验 · WIP';
scene.update(world,observer);if(observer.camera)scene.restore(observer.camera);else if(natural)scene.restore({...scene.pose(),target:fixture.cells[observer.focus].position});
if(continuity){document.body.classList.add('continuity-study');document.querySelector('.brand small').textContent='连续阅览样片';$('simple-tools').hidden=false;document.querySelector('.navigation').textContent='滚轮 / 捏合接近与远离 · 右键拖动 / 双指转向 · W-S 前进后退';$('study-home').hidden=false;$('study-history').hidden=false;if(!current){observer.focus=studySource;observer.intent='space';observer.scope=[];scene.update(world,observer);scene.restore(scene.continuityStart(3));}}
let displayTravel=observer.travel,transition=null,poseReturn=null,choiceOpen=false,choiceKey='',selected=false,held=false,acted=false,multiGesture=false,pointers=new Map(),start=null,pointer=null,lastAction=0,direction=0,last=performance.now(),accumulator=0,lastSave=0,lastSeq=world.seq,noticeUntil=0,storageError=false,openNote=null,selectionPath=[],gesture=null,actionReady=0,lastScaleView='',selectionPlace=null,selectedFragment=null;
function save(){
 if(review)return;
 observer=observe(observer,'camera',scene.pose(),fixture);
 try{localStorage.setItem(KEY,JSON.stringify({world,...(continuity?{studySource}:{}),observer:{...observer,travel:displayTravel},...(passages?{passages}:{}),paused}));storageError=false;}
 catch{storageError=true;say('本机存储不可用，当前变化尚未保存');}
}
function say(text){$('notice').textContent=text;noticeUntil=performance.now()+4000;}
function updateObserver(type,value){observer=observe(observer,type,value,fixture);scene.setMode(observer.mode);renderUI();save();}
function release(){held=false;direction=0;pointers.clear();gesture=null;scene.stopFlight();}
function jump(node,focus=observer.focus,resetScope=false,path=[],place=null,visit=false){
 release();observer=observe(observer,'camera',scene.pose(),fixture);observer=observe(observer,'jump',node,fixture);
 observer=observe(observer,'focus',focus,fixture);if(natural)observer.intent=node===0?'time':node===1?'rules':'space';if(resetScope)observer.scope=[];
 selectionPath=[...path];selectionPlace=place;scene.beginNavigation(node,focus,path,place,visit);
 poseReturn=null;transition={from:displayTravel,to:node,start:performance.now(),duration:natural&&node<2?350:Math.max(1200,Math.abs(displayTravel-node)*550)};renderUI();save();
}
function back(){release();scene.cancelNavigation();const from=scene.pose();observer=observe(observer,'back',null,fixture);transition={from:displayTravel,to:observer.travel,start:performance.now(),duration:1200};poseReturn=observer.camera?{from,to:scene.resolvePose(observer.camera),start:performance.now()}:null;renderUI();save();}
function close(id){$(id).close();release();save();}
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>close(b.dataset.close);
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('cancel',()=>{release();save();});
function open(id){release();$(id).showModal();}
function renderUI(){
 const rec=scene.recognition(),active=scene.passage(),detail=scene.detail(),node=natural?NODES[rec?.nodeView??Math.round(displayTravel)]:detail?.depth?{name:detail.depth===1?'表面':'材料',object:'同一来源的局部构成',limit:NODES[7].limit}:NODES[Math.round(displayTravel)],c=world.eco.cells[observer.focus],w=weather(world);
 $('where').textContent=node.name+' ⌄';$('node-name').textContent=node.name;$('node-object').textContent=node.object;$('node-limit').textContent=node.limit;
 $('scope').textContent=active?'同一物质场 / '+({outside:'外侧',dark:'边界厚度之中',inside:'内部',opening:'缺口之中'})[active.phase]:detail?.depth?'同一物质场 / '+detail.source+' / '+(detail.depth===1?'表面构成':'材料局部'):observer.scope.length?'物质场 / 局部 '+observer.scope.length+' · '+membership(fixture,observer).length+' 个基底位置':'同一物质场';
 $('back').hidden=!observer.trail.length;$('pause').textContent=paused?'▷':'Ⅱ';$('pause').setAttribute('aria-label',paused?'继续世界':'暂停世界');
 $('time').textContent=(paused?'时间已暂停':'世界在演化')+' · '+Math.floor(world.eco.tick/8)+' 秒';
 $('weather').textContent=w.label+(w.raining?' · 雨水正在浸润暴露处':'');
 $('traces').textContent='痕迹'+(world.seq?' · '+world.seq:'');
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===observer.mode));
 $('material').textContent=selected?(active?.source===observer.focus?active.name+' · ':'')+MATERIALS[c.kind]+' · '+(!c.alive?'已松脱':c.wet>.12?'湿润':'干燥')+(c.seeded?' · 种子附着':c.growth>0?' · 有生长':''):'';
 $('selection').hidden=!selected;$('exit').hidden=!observer.scope.length;$('enter').disabled=observer.scope.length>=8||observer.scope.at(-1)===observer.focus;
 const hints={observe:'观察这个世界如何变化，再选择是否介入',act:({touch:'按住一处磨蚀',wet:'按住一处浸润',seed:'点一下留下种子，观察这一轮天气的后果'})[observer.tool],leave:'点选一处，把字条留在世界中'};
 const localHints=active?{
  boundary:{observe:'继续前进穿过边界；可随时后退',act:active.phase==='inside'?'点选内部连接点，观察传播；后退能看到外侧回声':'继续靠近并穿过边界，内部连接可以被作用'},
  aperture:{observe:'表面会阻挡；从已有缺口观看，或高速前进撞开它',act:'点选表面切开缺口，再从那里看或穿过'},
  fracture:{observe:active.object.broken?'碎片仍在这里，离开后也会继续运动':'低速接近会被挡住；持续前进形成冲击',act:active.object.broken?(selectedFragment===null?'依次点两片，建立会牵动它们的连接':'再点另一片，留下连接'):'持续前进冲击对象，碎片随后可以重新连接'}
 }[active.kind]:null;
 $('hint').textContent=paused&&observer.mode==='act'?'时间已暂停；继续世界后才能作用':localHints?.[observer.mode]??hints[observer.mode];
 if(active)$('node-object').textContent=active.name;if(natural&&rec?.intent==='space')$('scope').textContent=(rec.namespace==='interior'?'物质内部 / ':'同一物质场 / ')+({2:'连接与聚集',3:'正在接近区域边界',4:'局部邻接',5:'对象整体',6:'接近表面',7:'同一表面的性质'})[rec.nodeView];
 $('enter').textContent=integrated&&kindOf(observer.focus)?'靠近外侧':natural?'靠近此处':'进入局部';
 const localAct=!!active&&observer.mode==='act',nextChoiceKey=choiceOpen+':'+observer.mode+':'+localAct;
 if(choiceKey!==nextChoiceKey){
 $('choices').replaceChildren();choiceKey=nextChoiceKey;
 if(choiceOpen&&observer.mode!=='leave'&&!localAct){
  const values=observer.mode==='observe'?[['form','形态'],['water','水分'],['lineage','来源']]:[['touch','磨蚀'],['seed','播撒']];
  for(const [value,label] of values){const b=document.createElement('button');b.textContent=label;b.dataset.choice=value;b.setAttribute('aria-pressed',value===(observer.mode==='observe'?observer.lens:observer.tool));b.onclick=()=>updateObserver(observer.mode==='observe'?'lens':'tool',value);$('choices').append(b);}
 }
 }
 if(continuity){$('where').textContent='探索 ⌄';$('scope').textContent='';$('node-name').textContent='';$('node-object').textContent='';$('hint').textContent=!world.eco.cells[studySource].alive?'原材料已松脱，可从探索查看实际痕迹':paused?'已暂停':observer.tool==='seed'?'点一下播撒 · 湿润处会生长，干燥处会失败':'按住材料浸润';document.querySelectorAll('[data-simple]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.simple===observer.tool));}
 $('choices').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.choice===(observer.mode==='observe'?observer.lens:observer.tool)));
 document.querySelectorAll('[data-node]').forEach(b=>b.setAttribute('aria-current',Number(b.dataset.node)===(rec?.nodeView??Math.round(observer.travel))));
}
NODES.forEach((node,index)=>{const b=document.createElement('button');b.dataset.node=index;b.textContent=node.name;const sub=document.createElement('small');sub.textContent=node.object;b.append(sub);b.onclick=()=>{jump(index);close('atlas');};$('destinations').append(b);});
if(integrated){$('objects').hidden=false;for(const [kind,spec] of Object.entries(PASSAGES)){const b=document.createElement('button');b.dataset.object=kind;b.textContent=spec.name;b.onclick=()=>{jump(5,spec.source,true,[],null,true);close('atlas');};$('object-destinations').append(b);}}
$('study-home').onclick=()=>{release();observer=observe(observer,'camera',scene.pose(),fixture);observer.trail.push({travel:observer.travel,focus:observer.focus,scope:[...observer.scope],lens:observer.lens,camera:structuredClone(observer.camera),intent:observer.intent});observer.trail=observer.trail.slice(-24);observer.focus=studySource;observer.intent='space';observer.scope=[];scene.continuityHome(3);transition={from:displayTravel,to:observer.travel,start:performance.now(),duration:1600};close('atlas');renderUI();save();};
for(const b of document.querySelectorAll('[data-simple]'))b.onclick=()=>{release();updateObserver('tool',b.dataset.simple);updateObserver('mode','act');};
$('study-history').onclick=()=>{close('atlas');showHistory();};
$('where').onclick=()=>{renderUI();open('atlas');};$('back').onclick=back;
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{release();choiceOpen=observer.mode===b.dataset.mode?!choiceOpen:true;updateObserver('mode',b.dataset.mode);};
$('pause').onclick=()=>{paused=!paused;release();accumulator=0;renderUI();save();};
$('enter').onclick=()=>{if(integrated&&kindOf(observer.focus)){jump(5,observer.focus,true,[],null,true);return;}observer=observe(observer,'camera',scene.pose(),fixture);updateObserver('enter');scene.beginNavigation(observer.travel,observer.focus);transition={from:displayTravel,to:observer.travel,start:performance.now(),duration:1200};save();};
$('exit').onclick=()=>{updateObserver('exit');if(natural){jump(2,observer.focus,true);return;}save();};
function showHistory(index=null){
 $('history-scope').textContent=index===null?'整个物质场 · 只含已发生的事件':MATERIALS[world.eco.cells[index].kind]+' · 此处的事件与来源';
 $('events').replaceChildren();const events=traces(world,index).slice(0,30);
 if(!events.length){const li=document.createElement('li');li.textContent='此范围还没有记录到作用。';$('events').append(li);}
 for(const e of events){
  const li=document.createElement('li'),body=document.createElement('div'),p=document.createElement('p'),meta=document.createElement('small'),button=document.createElement('button');
  p.textContent=passageLabel(e)??eventLabel(e);meta.textContent='t '+(e.tick/8).toFixed(1)+'s · '+(e.actor==='world'?'世界变化':'访客作用')+(e.target!==null?' · 来源 '+fixture.cells[e.target].id:'')+(e.from?' · 来自 '+e.from:'');body.append(p,meta);
  button.textContent=e.kind==='inscribe'?'查看字条':'回到发生处';button.onclick=()=>{close('history');if(e.note)showNote(e.note);else goTo(e.target,e.path??[],e.place??null);};li.append(body);if(e.target!==null)li.append(button);$('events').append(li);
 }open('history');
}
function goTo(index,path=[],place=null){
 selected=true;jump(5,index,true,path,place,!!kindOf(index));
 say('回到发生处；时间和物质不会倒退');
}
$('traces').onclick=()=>showHistory();$('source').onclick=()=>showHistory(observer.focus);
function showNote(id){
 const note=world.notes.find(n=>n.id===id);if(!note)return;openNote=note;
 $('note-body').textContent=note.text;$('note-provenance').textContent='访客字条 · t '+(note.tick/8).toFixed(1)+'s · 附着来源 '+note.source+(note.path?.length?' · 局部构成':'');open('note-reader');
}
$('note-origin').onclick=()=>{close('note-reader');goTo(openNote.target,openNote.path??[],openNote.place??null);};
$('write').onsubmit=e=>{
 e.preventDefault();try{const note=inscribe(world,fixture,observer.focus,$('note-text').value,selectionPath);if(passages&&selectionPlace){note.place=structuredClone(selectionPlace);world.events.at(-1).place=structuredClone(selectionPlace);}close('composer');$('note-text').value='';lastSeq=world.seq;say('字条已留在此处，换个节点后仍可回来');scene.update(world,{...observer,travel:displayTravel});save();renderUI();showNote(note.id);}catch(error){$('write-error').textContent=error.message;}
};
function apply(now,force=false){
 if(!force&&now<actionReady)return;
 if(paused||!pointer||(observer.tool==='seed'&&acted))return;
 const hit=scene.pick(pointer.x,pointer.y);if(!hit||hit.kind==='relation'||hit.passage&&acted)return;acted=true;
 if(hit.passage){
  observer=observe(observer,'focus',hit.index,fixture);selected=true;selectionPlace=hit.place;
  const result=actOnPassage(passages,hit,world.eco.tick,selectedFragment);selectedFragment=result.selected;scene.passageSelect(selectedFragment);
  if(result.changed){collectPassages(world,passages);lastSeq=world.seq;scene.update(world,{...observer,travel:displayTravel});say(passageLabel(world.events.at(-1)));save();}
  else if(selectedFragment!==null)say('已选一片，再点另一片建立连接');
  renderUI();return;
 }
 observer=observe(observer,'focus',hit.index,fixture);selectionPath=hit.path??[];selectionPlace=hit.place??null;selected=true;
 if(act(world,fixture,hit.index,observer.tool,selectionPath)){if(continuity&&hit.index===studySource){const address=scene.continuityAddress(hit.point);world.continuity117??={};world.continuity117[observer.tool]=address;const event=world.events.at(-1);if(event?.actor==='visitor')event.surface117=address;}lastAction=now;scene.update(world,{...observer,travel:displayTravel});renderUI();}
}
const canvas=$('world-view');
function moveScale(amount,x,y){if(natural)observer.intent='space';const anchor=scene.dolly(amount,x,y);if(anchor){observer=observe(observer,'focus',anchor.root,fixture);selectionPath=[...anchor.path];}}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{e.preventDefault();if(document.querySelector('dialog[open]'))return;held=false;direction=0;transition=null;poseReturn=null;moveScale(Math.max(-.6,Math.min(.6,-e.deltaY*(e.deltaMode===1?.04:.003))),e.clientX,e.clientY);},{passive:false});
const pair=()=>{const a=[...pointers.values()];return a.length<2?null:{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,span:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)};};
canvas.addEventListener('pointerdown',e=>{
 if(document.querySelector('dialog[open]'))return;
 if(!pointers.size)multiGesture=false;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});pointer={x:e.clientX,y:e.clientY};start={...pointer};acted=false;gesture=pair();
 if(pointers.size>1){multiGesture=true;held=false;direction=0;transition=null;poseReturn=null;}
 else{held=e.button===0&&observer.mode==='act';actionReady=performance.now()+(e.pointerType==='touch'?180:0);lastAction=performance.now()-90;}
 canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
 const previous=pointers.get(e.pointerId);pointer={x:e.clientX,y:e.clientY};if(previous)pointers.set(e.pointerId,pointer);
 const next=pair();if(next&&gesture){held=false;if(gesture.span>8&&next.span>8)moveScale(Math.log(next.span/gesture.span),next.x,next.y);const dx=next.x-gesture.x,dy=next.y-gesture.y;if(Math.hypot(dx,dy)>1)scene.rotate(dx,dy,true);gesture=next;}
 else if(previous&&(e.buttons===2||observer.mode==='observe')&&!multiGesture){transition=null;poseReturn=null;scene.rotate(e.clientX-previous.x,e.clientY-previous.y);}
 const hit=scene.pick(e.clientX,e.clientY);scene.select(hit?.index??null);if(continuity)canvas.style.cursor=hit&&hit.kind!=='relation'?'crosshair':'grab';
});
canvas.addEventListener('pointerup',e=>{
 const primary=pointers.has(e.pointerId)&&pointers.size===1,click=primary&&!multiGesture&&start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<7&&e.button===0;
 if(held&&!acted&&!multiGesture)apply(performance.now(),click);
 if(click&&observer.mode!=='act'){
  const hit=scene.pick(e.clientX,e.clientY);if(hit){observer=observe(observer,'focus',hit.index,fixture);selectionPath=hit.path??[];selectionPlace=hit.place??null;selected=true;
   if(hit.note&&observer.mode==='observe')showNote(hit.note);
    else if(observer.mode==='leave'&&hit.kind!=='relation'){$('write-error').textContent='';open('composer');}
  }
 }
 pointers.delete(e.pointerId);gesture=pair();held=false;start=null;renderUI();save();
});
canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',()=>{held=false;});
canvas.addEventListener('pointerleave',()=>scene.select(null));
function startCruise(d){if(natural)observer.intent='space';direction=d;transition=null;scene.cancelNavigation();poseReturn=null;held=false;}
for(const [id,d] of [['outward',-1],['inward',1]]){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();$('atlas').close();startCruise(d);});}
addEventListener('pointerup',()=>{if(direction){direction=0;save();}});addEventListener('pointercancel',release);
addEventListener('keydown',e=>{
 if(e.target.matches('textarea,input')||e.metaKey||e.ctrlKey||e.altKey)return;
 if(document.querySelector('dialog[open]')&&!$('atlas').open)return;
 if(['w','s'].includes((e.code==='KeyW'?'w':e.code==='KeyS'?'s':e.key.toLowerCase()))){e.preventDefault();if($('atlas').open)$('atlas').close();startCruise((e.code==='KeyW'?'w':e.code==='KeyS'?'s':e.key.toLowerCase())==='w'?1:-1);}
});
addEventListener('keyup',e=>{if(['w','s'].includes((e.code==='KeyW'?'w':e.code==='KeyS'?'s':e.key.toLowerCase()))){direction=0;save();}});
addEventListener('blur',()=>{release();save();});document.addEventListener('visibilitychange',()=>{release();save();last=performance.now();accumulator=0;});addEventListener('pagehide',save);
renderUI();scene.setMode(observer.mode);
function frame(now){
 const dt=Math.min((now-last)/1000,.15);last=now;
 if(!document.hidden){
  if(transition){transition.elapsed=(transition.elapsed??0)+Math.min(dt,.05)*1000;const p=Math.min(1,transition.elapsed/transition.duration),ease=p*p*(3-2*p);if(!natural)displayTravel=transition.from+(transition.to-transition.from)*ease;scene.navigate(ease);renderUI();if(p===1)transition=null;}
  if(!paused){
   accumulator+=dt;if(held&&pointers.size===1&&now-lastAction>130)apply(now);
   while(accumulator>=.125){advance(world,fixture);if(passages)evolveStudies(passages);accumulator-=.125;}
   const events=world.events.filter(e=>e.id>lastSeq&&!['touch','wet'].includes(e.kind));
   if(events.length)say(eventLabel(events.at(-1)));
   if(events.some(e=>e.kind==='fracture'))held=false;lastSeq=world.seq;
  }
  if(!transition&&!poseReturn)scene.cruise(dt,direction,paused);
  if(poseReturn){poseReturn.elapsed=(poseReturn.elapsed??0)+Math.min(dt,.05)*1000;const p=Math.min(1,poseReturn.elapsed/1200),ease=p*p*(3-2*p);scene.restore({position:poseReturn.from.position.map((v,k)=>v+(poseReturn.to.position[k]-v)*ease),target:poseReturn.from.target.map((v,k)=>v+(poseReturn.to.target[k]-v)*ease),frame:poseReturn.to.frame});if(p===1)poseReturn=null;}
  if(passages){const seq=world.seq;collectPassages(world,passages);if(world.seq!==seq){say(passageLabel(world.events.at(-1)));lastSeq=world.seq;save();}}
  scene.update(world,{...observer,travel:displayTravel});
  if(natural){const rec=scene.recognition();displayTravel=rec.intent==='space'?rec.level:rec.nodeView;observer.travel=displayTravel;}
  const view=scene.detail(),viewKey=(natural?scene.recognition().nodeView+':':'')+view.root+':'+view.depth+':'+(scene.passage()?.kind??'')+':'+(scene.passage()?.phase??'');if(viewKey!==lastScaleView){lastScaleView=viewKey;renderUI();}
  scene.render();
  $('rule-labels').hidden=natural||Math.abs(displayTravel-1)>.05;
  if(!$('rule-labels').hidden)scene.ruleLabels().forEach((p,i)=>{const label=$('rule-labels').children[i];label.hidden=!p.visible;label.style.left=p.x+'px';label.style.top=(p.y+14)+'px';});
 }
 if(now>noticeUntil&&!storageError)$('notice').textContent='';
 if(now-lastSave>1000){save();renderUI();lastSave=now;}
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__genesisWorld={continuityRayCheck:scene.continuityRayCheck,snapshot:()=>structuredClone({world,observer,paused,...(passages?{passages}:{})}),passageProject:scene.passageProject,project:i=>scene.project(i),pick:(x,y)=>scene.pick(x,y),pose:()=>scene.pose(),stats:()=>scene.stats(),travel:()=>displayTravel,storageKey:KEY};
