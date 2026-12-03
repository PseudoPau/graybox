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
    if(options.explore&&variant==='a'){
      const v=g.attributes.position;
      for(let j=0;j<v.count;j++){
        const x=v.getX(j),y=v.getY(j),z=v.getZ(j),n=Math.sin(x*19+y*37+z*53+i*3.1)*.025;
        v.setXYZ(j,x*(1+n),y*(1+n),z*(1+n));
      }
      g.computeVertexNormals();
    }
    const mesh=new THREE.Mesh(g,options.explore?materials[cell.material].clone():materials[cell.material]);mesh.castShadow=true;mesh.receiveShadow=true;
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
  // These layers only belong to the disposable reaction study; WIP remains unchanged.
  const faceDirections=[new THREE.Vector3(0,1,0),new THREE.Vector3(0,-1,0),new THREE.Vector3(1,0,0),new THREE.Vector3(-1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(0,0,-1)];
  const seeds=options.explore?new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.065,1),new THREE.MeshStandardMaterial({color:'#dfb77a',roughness:.8}),meshes.length*6):null;
  const leaves=options.explore?new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:'#89ad62',roughness:.7}),meshes.length*6):null;
  const cracks=options.explore?meshes.map(()=>{
    const vertices=[];
    for(const direction of faceDirections){
      const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),direction);
      for(const [a,b] of [[[-.34,.3,.51],[-.04,.06,.51]],[[-.04,.06,.51],[.12,-.29,.51]],[[-.04,.06,.51],[.3,.18,.51]]]){
        for(const p of [a,b])vertices.push(...new THREE.Vector3(...p).applyQuaternion(q).toArray());
      }
    }
    const crack=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(vertices,3)),new THREE.LineBasicMaterial({color:'#3c3325',transparent:true,opacity:0}));root.add(crack);return crack;
  }):[];
  if(seeds){root.add(seeds,leaves);seeds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);}
  const target=options.explore?new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04,1.04,1.04)),new THREE.LineBasicMaterial({color:'#e3c48d',transparent:true,opacity:.65,depthTest:true})):null;
  if(target){target.visible=false;root.add(target);}
  const motes=options.explore?Array.from({length:72},()=>{
    const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.045,0),new THREE.MeshBasicMaterial({transparent:true,opacity:0}));m.visible=false;scene.add(m);return {mesh:m,life:0,velocity:new THREE.Vector3()};
  }):[];
  let moteCursor=0,focusIndex=null,focusTool='touch';
  function focus(hit,tool){
    if(!target)return;
    focusIndex=hit?.index??null;focusTool=tool;
    target.visible=focusIndex!==null;
    if(target.visible){const mesh=meshes[focusIndex];target.position.copy(mesh.position);target.quaternion.copy(mesh.quaternion);target.scale.copy(mesh.scale);target.material.color.set(tool==='wet'?'#8dc9d4':tool==='seed'?'#b6d185':'#e3c48d');}
  }
  function impact(hit,tool){
    if(!motes.length||!hit)return;
    const colors={touch:'#dfc8a2',wet:'#91cad9',seed:'#b5d47e',fracture:'#d4b38b',germinate:'#b5d47e',sprout:'#b5d47e','seed-failed':'#9a8265'};
    for(let j=0;j<(tool==='fracture'?16:5);j++){
      const m=motes[moteCursor++%motes.length],a=moteCursor*2.399;
      m.life=1;m.mesh.visible=true;m.mesh.position.fromArray(hit.point);m.mesh.material.color.set(colors[tool]||colors.touch);
      m.velocity.set(Math.sin(a)*.5,.3+(j%4)*.14,Math.cos(a)*.5);m.mesh.scale.setScalar(tool==='fracture'?1.4:.7);
    }
  }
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
      if(options.explore){
        if(mesh.userData.material!==p.material){mesh.material.dispose();mesh.material=materials[p.material].clone();mesh.userData.material=p.material;}
        mesh.scale.setScalar(p.material===3?.15+.65*(p.growth||0):.48+.52*Math.sqrt(Math.max(0,p.health)));
        const material=mesh.material,base=materials[p.material];
        material.color.copy(base.color).multiplyScalar(1-p.wet*.43);material.roughness=base.roughness*(1-p.wet*.83);
        if(material.metalness!==undefined)material.metalness=base.metalness;
        const crack=cracks[i];crack.position.copy(mesh.position);crack.quaternion.copy(mesh.quaternion);crack.scale.copy(mesh.scale);crack.visible=visible&&p.material!==3&&(p.scar||0)>.025;crack.material.opacity=Math.min(.9,(p.scar||0)*2);
        faceDirections.forEach((direction,j)=>{
          const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction).premultiply(mesh.quaternion);
          dummy.position.copy(direction).multiplyScalar(.51*mesh.scale.x).applyQuaternion(mesh.quaternion).add(mesh.position);
          dummy.quaternion.copy(q);dummy.scale.setScalar(visible&&(p.seeded||p.failed)?(p.failed?.55:1):0);dummy.updateMatrix();seeds.setMatrixAt(i*6+j,dummy.matrix);
          const g=Math.sqrt(p.growth||0);
          dummy.position.copy(direction).multiplyScalar(.48*mesh.scale.x+g*.3).applyQuaternion(mesh.quaternion).add(mesh.position);
          dummy.quaternion.copy(q);dummy.scale.set(visible?g*.19:0,visible?g*.56:0,visible?g*.13:0);dummy.updateMatrix();leaves.setMatrixAt(i*6+j,dummy.matrix);
        });
      }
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
    if(seeds){seeds.instanceMatrix.needsUpdate=true;leaves.instanceMatrix.needsUpdate=true;seeds.computeBoundingSphere();leaves.computeBoundingSphere();focus(focusIndex===null?null:{index:focusIndex},focusTool);}
    if(state.progress!==lastProgress||state.world!==lastWorld){position(state.progress,state.world);lastProgress=state.progress;lastWorld=state.world;}
  }
  function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.setViewOffset(w,h,options.explore?0:-w*(w>760?.08:0),options.explore?0:h*(w>760?.03:.07),w,h);camera.updateProjectionMatrix();}
  resize();addEventListener('resize',resize);
  function render(){const now=performance.now(),dt=Math.min(.05,(now-lastFrame)/1000);frames.push(now-lastFrame);if(frames.length>2400)frames.shift();lastFrame=now;
    for(const m of motes)if(m.life>0){m.life=Math.max(0,m.life-dt*1.6);m.mesh.position.addScaledVector(m.velocity,dt);m.velocity.y-=dt*.8;m.mesh.material.opacity=m.life;m.mesh.visible=m.life>0;}
    renderer.render(scene,camera);}
  const pose=()=>({camera:camera.position.toArray(),target:controls.target.toArray()});
  const raycaster=new THREE.Raycaster();
  const pick=(x,y)=>{scene.updateMatrixWorld(true);raycaster.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);const hit=raycaster.intersectObjects(meshes.filter(m=>m.visible),false)[0];return hit?{index:hit.object.userData.index,point:hit.point.toArray()}:null;};
  function approach(delta,x=innerWidth/2,y=innerHeight/2){
    const factor=Math.exp(Math.max(-.35,Math.min(.35,delta*.0015))),distance=camera.position.distanceTo(controls.target);
    if((distance<.8&&factor<1)||(distance>24&&factor>1))return;
    const hit=factor<1?pick(x,y):null,focus=hit?new THREE.Vector3().fromArray(hit.point):controls.target.clone();
    camera.position.sub(focus).multiplyScalar(factor).add(focus);
    if(factor<1)controls.target.lerp(focus,1-factor);
    camera.lookAt(controls.target);controls.update();
  }
  const project=index=>{const v=meshes[index].position.clone().project(camera);return {x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2,visible:meshes[index].visible};};
  return {update,render,pose,pick,project,focus,impact,approach,resetSamples:()=>{frames=[];lastFrame=performance.now();},restore:p=>{camera.position.fromArray(p.camera);controls.target.fromArray(p.target);camera.lookAt(controls.target);controls.update();},setControls:value=>{controls.enabled=value;},stats:()=>({frames:[...frames],renderer:renderer.info.render,webgl:renderer.getContext().getParameter(renderer.getContext().VERSION),matterCount:currentMatter.length,drawCalls:renderer.info.render.calls}),dispose:()=>{controls.dispose();renderer.dispose();}};
}
