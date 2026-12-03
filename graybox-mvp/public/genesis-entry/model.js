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
 if(a.holes.some((h,i)=>a.holes.slice(i+1).some(q=>Math.hypot(h.x-q.x,h.y-q.y)<h.radius+q.radius+.1)))return null;
 if(typeof f.broken!=='boolean'||!Array.isArray(f.pieces)||f.pieces.length!==(f.broken?20:0)||!f.pieces.every((p,i)=>p.id===i&&finiteVector(p.position)&&Math.hypot(...p.position)<=12.001&&finiteVector(p.velocity)&&Math.hypot(...p.velocity)<50)||!Array.isArray(f.bonds)||f.bonds.length>30||!f.bonds.every(b=>Number.isInteger(b.a)&&Number.isInteger(b.b)&&b.a>=0&&b.b<20&&b.a<b.b&&Number.isFinite(b.rest)&&b.rest>0))return null;
 if(new Set(f.bonds.map(b=>b.a+':'+b.b)).size!==f.bonds.length||f.bonds.some(b=>b.rest>6)||!f.broken&&f.bonds.length)return null;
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
const phi=(1+Math.sqrt(5))/2,rawVertices=[[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],[0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],[phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]],vertices=rawVertices.map((v,i)=>v.map((x,k)=>x/Math.hypot(...v)*(2.3+(Math.sin(i*2.71)+1)*.45)*[1,.83,1.06][k]));
const faces=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
export const FRAGMENTS=faces.map((face,id)=>{const points=[[0,0,0],...face.map(i=>vertices[i])],center=[0,1,2].map(k=>points.reduce((sum,p)=>sum+p[k],0)/4),[a,b,c]=points.slice(1),volume=Math.abs(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;return {id,center,points:points.map(p=>p.map((v,k)=>v-center[k])),volume,mass:volume};});
const totalVolume=FRAGMENTS.reduce((sum,p)=>sum+p.volume,0);for(const p of FRAGMENTS)p.mass/=totalVolume;
export const FRACTURE_RADIUS=Math.max(...vertices.map(v=>Math.hypot(...v)))+.18;
export function breakObject(studies,tick,impulse){const f=studies.objects.fracture;if(f.broken||!finiteVector(impulse))return false;f.broken=true;f.pieces=FRAGMENTS.map(p=>({id:p.id,position:[...p.center],velocity:p.center.map((v,k)=>v/Math.hypot(...p.center)*(1.1+(Math.sin(p.id*3.1)+1)*.65)+impulse[k]*(.12+(p.id%5)*.065))}));record(studies,'fracture','fracture-impact',tick,{fragments:20,impulse:[...impulse]});return true;}
export function fractureMotion(studies,from,to,tick,impactSpeed=0){
 if(studies.objects.fracture.broken)return {position:to,blocked:false};const d=to.map((v,k)=>v-from[k]),a=d.reduce((s,v)=>s+v*v,0);if(a<1e-12)return {position:to,blocked:false};const b=2*from.reduce((s,v,k)=>s+v*d[k],0),c=from.reduce((s,v)=>s+v*v,0)-FRACTURE_RADIUS**2,disc=b*b-4*a*c;if(disc<0)return {position:to,blocked:false};const t=(-b-Math.sqrt(disc))/(2*a);if(t<0||t>1)return {position:to,blocked:false};
 if(impactSpeed>=7&&breakObject(studies,tick,d.map(v=>v/Math.sqrt(a)*impactSpeed)))return {position:to,blocked:false};return {position:from.map((v,k)=>v+d[k]*Math.max(0,t-.002)),blocked:true};
}
export function connect(studies,a,b,tick){const f=studies.objects.fracture;if(!f.broken||![a,b].every(i=>Number.isInteger(i)&&i>=0&&i<20)||a===b||f.bonds.length>=30)return false;[a,b]=[a,b].sort((a,b)=>a-b);if(f.bonds.some(p=>p.a===a&&p.b===b))return false;const rest=Math.hypot(...FRAGMENTS[a].center.map((v,k)=>v-FRAGMENTS[b].center[k]));f.bonds.push({a,b,rest});record(studies,'fracture','connect',tick,{a,b});return true;}
// Bounded mass/spring study, fixed orientation; not a general rigid-body engine.
export function evolveStudies(studies){const f=studies.objects.fracture;if(!f.broken)return;const dt=1/64;
 for(let n=0;n<8;n++){
  for(const bond of f.bonds){const a=f.pieces[bond.a],b=f.pieces[bond.b],delta=b.position.map((v,k)=>v-a.position[k]),length=Math.hypot(...delta)||1,force=(length-bond.rest)*.125;for(let k=0;k<3;k++){const dv=delta[k]/length*force*dt;a.velocity[k]+=dv/FRAGMENTS[bond.a].mass;b.velocity[k]-=dv/FRAGMENTS[bond.b].mass;}}
  for(const p of f.pieces){const speed=Math.hypot(...p.velocity);if(speed>20)p.velocity=p.velocity.map(v=>v*20/speed);for(let k=0;k<3;k++){p.velocity[k]*=Math.exp(-dt*.7);p.position[k]+=p.velocity[k]*dt;}const r=Math.hypot(...p.position);if(r>12){const normal=p.position.map(v=>v/r),out=p.velocity.reduce((s,v,k)=>s+v*normal[k],0);p.position=normal.map(v=>v*12);if(out>0)p.velocity=p.velocity.map((v,k)=>v-normal[k]*out*1.3);}}
 }
}
