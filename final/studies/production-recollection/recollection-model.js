import {terrainHeight,ridges,generatedPoint,worldCamera} from './world-model.js';
import {smooth} from './material-model.js';
export const recognition={center:[-1.0,2.1,-21],scale:1/6500,ridge:0,unfoldStart:4.85,unfoldEnd:5.25};
export function crestPoint(t){const r=ridges[recognition.ridge],x=Math.min(r.path.length-1-1e-9,t*(r.path.length-1)),i=Math.floor(x),a=x-i,p=r.path[i].map((v,j)=>v+(r.path[i+1][j]-v)*a);return [p[0],terrainHeight(...p)+45,p[1]];}
export function sectionTerrain(row,u){const z=[-11000,-3000,6500,14000][row],x=-21500+u*24500;return [x,terrainHeight(x,z),z];}
export function unfoldAt(e){return smooth((e-recognition.unfoldStart)/(recognition.unfoldEnd-recognition.unfoldStart));}
export function liftedTerrain(row,u,e){const p=sectionTerrain(row,u).map(x=>x*recognition.scale);p[1]+=(row+1)*.38*unfoldAt(e);return p;}
// The original historical event coordinates are not material measurements.
// Three marked image features are registered to actual section projections as
// an explicitly new spatial reading; original pixels/numbers remain intact.
export const eventRegistration={interval:[3.64,3.86],depth:-4.6,crop:[.335,.48,.675,.86],anchors:[{uv:[.5,.5],k:2,u:.54,label:'中心 / 截线 03'},{uv:[529/1500,1-255/1500],k:1,u:.48,label:'Home / 截线 02 · u=.48'},{uv:[943/1500,1-441/1500],k:1,u:.59,label:'Cold War / 截线 02 · u=.59'}]};
export const eventTargets=()=>eventRegistration.anchors.map(a=>generatedPoint(a.k,a.u,eventRegistration.depth));
export function eventPaper(u,v){const a=eventRegistration.anchors,p=eventTargets(),dx=u-a[0].uv[0],dy=v-a[0].uv[1],b=a[1].uv.map((x,i)=>x-a[0].uv[i]),c=a[2].uv.map((x,i)=>x-a[0].uv[i]),det=b[0]*c[1]-b[1]*c[0],s=(dx*c[1]-dy*c[0])/det,t=(b[0]*dy-b[1]*dx)/det;return p[0].map((x,j)=>x+s*(p[1][j]-x)+t*(p[2][j]-x));}
export function registrationPose(e){const [a,b]=eventRegistration.interval,q=e<a?-smooth((a-e)/.55):smooth((e-b)/.50);return {shift:[q*.36,q*.12,q*.60],turn:q*.28};}
export const sea={xs:[-85,-52,-31,-17,-5,8,24,45,77],levels:[2.4,-5.1,4.2,-1.8,2.7,-3.3,5.4,-2.1,1.2],zs:[-57,-73,-94,-118,-150],tides:[0,.7,-.4,.9,.2],base:-8.5};
function linearAt(x,stations,values){let i=0;while(i<stations.length-2&&x>stations[i+1])i++;const u=(x-stations[i])/(stations[i+1]-stations[i]);return values[i]+u*(values[i+1]-values[i]);}
export function seaHeight(x,z){return sea.base+linearAt(x,sea.xs,sea.levels)+linearAt(-z,sea.zs.map(z=>-z),sea.tides);}
export const columns=[[-10,-82,.52,13],[-4,-91,.34,18],[9,-96,.66,15],[17,-112,.44,22],[-24,-114,.8,19]];
export const paperRoutes=[{id:'approach-column',a:[-17,-70],b:[-11.6,-79],period:63,size:1.45,type:'boat'},{id:'return-current',a:[4,-77],b:[13,-91],period:89,size:1.8,type:'plane'},{id:'cross-current',a:[23,-103],b:[11.5,-93.2],period:71,size:1.6,type:'boat'},{id:'far-plane',a:[-20,-112],b:[-8,-124],period:107,size:2.3,type:'plane'}];
export function paperPose(route,t){const phase=t/route.period*Math.PI*2,u=(1-Math.cos(phase))*.5,x=route.a[0]+(route.b[0]-route.a[0])*u,z=route.a[1]+(route.b[1]-route.a[1])*u;return {position:[x,seaHeight(x,z)+.50+.11*Math.sin(phase*2),z],turn:Math.atan2(route.b[0]-route.a[0],route.b[1]-route.a[1]),rock:.055*Math.sin(phase)};}
// A single sheet: central keel/crease, two buoyant folded slopes, free pointed
// bow and stern. Piecewise-linear folds rather than ornamental curved noise.
export function foldedPaper(type,u,v){const x=(u-.5)*2,z=(v-.5)*3,taper=type==='plane'?Math.max(.04,v):Math.max(.035,1-Math.abs(2*v-1)),w=x*taper;let h=type==='plane'?.35*Math.abs(x)+.20*(1-v):.52*Math.abs(x)-.23*(1-Math.abs(x));return [w,h,z];}
export function projectedPoint(p,e){const c=worldCamera(e),d=c[2]-p[2];return [p[0]/d,p[1]/d];}
