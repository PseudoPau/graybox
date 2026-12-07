import fs from 'node:fs/promises';
import {hostPoint,vaultPoint,sectionPoint,projectSection,cameraAt} from '../graybox-mvp/public/final/studies/production-bde/space-model.js';
const p=[`<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1080" viewBox="0 0 1500 1080"><rect width="1500" height="1080" fill="#efecdf"/><style>text{font-family:system-ui,sans-serif;fill:#2b453a;font-size:16px}.title{font-size:27px}.head{font-size:20px}.small{font-size:13px;fill:#64776b}</style><text x="50" y="50" class="small">GRAYBOX / B → D → E / ACTUAL CONSTRUCTION / D028 / 2026.12.07</text><text x="50" y="102" class="title">不是任意弯曲：附着、位移、截取与投影。</text><text x="50" y="136" class="small">构造与参数为本轮实施候选，非结构工程计算或作者艺术验收。</text><path d="M50 160H1450" stroke="#bbc3b0"/>`];
function text(x,y,s,c=''){p.push(`<text x="${x}" y="${y}" class="${c}">${s}</text>`);}
function line(a,color='#536e5f',width=1,dash=false){p.push(`<polyline points="${a.map(v=>v.map(x=>x.toFixed(2)).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" ${dash?'stroke-dasharray="5 5"':''}/>`);}
text(50,205,'01 / 纵剖面：裂唇压缩后，局部反成巨室','head');
const section=([x,y,z])=>[140-z*265,390-x*115];
for(const side of [-1,1])for(let l=0;l<4;l++)line(Array.from({length:120},(_,i)=>section(hostPoint(side,l,i/119*1.15,0))),'#597363',l===0?2:1);
line([[100,390],[820,390]],'#a26c47',1,true);
for(const [s,e] of [['喉部',1.26],['巨室',1.72],['D',2.12],['转化',2.85]]){const a=section(cameraAt(e));p.push(`<circle cx="${a[0]}" cy="${a[1]}" r="4" fill="#9b6949"/>`);line([a,[a[0],490]],'#9b6949');text(a[0]-16,520,s,'small');}
text(900,248,'固定：黑面裂唇 / t=0。');text(900,288,'展开：两侧膜受不等端部位移约束。');text(900,328,'围合：上下膜的边正是宿主上的样本。');text(900,368,'孔隙：局部撕裂足迹；非随机布孔。');text(900,408,'相机只沿 z 前进，观察不改航行轴。');text(900,462,'B / 身体构造 → 微小接缝 → D / 巨室');text(900,502,'尺度反转由真实遮挡、净空和深度承担。','small');
p.push('<path d="M50 555H1450" stroke="#bbc3b0"/>');
text(50,601,'02 / 材料与关系：同一夹持截面向纵深展开','head');
const raw=([x,y,z])=>[x-z*.63,-y+z*.16],samples=[];
for(let k=0;k<3;k++)for(let i=0;i<=100;i++){samples.push(raw(sectionPoint([.64,.8,.98][k],i/100)));for(let plane=0;plane<3;plane++)samples.push(raw(projectSection(k,i/100,plane,4)));}
const min=[0,1].map(i=>Math.min(...samples.map(p=>p[i]))),max=[0,1].map(i=>Math.max(...samples.map(p=>p[i]))),scale=Math.min(760/(max[0]-min[0]),310/(max[1]-min[1]));
const ax=p=>{const q=raw(p);return [70+(q[0]-min[0])*scale,650+(q[1]-min[1])*scale];};
for(const t of [.64,.80,.98])line(Array.from({length:100},(_,i)=>ax(sectionPoint(t,i/99))),'#9e704b',2);
for(let k=0;k<3;k++)for(let plane=0;plane<3;plane++){
 line(Array.from({length:100},(_,i)=>ax(projectSection(k,i/99,plane,4))),'#566f61');
 for(const u of [.19,.62,.86])line([ax(sectionPoint([.64,.8,.98][k],u)),ax(projectSection(k,u,plane,4))],'#a3ac97',1);
}
text(950,651,'实体：三片同源的对角膜面。');text(950,691,'曲率：连接端点与端部斜率共同限制。');text(950,731,'转化：膜面沿厚度方向收束到中心截线。');text(950,771,'保持：所选截线与附着端点不漂移。');text(950,811,'展开：真实采样点通过同一原点射投。');text(950,851,'媒介：对应带连接同一 u 的相邻截线。');text(950,912,'线不是力场模拟；是构造和测量的转写。','small');
p.push('<path d="M50 1015H1450" stroke="#bbc3b0"/>');text(50,1048,'绘图直接调用 space-model.js；没有新概念图、另一套示意几何或后补的随机元素解释。','small');p.push('</svg>');
const svg=p.join('\n')+'\n';for(const file of ['../graybox-mvp/public/final/studies/production-bde/construction.svg','../docs/final/evidence/production-bde/construction.svg'])await fs.writeFile(new URL(file,import.meta.url),svg);console.log('B/D/E actual construction drawing generated');
