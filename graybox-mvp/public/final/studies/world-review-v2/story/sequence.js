// Authored first-voyage causality. These are fictional archive actions, not
// claims that a simulated observation/registration/world modification occurred.
export const artifacts={
 photo:{id:'studio-photo',title:'工作室照片',provenance:'原创代用绘图'},
 map:{id:'old-map',title:'旧认知航行图',provenance:'原创虚构旧图'},
 manual:{id:'old-manual',title:'旧说明书',provenance:'原创虚构档案'},
 plan:{id:'building-study',title:'建筑试验图',provenance:'原创虚构旧图'},
 joints:{id:'connection-study',title:'三种旧连接方案',provenance:'原创虚构旧图'},
 record:{id:'first-observation',title:'第一份比较记录',provenance:'本次故事记录'}
};
export const sequence={
 S00:{question:'我留下过什么？',cause:'重新整理被遗忘的旧物',action:'取出旧仪器，翻看模型与图纸，把照片夹到窗边',change:'过去的工作成为再次出发的条件',next:'从没有目的地的航行开始',carried:['studio-photo'],panels:['rainroom','instrument','photo'],captions:['雨窗','旧仪器','工作室 / 代用绘图'],lines:['','有些东西，我已经忘了怎样使用。',''],hand:['retrieve','turn','clip']},
 S01:{question:'旧图还对应这里吗？',cause:'归来时没有设定目的地',action:'展开旧认知图，尝试辨认，随后让出窗',change:'旧图是过去的认识，尚不是当前测量',next:'尝试把旧图弧线与眼前轮廓叠合',carried:['studio-photo','old-map'],panels:['photo','map','edge'],captions:['','尚未测量',''],lines:['很久没来过这里了。','',''],hand:['unfold','hold','stow']},
 S02:{question:'那道弧线是边界吗？',cause:'旧图与眼前轮廓似乎相近',action:'同一描图层两次对齐，保留错位，把纸角固定',change:'旧解释不能成立；仍然未配准',next:'进入遮蔽，寻找新的观察条件',carried:['studio-photo','old-map'],panels:['map','align','edge'],captions:['旧图','描图层 01','描图层 02'],lines:['','不是边界。',''],hand:['align','align','clip']},
 S03:{question:'看不清时，从哪里继续？',cause:'云层使原先的辨认方式失效',action:'笔滑动，手压纸，翻到空白的末页',change:'说明书没有答案，先找光',next:'云隙后看清构造群，前景退场',carried:['old-map','old-manual'],panels:['pencil','hand','blank'],captions:['','','说明书 / 末页'],lines:['','先找光。',''],hand:['reach','press','stow']},
 S04:{question:'它们为什么变成了现在这样？',cause:'云隙后看见不再保持旧状的构造群',action:'取出旧建筑试验图，把细小节点与窗外巨构并置，再撤走纸',change:'世界在他离开后继续变化',next:'翻出曾经停止的连接研究',carried:['building-study','connection-study'],panels:['building','joints','edge'],captions:['建筑试验 / 旧稿','支点',''],lines:['','这些东西并没有停在我离开的那一天。',''],hand:['unfold','compare','stow']},
 S05:{question:'旧失败是否值得再看一次？',cause:'眼前的连接重新打开未完成的问题',action:'重看三种旧方案；第二种早有删除线；现在圈起它并补日期',change:'保留旧判断，重新提出问题，不宣布成功',next:'把不同材料的节点放到一起比较',carried:['connection-study'],panels:['crossout','crossout','revised'],captions:['旧稿','',''],lines:['','',''],hand:['unfold','annotate','annotate']},
 S06:{question:'形似能说明相同的条件吗？',cause:'相近节点来自不同材料与组织',action:'并置家具、建筑、植物图解，写第一份比较记录，第三编号空白',change:'材料不同，形似不能直接证明同源',next:'收起资料，看向同一地景的后续；空白编号仍是问题',carried:['connection-study','first-observation'],panels:['furniture','structure','plant'],captions:['家具 / 节点','建筑 / 节点','植物 / 原创代用图解'],lines:['','它们用的不是同一种材料。',''],hand:['compare','record','stow']}
};
const labels={S00:'旧物',S01:'旧认知航行图',S02:'旧图 / 描图层',S03:'旧说明书',S04:'建筑试验图',S05:'连接方案 / 旧稿',S06:'比较记录 / 01'};
const clamp=x=>Math.max(0,Math.min(1,x));
const ramp=(p,a,b)=>clamp((p-a)/(b-a));
export function narrativeAt(state,date=''){
 if(!state?.scene)return {stageId:state?.stageId||null,active:false,carried:[],glass:{photo:0,map:0},panels:[0,0,0],hand:'stow'};
 const s=sequence[state.stageId],p=state.progress,i=state.index;
 const n={stageId:state.stageId,active:true,label:labels[state.stageId],question:s.question,cause:s.cause,action:s.action,change:s.change,next:s.next,carried:[...s.carried],panelArt:[...s.panels],panelCaptions:[...s.captions],caption:s.lines[i],hand:s.hand[i],panels:[1,ramp(p,.3,.4),ramp(p,.7,.8)],glass:{photo:0,map:0,mapShift:0,mapTurn:0},pencilX:0,circle:0,date:'',recordSlots:[],registration:'unavailable',withdraw:0};
 if(state.stageId==='S00')n.glass.photo=ramp(p,.7,.85);
 if(state.stageId==='S01'){n.glass.photo=1;n.glass.map=ramp(p,.02,.22)*(1-ramp(p,.73,.98));}
 if(state.stageId==='S02'){n.glass.photo=1-ramp(p,0,.2);n.glass.map=1-ramp(p,.78,.98);n.glass.mapShift=18*ramp(p,.02,.28)-11*ramp(p,.33,.64);n.glass.mapTurn=-5+8*ramp(p,.02,.28)-5*ramp(p,.33,.64);n.registration='unverified';}
 if(state.stageId==='S03'){n.glass.map=(1-ramp(p,.55,.75))*.42;n.pencilX=90*ramp(p,0,.28);}
 if(state.stageId==='S04')n.withdraw=ramp(p,.7,.95);
 if(state.stageId==='S05'){n.oldCrossout=true;n.circle=ramp(p,.38,.66);n.date=p>=.7?date:'';}
 if(state.stageId==='S06'){n.recordSlots=[{id:'01',source:'furniture',status:'observed'},{id:'02',source:'structure',status:p>=.3?'observed':'blank'},{id:'03',source:null,status:'blank'}];n.withdraw=ramp(p,.78,.98);}
 if(state.stageId==='S01'||state.stageId==='S03')n.withdraw=ramp(p,.72,.98);
 return n;
}
