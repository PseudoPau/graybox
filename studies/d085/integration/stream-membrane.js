// D087 · route-scale continuous membrane.
// One continuous partial tube/sheet from the wet bed (12.65) to the studio edge (16.0).
// It is not a compact object at the shore: the observer passes into it, then it opens.
import {depositionAtPos, DEPOSIT_PALETTE} from './deposition.js'

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const mix=(a,b,t)=>a+(b-a)*t

export const STREAM_DEFAULTS={
 posStart:12.65,posEnd:16.02,radiusBase:3.65,radiusStart:.95,
 centerXStart:3.9,centerYStart:-1.28,centerYEnd:-.12,
 wrapStart:.45,wrapBase:1.42,thetaMid:-.13,twist:.16,fold:.25,
 fibers:30,segmentsU:132,segmentsV:36
}

export function streamParams(overrides={}){return {inputs:{disc:0,imprint:0},...STREAM_DEFAULTS,...overrides}}
// D089 · one longitudinal tear aligned with the studio window line.
// The studio window centre sightline meets the near shell around (u .40, v .51);
// the window-left line meets the distal shell near (u .88–.99, v .64).
// F-005 is moved to pos 15.6 and its three threads are sewn into the far lip of
// this same tear (banks.js: nearestTearPoint). No second aperture is introduced.
export const D089_TEAR={u0:.395,u1:.43,uRise1:.88,vFar:.64,half:.0028};
export function tearV(u){
 if(u<D089_TEAR.u0||u>0.995)return null
 if(u<=D089_TEAR.u1)return clamp(.51+(u-.40)*1.5,.50,.56)
 if(u<D089_TEAR.uRise1){const t=clamp((u-D089_TEAR.u1)/(D089_TEAR.uRise1-D089_TEAR.u1));return mix(.555,D089_TEAR.vFar,smooth(t))}
 return D089_TEAR.vFar
}

export function streamPos(u,p){return mix(p.posStart,p.posEnd,clamp(u))}
export function streamCenter(u,p,T){
 const pos=streamPos(u,p)
 const cx=p.centerXStart*(1-smooth((u-.30)/.34))
 const cy=mix(p.centerYStart,p.centerYEnd,smooth(u/.34))
 return new T.Vector3(cx,cy,-14*pos)
}
function frameAt(u,p,T){
 const e=1e-3,c=streamCenter(u,p,T)
 const t=streamCenter(Math.min(1,u+e),p,T).sub(streamCenter(Math.max(0,u-e),p,T)).normalize()
 const up=new T.Vector3(0,1,0)
 let side=new T.Vector3().crossVectors(up,t); if(side.lengthSq()<1e-6)side.set(1,0,0);side.normalize()
 const vert=new T.Vector3().crossVectors(t,side).normalize()
 return {c,t,side,vert}
}
export function sampleStream(u,v,p,T){
 const {c,side,vert}=frameAt(u,p,T)
 const pos=streamPos(u,p),dep=depositionAtPos(pos,p.inputs)
 const disc=clamp(p.inputs?.disc ?? 0),sign=clamp(p.inputs?.imprint ?? 0,-1,1)
 const emerge=smooth((u-.12)/.38),fade=1-smooth((pos-15.55)/.7)
 const rad=mix(p.radiusStart,p.radiusBase,emerge)*(1+.10*fade)*(.86+.19*dep)*(1+.16*disc+.07*Math.abs(sign))
 const wrap=mix(p.wrapStart,p.wrapBase,smooth((u-.10)/.38))*(1+.16*smooth((pos-15.4)/.6))*(.88+.17*dep)*(1+.07*disc-.05*sign)
 const theta=p.thetaMid + sign*.20 + p.twist*Math.sin(u*Math.PI) + (v-.5)*wrap*Math.PI
 const fold=1+p.fold*(.18*Math.cos(3*theta+u*7.2)+.09*Math.sin(5*theta-u*3.8))*emerge
 const r=rad*fold
 const pos0=c.clone().addScaledVector(side,Math.cos(theta)*r).addScaledVector(vert,Math.sin(theta)*r)
 const normal=side.clone().multiplyScalar(Math.cos(theta)).addScaledVector(vert,Math.sin(theta)).normalize()
 return {pos:pos0,normal,dep,theta}
}
export function buildStreamGeometry(T,p,su=p.segmentsU,sv=p.segmentsV){
 const posArr=[],uv=[],color=[],idx=[]
 const palette=DEPOSIT_PALETTE.map(h=>new T.Color(h));const paper=new T.Color(0xe9d4af),rose=new T.Color(0xd5a48e),teal=new T.Color(0x6f9f98)
 for(let i=0;i<=su;i++){
  const u=i/su
  for(let j=0;j<=sv;j++){
   const v=j/sv,s=sampleStream(u,v,p,T)
   posArr.push(s.pos.x,s.pos.y,s.pos.z);uv.push(u,v)
   const dep=s.dep, baseMix=1-smooth((u-.06)/.55)
   // Base of the sheet is made from the same pigments as the bed; upper/unfurled part becomes paper.
   const base=palette[1].clone().lerp(palette[5],.5+.5*Math.sin(s.theta*2+u*6))
   base.lerp(palette[0],.35*dep).lerp(palette[4],.18*baseMix)
   const col=new T.Color().copy(paper).lerp(base,.22+.78*baseMix)
   const edge=.5+.5*Math.sin(s.theta*3-u*5.5)
   col.lerp(rose,.22*edge*(1-baseMix)).lerp(teal,.22*(1-edge)*(1-baseMix))
   col.lerp(palette[5],.22*dep*baseMix*edge)
   color.push(col.r,col.g,col.b)
  }
 }
 for(let i=0;i<su;i++)for(let j=0;j<sv;j++){const a=i*(sv+1)+j,b=a+sv+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(posArr,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(idx);g.computeVertexNormals();return g
}
function pos01Column(u){return u}
export function buildStreamFibers(T,p,count=p.fibers){
 const group=new T.Group()
 const palette=DEPOSIT_PALETTE.map(h=>new T.Color(h))
 const colors=[palette[0].getHex(),palette[5].getHex(),palette[2].getHex(),palette[4].getHex()]
 const add=(points,color,radius)=>{
  if(points.length<2)return
  const curve=new T.CatmullRomCurve3(points)
  group.add(new T.Mesh(new T.TubeGeometry(curve,Math.min(32,points.length*2),radius,5,false),new T.MeshBasicMaterial({color,transparent:true,opacity:.86})))
 }
 for(let k=0;k<count;k++){
  const u0=.015+.75*((k*37)%97)/97
  const v0=.06+.88*((k*53)%89)/89
  const pts=[]
  for(let i=0;i<=13;i++){
   const u=Math.min(1,u0+i*.027)
   const v=clamp(v0+Math.sin(i*.75+k*.8)*.018)
   const s=sampleStream(u,v,p,T)
   pts.push(s.pos.clone().addScaledVector(s.normal,.036))
  }
  const dep=depositionAtPos(streamPos(u0,p),p.inputs)
  add(pts,colors[k%colors.length],.010+.006*dep)
  if(k%2===0){
   const q0=sampleStream(u0+.18,v0+.04,p,T);const br=[q0.pos.clone().addScaledVector(q0.normal,.04)]
   for(let i=1;i<=7;i++){
    const q=sampleStream(Math.min(1,u0+.18+i*.024),clamp(v0+.04+Math.sin(i*.8+k)*.032),p,T)
    br.push(q.pos.clone().addScaledVector(q.normal,.055))
   }
   add(br,colors[(k+1)%colors.length],.0075+.004*dep)
  }
 }
 return group
}
export function buildStreamRoots(T,p,count=11){
 const group=new T.Group();const colors=[0x5d3930,0x2f5f58,0xcaa05a,0x2c2a2f]
 const add=(points,color)=>{const g=new T.TubeGeometry(new T.CatmullRomCurve3(points),14,.009,5,false);group.add(new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity:.8})))}
 for(let k=0;k<count;k++){
  const u0=.015+.13*((k*29)%17)/17, v0=.08+.84*((k*31)%13)/13
  const s=sampleStream(u0,v0,p,T)
  if(s.pos.y<-1.8)continue
  const bedY=Math.min(-1.25,s.pos.y-.35)-.15
  const pts=[new T.Vector3(s.pos.x,s.pos.y,s.pos.z).addScaledVector(s.normal,.03)]
  pts.push(new T.Vector3(s.pos.x*.88,s.pos.y*.55+bedY*.45,s.pos.z))
  pts.push(new T.Vector3(s.pos.x*.78,bedY,s.pos.z))
  add(pts,colors[k%colors.length])
 }
 return group
}
export function nearestStreamPoint(T,p,target){
 const u=clamp((-target.z/14-p.posStart)/(p.posEnd-p.posStart))
 let best=null,bd=1e9
 for(let j=0;j<=80;j++){const v=j/80,s=sampleStream(u,v,p,T);const d=s.pos.distanceToSquared(target);if(d<bd){bd=d;best={pos:s.pos.clone().addScaledVector(s.normal,.02),normal:s.normal.clone(),u,v}}}
 return best
}
export function buildTearFibers(T,p){
 const group=new T.Group()
 const add=(points,color,radius,opacity=.9)=>{
  if(points.length<2)return
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.min(48,points.length*2),radius,5,false)
  group.add(new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity})))
 }
 for(const side of [-1,1]){
  const pts=[]
  for(let i=0;i<=52;i++){
   const u=.402+(.588*i)/52,v=tearV(u);if(v===null)continue
   const s=sampleStream(u,clamp(v+side*.0044),p,T)
   pts.push(s.pos.clone().addScaledVector(s.normal,.026))
  }
  add(pts,side<0?0xf3dfb5:0xd8b16b,.0052,.86)
 }
 for(let k=0;k<18;k++){
  const u=.414+k*.0315,v=tearV(u);if(v===null)continue
  const side=k%2?1:-1,pts=[]
  for(let i=0;i<=4;i++){
   const uu=clamp(u+i*.0035),vv=tearV(uu);if(vv===null)break
   const s=sampleStream(uu,clamp(vv+side*(.005+.003*Math.sin(i*1.7+k))),p,T)
   pts.push(s.pos.clone().addScaledVector(s.normal,.055+.018*i))
  }
  add(pts,k%3?0xf7e9c8:0xc9a15f,.0034,.72)
 }
 return group
}
export function nearestTearPoint(T,p,target,side=-1){
 const u=clamp((-target.z/14-p.posStart)/(p.posEnd-p.posStart))
 const v=tearV(u);if(v===null)return null
 const s=sampleStream(u,clamp(v+side*.0044),p,T)
 return {pos:s.pos.clone().addScaledVector(s.normal,.02),normal:s.normal.clone(),u,v}
}
function tearShader(material){
 const tearWidth=D089_TEAR.half.toFixed(4)
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 vTearUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTearUv=uv;')
  shader.fragmentShader='varying vec2 vTearUv;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float tu=vTearUv.x,tv=vTearUv.y,path;
   if(tu<.43){path=.51+(tu-.40)*1.5;}
   else if(tu<.88){float t=clamp((tu-.43)/.45,0.,1.);t=t*t*(3.-2.*t);path=.555+(.64-.555)*t;}
   else {path=.64;}
   if(tu>.395&&tu<.995&&abs(tv-path)<${tearWidth})discard;
  `)
 }
 material.customProgramCacheKey=()=> 'd089-tear-v2'
}
export function createStreamMembrane(T,params,opts={}){
 const group=new T.Group()
 let p=streamParams(params)
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.5,metalness:.05})
 tearShader(material)
 const mesh=new T.Mesh(buildStreamGeometry(T,p,opts.segmentsU,opts.segmentsV),material)
 group.add(mesh)
 let fibers=buildStreamFibers(T,p,opts.fibers||p.fibers);group.add(fibers)
 let roots=buildStreamRoots(T,p,opts.roots??9);group.add(roots)
 let hem=buildTearFibers(T,p);group.add(hem)
 function rebuild(next = {}) {
  p = streamParams({...p, ...next, inputs: {...p.inputs, ...(next.inputs || {})}})
  const old = mesh.geometry; mesh.geometry = buildStreamGeometry(T, p, opts.segmentsU, opts.segmentsV); old.dispose()
  for (const g of [fibers, roots, hem]) { group.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose() }) }
  fibers = buildStreamFibers(T, p, opts.fibers || p.fibers)
  roots = buildStreamRoots(T, p, opts.roots ?? 9)
  hem = buildTearFibers(T, p)
  group.add(fibers, roots, hem)
  return p
 }
 return {group,mesh,get fibers(){return fibers},get roots(){return roots},get params(){return p},rebuild}
}
