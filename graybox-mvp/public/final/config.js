// Authored content anchors; intermediate representations belong to this one object.
export const SLICE = Object.freeze({min:-3,max:0,speed:.42,reducedSpeed:.23,seed:6602018});
export const SCENES = [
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
export const ARCHIVE = [
  {category:'Cognition & Representation',title:'黑色方块与悬置场所',type:'作者口述转录',date:'2026-12-05（收到口述；原型日期待核）',href:'./sources/origin.html',source:'本次开发对话；docs/final/ORIGIN-AND-REFERENCES.md',question:'从黑色方块，到悬置它的场所，再到作为抽象体的场所。',relation:'作者新补充的早期起点；原始版本文件待补。至上主义、Libeskind、Morphosis、Bratton 为当前提出的参照方向。'},
  {category:'Cognition & Representation',title:'事件坐标图',type:'原作图像',date:'日期待核',image:'../exhibition/assets/event-coordinate-map.png',href:'../exhibition/assets/event-coordinate-map.png',source:'assets/event-coordinate-map.png',question:'怎样用图像组织事件与位置？',relation:'已有原作；尚未决定其在 Final World 中的用途。'},
  {category:'Scale & Transition',title:'连续尺度几何试航',type:'可运行原型',date:'日期待核',href:'../scale-probe/index.html',source:'graybox-mvp/public/scale-probe/',question:'一个整体如何成为更大范围中的局部？',relation:'指数导航与可逆嵌套的工程参照；旧快捷跳转不沿用。'},
  {category:'Observation',title:'Genesis 观察与识别试验',type:'可运行历史原型',date:'2026-12-02 至 12-04（记录范围）',href:'../genesis-world/index.html',source:'docs/genesis/evidence/；graybox-mvp/public/genesis-world/',question:'观看、接近与材料反应如何被辨认？',relation:'保留探索过程；不代表 Final Edition 已批准的机制。'},
  {category:'World Building',title:'原作展厅与资料档案',type:'历史展厅',date:'日期待核',image:'../exhibition/assets/original-poster.jpg',href:'../exhibition/index.html',source:'graybox-mvp/public/exhibition/',question:'写作、图像与材料怎样进入一个空间？',relation:'复用渲染库和资料来源；保留旧作入口。'},
  {category:'Being',title:'原始讨论待补充',type:'缺失材料索引',date:'待补充',source:'docs/final/MISSING-SOURCES.md',question:'早期 Being 方向怎样提出，又怎样被放下？',relation:'当前冻结范围排除 AI Agent；未取得原始讨论，不重构其内容。'},
  {category:'Prototypes & Decisions',title:'Final Edition / 01',type:'当前可体验研究',date:'2026-12-05',source:'DESIGN.md；DECISIONS.md D001–D005',question:'单一尺度轴与材料递归能否形成有纵深的穿越？',relation:'当前正在体验的样片；作者体验验收待完成。'},
];
