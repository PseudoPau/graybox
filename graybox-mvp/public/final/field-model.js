import {seeded,smooth} from './model.js';

export function fieldBodyPose(body,relative){
  const amount=body.relation==='still'?0:smooth(.03,.85,relative*body.rate);
  return {position:body.position.map((v,i)=>v+body.offset[i]*amount),rotation:[...body.rotation]};
}
export function squarePresence(relative){return 1-smooth(.06,.6,relative);}
export function fieldSquareParts(relative){
  const hole=smooth(.04,.6,relative),edge=(1-hole)/2,offset=(1+hole)/4;
  return [{x:0,y:offset,w:1,h:edge},{x:0,y:-offset,w:1,h:edge},
    {x:-offset,y:0,w:edge,h:hole},{x:offset,y:0,w:edge,h:hole}];
}

// Details are local coordinates on existing hosts. No generated primary shape,
// host displacement, colour scheme or world-space layout enters this function.
export function fieldDetails(field,seed){
  const random=seeded(seed+707),records=[];
  for(let i=0;i<field.detail&&field.bodies.length;i++){
    const host=i%field.bodies.length,b=field.bodies[host],width=Math.min(.12,b.size[0]*.15),height=Math.min(b.size[1]*.15,.005+random()*.009);
    const x=(random()-.5)*(b.size[0]-width)*.96,y=(random()-.5)*(b.size[1]-height)*.96;
    records.push({host,position:[x,y,b.size[2]/2+.006],size:[width,height,.008],tone:i%4===0?'oxide':'seam'});
  }
  return records;
}
