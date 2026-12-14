// Plates share textures between archive and scenery. Deform the cut edges in depth.
const paints={}
for(const [key,w] of Object.entries(works)){
 const im=document.createElement('img'),tex=new T.Texture(im)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 im.onload=()=>tex.needsUpdate=true;im.src=w.url;paints[key]=tex
}
function paperRelief(key,w,h,depth,opacity=1){
 const g=new T.PlaneGeometry(w,h,44,24),v=g.attributes.position,tint=[]
 for(let i=0;i<v.count;i++){
  const a=v.getX(i)/w,b=v.getY(i)/h
  const bankEdge=['red','storm','cliff','bridge','cloud'].includes(key)
  const alpha=bankEdge?smooth((.5-Math.abs(a))/.145)*smooth((b+.5)/.17):1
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
 const object=paperRelief(key,w,h,bend,opacity)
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
bank('falls',-3.35,1.68,67,2.32,8.55,.82,.83)
bank('bridge',-5.9,1.39,75,13.1,7.2,1.23,.72)
bank('bridge',6.1,1.1,78,13.1,7.2,-1.29,.72)
bank('cloud',-3,4.8,97,30,10,.04,2,.59)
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
 valley.visible=cam.position.z<1&&cam.position.z> -101
 for(const {object,t,key,x,y} of banks){
   const dist=t+cam.position.z
   object.visible=dist<38&&dist> -15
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
// Hand-built interpretations for the four drawing studies in this reach.
const studies=new Set(['C-002','B-002','A-001','B-003'])
function maquette(id){
 const parent=root,node=new T.Group();root=node
 const soot=0x242e31,ivory=0xe4d5b8,red=0xb93c20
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
