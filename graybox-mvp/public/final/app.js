import {SLICE,SCENES,ARCHIVE,STUDY} from './config.js';
import {advance,clamp,createNavigation,look,stop} from './model.js';
import {experienceAt} from './experience-score.js';
import {genealogyAt} from './genealogy-model.js';
import {createLedgerReader} from './ledger-reader.js';

const $=s=>document.querySelector(s),state=createNavigation();
const canvas=$('#scene'),dialog=$('#reader'),onboarding=$('#onboarding');
canvas.tabIndex=-1;
const held=new Set();let wheel=0,wheelUntil=0,pointer={x:0,y:0,until:0},raf=0,last=0,lastInput=performance.now(),world,mapView=null,mapRequest=0,ledgerReader=null,suspended=false,disposed=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if((STUDY.spatial||STUDY.genealogy)&&new URLSearchParams(location.search).get('ui')==='0')document.body.classList.add('review-no-ui');
const keyMap={w:-1,arrowup:-1,s:1,arrowdown:1};
let firstVisit=true;try{firstVisit=localStorage.getItem('graybox-final-instructions')!=='seen';}catch{}
onboarding.hidden=!firstVisit;
$('#ruler-max').textContent=SLICE.max===0?'10⁰':`10⁺${SLICE.max}`;
$('#ruler-min').textContent=STUDY.rhythm?'10⁻²·²':STUDY.fieldStudy?'10⁻¹':STUDY.fullWorld?'10⁻⁹':'10⁻³';
$('#scale-material').textContent=STUDY.legend;
$('#scene').setAttribute('aria-label',`${STUDY.title}，使用 W 深入与 S 退远`);
if(STUDY.squareEntry)$('#entry-hint').textContent=STUDY.finiteObservation?'轻移视点，发现方块的接缝。向内接近，进入材料。':STUDY.perception?'从方块出发。轻移鼠标，观察右侧图面的遮挡与对齐。':'从方块出发。向内进入材料，向外看见悬置它的场所。';
else{$('#entry-hint').textContent='第一轮纸层与纤维的连续尺度研究。';$('.location .eyebrow').textContent='A STUDY IN CONTINUITY · 01';$('.wordmark').href='./index.html?study=paper';}
if(STUDY.fullWorld){$('.location .eyebrow').textContent='THE WORLD / CONTINUOUS SCALE';$('.edition b').textContent='WORLD IN DEVELOPMENT';}
else if(STUDY.finiteObservation){$('.location .eyebrow').textContent='A STUDY IN CONTINUITY · 04';$('.wordmark').href='./index.html?study=surface';}
else if(STUDY.perception){$('.location .eyebrow').textContent='A STUDY IN CONTINUITY · 03';$('.wordmark').href='./index.html?study=perception';}
else if(STUDY.squareEntry)$('.wordmark').href='./index.html?study=square';
if(STUDY.fieldStudy){
  $('.location .eyebrow').textContent='SQUARE / FIELD · TWO SCENES';$('.edition b').textContent='COMPOSITION REVIEW';$('.wordmark').href='./index.html?study=field';
  $('#entry-hint').textContent='先看正方形与悬置场地的比例。按 W 深入材料切层，正方形随尺度改变大小；按 S 返回。';
}
if(STUDY.rhythm){
  $('.location .eyebrow').textContent='EXPERIENCE / RHYTHM · THREE FRAGMENTS';$('.edition b').textContent='RHYTHM STUDY';$('.wordmark').href='./index.html?study=rhythm';
  $('#entry-hint').textContent='持续按 W，经过悬置场地、材料夹层与展开的印迹。留意两次不同的压缩与释放；随时松开或按 S 折返。';
}
if(STUDY.spatial){
  $('.location .eyebrow').textContent='SPATIAL ART · 09';$('.edition b').textContent='SPATIAL REVIEW';$('.wordmark').href='./index.html?study=spatial';
  $('#entry-hint').textContent='按 W 从场地进入材料，再进入由公式构成的空间。随时松开停止、按 S 返回；轻移鼠标观察。';
}
if(STUDY.genealogy){$('.wordmark').href='./index.html';$('.location .eyebrow').textContent='WORLD GENEALOGY · 10';$('.edition b').textContent='WORLD IN DEVELOPMENT';$('#entry-hint').textContent='从黑色物件出发。W 深入它的材料、结构和规则；S 退远，看见场地、地貌、巨构与已知世界的边界。';}
const scoreDebug=(STUDY.rhythm||STUDY.genealogy)&&new URLSearchParams(location.search).get('debug')==='1'?document.body.appendChild(document.createElement('output')):null;
if(scoreDebug){scoreDebug.setAttribute('aria-label','Experience Score diagnostics');scoreDebug.style.cssText='position:fixed;left:30px;bottom:65px;z-index:9;padding:12px;background:#eeeee6dc;color:#263c31;font:12px/1.7 monospace;white-space:pre;pointer-events:none';}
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
  const [title,subtitle]=(STUDY.squareEntry&&!STUDY.fieldStudy&&state.exponent>.28&&state.exponent<.7?'悬置的场所 / A place in suspension':nearest.title).split(' / ');$('#place').textContent=title;$('#subtitle').textContent=subtitle;
  $('#boundary').textContent=STUDY.fullWorld?(state.exponent<=SLICE.min+.002?'已抵达微观边界 · 留言处　按 S / ↓ 返回':state.exponent>=SLICE.max-.002&&onboarding.hidden?'即将离开已知世界 · 航行止于此处　按 W / ↑ 返回':''):(state.exponent<=SLICE.min+.002?'已到达样片内侧 · 10⁻³　按 S / ↓ 沿原路返回':state.exponent>=SLICE.max-.002&&onboarding.hidden?(STUDY.squareEntry?'悬置场所的外部 · 已到样片边缘　按 W / ↑ 返回方块':'样片从 10⁰ 开始 · 按 W / ↑ 深入纸张内部'):'');
  if(STUDY.fieldStudy)$('#boundary').textContent=state.exponent<=SLICE.min+.002?'场景 02 / 材料切层　按 S / ↓ 返回悬置场地':state.exponent>=SLICE.max-.002&&onboarding.hidden?'场景 01 / 场地外部　按 W / ↑ 接近正方形':'';
  if(STUDY.rhythm)$('#boundary').textContent=state.exponent<=SLICE.min+.002?'节奏测试区间的内端 · 印迹展开　按 S / ↓ 折返':state.exponent>=SLICE.max-.002&&onboarding.hidden?'节奏测试区间的外端　按 W / ↑ 进入':'';
  if(STUDY.spatial)$('#boundary').textContent=state.exponent<=SLICE.min+.002?'已抵达关系空间的边界　按 S / ↓ 返回':state.exponent>=SLICE.max-.002&&onboarding.hidden?'已到场地外部　按 W / ↑ 进入':'';
  if(scoreDebug){const e=STUDY.genealogy?genealogyAt(state.exponent,reduced.matches):experienceAt(state.exponent,reduced.matches);scoreDebug.textContent=`${e.event} / ${e.phase}\npressure ${e.pressure.toFixed(2)}   depth ${e.depth.toFixed(2)}\nlight ${e.light.toFixed(2)}   visual rate ${e.visualRate.toFixed(2)}\nnotation ${e.notation.toFixed(2)}   ${STUDY.genealogy?'sections '+e.sectioning.toFixed(2):'skin '+e.skin.toFixed(2)}`;}
}
function tick(now){
  raf=0;const dt=Math.min((now-last)/1000,.05);last=now;
  if(!suspended&&!dialog.open){
    if(now>wheelUntil)wheel=0;
    const axis=inputAxis()||wheel;advance(state,axis,dt,reduced.matches);
    const observing=now<pointer.until;look(state,observing?pointer.x:0,observing?pointer.y:0,dt);
  }
  sync();world?.render(state);
  const boardButton=$('#board-entry');boardButton.hidden=!(STUDY.fullWorld&&state.exponent< -8.65);
  if(!boardButton.hidden){const board=world?.snapshot().board;if(board?.visible){const [a,b]=board.points;boardButton.style.left=`${clamp((a.x+b.x)/2,90,innerWidth-90)}px`;boardButton.style.top=`${clamp(a.y+18,100,innerHeight-170)}px`;}else boardButton.hidden=true;}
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
$('#about').addEventListener('click',()=>{if(STUDY.genealogy){read('Graybox / World Genealogy · 10',[
  paragraph('世界可以相互推导：整体包含局部，物质显露结构，规则成为可以穿越的空间。十九个尺度坐标组织七个主要世界，既穿越物理尺度，也穿越认知尺度。'),
  paragraph('方块是一个层状物件：接近可发现接缝与内部纤维。材料和表征共用同一组曲面、截线、采样点与生成参数；公式沿这些结构生长。'),
  paragraph('W / ↑ 深入，S / ↓ 退远；滚轮与触控板共享这一条尺度轴。松开减速停止，轻移鼠标观察，停止后回正。所有转化均可停留和折返。'),
  paragraph('本轮为完整 +9 至 −9 的低保真谱系制作，尚待体验评价。留言使用可选的真实持久化与人工审核服务；未连接时明确显示不可提交。尚未正式发布。','notice'),
]);return;}if(STUDY.spatial){read('Spatial Art · 三个可进入的空间',[
  paragraph('场地的远方、膜与纤维的内部、由公式生成的关系空间。正方形从物件变成孔洞、材料表面与数学定义域。'),
  paragraph('保留第八轮 Experience Score 与两次可逆跃迁。纤维依附层壁，公式与所生成的曲面共处；没有自动播放，随时停止、反向与有限观察。'),
  paragraph('本轮只制作原来的三个片段。当前速度与约 12／20 秒全区间版本用于体验对照，尚待作者艺术验收。','notice'),
]);return;}if(STUDY.rhythm){read('Experience / Rhythm · 三片段试航',[
  paragraph('悬置场地、压缩的材料内部、展开的印迹。第一处跃迁改变净空与物件／环境关系，第二处将实体表面转译为几何线与符号。'),
  paragraph('Experience Score 沿尺度轴组织压缩、纵深、光线、材质与线索；它们错开变化峰值。视觉尺度有轻微的蓄势与释放，输入轴本身不变。'),
  paragraph('持续按 W 前进以感受节奏，随时松开停止或按 S 反向。没有必须完成的动画；停下后仍是一个可以观察的空间。'),
  paragraph('当前只制作三个相邻片段与两次跃迁，尚待作者评价后推广；不代表完整 World 已完成节奏编排。','notice'),
]);return;}if(STUDY.fieldStudy){read('Square / Field · 两场景确认版',[
  paragraph('正方形是中心主题，尺寸随尺度和场地比例变化。两个场景共用同一条前后轴：悬置场地与材料切层。'),
  paragraph('先确定方形、墙体、台面、切层、线与颜色，再用固定种子增加依附于形体的接缝、颗粒和材料细节。静止、较慢错移和较快分离的构件均由尺度控制，可沿原路复原。'),
  paragraph('马列维奇作为关系语法的参照。这是两个可体验的构成提案，等待作者确认，尚未扩展替换完整 World。','notice'),
  paragraph('W / ↑ 深入至第二场景；S / ↓ 退远和返回。轻移鼠标观察，停止后回正。'),
]);return;}read('Graybox / Final Edition',[
  paragraph('一个在尺度之间航行的数字艺术作品。你没有实体身体，只有接近、退远与有限的观察。'),
  paragraph(`当前为 ${STUDY.fullWorld?'Stage 02 完整尺度轴开发版':'Stage 01 可体验样片'}：${STUDY.description}中间结构由固定种子生成，随同一个尺度参数分解与重组。公式与文字是本次新生成的试验材料。`),
  paragraph(STUDY.fullWorld?'黑色方块与悬置场所延续作者补充的创作起点，向外连接地貌、空间组织和人造宇宙，向内连接纸层、晶体与留言处。构图使用新生成的几何、切片和线场，仍在持续调整。':'黑色方块与悬置场所依据作者补充的创作起点进行构图研究，使用新生成的几何与材料，尚非最早原型的复原。场所外部仅增加局部观察余量，未扩展完整宏观世界。'),
  ...(STUDY.perception?[paragraph('这是被否定的第三轮表达，供过程对照。作者指出原作是 diagram，图页简陋，缩进模型后无法看清；当前默认 World 已更换方法。','notice'),paragraph('此轮把原事件坐标图作为后层图面，前面是新生成的取景线、半透明面和遮挡片。轻移鼠标产生受限视差，停下后视点回正；在入口等参考位置，图面重新对齐。航行坐标独立。')]:[]),
  ...(STUDY.finiteObservation?[paragraph('黑色方块由不同前后位置的表面构成；在入口正视时拼成完整图像。轻移视点，接缝、切边与被遮住的材料显露；停下后回正。接近时表面逐渐分开，反向返回入口时重新拼合。原事件坐标 diagram 保留在档案中供完整阅读。')]:[]),
  paragraph(STUDY.fullWorld?'当前可穿越 10⁹ 至 10⁻⁹。留言处尚未接通公共留言服务，暂不能提交；声音与正式发布仍在开发中。':'完整尺度范围 10⁹ 至 10⁻⁹、真实公共留言板尚未完成。当前两端只是样片边界；无提交留言、声音或发布完成的宣称。','notice'),
  paragraph('W / ↑ 深入；S / ↓ 退远；向下滚动深入，向上滚动退远。松开即减速。轻移鼠标观察，停下自动回正。关闭阅读后停留在原尺度。'),
  paragraph('制作：PseudoPau。Graybox Final Edition，2026。')
]);});
$('#board-entry').addEventListener('click',()=>{
  if(!STUDY.fullWorld||state.exponent> -8.65)return;
  if(STUDY.genealogy){read('留言处 / The visitors’ ledger',[]);ledgerReader?.dispose();ledgerReader=createLedgerReader($('#reader-content'));return;}
  const status=paragraph('留言服务尚未开放，暂不能提交或读取公共留言。这里没有模拟的访客留言。','notice');
  const form=document.createElement('form');form.className='board-form';form.addEventListener('submit',event=>event.preventDefault());
  for(const [name,title,tag] of [['signature','署名','input'],['message','留言','textarea']]){const label=document.createElement('label');label.textContent=title;const field=document.createElement(tag);field.name=name;field.disabled=true;field.placeholder='留言服务开放后可填写';field.maxLength=name==='signature'?40:800;label.append(field);form.append(label);}
  const submit=document.createElement('button');submit.textContent='提交暂未开放';submit.disabled=true;form.append(submit);
  read('留言处 / The visitors’ ledger',[paragraph('你已抵达这次穿越的最深处。阅读期间航行暂停，关闭后可沿原路返回。'),status,form]);
});
$('#archive').addEventListener('click',async()=>{
  read('Evidence Map / 创作档案',[]);dialog.classList.add('evidence');
  const request=++mapRequest;
  try{const {createEvidenceMap}=await import('./evidence-map.js');if(dialog.open&&request===mapRequest)mapView=createEvidenceMap($('#reader-content'));}
  catch(error){if(dialog.open&&request===mapRequest)$('#reader-content').append(paragraph('档案空间暂时无法初始化，请关闭后重新打开。'));console.error(error);}
});
$('#close').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{mapRequest++;mapView?.dispose();mapView=null;ledgerReader?.dispose();ledgerReader=null;dialog.classList.remove('evidence');resetInputs();canvas.focus({preventScroll:true});activity();});
dialog.addEventListener('wheel',event=>event.stopPropagation());
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();suspend();$('#failure').hidden=false;$('#failure').textContent='图形上下文已中断。请刷新页面重新进入样片。';});
try{
  const {createWorld}=await import('./scene.js');world=createWorld(canvas,{invalidate:wake});sync();wake();
  // Read-only diagnostics. Ordinary visitors cannot seek or mutate scale through UI.
  window.grayboxFinal={mapSnapshot:()=>mapView?.snapshot()??null,snapshot:()=>({...state,study:STUDY.key,bounds:{min:SLICE.min,max:SLICE.max},axis:inputAxis(),dialog:dialog.open,performance:world.snapshot()})};
}catch(error){$('#failure').hidden=false;$('#failure').textContent='无法初始化空间渲染。请使用支持 WebGL 2 的浏览器后刷新。';console.error(error);}
window.addEventListener('pagehide',event=>{suspend();if(!event.persisted){mapRequest++;mapView?.dispose();mapView=null;ledgerReader?.dispose();world?.dispose();disposed=true;}});
window.addEventListener('pageshow',event=>{if(event.persisted)resume();});
