// Original provisional archive drawings; no claimed personal photographs.
export const scenes=[
 {id:'S00',title:'出发以前',art:['rain','instrument','photo'],text:['雨还没有停。','有些东西，我已经忘了怎样使用。','这张照片，先带上。'],labels:['窗上的雨','旧仪器','代用照片 · 原创绘图']},
 {id:'S01',anchor:9,from:9,to:8.5,title:'旧图',art:['map','map','signal'],text:['很久没来过这里了。','图上的路径还在。',''],labels:['旧认知航行图 / 尚未测量','路径 / 边界 / 区域','信号处，留白']},
 {id:'S02',anchor:8,from:8.5,to:7.5,title:'两次对齐',art:['align','align','edge'],text:['再对齐一次。','不是边界。',''],labels:['描图层 01','描图层 02','纸角留在玻璃边']},
 {id:'S03',anchor:7,from:7.5,to:6.5,title:'空页',art:['pencil','hand','blank'],text:['笔滚到了窗边。','先找光。',''],labels:['一支铅笔','手按住纸','说明书 / 空页']},
 {id:'S04',anchor:6,from:6.5,to:5.5,title:'仍在变化',art:['building','building','edge'],text:['旧建筑图。','这些东西并没有停在我离开的那一天。',''],labels:['旧档案 / 非现状测绘','时间未标定','让开窗外']},
 {id:'S05',anchor:5,from:5.5,to:4.5,title:'连接试验',art:['joints','crossout','revised'],text:['旧图留下三种连接。','第二种，划掉。','补上今天的日期。'],labels:['连接 / 01 · 02 · 03','修订 / 02','本次航行']},
 {id:'S06',anchor:4,from:4.5,to:3.5,title:'第一份观测',art:['nodes','nodes','empty'],text:['家具。建筑。植物。','它们用的不是同一种材料。','第三个编号，先空着。'],labels:['节点图 / 并置比较','第一观测记录','01 / 02 / —']}
];
export const beatIds=new Set(scenes.flatMap(s=>['A','B','C'].map(b=>`${s.id}-${b}`)));
export function composition(scale,introProgress=1){
 const scene=introProgress<1?scenes[0]:scenes.slice(1).find(s=>scale<=s.from+1e-8&&scale>s.to);
 if(!scene)return {scene:null,stageId:`S${String(Math.max(7,Math.min(19,Math.round(10-scale)))).padStart(2,'0')}`,progress:0,beat:null};
 const progress=scene.id==='S00'?introProgress:Math.max(0,Math.min(.999999,(scene.from-scale)/(scene.from-scene.to)));
 const index=progress<.3?0:progress<.7?1:2,beat=['A','B','C'][index],from=[0,.3,.7][index],to=[.3,.7,1][index];
 return {scene,stageId:scene.id,progress,index,beat,id:`${scene.id}-${beat}`,local:(progress-from)/(to-from)};
}
