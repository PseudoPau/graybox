// Specific Phase A drawing source. Hand-authored construction, not a PCG engine.
import fs from 'node:fs/promises';
import {worlds,joints,states,stateNames,provenance,materialSurface,peeledSurface,recordSurface} from '../graybox-mvp/public/final/studies/relational-phase-a/construction-data.js';
const out=new URL('../graybox-mvp/public/final/studies/relational-phase-a/drawings/',import.meta.url);
await fs.mkdir(out,{recursive:true});
const C={paper:'#efece2',ink:'#283b3b',muted:'#778781',teal:'#618b8e',pale:'#c6d2c9',sand:'#cbbca1',ochre:'#b68a59',rust:'#a44f39',black:'#202b2a',light:'#e1ddd0'};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const pts=a=>a.map(p=>p.map(n=>n.toFixed(2)).join(',')).join(' ');
const attrs=o=>Object.entries(o).map(([k,v])=>`${k}="${esc(v)}"`).join(' ');
const line=(a,b,color=C.ink,w=1,extra={})=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="${w}" ${attrs(extra)}/>`;
const poly=(p,fill=C.pale,stroke=C.ink,w=1,extra={})=>`<polygon points="${pts(p)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${attrs(extra)}/>`;
const path=(p,color=C.ink,w=1,extra={})=>`<polyline points="${pts(p)}" fill="none" stroke="${color}" stroke-width="${w}" ${attrs(extra)}/>`;
const text=(x,y,s,size=16,color=C.ink,extra={})=>`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" ${attrs(extra)}>${esc(s)}</text>`;
const circle=(p,r=3,color=C.rust)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${color}"/>`;
const svg=(w,h,body,title)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><style>text{font-family:'SFMono-Regular',Consolas,'PingFang SC','Microsoft YaHei',monospace} .note text{paint-order:stroke;stroke:${C.paper};stroke-width:5;stroke-linejoin:round} .nav{stroke-dasharray:9 9} .datum{stroke-dasharray:3 5}</style><defs><pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><line y2="9" stroke="${C.ink}" stroke-width=".6" opacity=".3"/></pattern></defs><rect width="${w}" height="${h}" fill="${C.paper}"/>${body}</svg>`;
function head(n,title,sub,w=1600){return text(48,55,`GRAYBOX / ${n}`,16,C.rust)+text(48,103,title,34)+text(48,135,sub,14,C.muted)+line([48,155],[w-48,155],C.ink,.8);}
function foot(w=1600,h=1080){return line([48,h-51],[w-48,h-51],C.muted,.7)+text(48,h-27,'PHASE A · 2026-12-06 · NEW AUTHORED CONSTRUCTION / NOT A RUNTIME SCREENSHOT OR APPROVED ARTWORK',12,C.muted);}
function project(p,scale=1,origin=[0,0]){return [origin[0]+scale*(p[0]+.48*p[2]),origin[1]+scale*(-p[1]+.29*p[2])];}
function painter(scale,origin,local=p=>p){const shapes=[],lines=[],positions=[];const P=p=>{const q=project(local(p),scale,origin);positions.push(q);return q;};
 function face(p,fill=C.pale,stroke=C.ink,w=.8,extra={}){shapes.push({d:p.reduce((a,q)=>a+q[2]+q[0]*.3,0)/p.length,s:poly(p.map(P),fill,stroke,w,extra)});}
 function box(p,s,color=C.pale){const a=[-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].map(z=>p.map((v,i)=>v+[x,y,z][i]*s[i]/2))));for(const ids of [[0,1,3,2],[2,3,7,6],[1,5,7,3]])face(ids.map(i=>a[i]),color);}
 function stroke(p,color=C.ink,w=1,dash=false){lines.push(path(p.map(P),color,w,dash?{'stroke-dasharray':'4 5'}:{}));}
 function dot(p,r=2,color=C.rust){lines.push(circle(P(p),r,color));}
 function surface(fn,nu,nv,color=C.sand){for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)face([fn(i/nu,j/nv),fn((i+1)/nu,j/nv),fn((i+1)/nu,(j+1)/nv),fn(i/nu,(j+1)/nv)],color,C.ink,.18);}
 return {P,face,box,stroke,dot,surface,bounds:()=>[Math.min(...positions.map(p=>p[0])),Math.min(...positions.map(p=>p[1])),Math.max(...positions.map(p=>p[0])),Math.max(...positions.map(p=>p[1]))],finish:()=>shapes.sort((a,b)=>a.d-b.d).map(o=>o.s).join('')+lines.join('')};}
const ring=(x,y,z,rx,rz,n=28)=>Array.from({length:n+1},(_,i)=>[x+rx*Math.cos(i/n*Math.PI*2),y,z+rz*Math.sin(i/n*Math.PI*2)]);
const fold=materialSurface;
function scene(id,scale,origin){const g=painter(scale,origin,id==='rules'?p=>p.map((v,i)=>v-joints[4].origin[i]):p=>p),{face,box,stroke,dot,surface}=g;
 if(id==='extent'){
  const clusters=[[-24,2,-6,17,11,0],[15,-5,7,13,9,1],[1,18,-28,10,14,2]];
  for(const [x,y,z,rx,rz,k] of clusters){
   const border=Array.from({length:17},(_,i)=>{const a=i/16*Math.PI*2,r=1+.14*Math.sin(i*1.7+k);return[x+rx*r*Math.cos(a),y+1.7*Math.sin(a*2+k),z+rz*r*Math.sin(a)];});
   face(border,k===1?C.sand:C.pale);face(border.map(p=>[p[0],p[1]-.8,p[2]]),C.light);
   for(let i=0;i<6;i++){const a=(i/6+.1)*Math.PI*2;stroke([[x,y,z],[x+rx*.85*Math.cos(a),y-.3,z+rz*.85*Math.sin(a)]],C.muted,.9);}
   stroke(ring(x,y-2,z,rx*1.25,rz*1.25),C.teal,.8,true);dot([x,y,z],5,C.rust);
   for(let i=0;i<4;i++){const a=i*.4+2.8;face([[x+rx*Math.cos(a),y,z+rz*Math.sin(a)],[x+(rx+3+i)*Math.cos(a+.09),y-1,z+(rz+3+i)*Math.sin(a+.09)],[x+(rx+2)*Math.cos(a+.18),y-.3,z+(rz+2)*Math.sin(a+.18)]],C.sand);}
  }
  // Common membrane necks, not lines arbitrarily laid over scattered objects.
  face([[-12,2,-5],[7,-4,1],[15,-5,5],[10,-3,9],[-13,1,0]],C.sand);
  face([[-19,3,-12],[-5,17,-23],[2,18,-25],[0,16,-19],[-13,2,-7]],C.pale);
  for(let i=0;i<3;i++)stroke([[-13,2-i*.5,-3+i],[1,-1-i*.4,0+i],[12,-4-i*.4,3+i]],C.ink,1.5);
  dot([12,-4,3],5);stroke([[11,-5,3],[13,-5,3],[13,-3,3],[11,-3,3],[11,-5,3]],C.rust,2);
 }else if(id==='organization'){
  const spine=(side,y,z)=>[side<0?-6+.11*z:5-.18*z+.1*y,y,z];
  for(const side of [-1,1]){const p=[spine(side,-6,-12),spine(side,9,-12),spine(side,9,10),spine(side,-6,10)],back=p.map(q=>[q[0]+.35,q[1],q[2]]);face(back,C.light);face(p,side<0?C.teal:C.sand);face([p[1],back[1],back[2],p[2]],C.pale);}
  const terraces=[[-3,-3,4,9,7],[1,0,0,12,8],[-2,3,-5,9,6],[2,6,-8,7,5]];
  for(const [i,t] of terraces.entries()){const[x,y,z,w,d]=t;box([x,y,z],[w,.34,d],i%2?C.light:C.sand);for(const dx of [-w/2,w/2]){
   const end=[x+dx,y,z+d*.4],anchor=spine(dx<0?-1:1,y+3,z-d*.45);stroke([end,[end[0]*.5+anchor[0]*.5,y+2,z],anchor],C.rust,1.6);dot(end,3);dot(anchor,3);}
   stroke([[x-w/2,y-.4,z],[x+w/2,y-.4,z]],C.ink,1.3);
  }
  for(let i=0;i<3;i++)stroke([[-6,-2+i*.2,3],[-1.8,2.4+i*.15,-6.2],[3,2+i*.1,-7]],C.ochre,2);
  box([5,-1,7],[2,.2,1],C.light);dot([-1.8,2.4,-6.2],5);
 }else if(id==='terrain'){
  for(const side of [-1,1])for(let layer=0;layer<4;layer++){
   const z0=-8,z1=11,left=side<0?-15:2.5,right=side<0?-2.5:14;
   face([[left,-3+layer*.7,z0],[right,-2+layer*.7,z0+2],[right,-2+layer*.7,z1],[left,-3+layer*.7,z1+1]],layer%2?C.sand:C.light);
   face([[right,-2+layer*.7,z0+2],[right,-2+layer*.7,z1],[right,-2.5+layer*.7,z1],[right,-2.5+layer*.7,z0+2]],layer%2?C.ochre:C.pale);
  }
  face([[-4,-3,-9],[1,-3,11],[5,-3.5,12],[2,-3.5,-7]],C.pale);
  for(let i=0;i<14;i++){const z=-7+i*1.2,x=2.4+Math.sin(i*.5)*.4;face([[x,-2.4,z],[x+.8,-3,z+.5],[x+1.1,-2.8,z-.3]],C.sand);}
  box([3.1,.8,-4.8],[5,.5,3],C.light);box([3.1,1.35,-4.8],[.384,.384,.022],C.black);dot([3.1,1.35,-4.8],4);
  stroke([[-12,-.1,5],[-8,.2,3],[-5,.8,4],[-3.2,.6,2]],C.rust,1.6);
  for(let i=0;i<6;i++)stroke([[-14,-2+i*.4,8],[-3,-1+i*.4,5]],C.muted,.7);
 }else if(id==='object'){
  // Three physically different layers; only local skin curls away.
  const boundary=[[-1.6,-1.6,0],[1.6,-1.6,0],[1.6,1.6,0],[-1.6,1.6,0]];
  face(boundary.map(p=>[p[0]+.23,p[1]+.1,-.18]),C.sand);
  face(boundary.map(p=>[p[0]+.12,p[1]+.04,-.09]),C.teal);
  face([[-1.6,-1.6,.01],[1.6,-1.6,.01],[1.6,1.6,.01],[-1.6,1.6,.01]],C.black,C.black);
  const crack=[[-1.25,.55,.035],[-.42,.28,.035],[.28,-.16,.035],[.86,-.6,.035],[1.4,-.74,.035]];stroke(crack,C.sand,4);
  stroke([[.28,-.16,.04],[.46,.44,.04],[.95,.92,.04]],C.sand,3);
  // Small cutaway is the actual proposed child host, not an unrelated inset.
  surface((u,v)=>map(fold(-4+u*8,v*12),joints[3]),8,12,C.teal);
  surface((u,v)=>[.22+u*.72,-.2+v*.74,.04+u*u*.5*v],6,5,C.sand);
  for(let i=0;i<9;i++)stroke([[.28+i*.035,-.16,-.035],[.4+i*.05,.1,.11],[.55+i*.05,.35,.21]],C.teal,.9);
  stroke([[-1.3,-1.2,.05],[-.8,-1.2,.05]],C.muted,1);
  dot([.28,-.16,.08],4);
 }else if(id==='matter'){
  surface((u,v)=>fold(-4+u*8,v*12),16,25,C.sand);
  surface((u,v)=>peeledSurface(-3+u*5,v*11),14,24,C.light);
  // Two attachment strips: roof and base coincide only at v=0/11.
  for(const v of [0,11])stroke(Array.from({length:31},(_,i)=>fold(-3+i/30*5,v)),C.rust,3);
  for(let i=0;i<13;i++){const z=2+i*.5,x=-1.8+.1*Math.sin(i);const a=fold(x,z),b=peeledSurface(x,z);stroke([a,[x+.06,(a[1]+b[1])/2,z+.025],b],C.teal,1);dot(a,2,C.teal);dot(b,2,C.teal);}
  for(let i=0;i<18;i++){const x=2.1+(i%4)*.19,z=3+i*.3,p=fold(x,z);box([p[0],p[1]+.03,p[2]],[.07,.06,.11],C.ochre);}
  for(const v of [2,5,8])stroke(Array.from({length:31},(_,i)=>fold(-4+i/30*8,v)),C.rust,1.3,true);
  dot(fold(.7,4.1),5);
 }else if(id==='rules'){
  // Retained original at one side, a measured membrane and a new weave elsewhere.
  surface((u,v)=>{const p=fold(-4+u*2,v*9);return p;},5,20,C.sand);
  const record=recordSurface;surface((u,v)=>record(u*3,v*10),9,20,C.pale);
  for(const [k,v] of [2,5,8].entries()){
   const a=Array.from({length:31},(_,i)=>fold(-4+i/30*8,v));stroke(a,C.rust,1.8);
   const b=Array.from({length:21},(_,i)=>record(i/20*3,v));stroke(b,C.teal,1.5);
   for(let j=0;j<6;j++){const p=record(j*.5,v);dot(p,2.6);if(k===1&&j===3)continue;stroke([p,[4+j*.35,1.4+Math.sin(j*.8+k),v+1.3]],C.teal,.8);}
  }
  for(let j=0;j<8;j++){if(j===3)continue;stroke(Array.from({length:25},(_,i)=>[4+j*.35,1.4+Math.sin(j*.8+i*.1),1+i*.4]),C.ink,1);}
  for(let i=0;i<8;i++)stroke(Array.from({length:16},(_,j)=>[4+j*.16,1.4+Math.sin(j*.5+i*.2),i*1.15+1]),C.teal,.7);
  // Text is a record along specific section positions, not a sky of formulae.
  for(const [s,p] of [['v=2',[.7,1,2]],['v=5',[.7,1,5]],['v=8',[.7,1,8]],['E0—E5',[4,2.2,5]],['R02',record(.8,10)]]){const q=g.P(p);g.stroke([p,[p[0]+.7,p[1],p[2]]],C.muted,.6);g.dot(p,2);
   // Queued after geometry so labels remain legible on a technical drawing.
   g.extra=(g.extra??'')+text(q[0]+5,q[1]-6,s,13,C.rust);
  }
  stroke([record(.8,9.5),record(1,10),record(2,10)],C.rust,2);dot(record(.8,10),4);
 }else if(id==='human'){
  surface((u,v)=>{const x=(u-.5)*7,z=v*6;return[x,.1*x*x+.15*Math.sin(v*3),z];},18,15,C.light);
  box([0,-.7,3],[7.5,.25,6.5],C.sand);
  box([.8,.21,2.2],[2.4,.06,1.5],C.pale);box([-.5,.22,1.3],[.7,.09,.16],C.teal);
  for(let i=0;i<5;i++)stroke([[-3,.3,i*.25],[-1.5,.02,i*.3+.3]],C.muted,.9);
  stroke([[-3.4,.7,1],[-3,.3,2],[-3.1,.5,4]],C.rust,1.5);
  dot([-.5,.22,1.3],3);
 }
 return {drawing:`<g class="construction-geometry">${g.finish()}</g>`+(g.extra??''),P:g.P,routeP:p=>project(p,scale,origin),bounds:g.bounds()};
}
function fittedScene(id,rect){const raw=scene(id,1,[0,0]),[a,b,c,d]=raw.bounds,[x,y,w,h]=rect,s=Math.min(w/(c-a),h/(d-b));return scene(id,s,[x+(w-(c-a)*s)/2-a*s,y+(h-(d-b)*s)/2-b*s]);}
const callouts={
 extent:[[[12,-4,3],790,735,'B02 / 连接颈截面 → 承托体'],[[-24,2,-6],85,245,'A / 稳定核与共同背脊'],[[1,18,-28],745,218,'C / 次级吸引盆地'],[[1,-1,0],65,640,'颈仍连接：形态有共同母体'],[[30,-5,10],890,375,'空隙由间距与边缘共同界定']],
 organization:[[[-1.8,2.4,-6.2],80,245,'T04 / 台边压积带 → 地貌'],[[-6,3,0],75,645,'承压背脊 / 连续而不等距'],[[5,3,0],840,238,'受拉系带 / 两端附着'],[[2,0,2],800,690,'层间净空 / 不补装饰杆'],[[5,-1,7],830,555,'旧接口：未再接合']],
 terrain:[[[3.1,1.35,-4.8],820,245,'E02 / 方块与受保护台地'],[[-8,0,3],75,245,'稳定层理 / 未风化的参照'],[[2.8,-2.8,4],825,670,'回填楔 / 碎屑有母层'],[[-2,-2,0],80,650,'斜向切口 / 非对称负空间']],
 object:[[[.28,-.16,.08],840,645,'P07 / 两条裂边及未断底膜'],[[-1.1,1.1,0],80,245,'脆性结皮 / 大面完整'],[[1.7,-.8,-.15],800,260,'基体 / 总厚度 0.18'],[[.75,.3,.25],75,660,'局部起皮 / 自由边与附着脚点']],
 matter:[[[.7,.5,4.1],810,245,'F03 / 截线与端点 → 转写'],[[-2,1.4,5],70,245,'剥离膜 / 自由边越出视野'],[[-2,.3,0],70,650,'附着 A / 原压印仍在'],[[1,.2,11],810,690,'附着 B / 不回到对称隧道'],[[2.4,1,7],840,520,'颗粒在折谷 / 非均匀漂浮']],
 rules:[[[-3,1,4],65,245,'保留的原物质 / 不集体淡出'],[[1,1,5],75,665,'记录膜 / 三条同源截线'],[[5,1.5,5],820,245,'重织件 / 连接记录生成'],[recordSurface(.8,10),820,690,'R02 / 未采集的空白边 → 留言面']],
 human:[[[-2,.2,.5],70,245,'旧记录的断端 / 非假访客文字'],[[.8,0,2.2],840,245,'L01 / 有承托的阅读区'],[[-.5,.22,1.3],80,650,'名牌 / 从上一段提前可见'],[[2,.4,5],820,690,'稳定留白 / 不强迫继续解构']],
};
function notes(id,P){let s='<g class="note annotations">';for(const [p,x,y,label] of callouts[id]){const a=P(p),end=[x,y-6];s+=path([a,[x<600?x+28:x-18,a[1]],end],C.rust,.8)+circle(a,3)+text(x,y,label,15);}return s+'</g>';}
// Authored sectional profiles. Cut material is hatched; no boxes/arrows stand in for construction.
function section(id,x,y,w=340,h=140){let s='';const P=(u,v)=>[x+u*w,y+v*h];const F=(p,c=C.sand)=>{s+=poly(p.map(q=>P(...q)),c,C.ink,.8);s+=poly(p.map(q=>P(...q)),'url(#hatch)','none');};const L=(p,c=C.ink,l=1)=>s+=path(p.map(q=>P(...q)),c,l);
 if(id==='extent'){F([[.02,.4],[.12,.2],[.3,.35],[.38,.56],[.51,.6],[.55,.67],[.35,.65],[.28,.5],[.1,.35]]);F([[.53,.62],[.7,.44],[.95,.65],[.9,.8],[.7,.58],[.55,.7]]);F([[.6,.1],[.65,.02],[.85,.17],[.83,.27],[.65,.15]],C.pale);}
 if(id==='organization'){for(const [u,v] of [[.12,.28],[.38,.48],[.24,.7]])F([[u,v],[u+.55,v-.07],[u+.55,v],[u,v+.07]]);F([[.18,.12],[.22,.12],[.3,.9],[.26,.9]],C.teal);F([[.78,.1],[.81,.1],[.7,.88],[.67,.88]],C.teal);L([[.13,.3],[.21,.13],[.66,.24]],C.rust);L([[.79,.45],[.75,.2],[.38,.49]],C.rust);}
 if(id==='terrain'){F([[0,.4],[.34,.34],[.42,.65],[.5,.9],[0,.9]]);F([[.57,.72],[.67,.4],[1,.27],[1,.9],[.57,.9]]);for(let i=0;i<3;i++){L([[0,.53+i*.11],[.37,.5+i*.1]]);L([[.7,.53+i*.1],[1,.4+i*.1]]);}F([[.67,.4],[.7,.4],[.7,.31],[.67,.31]],C.black);F([[.4,.83],[.55,.71],[.63,.9]],C.pale);}
 if(id==='object'){F([[.04,.67],[.96,.67],[.96,.8],[.04,.8]],C.sand);F([[.04,.6],[.96,.6],[.96,.65],[.04,.65]],C.teal);F([[.04,.51],[.43,.51],[.45,.56],[.04,.56]],C.black);F([[.5,.5],[.59,.32],[.75,.22],[.9,.3],[.9,.35],[.75,.29],[.63,.38],[.55,.56]],C.black);L([[.43,.56],[.51,.6],[.6,.63]],C.rust,2);}
 if(id==='matter'){const a=Array.from({length:30},(_,i)=>[i/29,.7+.13*Math.sin(i/29*7)]);L(a,C.ink,4);L(Array.from({length:30},(_,i)=>[i/29,.7-.46*Math.sin(Math.PI*i/29)+.1*Math.sin(i/29*7)]),C.ochre,4);for(let i=0;i<8;i++){const u=.2+i*.07;L([[u,.72+.13*Math.sin(u*7)],[u+.02,.62],[u+.04,.4]],C.teal,.8);}}
 if(id==='rules'){L([[0,.72],[.2,.6],[.33,.7]],C.ochre,5);L([[.28,.45],[.55,.5],[.7,.4],[1,.46]],C.teal,2);for(let i=0;i<3;i++){const u=.16+i*.07;L([[u,.67],[u+.17,.46],[u+.44,.55]],C.rust,.8);}for(let i=0;i<8;i++)L([[.64+i*.04,.55],[.65+i*.04,.24]],C.ink,.8);}
 if(id==='human'){F([[0,.5],[.4,.57],[.7,.54],[1,.7],[1,.78],[.65,.63],[.4,.67],[0,.61]],C.light);F([[.45,.56],[.7,.54],[.7,.49],[.45,.51]],C.pale);F([[.37,.58],[.4,.58],[.4,.43],[.37,.43]],C.teal);}
 return s;}
function plate(w){const g=fittedScene(w.id,[225,270,750,455]);let s=head(`${w.n} / CONSTRUCTION`,`${w.range}   ${w.name}`,`${w.en} · 轴测剖露 / 关系与材料组织 · 作者构造假设，非物理模拟`);
 s+=text(50,187,'AXONOMETRIC / 航行线默认不参与构图',12,C.muted)+g.drawing+notes(w.id,g.P);
 // Route is optional, visually subordinate; section/plan are structural drawings first.
 const f=frames[w.id],a=g.routeP(f.origin.map((n,i)=>n-f.direction[i]*2)),b=g.routeP(f.origin.map((n,i)=>n+f.direction[i]*2));
 s+=`<g class="route" visibility="hidden">${line(a,b,C.rust,1.2,{class:'nav'})}${text(b[0]+8,b[1],'L / 取样路径',12,C.rust)}</g>`;
 s+=line([1170,185],[1170,780],C.muted,.6)+text(1200,205,'CONSTRUCTION KEY',13,C.rust);
 w.hierarchy.forEach((t,i)=>{s+=text(1200,245+i*44,t.split('：')[0],16)+text(1200,267+i*44,t.split('：')[1],12,C.muted);});
 s+=text(1200,513,'SECTION / 实体与净空',13,C.rust)+section(w.id,1200,540,330,150);
 s+=text(1200,735,'主实体不透明；线色不是发光材质',12,C.muted)+text(1200,756,'剖面比例独立 / 非物理单位',12,C.muted);
 s+=line([48,805],[1552,805],C.ink,.8);
 const names=['M / 物性','F / 作用','H / 历史','S / 比例'];const values=[w.material,w.action,w.history,w.scale];
 for(let i=0;i<4;i++){const x=48+i*382;s+=text(x,840,names[i],15,C.rust);const parts=wrap(values[i],23);parts.slice(0,6).forEach((t,j)=>s+=text(x,870+j*22,t,13));}
 s+=foot();return svg(1600,1080,s,w.name+'综合构造图');}
function wrap(s,n){const a=Array.from(s),r=[];for(let i=0;i<a.length;i+=n)r.push(a.slice(i,i+n).join(''));return r;}
// Actual affine frame chain and one straight ray; never a sequence of camera-oriented scenes.
function rotate(p,angles){let [x,y,z]=p;const [a,b,c]=angles.map(v=>v*Math.PI/180);[y,z]=[y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];[x,z]=[x*Math.cos(b)+z*Math.sin(b),-x*Math.sin(b)+z*Math.cos(b)];return[x*Math.cos(c)-y*Math.sin(c),x*Math.sin(c)+y*Math.cos(c),z];}
const map=(p,j)=>rotate(p,j.rotation).map((v,i)=>j.origin[i]+j.scale*v);
const frames={human:{origin:[0,0,0],direction:[0,0,1]}};
for(let i=joints.length-1;i>=0;i--){const j=joints[i],child=frames[j.to];frames[j.from]={origin:map(child.origin,j),direction:rotate(child.direction,j.rotation)};}
for(const w of worlds)await fs.writeFile(new URL(`${w.n}-${w.id}.svg`,out),plate(w));
// Overall body drawing + enlarged constituent cuts; an assembly, not a flow chart.
let body=head('00 / WHOLE BODY','群陆、承托、沉积与转写：一个结构体的七次读法','总图采用轴测剖露与局部放大。黑色方块是发生源，不是几何中心；尺度不是世界历史。',1800);
const main=fittedScene('extent',[140,290,950,420]);body+=main.drawing+notes('extent',main.P);
body+=text(65,205,'共同母体 / 三个不等聚集域',20)+text(65,235,'完整背脊、延展连接颈、同源断片与大片未占据空间',14,C.muted);
body+=`<g class="annotations">${path([main.P([12,-4,3]),[1180,610],[1240,370]],C.rust,1)}${text(1115,540,'B02 / 放大连接颈的内部构造',13,C.rust)}</g>`;
const org=fittedScene('organization',[1270,230,390,290]);body+=org.drawing+text(1240,185,'局部剖露 1 / B02 承托体',18,C.rust);
const obj=fittedScene('object',[1290,620,340,270]);body+=obj.drawing+text(1240,565,'局部剖露 2 / S0 原初复合物',18,C.rust);
body+=text(1240,940,'两处放大不是两件额外漂浮雕塑。',14)+text(1240,965,'仅为揭露嵌套部位；同一映射链见 J1…J6。',14);
// Bottom independent negative-space section deliberately remains camera-free.
body+=text(65,815,'空间由正负形共同成立',20)+text(65,845,'稳定核 / 作用颈 / 残余边 / 新生局部 / 未占据空隙可同时存在。',15,C.muted);
body+=section('extent',65,875,950,140)+foot(1800,1100);
await fs.writeFile(new URL('00-whole-body.svg',out),svg(1800,1100,body,'完整世界空间构造总图'));
// Continuous foldout section. Every window is a magnification, not a new level.
let strip=head('08 / REGISTERED SCALE SECTION','+9 → −9 / 连续尺度剖面','折页放大剖面：每窗独立比例，保留接缝识别点。水平线是同一条取样线的逐级局部坐标投影，不是构图轴。',2940);
for(const [i,w] of worlds.entries()){const x=48+i*410;strip+=text(x,208,w.range,17,C.rust)+text(x,240,w.name,23);strip+=section(w.id,x,290,375,270);strip+=text(x,600,w.focus.split(' / ')[0],15,C.rust);
 const j=joints[i];if(j){strip+=text(x,632,`${j.id}: s=${j.scale}  /  ${j.part}`,13);wrap(j.retained,25).forEach((t,k)=>strip+=text(x,662+k*23,t,13,C.muted));}
 if(i<6){strip+=path([[x+387,277],[x+397,292],[x+387,307],[x+397,322]],C.ink,1.5);}
}
strip+=`<g class="route">${line([48,450],[2892,450],C.rust,1,{class:'nav'})}${text(48,570,'L / 单一、可逆的前后航行取样；没有七条不同的自由移动路径。',14,C.rust)}</g>`;
const tickW=2780/18;states.forEach(([e],i)=>{const x=70+i*tickW;strip+=line([x,755],[x,770],C.muted,.8)+text(x,792,e,16,C.rust)+text(x,821,stateNames[i],11,C.muted,{transform:`rotate(25 ${x} 821)`});});
strip+=text(48,938,'不透明构造：断边遮挡 → 台边放大 → 地貌局部 → 裂边出画 → 同膜转写 → 空白边的书写。返程仍认得同一对象。',19)+foot(2940,1020);
await fs.writeFile(new URL('08-continuous-section.svg',out),svg(2940,1020,strip,'从+9到−9的连续尺度剖面'));
const witnessData=[[-2,0],[1,0],[-1,11]].map(([u,v],i)=>{const child=fold(u,v);return {id:['a','b','c'][i],u,v,child,parent:map(child,joints[3])};});
await fs.writeFile(new URL('local-frames.json',out),JSON.stringify({provenance,convention:'parent = O + s Rz(roll) Ry(yaw) Rx(pitch) child; angles degrees, right-handed; artistic local units',route:'one line in L01 frame [0,0,t], mapped through the same chain; origins below are line points, not camera positions or world centers',joints,frames,witnesses:{J4:witnessData},sectionFunction:'B(u,v)=[u, .22sin(.8v+.35u)+.08u²+.6exp(-(v-5.5)²/5)(1-u²/25), v]; u∈[-4,4],v∈[0,12]; authored proposal, not simulated material',scope:'Not a runtime coordinate migration or validated projection seam.'},null,2)+'\n');
console.log('Wrote 9 independent construction SVGs + authored local-frame data. No runtime files modified.');
