const smooth=x=>{const p=Math.max(0,Math.min(1,x));return p*p*(3-2*p);};
// One stable spatial embedding. Distance changes what is shown, not what exists.
export function makeOverview(fixture){
 const positions=fixture.cells.map(c=>c.position??c.home.map(v=>v*1.12)),center=[0,1,2].map(k=>(Math.min(...positions.map(p=>p[k]))+Math.max(...positions.map(p=>p[k])))/2),radius=Math.max(1,...positions.map(p=>Math.hypot(...p.map((v,k)=>v-center[k]))+1));
 return eye=>{const distance=Math.hypot(...eye.map((v,k)=>v-center[k])),bodies=1-smooth((distance/radius-1.7)/.7);return {center,radius,distance,bodies,relations:1-bodies};};
}
