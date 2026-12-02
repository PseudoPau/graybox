// Disposable local reaction study: simple actions, seeded consequences, bounded substrate.
export function random(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;}
export function createEcology(fixture,seed){
  const s={schema:1,seed:seed>>>0,rng:seed>>>0,tick:0,seq:0,events:[],actions:[],cells:[]};
  s.cells=fixture.cells.map(p=>{
    const r=random(s),edge=Math.abs(p.home[0])+Math.abs(p.home[1])+Math.abs(p.home[2]);
    return {id:p.id,kind:r<.58?0:r<.8?1:r<.96?2:3,health:.65+random(s)*.35,wet:r>.8?.5:random(s)*.08,alive:edge<4.5||random(s)>.35,parent:null};
  });return s;
}
export function neighbors(fixture,index){const p=fixture.cells[index].home;return fixture.cells.map((c,i)=>({i,d:c.home.reduce((n,v,k)=>n+Math.abs(v-p[k]),0)})).filter(c=>c.d===1).map(c=>c.i);}
function record(s,kind,id,from=null){s.events.push({seq:++s.seq,tick:s.tick,kind,id,from});s.events=s.events.slice(-80);}
export function intervene(s,fixture,index,tool){
  if(!Number.isInteger(index)||index<0||index>=s.cells.length||!['touch','wet','seed'].includes(tool))throw Error('Invalid intervention');
  const cell=s.cells[index],near=neighbors(fixture,index);
  if(!cell.alive)return;
  if(tool==='touch'){cell.health=Math.max(0,cell.health-.11);for(const i of near)s.cells[i].health=Math.max(.01,s.cells[i].health-.008);}
  if(tool==='wet'){cell.wet=1;for(const i of near)s.cells[i].wet=Math.min(1,s.cells[i].wet+.2);}
  if(tool==='seed'){
    cell.kind=3;cell.wet=Math.max(.65,cell.wet);cell.health=Math.max(.25,cell.health);cell.parent='visitor';
    const empty=near.filter(i=>!s.cells[i].alive);
    if(empty.length){const i=empty[Math.floor(random(s)*empty.length)];Object.assign(s.cells[i],{alive:true,kind:3,health:.16,wet:.7,parent:cell.id});record(s,'sprout',s.cells[i].id,cell.id);}
  }
  s.actions.push({tick:s.tick,index,tool});s.actions=s.actions.slice(-512);record(s,tool,cell.id);
}
export function evolve(s,fixture){
  s.tick++;
  const old=s.cells.map(c=>({...c}));
  for(let i=0;i<s.cells.length;i++){
    const cell=s.cells[i],prior=old[i],near=neighbors(fixture,i);
    if(!prior.alive)continue;
    const neighborWet=near.reduce((n,j)=>n+old[j].wet,0)/Math.max(near.length,1);
    cell.wet=Math.max(0,prior.wet*.978+(neighborWet-prior.wet)*.12);
    if(cell.kind===2)cell.wet=Math.max(cell.wet,prior.wet*.996);
    if(cell.kind===0&&cell.wet>.25)cell.health-=cell.wet*.004;
    if(cell.kind===1&&cell.wet>.15)cell.health-=cell.wet*.001;
    if(cell.kind===3){
      cell.health=Math.min(1,cell.health+(cell.wet>.12?.018*cell.wet:-.0008));
      if(cell.wet>.15&&random(s)<.025){
        const empty=near.filter(j=>!old[j].alive&&!s.cells[j].alive);
        if(empty.length){const j=empty[Math.floor(random(s)*empty.length)];Object.assign(s.cells[j],{alive:true,kind:3,health:.1,wet:cell.wet*.8,parent:cell.id});cell.wet*=.7;record(s,'sprout',s.cells[j].id,cell.id);}
      }
    }
    if(cell.health<=.035){cell.alive=false;cell.health=0;record(s,'fracture',cell.id);}
  }
  return s;
}
export function ecologyMatter(fixture,s){return fixture.cells.map((p,i)=>({id:p.id,x:p.home[0]*1.12,y:p.home[1]*1.12,z:p.home[2]*1.12,rank:p.rank,material:s.cells[i].kind,alive:s.cells[i].alive,health:s.cells[i].health,wet:s.cells[i].wet}));}
