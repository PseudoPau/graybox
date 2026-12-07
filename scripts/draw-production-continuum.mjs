import fs from 'node:fs/promises';
import {basins,basinPoint,bearingCorner,generatedPoint,narrative,archiveCurve} from '../graybox-mvp/public/final/studies/production-continuum/world-model.js';
import {leafPoint,material} from '../graybox-mvp/public/final/studies/production-continuum/material-model.js';
const b=[],ink='#334e44',muted='#7a8874',ochre='#9e6d4a';
const text=(x,y,t,size=17,c=ink)=>b.push(`<text x="${x}" y="${y}" font-size="${size}" fill="${c}">${t}</text>`);
const poly=(p,c=ink,w=1,fill='none')=>b.push(`<polyline points="${p.map(p=>p.map(x=>x.toFixed(2)).join(',')).join(' ')}" stroke="${c}" stroke-width="${w}" fill="${fill}"/>`);
const path=(f,proj,c=ink,n=100)=>poly(Array.from({length:n+1},(_,i)=>proj(f(i/n))),c);
function fit(points,rect,raw=([x,y,z])=>[x-z*.28,-y+z*.16]){const p=points.map(raw),xs=p.map(p=>p[0]),ys=p.map(p=>p[1]),a=Math.min(...xs),c=Math.max(...xs),d=Math.min(...ys),e=Math.max(...ys),s=Math.min(rect[2]/(c-a),rect[3]/(e-d));return x=>{const p=raw(x);return [rect[0]+(p[0]-a)*s,rect[1]+(p[1]-d)*s];};}
b.push('<rect width="1600" height="1040" fill="#efecdf"/>');text(45,47,'GRAYBOX / D030 · CONTINUOUS PRODUCTION',17,ochre);text(45,91,'局部修正完成，制作向完整世界继续',32);text(45,127,'构造测绘使用实际运行函数；不是新概念图，也不表示艺术验收。BDE 完美程度不再是后续制作门槛。',17,muted);poly([[45,151],[1555,151]],'#bbc4b0');
text(45,190,'A → C → B / 多中心组织中的承托局部',23);
const ap=[];for(let k=0;k<3;k++)for(const u of [0,.38,1])for(const v of [0,.5,1])ap.push(basinPoint(k,0,u,v));for(let k=0;k<7;k++)ap.push(bearingCorner(k,3,.5,.5));const A=fit(ap,[55,230,680,255]);
for(let k=0;k<3;k++){for(const u of [.0,.16,.38,.64,.8,1])path(v=>basinPoint(k,0,u,v),A,muted);for(const v of [0,.32,.51,.69,1])path(u=>basinPoint(k,0,u,v),A);poly([A(basinPoint(k,0,k===1?.08:.92,.51)),A(bearingCorner(k,3,.5,.5))],ochre,1.4);}
text(45,520,'C 的每条主脊最终落在 B 实际承托体的角点；无新入口或整场交叉淡化。',15);
text(825,190,'B → D / 有限剥离与实际接边',23);const LP=([x,y,z])=>[1010+z*1550,390-y*600];
for(let l=3;l>=0;l--){const points=[];for(let i=0;i<=80;i++)points.push(LP(leafPoint(l,0,i/80)));for(let i=80;i>=0;i--)points.push(LP(leafPoint(l,0,i/80,true)));poly(points,ink,.8,['#151b16','#7b8c77','#b7a37b','#576c5c'][l]);}
text(825,470,'剥离参数区：1.834 → 1.0185，缩小约 44.5%；固定边与厚度相互分离。',15);text(825,497,'两片 D 薄层局部收窄；E 的截线与投影数值保持 D029。',15);text(825,524,'对数深度 + 修正层距 + 移除相叠涂层，针对远景闪烁与黑色矩形异常。',15);
poly([[45,557],[1555,557]],'#bbc4b0');
text(45,602,'E → F / 同一函数、参数与生成结果',23);const fp=[];for(let k=0;k<3;k++)for(const d of [-5.8,-17,-42])for(let i=0;i<=100;i++)fp.push(generatedPoint(k,i/100,d));const F=fit(fp,[60,645,670,230]);
for(let k=0;k<3;k++)for(const d of [-5.8,-17,-42]){path(u=>generatedPoint(k,u,d),F,k===1?ochre:ink);for(const u of [.17,.34,.57,.82])poly([F(generatedPoint(k,u,-5.8)),F(generatedPoint(k,u,d))],muted,.6);}
text(45,910,'p = sectionPoint(t,u)；r = o + λ(p − o)。首个 F 投影面与 E 的第三面精确相同。',15);
text(825,602,'F / Reference Book · 真实的创作过程',23);const rp=[];for(let k=0;k<3;k++)for(const q of [0,.5,1])rp.push(archiveCurve(k,q));const R=fit(rp,[840,660,640,200]);
for(let k=0;k<3;k++){path(q=>archiveCurve(k,q),R,ink);const a=R(archiveCurve(k,.5));text(a[0]-80,a[1]-14,['起点／悬置场所','失败／材料发生','构造／静态分镜'][k],16,ochre);if(k)poly([R(archiveCurve(k-1,1)),R(archiveCurve(k,0))],muted);}
text(825,910,'原件可点击阅读；AI 分镜明确标注。档案位于 F 内，不新建留言、书本或菜单。',15);
poly([[45,947],[1555,947]],'#bbc4b0');text(45,980,'一个尺度轴 / +9 … −9 · 十九个状态 · 七个语义世界 · D028 BDE 相机与节奏不变',18);text(45,1015,'2026-12-07 / provisional full-world production candidate · author art review remains separate from engineering checks',13,muted);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1040" font-family="system-ui,sans-serif">${b.join('\n')}</svg>\n`;
await fs.writeFile(new URL('../graybox-mvp/public/final/studies/production-continuum/construction.svg',import.meta.url),svg);await fs.writeFile(new URL('../docs/final/evidence/production-continuum/construction.svg',import.meta.url),svg);
