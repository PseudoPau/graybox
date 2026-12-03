// A finite interior representation of one real material cell, not a second copy
// of the world or 64 independently simulated objects. Every part retains owner ID.
export function interior(world,fixture,index){
 const cell=world.eco.cells[index],center=fixture.cells[index].home.map(v=>v*1.12),size=.85*(.5+.5*Math.sqrt(cell.health));
 const nodes=[];
 for(let z=0;z<4;z++)for(let y=0;y<4;y++)for(let x=0;x<4;x++)nodes.push({owner:index,source:cell.id,position:[x,y,z].map((v,k)=>center[k]+(v-1.5)*size*.22)});
 const edges=[];
 for(let i=0;i<64;i++)for(const step of [1,4,16])if((step===1&&i%4<3)||(step===4&&Math.floor(i/4)%4<3)||(step===16&&i<48))edges.push([i,i+step]);
 return {owner:index,source:cell.id,center,size,nodes,edges,wet:cell.wet,growth:cell.growth,alive:cell.alive};
}
export function passageState(travel,distance,size){
 if(travel<5.05)return 'cruise';
 if(distance>size*.8)return 'approach';
 if(distance>size*.48)return 'threshold';
 return 'interior';
}
