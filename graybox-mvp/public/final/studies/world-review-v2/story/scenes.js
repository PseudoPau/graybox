// Authored spatial bounds only. Content, actions and artifact relations live in
// sequence.js so there is one first-slice script rather than parallel captions.
export const scenes=[
 {id:'S00',title:'出发以前'},
 {id:'S01',anchor:9,from:9,to:8.5,title:'旧图'},
 {id:'S02',anchor:8,from:8.5,to:7.5,title:'两次对齐'},
 {id:'S03',anchor:7,from:7.5,to:6.5,title:'空页'},
 {id:'S04',anchor:6,from:6.5,to:5.5,title:'仍在变化'},
 {id:'S05',anchor:5,from:5.5,to:4.5,title:'连接试验'},
 {id:'S06',anchor:4,from:4.5,to:3.5,title:'第一份观测'}
];
export const beatIds=new Set(scenes.flatMap(s=>['A','B','C'].map(b=>`${s.id}-${b}`)));
export function composition(scale,introProgress=1){
 const scene=introProgress<1?scenes[0]:scenes.slice(1).find(s=>scale<=s.from+1e-8&&scale>s.to);
 if(!scene)return {scene:null,stageId:`S${String(Math.max(7,Math.min(19,Math.round(10-scale)))).padStart(2,'0')}`,progress:0,beat:null};
 const progress=scene.id==='S00'?introProgress:Math.max(0,Math.min(.999999,(scene.from-scale)/(scene.from-scene.to)));
 const index=progress<.3?0:progress<.7?1:2,beat=['A','B','C'][index],from=[0,.3,.7][index],to=[.3,.7,1][index];
 return {scene,stageId:scene.id,progress,index,beat,id:`${scene.id}-${beat}`,local:(progress-from)/(to-from)};
}
