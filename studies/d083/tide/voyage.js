import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=x=>document.getElementById(x),C=$('flight'),r=new T.WebGLRenderer({canvas:C,antialias:true}),s=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.03,65)
r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.17
s.add(new T.HemisphereLight(0xfff7e7,0x7a96a2,1.62))
const sun=new T.DirectionalLight(0xffe0ae,3);sun.position.set(-7,12,5);s.add(sun)
const V=T.Vector3,P=0xffedcb,W=0xfffaf0,R=0xe43f21,B=0x122938,A=0x56a8a8,G=0xf5ae34,D=0x07101b,H=0xc37855,L=0x9da576
let seed=83,rand=()=>((seed=seed*16807%2147483647)/2147483647),u=(a,b)=>a+(b-a)*rand(),tau=Math.PI*2,{sin,cos}=Math
let root,sections=[],materials=new Map()
function mat(c){if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:c===G?.3:.79,metalness:c===G?.52:0,side:T.DoubleSide}));return materials.get(c)}
function mesh(g,c,x,y,z,parent=root){let o=new T.Mesh(g,mat(c));o.position.set(x,y,z);parent.add(o);return o}
function box(c,x,y,z,w,h,d){return mesh(new T.BoxGeometry(w,h,d),c,x,y,z)}
function ball(c,x,y,z,a,b=a,d=a){let o=mesh(new T.SphereGeometry(1,16,10),c,x,y,z);o.scale.set(a,b,d);return o}
function rod(c,a,b,t=.035){let q=new V(...a),e=new V(...b).sub(q),m=q.clone().addScaledVector(e,.5),o=mesh(new T.CylinderGeometry(t,t,e.length(),6),c,...m);o.quaternion.setFromUnitVectors(new V(0,1,0),e.normalize());return o}
function hoop(c,x,y,z,a,t=.025){return mesh(new T.TorusGeometry(a,t,6,80),c,x,y,z)}
function cable(c,points,t=.027){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),32,t,5,false),c,0,0,0)}
function batch(){
let map=new Map
for(let o of root.children){o.updateMatrix();let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry;g.applyMatrix4(o.matrix);if(!map.has(o.material))map.set(o.material,[]);map.get(o.material).push(g)}
root.clear();for(let [m,gs] of map)root.add(new T.Mesh(mergeGeometries(gs),m))}
function section(i){if(root)batch();root=new T.Group;s.add(root);root.position.z=-14*i;sections[i]=root}
function coast(c,y,h,width=11){let g=new T.PlaneGeometry(width*2,14.03,50,36),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getY(i);p.setZ(i,h*(.24*sin(x*1.7+z)+.14*sin(z*3+x)+.1*rand()+Math.min(2,Math.abs(x)*.38)))}g.computeVertexNormals();mesh(g,c,0,y,0).rotation.x=-Math.PI/2}
function wheel(x,y,z,a){for(let d of [-.22,.22])hoop(W,x,y,z+d,a,.064)
for(let j=0;j<16;j++){let b=tau*j/16,X=x+a*cos(b),Y=y+a*sin(b);rod(P,[x,y,z],[X,Y,z],.025);box(j%3?G:R,X,Y-.21,z,.39,.34,.54)}
for(let k of [-1,1])rod(B,[x,y,z],[x+k*a*.55,y-a*1.44,z],.09)}
section(1)
let globe=ball(A,0,-.55,0,3.2);let p=globe.geometry.attributes.position
for(let i=0;i<145;i++){let a=u(0,tau),b=u(-1.45,1.45),x=cos(a)*cos(b),y=sin(b),z=sin(a)*cos(b);if(sin(4*x+3*y)+cos(5*z-y)<.35)continue;let o=ball(rand()<.8?L:P,x*3.1,y*3.1-.55,z*3.1,.48,.48,.18);o.quaternion.setFromUnitVectors(new V(0,0,1),new V(x,y,z))}
for(let i=0;i<4;i++){let o=hoop(i==1?G:W,0,-.55,0,3.85+i*.43,.016);o.rotation.x=1.19+i*.15;o.rotation.z=.3;o.rotation.y=.16}
ball(P,-5,2,-3,.63)
section(2);coast(L,-2,1.15)
for(let j=0;j<7;j++){let o=hoop(j==2?R:P,0,-1.4+j*.14,0,1+j*.62,.045);o.rotation.x=1.57}
for(let x of [-2,2]){rod(B,[x,-1,0],[x,1,0]);ball(R,x,1,0,.16)}
section(3);coast(P,-2.7,.69)
for(let j=0;j<52;j++){let x=u(2.5,10)*(j%2?1:-1);ball(W,x,u(-1.8,1.7),u(-6,6),u(.7,2),u(.16,.51),1.6)}
section(4);coast(H,-2.65,.9)
for(let j=0;j<14;j++){let x=(j%2?1:-1)*u(2.8,8),z=u(-5,5),h=u(2.8,6),a=u(.7,1.3);mesh(new T.LatheGeometry([[0,0],[a,.3],[1.2*a,h*.5],[a*.46,h*.85],[a*.47,h],[a*.38,h]].map(q=>new T.Vector2(...q)),24),j%3?H:P,x,-2,z);hoop(B,x,h-2,z,.44*a,.06).rotation.x=1.57}
for(let x of [-2,2]){cable(B,[[x,3,6],[x,1,0],[x,2,-9]]);rod(B,[x,1,0],[x,.45,0]);box(G,x,.25,0,.63,.5,.64)}
section(5);coast(A,-2.45,.4)
for(let i=0;i<85;i++){let x=(i%2?1:-1)*u(2.2,9),z=u(-7,7),h=u(.3,4);rod(H,[x,-2.5,z],[x,h,z],.1);for(let j=0;j<3;j++)ball([L,0x356560,0xb9ca81][j],x,h+j*.42,z,1.23-j*.27,.46,1.25-j*.32)}
for(let x of [-2.4,2.4]){box(B,x,.64,-2,.26,4,.25);box(G,x,2.55,-2,1.25,.16,.6)}
section(6);box(A,0,-1.72,0,35,.1,16)
for(let i=-3;i<=3;i++){let x=i*4;box(H,x+2,-.12,0,.39,4.2,1.1);for(let j=0;j<16;j++){let a=Math.PI*j/16,b=a+Math.PI/16;rod(P,[x+2*cos(a),2*sin(a)-.51,0],[x+2*cos(b),2*sin(b)-.51,0],.28)}}
box(P,0,1.9,0,29,.62,1.4)
for(let x of [-.7,.7])rod(G,[x,-1.63,7],[x,-2.7,-9],.055)
section(7);coast(0x215864,-3,.55);wheel(-3,-.61,0,2.1)
for(let j=0;j<160;j++)ball(A,u(-7,7),u(-3,4),u(-7,7),u(.014,.07))
for(let x of [-.7,.7])rod(G,[x,-2.56,7],[x,-1.43,-7],.055)
section(8);box(A,0,-1.75,0,32,.1,14);wheel(4.3,.13,-1,3.12);wheel(-4.6,-.8,-3,2)
for(let j=0;j<3;j++){let o=hoop([G,P,R][j],0,0,0,1.88+j*.33,.048);o.rotation.y=j*.42}
section(9)
section(10);box(W,0,-3,0,25,.22,19)
for(let x of [-1,1]){box(0x050608,x*1.58,0,0,2.94,6,.13);rod(R,[x*.11,-3,.08],[x*.11,3,.08],.017)}
section(11)
for(let j=0;j<16;j++)for(let sign of [-1,1]){let o=box([P,W,H,P][j%4],sign*(1.66+.12*j),0,3-j*.62,.09,9,8);o.rotation.y=sign*(.1+.19*sin(.48*j));o.rotation.z=.18*sin(j)}
section(12);coast(P,-2,.47)
for(let j=0;j<290;j++){let x=(j%2?1:-1)*u(1.15,6);ball([R,H,B,A,P][j%5],x,u(-2,2.6),u(-7,7),u(.04,.36))}
for(let j=13;j<=15;j++){section(j)
for(let i=0;i<(j===15?84:26);i++){let a=tau*i/(j===15?84:26),pts=[]
for(let k=0;k<14;k++){let b=a+.38*sin(k*.53),d=1.85+.55*cos(k*.86+i*.13)+.5*sin(a*6)+.38*rand();pts.push([d*cos(b)*(j===15?1.9:1),d*sin(b),7-k*1.08])}
cable([P,H,R,W,A,P][i%6],pts,j===15?.052:.035);if(i%3===0)ball(G,...pts[5],.106)}
}
section(16);box(A,0,-1.42,0,54,.08,26)
for(let j=0;j<11;j++)hoop(P,0,-1.36,0,.6+j*.43,.012).rotation.x=1.571
for(let x of [-3,3])rod(H,[x,-2,-3],[x*.76,8,-3],.29)
batch()

const names='雨停之前 玻璃舱 两张大陆 云层背面 烧制群山 悬在树上的河 红车经过 水下双轨 停摆的乐园 黑色正方形 一道纸缝 纸的背面 潮湿的颜料 断开的线 支流 展开 余波 纸船 桌面 旅程手记 归来 第一笔'.split(' ')
const hints=['工作停了很久。桌上只剩一只压着图纸的工具箱。','沿行星上缘靠近。试着拖动画面，看轨道从哪里穿过。','转动海图，让两个红色图钉落进空心圆。','第三个图钉落在了云层下方。','吊桶离开窑口，索道向森林深处延伸。','顺着树冠下的水色，寻找桥的入口。','等一辆车穿过桥面。它的颜色会在水下再次出现。','铁轨没入水中，轮缘还露在泥沙外。','转动取景环，让红色刻线落回顶部。','靠近黑面，观察它的边缘，再退回来。','沿着窄缝进去。','一张纸，原来有这么厚。','颜料沿潮湿的纤维聚拢。','拖动红线末端，接到对面的空心触点。','刚才接通的那股颜色，流到了这里。','沿着折叠的纹路继续。','水面上的影子像一对桌腿。']
const log=$('log'),scope=$('scope'),q=scope.getContext('2d'),bookmarks=new Set(),visited=new Set(),rgb=[0xc5d2cd,0x102034,0xb4d6df,0xe8ded0,0xe9b582,0x80a99d,0xadd3cf,0x12445c,0xaadbd7,0xe7dfd0,0xf6e7cf,0x57493c,0xd3967b,0x282837,0x212539,0x42324b,0x95c3bf]
let i=0,pos=0,from=0,when=0,busy=false,press=null,yaw=0,pitch=0,phase=0,dial=0,near=0,finished=false,cool=0,anim=0
const gate=()=>[2,8,13].includes(i)&&!bookmarks.has(i)
const toolbox=new T.Group();s.add(toolbox);root=toolbox
box(0x607378,0,-.12,0,3.9,1.57,1.72);box(0x879493,0,.74,0,4,.39,1.79)
for(let x of [-1.37,1.37]){box(G,x,.48,.914,.29,.61,.072);box(B,x,.45,.965,.19,.09,.05)}
for(let x of [-.54,.54])box(B,x,1.07,0,.095,.32,.1)
box(B,0,1.22,0,1.17,.11,.12);box(H,0,-1.04,0,13,.22,6)
let sheet=box(P,0,0,1.02,2.74,1.62,.025);sheet.rotation.z=-.14
for(let x=-6;x<=6;x+=2)box(P,x,1,-3,.11,10,.16)
for(let y=-1;y<=5;y+=2)box(P,0,y,-3,17,.11,.16)
const rain=[];for(let j=0;j<120;j++)rain.push(box(W,u(-6,6),u(-2,6),-3.13,.008,u(.05,.28),.008))
root=sections[6];let car=box(R,0,2.51,0,1.35,.59,.62)
root=sections[9];const black=box(0x030406,0,0,-1,6,6,.08)
root=sections[13];const thread=rod(R,[-1,0,0],[1,0,0],.034)
root=sections[14];const flow=ball(R,0,0,0,.16)
let stars=new T.BufferGeometry();stars.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:3600},()=>u(-27,27)),3));let sky=new T.Points(stars,new T.PointsMaterial({size:.044,color:W}));sky.position.z=-20;s.add(sky)
s.background=new T.Color();s.fog=new T.Fog(0xffffff,8,26)
function map(){log.innerHTML='<small>航行记录　 ·　点击收起</small><br>'+names.map((n,j)=>(j===i?'▶ ':visited.has(j)?'● ':'○ ')+String(j).padStart(2,'0')+'　'+(visited.has(j)?n:'·····')+(bookmarks.has(j)?'　✦':'')).join('<br>');log.hidden=!log.hidden}
log.onclick=$('journal').onclick=$('roomMap').onclick=map
$('audioToggle').onclick=()=>{$('sound').click();$('audioToggle').textContent=$('sound').textContent}
function label(){
 $('index').textContent=String(i).padStart(2,'0')+' / 21　　'+(i?'10 ^ '+(10-i):'序')
 $('sceneName').textContent=names[i];$('msg').textContent=gate()?hints[i]:bookmarks.has(i)?({2:'错位的第三点，指向盆地。',8:'环心框住了远处的黑面。',13:'液滴开始穿过断点。',9:'黑面有一道窄缝。'}[i]||hints[i]):hints[i]
 $('helm').textContent=busy?'航行中…':!i?['移开图纸','打开搭扣','进入行星仪'][phase]:gate()?i===13?'牵引一格':'旋转一格':i===9&&!bookmarks.has(9)?near?'退回观察':'靠近':i===16?'循波靠岸':'向前　→'
 $('reverse').disabled=busy||(!i&&!phase);$('helm').disabled=busy
 scope.hidden=busy||!gate()
}
function start(j,instant=false){
 i=j;from=pos;when=performance.now();busy=!instant;near=0;yaw=pitch=0;dial=i===2?-1.5:i===8?1.8:0;press=null;log.hidden=true
 if(!i)phase=0
 if(instant){pos=i;visited.add(i)}
 label();tone(196*2**((j%8)/12))
}
function solve(value){
 dial=value
 if(i===13?dial>=.965:Math.abs(Math.atan2(sin(dial),cos(dial)))<.09){bookmarks.add(i);tone(660);label();press=null}
}
function step(dir=1){
 if(busy||!log.hidden||finished||performance.now()<cool)return
 cool=performance.now()+135
 if(dir<0){if(i)start(i-1);else{phase=Math.max(0,phase-1);label()}return}
 if(!i&&phase<2){phase++;tone(290+phase*70);label();return}
 if(gate()){solve(i===13?dial+.2:dial+(i===2?.3:-.3));return}
 if(i===9&&!bookmarks.has(i)){if(!near)near=1;else{near=0;bookmarks.add(9)}label();return}
 if(i===16){finished=true;$('trip').hidden=true;$('roomMap').hidden=false;enter(0);return}
 start(i+1)
}
window.alphaStage=j=>{if(!finished)return;i=[17,17,17,18,18,18,18,18,19,19,20,21][j];visited.add(i);log.hidden=true;$('num').textContent=i+' / 21　·　'+names[i];$('bar').style.width=i/21*100+'%';$('back').disabled=false}
window.alphaReset=()=>{finished=false;visited.clear();bookmarks.clear();$('trip').hidden=false;$('roomMap').hidden=true;enter(0);start(0,true)}
window.alphaBack=()=>{finished=false;$('trip').hidden=false;$('roomMap').hidden=true;start(16,true)}
$('reset').onclick=window.alphaReset
$('helm').onclick=()=>step();$('reverse').onclick=()=>step(-1)
window.addEventListener('keydown',e=>{
 if(e.key.toLowerCase()==='m'){map();e.stopImmediatePropagation();return}
 if(!log.hidden){if(e.key==='Escape')map();e.stopImmediatePropagation();return}
 if(finished)return
 e.stopImmediatePropagation();if(e.repeat)return
 if(['ArrowRight','ArrowUp',' ','Enter','ArrowLeft','ArrowDown'].includes(e.key)){e.preventDefault();step(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1)}
},true)
let wheelAt=0
window.addEventListener('wheel',e=>{if(finished)return;e.stopImmediatePropagation();let t=performance.now(),gap=t-wheelAt;wheelAt=t;if(gap>220&&!gate())step(e.deltaY>0?1:-1)},true)
for(let el of [C,scope]){
 el.onpointerdown=e=>{if(busy)return;el.setPointerCapture(e.pointerId);press=[e.clientX,e.clientY,yaw,pitch,dial]}
 el.onpointermove=e=>{if(!press)return;let dx=e.clientX-press[0],dy=e.clientY-press[1]
 if(gate())solve(i===13?Math.max(0,press[4]+dx/(scope.clientWidth*.6)):press[4]+dx*.014)
 else {yaw=Math.max(-.82,Math.min(.82,press[2]-dx*.003));pitch=Math.max(-.48,Math.min(.48,press[3]+dy*.003))}}
 el.onpointercancel=el.onpointerup=()=>{press=null}
}
function puzzle(){
 q.clearRect(0,0,500,500);q.save();q.translate(250,250);q.shadowColor='#102733';q.shadowBlur=5;q.lineWidth=4
 function circle(x,y,r,c,fill=false){q.beginPath();q.arc(x,y,r,0,tau);q.fillStyle=q.strokeStyle=c;fill?q.fill():q.stroke()}
 if(i===13){q.strokeStyle='#f84624';q.lineWidth=9;q.beginPath();q.moveTo(-150,0);q.lineTo(-150+300*dial,0);q.stroke();circle(150,0,22,'#fff');circle(-150+300*dial,0,14,'#fc4c23',true)}
 else{circle(0,0,190,'#fff3ca');for(let j=0;j<48;j++){q.rotate(tau/48);q.fillStyle='#fff7cb';q.fillRect(192,-1,j%4?7:18,3)}
 for(let a of i===2?[0,2.3]:[0]){circle(190*sin(a),-190*cos(a),19,'white');circle(190*sin(a+dial),-190*cos(a+dial),13,'#ff4424',true)}}
 q.restore()
}
function render(t){
 requestAnimationFrame(render);if(finished)return
 if(innerWidth!==C.clientWidth||C.width!==Math.floor(innerWidth*Math.min(devicePixelRatio,1.5))||C.height!==Math.floor(innerHeight*Math.min(devicePixelRatio,1.5))){r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.setSize(innerWidth,innerHeight,false)}
 let a=Math.min(1,(t-when)/1850);a=Math.max(0,a);if(busy){pos=from+(i-from)*a*a*(3-2*a);if(a>=1){busy=false;visited.add(i);label()}}
 let j=Math.floor(pos),k=Math.min(j+1,16),f=pos-j
 s.background.setHex(rgb[j]).lerp(new T.Color(rgb[k]),f);s.fog.color.copy(s.background);s.fog.near=10;s.fog.far=pos<1.4?42:27
 toolbox.visible=pos<.5;sheet.position.x+=(phase?-4.4-sheet.position.x:-sheet.position.x)*.1
 toolbox.position.y+=((phase===2?-2.3:0)-toolbox.position.y)*.07
 for(let o of rain)o.position.y= o.position.y< -2?6:o.position.y-.048
 sky.visible=pos>.48&&pos<1.75
 sections.forEach((o,n)=>o.visible=pos>.45&&n>=pos-.7&&n<pos+1.85)
 car.position.x=6*sin(t*.00085);black.position.x+=((pos>9.12?-7:0)-black.position.x)*.15
 thread.visible=bookmarks.has(13);flow.visible=bookmarks.has(13);flow.position.set(.45*sin(t*.002),.45*cos(t*.002),7-(t*.003%14))
 sections[15].scale.x=1+.42*Math.max(0,1-Math.abs(pos-15))
 cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?76:55;cam.updateProjectionMatrix()
 anim+=(near-anim)*.075
 let y=pos<.5?1.65:pos<2?4.4*sin(Math.PI*Math.max(0,pos-1))**2:pos>6&&pos<8?-1.25*sin((pos-6)*Math.PI/2):0
 cam.position.set(0,y+.035*sin(t*.001),pos<.5?7:9-pos*14-anim*6.3)
 cam.rotation.order='YXZ';cam.rotation.set((pos<.5?-.22:pos>1&&pos<2?-.36*sin(Math.PI*(pos-1)):0)+pitch,yaw,0)
 r.render(s,cam);if(!scope.hidden)puzzle()
}
start(0,true);requestAnimationFrame(render)

