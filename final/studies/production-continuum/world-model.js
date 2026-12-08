import {space,cameraAt as bdeCamera,sectionPoint,projectionOrigin,projectSection,smooth,material} from './material-model.js';
import {GENEALOGY_NODES,WORLD_GENEALOGY} from '../../genealogy-config.js';
export const score={min:-6,max:6,speed:4/42,bde:[0,4],fov:55};
export const states=GENEALOGY_NODES.map(n=>({...n,title:n.exponent===-9?'创作依据 / Reference Book':n.title,legacyTitle:n.title,travel:-n.exponent/1.5}));
export const semantics=WORLD_GENEALOGY.map(w=>({...w,name:w.id==='human'?'创作与人的痕迹 / Reference Book':w.name}));
export const basins=[
 {id:'west',center:[-7800,1250,-1800],width:6500,length:10500,rise:1600,turn:-.23,layers:4},
 {id:'east',center:[5700,-1600,-3600],width:4600,length:7400,rise:-1250,turn:.38,layers:3},
 {id:'upper',center:[-1800,5800,-7200],width:3300,length:6100,rise:1300,turn:-.61,layers:3}
];
export const spineLevels=[{scale:1,z:0,shear:0},{scale:5,z:35,shear:.14},{scale:24,z:210,shear:-.11},{scale:125,z:1500,shear:.08}];
export function bearingCorner(index,level,u,v){const b=space.bearings[index],s=spineLevels[level],x=(u-.5)*b[3],y=(v-.5)*b[4],c=Math.cos(b[6]),d=Math.sin(b[6]);return [(b[0]+x*c-y*d)*s.scale+s.shear*b[1]*s.scale,(b[1]+x*d+y*c)*s.scale,s.z+(b[2]-b[5]/2)*s.scale];}
const linear=(v,values)=>{const x=Math.max(0,Math.min(values.length-1-1e-10,v*(values.length-1))),i=Math.floor(x),q=x-i;return values[i]+(values[i+1]-values[i])*q;};
export function basinPoint(index,layer,u,v){
 const b=basins[index],shelf=linear(v,[.14,.48,1,.73,.21]),x=(u-.5)*b.width*(.62+.38*shelf),z=(v-.5)*b.length;
 const ridge=linear(u,[[.05,.3,1,.56,.70,-.12],[.1,.67,.35,.9,.42,.05],[0,.48,.9,.22,.6,.08]][index]);
 return [b.center[0]+Math.cos(b.turn)*x-Math.sin(b.turn)*z,b.center[1]+b.rise*ridge*shelf+layer*85,b.center[2]+Math.sin(b.turn)*x+Math.cos(b.turn)*z];
}
export function worldCamera(e){if(e<0)return [0,0,9*10**(-.57*e)];if(e<=4)return bdeCamera(e);return [0,0,-2.5-2.1*(10**(.7*(e-4))-1)];}
export const stage=e=>e<-3.7?'A / 多中心场域':e<-.8?'C / 转化中的组织':e<.72?'B / 构造与黑面':e<1.45?'B → D / 局部进入':e<2.48?'D / 材料内部':e<3.4?'D → E / 同一材料的转写':e<4.15?'E / 作用与投影':e<5.45?'F / 生成依据与结果':'F / Reference Book · 创作依据';
export function generatedPoint(k,u,depth){const o=projectionOrigin(),p=sectionPoint(space.sections[k],u),d=p.map((x,i)=>x-o[i]),nx=.20,ny=.12,lambda=(depth-o[2]-nx*o[0]-ny*o[1])/(d[2]+nx*d[0]+ny*d[1]);return o.map((x,i)=>x+lambda*d[i]);}
export const ruleDepths=[-5.8,-10,-17,-27,-42];
export const narrative=[
 {id:'origin',title:'01 / 从黑色方块出发',body:'先有物件与悬置它的场所。接近表面，整体成为内部。',source:'../../sources/origin.html',image:'../../archive/square-study.png',kind:'历史实机研究',depth:-29,k:0,u:.20,width:7.5,offset:[0,6.2,0],turn:1.12,aspect:1.5,caption:'2026.12.05 · 起点与场所研究'},
 {id:'failure',title:'02 / 失败改变了构造',body:'对称剥离虽通过技术检查，仍像刻意雕刻的拱口。材料必须有自己的发生依据。',source:'../production-material/index.html',image:'./assets/failure-symmetric-leaf.png',kind:'D029 实机记录 · 非艺术验收',depth:-45,k:1,u:.29,width:9,offset:[0,-3,0],turn:-1.08,aspect:1.5,caption:'D029 → D030 · 从图面合理到物质可信'},
 {id:'method',title:'03 / 从物质到创作依据',body:'同一曲面留下截线，同一参数生成结果。终点显露构造，也显露创造构造的过程。',source:'../relational-phase-b/index.html',image:'../relational-phase-b/assets/targets/storyboard-v1.png',kind:'AI 生成分镜 · 保留的静态目标',depth:-70,k:2,u:.34,width:10,offset:[0,8,0],turn:.65,aspect:.908,caption:'D024–D030 · 构造、转写、实机与决策'}
];
export function archiveCurve(index,q,row=0){const n=narrative[index],p=generatedPoint(n.k,n.u,n.depth),s=q-.5;return [p[0]+n.offset[0]+Math.cos(n.turn)*s*n.width,p[1]+n.offset[1]+row*n.width*.065+n.width*.11*s*s,p[2]+Math.sin(n.turn)*s*n.width+row*n.width*.015];}
export function ruleText(k,depth){const p=generatedPoint(k,.34,depth),o=projectionOrigin();return [`t = ${space.sections[k]}   u = 0.34`,`p = sectionPoint(t,u)`,`r = o + λ (p − o)`,`z = ${depth.toFixed(1)}   r = (${p.map(x=>x.toFixed(2)).join(', ')})`];}
