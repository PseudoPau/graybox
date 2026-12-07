import {sheetPoint,seamCenter,seamHalfWidth,seeded} from '../production-p01/construction.js';
export {seamCenter,seamHalfWidth,seeded};
export const space={
 constraints:{peelCenter:.38,peelSpread:.23,leftTangent:-.65,rightTangent:.8,raisedClampCenter:.80,raisedClampSpread:.09},
 materialSamples:[-.69,-.66,-.61,-.54,-.46,-.35,-.21,-.08,.05,.15,.28,.40,.49,.57,.64,.69],
 seed:41,duration:42,maxExponent:4,source:{center:[-1.55,1.55,-.08],side:4.8},
 cameraStations:[[0,9],[.45,3.7],[.92,.08],[1.25,-.07],[1.7,-.30],[2.35,-.78],[2.75,-1.12],[3.15,-1.42],[3.5,-1.82],[4,-2.5]],
 // Main B construction is authored; every bearing belongs to a connected bay.
 bearings:[[-4.1,.8,5.5,.65,6,2.3,-.12],[3.2,.7,3.1,.38,5.8,1.1,.15],[-2.0,4.1,3.2,10,.44,2.1,-.09],[-1.0,-1.15,2.6,12,.42,11,.015],[-4.2,2.4,-1.3,.85,6.4,2,-.2],[3.8,3,-2.4,.48,7,1,.28],[-1,5.8,-1.4,12,.25,2,-.16]],
 holes:[{t:.26,u:.22,rt:.046,ru:.13},{t:.38,u:.72,rt:.064,ru:.16},{t:.54,u:.40,rt:.07,ru:.12},{t:.70,u:.80,rt:.06,ru:.12},{t:.88,u:.23,rt:.055,ru:.14}],
 sections:[.64,.80,.98],projectionDepths:[-2.7,-3.9,-5.8],
 shots:[['B',0],['B-near',.48],['lip',.88],['throat',1.26],['reversal',1.72],['D',2.12],['D-E',2.65],['climax',3.15],['E',3.73],['end',4]]
};
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const bell=t=>Math.exp(-(((t-space.constraints.peelCenter)/space.constraints.peelSpread)**2));
// P0.1 remains byte-identical and is the exact t=0 inheritance kernel.
// A chamber and tilted folds replace the previous two smooth walls.
export function hostPoint(side,layer,t,v){
 const p=sheetPoint(side,layer,t,v),h=1-Math.exp(-7*t),b=bell(t)*h;
 return [p[0]+side*(.35*b+.045*h*v*(1-(v/.74)**2))+.09*h*v,
  p[1]+v*.46*b+.06*h*(t-.38)*(side<0?1:-.4),p[2]];
}
export function hostEnd(side,layer,v){return .66+.18*(side<0?1:0)+.10*(v+.74)/1.48+layer*.055;}
export function vaultPoint(t,u,upper=false){
 const a=hostPoint(-1,2,t,upper?.44:-.47),b=hostPoint(1,2,t,upper?.44:-.47);
 if(u===0)return a;if(u===1)return b;
 const sign=upper?1:-1,bow=(.055+.34*bell(t)+.08*t)*(4*u*(1-u));
 return a.map((x,i)=>x+(b[i]-x)*u+(i===1?sign*bow:i===2?.08*t*(4*u*(1-u)):0));
}
export function occupied(t,u,upper=false){return !space.holes.some(h=>((t-h.t)/(h.rt*(upper?1:.8)))**2+((u-(upper?h.u:1-h.u))/h.ru)**2<1);}
// Diagonal diaphragm with clamped unequal end slopes. Its two endpoints
// are real host samples; cubic controls encode the chosen end constraints.
export function sectionPoint(t,u){
 const a=hostPoint(-1,2,t,-.44),b=hostPoint(1,2,t,.44),span=b[0]-a[0];
 if(u===0)return a;if(u===1)return b;
 const raised=Math.exp(-(((t-space.constraints.raisedClampCenter)/space.constraints.raisedClampSpread)**2));
 const left=space.constraints.leftTangent+1.15*raised,right=space.constraints.rightTangent-1.6*raised;
 const c=a.map((x,i)=>x+(i===0?.28*span:i===1?left*.28*span:0));
 const d=b.map((x,i)=>x-(i===0?.28*span:i===1?right*.28*span:0));
 const q=1-u;return a.map((x,i)=>q*q*q*x+3*q*q*u*c[i]+3*q*u*u*d[i]+u*u*u*b[i]);
}
export function ribbonPoint(index,q,u,exponent){
 const center=space.sections[index],progress=smooth((exponent-2.10)/.75),half=.078*(1-progress)+.0025*progress;
 return sectionPoint(center+(q-.5)*2*half,u);
}
export function attachment(side,layer,t,v){
 const a=hostPoint(side,layer,t,v),b=hostPoint(side,layer+1,t+.035,v+.06);
 return {id:`${side}/${layer}/${t}/${v}`,a,b,points:Array.from({length:25},(_,i)=>{if(!i)return a;if(i===24)return b;const q=i/24;return a.map((x,k)=>x+(b[k]-x)*q+(k===1?Math.hypot(...b.map((x,i)=>x-a[i]))*.2*4*q*(1-q):0));})};
}
export function projectSection(index,u,plane,exponent=4){
 const origin=hostPoint(-1,1,.22,.05),p=sectionPoint(space.sections[index],u),depth=space.projectionDepths[plane],normal=[[.15,-.20],[-.25,.14],[.20,.12]][plane],delta=p.map((x,i)=>x-origin[i]),full=(depth-origin[2]-normal[0]*origin[0]-normal[1]*origin[1])/(delta[2]+normal[0]*delta[0]+normal[1]*delta[1]),ratio=1+smooth((exponent-2.1)/1.2)*(full-1);
 return [origin[0]+ratio*(p[0]-origin[0]),origin[1]+ratio*(p[1]-origin[1]),origin[2]+ratio*(p[2]-origin[2])];
}
export function cameraAt(e){
 const p=clamp(e,0,4),a=space.cameraStations;let i=0;while(i<a.length-2&&p>a[i+1][0])i++;
 const q=(p-a[i][0])/(a[i+1][0]-a[i][0]);
 // Linear in each authored interval, continuous with nonzero travel throughout.
 return [0,0,a[i][1]+(a[i+1][1]-a[i][1])*q];
}
export const stageAt=e=>e<.72?'B / 承托与黑面':e<1.45?'B → D / 压缩':e<2.48?'D / 局部反成巨室':e<3.4?'D → E / 材料收束，截线留存':'E / 投影关系成为空间';
