import {Vector3,CatmullRomCurve3} from '../exhibition/vendor/three.module.js';

// A disposable, guided spatial passage through the existing field's gaps.
// It adds no scenery, world entities, chronology or recognition-layer claims.
export function makeFlight(pose,grid=false){
 const start=new Vector3(...pose.position),forward=new Vector3(...pose.target).sub(start).normalize();
 const route=grid?[[4.8,3.4,7.5],[.56,0,5.8],[.56,0,4.1],...[2.8,1.68,.56,-.56,-1.68,-2.8,-4.1].map(z=>[.56,0,z]),[2.8,1.8,-6.5],[7,4,-5],[8,5,2],[8,5,11],[5,3,7]]:
 [[2.5,2.5,7],[0,1,4],[0,1,0],[0,1,-5],[0,1,-10],[0,1,-14],[0,1,-19],[0,1,-25],[0,1,-31],[0,3,-38],[7,6,-38],[10,7,-30],[6,5,-23]];
 const points=[start,start.clone().addScaledVector(forward,1.2),...route.map(p=>new Vector3(...p))];
 const curve=new CatmullRomCurve3(points,false,'centripetal');curve.arcLengthDivisions=1600;curve.updateArcLengths();
 const length=curve.getLength();let distance=0,speed=0;
 function sample(d){if(d<0)return start.clone().addScaledVector(forward,d);return curve.getPointAt(Math.min(1,d/length));}
 function step(dt,direction){
  const desired=direction*(grid?2.6:4.2),acceleration=direction?3.5:5,change=Math.max(-acceleration*dt,Math.min(acceleration*dt,desired-speed));speed+=change;
  distance=Math.max(-20,Math.min(length,distance+speed*dt));if(distance===length||distance===-20)speed=0;
  const position=sample(distance),ahead=sample(distance+.45).sub(sample(Math.min(distance,length-.01))).normalize(),blend=Math.min(1,Math.abs(distance)/2),heading=forward.clone().lerp(ahead,blend).normalize();
  return {position:position.toArray(),target:position.clone().addScaledVector(heading,2.5).toArray()};
 }
 return {step,stop:()=>{speed=0;},stats:()=>({distance,speed,length})};
}
