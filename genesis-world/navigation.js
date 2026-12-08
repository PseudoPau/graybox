const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function dollyPose(pose,amount,anchor){
 const delta=pose.position.map((v,k)=>v-anchor.point[k]),distance=Math.hypot(...delta),minimum=Math.max(.00001,anchor.radius*3),next=clamp(distance*Math.exp(-amount),minimum,500);
 if(distance<1e-10)return structuredClone(pose);
 const position=anchor.point.map((v,k)=>v+delta[k]*next/distance),translation=position.map((v,k)=>v-pose.position[k]);
 return {...pose,position,target:pose.target.map((v,k)=>v+translation[k])};
}
export function translatePose(pose,distance,ray=null){
 const vector=ray??pose.target.map((v,k)=>v-pose.position[k]),length=Math.hypot(...vector)||1,delta=vector.map(v=>v/length*distance);
 return {...pose,position:pose.position.map((v,k)=>v+delta[k]),target:pose.target.map((v,k)=>v+delta[k])};
}
export function makeNavigation(){
 let pending=0,anchor=null,velocity=0,distance=0,freeRay=null;
 return {
  zoom(amount,nextAnchor,ray){if(!Number.isFinite(amount))return;velocity=0;pending=clamp(pending+amount,-8,8);anchor=nextAnchor?structuredClone(nextAnchor):null;freeRay=ray?[...ray]:null;},
  step(pose,dt,direction,unit){
   dt=clamp(dt,0,.05);unit=clamp(unit,.00001,30);let result=pose;
   const desired=direction*1.6,change=clamp(desired-velocity,-dt*4,dt*4);velocity+=change;
   if(Math.abs(velocity)>.0001){const move=velocity*dt*unit;result=translatePose(result,move);distance+=move;}
   if(Math.abs(pending)>.00001){const used=clamp(pending*(1-Math.exp(-dt/.075)),-.12,.12);pending-=used;const previous=result.position;
    result=anchor?dollyPose(result,used,anchor):translatePose(result,used*unit,freeRay);distance+=Math.hypot(...result.position.map((v,k)=>v-previous[k]))*Math.sign(used);
   }else pending=0;
   return result;
  },
  stop(){velocity=0;pending=0;},
  stats:()=>({speed:velocity,distance,pending,anchor:anchor?{root:anchor.root,path:anchor.path,point:anchor.point,radius:anchor.radius}:null})
 };
}
