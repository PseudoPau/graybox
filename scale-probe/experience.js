(() => {
  const root = document.getElementById('graybox-scale-probe');
  if (!root) return;
  const $ = selector => root.querySelector(selector);
  const canvas = $('canvas'), ctx = canvas.getContext('2d');
  const range = $('input[type=range]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stages = [
    {key:'deep',below:-2.55,location:'结构延展',depth:'几何延展 · 内容待定',label:'向内 / 延展',title:'组成，也可以成为环境',question:'更细，是否意味着更理解？',body:'原来的 A 已经退出辨认。你仍能接近眼前的结构，也能沿原路找回它。',paragraphs:['当一个局部占满视野，它也暂时成为一个整体。刚才的对象已经不在眼前，但组成与位置的联系仍然可以追溯。','这里先用重复的几何关系试航。更内层应当出现哪些具体对象，仍然留待内容设计。']},
    {key:'unit',below:-1.45,location:'组成单元 u',depth:'记号的内部',label:'向内 / 组成',title:'记号显出它的组成',question:'一个记号由什么构成？',body:'小单元保持原来的位置，间隔逐渐成为通路。你正穿过刚才看到的结构。',paragraphs:['远处连续的形状，接近后显出单元与间隔。它们共同形成记号，单独看时却没有携带记号的全部意义。','继续前进，组成会成为眼前的环境。倒退时，同一组单元重新合成刚才的记号。']},
    {key:'mark',below:-.55,location:'内部记号 a',depth:'A 的局部',label:'向内 / 局部',title:'局部逐渐占满视野',question:'局部怎样属于整体？',body:'A 的外边界正在退出视野。同一个小记号，现在成为可以进入的东西。',paragraphs:['接近使局部变得清楚，也让整体离开画面。两种变化同时发生：可辨认的细节增加，原来用于定位的边界减少。','此时仍能沿原位置返回 A。记号与整体之间的联系，保存在航行的连续过程中。']},
    {key:'object',below:.55,location:'整体 A',depth:'日常观看基准',label:'1 / 整体',title:'一个可以接近的东西',question:'谁决定这个整体的边界？',body:'A 的边界让它暂时成为一个整体。内部的小记号，仍然属于它。',paragraphs:['在这个观看范围，A 有可以辨认的轮廓。你可以把它当作一件东西，也可以从它的内部记号继续接近。','退远以后，A 会进入另一组关系。它的形状没有被替换，变化的是能与你同时相遇的东西。']},
    {key:'group',below:1.55,location:'A 与 B、C',depth:'对象之间的关系',label:'向外 / 邻接',title:'A 成为其中的一件',question:'什么让这些东西在一起？',body:'原来的 A 正在缩小。其他对象与它的联系进入视野，你也可以转向观察。',paragraphs:['当观察范围扩大，刚才的整体成为一组对象中的一件。此时值得注意的，开始包括位置、邻接与连接。','这组几何关系是场景草稿。正式内容需要进一步说明：哪些材料被放在一起，它们为什么相邻。']},
    {key:'outside',below:Infinity,location:'更大的关系',depth:'几何延展 · 内容待定',label:'向外 / 延展',title:'原来的中心成为一个位置',question:'离开中心以后，又看见什么？',body:'对象群逐渐收为一个位置，新的范围显现。反向航行仍能找回同一个 A。',paragraphs:['继续退远，先前足以容纳一个世界的范围，也成为更大范围中的局部。原来的中心保留位置，却不再占满视野。','此处用可延展的几何结构检验尺度感。更外层的具体对象与问题，仍需要逐项补充。']}
  ];
  const state = {exponent:0, yaw:0, velocity:0, elapsed:0, reading:false, auto:null};
  const hold = {in:false, brake:false, out:false, left:false, right:false};
  let w=0,h=0,raf=0,last=0,lastClock=performance.now(),stageKey='',savedFocus=null;
  let tour=null, lastAnnouncement='',currentStage=stages[3];
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const smooth=t=>t*t*(3-2*t);
  const stageAt=e=>stages.find(s=>e<s.below)||stages.at(-1);
  const number=e=>Math.abs(e)<.0005?'1':e>=-3&&e<=3?Number((10**e).toPrecision(3)).toString():`10^${e.toFixed(2)}`;
  const scaleHTML=e=>Math.abs(e)<.0005?'1':e>=-3&&e<=3?number(e):`10<sup>${e.toFixed(2)}</sup>`;
  const hasHold=()=>Object.values(hold).some(Boolean);
  function announce(message){if(message!==lastAnnouncement){$('[data-status]').textContent=message;lastAnnouncement=message;}}
  function save(){
    if(window.openai?.setWidgetState) window.openai.setWidgetState({modelContent:{scaleExponent:state.exponent,layer:stageAt(state.exponent).location,review:'连续尺度几何试航'},privateContent:{yaw:state.yaw}}).catch(()=>{});
  }
  function syncHUD(){
    $('[data-scale]').innerHTML=scaleHTML(state.exponent);
    $('[data-position]').textContent=number(state.exponent);
    const extent=Math.max(4,Math.ceil(Math.abs(state.exponent))+1);
    range.min=String(-extent);range.max=String(extent);range.value=String(state.exponent);
    let motion='停留';
    if(state.auto==='home')motion='沿原路返回 1';
    else if(state.auto==='tour')motion='试航播放中';
    else if(state.velocity<-.005)motion='接近 · 向内';
    else if(state.velocity>.005)motion='退远 · 向外';
    $('[data-motion]').textContent=state.reading?'阅读 · 航行暂停':motion;
    const s=stageAt(state.exponent);currentStage=s;
    if(s.key!==stageKey){
      stageKey=s.key;
      $('[data-location]').textContent=s.location;$('[data-depth]').textContent=s.depth;
      $('[data-question]').textContent=s.question;$('[data-card-label]').textContent=s.label;
      $('[data-card-title]').textContent=s.title;$('[data-card-body]').textContent=s.body;
    }
    $('[data-action=tour]').textContent=state.auto==='tour'?'播放中':tour?'继续播放':'播放一遍';
    $('[data-action=tour]').disabled=state.auto==='tour'||state.reading;
    $('[data-action=home]').disabled=state.reading;
    range.disabled=state.reading;
    root.querySelectorAll('[data-hold]').forEach(b=>{b.disabled=state.reading;b.classList.toggle('is-held',hold[b.dataset.hold]);});
  }
  function pause(remember=true,message='已停下，可以继续航行。'){
    state.auto=null;state.velocity=0;clearHold();syncHUD();announce(message);render();if(remember)save();
  }
  function interrupt(){state.auto=null;tour=null;state.velocity=0;}
  function clearHold(){Object.keys(hold).forEach(k=>hold[k]=false);root.querySelectorAll('.is-held').forEach(b=>b.classList.remove('is-held'));}
  function seek(e,remember=true){
    if(!Number.isFinite(e)||state.reading)return;
    interrupt();clearHold();state.exponent=e;syncHUD();render();if(remember)save();
  }
  function startTour(){
    if(state.reading)return;
    clearHold();state.velocity=0;
    if(!tour){
      const pre=Math.abs(state.exponent)>.01?2:0;
      const scale=reduced?1.4:1;
      const raw=[[0,state.exponent],[pre,0],[pre+5,-.9],[pre+11,-2.1],[pre+15,-3.2],[pre+24,0],[pre+30,1.1],[pre+36,2.4],[pre+43,0]];
      const points=raw.filter((p,i)=>!i||p[0]!==raw[i-1][0]).map(([t,e])=>[t*scale,e]);
      tour={t:0,points,initialYaw:state.yaw};
    }
    state.auto='tour';announce('试航：向内，返回 1，再向外。');syncHUD();wake();
  }
  function goHome(){
    if(state.reading)return;
    clearHold();tour=null;state.velocity=0;
    state.auto='home';state.home={from:state.exponent,yaw:state.yaw,t:0,duration:clamp(1.4+Math.abs(state.exponent)*1.6,1.4,9)};
    announce('沿原位置返回尺度 1。');syncHUD();wake();
  }
  function openReader(){
    if(state.reading)return;
    savedFocus=document.activeElement;pause(false,'阅读中；关闭后仍在刚才的位置。');state.reading=true;
    $('#gp-reader-title').textContent=currentStage.question;
    $('[data-reader-body]').replaceChildren(...currentStage.paragraphs.map(s=>{const p=document.createElement('p');p.textContent=s;return p;}));
    $('.gp-reader').hidden=false;$('.gp-scene').inert=true;$('.gp-card').inert=true;
    syncHUD();$('[data-action=close]').focus();save();
  }
  function closeReader(){
    state.reading=false;$('.gp-reader').hidden=true;$('.gp-scene').inert=false;$('.gp-card').inert=false;
    syncHUD();announce('已回到刚才的位置。');render();save();savedFocus?.focus();
  }
  // Every level shares an origin with its central child. Rendering in camera-
  // relative powers of ten keeps far inward/outward travel numerically stable.
  function render(){
    if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio||1,2);ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle='#10120f';ctx.fillRect(0,0,w,h);
    const cx=w>760?w*.35:w*.5,cy=h*.48,f=Math.min(w*.84,h*1.05),radius=3.8;
    const angle=state.yaw,pitch=.14,sa=Math.sin(angle),ca=Math.cos(angle),sp=Math.sin(pitch),cp=Math.cos(pitch);
    const camera=[radius*sa*cp,radius*sp,radius*ca*cp];
    const ink='#d9d4c4',dim='#77796a',accent='#d1a571',near=.06;
    function view(p){const x=p[0]-camera[0],y=p[1]-camera[1],z=p[2]-camera[2];return [x*ca-z*sa,-x*sa*sp+y*cp-z*ca*sp,-x*sa*cp-y*sp-z*ca*cp];}
    function project(p){return [cx+f*p[0]/p[2],cy-f*p[1]/p[2]];}
    function segment(a,b,color,alpha=1,dash=[]){
      a=view(a);b=view(b);if(a[2]<near&&b[2]<near)return;
      if(a[2]<near||b[2]<near){const outside=a[2]<near?a:b,inside=a[2]<near?b:a,t=(near-outside[2])/(inside[2]-outside[2]);const hit=outside.map((v,i)=>v+(inside[i]-v)*t);if(a[2]<near)a=hit;else b=hit;}
      a=project(a);b=project(b);
      ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.setLineDash(dash);ctx.lineWidth=1.15;
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
    }
    function label(s,p,color=ink){
      const v=view(p);if(v[2]<near)return;const q=project(v);
      if(q[0]<22||q[0]>w-25||q[1]<135||q[1]>h-100)return;
      ctx.font='12px ui-monospace, Menlo, monospace';ctx.textAlign='left';const width=ctx.measureText(s).width;
      if(q[0]+width>w-20)return;
      ctx.fillStyle='#10120f';ctx.fillRect(q[0]-5,q[1]-13,width+10,20);ctx.fillStyle=color;ctx.fillText(s,q[0],q[1]);
    }
    const edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    function box(center,s,color,alpha=1,dash=[]){
      const v=[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]].map(p=>p.map((a,i)=>center[i]+a*s*(i===1?.72:1)));
      edges.forEach(([a,b])=>segment(v[a],v[b],color,alpha,dash));
    }
    function ring(center,s,color,alpha=1){
      for(let i=0;i<32;i++){const a=i/32*Math.PI*2,b=(i+1)/32*Math.PI*2;segment([center[0]+Math.cos(a)*s,center[1]+Math.sin(a)*s,center[2]],[center[0]+Math.cos(b)*s,center[1]+Math.sin(b)*s,center[2]],color,alpha);}
    }
    ctx.save();ctx.beginPath();ctx.rect(18,20,w-36,h-40);ctx.clip();
    const base=Math.floor(state.exponent);
    for(let level=base+2;level>=base-2;level--){
      const s=10**(level-state.exponent),relative=level-state.exponent;
      const central=level===0?ink:level<0?accent:dim;
      // A wire volume has a front and a back: passing its front boundary
      // reveals a central child which occupies that same world position.
      box([0,0,0],s,central,relative>1.2?.42:relative< -1.2?.52:.92,level>0?[4,5]:[]);
      const child=s/10;
      const centers=[[-.53,.32,.12],[.53,.32,-.08],[-.53,-.32,-.12],[.53,-.32,.08],[0,.43,-.18],[0,-.43,.18]];
      centers.forEach((p,i)=>{
        const pos=p.map(v=>v*s),siblingColor=level<=0?accent:ink;
        const alpha=clamp((relative+1.6)*.5,.12,.9);
        if(level>0&&i===1)ring(pos,child*1.15,siblingColor,alpha);else box(pos,child,siblingColor,alpha);
        if(level<=0){
          const end=pos.map((v,j)=>v+(j===2?-.2*s:0));segment(pos,end,dim,alpha*.65);
          if(i%2===0)segment([pos[0]-child,pos[1],pos[2]+child],[pos[0]+child,pos[1],pos[2]+child],dim,alpha);
        } else {
          const start=[Math.sign(pos[0])*.12*s,Math.sign(pos[1])*.09*s,0];segment(start,pos,dim,alpha*.72);
        }
      });
      if(relative>-.6&&relative<.5){
        const id=level===0?'A':level===-1?'a':level===-2?'u':level>0?`G${level}`:`u${-level-1}`;
        label(id,[-s*.91,s*.58,s],central);
        if(level===1){label('B',[.53*s,.46*s,.12*s]);label('C',[-.53*s,-.16*s,.12*s]);}
      }
    }
    ctx.restore();ctx.strokeStyle='#a6a190';ctx.globalAlpha=.6;ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(cx-8,cy);ctx.lineTo(cx-3,cy);ctx.moveTo(cx+3,cy);ctx.lineTo(cx+8,cy);ctx.moveTo(cx,cy-8);ctx.lineTo(cx,cy-3);ctx.moveTo(cx,cy+3);ctx.lineTo(cx,cy+8);ctx.stroke();ctx.globalAlpha=1;
  }
  function advance(dt){
    if(state.reading)return;
    if(state.auto==='tour'&&tour){
      tour.t+=dt;const p=tour.points;const end=p.at(-1)[0];
      if(tour.t>=end){state.exponent=0;state.yaw=0;tour=null;state.auto=null;announce('试航结束，已沿原路回到 1。');save();}
      else{
        let i=0;while(i<p.length-2&&tour.t>p[i+1][0])i++;
        const t=smooth(clamp((tour.t-p[i][0])/(p[i+1][0]-p[i][0]),0,1));state.exponent=p[i][1]+(p[i+1][1]-p[i][1])*t;
        // The orbit is eased away on the first segment; there is no reset.
        state.yaw=tour.initialYaw*(1-smooth(clamp(tour.t/3,0,1)));
      }
    }else if(state.auto==='home'){
      const a=state.home;a.t+=dt;const t=smooth(clamp(a.t/a.duration,0,1));state.exponent=a.from*(1-t);state.yaw=a.yaw*(1-t);
      if(t===1){state.exponent=0;state.yaw=0;state.auto=null;announce('回到 1；已经看过的对象仍在原处。');save();}
    }else{
      const acceleration=reduced?.42:.72,maxSpeed=reduced?.32:.62;
      if(hold.in)state.velocity-=acceleration*dt;
      if(hold.out)state.velocity+=acceleration*dt;
      if(hold.brake){const v=Math.max(0,Math.abs(state.velocity)-1.6*dt);state.velocity=Math.sign(state.velocity)*v;}
      else if(!hold.in&&!hold.out)state.velocity*=Math.exp(-1.8*dt);
      if(Math.abs(state.velocity)<.001)state.velocity=0;
      state.velocity=clamp(state.velocity,-maxSpeed,maxSpeed);state.exponent+=state.velocity*dt;
      if(hold.left)state.yaw-=.6*dt;
      if(hold.right)state.yaw+=.6*dt;
      state.yaw=clamp(state.yaw,-.85,.85);
    }
  }
  function tick(now){
    raf=0;const dt=last?Math.min((now-last)/1000,.05):0;last=now;advance(dt);syncHUD();render();
    if(!state.reading&&(state.auto||hasHold()||Math.abs(state.velocity)>.001))raf=requestAnimationFrame(tick);
    else last=0;
  }
  function wake(){if(!raf&&!document.hidden){last=performance.now();raf=requestAnimationFrame(tick);}}
  function resize(){
    const bounds=canvas.getBoundingClientRect();w=bounds.width;h=bounds.height;
    const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);render();
  }
  function startHold(name){
    if(state.reading)return;
    if(state.auto){state.auto=null;tour=null;state.velocity=0;}
    if(name!=='brake')tour=null;
    hold[name]=true;announce(name==='in'?'正在接近。':name==='out'?'正在退远。':name==='brake'?'减速到停下。':'转向观察同一结构。');syncHUD();wake();
  }
  function endHold(name){hold[name]=false;syncHUD();save();wake();}
  root.querySelectorAll('[data-hold]').forEach(button=>{
    const name=button.dataset.hold;let pointer=false;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.focus();pointer=true;button.setPointerCapture(e.pointerId);startHold(name);});
    const release=()=>{if(pointer){pointer=false;endHold(name);}};
    button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);
    button.addEventListener('click',e=>{if(e.detail===0&&!state.reading){startHold(name);setTimeout(()=>endHold(name),300);}});
  });
  root.addEventListener('click',e=>{
    const action=e.target.closest('[data-action]')?.dataset.action;
    if(action==='tour')startTour();if(action==='pause')pause();if(action==='home')goHome();
    if(action==='read')openReader();if(action==='close')closeReader();
  });
  const keyMap={w:'in',arrowup:'in',s:'brake',arrowdown:'brake',x:'out',a:'left',arrowleft:'left',d:'right',arrowright:'right'};
  root.addEventListener('keydown',e=>{
    if(e.key==='Escape'){if(state.reading)closeReader();else pause();e.preventDefault();return;}
    if(e.target===range||state.reading)return;
    const name=keyMap[e.key.toLowerCase()];if(name){e.preventDefault();if(!e.repeat)startHold(name);}
  });
  root.addEventListener('keyup',e=>{const name=keyMap[e.key.toLowerCase()];if(name&&hold[name]){e.preventDefault();endHold(name);}});
  root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget)&&hasHold())pause(true,'已暂停，可从当前位置继续。');});
  range.addEventListener('input',()=>{seek(Number(range.value),false);announce('已移动到这个尺度；可继续航行。');});
  range.addEventListener('change',save);
  function suspend(){
    if(state.auto||hasHold()||state.velocity){pause(true,'已暂停，可从当前位置继续。');}
    last=0;if(raf){cancelAnimationFrame(raf);raf=0;}
  }
  window.addEventListener('blur',suspend);document.addEventListener('visibilitychange',()=>{lastClock=performance.now();if(document.hidden)suspend();});
  setInterval(()=>{const now=performance.now();if(!document.hidden)state.elapsed+=(now-lastClock)/1000;lastClock=now;const sec=Math.floor(state.elapsed);$('[data-clock]').textContent=`${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;},1000);
  function restore(saved){
    if(!saved)return;const e=saved.modelContent?.scaleExponent,y=saved.privateContent?.yaw;
    if(Number.isFinite(e))state.exponent=e;if(Number.isFinite(y))state.yaw=clamp(y,-.85,.85);
  }
  restore(window.openai?.widgetState);
  window.addEventListener('openai:set_globals',e=>{if(state.auto||hasHold()||state.reading||Math.abs(state.velocity)>.001)return;restore(e.detail?.globals?.widgetState);syncHUD();render();});
  new ResizeObserver(resize).observe($('.gp-scene'));
  root.grayboxScaleProbe={
    getState:()=>({exponent:state.exponent,yaw:state.yaw,velocity:state.velocity,reading:state.reading,auto:state.auto,layer:stageAt(state.exponent).key,tourTime:tour?.t??null}),
    seek:e=>seek(e,false),
    render,
  };
  syncHUD();resize();
})();
