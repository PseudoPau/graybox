export const STUDIES={boundary:{name:'边界与未知',source:0},aperture:{name:'判断与观看',source:12},fracture:{name:'解构与重组',source:24}};
export const initialCamera=()=>({position:[0,0,14],target:[0,0,0]});
export function createStudies(){return {schema:1,seq:0,events:[],objects:{boundary:{pulses:[],camera:initialCamera()},aperture:{holes:[],camera:initialCamera()},fracture:{broken:false,pieces:[],bonds:[],camera:initialCamera()}}};}
const finiteVector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function restoreStudies(raw,tick){
 if(raw?.schema!==1||!Number.isInteger(raw.seq)||raw.seq<0||!Array.isArray(raw.events)||raw.events.length>200||!raw.events.every(e=>Number.isInteger(e.id)&&e.id>0&&e.id<=raw.seq&&Number.isInteger(e.tick)&&e.tick>=0&&e.tick<=tick&&STUDIES[e.study]&&e.source===STUDIES[e.study].source&&typeof e.kind==='string'))return null;
 for(const key of Object.keys(STUDIES)){const o=raw.objects?.[key];if(!o||!finiteVector(o.camera?.position)||!finiteVector(o.camera?.target))return null;}
 const b=raw.objects.boundary,a=raw.objects.aperture,f=raw.objects.fracture;
 if(!Array.isArray(b.pulses)||b.pulses.length>8||!b.pulses.every(p=>Number.isInteger(p.node)&&p.node>=0&&p.node<6&&Number.isInteger(p.tick)&&p.tick>=0&&p.tick<=tick))return null;
 if(!Array.isArray(a.holes)||a.holes.length>5||!a.holes.every(h=>Number.isFinite(h.x)&&Number.isFinite(h.y)&&Number.isFinite(h.radius)&&h.radius>=.35&&h.radius<=1.1&&Math.abs(h.x)+h.radius<4.5&&Math.abs(h.y)+h.radius<3.5))return null;
 if(typeof f.broken!=='boolean'||!Array.isArray(f.pieces)||f.pieces.length!==(f.broken?20:0)||!f.pieces.every((p,i)=>p.id===i&&finiteVector(p.position)&&finiteVector(p.velocity))||!Array.isArray(f.bonds)||f.bonds.length>30||!f.bonds.every(b=>Number.isInteger(b.a)&&Number.isInteger(b.b)&&b.a>=0&&b.b<20&&b.a<b.b&&Number.isFinite(b.rest)&&b.rest>0))return null;
 return structuredClone(raw);
}
export function record(studies,study,kind,tick,detail={}){const event={id:++studies.seq,tick,study,source:STUDIES[study].source,kind,...detail};studies.events.push(event);studies.events=studies.events.slice(-200);return event;}
export const BOUNDARY_AXES=[6,4.8,9];
export const boundaryDepth=position=>Math.hypot(...position.map((v,k)=>v/BOUNDARY_AXES[k]));
export function boundaryPhase(position){const r=boundaryDepth(position);return r>1?'outside':r>.72?'dark':'inside';}
export const JUNCTIONS=[[-2.4,-.6,2.4],[-1.1,.5,.7],[.5,1.35,-1.4],[.6,-1.2,-1.7],[2.5,.4,-3.2],[.2,.2,-4.7]];
export const CHANNELS=[[0,1,8],[1,2,11],[1,3,17],[2,4,13],[3,4,19],[4,5,9]];
export function emit(studies,node,tick){if(!Number.isInteger(node)||node<0||node>=JUNCTIONS.length)return false;studies.objects.boundary.pulses.push({node,tick});studies.objects.boundary.pulses=studies.objects.boundary.pulses.slice(-8);record(studies,'boundary','signal',tick,{node});return true;}
export function arrivals(node){const times=Array(6).fill(Infinity);times[node]=0;for(let n=0;n<6;n++)for(const [a,b,delay] of CHANNELS){times[b]=Math.min(times[b],times[a]+delay);times[a]=Math.min(times[a],times[b]+delay);}return times;}
export function signalAt(studies,node,tick){return studies.objects.boundary.pulses.reduce((sum,p)=>{const age=tick-p.tick-arrivals(p.node)[node];return Math.max(sum,age>=0?Math.max(0,1-age/18):0);},0);}
export function cut(studies,x,y,tick,radius=.85,method='cut'){
 const holes=studies.objects.aperture.holes;if(![x,y,radius].every(Number.isFinite)||radius<.35||radius>1.1||Math.abs(x)+radius>=4.5||Math.abs(y)+radius>=3.5||holes.length>=5||holes.some(h=>Math.hypot(h.x-x,h.y-y)<h.radius+radius+.1))return false;
 holes.push({x,y,radius});record(studies,'aperture',method,tick,{point:[x,y,0],radius});return true;
}
export function apertureClear(studies,x,y){return Math.abs(x)>4.7||Math.abs(y)>3.7||studies.objects.aperture.holes.some(h=>Math.hypot(x-h.x,y-h.y)<h.radius-.18);}
export function apertureMotion(studies,from,to,tick,impactSpeed=0){
 if(from[2]===to[2])return {position:to,blocked:false};
 const planes=from[2]>to[2]?[.2,-1.1]:[-1.1,.2];
 for(const z of planes){const t=(z-from[2])/(to[2]-from[2]);if(t<0||t>1)continue;const x=from[0]+(to[0]-from[0])*t,y=from[1]+(to[1]-from[1])*t;if(apertureClear(studies,x,y))continue;
  if(impactSpeed>=7&&cut(studies,x,y,tick,1.0,'impact-opening')&&apertureClear(studies,x,y))continue;
  return {position:[to[0],to[1],z+(from[2]>to[2]?.01:-.01)],blocked:true};
 }return {position:to,blocked:false};
}
