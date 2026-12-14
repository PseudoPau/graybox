// The case, meridian and shell expand together about the landing point.
toolbox.visible=sky.visible=false
sections[1].clear()
const caseWorld=new T.Group(),lid=new T.Group(),jungle=new T.Group()
scene.add(caseWorld,jungle);caseWorld.add(lid)
caseWorld.position.z=-6
root=caseWorld
// Local +Z is the open top. The eye travels from the front edge to the lid normal.
box(0x777772,0,0,-7.25,12,9,.42)
for(const side of [-1,1]){
 box(0x8b8c89,side*5.85,0,-3.22,.3,9,7.66)
 box(0xd0cbc1,side*5.85,0,.63,.3,9,.06)
 box(0x8e918f,0,side*4.35,-3.22,11.4,.3,7.66)
 box(0xcdc8bd,0,side*4.35,.63,11.4,.30,.06)
 box(0x4c504e,0,side*4.35,.48,11.4,.31,.06)
 for(let j=0;j<5;j++)box(0xb5afa4,side*(4.5+.19*j),0,-3.5-j*.14,.16,8.35,2.46)
}
box(0x505457,0,0,-6.97,11.4,8.4,.14)
box(0x948171,0,0,-7.56,140,140,.2)
for(let i=-16;i<=16;i++)box(0x807065,0,i*3.35,-7.45,115,.026,.01)
for(let i=0;i<4;i++){
 const page=box(i%2?0xe5e0d6:0xd2d0c9,-6.8,2,-7.41+.024*i,8.3,12,.022)
 page.rotation.z=.13+i*.06
}
rod(0x984234,[7,-4,-7.32],[8,3,-7.32],.105)
rod(0xf6d6ab,[8,3,-7.32],[8.08,3.55,-7.32],.067)
for(const x of [-3.75,3.75]){
 rod(0xba8c52,[x-.62,4.4,.74],[x+.62,4.4,.74],.14)
 box(0xa67d43,x,-4.54,.25,.75,.12,1.02)
 box(0x58442b,x,-4.63,.23,.37,.08,.41)
}
lid.position.set(0,4.5,.88);root=lid
box(0x979997,0,-4.5,0,12.16,9.1,.42)
box(0xb8bab7,0,-4.5,.22,12.12,9.04,.036)
box(0x686e6b,0,-4.5,-.23,11.6,8.64,.03)
for(let i=0;i<3;i++)hoop(0x51565a,0,-4.5,.25,1.44+i*.15,.014)
for(let i=0;i<36;i++){
 const a=tau*i/36
 rod(0x514e49,[cos(a)*1.82,-4.5+sin(a)*1.82,.25],[cos(a)*1.94,-4.5+sin(a)*1.94,.25],.013)
}
rod(0x8a312c,[-.83,-6.31,.26],[.83,-2.69,.26],.026)
ball(0xae3c2a,0,-4.5,.27,.11)
root=caseWorld
const earth=mesh(new T.SphereGeometry(3.25,96,52,0,tau,.235,Math.PI-.235),0x287981,0,0,-3.25)
earth.rotation.x=Math.PI/2
// Paint continuous shorelines around the shell, with latitude and longitude ruling.
const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=512
const ink=atlas.getContext('2d')
for(let j=0;j<512;j+=2)for(let i=0;i<1024;i+=2){
 const a=i*tau/1024,b=.235+(Math.PI-.235)*j/512
 const x=sin(b)*cos(a),y=sin(b)*sin(a),z=cos(b)
 const h=sin(5*x+3*z)+cos(6*y-x)+.45*sin(11*z)+.21*cos(19*y+12*z)+.12*sin(41*x-52*y)+.055*sin(133*x+77*z)
 ink.fillStyle=h>1.42?'#c3b375':h>.76?'#769360':h>.34?'#477b58':h>.22?'#dfca8c':h>.08?'#65aca1':'#2c7b8a'
 ink.fillRect(i,j,2,2)
}
ink.fillStyle='#ffedba59'
for(let i=0;i<24;i++)ink.fillRect(i*1024/24,0,1,512)
for(let i=0;i<12;i++)ink.fillRect(0,i*512/12,1024,1)
const skin=new T.CanvasTexture(atlas);skin.colorSpace=T.SRGBColorSpace
earth.material=new T.MeshStandardMaterial({map:skin,roughness:.62})
root=caseWorld
hoop(G,0,0,-3.25,3.61,.053)
hoop(0xf6dda6,0,0,-3.25,3.49,.022).rotation.y=.84
rod(G,[0,-4,-3.25],[0,-3.22,-3.25],.14)
const clouds=new T.Group();caseWorld.add(clouds);root=clouds
const cloudMat=new T.ShaderMaterial({
 transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 q;
 float hash(vec2 p){return fract(sin(dot(p,vec2(34.19,71.97)))*4258.4);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec2 p=q*vec2(6.,12.);float f=.55*noise(p)+.27*noise(p*2.2)+.13*noise(p*5.)+.05*noise(p*12.);
 float alpha=(1.-smoothstep(.28,.49,distance(q,vec2(.5))))*smoothstep(.22,.75,f);
 gl_FragColor=vec4(mix(vec3(.55,.74,.76),vec3(1.,.99,.9),f),alpha);
 }`})
for(let k=0;k<7;k++){
 const o=new T.Mesh(new T.PlaneGeometry(3.95,2.8),cloudMat)
 o.rotation.z=k*.59;o.position.set(.29*sin(k),.19*cos(k),.06+k*.155);clouds.add(o)
}
const landing=new T.CircleGeometry(.79,96,0,tau)
const mist=new T.Mesh(landing,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}))
mist.renderOrder=-1
mist.position.z=-.01;caseWorld.add(mist)
function blade(col,x,y,z,w,h,angle){
 const g=new T.PlaneGeometry(2,2,4,9),v=g.attributes.position
 for(let i=0;i<v.count;i++){
   const a=v.getX(i),b=v.getY(i),r=Math.max(0,1-b*b)
   v.setXYZ(i,w*a*r,b*h,.4*h*b*b-.16*w*Math.abs(a))
 }
 g.computeVertexNormals()
 const o=mesh(g,col,x,y,z);o.rotation.z=angle
}
root=jungle
for(let i=0;i<78;i++){
 const side=i%2?1:-1,x=side*u(1.65,6.4),z=u(-22,-7),h=u(1,5)
 rod(0x4d4830,[x,-2.45,z],[x*.84,h,z],u(.075,.2))
 for(let k=0;k<8;k++){
   const a=tau*k/8,l=u(.48,1.2)
   const leaf=ball([0x163e32,0x376344,0x82984b,0xbac976][(i+k)%4],x*.84+l*.56*cos(a),h+.22*sin(k),z+l*.56*sin(a),l,.092,.28)
   leaf.rotation.set(.21,-a,.33*cos(k))
 }
 if(i%3===0)cable(0x336345,[[x,h,z],[x*.68,.9,z-.32],[x*.74,-1.83,z-.6]],.025)
}
for(let j=0;j<110;j++){
 let x=(j%2?1:-1)*u(.72,3.8),z=u(-22,-7)
 blade([0x305737,0xa1b752,0x709652,0x2e7955][j%4],x,-1.74,z,.22,u(.45,1.12),u(-.95,.95))
 if(j%8===0)ball(R,x,-.65,z,.085,.25,.077)
}
batch()
const wildImg=document.createElement('img'),wildMap=new T.Texture(wildImg)
wildMap.colorSpace=T.SRGBColorSpace;mist.material.map=wildMap
wildImg.onload=()=>wildMap.needsUpdate=true;wildImg.src=plates.jungle
for(const side of [-1,1]){
 const panel=new T.Mesh(new T.PlaneGeometry(14,15.2,32,18),new T.MeshBasicMaterial({map:wildMap,side:T.DoubleSide,color:0xbad4ba}))
 const v=panel.geometry.attributes.position
 const tint=[]
 for(let j=0;j<v.count;j++){
   const x=v.getX(j),y=v.getY(j),edge=smooth((Math.abs(x)-3.5)/3.5)
   v.setZ(j,1.2*cos(x*.19)-edge*(1.8+.32*cos(y*3)))
   tint.push(1,1,1,1-edge*edge)
 }
 panel.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,4))
 panel.material.vertexColors=true;panel.material.transparent=true;panel.material.depthWrite=false
 panel.rotation.y=-side*1.20;panel.position.set(side*4.05,1.4,-14.4);jungle.add(panel)
}
function currentBed(start,end,height,width){
 const geo=new T.PlaneGeometry(width,end-start,56,180),v=geo.attributes.position,colors=[]
 geo.rotateX(-Math.PI/2)
 for(let i=0;i<v.count;i++){
   const x=v.getX(i),z=v.getZ(i)-(start+end)/2,t=-z
   const shore=Math.abs(x+.64*sin(t*.5)+.19*sin(t*.88))-1.78-.58*cos(t*.44)
   const ridge=smooth(shore/3.8),f=sin(x*5+t*.88)*.019+.012*sin(13*x-t*2)
   const h=height(t)+ridge*(.78+.29*cos(x+t*.38))+f
   v.setXYZ(i,x,h,z)
   const col=new T.Color(0x236967).lerp(new T.Color(0x81b7a0),.26+.22*sin(t*.8+x)+f*4)
   col.lerp(new T.Color(0xe5c483),smooth((shore+.48)/.91)).lerp(new T.Color(0x606e40),ridge)
   colors.push(col.r,col.g,col.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 const o=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.36}))
 scene.add(o);return o
}
const stream=currentBed(6,33,t=>-1.68-.82*smooth((t-18)/7),18)
const river=currentBed(65,135,t=>-2.72+1.12*smooth((t-69)/10)-.82*smooth((t-85)/9)+.92*smooth((t-100)/12)-1.5*smooth((t-117)/13),38)
const marsh=currentBed(155,212,t=>-2.78+1.32*smooth((t-158)/10)-.42*smooth((t-191)/14),24)
const veins=new T.Group();scene.add(veins);root=veins
for(let k=0;k<12;k++){
 const side=k%2?1:-1,points=[]
 for(let j=0;j<=40;j++){
   let t=171+j*.82,rise=smooth((t-186)/16)
   const a=k*.54+t*.24
   points.push([side*(.24+k*.15)+.48*sin(a)+rise*.52*cos(a),-1.415+.023*sin(t*2+k)+rise*(1.58+1.24*sin(k)), -t])
 }
 cable([0x5bbdb4,0xebac53,0xf3d981,0xcc5a43][k%4],points,.022+k*.002)
}
batch()
function approach(){
 const open=smooth(pos/.3),pull=smooth((pos-.57)/.52)
 lid.rotation.x=-1.88*open
 caseWorld.visible=pos<1.34;caseWorld.scale.setScalar(1+7*pull**3)
 clouds.rotation.z=clock*.026
 clouds.position.x=1.38*smooth((pos-.43)/.48)
 clouds.position.y=.68*smooth((pos-.46)/.4)
 clouds.scale.y=.47
 clouds.visible=pos<.99
 mist.material.opacity=1-smooth((pos-.78)/.20)
 jungle.visible=stream.visible=pos>.45&&pos<2.53
 river.visible=pos>3.3&&pos<10.55
 marsh.visible=veins.visible=pos>10.5&&pos<16.25
 if(pos<1.55){
   const haze=smooth((pos-.68)/.27)*(1-smooth((pos-.98)/.51))
   scene.fog.near=10-8*haze;scene.fog.far=56-41*haze
   scene.fog.color.lerp(new T.Color(0xcbe6da),haze)
 }
}
