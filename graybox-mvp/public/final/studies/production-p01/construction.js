// P0.1 author-review candidate, not Phase C or a material simulation.
export const construction = Object.freeze({
  seed: 41, source: {side:4.8, center:[-1.55,1.55,-.08], thickness:.16},
  maxExponent:4, duration:32, surfaceSteps:132, crossSteps:50,
  layers:[0,.017,.041,.074], colors:[0xc4c0a8,0x899384,0xb0a282,0x687b71],
  anchors:[{id:'B',exponent:0,label:'构造 / 完整黑面与局部剥离'},
    {id:'BD',exponent:1.4,label:'局部 / 物件轮廓出画'},
    {id:'D',exponent:2.55,label:'夹层 / 两侧材料成为围合'},
    {id:'DE',exponent:3.25,label:'共存 / 附着点与截线'},
    {id:'E',exponent:4,label:'关系 / 材料残部与几何延展'}]
});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function seamCenter(v){return .13*v+.018*Math.sin(v*8);}
export function seamHalfWidth(v){return .009*Math.max(0,1-(v/.74)**2);}
// All material, sections and attachment endpoints use this ONE surface.
// t is material depth; v the cross-section. Beyond trim is explicitly
// geometric extrapolation, not unseen matter or a computed force field.
export function sheetPoint(side,layer,t,v){
  const depth=t*1.85, spread=.25*t+.50*t*t;
  const pleat=(.045*t*t)*Math.sin(v*6.2+t*9+side*.6);
  return [seamCenter(v)+side*(seamHalfWidth(v)+spread+construction.layers[layer]*t+pleat),
    v*(1-.72*(1-Math.exp(-5*t)))+.12*t*t*Math.sin(t*3+side),
    t===0?0:-depth+.022*t*Math.sin(v*4+t*2)];
}
export function materialEnd(side,layer,v){return .50+.10*Math.sin(v*3+side*.8)+.055*layer;}
export function connection(side,layer,t,v){
  const a=sheetPoint(side,layer,t,v),b=sheetPoint(side,layer+1,t+.035,v+.08);
  const points=Array.from({length:25},(_,i)=>{if(i===0)return [...a];if(i===24)return [...b];const q=i/24;
    return a.map((x,j)=>x+(b[j]-x)*q+(j===1?.025*t*Math.sin(Math.PI*q):0));});
  return {id:`${side}/${layer}/${t}/${v}`,hostA:{side,layer,t,v},hostB:{side,layer:layer+1,t:t+.035,v:v+.08},a,b,points};
}
export function cameraAt(exponent){const e=clamp(exponent,0,construction.maxExponent);return [0,0,9*10**(-e)-.9*(e/4)**3];}
export function stageAt(e){return e<1.1?'B / 构造':e<2.1?'B → D / 局部进入':e<3?'D / 材料围合':e<3.6?'D + E / 共存':'E / 关系显露';}
export function seeded(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}

// Attached lower/upper membranes span the same two hosts. Their edges are
// exact sheet samples. The sag is an authored displacement, not a solver.
export function bridgePoint(t,u,upper=false){
 const v=upper?.43:-.46,a=sheetPoint(-1,2,t,v),b=sheetPoint(1,2,t,v),q=Math.max(0,Math.min(1,u));
 if(q===0)return a;if(q===1)return b;
 return a.map((x,i)=>x+(b[i]-x)*q+(i===1?(upper?1:-1)*(.025+.12*t)*Math.sin(Math.PI*q):0));
}
