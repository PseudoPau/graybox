import {fieldFor} from './field-config.js';
import {RHYTHM_FIELDS} from './rhythm-config.js';
import {SPATIAL_SCENES,spatialSpeed} from './spatial-config.js';
import {GENEALOGY_NODES,GENEALOGY_LAYERS,WORLD_GENEALOGY} from './genealogy-config.js';
// Authored content anchors; intermediate representations belong to this one object.
export const PAPER_SCENES = [
  {exponent:0,title:'悬置的纸 / Suspended matter',material:'paper',seed:11,architecture:true,
    panels:[[-1.16,.05,1.48,3.6],[1.17,.05,1.5,3.6],[.02,1.2,.83,1.3],[.01,-1.17,.85,1.25]],
    caption:'a surface is also a structure',notation:'660 / PAPER / 001',fibers:28,grains:12,strands:1,rotation:.015},
  {exponent:-1,title:'表面成为空间 / Inside the surface',material:'lamina',seed:23,
    panels:[[-.95,.2,1.05,3.7],[.95,-.2,1.1,3.2],[-.15,1.45,.75,.5],[.08,-1.37,.8,.6]],
    caption:'x(s) = x₀ · 10⁻ˢ',notation:'THE PRINT HAS A DEPTH',fibers:85,grains:20,strands:5,rotation:.03},
  {exponent:-2,title:'印迹与纤维 / Ink & structure',material:'structure',seed:37,inkPanels:true,
    panels:[[-.9,.1,.7,4.2],[1.1,-.1,.45,3.8],[.02,1.2,1.4,.24],[.01,-1.1,1.1,.18]],
    caption:'a fragment of a fragment',notation:'NOTES INSIDE THE INK',fibers:150,grains:38,strands:8,rotation:.045},
  {exponent:-3,title:'纸张内部 / The paper interior',material:'fiber',seed:53,interior:true,
    fibers:220,grains:55,strands:15},
];
const squareScene={exponent:0,title:'黑色方块 / Black square',material:'charcoal',seed:11,square:true,
  fibers:0,grains:0,strands:0,
  volumes:[
    {material:'stone',position:[-.35,-2.45,-1.65],size:[8.8,.18,5.1],rotation:[0,.13,-.035]},
    {material:'plaster',position:[-.6,.4,-3.25],size:[7.6,5.8,.1],rotation:[.06,-.07,.045]},
    {material:'stone',position:[-3.5,.45,-1.5],size:[.17,5.5,4.1],rotation:[-.06,.18,.035]},
    {material:'paper',position:[3.35,-.35,-2],size:[.13,4.6,3.2],rotation:[-.04,-.23,-.08]},
    {material:'dark',position:[-2.75,-1.2,-.65],size:[.09,2.4,.12],rotation:[0,.1,.26]},
    {material:'oxide',position:[2.5,1.75,-.8],size:[1.6,.12,.15],rotation:[.1,.05,-.42]},
    {material:'stone',position:[1.35,2.7,-2.6],size:[4.8,.08,.8],rotation:[.05,.2,.22]},
    {material:'celluloid',position:[3,-1.5,-.65],size:[.5,1.4,.02],rotation:[.1,-.3,-.17]},
  ],
};
const blackStudy={key:'square',squareEntry:true,title:'Black square / Suspended place',max:.7,legend:'SQUARE → MATTER',
  description:'从 10⁰ 的黑色方块进入纸层与纤维；向外退远，显露悬置它的抽象场所。',
  background:'#deddd5',paper:'#ebe7d9',edgePaper:'#c9c3b0',stone:'#c6c9bf',dark:'#343a35',
  scenes:[squareScene,...PAPER_SCENES.slice(1)]};
const paperStudy={key:'paper',title:'Paper / Fiber · 01',max:0,legend:'PAPER → FIBER',
  description:'10⁰ 悬置纸层至 10⁻³ 纤维内部的第一轮机制研究。',
  background:'#d8d2c4',paper:'#f3e6c9',edgePaper:'#c6b690',stone:'#9e9e8c',dark:'#495044',scenes:PAPER_SCENES};
const perceptionStudy={...blackStudy,key:'perception',perception:true,title:'Matter / Image / Perception · 03',
  description:'从黑色方块进入纸层与纤维；轻移视点，观察前后图面之间的显露、遮挡与重新对齐。',
  scenes:[
    {...squareScene,opticalPanels:{x:2.55,y:.2,width:1.18,height:1.6,depths:[1.8,.15,-1.4],caption:'03 / IMAGE — FIELD'}},
    {...PAPER_SCENES[1],opticalPanels:{x:-2.1,y:-.1,width:1.25,height:1.65,depths:[1.65,.1,-1.5],caption:'A SURFACE / THREE VIEWS'}},
    ...PAPER_SCENES.slice(2),
  ]};
const studyKey=new URLSearchParams(globalThis.location?.search??'').get('study');
const surfaceStudy={...blackStudy,key:'surface',finiteObservation:true,title:'A surface has a depth · 04',
  description:'方块由不同深度的黑色表面拼合。接近或轻移视点，显露接缝与内部材料；返回入口，重新形成整体。',
  scenes:[{...squareScene,registration:{cameraZ:8.4,depth:.95,thickness:.028,opening:.65,unfoldAt:.55}},...PAPER_SCENES.slice(1)]};
const worldStudy={...surfaceStudy,key:'world',fullWorld:true,title:'Graybox / The World',min:-9,max:9,
  legend:'WORLD / MATTER',description:'沿连续尺度轴，从悬置的方块退远至人造宇宙，或深入材料抵达微观端的留言处。',
  scenes:[
    {exponent:9,title:'已知世界的边界 / The known extent',kind:'extent',seed:109,suprematist:{family:'dispersed',angle:-.3,economy:.15,side:1},sparsity:.35},
    {exponent:8,title:'人造宇宙 / An artificial universe',kind:'extent',seed:108,suprematist:{family:'balance',angle:.3,economy:.3,side:-1},sparsity:.65},
    {exponent:7,title:'组织的外部 / Outside the order',kind:'extent',seed:107,suprematist:{family:'diagonal',angle:-.55,economy:.5,side:1},sparsity:1},
    {exponent:6,title:'巨构 / Megastructure',kind:'structure',seed:106,suprematist:{family:'diagonal',angle:-.42,economy:1,side:1},density:20},
    {exponent:5,title:'空间的编织 / Woven space',kind:'structure',seed:105,suprematist:{family:'balance',angle:.38,economy:.8,side:-1},density:16},
    {exponent:4,title:'建筑的切面 / Architectural sections',kind:'structure',seed:104,suprematist:{family:'dispersed',angle:-.36,economy:.75,side:1},density:12},
    {exponent:3,title:'材料地貌 / Material terrain',kind:'terrain',seed:103,suprematist:{family:'balance',angle:-.24,economy:.35,side:1},density:22},
    {exponent:2,title:'峡谷与切层 / Canyons and strata',kind:'terrain',seed:102,suprematist:{family:'diagonal',angle:.36,economy:.3,side:1},density:16},
    {exponent:1,title:'场所的外部 / Outside the suspended place',kind:'terrain',seed:101,suprematist:{family:'dispersed',angle:-.2,economy:.2,side:-1},density:8},
    ...surfaceStudy.scenes,
    {exponent:-4,title:'纤维的断面 / A cut through the fiber',kind:'crystal',seed:96,density:34,fragments:2},
    {exponent:-5,title:'晶体与颗粒 / Crystals and grains',kind:'crystal',seed:95,density:45,fragments:3},
    {exponent:-6,title:'文字的构成 / Constituents of a word',kind:'crystal',seed:94,density:52,fragments:5},
    {exponent:-7,title:'残余的痕迹 / Residual traces',kind:'traces',seed:93,density:18,fragments:4},
    {exponent:-8,title:'最后的表面 / The last surface',kind:'traces',seed:92,density:8,fragments:2},
    {exponent:-9,title:'留言处 / The visitors’ ledger',kind:'ledger',seed:91},
  ]};
const fieldStudy={...blackStudy,key:'field',fieldStudy:true,finiteObservation:true,title:'Square / Field · 07',min:-1,max:.55,
  legend:'SQUARE / FIELD',description:'两个待确认的场景：悬置场地与材料切层。正方形处于共同中心，尺寸随缩放与场地比例变化；周围形体先确定，再以 PCG 丰富材料。',
  scenes:[
    {exponent:0,title:'悬置场地 / A suspended field',kind:'structure',seed:106,density:0,field:fieldFor({kind:'structure'})},
    {exponent:-1,title:'材料切层 / A cut through matter',kind:'terrain',seed:103,density:6,field:fieldFor({kind:'terrain'})},
  ]};
const rhythmStudy={...blackStudy,key:'rhythm',fieldStudy:true,rhythm:true,finiteObservation:true,title:'Experience / Rhythm · 08',min:-2.2,max:.55,
  legend:'EXPERIENCE / SCORE',description:'三个连续片段：悬置场地、压缩的材料内部、展开的印迹。两次跃迁分别改变净空与表征，所有阶段均可停止与折返。',
  scenes:[
    {exponent:0,title:'悬置场地 / An open field',kind:'score',seed:106,field:RHYTHM_FIELDS.open,fibers:0,grains:0,strands:0},
    {...PAPER_SCENES[1],exponent:-.85,title:'材料的夹层 / A compressed interior',kind:'score',seed:23,field:RHYTHM_FIELDS.compressed,panels:null,fibers:90,grains:14,strands:2,architecture:false},
    {...PAPER_SCENES[2],exponent:-2.2,title:'印迹的展开 / An expanded inscription',kind:'score',seed:37,field:RHYTHM_FIELDS.inscription,panels:null,fibers:24,grains:0,strands:0,architecture:false},
  ]};
const spatialStudy={...rhythmStudy,key:'spatial',spatial:true,title:'Spatial Art · 09',legend:'SPACE / MATTER / RELATION',background:'#d8dfd8',scenes:SPATIAL_SCENES};
const genealogyStudy={...worldStudy,key:'genealogy',genealogy:true,squareEntry:false,perception:false,title:'Graybox / World Genealogy · 10',legend:'WORLD / GENEALOGY',background:'#d4d9cf',description:'十九个尺度状态、七个主要世界：整体包含局部，物质显露结构，规则生成空间，最终抵达人的表达。',scenes:GENEALOGY_NODES,layers:GENEALOGY_LAYERS,worlds:WORLD_GENEALOGY};
export const STUDIES={paper:paperStudy,square:blackStudy,perception:perceptionStudy,surface:surfaceStudy,field:fieldStudy,rhythm:rhythmStudy,spatial:spatialStudy,world:worldStudy,genealogy:genealogyStudy};
export const STUDY=STUDIES[studyKey]??genealogyStudy;
export const settingsForStudy=(study,pace=new URLSearchParams(globalThis.location?.search??'').get('pace'))=>Object.freeze({min:study.min??-3,max:study.max,speed:study.genealogy?.55:study.spatial?spatialSpeed(pace):study.fullWorld?.7:.42,reducedSpeed:study.genealogy?.32:study.spatial?Math.min(.23,spatialSpeed(pace)):study.fullWorld?.4:.23,releaseRate:study.fullWorld?20:12,seed:6602018});
export const SLICE=settingsForStudy(STUDY);
export const SCENES=STUDY.scenes;
export const ARCHIVE = [
  {category:'Observation',title:'Vision Machine 与参照融合',type:'作者补充 · 来源核查与研究',date:'2026-12-05',href:'./sources/perception.html',source:'本次开发对话；docs/final/REFERENCE-INTEGRATION.md',question:'物件、感知与形成的图像，怎样通过同一个空间过程发生联系？',relation:'Kiesler 由作者确认；与已有 Armitage/Virilio 条目分别保留。转译候选涉及分层、遮挡、局部对齐与时间节奏，尚未宣称全部实现。'},
  {category:'World Building',title:'Operational Manual / Design Methods',type:'原项目手册 · 现存第 9 页',date:'2022（页脚 Fall 22；本轮核看）',image:'../exhibition/assets/manual-page-9.png',href:'../exhibition/assets/manual-page-9.png',source:'graybox-mvp/public/exhibition/assets/manual-page-9.png',question:'内容、图解与叙事如何形成容纳 artifacts 的建筑框架？',relation:'原页包含时间、速度与主线简洁性的线索，并列出 Hockney、Harmon、Tarkovsky、Fellini。完整手册仍待定位。'},
  {category:'Cognition & Representation',title:'黑色方块与悬置场所',type:'作者口述转录',date:'2026-12-05（收到口述；原型日期待核）',href:'./sources/origin.html',source:'本次开发对话；docs/final/ORIGIN-AND-REFERENCES.md',question:'从黑色方块，到悬置它的场所，再到作为抽象体的场所。',relation:'作者新补充的早期起点；原始版本文件待补。至上主义、Libeskind、Morphosis、Bratton 为当前提出的参照方向。'},
  {category:'Cognition & Representation',title:'事件坐标图',type:'原作 diagram · 点击查看原图',date:'日期待核',image:'../exhibition/assets/event-coordinate-map.png',href:'../exhibition/assets/event-coordinate-map.png',source:'assets/event-coordinate-map.png',question:'怎样用图解组织事件与位置？',relation:'作为可完整阅读的创作档案保留。作者指出第三轮将图页缩放进模型，难以辨认且表达过于简陋；当前 World 已移除这种用法。'},
  {category:'Scale & Transition',title:'连续尺度几何试航',type:'可运行原型',date:'日期待核',href:'../scale-probe/index.html',source:'graybox-mvp/public/scale-probe/',question:'一个整体如何成为更大范围中的局部？',relation:'指数导航与可逆嵌套的工程参照；旧快捷跳转不沿用。'},
  {category:'Observation',title:'Genesis 观察与识别试验',type:'可运行历史原型',date:'2026-12-02 至 12-04（记录范围）',href:'../genesis-world/index.html',source:'docs/genesis/evidence/；graybox-mvp/public/genesis-world/',question:'观看、接近与材料反应如何被辨认？',relation:'保留探索过程；不代表 Final Edition 已批准的机制。'},
  {category:'World Building',title:'原作展厅与资料档案',type:'历史展厅',date:'日期待核',image:'../exhibition/assets/original-poster.jpg',href:'../exhibition/index.html',source:'graybox-mvp/public/exhibition/',question:'写作、图像与材料怎样进入一个空间？',relation:'复用渲染库和资料来源；保留旧作入口。'},
  {category:'Being',title:'原始讨论待补充',type:'缺失材料索引',date:'待补充',source:'docs/final/MISSING-SOURCES.md',question:'早期 Being 方向怎样提出，又怎样被放下？',relation:'当前冻结范围排除 AI Agent；未取得原始讨论，不重构其内容。'},
  {category:'Prototypes & Decisions',title:'Paper / Fiber · 01',image:'./archive/paper-study.png',type:'可体验对照研究',date:'2026-12-05',href:'./index.html?study=paper',source:'Git 26f59c6；DECISIONS.md D004–D006；图像 docs/final/evidence/02-surface.png',question:'单一尺度轴与材料递归能否形成有纵深的穿越？',relation:'保留第一轮场景配置，使用当前共享运行时；原始源码与截图在 Git 中保留。'},
  {category:'Prototypes & Decisions',title:'Black square / Suspended place · 02',image:'./archive/square-study.png',type:'可体验对照研究',date:'2026-12-05',href:'./index.html?study=square',source:'Git 509050f；DECISIONS.md D008；截图 docs/final/evidence/iteration-02/01b-suspended-place.png',question:'平面、悬置场所与内部材料能否在同一可逆尺度轴上被看见？',relation:'保留第二轮场景配置与原观察方式，通过当前共享运行时体验；原始实现保存在 Git。'},
  {category:'Prototypes & Decisions',title:'Matter / Image / Perception · 03',image:'./archive/perception-study.png',type:'被否定的表达试验 · 可体验对照',date:'2026-12-05',href:'./index.html?study=perception',source:'Git 9acc6e5；DECISIONS.md D010–D011；截图 docs/final/evidence/iteration-03/observed.png',question:'轻微观察能否改变前后图层间的遮挡，并在回正后重新建立对齐？',relation:'作者认可加入感知层的方向，但指出原 diagram 图页简陋、放入模型看不清，要求更换表达方法。保留失败过程，默认 World 不再使用这套图面装置。'},
  {category:'Prototypes & Decisions',title:'A surface has a depth · 04',image:'./archive/surface-study.png',type:'可体验对照研究 · 待体验',date:'2026-12-05',href:'./index.html?study=surface',source:'DECISIONS.md D011；截图 docs/final/evidence/iteration-04/entry.png',question:'完整的平面图像，能否通过接近与观察显露为有深度的材料构造？',relation:'将视差与遮挡转入黑色方块自身；有前后距离的黑色表面在入口拼合，轻移或深入后显露内部。原 diagram 留在档案中完整阅读。'},
];
