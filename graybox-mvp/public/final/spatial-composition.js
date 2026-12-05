import * as THREE from '../exhibition/vendor/three.module.js';
import {seeded} from './model.js';

// An authored depth hierarchy. Original generated geometry, not a Kulper image
// or a reconstruction of any reference project. Travel still uses one exponent.
export function createSpatialComposition(root,config,shared){
  const {mesh,plane,box,material,keepGeometry,canvasTexture,palette}=shared;
  const random=seeded(config.seed+701),range=(a,b)=>a+(b-a)*random();
  const group=role=>{const g=new THREE.Group();g.userData.role=role;root.add(g);return g;};
  const foreground=group('foreground'),drawing=group('drawing'),target=group('target');
  function cut(parent,outline,z,mat){
    const shape=new THREE.Shape();outline.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
    const geometry=keepGeometry(new THREE.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:false,steps:1}));
    return mesh(parent,geometry,mat,[0,0,z],[1,1,1]);
  }
  if(config.kind!=='extent'&&config.kind!=='ledger'){
    const side=config.field?(config.kind==='terrain'?1:-1):config.seed%2?-1:1;
    const narrow=config.kind==='structure',inky=config.kind==='crystal'||config.kind==='traces';
    const outline=(narrow?[[-4.8,-4.5],[-3.5,-3.8],[-2.7,-2.3],[-3.4,-1.8],[-2.9,.2],[-3.6,1.1],[-4.1,4.2],[-4.8,4.2]]:[[-4.8,-4.5],[-2.7,-3.6],[-2.2,-1.7],[-2.85,-.35],[-2.42,1.1],[-3.3,3.9],[-4.8,4.2]]).map(([x,y])=>[x*side,y]);
    const piece=cut(foreground,outline,2.7,inky?palette.dark:narrow?palette.paper:palette.stone);piece.rotation.z=config.field?.04:range(-.1,.1);
    cut(foreground,[[1.8,3.6],[3.2,2.2],[4.7,2.6],[4.7,4.5]],2.1,palette.paper);
    if(config.kind!=='structure'){
      const strand=new THREE.CatmullRomCurve3([new THREE.Vector3(-3.8,-3.2,3.3),new THREE.Vector3(-2.1,-.4,2.9),new THREE.Vector3(-2.3,2,2.4),new THREE.Vector3(-1.1,3.5,2)]);
      const ropeGeometry=keepGeometry(new THREE.TubeGeometry(strand,26,.009,4,false));mesh(foreground,ropeGeometry,material('#423c32'),[0,0,0],[side,1,1]);
    }
    // A close cut edge is tactile and cropped; it never repeats the middle's
    // complete architectural/landscape assembly in miniature.
    mesh(foreground,box,palette.oxide,[side*-2.6,-1.8,2.85],[.12,.48,.018],[0,0,side*.28]);
  }
  if(config.kind!=='ledger'){
    const c=document.createElement('canvas');c.width=1024;c.height=768;const ctx=c.getContext('2d');
    const quiet=config.kind==='extent',geometric=!!config.field||!!config.suprematist;
    // Broken contour fields, hatching and small figurative patches coexist.
    // These marks are new trial material; their numbers are artistic indices.
    ctx.lineWidth=1.1;ctx.strokeStyle='#626d6a88';
    for(let band=0;band<(quiet?4:geometric?8:23);band++){
      ctx.beginPath();const start=range(80,280),end=range(660,950),base=100+band*(quiet?120:23);
      for(let x=start;x<end;x+=8){const y=base+26*Math.sin(x*.012+band*.08)+14*Math.sin(x*.034+band*.3);x===start?ctx.moveTo(x,y):ctx.lineTo(x,y);}ctx.stroke();
    }
    if(!quiet){
      ctx.strokeStyle='#a2683e99';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(100,600);ctx.bezierCurveTo(260,280,570,660,910,130);ctx.stroke();
      ctx.strokeStyle='#3b4b4566';ctx.lineWidth=.7;
      for(let i=0;i<(geometric?22:110);i++){const x=range(140,860),y=range(130,640);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+range(6,25),y-range(7,28));ctx.stroke();}
      if(!geometric){
        for(let i=0;i<7;i++){const x=range(140,900),y=range(100,650);ctx.fillStyle=i%3?'#73796d66':'#a97645aa';ctx.fillRect(x,y,range(8,40),range(3,12));}
        ctx.font='15px monospace';ctx.fillStyle='#4c5c53aa';ctx.fillText(`s / ${config.exponent}     field / ${config.seed}`,130,682);
      }
    }
    const marks=material('#ffffff',canvasTexture(c),{transparent:true,depthWrite:false,opacity:quiet?.35:geometric?.32:.7});
    mesh(drawing,plane,marks,[.45,-.05,-4.2],[10.5,7.9,1],[.03,-.11,-.08]);
    // A foil fragment and an offset measure make the drawing occupy space.
    if(!quiet&&!config.field){mesh(drawing,plane,palette.celluloid,[2.3,-.8,-2.9],[.58,1.6,1],[.04,-.38,.29]);mesh(drawing,box,palette.dark,[-2.4,.8,-3.6],[.025,2.4,.03],[0,0,-.4]);}
  }
  if(config.kind!=='ledger'&&!config.square&&!config.field){
    // A coarse material witness replaces the repeated complete child scene
    // while far away. On approach it dissolves into that child's actual detail.
    const family=config.suprematist?.family;
    const outline=family==='balance'?[[-.55,-.55],[.55,-.55],[.55,.55],[-.55,.55]]:family==='diagonal'?[[-.35,-.9],[.05,-1],[.55,.85],[.15,.95]]:family==='dispersed'?[[-.7,-.6],[.75,-.45],[-.12,.8]]:[[-.95,-.65],[.6,-.9],[1,.1],[.45,.75],[-.75,.48]];
    cut(target,outline,-.35,palette.dark);
    mesh(target,plane,palette.paper,[.35,-.1,-.3],[.17,1.1,1],[0,0,.21]);
    mesh(target,plane,palette.oxide,[-.55,.53,-.28],[.5,.025,1],[0,0,-.2]);
  }
  return {foreground,drawing,target};
}
