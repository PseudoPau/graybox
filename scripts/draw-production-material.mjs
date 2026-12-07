import fs from 'node:fs/promises';
import {material,leafPoint,hostPoint,bandPoint,bandEnd,space,sectionPoint,restSectionPoint,projectSection,projectRest} from '../graybox-mvp/public/final/studies/production-material/material-model.js';
const out=new URL('../graybox-mvp/public/final/studies/production-material/construction.svg',import.meta.url);
const ink='#334d43',ochre='#a06c49',muted='#798575',colors=['#151a16','#81927b','#bcaa7c','#586e5d'];let body=[];
const text=(x,y,t,size=17,color=ink)=>body.push(`<text x="${x}" y="${y}" fill="${color}" font-size="${size}">${t}</text>`);
const poly=(p,color=ink,width=1.2,fill='none',extra='')=>body.push(`<polyline points="${p.map(p=>p.map(x=>x.toFixed(2)).join(',')).join(' ')}" stroke="${color}" stroke-width="${width}" fill="${fill}" ${extra}/>`);
const path=(fn,n,project,color=ink,width=1.2)=>poly(Array.from({length:n+1},(_,i)=>project(fn(i/n))),color,width);
body.push('<rect width="1800" height="1240" fill="#efecdf"/>');
text(55,55,'GRAYBOX / D029 · MATERIAL CONSTRUCTION',18,ochre);
text(55,103,'由固定边、自由边和弱界面推导形态',35);
text(55,137,'同一可运行几何的测绘；非新概念图，非经过物理求解的应力结果。D028 相机、时长与主要空间包络保留。',18,muted);
poly([[55,163],[1745,163]],'#b7c0ae');
text(55,207,'01 / 一处真实角部剥离',23);
text(55,238,'表皮约 92% 的参数区域不参与变形；左、上固定，下、右为原有自由边。',16,muted);
// Front elevation of actual displaced black source.
const front=([x,y,z])=>[450+x*66,540-y*66-z*50];
poly([[-3.95,3.95,0],[.85,3.95,0],[.85,.46,0],[-.55,.46,0],[-.55,-.85,0],[-3.95,-.85,0],[-3.95,3.95,0]].map(front),ink,1,colors[0]);
for(let l=3;l>=0;l--){for(let q=0;q<20;q++){const a=q/20,b=(q+1)/20,points=[];for(let i=0;i<=64;i++)points.push(front(leafPoint(l,-.55+1.4*i/64,a)));for(let i=64;i>=0;i--)points.push(front(leafPoint(l,-.55+1.4*i/64,b)));poly(points,colors[l],.3,colors[l]);}}
text(62,620,'完整黑面 → 下／右角的既有自由边卷起 → 层间空隙',16);
text(640,207,'02 / 层间剖面 · x = 0',23);
text(640,238,'黏结在根部维持；弱界面先分离；纤维跨越分离区。',16,muted);
const section=([x,y,z])=>[750+z*1250,480-y*210];
for(let l=3;l>=0;l--){const points=[];for(let i=0;i<=100;i++)points.push(section(leafPoint(l,0,i/100)));for(let i=100;i>=0;i--)points.push(section(leafPoint(l,0,i/100,true)));poly(points,ink,.8,colors[l]);}
for(let l=0;l<3;l++)for(const q of [.18,.34,.52,.70,.86])poly([section(leafPoint(l,0,q,true)),section(leafPoint(l+1,0,q))],ochre,.8);
text(668,310,'固定上缘',16);text(970,447,'不同卷曲与真实厚度',16);text(970,481,'自由边 → 内部同一层',16);
for(let l=0;l<4;l++){body.push(`<rect x="${665}" y="${555+l*24}" width="14" height="10" fill="${colors[l]}"/>`);text(690,565+l*24,`${material.layers[l].name} / 相对刚度 ${material.layers[l].rigidity} / 厚度 ${material.layers[l].thickness}`,14);}
text(1265,207,'03 / 局部作用与历史',23);
const lines=['材料：致密表皮、弱黏结、承力层、纤维基质。','初态：薄层贴合，左与上缘仍受约束。','作用：下／右自由边发生差异卷曲与层间滑移。','发生区：薄层依自身刚度分离、产生折线。','残余：黏结桥与纤维仍连接具体两端。','内部：层与层、裂边与裂边形成不均匀空隙。'];lines.forEach((v,i)=>text(1265,253+i*35,v,15));
text(1265,512,'尺寸为研究坐标，不冒称现实物性。',15,ochre);
text(1265,544,'进入空隙是角部剥离的结果，未切割相机通道。',15);
poly([[55,672],[1745,672]],'#b7c0ae');
text(55,719,'04 / D · 同一层的完整段、撕裂段、残余与连接',23);
text(55,749,'五组薄层各有黏结根、不同裂边终止位置与卷曲量；无孤立随机孔洞。',16,muted);
function fitted(points,raw,box){const ps=points.map(raw),xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),scale=Math.min(box[2]/(maxX-minX),box[3]/(maxY-minY));return p=>{const q=raw(p);return [box[0]+(q[0]-minX)*scale,box[1]+(q[1]-minY)*scale];};}
const dPoints=[];for(let k=0;k<5;k++)for(let i=0;i<=50;i++)for(const q of [0,1])dPoints.push(bandPoint(k,.035+(bandEnd(k,true)-.035)*i/50,q,true));
const dp=fitted(dPoints,([x,y,z])=>[x-z*.38,-y+z*.09],[70,785,860,340]);
for(let k=0;k<5;k++){
 const end=bandEnd(k,true),points=[];for(let i=0;i<=80;i++)points.push(dp(bandPoint(k,.035+(end-.035)*i/80,0,true)));for(let i=80;i>=0;i--)points.push(dp(bandPoint(k,.035+(end-.035)*i/80,1,true)));poly(points,ink,.7,colors[(k+1)%4]);
 for(const q of [.06,.22,.53,.84,.96])path(a=>bandPoint(k,.035+(end-.035)*a,q,true),80,dp,'#d5d0b5',.6);
 if(k<4)for(const t of [.32,.39,.47,.55,.64])poly([dp(bandPoint(k,t,1,true)),dp(bandPoint(k+1,t,0,true))],ochre,.8);
}
text(55,1164,'附着根部的同坐标继承：leafPoint → lipPoint → hostPoint → bandPoint / 实际端点连接',15);
text(1020,719,'05 / E · 同一点的参考态、变形态、投影结果',23);
text(1020,749,'墨绿：实际截线 · 淡绿：受约束参考态 · 赭色：同点位移；材料残部留存。',15,muted);
const ePoints=[];for(let k=0;k<3;k++)for(let plane=0;plane<3;plane++)for(let i=0;i<=100;i++)ePoints.push(projectSection(k,i/100,plane),projectRest(k,i/100,plane));
const ep=fitted(ePoints,([x,y,z])=>[x-z*.49,-y+z*.12],[1020,785,720,340]);
for(let k=0;k<3;k++)for(let plane=0;plane<3;plane++){
 path(u=>projectRest(k,u,plane),140,ep,muted,.8);path(u=>projectSection(k,u,plane),140,ep,ink,1.2);
 for(const u of material.gauges)poly([ep(projectRest(k,u,plane)),ep(projectSection(k,u,plane))],ochre,.8);
}
text(1020,1164,'截线来自实体中心；射线沿原点—实际样本投影，非新增独立曲线。',15);
poly([[55,1194],[1745,1194]],'#b7c0ae');text(55,1220,'D029 / 2026-12-07 · provisional material model · author review pending · no whole-world propagation',13,muted);
await fs.writeFile(out,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 1240" font-family="system-ui,sans-serif">${body.join('\n')}</svg>\n`);
console.log(out.pathname);
