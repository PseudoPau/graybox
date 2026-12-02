import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

function texture(seed,normal=false) {
  const n=128,data=new Uint8Array(n*n*4);
  const noise=(x,y)=>{const a=Math.sin(x*127.1+y*311.7+seed)*43758.5453;return a-Math.floor(a);};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++) {
    const i=(y*n+x)*4,v=noise(x,y),strata=Math.sin(y*.7+Math.sin(x*.035)*4);
    data[i]=normal?128+Math.round((v-.5)*40):255;
    data[i+1]=normal?128+Math.round(strata*35):Math.round(140+v*70+strata*25);
    data[i+2]=normal?245:255;data[i+3]=255;
  }
  const t=new THREE.DataTexture(data,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);t.needsUpdate=true;return t;
}
export function makeScene(canvas,fixture,variant,options={}) {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#12191c');scene.fog=new THREE.FogExp2('#12191c',.025);
  const camera=new THREE.PerspectiveCamera(38,1,.03,100);camera.position.set(10,6,12);
  const controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.enableZoom=false;controls.enablePan=false;controls.minDistance=.15;controls.maxDistance=40;
  if(options.explore){controls.mouseButtons.LEFT=null;controls.mouseButtons.RIGHT=THREE.MOUSE.ROTATE;controls.touches.ONE=null;controls.touches.TWO=THREE.TOUCH.ROTATE;}
  scene.add(new THREE.HemisphereLight('#e9e5d5','#2d3b3d',2.7));
  const studio=new THREE.Scene();studio.background=new THREE.Color('#2e393c');
  for(const [x,y,z,w,h,color] of [[-5,5,3,5,7,'#fff1cd'],[5,3,-4,3,6,'#b8d0d8'],[0,8,0,7,2,'#e5e6d7']]){
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));panel.position.set(x,y,z);panel.lookAt(0,0,0);studio.add(panel);
  }
  const pmrem=new THREE.PMREMGenerator(renderer);const environment=pmrem.fromScene(studio,.05);scene.environment=environment.texture;pmrem.dispose();
  const key=new THREE.DirectionalLight('#ffe2b1',5);key.position.set(-5,9,7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-7;key.shadow.camera.right=7;key.shadow.camera.top=7;key.shadow.camera.bottom=-7;key.shadow.normalBias=.025;scene.add(key);
  const rim=new THREE.DirectionalLight('#9fbcc7',3.5);rim.position.set(6,3,-5);scene.add(rim);
  const warm=new THREE.PointLight('#d99573',24,18);warm.position.set(3,-1,5);scene.add(warm);
  const normal=texture(31,true),rough=texture(13);
  const materials=[
    new THREE.MeshStandardMaterial({color:'#d9cfb8',roughness:.9,normalMap:normal,roughnessMap:rough,normalScale:new THREE.Vector2(.5,.5)}),
    new THREE.MeshStandardMaterial({color:'#ae7157',roughness:.42,metalness:.67,normalMap:normal,roughnessMap:rough,normalScale:new THREE.Vector2(.3,.3)}),
    new THREE.MeshPhysicalMaterial({color:'#8caa9b',roughness:.22,metalness:.08,transmission:.42,thickness:.35,ior:1.45,clearcoat:.6}),
    new THREE.MeshStandardMaterial({color:'#587985',roughness:.75,normalMap:normal,normalScale:new THREE.Vector2(.6,.6)})
  ];
  if(options.explore){materials[3].color.set('#67874e');materials[0].color.set('#c6b08a');}
  const wetMaterials=materials.map(m=>{const w=m.clone();w.roughness=.15;w.color.multiplyScalar(.72);return w;});
  const root=new THREE.Group();scene.add(root);
  const meshes=fixture.cells.map((cell,i)=>{
    const g=variant==='a'?new THREE.BoxGeometry(.97,.97,.97,3,3,3):i%3===0?new THREE.IcosahedronGeometry(.58,0):new THREE.BoxGeometry(.24,.85,.72);
    const mesh=new THREE.Mesh(g,materials[cell.material]);mesh.castShadow=true;mesh.receiveShadow=true;
    if(variant==='b')mesh.rotation.set((i*.73)%3,(i*1.3)%3,(i*.21)%2);
    mesh.userData.index=i;root.add(mesh);return mesh;
  });
  // Procedural surface grains: real geometry, always children of the same cells.
  const grainMaterial=new THREE.MeshStandardMaterial({color:'#c1b794',roughness:.95});
  const grains=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.028,0),grainMaterial,fixture.cells.length*6);
  root.add(grains);const dummy=new THREE.Object3D();
  const outline=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(7.1,5.8,8.4)),new THREE.LineBasicMaterial({color:'#bdc5a8',transparent:true,opacity:.14}));scene.add(outline);
  const ground=new THREE.Mesh(new THREE.CircleGeometry(19,80),new THREE.MeshStandardMaterial({color:'#192326',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-4.5;ground.receiveShadow=true;scene.add(ground);
  const halo=new THREE.Mesh(new THREE.RingGeometry(6.7,6.72,128),new THREE.MeshBasicMaterial({color:'#798b82',transparent:true,opacity:.2,side:THREE.DoubleSide}));halo.rotation.x=-Math.PI/2;halo.position.y=-4.48;scene.add(halo);
  let lastProgress=null,lastWorld=null,currentMatter=[],frames=[],lastFrame=performance.now();
  function position(progress,world) {
    const k=1.35-world*.006,focus=new THREE.Vector3(2*k,1.5*k,2.5*k+.48);
    const p=progress*progress*(3-2*progress),target=new THREE.Vector3().lerpVectors(new THREE.Vector3(0,0,0),focus,p);
    const far=new THREE.Vector3(10.6,6.4,13.3),near=focus.clone().add(new THREE.Vector3(.55,.28,.96));
    camera.position.lerpVectors(far,near,p);controls.target.copy(target);camera.lookAt(target);controls.update();
  }
  function update(state,points) {
    currentMatter=points;
    points.forEach((p,i)=>{
      const visible=p.rank>=state.eye&&p.alive!==false,mesh=meshes[i];mesh.position.set(p.x,p.y,p.z);mesh.visible=visible;
      if(options.explore){mesh.scale.setScalar(.3+.7*Math.sqrt(Math.max(0,p.health)));mesh.material=(p.wet>.3?wetMaterials:materials)[p.material];}
      for(let j=0;j<6;j++){
        const a=(i*2.399+j*1.2),b=((i*7+j*13)%97)/97;
        if(variant==='a')dummy.position.set(Math.cos(a)*.41,Math.sin(a)*.41,.49+(b-.5)*.025);
        else if(i%3===0)dummy.position.set(Math.cos(a)*.42,Math.sin(a)*.42,.25).normalize().multiplyScalar(.57);
        else dummy.position.set(Math.cos(a)*.1,Math.sin(a)*.38,.365);
        dummy.position.multiplyScalar(mesh.scale.x).applyQuaternion(mesh.quaternion).add(mesh.position);
        dummy.scale.setScalar(visible?1+(i%3)*.5:0);dummy.rotation.set(i*.2,j,0);dummy.updateMatrix();grains.setMatrixAt(i*6+j,dummy.matrix);
      }
    });
    grains.instanceMatrix.needsUpdate=true;grains.computeBoundingSphere();
    if(state.progress!==lastProgress||state.world!==lastWorld){position(state.progress,state.world);lastProgress=state.progress;lastWorld=state.world;}
  }
  function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.setViewOffset(w,h,options.explore?0:-w*(w>760?.08:0),options.explore?0:h*(w>760?.03:.07),w,h);camera.updateProjectionMatrix();}
  resize();addEventListener('resize',resize);
  function render(){const now=performance.now();frames.push(now-lastFrame);if(frames.length>2400)frames.shift();lastFrame=now;renderer.render(scene,camera);}
  const pose=()=>({camera:camera.position.toArray(),target:controls.target.toArray()});
  const raycaster=new THREE.Raycaster();
  const pick=(x,y)=>{raycaster.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);const hit=raycaster.intersectObjects(meshes.filter(m=>m.visible),false)[0];return hit?{index:hit.object.userData.index,point:hit.point.toArray()}:null;};
  const project=index=>{const v=meshes[index].position.clone().project(camera);return {x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2,visible:meshes[index].visible};};
  return {update,render,pose,pick,project,resetSamples:()=>{frames=[];lastFrame=performance.now();},restore:p=>{camera.position.fromArray(p.camera);controls.target.fromArray(p.target);camera.lookAt(controls.target);controls.update();},setControls:value=>{controls.enabled=value;},stats:()=>({frames:[...frames],renderer:renderer.info.render,webgl:renderer.getContext().getParameter(renderer.getContext().VERSION),matterCount:currentMatter.length,drawCalls:renderer.info.render.calls}),dispose:()=>{controls.dispose();renderer.dispose();}};
}
