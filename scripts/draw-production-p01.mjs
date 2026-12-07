import fs from 'node:fs/promises';
import {sheetPoint,materialEnd,seamCenter,seamHalfWidth,cameraAt,bridgePoint,connection} from '../graybox-mvp/public/final/studies/production-p01/construction.js';
const out=new URL('../graybox-mvp/public/final/studies/production-p01/construction.svg',import.meta.url);
const parts=[`<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1080" viewBox="0 0 1500 1080"><rect width="1500" height="1080" fill="#efecdf"/><style>text{font-family:system-ui,sans-serif;fill:#2f443d} .muted{fill:#708273}.small{font-size:15px}.title{font-size:27px}.head{font-size:19px} .rule{stroke:#b8bdab;stroke-width:1}</style><text x="55" y="57" class="small">GRAYBOX / P0.1 — SHARED CONSTRUCTION / 2026.12.07</text><text x="55" y="105" class="title">局部成为围合，同一围合留下关系。</text><text x="55" y="137" class="small muted">作者审查候选 · 所有线来自实际模型函数 · 不是物理模拟或已获准的 Phase C 构造</text><path d="M55 160H1445" class="rule"/>`];
function label(x,y,s,cls='small'){parts.push(`<text x="${x}" y="${y}" class="${cls}">${s}</text>`);}
function path(points,color='#536d60',width=1,dash=''){parts.push(`<polyline points="${points.map(p=>p.map(x=>x.toFixed(2)).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" ${dash?'stroke-dasharray="6 5"':''}/>`);}
const front=([x,y])=>[390+x*67,480-y*67];
label(55,205,'01 / B — 主体与局部', 'head');
parts.push('<rect x="125.35" y="215.35" width="321.6" height="321.6" fill="#171d19"/>');
for(const side of [-1,1])path(Array.from({length:121},(_,i)=>{const v=-.74+i/120*1.48;return front([seamCenter(v)+side*seamHalfWidth(v),v]);}),'#e0d7ad',1.2);
path([front([0,0]),[485,470],[520,470]],'#a26845',1.2);label(490,453,'P / 局部裂唇');
label(70,567,'黑面边长 4.8；裂唇中心开度 0.018。');label(70,594,'比例为本轮构造假设，不是作者规格。','small');
label(630,205,'02 / 纵剖面 — 同一个局部坐标', 'head');
const section=([x,y,z])=>[720-z*275,390-x*170];
for(const side of [-1,1])for(let l=0;l<4;l++){
 const end=materialEnd(side,l,0);
 path(Array.from({length:91},(_,i)=>section(sheetPoint(side,l,end*i/90,0))),'#576f61',l===0?2:1);
 path(Array.from({length:71},(_,i)=>section(sheetPoint(side,l,end+(1.27-end)*i/70,0))),'#8a9984',1,true);
}
path([[675,390],[1385,390]],'#a26845',1,true);
for(const [id,e] of [['D',2.55],['D+E',3.25],['E',4]]){const p=section(cameraAt(e));parts.push(`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#a26845"/>`);path([p,[p[0],440]],'#a26845');label(p[0]-12,463,id);}
label(650,510,'实线：实际材料范围；虚线：同曲面的几何延展。');label(650,539,'相机只沿 z 轴；观察仅转头，不改变位置。');label(650,568,'B→D：同一裂唇 → 同一层片，非替换场景。');label(650,597,'D→E：材料仍在，截线、端点与投影成为主体。');
parts.push('<path d="M55 628H1445" class="rule"/>');
label(55,671,'03 / 附着构造 — 从材料中取样', 'head');
const ax=([x,y,z])=>[250+x*140-z*105,870-y*170+z*25];
for(const upper of [false,true])for(const t of [.12,.24,.38,.55,.74,.96,1.16])path(Array.from({length:71},(_,i)=>ax(bridgePoint(t,i/70,upper))),upper?'#6c8675':'#8f7655');
for(const side of [-1,1])for(const l of [0,2])path(Array.from({length:120},(_,i)=>ax(sheetPoint(side,l,i/100,0))),'#496355');
const c=connection(-1,1,.43,.23);path(c.points.map(ax),'#a26845',2);for(const [i,p] of [c.a,c.b].entries()){const a=ax(p);parts.push(`<circle cx="${a[0]}" cy="${a[1]}" r="4" fill="#a26845"/>`);label(a[0]+9,a[1]-9,i?'b':'a');}
label(800,700,'继承对象 / 数据契约','head');
for(const [y,s] of [[741,'P：黑面裂唇，t=0 与 layer=0 的边界严格重合。'],[779,'L：sheetPoint(side, layer, t, v)，实体与截线同源。'],[817,'M：bridgePoint(t,u)，两侧边就是 L 上的样本。'],[855,'a / b：connection() 精确复用两层的端点。'],[893,'E：材料裁边之外为显式延展，不假称已有物质。'],[931,'尚待选择：此附着结构是否足以支撑目标分镜？']])label(800,y,s);
parts.push('<path d="M55 1005H1445" class="rule"/>');label(55,1040,'M 层状复合物 / F 作者规定的差异位移 / H 局部开裂与剥离 / S 由物件轮廓转入夹层净空','small');parts.push('</svg>');
const svg=parts.join('\n')+'\n';await fs.writeFile(out,svg);await fs.writeFile(new URL('../docs/final/evidence/production-p01/construction.svg',import.meta.url),svg);console.log('P0.1 construction drawing regenerated from the actual model');
