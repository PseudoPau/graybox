// Disposable G1 exchange model. Observer/navigation never mutate matter.
export const initialState = () => ({version:1,world:30,eye:0,t:0,node:5,progress:0,seq:0,events:[]});
export function applyAction(state,type,value) {
  const s=structuredClone(state);
  if(type==='tick') {if(!Number.isInteger(value)||value<1||value>100) throw Error('Invalid tick');s.t+=value;}
  else if(type==='world'||type==='eye') {if(!Number.isFinite(value)||value<0||value>100) throw Error('Invalid parameter');s[type]=value;}
  else if(type==='node') {if(!Number.isInteger(value)||value<0||value>7) throw Error('Invalid node');s.node=value;if(value>=5)s.progress=(value-5)/2;}
  else if(type==='travel') {if(!Number.isFinite(value)||value<0||value>1)throw Error('Invalid travel');s.progress=value;s.node=value<.35?5:value<.8?6:7;}
  else throw Error('Unknown action');
  s.events.push({id:++s.seq,tick:s.t,type,value});s.events=s.events.slice(-80);return s;
}
export function matter(fixture,state) {
  const k=1.35-state.world*.006;
  return fixture.cells.map((cell,i)=>{
    const a=state.t*.025*(1+i%3),c=Math.cos(a),sn=Math.sin(a),[x,y,z]=cell.home;
    return {id:cell.id,x:(x*c+z*sn)*k,y:y*k,z:(z*c-x*sn)*k,material:cell.material,rank:cell.rank};
  });
}
export function restoreState(value) {
  if(!value||value.version!==1||!Number.isFinite(value.world)||value.world<0||value.world>100||!Number.isFinite(value.eye)||value.eye<0||value.eye>100||!Number.isInteger(value.t)||value.t<0||!Number.isInteger(value.node)||value.node<0||value.node>7||!Number.isFinite(value.progress)||value.progress<0||value.progress>1||!Number.isInteger(value.seq)||value.seq<0||!Array.isArray(value.events)||value.events.length>80) return initialState();
  return structuredClone(value);
}
