// Input changes the existing exponent only. S00 is a paper prelude, not a camera path.
export function createNavigation({min=-6,max=6,speed=4/42,preludeDistance=.25}={}) {
  let wheel=0, velocity=0, intro=0;
  return {
    impulse(delta, mode=0, height=800) {
      const pixels=delta*(mode===1?16:mode===2?height:1);
      if (!Number.isFinite(pixels)) return;
      const next=Math.sign(pixels)*Math.min(1,Math.abs(pixels)/160);
      // A deliberate reversal cancels the old impulse immediately.
      wheel=Math.sign(next)!==Math.sign(wheel)?next:Math.max(-1,Math.min(1,wheel+next));
    },
    stop(){wheel=0;velocity=0;},
    seek(){wheel=0;velocity=0;intro=1;},
    step(position, keyDirection, dt) {
      dt=Math.max(0,Math.min(.05,dt));
      const intent=keyDirection || wheel;
      const limit=position < -5.67 ? speed*.65 : speed;
      const target=intent*limit;
      if (velocity*target<0) velocity=0;
      velocity+=(target-velocity)*(1-Math.exp(-dt/ .085));
      wheel*=Math.exp(-dt/ .16);
      if(Math.abs(wheel)<.005)wheel=0;
      if(!intent&&Math.abs(velocity)<.0001)velocity=0;
      let travel=velocity*dt;
      if(position<=min+1e-7 && ((intro<1&&travel>0)||(intro>0&&travel<0))) {
        const old=intro;intro=Math.max(0,Math.min(1,intro+travel/preludeDistance));
        travel-=(intro-old)*preludeDistance;
      }
      const next=Math.max(min,Math.min(max,position+travel));
      if(next===max&&velocity>0 || next===min&&intro===0&&velocity<0)velocity=0;
      return {position:next,velocity,introProgress:intro,active:intro<1&&next===min};
    },
    snapshot(){return {velocity,introProgress:intro,wheel};}
  };
}
