// Hinged drafting case with a reversible wet-on-paper transition.
toolbox.visible=sky.visible=false
sections[1].clear()
const caseWorld=new T.Group(),lid=new T.Group(),jungle=new T.Group()
scene.add(caseWorld,jungle);caseWorld.add(lid)
caseWorld.position.z=-6
root=caseWorld
// Local +Z is the open top. The eye travels from the front edge to the lid normal.
const tray=new T.Group();caseWorld.add(tray);root=tray
box(0x686967,0,0,-1.13,12,8.2,.24)
for(const side of [-1,1]){
 box(0x777b7b,side*5.86,0,-.36,.28,8.2,1.52)
 box(0xbabbb8,side*5.86,0,.42,.28,8.2,.045)
 box(0x737879,0,side*3.98,-.36,11.5,.24,1.52)
 box(0xbabbb8,0,side*3.98,.42,11.5,.24,.045)
 for(let i=0;i<4;i++)rod([0x8a312c,0xca923f,0x263945,0xb69768][i],[side*5.53,-3.51+i*.07,.15],[side*5.53,2.8+i*.18,.15],.09)
}
box(0x393932,0,0,-.08,11.5,7.75,.16)
for(let i=0;i<4;i++)box(0xcebd9f,0,0,.035+.048*i,10.78,7.23,.044).rotation.z=.006*(i-2)
box(0x948171,0,0,-1.36,140,140,.2)
for(let i=-16;i<=16;i++)box(0x807065,0,i*3.35,-1.25,115,.026,.01)
for(let i=0;i<4;i++)box(i%2?0xe5e0d6:0xd2d0c9,-7,2,-1.22+.024*i,8.3,12,.022).rotation.z=.13+i*.06
rod(0x984234,[7,-4,-1.13],[8,3,-1.13],.105)
rod(0xf6d6ab,[8,3,-1.13],[8.08,3.55,-1.13],.067)
for(const x of [-3.75,3.75]){
 rod(0xba8c52,[x-.62,4.07,.45],[x+.62,4.07,.45],.14)
 box(0xa67d43,x,-4.15,.04,.75,.12,.88)
 box(0x58442b,x,-4.24,.02,.37,.08,.41)
 box(0x393938,x*.4,-4.47,-.34,.25,.87,.24)
}
rod(0x302c29,[-1.61,-4.88,-.34],[1.61,-4.88,-.34],.165)
batch()
lid.position.set(0,4.1,.65);root=lid
box(0x848989,0,-4.1,0,12.12,8.22,.38)
box(0x999d9c,0,-4.1,.2,12,8.14,.04)
box(0x535958,0,-4.1,-.2,11.65,7.84,.03)
for(let side of [-1,1]){
 box(0x797f80,0,-4.1+side*3.42,.24,11.25,.09,.065)
 box(0x797f80,side*5.58,-4.1,.24,.09,6.86,.065)
 box(0xa67d43,side*3.75,-8.25,.04,.75,.1,.34)
}
box(0x484d4e,0,-4.1,.24,2.2,.88,.04)
box(0xc3ac79,0,-4.1,.27,2,.68,.03)
for(let i=0;i<12;i++)box(0x483e35,-.79+i*.14,-4.29,.29,.025,i%3?.1:.23,.02)
batch()
const planImg=document.createElement('img'),planMap=new T.Texture(planImg)
planMap.colorSpace=T.SRGBColorSpace
planImg.onload=()=>planMap.needsUpdate=true;planImg.src=plates.plan
const wash=new T.ShaderMaterial({
 uniforms:{drawing:{value:planMap},forest:{value:null},t:{value:0}},
 transparent:true,depthWrite:false,
 vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 q;uniform sampler2D drawing,forest;uniform float t;
 float hash(vec2 p){return fract(sin(dot(p,vec2(34.19,71.97)))*4258.4);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}

 void main(){
 vec2 p=(q-vec2(.481,.531))*vec2(1.5,1.);
 float d=max(abs(p.x),abs(p.y))-.077;
 float f=.48*noise(p*11.)+.28*noise(p*33.)+.16*noise(p*96.)+.08*noise(p*260.);
 float bank=abs(p.y-.022*sin(27.*p.x));
 float dist=length(max(abs(p)-.077,0.))+.18*(f-.5)-.094*exp(-bank*24.);
 float seed=(1.-smoothstep(-.002,.001,d))*smoothstep(.31,.44,t);
 float reach=smoothstep(.45,.84,t)*1.19-.19;
 float ink=max(seed,1.-smoothstep(reach-.045,reach+.014,dist));
 vec3 paper=texture2D(drawing,q).rgb;
 vec3 trees=texture2D(forest,vec2(.5)+p*vec2(.66,.83)+.002*sin(20.*p.yx+t*15.)).rgb;
 vec3 pigment=mix(paper*vec3(.24,.62,.41),trees*(.58+paper*.65),smoothstep(.39,.68,t));
 float lift=smoothstep(.797,1.03,t);
 float alpha=1.-smoothstep(.0,.53,lift-.64*length(p)-.16*(f-.5)-.08);
 gl_FragColor=vec4(mix(paper,mix(pigment,trees,smoothstep(.69,.82,t)),ink),alpha);
 #include <colorspace_fragment>
 }`})
const chart=new T.Mesh(new T.PlaneGeometry(10.74,7.16),wash)
chart.position.z=.215;chart.renderOrder=50;caseWorld.add(chart)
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
wildMap.colorSpace=T.SRGBColorSpace;wash.uniforms.forest.value=wildMap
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
 lid.rotation.x=-1.98*smooth(pos/.255)
 caseWorld.visible=pos<1
 const cover=1+Math.max(1,cam.aspect*.96,1.4/cam.aspect)*smooth((pos-.675)/.123)
 caseWorld.scale.set(cover,cover,1)
 tray.visible=lid.visible=pos<.798
 wash.uniforms.t.value=pos
 jungle.visible=stream.visible=pos>.45&&pos<2.53
 river.visible=pos>3.3&&pos<10.55
 marsh.visible=veins.visible=pos>10.5&&pos<16.25
 if(pos<1.55){
   const haze=smooth((pos-.68)/.27)*(1-smooth((pos-.98)/.51))
   scene.fog.near=10-8*haze;scene.fog.far=56-41*haze
   scene.fog.color.lerp(new T.Color(0xcbe6da),haze)
 }
}
