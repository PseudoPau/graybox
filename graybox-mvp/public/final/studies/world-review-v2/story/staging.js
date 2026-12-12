import {drawingPaths as paths} from './drawings.js';
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
function path(name,extra=''){return `<path d="${paths[name]||paths.blank}" ${extra}/>`;}
function panelArt(stage,index,name){
 if(stage==='S03'&&index===1)return `<g opacity=".28">${path('map')}</g>${path('hand')}`;
 if(stage==='S02'&&index<2)return `${path('map')}<g class="alignment-trace" opacity=".65">${path('map')}</g>`;
 if(stage==='S03'&&index===0)return `<g class="rolling-pencil">${path('pencil')}</g>`;
 if(stage==='S05')return `${path('crossout')}<path class="revision-circle" pathLength="1" d="M66 52a29 45 0 1 1 59 0 29 45 0 1 1-59 0"/><text class="revision-date" x="123" y="119"></text><g class="annotation-pen"><path d="M0 0l3-9 24-32 4 3L7-6Z M3-9l4 3"/></g>`;
 return path(name);
}
function panels(stage,n){
 return `<svg class="story-panels" viewBox="0 0 720 210" aria-label="${escape(n.action)}">${n.panelArt.map((art,i)=>`<g class="story-panel" data-panel="${i}" transform="translate(${i*242} 0)"><rect x="1" y="1" width="234" height="208"/><svg x="10" y="19" width="216" height="154" viewBox="0 0 216 124" data-artifact="${escape(n.carried[Math.min(i,n.carried.length-1)])}">${panelArt(stage,i,art)}</svg><text x="11" y="195">${escape(n.panelCaptions[i])}</text></g>`).join('')}<g class="observation-slots" transform="translate(12 173)"></g></svg>`;
}
export function createNarrativeStage(root){
 const board=root.querySelector('.paper-drawing'),frame=root.querySelector('.voyage-world-frame');
 const glass=document.createElement('div');glass.className='story-glass';glass.setAttribute('aria-hidden','true');
 glass.innerHTML=`<div class="clipped-photo" data-artifact="studio-photo"><svg viewBox="0 0 216 124">${path('photo')}<path class="paper-clip" d="M170 3v21q0 9 6 9t6-9V6h-5v19"/></svg></div><div class="clipped-map" data-artifact="old-map"><svg viewBox="0 0 240 150"><path class="map-paper" d="M7 8l220 4-5 136H9Z"/><g transform="translate(12 13)">${path('map')}<g class="glass-trace">${path('map')}</g></g><path class="paper-clip" d="M18 129v20m-5-8h13 M205 131v18m-5-8h12"/></svg><span>旧图 · 尚未测量</span></div>`;
 frame.append(glass);const photo=glass.querySelector('.clipped-photo'),map=glass.querySelector('.clipped-map'),trace=glass.querySelector('.glass-trace');let lastScene=null;
 return {
  update(state,n){
   const key=n.active?state.stageId:null;
   if(lastScene!==key){lastScene=key;board.innerHTML=n.active?panels(key,n):'';}
   photo.style.opacity=n.glass.photo||0;photo.style.visibility=n.glass.photo>0?'visible':'hidden';
   map.style.opacity=n.glass.map||0;map.style.visibility=n.glass.map>0?'visible':'hidden';
   map.style.setProperty('--unfold',n.glass.map||0);
   trace.setAttribute('transform',`translate(${n.glass.mapShift||0} 0) rotate(${n.glass.mapTurn||0} 100 60)`);
   trace.style.display=key==='S02'?'':'none';
   map.querySelector('span').textContent=key==='S02'?'旧图 / 描图层 · 未配准':'旧图 · 尚未测量';
   if(!n.active)return;
   const groups=board.querySelectorAll('.story-panel');groups.forEach((g,i)=>g.style.opacity=n.panels[i]);
   for(const g of board.querySelectorAll('.alignment-trace'))g.setAttribute('transform',`translate(${n.glass.mapShift||0} 0) rotate(${n.glass.mapTurn||0} 100 60)`);
   board.querySelector('.rolling-pencil')?.setAttribute('transform',`translate(${n.pencilX||0} 0)`);
   for(const [i,circle] of [...board.querySelectorAll('.revision-circle')].entries()){
    circle.style.opacity=i?1:0;circle.style.strokeDasharray='1';circle.style.strokeDashoffset=1-(i===2?(n.date?1:0):n.circle||0);
   }
   for(const [i,pen] of [...board.querySelectorAll('.annotation-pen')].entries()){const q=n.circle||0,x=95.5-29.5*Math.cos(q*Math.PI*2),y=52-45*Math.sin(q*Math.PI*2);pen.style.display=i===1&&q>0&&q<1?'':'none';pen.setAttribute('transform',`translate(${x} ${y})`);}
   for(const [i,label] of [...board.querySelectorAll('.revision-date')].entries())label.textContent=i===2?n.date||'':'';
   const slots=board.querySelector('.observation-slots');
   if(key==='S06')slots.innerHTML=n.recordSlots.map((slot,i)=>`<g transform="translate(${i*242} 0)"><path d="M164 4h41v18h-41z"/><text x="169" y="17">${slot.id==='03'?'03 —':slot.id+(slot.status==='observed'?' •':' —')}</text></g>`).join('');
  },
  snapshot(){return {mountedArtifacts:[...glass.querySelectorAll('[data-artifact]')].map(x=>x.dataset.artifact),visibleArtifacts:[...glass.querySelectorAll('[data-artifact]')].filter(x=>x.style.visibility!=='hidden').map(x=>x.dataset.artifact)};}
 };
}
