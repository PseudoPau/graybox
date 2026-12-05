import {SLICE} from './config.js';
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
export function seeded(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
export function createNavigation(){return {exponent:0,velocity:0,yaw:0,pitch:0};}
// Exact exponential integration makes travel independent of display frame rate.
export function advance(state,input,dt,reduced=false){
  dt=clamp(dt,0,.05);
  const speed=reduced?SLICE.reducedSpeed:SLICE.speed;
  const target=clamp(input,-1,1)*speed;
  const rate=input?(state.velocity*target<0?18:8):SLICE.releaseRate;
  const decay=Math.exp(-rate*dt),previous=state.velocity;
  state.velocity=target+(previous-target)*decay;
  state.exponent+=(target*dt+(previous-target)*(1-decay)/rate);
  state.exponent=clamp(state.exponent,SLICE.min,SLICE.max);
  if((state.exponent===SLICE.min&&state.velocity<0)||(state.exponent===SLICE.max&&state.velocity>0)||Math.abs(state.velocity)<.00015)state.velocity=0;
  return state;
}
export function look(state,x,y,dt){
  const t=1-Math.exp(-10*dt);
  state.yaw+=(clamp(x,-1,1)*.065-state.yaw)*t;
  state.pitch+=(clamp(y,-1,1)*.045-state.pitch)*t;
}
export function stop(state){state.velocity=0;}
export function observationPose(state,reduced=false){
  const factor=reduced?.6:1;
  return {x:clamp(state.yaw/.065,-1,1)*.28*factor,y:-clamp(state.pitch/.045,-1,1)*.18*factor,z:8.4};
}
export function layerTransform(anchor,exponent){
  const relative=anchor-exponent;
  const opacity=smooth(-3.25,-2.7,relative)*(1-smooth(1.15,1.6,relative));
  return {scale:10**relative,visible:opacity>0,opacity,decomposition:smooth(.15,1.35,relative)};
}
export function compositionWeights(relative){
  const detail=smooth(-1.1,-.45,relative);
  return {midground:detail*(1-smooth(.2,.75,relative)),
    foreground:smooth(-.55,-.05,relative),drawing:detail*(1-smooth(.35,.9,relative)),target:1-detail};
}
export function fiberRecords(seed,count=180){
  const random=seeded(seed);
  return Array.from({length:count},()=>{
    const angle=random()*Math.PI*2,radius=.54+random()**.65*3.8;
    return {x:Math.cos(angle)*radius,y:Math.sin(angle)*radius,z:-1.7+random()*3.2,angle:angle+.4+random()*.7,length:.3+random()*1.4,width:.009+random()*.028,tint:random()};
  });
}

// A closed silhouette at entry; the same finite set of tiles opens as we
// approach. No time, randomness or visit history enters the deformation.
export function squareRecords(seed,count=12){
  const random=seeded(seed),rectangles=[{x:0,y:0,width:3,height:3}];
  while(rectangles.length<count){
    let largest=0;
    for(let i=1;i<rectangles.length;i++)if(rectangles[i].width*rectangles[i].height>rectangles[largest].width*rectangles[largest].height)largest=i;
    const r=rectangles.splice(largest,1)[0],cut=.33+random()*.34;
    if(r.width>=r.height){
      const a=r.width*cut,b=r.width-a;
      rectangles.push({...r,x:r.x-b/2,width:a},{...r,x:r.x+a/2,width:b});
    }else{
      const a=r.height*cut,b=r.height-a;
      rectangles.push({...r,y:r.y-b/2,height:a},{...r,y:r.y+a/2,height:b});
    }
  }
  return rectangles.map(r=>({...r,depth:(random()-.5)*.25,turn:(random()-.5)*.18}));
}
export function squarePose(record,exponent,registration=null){
  const opening=smooth(.08,.82,-exponent),r=Math.hypot(record.x,record.y);
  if(registration){
    // Perspective registration: separate physical fronts form one square only
    // from the entry viewpoint. Travel/observation exposes their real depth.
    // Outside, the fronts gather into one plane; approaching unfolds depth.
    // Keep the outer square legible instead of a small pile of fragments.
    const z=record.depth/.125*registration.depth*(1-smooth(0,registration.unfoldAt,exponent));
    const factor=(registration.cameraZ-z)/registration.cameraZ;
    return {x:(record.x+record.x/r*registration.opening*opening)*factor,
      y:(record.y+record.y/r*registration.opening*opening)*factor,
      z:z-registration.thickness/2,rotation:record.turn*opening,
      width:record.width*factor,height:record.height*factor,opening,thickness:registration.thickness};
  }
  return {x:record.x+record.x/r*.78*opening,y:record.y+record.y/r*.78*opening,
    z:record.depth*opening,rotation:record.turn*opening,width:record.width,height:record.height,opening};
}
