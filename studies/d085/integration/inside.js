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
const planImg=document.createElement('img')
planImg.src=plates.plan||globalThis.grayboxPlan
const wash=new T.ShaderMaterial({
 uniforms:{drawing:{value:null},forest:{value:null},t:{value:0}},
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
// A single longitudinal profile. Station distance increases towards -Z.
const levels=[[6,-1.68],[18,-1.68],[28,-1.54],[42,-2.15],[55,-1.98],[69,-2.32],[80,-1.6],[85,-1.6],[96,-2.42],[100,-2.42],[112,-1.5],[123,-1.49],[137,-1.48],[160,-1.41],[172,-1.46],[191,-1.46],[205,-1.88],[222,-1.46],[238,-1.82]]
function waterline(t){
 for(let j=1;j<levels.length;j++){
  const [b,y]=levels[j],[a,x]=levels[j-1]
  if(t<=b)return x+(y-x)*smooth((t-a)/(b-a))
 }
 return -1.82
}
for(let j=2;j<=5;j++)for(const o of sections[j].children){
 // Batched coast is the only surface of this tessellation in these stations.
 if(o.geometry?.attributes.position.count===50*36*6)o.visible=false
}
const pulse={value:0}
const depositField={disc:{value:0},imprint:{value:0}}
if(typeof window!=='undefined')window.__dshDeposit=depositField
const satin=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.65})
satin.onBeforeCompile=shader=>{
 shader.uniforms.tideTime=pulse;shader.uniforms.wavePrint={value:paints.wave};shader.uniforms.depositDisc=depositField.disc;shader.uniforms.depositImprint=depositField.imprint
 shader.vertexShader='varying vec3 bed;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbed=position;')
 shader.fragmentShader='uniform sampler2D wavePrint; uniform float tideTime; uniform float depositDisc; uniform float depositImprint; varying vec3 bed;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
 #include <roughnessmap_fragment>
 float s=-bed.z,x=bed.x;
 float shore=abs(x+.64*sin(s*.5)+.19*sin(s*.88))-1.78-.58*cos(s*.44);
 float wet=1.-smoothstep(-.42,.52,shore);
 float a=s*12.+sin(x*2.7+s*2.)+.45*sin(x*12.+s*9.)+tideTime*1.3;
 float b=sin(s*32.-tideTime*2.+sin(x*6.))*0.35+sin(a);
 float fleck=fract(sin(dot(floor(bed.xz*vec2(59.,310.)),vec2(23.17,78.3)))*37852.);
 float paper=smoothstep(173.,205.,s);
 float thread=sin(x*117.+sin(s*1.5+x*4.)*3.);
 diffuseColor.rgb*=.93+.13*fleck+.05*thread*paper;
 vec2 plateUV=vec2(x*.105+.52+.005*b,s*.093-.012*tideTime);
 vec4 woodcut=texture2D(wavePrint,1.-abs(mod(plateUV,2.)-1.));
 float layer=smoothstep(61.,84.,s)*(1.-smoothstep(111.,126.,s))*wet;
 diffuseColor.rgb=mix(diffuseColor.rgb,woodcut.rgb,.74*layer*woodcut.a);
 float depMask=smoothstep(152.,170.,s)*(1.-smoothstep(206.,226.,s))*wet;
 float dir=clamp(depositImprint,-1.,1.);
 float depWave=sin(s*7.2+x*2.15+dir*1.8+tideTime*.55);
 float depBands=smoothstep(-.25,1.,depWave+dir*.22*sin(x*1.3+s*.18));
 float depStroke=smoothstep(.55,.92,sin(x*3.1+s*.75+dir*1.4));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.32,.17),depMask*depositDisc*(.24+.16*dir)*depBands);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.33,.34),depMask*depositDisc*(.16-.08*dir)*(1.-depBands)*depStroke);
 float glint=smoothstep(.97,1.34,b)*wet*smoothstep(-.65,.87,sin(x*5.+s)+.46*sin(x*19.-s));
 diffuseColor.rgb+=vec3(.19,.165,.103)*glint*(1.-paper);
 roughnessFactor=mix(.91,.29+.085*b,wet*(1.-paper*.88));
 `)
}
const bedGeo=new T.PlaneGeometry(38,232,120,980),bedV=bedGeo.attributes.position,bedColors=[]
bedGeo.rotateX(-Math.PI/2)
const pigmentPalette=DEPOSIT_PALETTE.map(c=>new T.Color(c))
for(let i=0;i<bedV.count;i++){
 const x=bedV.getX(i),t=122-bedV.getZ(i)
 const shore=Math.abs(x+.64*sin(t*.5)+.19*sin(t*.88))-1.78-.58*cos(t*.44)
 const ridge=smooth(shore/3.8),f=sin(x*5+t*.88)*.019+.012*sin(13*x-t*2)
 const black=smooth((t-119)/18)*(1-smooth((t-153)/14)),sand=smooth((t-154)/15),fiber=smooth((t-185)/29)
 const h=waterline(t)+ridge*(.78+.29*cos(x+t*.38))+f
 bedV.setXYZ(i,x,h,-t)
 const [deep,pool,bank,moss,coal,rust,ochre,jade,linen]=pigmentPalette
 const col=deep.clone().lerp(pool,.31+.22*sin(t*.8+x)+f*4)
 col.lerp(bank,smooth((shore+.48)/.91)).lerp(moss,ridge)
 col.lerp(coal,black*.97).lerp(rust,black*.34*smooth((shore+.8)/.54)*(1-ridge))
 const dye=sin(x*3.3+t*.32+sin(t*.65+x))+.6*cos(x*2-t*.46)+f*5
 const deposit=depositionAtPos(t/14)
 col.lerp(jade,sand*.45).lerp(ochre,sand*smooth((dye+.41)/1.3)).lerp(rust,sand*smooth((dye-.68)/.9)).lerp(linen,fiber*.89)
 col.lerp(deep,.12*deposit).lerp(rust,.12*deposit*smooth((dye-.45)/.9))
 bedColors.push(col.r,col.g,col.b)
}
bedGeo.setAttribute('color',new T.Float32BufferAttribute(bedColors,3));bedGeo.computeVertexNormals()
const river=new T.Mesh(bedGeo,satin);scene.add(river)
const veins=new T.Group();scene.add(veins);root=veins
for(let k=0;k<12;k++){
 const side=k%2?1:-1,points=[]
 for(let j=0;j<=40;j++){
   let t=164+j*1.06,rise=smooth((t-184-k*.53)/15),bud=smooth((t-165-(k*7%13))/5)
   const a=k*.54+t*.24
   points.push([side*(.24+k*.15)+.48*sin(a)+rise*.52*cos(a),waterline(t)-.29+.33*bud+.023*sin(t*2+k)+rise*(1.98+1.26*sin(k))-.9*smooth((t-201)/5), -t])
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
 jungle.visible=pos>.45&&pos<2.53
 river.visible=pos>.69&&pos<17.83; pulse.value=clock
 veins.visible=pos>10.5&&pos<12.35
 if(pos<1.92){
   const haze=smooth((pos-.68)/.27)*(1-smooth((pos-.98)/.51))
   scene.fog.near=10-8*haze;scene.fog.far=56-41*haze-27*smooth((pos-1.35)/.57)
   scene.fog.color.lerp(new T.Color(0xcbe6da),haze)
 }
}
// A palimpsest on the original drawing. Keep the underlying scan intact.
const vellum=document.createElement('canvas');vellum.width=1536;vellum.height=1024
const archiveMap=new T.CanvasTexture(vellum);archiveMap.colorSpace=T.SRGBColorSpace
function overprint(){
 if(!planImg.naturalWidth)return
 const g=vellum.getContext('2d')
 g.drawImage(planImg,0,0,1536,1024)
 g.save();g.globalCompositeOperation='multiply'
 for(const d of db.drawings.slice(-18)){
   const age=db.run-d.run, x=42+((d.at-2.39)/13)*918,y=d.run%2?616:64+(d.run*73)%88
   g.save();g.translate(x,y);g.rotate(.044*sin(d.run*4))
   g.globalAlpha=age===1?.93:Math.max(.13,.53/Math.sqrt(age))
   trace(g,d.lines,532,266)
   g.font='italic 18px Georgia';g.fillStyle='#99391f';g.fillText('Nº '+String(d.run).padStart(2,'0'),0,292)
   g.restore()
 }
 g.restore();archiveMap.needsUpdate=true;wash.uniforms.drawing.value=archiveMap
}
planImg.onload=overprint;overprint()
// Sweep the player's line through space like a bent, lacquered copper wire.
function wire(d){
 const output=new T.Group(),pieces=[]
 const enamel=new T.MeshStandardMaterial({color:0xb33119,metalness:.21,roughness:.39,emissive:0x421005})
 for(const line of d){
   const pts=[]
   for(let i=0;i<line.length;i++){
     const [x,y]=line[i],pt=new T.Vector3(x-.5,(.5-y)*.5,.046*sin(x*5+y*3))
     if(!pts.length||pt.distanceTo(pts[pts.length-1])>.003)pts.push(pt)
   }
   if(pts.length<2)continue
   const path=new T.CatmullRomCurve3(pts)
   pieces.push(new T.TubeGeometry(path,Math.min(720,Math.max(16,pts.length*2)),.009,7,false))
 }
 if(!pieces.length)pieces.push(new T.SphereGeometry(.02,8,6))
 const g=mergeGeometries(pieces);pieces.forEach(p=>p.dispose())
 output.add(new T.Mesh(g,enamel))
 return {root:output,update(){},dispose(){g.dispose();enamel.dispose()}}
}
// A cut through the paint. The two banks separate, exposing a raking light.
const scarPhoto=document.createElement('img'),scarTex=new T.Texture(scarPhoto)
scarTex.colorSpace=T.SRGBColorSpace
scarPhoto.onload=()=>scarTex.needsUpdate=true;scarPhoto.src=plates['A-003']
const cleft=new T.Group();scene.add(cleft)
const slope=[[141,1.08,7],[144,1.26,6],[146,1.87,4.8],[148,3.4,3.9],[151,5.6,5.8],[154,4.7,4.2],[157,2.26,3.5],[159,2.05,2.4],[163,4.8,1.5],[167,7,.35]]
for(const side of [-1,1]){
 const points=[],uv=[],idx=[],rim=[],back=[]
 for(let i=0;i<slope.length;i++){
   const [t,r,h]=slope[i],bend=side===1?1.4*sin(i*.92):0
   const x=side*(r+bend),top=h-.78+side*.52*sin(i*2)
   const lip=x-side*(.26+.42*cos(i*1.6))
   points.push(x,-2.8,-t,lip,top,-t)
   uv.push(.14+.7*i/9,.18,.14+.7*i/9,.81)
   rim.push([lip,top,-t]);back.push([x,-1.26+.12*cos(i),-t])
   const a=i*2
   if(i)idx.push(a-2,a-1,a,a-1,a+1,a)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 const m=new T.MeshStandardMaterial({map:scarTex,side:T.DoubleSide,roughness:.84,color:side<0?0xedc0a1:0xa7bcd4,emissive:side<0?0x180f10:0x111822,bumpMap:scarTex,bumpScale:.075})
 cleft.add(new T.Mesh(g,m))
 root=cleft
 for(let i=1;i<rim.length;i++){
   rod(0x724438,rim[i-1],rim[i],.064)
   rod(0xb34521,back[i-1],back[i],.039)
 }
}
// Thin sections of underpainting cut across the cavity, leaving the flight path clear.
root=cleft
for(let j=0;j<13;j++){
 const t=144+j*1.44,a=.46*sin(j*.62),h=3.35+.82*cos(.68*j)
 const beam=box(j===6?0xb84626:0x332b2c,0,h,-t,13,.24+j%3*.13,.58)
 beam.rotation.z=a;beam.rotation.y=.24*sin(j*.71)
 if(j%3===1)box(0xbb8250,0,h-.2,-t+.29,12,.033,.043).rotation.copy(beam.rotation)
}
const wick=new T.PointLight(0xffae70,23,10,2)
wick.position.set(-2.3,1.6,-151);cleft.add(wick)
const skylight=new T.PointLight(0xc0e7e7,14,9,2)
skylight.position.set(1.1,2.2,-157);cleft.add(skylight)
