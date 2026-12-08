// Authored form, layout and colour come first. Seeds may enrich these hosts,
// never select a new primary layout or move/replace the central square.
const body=(position,size,color,rotation=[0,0,0],relation='still',offset=[0,0,0],rate=1)=>({position,size,color,rotation,relation,offset,rate});
const line=(points,color='#625f50')=>({points,color});
const structure={square:{side:1.65,color:'#171b18'},detail:20,bodies:[
  body([-2.5,.05,-1.2],[.38,5.3,2.3],'#b9b9a7',[0,.16,-.12]),
  body([.2,-2,-.8],[7,.25,3.8],'#cdc6af',[.04,-.08,.05]),
  body([2.4,.3,-1.45],[1.25,3.2,.3],'#7f8880',[.04,-.3,.2],'separate',[.55,.3,.35],1.6),
  body([.5,2.3,-2.6],[5.1,.17,.9],'#d8d2bf',[.08,.18,-.17],'slide',[-.7,.05,0],.55),
  body([-3.3,1.4,.1],[.55,1.05,.12],'#966b4d',[0,-.15,.15]),
],lines:[line([[-2.2,-1.7,.25],[-1.25,-1.7,.25],[-1.25,1.8,-1.3]]),line([[1.5,1.7,-1.4],[3.8,1.7,-1.4]],'#9e6e50')]};
const terrain={square:{side:1.25,color:'#19201a'},detail:14,bodies:[
  body([1.9,-1.6,-.35],[1.6,.15,2.6],'#c2b8a0',[.03,.1,.14],'slide',[.3,.25,0],.6),
  body([2.6,.65,-1.8],[.22,3,1.2],'#8d9983',[.07,-.12,-.2],'separate',[.4,.4,.2],1.2),
],lines:[line([[1.15,1.7,-1.3],[2.1,2,-1.3],[3.2,1.5,-1.8]],'#9c714f')]};
export function fieldFor(config){
  const field=config.kind==='terrain'?terrain:structure;
  return {...field,square:{...field.square},bodies:field.bodies.map(b=>({...b})),lines:[...field.lines]};
}
