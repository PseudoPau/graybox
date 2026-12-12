import {createNavigation} from './navigation.js';
import {scoreAt} from './transition-score.js';
import {readSignals} from '../hud/instruments.js';
// An authoring view: no artwork, HUD treatment, saved fictional events or new
// camera. The existing position is still authoritative. Description ≠ event.
export function createScriptExperience({min,max,speed}){
 const navigation=createNavigation({min,max,speed,preludeDistance:.5}),root=document.createElement('section');
 root.id='d082-script-preview';root.setAttribute('aria-label','转场与交互脚本预览');
 Object.assign(root.style,{position:'fixed',left:'24px',bottom:'24px',width:'min(620px,calc(100vw - 48px))',maxHeight:'70vh',overflow:'hidden',padding:'14px 18px',whiteSpace:'pre-line',background:'#f0ebdfee',color:'#263d32',font:'13px/1.8 system-ui',pointerEvents:'none'});
 document.body.classList.add('d082');document.body.append(root);
 for(const old of document.querySelectorAll('body > aside,body > .controls,body > dialog')){old.inert=true;old.setAttribute('aria-hidden','true');}
 let state=null,position=min,lastKey='',signals={quality:'unavailable',signals:[]},poll=0;
 return {
  impulse:(delta,mode)=>navigation.impulse(delta,mode,innerHeight),stop:()=>navigation.stop(),moving:()=>Math.abs(navigation.snapshot().velocity)>.0001,seek:()=>navigation.seek(),step:(p,d,dt)=>navigation.step(p,d,dt),
  render(p,now){position=p;const nav=navigation.snapshot();state=scoreAt(-p*1.5,nav.introProgress);if(now-poll>150){signals=readSignals(window.grayboxSceneSignals);poll=now;}
   const key=state.stageId+state.beat+state.action+state.dialogue.map(x=>x.text).join('')+signals.signals.map(x=>x.id).join(',');
   if(key===lastKey)return;lastKey=key;
   const dialogue=state.dialogue.length?state.dialogue.map(x=>`${x.kind==='archive'?'旧记录':x.kind==='note'?'书写':'独白'}：「${x.text}」`).join('\n'):'（此处不说话）';
   root.textContent=`转场与交互脚本 · 文字占位，非已制作镜头\n${state.stageId} / ${state.beat} · ${state.scene.place}\n\n视线：${state.gaze}\n动作：${state.action}\n${dialogue}\n\n接下场：${state.bridge}\n边界：${state.scene.caution}\n实际信号：${signals.signals.length?signals.signals.map(x=>x.id).join('、'):'空'}\n\n滚轮 / ↑↓ 推进、退回；停止时脚本停在原状态。S20/21 为后续方案，未自动触发。`;
  },
  snapshot(){const n=navigation.snapshot();return {version:1,mode:'script-preview',position,scale:-1.5*position,introProgress:n.introProgress,velocity:n.velocity,composition:state?{stageId:state.stageId,beat:state.beat,progress:state.progress}:null,score:state,signals,historyPersisted:false,artworkRendered:false};},
  dispose(){root.remove();}
 };
}
