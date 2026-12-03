import fs from 'node:fs';
const base=JSON.parse(fs.readFileSync(new URL('../graybox-mvp/public/genesis-lab/fixture.json',import.meta.url)));
const patches=[
 [[-4,0,3],[2,2,3],.3],[[4,-1,0],[2,3,2],-.45],[[-3,1,-5],[3,2,2],.65],[[4,0,-10],[2,2,3],-.2],
 [[-5,-2,-14],[3,2,2],.4],[[2,3,-18],[2,2,3],-.6],[[-4,0,-25],[3,2,2],.3],[[5,1,-30],[2,2,3],-.4],
 [[-9,3,-12],[2,2,2],.7],[[10,5,-25],[2,2,2],-.3],[[-2,-4,-8],[2,2,2],.2]
],cells=[],round=(v,n=6)=>Number(v.toFixed(n));
patches.forEach(([center,dim,angle],group)=>{
 for(let z=0;z<dim[2];z++)for(let y=0;y<dim[1];y++)for(let x=0;x<dim[0];x++){
  const i=cells.length,local=[x,y,z].map((v,k)=>v-(dim[k]-1)/2),rotated=[local[0]*Math.cos(angle)-local[2]*Math.sin(angle),local[1],local[0]*Math.sin(angle)+local[2]*Math.cos(angle)];
  cells.push({...base.cells[i],home:[x,y,z].map((v,k)=>center[k]+v),
   position:rotated.map((v,k)=>round((center[k]+v)*1.12+Math.sin(i*2.71+k*1.37)*.22)),group,
   rotation:[Math.sin(i*1.7)*.35,angle,Math.cos(i*2.1)*.3].map(v=>round(v,4)),
   shape:[.7+(Math.sin(i*2.43)+1)*.32,.35+(Math.cos(i*1.79)+1)*.25,.65+(Math.sin(i*1.31)+1)*.28].map(v=>round(v,4))});
 }
});
if(cells.length!==120)throw Error('Spatial fixture must preserve every source ID');
fs.writeFileSync(new URL('../graybox-mvp/public/genesis-world/field.json',import.meta.url),JSON.stringify({schema:'graybox-g1-spatial-field-v1',seed:20261203,renderStyle:'fragments',provenance:'Reversible spatial passage fixture; source IDs preserved. Local bonds use home, rendering and rain use position. Not author content or final world composition.',cells},null,2)+'\n');
