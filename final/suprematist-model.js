import {seeded,smooth} from './model.js';

// New Graybox compositions informed by 34 Drawings; no plate numbers, tracing,
// or claim to recover Malevich's own generative method. Units are artistic.
export function suprematistRecords({family='diagonal',angle=-.42,economy=1,side=1},seed){
  const random=seeded(seed+3401920),range=(a,b)=>a+(b-a)*random(),records=[];
  const add=(shape,x,y,width,height,rotation=0,tone='ink',major=false)=>{
    records.push({shape,x:x*side,y,width,height,rotation:rotation*side,tone,major,
      depth:range(-1.15,.65),thickness:range(.035,.105),turn:range(-.12,.12)});
  };
  if(family==='balance'){
    add('rect',-1.45,1.25,.92,.92,.02,'ink',true);
    add('circle',1.65,-1.55,.8,.8,0,'ink',true);
    add('rect',1.45,1.05,1.9,.18,angle,'ink',true);
    add('rect',-1.65,-1.25,.16,1.1,-.28,'gray');
    add('rect',-1.65,-1.25,.75,.11,-.28,'ink');
  }else if(family==='dispersed'){
    add('rect',-1.65,1.2,1.9,.13,angle,'ink',true);
    add('wedge',1.55,-1.3,1.15,.95,-.18,'gray',true);
    add('rect',1.5,1.55,.45,.65,.16,'ink');
    add('rect',-1.4,-1.45,1.3,.055,-angle,'ink');
  }else{
    // The long diagonal and its short transverse companions share one axis.
    // A separate counterweight never becomes another miniature full assembly.
    add('rect',1.45,.35,.34,3.25,angle,'ink',true);
    add('rect',1.45,.35,1.7,.17,angle,'ink',true);
    add('rect',-1.45,-1.35,.76,.76,-.11,'ink',true);
    add('wedge',-1.6,1.4,.88,.62,.1,'gray');
    add('rect',1.5,-1.8,1.25,.055,-.2,'ink');
  }
  // Two local clusters, unequal in density. All small marks answer the main
  // direction or its perpendicular; bounded jitter cannot erase the relation.
  const count=Math.round(Math.max(.15,Math.min(1,economy))*13);
  for(let i=0;i<count;i++){
    const primary=i%4!==0,theta=angle+(primary?0:Math.PI/2),along=range(-1.1,1.1),across=range(.28,.65)*(i%2?1:-1);
    const cx=primary?1.55:-1.55,cy=primary?.45:-1.25;
    const x=cx+Math.sin(theta)*along+Math.cos(theta)*across,y=cy+Math.cos(theta)*along-Math.sin(theta)*across;
    add('rect',x,y,range(.035,.11),range(.22,.8),theta+range(-.035,.035),i%3?'ink':'gray');
  }
  // Reserve the central next-scale witness using oriented rectangular bounds.
  // The margin also accommodates the bounded turn during unfolding.
  return records.filter(r=>{
    const c=Math.cos(r.rotation),s=Math.sin(r.rotation);
    const x=Math.abs(c*r.x+s*r.y),y=Math.abs(-s*r.x+c*r.y);
    return Math.hypot(Math.max(0,x-r.width/2),Math.max(0,y-r.height/2))>.5;
  });
}

export function suprematistPose(record,relative){
  const open=smooth(.05,.8,relative),depth=record.depth*(.35+.65*open);
  return {x:record.x*(1+.12*open),y:record.y*(1+.12*open),z:depth,
    rotation:record.rotation+record.turn*open,tilt:record.turn*open*2};
}
