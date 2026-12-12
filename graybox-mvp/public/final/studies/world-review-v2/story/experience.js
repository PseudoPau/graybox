import {createScriptExperience} from './script-preview.js';
import {createNavigation} from './navigation.js';
import {composition} from './scenes.js';
import {createArchive} from './archive.js';
import {drawing} from './drawings.js';
import {narrativeAt} from './sequence.js';
import {createNarrativeStage} from './staging.js';
import {createInstruments} from '../hud/instruments.js';

export function createExperience({min,max,speed}){
 const query=new URLSearchParams(location.search);
 if(query.get('script')==='1')return createScriptExperience({min,max,speed});
 const navigation=createNavigation({min,max,speed});
 let storage;try{storage=window.localStorage;}catch{}
 const archive=createArchive(storage),root=document.createElement('section');root.id='d082-experience';root.setAttribute('aria-label','航行档案');
 root.dataset.layout=query.get('layout')==='workbench'?'workbench':'comic';
 if(query.get('foreground')==='0')root.hidden=true;
 root.innerHTML=`<div class="voyage-world-frame" aria-hidden="true"></div><header class="voyage-heading"><span>GRAYBOX</span><span class="voyage-place">出发以前</span></header><div class="voyage-prologue" aria-hidden="true"></div><div class="voyage-table" aria-hidden="true"><i></i><i></i><i></i></div><article class="voyage-paper"><div class="paper-drawing"></div><div class="paper-caption"><div class="paper-meta"><span class="paper-label"></span></div><p class="paper-text"></p><div class="paper-foot"></div></div></article><div class="voyage-hands" aria-hidden="true"><svg viewBox="0 0 240 240"><path class="hand-fill" d="M204 245l-25-50-35-27-11-27-21-23-15-5 2 21 13 16-1 13-22-13-25-3-8 8 10 14 22 12 13 28 35 27 15 26Z"/><path d="M204 245l-25-50-35-27-11-27-21-23-15-5 2 21 13 16-1 13-22-13-25-3-8 8 10 14 22 12 13 28 35 27 15 26 M112 150l14 8 M89 181l15-9 M103 207l13-13 M137 229l18-12"/></svg></div><footer class="voyage-footer"><span>滚轮 / ↑↓　深入、退远、停留</span><span class="archive-count"></span></footer>`;
 document.body.append(root);document.body.classList.add('d082');
 document.querySelector('canvas')?.setAttribute('aria-label','Graybox，可用滚轮或上下方向键深入、退远与停留');
 // Hidden diagnostic controls cannot receive focus or interrupt the voyage.
 for(const old of document.querySelectorAll('body > aside,body > .controls,body > dialog')){old.inert=true;old.setAttribute('aria-hidden','true');}
 const instruments=createInstruments(root),staging=createNarrativeStage(root);let storyState=null,state=null,lastBeat=null,lastPosition=min,currentVelocity=0,lastIntro=0;
 const formatDate=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'});
 const date=formatDate.format(new Date()),savedRevision=archive.snapshot().voyage.find(x=>x.beatId==='S05-C')?.at,savedDate=new Date(savedRevision||NaN);
 const revisionDate=Number.isFinite(savedDate.getTime())?formatDate.format(savedDate):date;
 function render(position,intro,velocity,now){
  const scale=-1.5*position;state=composition(scale,intro);lastPosition=position;lastIntro=intro;currentVelocity=velocity;storyState=narrativeAt(state,revisionDate);
  if(state.id)archive.visit(state.id,scale);
  archive.track(scale);
  root.dataset.tone=scale>8.1||scale< -5.5?'dark':'light';
  root.style.setProperty('--prelude-shade',state.stageId==='S00'?Math.max(0,1-intro/.95):0);
  const key=state.id||state.stageId;
  if(lastBeat!==key){lastBeat=key;
   root.dataset.stage=state.stageId;root.dataset.beat=state.beat||'';
   const scene=state.scene;
   root.querySelector('.voyage-place').textContent=scene?.title||'';
   root.dataset.story=scene?'present':'quiet';
   root.dataset.hand=storyState.active&&storyState.hand!=='stow'?'present':'quiet';
   root.dataset.action=storyState.hand;
   root.querySelector('.voyage-paper').hidden=!scene;
   if(scene){
    root.querySelector('.voyage-prologue').innerHTML=scene.id==='S00'&&state.beat==='A'?drawing('rainroom'):scene.id==='S00'&&state.beat==='B'?`<div class="comic-trio">${drawing('instrument')}${drawing('building')}${drawing('photo')}</div>`:'';
    root.querySelector('.paper-label').textContent=storyState.label;

    root.querySelector('.paper-text').textContent=storyState.caption;
    root.querySelector('.paper-foot').textContent=scene.id==='S00'?`虚构档案 · 原创代用绘图 / ${date}`:scene.id==='S01'?'旧图：路径 / 边界 / 区域 / 节点 / 地标':scene.id==='S06'?'原创虚构档案 / 03 留白':'';
   }
   root.querySelector('.archive-count').textContent=`已收录 ${archive.snapshot().unlocked.length} / 21`;
  }
  root.style.setProperty('--beat-progress',state.local||0);
  // Spatial reveal: no timer continues a paper animation after the pilot stops.
  staging.update(state,storyState);
  root.querySelector('.voyage-paper').style.setProperty('--paper-presence',1-(storyState.withdraw||0));
  instruments.update({scale,velocity,now});
 }
 return {
  impulse:(d,m)=>navigation.impulse(d,m,innerHeight),
  stop:()=>navigation.stop(),
  moving:()=>Math.abs(navigation.snapshot().velocity)>.0001,
  seek(){navigation.seek();},
  step(position,direction,dt){return navigation.step(position,direction,dt);},
  render(position,now){const n=navigation.snapshot();render(position,n.introProgress,n.velocity,now);},
  snapshot(){return {version:1,position:lastPosition,scale:-1.5*lastPosition,axisP:Math.max(0,Math.min(1,(9+1.5*lastPosition)/18)),introProgress:lastIntro,velocity:currentVelocity,composition:state?{stageId:state.stageId,beat:state.beat,id:state.id,progress:state.progress,local:state.local,phase:state.local<.15?'enter':state.local>.85?'exit':'hold'}:null,narrative:storyState,staging:staging.snapshot(),archive:archive.snapshot(),signals:instruments.snapshot(),layout:root.dataset.layout,sound:'intentional-silence',environmentPersistence:false};},
  dispose(){archive.persist();root.remove();}
 };
}
