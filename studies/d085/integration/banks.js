// Plates share textures between archive and scenery. Deform the cut edges in depth.
const paints={}
for(const [key,w] of Object.entries(works)){
 const im=document.createElement('img'),tex=new T.Texture(im)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 im.onload=()=>tex.needsUpdate=true;im.src=w.url;paints[key]=tex
}
function paperRelief(key,w,h,depth,opacity=1,edgeFade=false){
 const g=new T.PlaneGeometry(w,h,44,24),v=g.attributes.position,tint=[]
 for(let i=0;i<v.count;i++){
  const a=v.getX(i)/w,b=v.getY(i)/h
  const edge=smooth((.5-Math.abs(a))/.13)*smooth((.5-Math.abs(b))/.11)
  const alpha=edgeFade?edge:1
  tint.push(1,1,1,alpha)
  v.setZ(i,depth*(.53*cos(a*5)+.09*sin(a*11+b*3)+.15*b))
 }
 g.setAttribute('color',new T.Float32BufferAttribute(tint,4))
 g.computeVertexNormals()
 return new T.Mesh(g,new T.MeshBasicMaterial({map:paints[key],vertexColors:true,transparent:true,opacity,alphaTest:.035,depthWrite:false,side:T.DoubleSide,toneMapped:false}))
}
// The red crossing reads in silhouette against the sky.
root=car
car.scale.y=.7;car.position.y=2.52
box(R,-.1,.58,0,.83,.63,.57)
for(const side of [-1,1]){
 for(const x of [-.29,.09])box(0x263c41,x,.59,side*.29,.32,.42,.02)
 for(const x of [-.43,.43]){
  ball(0x292722,x,-.23,side*.293,.155,.22,.073)
  ball(0xd3bea0,x,-.23,side*.352,.075,.105,.027)
 }
 box(0xffda8a,.68,.015,side*.21,.028,.16,.15)
}
const banks=[]
function bank(key,x,y,t,w,h,yaw,bend,opacity=1){
 const object=paperRelief(key,w,h,bend,opacity,true)
 object.position.set(x,y,-t);object.rotation.y=yaw;scene.add(object)
 banks.push({object,t,key,x,y})
 return object
}
sections[3].clear()
bank('cloud',-4,5.1,42,29,9,.06,2,.85)
bank('storm',-7.6,1.28,48,15,8.55,.73,1.65)
bank('cloud',4,4.4,56,23,7.8,-.24,1.6,.73)
bank('red',7.85,2.05,57,19,10.68,-.78,2.1)
bank('cliff',-4.6,2.36,55,9.7,9.5,1.06,1.25)
bank('maple',3.3,1.35,63,3.55,7.2,-.74,.62)
bank('cloud',-3,4.8,97,30,10,.04,2,.59)
// E01 additional ridge layers: same painting material at different depths and angles.
bank('cliff',-6.6,2.8,36,18,7.4,.66,.95,.72)
bank('red',6.9,3.1,43,16,8.2,-.52,1.12,.58)
bank('storm',-7.1,4.4,51,25,9.6,.34,1.5,.5)
bank('cloud',6.4,4.7,59,27,8.6,-.28,1.6,.46)
// Project Wright's paper and stone onto the actual piers and arches.
for(const o of sections[6].children){
 const g=o.geometry
 if(!g||o===car||g.attributes.position.count<150)continue
 const p=g.attributes.position,uv=[]
 for(let i=0;i<p.count;i++)uv.push(.5+p.getX(i)/8+p.getZ(i)*.1,.48+p.getY(i)/5)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const texture=paints.masonry
 texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping
 o.material=o.material.clone();o.material.map=texture;o.material.color.setHex(0xf2e0c0)
 o.material.bumpMap=texture;o.material.bumpScale=.026;o.material.roughness=.9
}
// Each collectible uses the original cutout; its negative space is click-through.
const motifs={
 'A-009':['pool','睡莲',2.12,-.82,-1.47,2.64,1.31,-1.54],
 'A-010':['disc','构图八号 · 圆',10.89,-1.04,1.08,2.18,2.41,.04],
 'A-011':['proun','Proun 93',11.49,1.26,.68,2.25,2.25,-.1]
}
const fragments=Object.entries(motifs).map(([id,[key,name,at]])=>[id,name,works[key].credit,at])
function fragment(id){
 const [key,,at,x,y,w,h,pitch]=motifs[id],holder=paperRelief(key,w,h,key==="pool"?.025:.18)
 holder.material.depthWrite=true;holder.material.alphaTest=.18
 return {holder,x,y,span:Math.max(w,h),pitch,roll:0,motion:key,instance:{dispose(){holder.geometry.dispose();holder.material.dispose()}}}
}
function paperMotion(){
 tidePassage(pos,clock)
 valley.visible=cam.position.z<1&&cam.position.z> -101
 for(const {object,t,key,x,y} of banks){
   const dist=t+cam.position.z
   object.visible=dist<38&&dist> -15
   if(key==='bridge'&&portalEvent.visible)object.visible=false
   if(key==='cloud')object.position.x=x+.57*sin(.13*clock+t)
   if(key==='falls')object.position.y=y+.052*sin(clock*3)
 }
}
function sources(){
 const list=document.createElement('details'),heading=document.createElement('summary')
 heading.textContent='沿途图源 · 12 件';list.append(heading)
 for(const w of Object.values(works)){
   const p=document.createElement('p'),a=document.createElement('a')
   a.href=w.source;a.target='_blank';a.rel='noopener';a.textContent=w.credit+' ↗';a.style.color='#87462d'
   p.append(a);list.append(p)
 }
 return list
}
const inkProbe=document.createElement('canvas')
inkProbe.width=inkProbe.height=1
function onInk(id,holder,e){
 if(!motifs[id]||!e?.detail)return true
 pickRay.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},cam)
 const hit=pickRay.intersectObject(holder,false)[0]
 if(!hit)return false
 const im=holder.material.map.image,g=inkProbe.getContext('2d')
 g.clearRect(0,0,1,1)
 g.drawImage(im,Math.floor(hit.uv.x*(im.width-1)),Math.floor((1-hit.uv.y)*(im.height-1)),1,1,0,0,1,1)
 return g.getImageData(0,0,1,1).data[3]>42
}

// Topographic shelves continue beneath the paintings. Use the same river datum on both sides.
sections[4].clear();sections[5].clear()
const valley=new T.Group();scene.add(valley)
for(const side of [-1,1]){
 const g=new T.PlaneGeometry(1,1,72,226),p=g.attributes.position,colors=[]
 for(let i=0;i<p.count;i++){
   const q=p.getX(i)+.5,t=32+56*(.5-p.getY(i))
   const profile=smooth((t-32)/15)*(1-smooth((t-66)/21))
   const toe=2.16+.37*cos(t*.47+side)+.34*sin(t*.21)
   const x=toe+q*12
   const rock=.54+.19*cos(t*.46+side*2+x*.39)+.14*sin(t*.93+x*.76)+.06*sin(t*2.8-x)
   const crest=rock*profile*(1.9+4.3*q)*smooth(q*4)
   const h=waterline(t)-.38+crest+.09*sin(crest*12)+.04*sin(19*x+t)
   p.setXYZ(i,side*x,h,-t)
   const c=new T.Color(0x536047).lerp(new T.Color(side<0?0x91705a:0x9d5038),smooth((h+1.85)/1.86))
   c.lerp(new T.Color(0xeac89c),.17+.13*sin(crest*12)+.22*q)
   colors.push(c.r,c.g,c.b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 valley.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93})))
}
// Reuse the grove's traced outlines without duplicating textures or adding duplicate finds.
const trees=['A-007','A-008','A-006'].map(id=>specimen([id],grove[id]).holder)
for(let n=0;n<33;n++){
 const side=n%2?1:-1,t=36+n*1.27+sin(n*4)*.53
 if((side<0&&t>61&&t<69)||(side>0&&t>57&&t<65))continue
 const kind=t>64?n%3:(n%5===0?1:0),tree=trees[kind].clone()
 const size=.47+.51*(.5+.5*sin(n*7.84))
 tree.scale.set(side*size*(.74+.26*cos(n)),size,1)
 tree.position.set(side*(2.72+.69*sin(n*1.92)),waterline(t)-.17,-t)
 tree.rotation.y=-side*(.35+.34*sin(n*4))
 valley.add(tree)
}
// E01 shore contact: low reeds and roots, not billboard vegetation.
root=valley
for(let n=0;n<86;n++){
 const side=n%2?1:-1,t=35+n*.42+sin(n*3.1)*.4
 if(t>70)break
 const x=side*(2.05+.42*Math.sin(n*1.7)),h=.28+.58*(.5+.5*Math.sin(n*5.3))
 blade([0x405b38,0x8a8b4d,0x6b6a43,0xb5a86a][n%4],x,waterline(t)-.06,-t,.10+.05*(n%3),h,.5*Math.sin(n))
}
for(let n=0;n<18;n++){
 const side=n%2?1:-1,t=38+n*1.7
 rod(0x5a4a32,[side*2.0,waterline(t)-.12,-t],[side*(2.25+.16*Math.sin(n)),waterline(t)+.08,-t-.4],.018)
}
// E01 mist veils close the far ridges without hiding the river.
bank('cloud',-2.4,3.2,47,30,8.4,.02,1.4,.22)
bank('cloud',2.2,3.8,57,34,9.0,-.04,1.6,.18)
bank('cloud',-.6,4.4,67,38,9.6,.02,1.7,.14)

// Hand-built interpretations for the four drawing studies in this reach.
const studies=new Set(catalogue.slice(0,12).map(item=>item[0]).filter(id=>id!=='A-003'))
function maquette(id){
 const parent=root,node=new T.Group();root=node
 const soot=0x242e31,ivory=0xe4d5b8,red=0xb93c20
 if(id==='C-001'){
  for(let i=0;i<5;i++){
   const a=1.16*.56**i,z=-.68+i*.4
   for(const s of [-1,1]){
    rod(i===4?red:ivory,[-a,s*a,z],[a,s*a,z],.017)
    rod(i===4?red:ivory,[s*a,-a,z],[s*a,a,z],.017)
   }
  }
 }else if(id==='C-003'){
  for(let j=0;j<16;j++){
   const x=j*.119-.89,h=.48+.26*cos(x*4)+.17*sin(x*8)
   box(j===8?red:ivory,x,h/2-.45,0,.106,h,.82)
   box(soot,x,h-.44,0,.114,.025,.86)
  }
  box(0x467779,0,-.31,0,2,.026,1.21)
 }else if(id==='C-004'){
  for(const k of [-1,0,1]){
   box(k===0?0x986445:ivory,0,k*.69,0,1.32,.088,1.05)
   for(const x of [-.56,.56])for(const z of [-.43,.43]){
    if(k<1)rod(soot,[x,k*.69,z],[x,k*.69+.36,z],.034)
   }
  }
  node.rotation.y=.64;node.rotation.x=.38
 }else if(id==='B-001'){
  ball(0x33525a,0,.25,0,.69)
  for(let i=0;i<4;i++)mesh(new T.CylinderGeometry(1-i*.08,1-i*.08,.09,48),ivory,0,-.53+i*.085,0)
 }else if(id==='A-002'){
  hoop(soot,0,.4,0,.65,.047)
  for(let i=0;i<20;i++)rod(ivory,[0,.4,0],[.65*cos(i*tau/20),.4+.65*sin(i*tau/20),0],.012)
  box(ivory,0,-.42,0,.76,.1,.65)
  for(const s of [-1,1]){
   rod(soot,[0,.4,s*.09],[0,-.4,0],.035)
   for(const z of [-.24,.24])rod(ivory,[s*.27,-.4,z],[s*.38,-1,z],.043)
  }
 }else if(id==='A-004'){
  const path=[]
  for(let i=0;i<120;i++){const a=i*.135,r=.11+i*.007;path.push([r*cos(a),0,r*sin(a)])}
  cable(0x91603e,path,.105);node.rotation.x=.78
 }else if(id==='B-004'){
  for(let i=0;i<18;i++){
   const rib=hoop(i%4?ivory:soot,0,.12*sin(i*.5),i*.092-.78,.55+.16*cos(i*.53),.026)
   rib.scale.x=1.4;rib.rotation.z=.4*sin(i*.3)
  }
  node.rotation.y=.76
 }else
 if(id==='C-002'){
  for(let k=0;k<9;k++){
   const r=1-k*.095,pts=[]
   for(let j=0;j<=84;j++){
    const a=tau*j/84,d=r*(1+.105*sin(3*a+k*.14)+.065*cos(5*a))
    pts.push([d*cos(a)+k*.039,k*.079,d*sin(a)*.73])
   }
   cable(k===5?red:ivory,pts,.018)
  }
 }else if(id==='A-001'){
  rod(soot,[0,1.4,0],[0,.48,0],.009)
  for(let i=0;i<3;i++){
    const x=i*.21-.19,y=.47-i*.38,r=.79-i*.17
    rod(soot,[x-r,y+.09,0],[x+r,y-.09,0],.013)
    if(i<2)rod(soot,[x+.21,y-.03,0],[x+.21,y-.38,0],.011)
    for(const s of [-1,1]){
     const a=x+s*r,b=y-s*.09
     rod(soot,[a,b,0],[a,b-.14,0],.009)
     ball([soot,red,0xd79a25,ivory][(i*2+(s+1)/2)%4],a,b-.21,0,.19,.11,.033).rotation.z=s*.38
    }
  }
 }else if(id==='B-002'){
  ball(0xa89c82,0,.44,0,.89,.36,.39)
  for(let j=-2;j<=2;j++){
   box(soot,j*.29,.46,.32,.22,.098,.08)
   for(const s of [-1,1]){
    const a=[j*.27,.33,s*.23],b=[j*.41,-.03,s*.51],c=[b[0]+.12,-.47,b[2]]
    rod(soot,a,b,.035);rod(soot,b,c,.025);ball(red,...b,.055);box(soot,...c,.16,.04,.11)
   }
  }
  rod(soot,[.26,.63,0],[.26,1.19,0],.018);ball(red,.26,1.19,0,.06)
 }else{
  for(const s of [-1,1])for(const z of [-.39,.39])box(soot,s*.64,0,z,.083,2,.1)
  for(let k=0;k<3;k++){
   const s=k%2?1:-1
   for(let j=0;j<10;j++)box(k===1?0xaa7252:ivory,s*(j*.13-.585),-.89+k*.57+j*.057,k*.33-.33,.14,.065,.31)
   box(soot,0,-.93+k*.57,0,1.46,.065,1)
  }
 }
 root=parent
 return {root:node,update(){},dispose(){node.children.forEach(o=>o.geometry.dispose())}}
}

// One tide across the three reaches. The wheel phase depends on distance so
// backing up retraces the silhouettes. Only the bob and light use elapsed time.
const tidePassage=(()=>{
 const parent=root,park=new T.Group(),cars=[]
 scene.add(park)
 // Replace the generic wheel and scattered bubbles. Rebuild the twin rails.
 sections[8].clear()
 const ox=0x814535,ink=0x27474a,bone=0xd9c29a
 function ride(x,t,radius,lean){
   const frame=new T.Group(),rim=new T.Group()
   frame.position.set(x,waterline(t)+radius*.44,-t)
   frame.rotation.y=lean;park.add(frame)
   root=frame
   for(const side of [-1,1]){
     rod(ink,[0,0,side*.24],[side*radius*.55,-radius*1.28,side*.42],.085)
     rod(ox,[0,0,side*.24],[-side*radius*.55,-radius*1.28,side*.42],.052)
   }
   rod(ox,[0,0,-.5],[0,0,.5],.19)
   batch();frame.add(rim)
   root=rim
   for(const z of [-.145,.145]){
     hoop(ox,0,0,z,radius,.055)
     hoop(bone,0,0,z,radius*.91,.021)
   }
   const cabins=[]
   for(let i=0;i<12;i++){
     const a=tau*i/12,u=radius*cos(a),v=radius*sin(a)
     rod(ink,[0,0,0],[u,v,.145],.022)
     rod(ox,[u,v,-.19],[u,v,.19],.033)
     if(i===3||i===8)continue
     const cage=new T.Group();cage.position.set(u,v,0);root=cage
     box(i%4===0?0xaf3922:bone,0,-.37,0,.46,.21,.36)
     for(const s of [-1,1])rod(ink,[0,0,0],[s*.2,-.3,0],.017)
     batch();cabins.push(cage);root=rim
   }
   batch();rim.add(...cabins)
   cars.push({rim,cabins,radius})
 }
 ride(-3.6,98,2.6,.42);ride(4.45,111,3.52,-.48);ride(-5,116,2.92,.31)
 // The old double rails must dip under the same banks as the wheels.
 sections[7].clear()
 root=park
 for(const side of [-1,1]){
   const track=[]
   for(let i=0;i<=44;i++){
     const t=91+i*.5
     track.push([side*.7,waterline(t)+.055+.095*sin((t-91)*.49),-t])
   }
   cable(0xa78047,track,.042)
 }
 // Water casts narrow ochre streaks up the cut. Use the actual wall profile.
 const reflections=[]
 for(const wall of cleft.children.filter(o=>o.material?.map===scarTex)){
   const v=wall.geometry.attributes.position
   for(let i=2;i<v.count-4;i+=2){
     const pts=[]
     for(let j=0;j<=12;j++){
       const p=j/12,base=new T.Vector3().fromBufferAttribute(v,i).lerp(new T.Vector3().fromBufferAttribute(v,i+2),p)
       const cap=new T.Vector3().fromBufferAttribute(v,i+1).lerp(new T.Vector3().fromBufferAttribute(v,i+3),p)
       const y=waterline(-base.z)+.42+.06*sin(p*5+i)
       base.lerp(cap,(y-base.y)/(cap.y-base.y))
       base.x-=Math.sign(base.x)*.12;pts.push(base)
     }
     const line=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xe1a464,transparent:true,depthWrite:false}))
     cleft.add(line);reflections.push(line)
   }
 }
 // Find the model's real water elevation rather than assuming the desk origin.
 const rings=[]
 if(water&&boat.length){
   water.geometry.computeBoundingBox()
   const y=water.geometry.boundingBox.max.y*water.scale.y+.005
   for(let i=0;i<3;i++){
     const mark=new T.Mesh(new T.RingGeometry(.986,1,84),new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xffe9c2,side:T.DoubleSide}))
     mark.rotation.x=-Math.PI/2;mark.position.set(-.47,y,.51);room.add(mark);rings.push(mark)
   }
 }
 root=parent
 return (s,time)=>{
   park.visible=s>4.6&&s<10.6
   for(const {rim,cabins,radius} of cars){
     rim.rotation.z=(s-7)*.49/radius
     for(const c of cabins)c.rotation.z=-rim.rotation.z+.035*sin(time*1.3+c.position.x)
   }
   const light=.5+.5*sin(time*1.16)
   wick.intensity=19+6*light;skylight.intensity=15-2*light
   reflections.forEach((line,i)=>{
     line.material.opacity=.26+.2*sin(time*1.9+i*.52)
     line.position.y=.045*sin(time*1.3+i*.39)
   })
   rings.forEach((mark,i)=>{
     const phase=(time*.318+i/3)%1
     mark.scale.set(.22+.37*phase,.094+.23*phase,1)
     mark.material.opacity=.43*sin(Math.PI*phase)
   })
 }
})()

// E02: three loggia planes at different depths. At the bridge view they overlap
// into one arcade; sideways or fore/aft they separate. No invented 3D geometry.
const portalEvent=new T.Group();scene.add(portalEvent)
const portalPlanes=[]
const portalCanvas=document.createElement('canvas');portalCanvas.width=300;portalCanvas.height=495
const portalTex=new T.CanvasTexture(portalCanvas)
const portalImg=document.createElement('img');portalImg.onload=()=>{portalCanvas.getContext('2d').drawImage(portalImg,24,132,300,495,0,0,300,495);portalTex.needsUpdate=true};portalImg.src=works.bridge.url
for(let i=0;i<3;i++){
 const s=i+1
 const mat=new T.MeshBasicMaterial({map:portalTex,transparent:true,alphaTest:.06,depthWrite:false,side:T.DoubleSide,toneMapped:false,opacity:.94})
 const p=new T.Mesh(new T.PlaneGeometry(3.0*s,4.95*s),mat)
 p.position.set(.30,1.0,-80-4*i);p.renderOrder=12+i
 portalEvent.add(p);portalPlanes.push(p)
}
portalEvent.visible=false
// Ink arches: three scaled line-arches that only read as one at the bridge view.
const portalLines=[]
for(let i=0;i<3;i++){
 const r=1.45*(i+1),pts=[]
 for(let j=0;j<=64;j++){const a=Math.PI-j*Math.PI/64;pts.push(new T.Vector3(r*Math.cos(a),r*Math.sin(a),0))}
 const line=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x2a211a,transparent:true,opacity:.9,depthWrite:false}))
 line.position.set(.30,1.05,-80-4*i);portalEvent.add(line);portalLines.push(line)
}
// E03: collection opens a set of Kandinsky-derived arcs around the disc berth.
const discEvent=new T.Group();discEvent.position.set(-1.04,1.18,-14*11.2);scene.add(discEvent)
const discArcs=[]
const arcCols=[0xbe3b2b,0x2f5f86,0x6b557d,0x17151a,0xc59a4a]
for(let i=0;i<5;i++){
 const inner=.62+i*.18,outer=inner+.045
 const g=new T.RingGeometry(inner,outer,48,1,i*.42,3.6-i*.18)
 const m=new T.MeshBasicMaterial({color:arcCols[i],transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide,toneMapped:false})
 const o=new T.Mesh(g,m);o.position.z=.02+i*.015;o.rotation.z=i*.33
 discEvent.add(o);discArcs.push(o)
}
let portalFrame=0,discFrame=0
function artEvents(dt){
 portalEvent.visible=pos>4.9&&pos<7.3
 if(portalEvent.visible){
  const target=Math.max(0,1-Math.abs(pos-6.0)/.9)
  portalEvent.rotation.z=.018*Math.sin(clock*.25)*(1-target)
  portalLines.forEach((l,i)=>{l.material.opacity=.35+.55*smooth(1-Math.abs(pos-6)/1.1);l.rotation.z=.015*Math.sin(clock*.3+i)*(1-target)})
 portalPlanes.forEach((p,i)=>{p.material.opacity=.55+.4*smooth(1-Math.abs(pos-6.0)/1.1);p.rotation.y=.012*(i-1)*(1-target)})
 }
 const found=!!db.found['A-010']
 const want=found?1:0
 discFrame+=(want-discFrame)*(1-Math.exp(-3.4*dt))
 discEvent.visible=pos>10.35&&pos<12.6
 if(discEvent.visible){
  discEvent.rotation.z=.06*Math.sin(clock*.18)*(1-discFrame)+clock*.025*discFrame
  discArcs.forEach((o,i)=>{
   const a=discFrame
   o.rotation.z=i*.33+clock*.12*(i%2?1:-1)*a
   o.position.x=(i-2)*.10*a
   o.position.y=(i%2?1:-1)*.05*a
   o.scale.setScalar(1+.36*a+.035*Math.sin(clock*.7+i))
   o.material.opacity=.14+.72*a
  })
 }
}
