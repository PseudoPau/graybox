// Vertices traced in reference image coordinates, origin at upper left.
// The same outline drives the mesh, picking and the provenance view.
const grove={
 'A-006':{file:'jungle',w:304,h:330,x:-1.34,z:-12.52,height:2.62,
 outline:[[232,151],[238,158],[236,167],[246,160],[246,172],[238,178],[251,181],[245,190],[236,189],[254,201],[241,202],[253,217],[245,215],[251,230],[239,226],[232,215],[227,229],[219,221],[221,212],[210,210],[219,201],[215,191],[224,189],[215,180],[227,179],[217,166],[227,168],[226,158]],
 base:[[232,250],[211,238],[200,228],[181,210],[167,193],[175,220],[199,248],[213,264],[179,252],[151,254],[174,269],[213,275],[185,296],[178,319],[216,302],[234,278],[241,306],[263,327],[260,294],[245,273],[277,288],[284,282],[268,273],[246,268],[259,241],[276,217],[267,214],[251,229],[241,258],[238,201],[231,198]]},
 'A-007':{file:'wheat',w:400,h:316,x:1.46,z:-16.45,height:3.84,
 outline:[[336,13],[342,24],[349,20],[347,38],[352,56],[349,63],[355,88],[352,93],[358,108],[360,125],[366,130],[364,144],[372,166],[367,189],[362,200],[348,197],[338,177],[329,187],[324,211],[306,220],[286,214],[282,190],[289,164],[291,174],[301,150],[302,139],[309,148],[316,115],[321,140],[326,100],[334,78],[330,73],[336,57],[332,50],[338,36]],
 base:[[282,205],[300,192],[316,196],[330,186],[346,193],[373,202],[383,184],[393,187],[393,229],[305,233],[285,225]]},
 'A-008':{file:'oak',w:400,h:308,x:-1.85,z:-20.6,height:3.76,
 outline:[[196,70],[205,87],[211,81],[205,99],[219,91],[204,111],[199,129],[216,123],[210,105],[226,109],[249,115],[242,126],[225,129],[249,141],[271,147],[259,156],[265,166],[240,161],[229,178],[208,157],[216,181],[257,196],[240,201],[275,214],[254,223],[264,232],[244,227],[250,242],[223,238],[227,261],[200,261],[202,231],[173,239],[152,236],[184,221],[151,213],[162,200],[182,194],[168,167],[184,155],[193,161],[189,146],[177,140],[191,133],[184,122],[160,124],[157,110],[175,108],[189,117],[193,105],[183,97],[195,96],[189,84],[198,90]]}
}
function specimen(item,cut){
 const holder=new T.Group(),image=art(item),map=new T.Texture(image)
 image.onload=()=>map.needsUpdate=true;if(image.complete)map.needsUpdate=true
 map.colorSpace=T.SRGBColorSpace
 const outlines=[cut.outline,cut.base].filter(Boolean)
 const all=outlines.flat(),xs=all.map(p=>p[0]),ys=all.map(p=>p[1])
 const bottom=Math.max(...ys),top=Math.min(...ys),mid=(Math.max(...xs)+Math.min(...xs))/2
 const scale=cut.height/(bottom-top)
 const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false})
 // Keep the fine negative spaces of the oak against its original sky.
 if(cut.file!=='jungle')mat.onBeforeCompile=shader=>{
   const mask=cut.file==='oak'?
   'float lightness=dot(diffuseColor.rgb,vec3(.3,.58,.12));if(lightness>mix(.045,.125,smoothstep(.34,.59,vMapUv.y)) && vMapUv.y>.23)discard;':
   'if(vMapUv.y>.39 && (diffuseColor.b>.18||diffuseColor.r>.18))discard;'
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+mask)
 }
 mat.customProgramCacheKey=()=>cut.file
 for(const outline of outlines){
   const pts=outline.map(([x,y])=>new T.Vector2((x-mid)*scale,(bottom-y)*scale))
   const geom=new T.ShapeGeometry(new T.Shape(pts)),v=geom.attributes.position,uv=geom.attributes.uv
   for(let j=0;j<v.count;j++)uv.setXY(j,(mid+v.getX(j)/scale)/cut.w,1-(bottom-v.getY(j)/scale)/cut.h)
   const branch=new T.Mesh(geom,mat);branch.position.z=holder.children.length*.018;holder.add(branch)
 }
 return {holder,x:cut.x,y:-1.72,z:cut.z,cut,pitch:0,roll:0,instance:{dispose(){holder.children.forEach(o=>o.geometry.dispose());map.dispose();mat.dispose()}}}
}
const pickRay=new T.Raycaster()
function wind(o,button){
 const {holder,cut}=o
 holder.visible=holder.visible&&pos>1.01&&pos<2.15
 if(!holder.visible)return
 const near=1-smooth((cam.position.z-cut.z-1)/10)
 const lean=(button.hot?.075:0)+near*.08
 o.bend=(o.bend||0)*.9+lean*.1
 holder.rotation.z=.032*sin(clock*1.23+cut.z)+Math.sign(cut.x)*o.bend
 holder.rotation.y=.11*sin(clock*.86+cut.z)
 holder.children.forEach((b,i)=>{b.rotation.z=.012*sin(clock*1.91+i*3+cut.z)})
 holder.updateMatrixWorld(true)
 const box=new T.Box3().setFromObject(holder,true)
 if(box.max.z>cam.position.z-.18)return
 const points=[]
 for(const b of holder.children){
   const v=b.geometry.attributes.position
   for(let j=0;j<v.count;j++)points.push(new T.Vector3().fromBufferAttribute(v,j).applyMatrix4(b.matrixWorld).project(cam))
 }
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y)
 const l=Math.min(...xs),r=Math.max(...xs),u=Math.max(...ys),d=Math.min(...ys)
 if(r< -1||l>1||u< -1||d>1)return
 button.hidden=false
 Object.assign(button.style,{left:(1+l)*innerWidth/2+'px',top:(1-u)*innerHeight/2+'px',width:(r-l)*innerWidth/2+'px',height:(u-d)*innerHeight/2+'px'})
}
function touches(o,e){
 if(!o.cut||!e?.detail)return true
 pickRay.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},cam)
 return pickRay.intersectObject(o.holder,true).length>0
}
function provenance(cut,img){
 const wrap=document.createElement('div'),button=document.createElement('button')
 wrap.style.cssText='position:relative;width:100%;max-width:440px;margin:0 auto 16px'
 img.style.cssText='width:100%;display:block;max-width:none'
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 '+cut.w+' '+cut.h)
 svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
 for(const outline of [cut.outline,cut.base].filter(Boolean)){
   const p=document.createElementNS(svg.namespaceURI,'polygon')
   p.setAttribute('points',outline.map(a=>a.join(',')).join(' '))
   p.setAttribute('style','stroke:#ffdf76;stroke-width:1.1;fill:#ffd05018')
   svg.append(p)
 }
 wrap.append(img,svg);button.textContent='看完整原画'
 button.onclick=()=>{svg.style.display=svg.style.display==='none'?'block':'none';button.textContent=svg.style.display==='none'?'定位林中取景':'看完整原画'}
 $('story').prepend(wrap,button,document.createElement('br'))
}
