// D030: authored layered material. These are boundary conditions and a recorded
// deformation, not a mechanics solver. D028's camera, scale reversal and score stay.
import {space as previous,cameraAt,seeded,smooth,hostPoint as envelope,hostEnd as previousEnd,sectionPoint as previousSection} from '../production-bde/space-model.js';
export {cameraAt,seeded,smooth};
export const material={
 leaf:{left:-.20,right:.85,bottom:-.85,clamp:.12,depths:[0,.016,.030,.050],thickness:[.012,.008,.018,.025],lift:[1.18,1.15,1.12,1.10],roll:[.19,.135,.085,.04]},
 layers:[{name:'致密炭黑表皮',rigidity:1,thickness:.012},{name:'弱黏结界面',rigidity:.22,thickness:.008},{name:'承力薄层',rigidity:.72,thickness:.018},{name:'纤维基质',rigidity:.12,thickness:.025}],
 // Bands split from ONE attached sheet. Tears grow from a released edge along
 // the fibre direction; no independent perforation footprints or random holes.
 bands:[{lo:0,hi:.21,release:.18,end:.89,peel:.022},{lo:.21,hi:.39,release:.27,end:.73,peel:.078},{lo:.39,hi:.66,release:.36,end:.95,peel:-.038},{lo:.66,hi:.82,release:.23,end:.81,peel:.061},{lo:.82,hi:1,release:.45,end:.92,peel:.012}],
 folds:[{t:.29,v:-.35,span:.18,width:.22,depth:.042},{t:.56,v:.26,span:.24,width:.30,depth:-.058},{t:.78,v:-.12,span:.18,width:.27,depth:.032}],
 gauges:[.08,.17,.29,.43,.57,.71,.83,.94],
};
export const space={...previous,holes:[],materialSamples:[-.69,-.62,-.48,-.27,-.08,.12,.31,.49,.65]};
const clamp=x=>Math.max(0,Math.min(1,x));
const cap=x=>{const a=Math.abs(x);return a>=1?0:(1-a*a)**2;};
const mix=(a,b,q)=>a.map((x,i)=>x+(b[i]-x)*q);
export function leafPoint(layer,x,q,underside=false){
 const L=material.leaf,profile=smooth((x-L.left)/.20),base=L.clamp+(L.bottom-L.clamp)*q;
 // A brittle skin folds at two recorded hinges; inner leaves retain different
 // shallow inclinations. No four identical round rolls, and no random damage.
 const knots=[0,.06,.23,.67,1],ys=[[.12,.0618,.048,.094,.16],[.12,.0618,.036,.060,.11],[.12,.0618,.024,.032,.07],[.12,.0618,.012,.015,.03]][layer],zs=[[0,0,.035,.090,.130],[0,0,.020,.065,.100],[0,0,.015,.032,.048],[0,0,.006,.018,.026]][layer];
 let i=0;while(i<knots.length-2&&q>knots[i+1])i++;const a=(q-knots[i])/(knots[i+1]-knots[i]),y=ys[i]+(ys[i+1]-ys[i])*a,z=zs[i]+(zs[i+1]-zs[i])*a;
 return [x,base+(y-base)*profile,z*profile-L.depths[layer]-(underside?L.thickness[layer]:0)];
}
export function lipPoint(side,layer,v){const q=(v+.74)/1.48,L=material.leaf,center=(L.left+L.right)/2;return leafPoint(layer,center+side*(L.right-L.left)/2*(1-q),1);}
export function hostPoint(side,layer,t,v){
 if(t===0)return lipPoint(side,layer,v);
 const p=envelope(side,layer,t,v),lip=lipPoint(side,layer,v),old=envelope(side,layer,0,v),relay=1-smooth(t/.19);
 const rigid=material.layers[layer].rigidity;
 let displacement=0;for(const f of material.folds)displacement+=f.depth*cap((t-f.t)/f.span)*cap((v-f.v)/f.width)*(1-rigid*.65);
 return [p[0]+relay*(lip[0]-old[0])+side*displacement,p[1]+relay*(lip[1]-old[1])+displacement*.3,p[2]+relay*lip[2]];
}
export function hostEnd(side,layer,v){return previousEnd(side,layer,v)-(.025+.025*layer)*cap((v-.18)/.42);}
const bell=t=>Math.exp(-(((t-space.constraints.peelCenter)/space.constraints.peelSpread)**2));
export function vaultPoint(t,u,upper=false){
 const a=hostPoint(-1,2,t,upper?.44:-.47),b=hostPoint(1,2,t,upper?.44:-.47);if(u===0)return a;if(u===1)return b;
 const bow=(.055+.34*bell(t)+.08*t)*4*u*(1-u);return a.map((x,i)=>x+(b[i]-x)*u+(i===1?(upper?1:-1)*bow:i===2?.08*t*4*u*(1-u):0));
}
export function bandEnd(index,upper){return material.bands[index].end*(upper?1:1.85);}
export function bandPoint(index,t,q,upper=false,underside=false){
 const b=material.bands[index],release=smooth((t-b.release)/.21),end=bandEnd(index,upper),free=smooth((t-(end-.24))/.24),gap=.012*release;
 const u=b.lo+(b.hi-b.lo)*q+gap*(1-2*q)*(index===0?q:index===4?1-q:1);
 const p=vaultPoint(t,u,upper),edge=4*(q-.5)**2,sign=upper?1:-1;
 // A thin flexible strip curls at a torn side, but retains its bonded root.
 const hinge=Math.max(0,1-Math.abs((q-.68)/.24)),deflection=b.peel*release*(.25+.75*edge)*(1+(free*.7))+.018*release*hinge*(index%2?1:-1);
 const thickness=(index===2?.013:.006)*(1-.35*free);
 return [p[0]+.018*release*free*4*q*(1-q),p[1]+sign*deflection-(underside?sign*thickness:0),p[2]+.032*release*free*edge];
}
export function attachment(side,layer,t,v){
 const a=hostPoint(side,layer,t,v),b=hostPoint(side,layer+1,t+.035,v+.06),distance=Math.hypot(...b.map((x,i)=>x-a[i]));
 return {id:`${side}/${layer}/${t}/${v}`,a,b,points:Array.from({length:25},(_,i)=>{if(!i)return a;if(i===24)return b;const q=i/24;return a.map((x,k)=>x+(b[k]-x)*q+(k===1?distance*.2*4*q*(1-q):0));})};
}
const restCache=new Map(),sectionCache=new Map(),cacheLimit=32768;
export const cacheSizes=()=>({rest:restCache.size,section:sectionCache.size,limit:cacheLimit});
export function restSectionPoint(t,u){
 const key=`${t}/${u}`;if(restCache.has(key))return restCache.get(key);
 // Same clamped diaphragm as D028, but its endpoints inherit the new material.
 const p=previousSection(t,u),a=envelope(-1,2,t,-.44),b=envelope(1,2,t,.44),aa=hostPoint(-1,2,t,-.44),bb=hostPoint(1,2,t,.44);
 const result=p.map((x,i)=>x+(aa[i]-a[i])*(1-u)+(bb[i]-b[i])*u);if(restCache.size<cacheLimit)restCache.set(key,result);return result;
}
export function sectionPoint(t,u){
 const key=`${t}/${u}`;if(sectionCache.has(key))return sectionCache.get(key);
 const p=restSectionPoint(t,u),bound=16*u*u*(1-u)*(1-u),release=smooth((t-.46)/.30),clampResponse=cap((t-.80)/.14);
 const crease=Math.max(0,1-Math.abs((u-[.29,.57,.71][Math.min(2,Math.max(0,Math.round((t-.64)/.17)))])/.13));
 const result=[p[0],p[1]+bound*release*(.072-.13*clampResponse)+.026*release*crease,p[2]+bound*release*.043];if(sectionCache.size<cacheLimit)sectionCache.set(key,result);return result;
}
export function ribbonPoint(index,q,u,e){
 const center=space.sections[index],progress=smooth((e-2.10)/.75),residue=cap((u-[.17,.63,.86][index])/.065),half=.078*(1-progress)+(.0025+.035*residue)*progress;
 const c=sectionPoint(center,u),p=sectionPoint(center+(q-.5)*.156,u);
 // Contract the recorded material sample toward its invariant center. This
 // affine geometry can be uploaded once, without re-solving every frame.
 return c.map((x,i)=>x+(p[i]-x)*half/.078);
}
let originCache;
export function projectionOrigin(){return originCache??=(hostPoint(-1,1,.22,.05));}
export function projectPoint(p,plane,e=4){
 const o=projectionOrigin(),depth=space.projectionDepths[plane],n=[[.15,-.20],[-.25,.14],[.20,.12]][plane],d=p.map((x,i)=>x-o[i]);
 const full=(depth-o[2]-n[0]*o[0]-n[1]*o[1])/(d[2]+n[0]*d[0]+n[1]*d[1]),ratio=1+smooth((e-2.1)/1.2)*(full-1);
 return o.map((x,i)=>x+ratio*d[i]);
}
export const projectSection=(index,u,plane,e=4)=>projectPoint(sectionPoint(space.sections[index],u),plane,e);
export const projectRest=(index,u,plane,e=4)=>projectPoint(mix(sectionPoint(space.sections[index],u),restSectionPoint(space.sections[index],u),smooth((e-2.1)/1.2)),plane,e);
export function skinBounds(k,u){
 const fronts=[[.24,.48,.81],[.16,.37,.73],[.21,.61,.88]][k];
 const tear=Math.max(...fronts.map((v,i)=>Math.max(0,1-Math.abs((u-v)/(.035+i*.009)))*(.29+i*.045)));
 return [tear,1-.17*Math.max(0,1-Math.abs((u-fronts[1]-.06)/.055))];
}
export function skinPoint(k,q,u,e,underside=false){
 const [lo,hi]=skinBounds(k,u),v=q<=.5?lo+(.5-lo)*q*2:.5+(hi-.5)*(q-.5)*2;
 const focus=k===0?cap((u-.43)/.27):k===2?cap((u-.73)/.22):0;
 const local=.5+(v-.5)*(1-.42*focus),p=ribbonPoint(k,local,u,e);return [p[0],p[1]-(underside?.003:0),p[2]];
}
export const stageAt=e=>e<.72?'B / 完整黑面，局部剥离':e<1.45?'B → D / 自由边与层间空隙':e<2.48?'D / 薄层、黏结与纤维':e<3.4?'D → E / 物质与作用共存':'E / 约束、位移与投影';
