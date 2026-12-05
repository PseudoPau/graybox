import {SLICE,SCENES,ARCHIVE,STUDY} from './config.js';
import {advance,clamp,createNavigation,look,stop} from './model.js';

const $=s=>document.querySelector(s),state=createNavigation();
const canvas=$('#scene'),dialog=$('#reader'),onboarding=$('#onboarding');
const held=new Set();let wheel=0,wheelUntil=0,pointer={x:0,y:0,until:0},raf=0,last=0,lastInput=performance.now(),world,suspended=false,disposed=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const keyMap={w:-1,arrowup:-1,s:1,arrowdown:1};
let firstVisit=true;try{firstVisit=localStorage.getItem('graybox-final-instructions')!=='seen';}catch{}
onboarding.hidden=!firstVisit;
$('#ruler-max').textContent=SLICE.max===0?'10⁰':`10⁺${SLICE.max}`;
$('#scale-material').textContent=STUDY.legend;
$('#scene').setAttribute('aria-label',`${STUDY.title}，使用 W 深入与 S 退远`);
if(STUDY.squareEntry)$('#entry-hint').textContent=STUDY.finiteObservation?'轻移视点，发现方块的接缝。向内接近，进入材料。':STUDY.perception?'从方块出发。轻移鼠标，观察右侧图面的遮挡与对齐。':'从方块出发。向内进入材料，向外看见悬置它的场所。';
else{$('#entry-hint').textContent='第一轮纸层与纤维的连续尺度研究。';$('.location .eyebrow').textContent='A STUDY IN CONTINUITY · 01';$('.wordmark').href='./index.html?study=paper';}
if(STUDY.finiteObservation)$('.location .eyebrow').textContent='A STUDY IN CONTINUITY · 04';
else if(STUDY.perception){$('.location .eyebrow').textContent='A STUDY IN CONTINUITY · 03';$('.wordmark').href='./index.html?study=perception';}
else if(STUDY.squareEntry)$('.wordmark').href='./index.html?study=square';
const isEditing=target=>target instanceof Element&&!!target.closest('input,textarea,select,[contenteditable="true"]');
function resetInputs(){held.clear();wheel=0;wheelUntil=0;pointer={x:0,y:0,until:0};stop(state);}
function inputAxis(){let sum=0;for(const value of held)sum+=keyMap[value]??0;return clamp(sum,-1,1);}
function wake(){if(!raf&&!document.hidden&&!disposed){last=performance.now();raf=requestAnimationFrame(tick);}}
function activity(){lastInput=performance.now();document.body.classList.remove('idle');wake();}
function hideInstructions(){onboarding.hidden=true;try{localStorage.setItem('graybox-final-instructions','seen');}catch{}}
function sync(){
  $('#exponent').textContent=Math.abs(state.exponent)<.005?'0.00':state.exponent.toFixed(2).replace('-','−');
  $('#marker').style.top=`${(SLICE.max-state.exponent)/(SLICE.max-SLICE.min)*100}%`;
  const nearest=SCENES.reduce((a,b)=>Math.abs(b.exponent-state.exponent)<Math.abs(a.exponent-state.exponent)?b:a);
  const [title,subtitle]=(STUDY.squareEntry&&state.exponent>.28?'悬置的场所 / A place in suspension':nearest.title).split(' / ');$('#place').textContent=title;$('#subtitle').textContent=subtitle;
  $('#boundary').textContent=state.exponent<=SLICE.min+.002?'已到达样片内侧 · 10⁻³　按 S / ↓ 沿原路返回':state.exponent>=SLICE.max-.002&&onboarding.hidden?(STUDY.squareEntry?'悬置场所的外部 · 已到样片边缘　按 W / ↑ 返回方块':'样片从 10⁰ 开始 · 按 W / ↑ 深入纸张内部'):'';
}
function tick(now){
  raf=0;const dt=Math.min((now-last)/1000,.05);last=now;
  if(!suspended&&!dialog.open){
    if(now>wheelUntil)wheel=0;
    const axis=inputAxis()||wheel;advance(state,axis,dt,reduced.matches);
    const observing=now<pointer.until;look(state,observing?pointer.x:0,observing?pointer.y:0,dt);
  }
  sync();world?.render(state);
  const moving=Math.abs(state.velocity)>.0001||Math.abs(state.yaw)>.0001||Math.abs(state.pitch)>.0001;
  if(now-lastInput>4000)document.body.classList.add('idle');
  if(!suspended&&!dialog.open&&(moving||held.size||wheel||now<pointer.until||now-lastInput<4500))raf=requestAnimationFrame(tick);
}
window.addEventListener('keydown',event=>{
  if(dialog.open||suspended||isEditing(event.target))return;
  const key=event.key.toLowerCase();if(!(key in keyMap))return;
  event.preventDefault();held.add(key);hideInstructions();activity();
});
window.addEventListener('keyup',event=>{const key=event.key.toLowerCase();if(key in keyMap){held.delete(key);wake();}});
canvas.addEventListener('wheel',event=>{
  if(dialog.open||suspended||event.ctrlKey||isEditing(event.target))return;
  event.preventDefault();const unit=event.deltaMode===1?16:event.deltaMode===2?innerHeight:1;
  const delta=event.deltaY*unit;if(!delta)return;
  wheel=-Math.sign(delta)*clamp(Math.abs(delta)/45,.18,1);wheelUntil=performance.now()+120;hideInstructions();activity();
},{passive:false});
canvas.addEventListener('pointermove',event=>{
  if(dialog.open||suspended||event.pointerType==='touch')return;
  pointer={x:(event.clientX/innerWidth-.5)*2,y:(event.clientY/innerHeight-.5)*2,until:performance.now()+650};activity();
});
canvas.addEventListener('pointerleave',()=>{pointer.until=0;wake();});
for(const [id,key] of [['inward','w'],['outward','s']]){
  const button=$(`#${id}`);let activePointer=null;
  button.addEventListener('pointerdown',event=>{if(dialog.open||suspended)return;event.preventDefault();activePointer=event.pointerId;button.setPointerCapture(event.pointerId);held.add(key);hideInstructions();activity();});
  const release=()=>{activePointer=null;held.delete(key);wake();};
  button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',()=>{if(activePointer!==null)release();});
}
$('#begin').addEventListener('click',()=>{hideInstructions();activity();});
$('#help').addEventListener('click',()=>{resetInputs();onboarding.hidden=!onboarding.hidden;activity();});
function suspend(){resetInputs();suspended=true;if(raf)cancelAnimationFrame(raf);raf=0;}
function resume(){suspended=false;activity();}
window.addEventListener('blur',suspend);window.addEventListener('focus',resume);
document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
window.addEventListener('resize',()=>{world?.resize();wake();});
function paragraph(text,className){const p=document.createElement('p');p.textContent=text;if(className)p.className=className;return p;}
function read(title,content){resetInputs();$('#reader-title').textContent=title;$('#reader-content').replaceChildren(...content);dialog.showModal();$('#close').focus();wake();}
$('#about').addEventListener('click',()=>read('Graybox / Final Edition',[
  paragraph('一个在尺度之间航行的数字艺术作品。你没有实体身体，只有接近、退远与有限的观察。'),
  paragraph(`当前为 Stage 01 可体验样片：${STUDY.description}中间结构由固定种子生成，随同一个尺度参数分解与重组。公式与文字是本次新生成的试验材料。`),
  paragraph('黑色方块与悬置场所依据作者补充的创作起点进行构图研究，使用新生成的几何与材料，尚非最早原型的复原。场所外部仅增加局部观察余量，未扩展完整宏观世界。'),
  ...(STUDY.perception?[paragraph('这是被否定的第三轮表达，供过程对照。作者指出原作是 diagram，图页简陋，缩进模型后无法看清；当前默认 World 已更换方法。','notice'),paragraph('此轮把原事件坐标图作为后层图面，前面是新生成的取景线、半透明面和遮挡片。轻移鼠标产生受限视差，停下后视点回正；在入口等参考位置，图面重新对齐。航行坐标独立。')]:[]),
  ...(STUDY.finiteObservation?[paragraph('黑色方块由不同前后位置的表面构成；在入口正视时拼成完整图像。轻移视点，接缝、切边与被遮住的材料显露；停下后回正。接近时表面逐渐分开，反向返回入口时重新拼合。原事件坐标 diagram 保留在档案中供完整阅读。')]:[]),
  paragraph('完整尺度范围 10⁹ 至 10⁻⁹、立体 Evidence Map 与真实公共留言板尚未完成。当前两端只是样片边界；无提交留言、声音或发布完成的宣称。','notice'),
  paragraph('W / ↑ 深入；S / ↓ 退远；向下滚动深入，向上滚动退远。松开即减速。轻移鼠标观察，停下自动回正。关闭阅读后停留在原尺度。'),
  paragraph('制作：PseudoPau。Graybox Final Edition，2026。')
]));
$('#archive').addEventListener('click',()=>{
  const grid=document.createElement('div');grid.className='archive-grid';
  for(const item of ARCHIVE){
    const article=document.createElement('article');article.className='archive-item';
    article.append(paragraph(item.category,'eyebrow'));
    if(item.image){const img=document.createElement('img');img.loading='lazy';img.src=item.image;img.alt=item.title;article.append(img);}
    const h=document.createElement('h3');h.textContent=item.title;article.append(h);
    const small=document.createElement('small');small.textContent=`${item.date} · ${item.type}`;article.append(small,paragraph(item.question),paragraph(item.relation));
    const source=document.createElement('code');source.textContent=item.source;article.append(source);
    if(item.href){const link=document.createElement('a');link.href=item.href;link.target='_blank';link.rel='noopener';link.textContent='打开原始材料 ↗';article.append(document.createElement('br'),document.createElement('br'),link);}
    grid.append(article);
  }
  read('Evidence Map / 档案来源预览',[paragraph('这是已核对来源的平面索引。立体布局、聚焦和关系浏览将在 Stage 03 完成；缺失内容明确列出，未用推测补写历史。','notice'),grid]);
});
$('#close').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{resetInputs();activity();});
dialog.addEventListener('wheel',event=>event.stopPropagation());
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();suspend();$('#failure').hidden=false;$('#failure').textContent='图形上下文已中断。请刷新页面重新进入样片。';});
try{
  const {createWorld}=await import('./scene.js');world=createWorld(canvas,{invalidate:wake});sync();wake();
  // Read-only diagnostics. Ordinary visitors cannot seek or mutate scale through UI.
  window.grayboxFinal={snapshot:()=>({...state,study:STUDY.key,bounds:{min:SLICE.min,max:SLICE.max},axis:inputAxis(),dialog:dialog.open,performance:world.snapshot()})};
}catch(error){$('#failure').hidden=false;$('#failure').textContent='无法初始化空间渲染。请使用支持 WebGL 2 的浏览器后刷新。';console.error(error);}
window.addEventListener('pagehide',event=>{suspend();if(!event.persisted){world?.dispose();disposed=true;}});
window.addEventListener('pageshow',event=>{if(event.persisted)resume();});
