import {space,sectionPoint,projectionOrigin,leafPoint,material} from './material-model.js';
import {basins,basinPoint,bearingCorner,spineLevels,generatedPoint,ruleDepths,narrative,archiveCurve,ruleText} from './world-model.js';
export function extendWorld({THREE,scene,mesh,line,box,materials,geometries,palette}){
 const {chalk,olive,cut,deep,stone,graphite,pencil,ochre,pale}=palette,readables=[],textures=[];let disposed=false;
 // C: the actual B bearing face is level zero of each continuous folded spine.
 // Its four corners, thickness and direction are inherited, not a second bay.
 const selected=[0,1,2,3,4,5,6];
 for(const index of selected){
  for(let level=0;level<spineLevels.length-1;level++)for(const edge of [0,1])for(const [lo,hi] of (index===0||index===1||index===4||index===5?[[0,.08],[.89,1]]:[[0,1]])){
   mesh(18,4,(a,b)=>{const v=lo+(hi-lo)*b,p=bearingCorner(index,level,edge,v),q=bearingCorner(index,level+1,edge,v);return p.map((x,i)=>x+(q[i]-x)*a);},index%3?stone:olive);
   for(const v of [lo,hi])line(Array.from({length:25},(_,j)=>{const p=bearingCorner(index,level,edge,v),q=bearingCorner(index,level+1,edge,v);return p.map((x,i)=>x+(q[i]-x)*j/24);}),pencil);
  }
  for(let level=1;level<spineLevels.length;level++){
   const b=space.bearings[index],s=spineLevels[level];
   for(const edge of [0,1])line([bearingCorner(index,level,edge,0),bearingCorner(index,level,edge,1)],graphite);
  }
 }
 // Partial suspended floors and oblique diaphragms span real bearing ends.
 // Their narrowed attachment ends leave unequal openings, not repeated portals.
 for(let level=1;level<4;level++)for(const [left,right,side] of [[0,5,0],[2,1,1],[3,4,0]]){
  const a=bearingCorner(left,level,side,.72),b=bearingCorner(right,level,1-side,.26),width=spineLevels[level].scale*(left===3?4:2.5);
  mesh(28,10,(q,u)=>a.map((x,i)=>x+(b[i]-x)*q+(i===2?(u-.5)*width*4*q*(1-q):i===1?-.08*width*4*q*(1-q):0)),left===3?chalk:cut);
  line([a,b],graphite);
 }
 // A: unequal multi-center folded territories. B/C is one constituent at their
 // joined neck; all secondary traces are actual terrace sections/attachments.
 for(let k=0;k<basins.length;k++){
  const b=basins[k];
  for(let l=0;l<b.layers;l++){
   mesh(28,36,(u,v)=>basinPoint(k,l,u,v),l===0?olive:l===1?chalk:cut);
   for(const v of [.04,.18,.32,.51,.69,.84,.97])line(Array.from({length:65},(_,i)=>basinPoint(k,l,i/64,v)),l? pale:graphite);
   for(const u of [.08,.38,.73,.95])line(Array.from({length:65},(_,i)=>basinPoint(k,l,u,i/64)),pencil);
  }
  const root=bearingCorner(selected[k],3,.5,.5),target=basinPoint(k,0,k===1?.08:.92,.51);
  mesh(30,5,(u,v)=>{const q=u*u*(3-2*u);return root.map((x,i)=>x+(target[i]-x)*q+(i===1?(v-.5)*(80+u*380):0));},stone);
  line([root,target],graphite);
 }
 // F: first projection depth exactly equals E's third measured plane. Deeper
 // strips use the identical projection function and source samples. No new E.
 for(let k=0;k<3;k++)for(let d=0;d<ruleDepths.length;d++){
  const depth=ruleDepths[d];line(Array.from({length:181},(_,i)=>generatedPoint(k,i/180,depth)),k===1?ochre:graphite);
  if(d>0)for(const [lo,hi] of [[.14,.18],[.57,.60],[.81,.83]])mesh(12,28,(q,u)=>{const v=lo+(hi-lo)*u,a=generatedPoint(k,v,ruleDepths[d-1]),b=generatedPoint(k,v,depth);return a.map((x,i)=>x+(b[i]-x)*q);},(k+d)%2?chalk:olive);
  for(const u of [.17,.34,.57,.82]){
   const source=generatedPoint(k,u,ruleDepths[Math.max(0,d-1)]),p=generatedPoint(k,u,depth);if(d)line([source,p],pencil);
   const r=(.010+Math.abs(depth)*.001);line([[p[0]-r,p[1],p[2]],[p[0]+r,p[1],p[2]]],ochre);
  }
 }
 function ink(text,curve,height,color='#355347'){
  const c=document.createElement('canvas');c.width=2048;c.height=128;const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.font='52px system-ui, sans-serif';ctx.fillStyle=color;ctx.textBaseline='middle';ctx.fillText(text,15,64,2018);
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(4,THREE.MathUtils.ceilPowerOfTwo(2));textures.push(texture);
  const m=new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide,depthWrite:false});materials.push(m);
  const o=mesh(72,1,(q,v)=>{const p=curve(q);return [p[0],p[1]+(v-.5)*height,p[2]+.008];},m);return o;
 }
 for(let k=0;k<3;k++){
  const depth=ruleDepths[k+1],h=.16+Math.abs(depth)*.012,rows=ruleText(k,depth);
  rows.forEach((text,row)=>ink(text,q=>{const p=generatedPoint(k,.27+.35*q,depth);return [p[0],p[1]-(row+1)*h*.75,p[2]];},h,'#385749'));
  const a=generatedPoint(k,.34,depth);line([a,[a[0],a[1]-h*3.8,a[2]]],ochre);
 }
 // An actual regenerated laminate accompanies its function in F. The same
 // layer/x/q data creates B's peeled corner; this is a result, not a symbol.
 const regenerateOrigin=generatedPoint(1,.34,-53),scale=7;
 for(let l=3;l>=0;l--)mesh(48,40,(u,q)=>{const p=leafPoint(l,material.leaf.left+(material.leaf.right-material.leaf.left)*u,q);return [regenerateOrigin[0]+4+p[0]*scale,regenerateOrigin[1]-3+p[2]*scale,regenerateOrigin[2]-p[1]*scale];},l===0?deep:l===1?olive:cut);
 ink('leafPoint(layer,x,q) · 与 B 同一生成器',q=>[regenerateOrigin[0]+1.5+q*7,regenerateOrigin[1]-4,regenerateOrigin[2]],.35);
 // A creation narrative, within F. Images are raw archival bytes textured onto
 // three unequal attached surfaces; not a wall/menu/graph or literal book.
 narrative.forEach((n,index)=>{
  const imageMaterial=new THREE.MeshBasicMaterial({color:0xf0ebd9,side:THREE.DoubleSide});materials.push(imageMaterial);
  const h=n.width/n.aspect,o=mesh(48,20,(q,v)=>{const p=archiveCurve(index,q);const trim=1-.25*(2*q-1)**2;return [p[0],p[1]+(v-.5)*h*trim,p[2]+h*.09*4*v*(1-v)];},imageMaterial,index===2?((q,v)=>v<.28||(v>.43&&v<.65)||v>.80):null);o.userData.record=index;readables.push(o);
  new THREE.TextureLoader().load(n.image,source=>{
   if(disposed){source.dispose();return;}
   const c=document.createElement('canvas'),im=source.image,ratio=Math.min(1,1024/Math.max(im.width,im.height));c.width=Math.round(im.width*ratio);c.height=Math.round(im.height*ratio);c.getContext('2d').drawImage(im,0,0,c.width,c.height);source.dispose();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);imageMaterial.map=t;imageMaterial.color.set(0xffffff);imageMaterial.needsUpdate=true;
  });
  const bottom=q=>{const p=archiveCurve(index,q);return [p[0],p[1]-h*.62,p[2]];};
  ink(n.title,q=>{const p=bottom(q);return [p[0],p[1]+h*1.26,p[2]];},n.width*.075);
  ink(n.caption,bottom,n.width*.047,'#8b674b');
  ink(n.body,q=>{const p=bottom(q);return [p[0],p[1]-h*.17,p[2]];},n.width*.065);
  ink(n.kind+' · 点击材料阅读原件',q=>{const p=bottom(q);return [p[0],p[1]-h*.31,p[2]];},n.width*.041,'#6d7b69');
  for(const q of [0,1]){const a=archiveCurve(index,q),b=generatedPoint(n.k,n.u+(q-.5)*.14,n.depth);line([a,b],graphite);}
  if(index){const a=archiveCurve(index-1,1),b=archiveCurve(index,0);line([a,b],pencil);}
 });
 return {readables,textures,dispose(){disposed=true;textures.forEach(t=>t.dispose());}};
}
