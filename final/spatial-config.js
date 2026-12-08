// Iteration 09: authored spatial sections, not a generator selecting a composition.
export const SPATIAL_SCENES=[
  {exponent:0,title:'断崖与悬置场地 / The inhabited distance',spatial:'site',seed:106,fibers:0,grains:0,strands:0,
    masses:[
      {p:[-5.1,.8,4.3],s:[2.4,12,5],r:[0,.22,-.12],color:'#454e4c'},
      {p:[7.8,2.3,-18],s:[3.8,21,7],r:[0,-.2,.13],color:'#bdc4bb'},
      {p:[-9,4.2,-28],s:[18,.7,5],r:[0,.14,.05],color:'#869b9a'},
      {p:[-10,-5,-34],s:[6,18,4],r:[0,.14,.05],color:'#849796'},
      {p:[5.5,-.9,-6],s:[8,.24,2.7],r:[0,-.26,.15],color:'#ded5b8'},
      {p:[-1.6,-2.1,1],s:[6.2,.18,13],r:[0,.06,-.035],color:'#9eaa9e'},
      {p:[-2,2,-2],s:[.12,5,.25],r:[0,0,-.3],color:'#923f2c'},
    ]},
  {exponent:-.85,title:'膜与纤维的内部 / Between membranes',spatial:'interior',seed:23,fibers:0,grains:0,strands:0,
    // Laminae run past the eye (z=8.4). No closed object silhouette is supplied.
    sheets:[{side:-1,x:1.5,phase:.2,color:'#a99972'},
      {side:1,x:1.8,phase:2,color:'#574939'},
      {side:-1,x:2.5,phase:1.1,color:'#e6d7ae'},
      {side:1,x:3.1,phase:3.1,color:'#c6a86f'}]},
  {exponent:-2.2,title:'关系的拓扑 / A space written by relations',spatial:'relations',seed:37,fibers:0,grains:0,strands:0},
];
export function spatialSpeed(pace){return pace==='12'?2.75/12:pace==='20'?2.75/20:.42;}
