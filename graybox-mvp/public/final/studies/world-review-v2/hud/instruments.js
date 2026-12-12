const NS='http://www.w3.org/2000/svg';
export function readSignals(provider){
 try{
  const value=provider?.();
  if(value?.version!==1||typeof value.variantId!=='string'||value.quality!=='live'||!Array.isArray(value.signals))return {quality:'unavailable',variantId:null,signals:[]};
  return {quality:'live',variantId:typeof value.variantId==='string'?value.variantId:null,signals:value.signals.slice(0,32).filter(s=>typeof s.id==='string'&&typeof s.kind==='string'&&Number.isFinite(s.bearingDeg)&&s.bearingDeg>=0&&s.bearingDeg<360&&Number.isFinite(s.distance)&&s.distance>=0&&Number.isFinite(s.strength)&&s.strength>=0&&s.strength<=1).map(s=>({...s}))};
 }catch{return {quality:'unavailable',variantId:null,signals:[]};}
}
export function createInstruments(root){
 const element=document.createElement('div');element.className='voyage-instruments';
 element.innerHTML=`<div class="voyage-radar"><svg viewBox="0 0 100 100" aria-label="场景信号"><g class="radar-grid"><circle cx="50" cy="50" r="37"/><circle cx="50" cy="50" r="19"/><path d="M50 8v84M8 50h84M47 12l3-4 3 4"/></g><g class="echoes"></g></svg><span class="radar-state">无回波</span></div><div class="voyage-axis"><span class="axis-label">尺度</span><span class="axis-value">+9.00</span><i class="axis-track"><b></b></i><span class="axis-ends">+9 <em>−9</em></span></div><div class="voyage-thrust"><span class="thrust-label">停留</span><i><b></b></i><small>推进</small></div>`;
 root.append(element);let signals={quality:'unavailable',variantId:null,signals:[]},poll=-Infinity;
 return {
  update({scale,velocity,now}){
   element.querySelector('.axis-value').textContent=(scale>=0?'+':'−')+Math.abs(scale).toFixed(2);
   element.querySelector('.axis-track b').style.top=`${Math.max(0,Math.min(1,(9-scale)/18))*100}%`;
   element.querySelector('.thrust-label').textContent=Math.abs(velocity)<.0001?'停留':velocity>0?'深入':'退远';
   element.querySelector('.voyage-thrust b').style.width=`${Math.min(100,Math.abs(velocity)/(4/42)*100)}%`;
   if(now-poll<125)return;poll=now;
   signals=readSignals(window.grayboxSceneSignals);
   element.querySelector('.radar-state').textContent=signals.signals.length?'回波':signals.quality==='live'?'范围内无回波':'无回波';
   const echoes=element.querySelector('.echoes');echoes.replaceChildren();
   const reach=Math.max(1,...signals.signals.map(s=>s.distance));
   for(const s of signals.signals){const angle=s.bearingDeg*Math.PI/180,r=36*Math.sqrt(s.distance/reach),dot=document.createElementNS(NS,'circle');dot.setAttribute('cx',50+Math.sin(angle)*r);dot.setAttribute('cy',50-Math.cos(angle)*r);dot.setAttribute('r',1.3+s.strength*1.8);dot.setAttribute('opacity',.35+s.strength*.65);const title=document.createElementNS(NS,'title');title.textContent=`${s.id} · ${s.distance.toFixed(1)}`;dot.append(title);echoes.append(dot);}
  },snapshot(){return signals;}
 };
}
