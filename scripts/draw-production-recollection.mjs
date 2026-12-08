import fs from 'node:fs/promises';
import {blackWarp,overlapPoint,worldCamera} from '../graybox-mvp/public/final/studies/production-recollection/world-model.js';
const base=new URL('../graybox-mvp/public/final/studies/production-recollection/',import.meta.url),project=(p,e,cx,cy,f)=>{const z=worldCamera(e)[2]-p[2];return [cx+p[0]/z*f,cy-p[1]/z*f];},path=pts=>pts.map((p,i)=>(i?'L':'M')+p.map(x=>x.toFixed(2)).join(',')).join(' ');
const polygon=(pts,fill,stroke='#52635d')=>`<path d="${path(pts)}Z" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>`;
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><rect width="1200" height="800" fill="#e8e2d3"/><style>text{font-family:system-ui,sans-serif;fill:#29433b} .small{font-size:18px}</style><text x="50" y="62" font-size="28">现在如何进入 / 叠层、错位与近距显露</text><text x="50" y="99" class="small">D031 实际几何 · D032 构造转写 / 未改动原有入口与材料数据</text><defs><clipPath id="l"><rect x="40" y="130" width="530" height="510"/></clipPath><clipPath id="r"><rect x="600" y="130" width="560" height="510"/></clipPath></defs>';
svg+='<g clip-path="url(#l)">';for(const rect of [[-3.95,-.85,-.20,3.95],[-.20,.30,.85,3.95]]){const [x0,y0,x1,y1]=rect,pts=[];for(const [a,b] of [[[x0,y0],[x1,y0]],[[x1,y0],[x1,y1]],[[x1,y1],[x0,y1]],[[x0,y1],[x0,y0]]])for(let i=0;i<=40;i++)pts.push(project(blackWarp([a[0]+(b[0]-a[0])*i/40,a[1]+(b[1]-a[1])*i/40,.245]),0,525,580,1020));svg+=polygon(pts,'#050706');}for(const side of [-1,1])svg+=polygon([[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>project(overlapPoint(side,u,v),0,525,580,1020)),'#050706');svg+='</g><g clip-path="url(#r)">';
for(const back of [true,false])for(const side of [-1,1]){const pts=[];for(const [a,b] of [[[0,0],[1,0]],[[1,0],[1,1]],[[1,1],[0,1]],[[0,1],[0,0]]])for(let i=0;i<=30;i++){const u=a[0]+(b[0]-a[0])*i/30,v=a[1]+(b[1]-a[1])*i/30,p=overlapPoint(side,u,v,back);pts.push([870+p[0]*410+(back?65:0),500-p[1]*330+(back?-35:0)]);}svg+=polygon(pts,back?'#48564e':'#080b09');}
for(const x of [-.0015,.0015])svg+=`<path d="M${870+x*410},219 L${870+x*410},610" stroke="#b88c67" stroke-width="1.1"/>`;
svg+='</g><text x="60" y="680" font-size="21">远看：大面积完整黑面</text><text x="620" y="680" font-size="21">近看：前后材料之间的深度</text><text x="60" y="724" class="small">入口来自叠层构造；没有切掉圆弧，也不随相机开合。</text><text x="60" y="758" class="small">右图为实际 overlapPoint 的分层展开；金线标明自由边，不代表裂纹。</text></svg>';
await fs.writeFile(new URL('entry-construction.svg',base),svg);console.log('entry-construction.svg: actual blackWarp / overlapPoint geometry');
// Reproducible construction sheet. These labels belong to the engineering
// review, not to the artwork's scene text.
const {crestPoint,sectionTerrain,eventRegistration,eventPaper,eventTargets,foldedPaper}=await import('../graybox-mvp/public/final/studies/production-recollection/recollection-model.js');
const {terrainPoint}=await import('../graybox-mvp/public/final/studies/production-recollection/world-model.js');
const draw=(pts,stroke='#536b61')=>`<path d="${path(pts)}" fill="none" stroke="${stroke}" stroke-width="1.1"/>`,land=p=>[310+p[0]*.008,330-p[1]*.016+p[2]*.0015];
let sheet='<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1060" viewBox="0 0 1600 1060"><rect width="1600" height="1060" fill="#eee7d8"/><style>text{font-family:system-ui,sans-serif;fill:#29463e;font-size:19px}.small{font-size:15px}</style><text x="55" y="55" font-size="30">Graybox / D032 · 同一地形、截线配准与薄媒介</text><path d="M780,100V580 M40,590H1560" stroke="#b6b6a3"/><text x="55" y="115">01 / 同一生成器与朝向，表面退出后保留采样</text>';
for(const v of [.06,.17,.30,.5,.7,.86,.95])sheet+=draw(Array.from({length:121},(_,i)=>land(terrainPoint(i/120,v))));
sheet+=draw(Array.from({length:181},(_,i)=>land(crestPoint(i/180))),'#ad7651');
for(let r=0;r<4;r++)sheet+=draw(Array.from({length:121},(_,i)=>{const p=land(sectionTerrain(r,i/120));return [p[0]+330,p[1]-r*23];}),r===1?'#ad7651':'#697e73');
sheet+='<text x="55" y="525" class="small">F 样本 = terrainPoint(u,v) / 6500 + (−1, 2.1, −21)</text><text x="55" y="554" class="small">e 4.85 → 5.10：实际水平裁切；同函数截线、crest、height 参数继续存在</text><text x="820" y="115">02 / 原图三处像素特征 → 实际投影三点</text>';
const targets=eventTargets(),plot=p=>[1000+p[0]*145,330-p[1]*145];
for(const a of eventRegistration.anchors){const p=plot(eventPaper(...a.uv));sheet+=`<circle cx="${p[0]}" cy="${p[1]}" r="7" fill="none" stroke="#ab5471"/><text x="${p[0]+15}" y="${p[1]-8}" class="small">section[${a.k}] · u=${a.u}</text>`;}
sheet+=draw([plot(targets[1]),plot(targets[0]),plot(targets[2])],'#a84f6e');
sheet+='<text x="820" y="485" class="small">稳定区间 e = 3.64…3.86；与世界时钟无关</text><text x="820" y="516" class="small">图像与线相隔 0.004 深度避免闪烁；三个特征投影误差受测</text><text x="820" y="548" class="small">这是新的空间配准。原图历史事件坐标不被冒充为材料测量。</text><text x="55" y="635">03 / E→F：纸状折面、坐标、环形与约束的轻薄组合</text>';
for(const [j,type] of ['boat','plane'].entries())for(const u of [0,.5,1])sheet+=draw(Array.from({length:49},(_,i)=>{const p=foldedPaper(type,u,i/48);return [250+j*390+p[0]*72+p[2]*20,790-p[1]*90+p[2]*20];}));
for(const r of [47,63])sheet+=`<ellipse cx="1050" cy="790" rx="${r}" ry="${r*.4}" fill="none" stroke="#9e7254"/>`;
sheet+='<path d="M1230,700V900 M1237,700V900 M1180,855L1228,843 M1228,843L1210,866Z" fill="none" stroke="#5c756a"/><text x="55" y="965">04 / 深 F：只有数据、原始图像与当前入口的测量轮廓；无实体地貌／建筑模型</text><text x="55" y="1006" class="small">失败实机记录 → 保留的十二帧 → 叠层入口构造。画面内不添加解说标题；完整来源由阅读器承接。</text></svg>';
await fs.writeFile(new URL('construction.svg',base),sheet);
