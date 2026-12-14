import * as THREE from 'three';
import {createStreamMembrane, nearestStreamPoint} from '../../../../../integration/stream-membrane.js';
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;document.getElementById('stage').appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x141b1d);scene.fog=new THREE.FogExp2(0x141b1d,.008);
const camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.05,120);
scene.add(new THREE.HemisphereLight(0xfff3df,0x26353a,2.0));const key=new THREE.DirectionalLight(0xffdfb5,3.2);key.position.set(-5,8,4);scene.add(key);const rim=new THREE.DirectionalLight(0xa8d8d0,1.7);rim.position.set(6,2,-4);scene.add(rim);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(36,80,20,40),new THREE.MeshStandardMaterial({color:0x5e6b55,roughness:.95}));ground.rotation.x=-Math.PI/2;ground.position.set(0,-2.25,-14*14.2);scene.add(ground);
const membrane=createStreamMembrane(THREE,{},{fibers:30,roots:12});scene.add(membrane.group);
// Small paper markers at the original F slots; they are only local-study markers, not the real textures.
const paperIds=['F-001','F-002','F-003','F-004','F-005','F-006'];const paperSpec=[[1.7,-1.36,13.06],[-.75,1.53,13.83],[-1.45,-.57,14.23],[1.34,-1.3,15.23],[-1.44,.57,15.84],[.87,-1.22,16.22]];
paperSpec.forEach(([x,y,at],i)=>{const z=-14*at;const card=new THREE.Mesh(new THREE.PlaneGeometry(1.15,1.25),new THREE.MeshStandardMaterial({color:i===3?0xd7e1ee:0xf2ead8,roughness:.8,side:THREE.DoubleSide}));card.position.set(x,y,z);card.rotation.set(-.12,0,.25+.15*i);scene.add(card);const t=new THREE.Vector3(x,y,z);const a=nearestStreamPoint(THREE,membrane.params,t);if(a){const mid=t.clone().lerp(a.pos,.52);mid.y+=.12;const pts=[t,mid,a.pos];scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),12,.012,5,false),new THREE.MeshBasicMaterial({color:0x4b3b2e,transparent:true,opacity:.8})))}});
let pos=13.6;function view(p){pos=p;camera.position.set(0,0,-14*p);camera.lookAt(0,0,-14*(p+1.8));document.getElementById('posLabel').textContent='camera pos '+p.toFixed(2)+' · look forward';}
function disc(v){membrane.rebuild({inputs:{disc:Number(v),imprint:0}});document.getElementById('discVal').textContent=Number(v).toFixed(2);}
document.querySelectorAll('[data-pos]').forEach(b=>b.onclick=()=>view(Number(b.dataset.pos)));document.getElementById('disc').oninput=e=>disc(e.target.value);window.__stream={view,disc,get:()=>membrane.params,membrane};
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
view(13.6);disc(0);renderer.render(scene,camera);function loop(){requestAnimationFrame(loop);renderer.render(scene,camera)}loop();
