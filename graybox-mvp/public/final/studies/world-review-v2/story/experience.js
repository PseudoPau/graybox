import {createNavigation} from './navigation.js';
import {composition} from './scenes.js';
import {createArchive} from './archive.js';
import {drawing} from './drawings.js';
import {createInstruments} from '../hud/instruments.js';

export function createExperience({min,max,speed}){
 const query=new URLSearchParams(location.search),navigation=createNavigation({min,max,speed});
 let storage;try{storage=window.localStorage;}catch{}
 const archive=createArchive(storage),root=document.createElement('section');root.id='d082-experience';root.setAttribute('aria-label','航行档案');
 root.dataset.layout=query.get('layout')==='strip'?'strip':'atlas';
 if(query.get('foreground')==='0')root.hidden=true;
 root.innerHTML=`<header class="voyage-heading"><span>GRAYBOX</span><span class="voyage-place">出发以前</span></header><article class="voyage-paper"><div class="paper-meta"><span class="paper-number"></span><span class="paper-label"></span></div><div class="paper-drawing"></div><p class="paper-text"></p><div class="paper-foot"></div></article><footer class="voyage-footer"><span>滚轮 / ↑↓ 航行 · 松开停留 · 反向回看</span><span class="archive-count"></span></footer>`;
 document.body.append(root);document.body.classList.add('d082');
 document.querySelector('canvas')?.setAttribute('aria-label','Graybox，可用滚轮或上下方向键深入、退远与停留');
 // Hidden diagnostic controls cannot receive focus or interrupt the voyage.
 for(const old of document.querySelectorAll('body > aside,body > .controls,body > dialog')){old.inert=true;old.setAttribute('aria-hidden','true');}
 const instruments=createInstruments(root);let state=null,lastBeat=null,lastPosition=min,currentVelocity=0,lastIntro=0;
 const date=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 function render(position,intro,velocity,now){
  const scale=-1.5*position;state=composition(scale,intro);lastPosition=position;lastIntro=intro;currentVelocity=velocity;
  if(state.id)archive.visit(state.id,scale);
  archive.track(scale);
  root.dataset.tone=scale>8.1||scale< -5.5?'dark':'light';
  root.style.setProperty('--prelude-shade',state.stageId==='S00'?Math.max(0,1-intro/.95):0);
  const key=state.id||state.stageId;
  if(lastBeat!==key){lastBeat=key;
   root.dataset.stage=state.stageId;root.dataset.beat=state.beat||'';
   const scene=state.scene;
   root.querySelector('.voyage-place').textContent=scene?.title||'继续航行';
   root.querySelector('.voyage-paper').hidden=!scene;
   if(scene){
    root.querySelector('.paper-number').textContent=`${scene.id} / ${state.beat}`;
    root.querySelector('.paper-label').textContent=scene.labels[state.index];
    root.querySelector('.paper-drawing').innerHTML=drawing(scene.art[state.index]);
    if(scene.id==='S00'&&state.beat==='B')root.querySelector('.paper-drawing').innerHTML=`<div class="comic-trio">${drawing('instrument')}${drawing('building')}${drawing('photo')}</div>`;
    root.querySelector('.paper-text').textContent=scene.text[state.index];
    root.querySelector('.paper-foot').textContent=scene.id==='S00'?`虚构档案 · 原创代用绘图 / ${date}`:scene.id==='S01'?'路径 — 边界 ┆ 区域 ▧ 节点 ○ 地标 △':scene.id==='S05'&&state.beat==='C'?date:'';
   }
   root.querySelector('.archive-count').textContent=`已收录 ${archive.snapshot().unlocked.length} / 21`;
  }
  root.style.setProperty('--beat-progress',state.local||0);
  // Spatial reveal: no timer continues a paper animation after the pilot stops.
  const quiet=state.scene?.id!=='S00'&&state.beat==='C';
  root.querySelector('.voyage-paper').style.setProperty('--paper-presence',quiet?Math.max(.12,1-(state.local||0)*1.6):1);
  instruments.update({scale,velocity,now});
 }
 return {
  impulse:(d,m)=>navigation.impulse(d,m,innerHeight),
  stop:()=>navigation.stop(),
  moving:()=>Math.abs(navigation.snapshot().velocity)>.0001,
  seek(){navigation.seek();},
  step(position,direction,dt){return navigation.step(position,direction,dt);},
  render(position,now){const n=navigation.snapshot();render(position,n.introProgress,n.velocity,now);},
  snapshot(){return {version:1,position:lastPosition,scale:-1.5*lastPosition,axisP:Math.max(0,Math.min(1,(9+1.5*lastPosition)/18)),introProgress:lastIntro,velocity:currentVelocity,composition:state?{stageId:state.stageId,beat:state.beat,id:state.id,progress:state.progress,local:state.local,phase:state.local<.15?'enter':state.local>.85?'exit':'hold'}:null,archive:archive.snapshot(),signals:instruments.snapshot(),layout:root.dataset.layout,sound:'intentional-silence',environmentPersistence:false};},
  dispose(){archive.persist();root.remove();}
 };
}
