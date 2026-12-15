// D088 · personal voyage manuscript. Three composition studies share real runtime
// inputs: the bridge skeleton, A-010, observation direction, collected works and route
// stations. The selected profile is 'trace' (C): architecture + terrain + personal marks.
const TAU=Math.PI*2
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const poly=(out,pts)=>{if(pts.length>1)out.push(pts.map(([x,y])=>[clamp(x),clamp(y)]))}
const circle=(out,cx,cy,r,n=40,a0=0,a1=TAU)=>{const p=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}poly(out,p)}
const routeX=pos=>.07+.87*(pos/17.86)
const routeY=x=>.615+.012*Math.sin(x*12.4+.6)+.006*Math.sin(x*31.2)
const terrainY=(x,k)=>x*0+ .735+k*.042+.022*Math.sin(x*13+k*.9)+.012*Math.sin(x*37-k)

function bridge(out,portalLines,{imprint=0,spread=0}){
 if(!portalLines)return
 for(const line of portalLines){
  const a=line.geometry?.attributes?.position;if(!a)continue
  const pts=[]
  for(let n=0;n<a.count;n++){
   const gx=a.getX(n),gy=a.getY(n)
   const x=.365+.052*(gx+(line.position.x-.30)*.85)+imprint*gy*.006
   const y=.525-gy*(.055+.027*spread)
   pts.push([x,y])
  }
  poly(out,pts)
 }
}
function wheels(out,imprint){
 for(const [pos,r] of [[7.0,.052],[8.5,.074]]){
  const x=routeX(pos),y=.59
  circle(out,x,y,r,30)
  for(let k=0;k<8;k++){const a=k*Math.PI/4+imprint*.22;poly(out,[[x,y],[x+Math.cos(a)*r*.84,y+Math.sin(a)*r*.84]])}
 }
}
function hatchedVoid(out){
 const x0=routeX(9.55),x1=routeX(10.45),y0=.405,y1=.575
 poly(out,[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]])
 for(let k=1;k<11;k++){
  if(k===5||k===6)continue
  const x=x0+(x1-x0)*k/11
  poly(out,[[x,y0+.012+((k%3)*.006)],[x+.004*(k%2?1:-1),y1-.014]])
 }
 // A cut: two inner lips leave a narrow paper slit.
 poly(out,[[routeX(9.9),y0+.012],[routeX(9.95),y1-.012]])
 poly(out,[[routeX(10.05),y0+.012],[routeX(10.0),y1-.012]])
}
function terrain(out){
 for(let k=0;k<3;k++){
  const p=[];for(let i=0;i<=42;i++){const x=.06+.56*i/42;p.push([x,terrainY(x,k)])}poly(out,p)
 }
 // bank/edge notches on the left, not generic hatching
 for(const x of [.10,.16,.22,.29,.35,.41]){const y=terrainY(x,1);poly(out,[[x,y],[x+.008,y-.018]])}
}
function field(out,{spread=0,imprint=0}){
 const x0=routeX(11.45),x1=routeX(15.55)
 const n=5+Math.round(spread*5)
 for(let k=0;k<n;k++){
  const y0=.66+(k/(n-1||1))*.17
  const p=[];for(let i=0;i<=44;i++){const t=i/44,x=x0+(x1-x0)*t;p.push([x,y0+.018*Math.sin(t*13+k*.8+imprint*1.7)+.005*Math.sin(t*41-imprint*.9)])}
  poly(out,p)
 }
 for(let k=0;k<4;k++){const x=x0+(x1-x0)*(.15+k*.24);poly(out,[[x,.64],[x+.03,.64+.006*(k%2?1:-1)]])}
}
function membrane(out,{imprint=0,spread=0}){
 const x0=routeX(12.8),x1=routeX(15.8)
 const p=[];for(let i=0;i<=24;i++){const t=i/24;const x=x0+(x1-x0)*t;p.push([x,.57-.11*Math.sin(t*Math.PI)*(1+.12*spread)+.018*imprint*Math.sin(t*TAU)])}
 poly(out,p)
 const q=[];for(let i=0;i<=20;i++){const t=i/20;const x=x0+(x1-x0)*t*.82;q.push([x,.49-.075*Math.sin(t*Math.PI)+.014*imprint*Math.sin(t*TAU+.5)])}
 poly(out,q)
}
function studio(out){
 const x0=.865,x1=.935,y0=.205,y1=.46
 poly(out,[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]])
 for(const f of [1/3,2/3]){poly(out,[[x0+f*(x1-x0),y0],[x0+f*(x1-x0),y1]]);poly(out,[[x0,y0+f*(y1-y0)],[x1,y0+f*(y1-y0)]])}
 poly(out,[[.878,.455],[.878,.535],[.922,.535],[.922,.455]])
 poly(out,[[.888,.455],[.888,.53],[.912,.53],[.912,.455]])
}
function mark(out,id,at){
 if(typeof at!=='number'||at<0||at>17.86)return
 const x=routeX(at),y=routeY(x)+.036
 const t=id[0]
 if(t==='A'){circle(out,x,y,.006,12);poly(out,[[x,y-.013],[x,y+.013]])}
 else if(t==='B'){poly(out,[[x-.006,y-.006],[x+.006,y-.006],[x+.006,y+.006],[x-.006,y+.006],[x-.006,y-.006]])}
 else if(t==='C'){poly(out,[[x,y-.008],[x+.008,y+.006],[x-.008,y+.006],[x,y-.008]])}
 else if(t==='D'){poly(out,[[x,y-.008],[x+.006,y],[x,y+.008],[x-.006,y],[x,y-.008]])}
 else if(t==='F'){poly(out,[[x-.007,y-.004],[x+.007,y-.004]]);poly(out,[[x-.007,y+.004],[x+.007,y+.004]])}
 else if(t==='H'){poly(out,[[x-.007,y-.005],[x-.003,y+.004],[x+.001,y-.004],[x+.005,y+.004],[x+.009,y-.004]])}
 else {circle(out,x,y,.004,10)}
}
function route(out){
 const p=[];for(let i=0;i<=64;i++){const x=.06+.88*i/64;p.push([x,routeY(x)])}poly(out,p)
}
function terrainMarks(out,found,items){
 for(const [id,run] of Object.entries(found||{})){
  const item=(items||[]).find(it=>it[0]===id);if(item)mark(out,id,item[3])
 }
}
export function underdrawingLines({mode='trace',imprint=0,spread=0,found={},items=[],portalLines=[]}){
 const out=[]
 if(mode==='architecture'){
  route(out);bridge(out,portalLines,{imprint,spread});wheels(out,imprint);hatchedVoid(out);studio(out)
 }else if(mode==='terrain'){
  route(out);terrain(out);field(out,{spread,imprint});hatchedVoid(out)
 }else{
  // Selected C: bridge/section context, terrain, material field, studio, and found marks.
  route(out);terrain(out);bridge(out,portalLines,{imprint,spread});wheels(out,imprint);hatchedVoid(out);field(out,{spread,imprint});membrane(out,{imprint,spread});studio(out);terrainMarks(out,found,items)
 }
 return out
}
