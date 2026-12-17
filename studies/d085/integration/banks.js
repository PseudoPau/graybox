// Plates share textures between archive and scenery. Deform the cut edges in depth.
const artRules={t01:{mist:1},t02:{structure:0,recursive:0,morph:0,mode:'observe'},t03:{field:0,bedfield:1,rays:1}}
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
 banks.push({object,t,key,x,y,baseOpacity:opacity})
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
   object.material.opacity=(banks.find(b=>b.object===object)?.baseOpacity??1)*(key==='cloud'?artRules.t01.mist:1)
   if(key==='cloud')object.position.x=x+.57*sin(.13*clock+t)
   if(key==='falls')object.position.y=y+.052*sin(clock*3)
 }
}
function sources(){
 const list=document.createElement('details'),heading=document.createElement('summary')
 heading.textContent='沿途图源 · '+Object.keys(works).length+' 件';list.append(heading)
 for(const w of Object.values(works)){
   const p=document.createElement('p'),a=document.createElement('a'),l=document.createElement('a')
   a.href=w.source;a.target='_blank';a.rel='noopener';a.textContent=w.credit+' ↗';a.style.color='#87462d'
   l.href=w.rights;l.target='_blank';l.rel='noopener';l.textContent='许可 ↗';l.style.color='#87462d'
   p.append(a,' · ',l);list.append(p)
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

function shoreEdge(t,side){return 2.16+.37*cos(t*.47+side)+.34*sin(t*.21)}
// Topographic shelves continue beneath the paintings. Use the same river datum on both sides.
sections[4].clear();sections[5].clear()
const valley=new T.Group();scene.add(valley)
for(const side of [-1,1]){
 const g=new T.PlaneGeometry(1,1,72,226),p=g.attributes.position,colors=[]
 for(let i=0;i<p.count;i++){
   const q=p.getX(i)+.5,t=32+56*(.5-p.getY(i))
   const profile=smooth((t-32)/15)*(1-smooth((t-66)/21))
   const toe=shoreEdge(t,side)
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
 tree.position.set(side*(shoreEdge(t,side)+.56+.62*sin(n*1.92)),waterline(t)-.17,-t)
 tree.rotation.y=-side*(.35+.34*sin(n*4))
 valley.add(tree)
}
// E01 shore contact: low reeds and roots, not billboard vegetation.
root=valley
for(let n=0;n<86;n++){
 const side=n%2?1:-1,t=35+n*.42+sin(n*3.1)*.4
 if(t>70)break
 const x=side*(shoreEdge(t,side)-.12+.31*Math.sin(n*1.7)),h=.28+.58*(.5+.5*Math.sin(n*5.3))
 blade([0x405b38,0x8a8b4d,0x6b6a43,0xb5a86a][n%4],x,waterline(t)-.06,-t,.10+.05*(n%3),h,.5*Math.sin(n))
}
for(let n=0;n<18;n++){
 const side=n%2?1:-1,t=38+n*1.7
 rod(0x5a4a32,[side*(shoreEdge(t,side)-.14),waterline(t)-.12,-t],[side*(shoreEdge(t,side)+.11+.16*Math.sin(n)),waterline(t)+.08,-t-.4],.018)
}
// E01 mist veils close the far ridges without hiding the river.
bank('cloud',-2.4,3.2,47,30,8.4,.02,1.4,.22)
bank('cloud',2.2,3.8,57,34,9.0,-.04,1.6,.18)
bank('cloud',-.6,4.4,67,38,9.6,.02,1.7,.14)
// T01 low weather bands ride the same shore/river datum; dense/sparse via artRules.t01.mist.
bank('cloud',-2.1,1.05,41,24,2.6,.015,.85,.17)
bank('cloud',1.9,1.2,50,26,2.8,-.02,1.0,.15)
bank('cloud',-1.3,1.35,59,28,3.0,.03,1.1,.13)

// T01: erosion/deposition rocks and shore contact. Same shoreline datum; no new assets.
root=valley
function boulder(col,x,y,z,sx,sy,sz,ry=0){
 const o=mesh(new T.IcosahedronGeometry(1,1),col,x,y,z)
 o.scale.set(sx,sy,sz);o.rotation.set(.18*sin(x*3+z*.2),ry,.22*cos(z*.4+x))
 return o
}
for(let n=0;n<54;n++){
 const side=n%2?1:-1,t=33+n*.69+sin(n*2.3)*.34
 if(t>70)break
 const edge=shoreEdge(t,side),x=side*(edge+.16+.73*(.5+.5*sin(n*4.1))),y=waterline(t)-.40+.18*(.5+.5*cos(n*1.7))
 boulder([0x4f5144,0x71644e,0x5d624d,0x8e7b5c][n%4],x,y,-t,.22+.24*(.5+.5*sin(n*1.9)),.15+.18*(.5+.5*cos(n*2.7)),.28+.24*(.5+.5*sin(n*3.3)),n*.41)
 if(n%7===0)boulder(0x3f4639,x+side*.35,waterline(t)+.02,-t-.22,.19,.13,.22,n*.3)
}
// Talus at the feet of four ridge banks and around the two low tools.
for(const [t,side,x,y,count] of [[36,-1,3.15,.05,7],[43,1,3.1,.12,6],[55,-1,3.7,.1,9],[57,1,3.65,.14,8],[62.3,-1,2.42,-.4,7],[80.1,1,2.35,-.55,6]]){
 for(let k=0;k<count;k++){
  const a=k*1.7+t*.2
  boulder(0x514f42,side*(x+.24*sin(a)),waterline(t)-.30+.08*sin(a), -t+(.4*cos(a)),.18+.22*(.5+.5*sin(a*2)),.12+.15*(.5+.5*cos(a*2)),.2+.18*(.5+.5*sin(a)),a)
 }
}
// A-001: a shore-anchored cantilever, counterweight and wind ribbons. The sculpture
// keeps hanging, but tension/support and wind are now part of the same construction.
const aZ=-14*5.14,aX=-1.85,aY=2.55
const aSupport=new T.Group();scene.add(aSupport);const keepRoot=root;root=aSupport
const bankY=waterline(72)+.88
rod(0x3a3026,[-3.35,bankY,-72.05],[-3.12,3.08,-72.0],.085)
rod(0x4a3b2c,[-3.12,3.08,-72.0],[-1.84,2.62,-71.98],.072)
rod(0x3a3026,[-3.18,2.05,-72.0],[-2.32,2.98,-72.0],.038)
rod(0x4a3b2c,[-3.38,1.2,-71.85],[-2.95,2.72,-71.95],.032)
cable(0xd4c29a,[[-1.85,2.62,-71.98],[-1.85,2.43,-71.98]],.012)
// counterweight boulder and two tension lines back to the bank
boulder(0x5c5546,-3.42,bankY+.15,-71.88,.65,.34,.86,.3)
cable(0xbcb09a,[[-1.92,2.59,-71.98],[-2.85,bankY+.18,-71.56]],.009)
cable(0xbcb09a,[[-1.92,2.59,-71.98],[-2.9,bankY+.18,-72.5]],.009)
// A longer stay to a second bank anchor spreads the tension into the landscape.
cable(0xbcb09a,[[-1.92,2.59,-71.98],[-6.25,bankY+.10,-70.7]],.008)
cable(0x8f836f,[[-6.25,bankY+.10,-70.7],[-6.55,bankY+.75,-70.35]],.012)
const windRig=new T.Group();windRig.position.set(-2.0,2.5,-71.97);aSupport.add(windRig)
const windRibbons=[]
for(let k=0;k<3;k++){
 const g=new T.Group();g.position.set(-k*.075,0,.02)
 const m=new T.Mesh(new T.PlaneGeometry(.075,.56,1,5),new T.MeshBasicMaterial({color:[0xe4d5b8,0xb93c20,0x5b8b84][k],side:T.DoubleSide,transparent:true,opacity:.72}))
 m.position.y=-.28;g.add(m);windRig.add(g);windRibbons.push(g)
}
root=keepRoot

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
// D088: keep the stone bridge and let it dissolve into the same T02 skeleton instead of
// cutting it off at 5.55. Materials are cloned so other sections keep their opacity.
const bridgeFade={materials:[],meshes:[]}
sections[6].traverse(o=>{
 if(!o.isMesh)return
 const list=Array.isArray(o.material)?o.material:[o.material]
 o.material=Array.isArray(o.material)?list.map(m=>m.clone()):list[0].clone()
 const cloned=Array.isArray(o.material)?o.material:[o.material]
 for(const m of cloned){if(m){m.transparent=true;m.opacity=1;bridgeFade.materials.push(m)}}
 bridgeFade.meshes.push(o)
})
const portalEvent=new T.Group();scene.add(portalEvent)
const portalPlanes=[]
// Ink arches: three scaled line-arches that only read as one at the bridge view.
const portalLines=[],portalInners=[],portalBlocks=[],portalBands=[],portalProjections=[]
const portalStone=new T.MeshBasicMaterial({color:0x6b5441,transparent:true,opacity:.68,depthWrite:false})
const portalBandMat=new T.MeshStandardMaterial({color:0xc5b49b,roughness:.72,metalness:0,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false})
const portalProjectionMat=new T.LineBasicMaterial({color:0x5f4b3a,transparent:true,opacity:0,depthWrite:false})
function bandGeometry(pts,inner=.86){
 const pos=[],idx=[]
 for(const p of pts){pos.push(p.x,p.y,0,p.x*inner,p.y*inner,0)}
 for(let k=0;k<pts.length-1;k++){const a=k*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
}
for(let i=0;i<3;i++){
 const r=1.25*(i+1),pts=[new T.Vector3(-r,-1.15,0),new T.Vector3(-r,0,0)]
 for(let j=0;j<=64;j++){const a=Math.PI-j*Math.PI/64;pts.push(new T.Vector3(r*Math.cos(a),r*Math.sin(a),0))}
 pts.push(new T.Vector3(r,-1.15,0))
 const line=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x2a211a,transparent:true,opacity:.9,depthWrite:false}))
 line.position.set(.30,.25,-80-4*i);portalEvent.add(line);portalLines.push(line)
 // T02: same skeleton, three representations. DSH exposes the local parameter; Codex owns its time.
 const band=new T.Mesh(bandGeometry(pts),portalBandMat.clone());band.position.copy(line.position);portalEvent.add(band);portalBands.push(band)
 const ghost=new T.Line(new T.BufferGeometry().setFromPoints(pts),portalProjectionMat.clone());ghost.position.copy(line.position);ghost.position.z+=.38;ghost.scale.setScalar(1.025);portalEvent.add(ghost);portalProjections.push(ghost)
 // Recursive second arch from the same center and spring line.
 const ri=r*.56,ip=[new T.Vector3(-ri,-1.15,0),new T.Vector3(-ri,0,0)]
 for(let j=0;j<=40;j++){const a=Math.PI-j*Math.PI/40;ip.push(new T.Vector3(ri*Math.cos(a),ri*Math.sin(a),0))}
 ip.push(new T.Vector3(ri,-1.15,0))
 const inner=new T.Line(new T.BufferGeometry().setFromPoints(ip),new T.LineBasicMaterial({color:0x2a211a,transparent:true,opacity:.55,depthWrite:false}))
 inner.position.copy(line.position);inner.position.z=.05;portalEvent.add(inner);portalInners.push(inner)
 // Stone nodes (voussoirs) at the same angular skeleton. No new centre.
 for(const [rr,base,angles,size,tang] of [[r,line,16,.075,.40],[ri,inner,10,.055,.28]]){
  for(let k=0;k<angles;k++){
   const a=(k+.5)*Math.PI/angles
   const b=new T.Mesh(new T.BoxGeometry(size,tang,size*.8),portalStone)
   b.position.set(.30+rr*Math.cos(a),.25+rr*Math.sin(a),base.position.z+.02)
   b.rotation.z=a;portalEvent.add(b);portalBlocks.push({b,x:b.position.x,depth:i,inner:base===inner})
  }
 }
}
// E03: collection opens a set of Kandinsky-derived arcs around the disc berth.
const discEvent=new T.Group();discEvent.position.set(-1.04,1.18,-14*11.2);scene.add(discEvent)
const discArcs=[],discField=[],discRays=[]
const arcCols=[0xbe3b2b,0x2f5f86,0x6b557d,0x17151a,0xc59a4a]
const fieldSpecs=[
 [0xbe3b2b,3.8,.16,.55,1.02,.05,-.34],
 [0x2f5f86,1.1,2.9,-1.05,.88,.08,.24],
 [0xc59a4a,2.7,.12,-.15,1.7,.04,-.52],
 [0x17151a,1.25,1.65,.38,.86,.09,.72]
]
for(const [color,w,h,x,y,z,rot] of fieldSpecs){
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,transparent:true,opacity:.04,depthWrite:false,side:T.DoubleSide,toneMapped:false}))
 m.position.set(x,y,z);m.rotation.z=rot;discEvent.add(m);discField.push(m)
}
for(let i=0;i<8;i++){
 const a=i*Math.PI/4,pts=[new T.Vector3(.38*Math.cos(a),.38*Math.sin(a),.06),new T.Vector3(1.55*Math.cos(a),1.55*Math.sin(a),.06)]
 const l=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:arcCols[i%arcCols.length],transparent:true,opacity:.18,depthWrite:false}))
 l.rotation.z=i*.18;discEvent.add(l);discRays.push(l)
}
for(let i=0;i<5;i++){
 const inner=.62+i*.18,outer=inner+.045
 const g=new T.RingGeometry(inner,outer,48,1,i*.42,3.6-i*.18)
 const m=new T.MeshBasicMaterial({color:arcCols[i],transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide,toneMapped:false})
 const o=new T.Mesh(g,m);o.position.z=.02+i*.015;o.rotation.z=i*.33
 discEvent.add(o);discArcs.push(o)
}
// D087: T03/T04 joint experiment. One continuous stream sheet starts in the wet bed
// (12.65), lets the observer enter, wraps around the paper works and opens before studio.
// Codex owns the global field/time inputs; this is the DSH local placement candidate.
sections[14].clear();sections[15].clear()
const streamRoute=createStreamMembrane(T,{},{fibers:30,roots:12})
scene.add(streamRoute.group)
// D087: the six paper works stay in their original collection slots; fibres tether
// them to the stream surface so they belong to the membrane rather than float beside it.
const paperThreads=[]
function placePaperThread(t,start,end){
 const dir=end.clone().sub(start);const len=Math.max(.001,dir.length())
 t.mesh.position.copy(start).addScaledVector(dir,.5)
 t.mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
 t.mesh.scale.set(1,len,1)
}
function anchorThreads(){
 for(const {mesh} of paperThreads){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()}
 paperThreads.length=0
 for(const id of ['F-001','F-002','F-003','F-004','F-005','F-006']){
  const spec=berths[id];if(!spec)continue
  const at=spec[2],target=new T.Vector3(spec[0],spec[1],-14*at),span=spec[3]||1.4
  const centerAttach=nearestStreamPoint(T,streamRoute.params,target)
  if(!centerAttach)continue
  for(const [dx,dy,opacity] of [[0,0,.78],[0,span*.28,.62],[0,-span*.28,.62]]){
   const start=target.clone();start.x+=dx;start.y+=dy
   // D089 · F-005's three threads end on the tear lip instead of inside the opening.
   const tearAttach=id==='F-005'?nearestTearPoint(T,streamRoute.params,start,dy>0?1:-1):null
   const a=tearAttach||nearestStreamPoint(T,streamRoute.params,start)||centerAttach
   const mesh=new T.Mesh(new T.CylinderGeometry(.0085,.0085,1,5),new T.MeshBasicMaterial({color:0x4b3b2e,transparent:true,opacity}))
   scene.add(mesh);paperThreads.push({id,at,mesh,dx,dy,attach:a.pos.clone()})
   placePaperThread(paperThreads[paperThreads.length-1],start,a.pos)
  }
 }
}
function updatePaperThreads(){
 for(const t of paperThreads){
  const k=items.findIndex(it=>it[0]===t.id)
  const holder=k>=0?objects[k]?.holder:null
  if(!holder){t.mesh.visible=false;continue}
  const start=holder.position.clone();start.x+=t.dx;start.y+=t.dy;t.start=start
  placePaperThread(t,start,t.attach)
  t.mesh.visible=streamRoute.group.visible&&!db.found[t.id]&&pos>t.at-1.85&&pos<t.at+.8
 }
}
anchorThreads()
let streamBuilds=0
function syncStream(){
 const inputs=streamRoute.params.inputs
 const disc=db.found['A-010']?1:0
 const side=db.imprint||0
 if(inputs.disc===disc&&inputs.imprint===side)return
 streamRoute.rebuild({inputs:{disc,imprint:side}})
 streamBuilds++
 anchorThreads()
}
if(typeof window!=='undefined')window.__dshStream={get:()=>streamRoute.params,depositionAtPos,builds:()=>streamBuilds}
const underwaterWorks=createUnderwaterWorks(T);scene.add(underwaterWorks)
const paperFlocks=createPaperFlocks(T);scene.add(paperFlocks)
if(typeof window!=='undefined'){window.__dshUnderwater=underwaterWorks;window.__dshBirds=paperFlocks}
let portalFrame=0,discFrame=0
function artEvents(dt){
 // D090 · finish the stone dissolve before the 6.2 pass-through; the T02 line skeleton remains.
 const bridgeFadeValue=1-smooth((pos-5.95)/.24)
 for(const m of bridgeFade.materials){m.opacity=bridgeFadeValue;m.depthWrite=bridgeFadeValue>.985}
 sections[6].visible=bridgeFadeValue>.002
 portalEvent.visible=pos>4.9&&pos<7.3
 if(portalEvent.visible){
  const target=Math.max(0,1-Math.abs(pos-6.0)/.9)
  portalEvent.rotation.z=.018*Math.sin(clock*.25)*(1-target)
  const peek=.35+.55*smooth(1-Math.abs(pos-6)/1.1)
  portalLines.forEach((l,i)=>{l.material.opacity=peek;l.rotation.z=.015*Math.sin(clock*.3+i)*(1-target)})
  portalInners.forEach((l,i)=>{l.visible=!!artRules.t02.recursive;l.material.opacity=peek*.58;l.rotation.z=.015*Math.sin(clock*.3+i+1)*(1-target)})
  portalBlocks.forEach(({b,depth,inner})=>{b.visible=(!!artRules.t02.structure||artRules.t02.morph>.22)&&(artRules.t02.recursive||!inner);b.material.opacity=.58+.22*smooth(1-Math.abs(pos-6)/1.1);b.scale.setScalar(.72+.28*smooth((artRules.t02.morph-.2)/.5));b.rotation.x=.06*Math.sin(clock*.28+depth)})
  portalBands.forEach((m,i)=>{m.visible=artRules.t02.morph>.01;m.material.opacity=.46*smooth(artRules.t02.morph*1.45)})
  portalProjections.forEach((l,i)=>{l.visible=artRules.t02.morph>.45;l.material.opacity=.32*smooth((artRules.t02.morph-.42)/.45)})
  portalPlanes.forEach((p,i)=>{p.material.opacity=.55+.4*smooth(1-Math.abs(pos-6.0)/1.1);p.rotation.y=.012*(i-1)*(1-target)})
 }
 windRibbons.forEach((g,i)=>{g.rotation.x=.22*sin(clock*.92+i*.7);g.rotation.z=.16*sin(clock*.71+i*.9)})
 streamRoute.group.visible=pos>12.45&&pos<16.12
 underwaterWorks.visible=pos>6.35&&pos<9.55
 paperFlocks.visible=pos>2.3&&pos<4.35
 paperFlocks.children.forEach((b,i)=>{const q=clock*.32+i*1.7;b.position.x=b.userData.x+.42*Math.sin(q);b.position.y=b.userData.y+.16*Math.sin(q*1.3);b.rotation.y=b.userData.rot+.32*Math.sin(q*.7);b.rotation.z=.08+.14*Math.sin(q*1.1)})
 paperThreads.forEach(t=>{t.mesh.visible=streamRoute.group.visible&&!db.found[t.id]&&pos>t.at-1.85&&pos<t.at+.8})
 if(typeof window!=='undefined'&&window.__dshDeposit){window.__dshDeposit.disc.value=db.found['A-010']?1:0;window.__dshDeposit.imprint.value=db.imprint||0}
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
  discField.forEach((m,i)=>{m.visible=!!artRules.t03.field;m.material.opacity=.018+.25*discFrame;m.rotation.z=fieldSpecs[i][6]+(i%2?1:-1)*.16*discFrame;m.scale.setScalar(.92+.12*discFrame+.02*Math.sin(clock*.6+i))})
  discRays.forEach((l,i)=>{l.visible=!!artRules.t03.field;l.material.opacity=.10+.52*discFrame;l.scale.set(1,.45+.55*discFrame+.08*Math.sin(clock*.5+i),1);l.rotation.z=i*.18+clock*.09*(i%2?1:-1)*discFrame})
 }
}
