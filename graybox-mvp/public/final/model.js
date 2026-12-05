import {SLICE} from './config.js';
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
export function seeded(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
export function createNavigation(){return {exponent:0,velocity:0,yaw:0,pitch:0};}
// Exact exponential integration makes travel independent of display frame rate.
export function advance(state,input,dt,reduced=false){
  dt=clamp(dt,0,.05);
  const speed=reduced?SLICE.reducedSpeed:SLICE.speed;
  const target=clamp(input,-1,1)*speed;
  const rate=input?(state.velocity*target<0?18:8):12;
  const decay=Math.exp(-rate*dt),previous=state.velocity;
  state.velocity=target+(previous-target)*decay;
  state.exponent+=(target*dt+(previous-target)*(1-decay)/rate);
  state.exponent=clamp(state.exponent,SLICE.min,SLICE.max);
  if((state.exponent===SLICE.min&&state.velocity<0)||(state.exponent===SLICE.max&&state.velocity>0)||Math.abs(state.velocity)<.00015)state.velocity=0;
  return state;
}
export function look(state,x,y,dt){
  const t=1-Math.exp(-10*dt);
  state.yaw+=(clamp(x,-1,1)*.065-state.yaw)*t;
  state.pitch+=(clamp(y,-1,1)*.045-state.pitch)*t;
}
export function stop(state){state.velocity=0;}
export function layerTransform(anchor,exponent){
  const relative=anchor-exponent;
  const opacity=smooth(-3.25,-2.7,relative)*(1-smooth(1.15,1.6,relative));
  return {scale:10**relative,visible:opacity>0,opacity,decomposition:smooth(.15,1.35,relative)};
}
export function fiberRecords(seed,count=180){
  const random=seeded(seed);
  return Array.from({length:count},()=>{
    const angle=random()*Math.PI*2,radius=.54+random()**.65*3.8;
    return {x:Math.cos(angle)*radius,y:Math.sin(angle)*radius,z:-1.7+random()*3.2,angle:angle+.4+random()*.7,length:.3+random()*1.4,width:.009+random()*.028,tint:random()};
  });
}
