import {cameraAt,space,smooth,leafPoint} from './material-model.js';
export {generatedPoint,ruleDepths,ruleText,states,semantics} from '../production-continuum/world-model.js';
export const score={min:-6,max:6,speed:4/42,bde:[0,4],fov:55};
export const macroStations=[[0,9],[-1,48],[-2,270],[-3,1650],[-4,9500],[-5,35000],[-6,80000]];
export function worldCamera(e){if(e<=-6)return [0,0,80000];if(e>=0&&e<=4)return cameraAt(e);if(e>4)return [0,0,-2.5-2.1*(10**(.7*(e-4))-1)];const q=Math.max(0,Math.min(5.999999,-e)),i=Math.floor(q),u=q-i;return [0,0,Math.exp(Math.log(macroStations[i][1])*(1-u)+Math.log(macroStations[i+1][1])*u)];}
export const stage=e=>e<-5.2?'A / 世界的整体与作用场':e<-3.5?'A / 地形与聚集网络':e<-1.1?'C / 地貌中的构造群':e<.72?'B / 叠合黑面与视差缝隙':e<1.45?'B → D / 材料缝隙':e<2.48?'D / 层间物质':e<3.4?'E / 位移与截取':e<4.3?'E → F / 规则与生成':e<5.45?'F / 运动中的表征':'F / Reference Book';
export const ridges=[
 {path:[[-19000,-11000],[-11000,-3000],[-6500,6500],[-14000,14000]],height:6500,width:2400},
 {path:[[18000,-16000],[14500,-4000],[6500,3500],[11000,15000]],height:4800,width:3200},
 {path:[[-13000,-14500],[-2000,-17000],[7500,-10000]],height:4200,width:2100}
];
export function distanceToPath(x,z,path){let result=Infinity;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],u=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));result=Math.min(result,Math.hypot(x-a[0]-dx*u,z-a[1]-dz*u));}return result;}
export function terrainHeight(x,z){const d=Math.hypot(x,z),root=smooth(d/1500);let h=-.95-.16*d-.42*z;for(const r of ridges)h+=root*r.height*Math.exp(-((distanceToPath(x,z,r.path)/r.width)**2));const basin=root*(2300*Math.exp(-(((x+2000)/5200)**2)-((z+3000)/7000)**2));return h-basin;}
export function terrainPoint(u,v,layer=0){const a=2*u-1,b=2*v-1,z=Math.sign(b)*22000*Math.abs(b)**3,width=24500*(.07+.93*Math.sin(Math.PI*v)**.65)*(.82+.15*Math.cos(v*Math.PI*3)+.10*Math.sin(v*Math.PI*5)),x=Math.sign(a)*width*Math.abs(a)**3;return [x,terrainHeight(x,z)-layer*(180+Math.hypot(x,z)*.025),z];}
export const districts=[
 {id:'bearing-neighborhood',anchor:[-12,0,18],size:5,turn:-.28,lean:.13,levels:3},
 {id:'crossing',anchor:[38,0,105],size:17,turn:.71,lean:-.21,levels:4},
 {id:'west-terrace',anchor:[-220,0,310],size:54,turn:-.62,lean:.34,levels:5},
 {id:'ridge-construction',anchor:[480,0,790],size:130,turn:.39,lean:-.29,levels:4},
 {id:'basin-residue',anchor:[-1150,0,-1200],size:230,turn:1.07,lean:.18,levels:3},
 {id:'far-bank',anchor:[2050,0,-2300],size:390,turn:-.91,lean:-.12,levels:3}
];
export function districtPoint(k,u,v,level=0){const d=districts[k],a=(u-.5)*d.size*3.8,b=(v-.5)*d.size*2.9,c=Math.cos(d.turn+d.lean*level*.12),s=Math.sin(d.turn+d.lean*level*.12),x=d.anchor[0]+a*c-b*s,z=d.anchor[2]+a*s+b*c;return [x+d.lean*level*d.size*.35,terrainHeight(d.anchor[0],d.anchor[2])+level*d.size*.85+.10*d.size*Math.sin(v*Math.PI),z];}
export function bearingRelay(index,t,v){const b=space.bearings[index],edge=index%2,x=(edge-.5)*b[3],y=(v-.5)*b[4],c=Math.cos(b[6]),s=Math.sin(b[6]),a=[b[0]+x*c-y*s,b[1]+x*s+y*c,b[2]-b[5]/2],target=districtPoint(index%2,.15+.1*index,.5,1),q=t*t*(3-2*t);return a.map((x,i)=>x+(target[i]-x)*q+(i===0?(index%2?1:-1)*3*Math.sin(Math.PI*t):i===1?2*Math.sin(Math.PI*t):0));}
export const systems=[
 {id:'west-pull',center:[-11000,5200,-8000],radii:[17500,7700],incline:.38,turn:-.37,period:113,phase:.24,body:1450},
 {id:'upper-return',center:[6500,14500,-13000],radii:[12700,4600],incline:1.01,turn:.68,period:79,phase:.2,body:930},
 {id:'eastern-drift',center:[12800,10000,-9500],radii:[19500,6100],incline:-.62,turn:-.81,period:157,phase:.8,body:1850},
 {id:'small-assembly',center:[-18000,-6000,6000],radii:[7500,2800],incline:.73,turn:.27,period:47,phase:1.14,body:460}
];
export function orbitPoint(s,time,offset=0){const a=(time/s.period)*Math.PI*2+s.phase+offset,x=s.radii[0]*Math.cos(a),y=s.radii[1]*Math.sin(a),c=Math.cos(s.turn),d=Math.sin(s.turn);return [s.center[0]+x*c-y*Math.cos(s.incline)*d,s.center[1]+x*d+y*Math.cos(s.incline)*c,s.center[2]+y*Math.sin(s.incline)];}
export function motionAngle(time,period,phase=0){return time*Math.PI*2/period+phase;}
export function separation(time,period=43,phase=0){return (1-Math.cos(motionAngle(time,period,phase)))*.5;}
// Prescribed brush supports connect image coordinates and black material. The
// free seam region remains fixed, preserving D030's actual entrance/rim data.
export const brushes=[{center:[.14,.75],radius:.43,pull:[.16,.08],twist:.24},{center:[.80,.89],radius:.34,pull:[-.12,.16],twist:-.18}];
export function liquifyUV(u,v,time=0){let x=u,y=v;for(const b of brushes){const dx=x-b.center[0],dy=y-b.center[1],q=Math.max(0,1-Math.hypot(dx,dy)/b.radius),a=b.twist*q*q,ca=Math.cos(a),sa=Math.sin(a);x=b.center[0]+dx*ca-dy*sa+b.pull[0]*q*q;y=b.center[1]+dx*sa+dy*ca+b.pull[1]*q*q;}return [x,y];}
export function blackWarp(p){const [x,y,z]=p,u=(x+3.95)/4.8,v=(y+.85)/4.8,uv=liquifyUV(u,v),fixed=1-smooth((x+.40)/.20)*(1-smooth((y-.20)/.30));return [x+(uv[0]-u)*4.8*fixed,y+(uv[1]-v)*4.8*fixed,z+fixed*(.12*Math.sin(Math.PI*u)*v+.18*v*v)];}
export function overlapPoint(side,u,v,back=false){const seam=side<0?-.0015:.0015,x=side<0?-.20+(.1985)*u:seam+(.85-seam)*u,y=-.85+1.15*v,edge=side<0?u:1-u,z=(back?.185:.245)+.025*Math.sin(v*Math.PI)*(1-edge);return [x,y,z];}
export const climate=[
 {e:-6,bg:0x132338,fog:0x263e50,hemi:0xbdd9e2,ground:0x253d47,sun:0xffd1a0,ambient:1.35,exposure:1.06,reach:220000},
 {e:-4.5,bg:0x9eb7b8,fog:0xb6c5c3,hemi:0xd7e8e5,ground:0x4b625d,sun:0xffe1b2,ambient:1.3,exposure:1.05,reach:100000},
 {e:-2,bg:0xd0cbc0,fog:0xd0cbc0,hemi:0xf4e8cf,ground:0x666d62,sun:0xffe5bb,ambient:1.25,exposure:1.12,reach:1800},
 {e:0,bg:0xe9e3d6,fog:0xe9e3d6,hemi:0xfff5df,ground:0x6c7b66,sun:0xffefcf,ambient:1.15,exposure:1.18,reach:18},
 {e:1.8,bg:0x697c70,fog:0x74887a,hemi:0xd5e7d5,ground:0x344d4b,sun:0xffd6a0,ambient:.88,exposure:1.08,reach:3.8},
 {e:3.5,bg:0xcbdcd9,fog:0xcbdcd9,hemi:0xe6f0eb,ground:0x728d86,sun:0xe4eaf5,ambient:1.22,exposure:1.13,reach:9},
 {e:5,bg:0xeae3d2,fog:0xeae3d2,hemi:0xf7eed8,ground:0x768474,sun:0xffdfb6,ambient:1.35,exposure:1.12,reach:38},
 {e:6,bg:0xddd8c9,fog:0xddd8c9,hemi:0xf6e9d4,ground:0x526e69,sun:0xffdec1,ambient:1.25,exposure:1.10,reach:85}
];
export function climatePair(e){let i=0;while(i<climate.length-2&&e>climate[i+1].e)i++;return {a:climate[i],b:climate[i+1],q:smooth((e-climate[i].e)/(climate[i+1].e-climate[i].e))};}
export function disclosureDepth(e){return e<2.5?-1.3:e<4?-1.3-4.5*smooth((e-2.5)/1.5):-5.8-100*smooth((e-4)/2);}
