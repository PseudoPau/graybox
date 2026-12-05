// Authored score for one three-fragment test interval. Pure functions of scale,
// not a clock/timeline: every pressure and release can be stopped or reversed.
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
export function scoreCurve(knots,s){
  if(s<=knots[0][0])return knots[0][1];
  for(let i=1;i<knots.length;i++)if(s<=knots[i][0]){const [x,a]=knots[i-1],[y,b]=knots[i];return a+(b-a)*ease((s-x)/(y-x));}
  return knots.at(-1)[1];
}
const bump=(s,a,b)=>{const t=clamp((s-a)/(b-a));return 16*t*t*(1-t)*(1-t);};
const bumpRate=(s,a,b)=>{const t=clamp((s-a)/(b-a));return 32*t*(1-t)*(1-2*t)/(b-a);};
export const EXPERIENCE_SCORE=Object.freeze({
  pressure:[[0,0],[.18,.1],[.34,1],[.72,0],[1.15,.05],[1.48,.62],[1.94,0],[2.2,0]],
  light:[[0,1.24],[.22,1.2],[.5,.84],[.85,1.12],[1.35,1.0],[1.86,1.45],[2.2,1.3]],
  fov:[[0,46],[.18,45],[.4,38],[.82,42],[1.35,41],[1.92,49],[2.2,47]],
  depth:[[0,1.25],[.24,1],[.43,.48],[.85,.72],[1.4,.6],[1.82,1.65],[2.2,1.5]],
  notation:[[0,0],[1.25,0],[1.62,.24],[1.94,1],[2.2,1]],
  skin:[[0,1],[1.42,1],[1.8,.24],[2.2,.15]],
});
export function experienceAt(exponent,reduced=false){
  const s=-exponent,value=Object.fromEntries(Object.entries(EXPERIENCE_SCORE).map(([key,knots])=>[key,scoreCurve(knots,s)]));
  // A small monotone visual displacement makes gathering slower and release
  // faster under constant input, without changing or queuing navigation input.
  const visualS=s-(reduced?.025:.065)*bump(s,.16,.7)-(reduced?.04:.11)*bump(s,1.1,2.04);
  const event=s<.12?'cruise':s<.82?'aperture':s<1.12?'compressed-cruise':s<2.12?'inscription':'released-cruise';
  const phases=event==='aperture'?[[.22,'approach'],[.37,'gather'],[.5,'cross'],[.67,'release'],[.82,'reorient']]:[[1.3,'approach'],[1.53,'gather'],[1.7,'cross'],[1.94,'release'],[2.12,'reorient']];
  let phase='cruise';if(event==='aperture'||event==='inscription')phase=phases.find(([end])=>s<=end)?.[1]??'reorient';
  return {...value,s,visualExponent:visualS===0?0:-visualS,visualRate:1-(reduced?.025:.065)*bumpRate(s,.16,.7)-(reduced?.04:.11)*bumpRate(s,1.1,2.04),event,phase,parallax:1-value.pressure*.55,
    clearX:1-value.pressure*.24,clearY:1-value.pressure*.16,
    backgroundMix:scoreCurve([[0,0],[.85,.35],[1.4,.5],[1.94,1]],s)};
}
export function scoredLayer(anchor,score){
  const s=score.s;
  if(anchor===0)return {opacity:1-ease((s-.32)/.5),squarePhase:scoreCurve([[0,0],[.2,.06],[.49,.53],[.74,.7]],s),notation:0,contour:0,skin:1};
  if(anchor===-.85)return {opacity:ease((s-.18)/.39)*(1-ease((s-1.58)/.5)),squarePhase:scoreCurve([[0,-1],[.85,0],[1.35,.06],[1.83,.65]],s),notation:score.notation*.2,contour:scoreCurve([[1.32,0],[1.75,1]],s),skin:scoreCurve([[1.35,1],[1.78,.14],[2.02,.02]],s),coreZ:1.35*(1-ease((s-1.18)/.44))};
  return {opacity:ease((s-1.24)/.64),squarePhase:0,notation:score.notation,contour:score.notation,skin:score.skin};
}
