// Pure, bounded surfaces. The same functions place material attachments and
// generate geometry; no independent particle field or time-based animation.
export function laminaPoint(sheet,u,z){
  return [sheet.side*(sheet.x+.28*Math.sin(z*.48+sheet.phase)+.13*Math.cos(u*2.4+z*.2)),u,z];
}
export function relationPoint(u,v,s=0){
  return [u,1.45*Math.sin(u*.55+s)*Math.cos(v*.38),v];
}
export function spatialPose(kind,score){
  // Independent of playback history; keeps the existing Score's asynchronous peaks.
  return kind==='interior'?{squeeze:1-score.pressure*.19,unroll:score.notation,depth:1+(score.depth-.72)*.16}:
    kind==='relations'?{squeeze:1,unroll:score.notation,depth:.85+score.depth*.15}:
      {squeeze:1,unroll:0,depth:1};
}
