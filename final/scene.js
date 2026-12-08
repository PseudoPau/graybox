import * as THREE from '../exhibition/vendor/three.module.js';
import {SCENES,SLICE,STUDY} from './config.js';
import {seeded,smooth,fiberRecords,layerTransform,squareRecords,squarePose,observationPose,compositionWeights} from './model.js';
import {createPerceptionPanels} from './perception-scene.js';
import {createArtifact} from './world-artifacts.js';
import {createSpatialComposition} from './spatial-composition.js';
import {squarePresence} from './field-model.js';
import {experienceAt,scoredLayer} from './experience-score.js';
import {createSpatialStudy} from './spatial-scene.js';
import {createGenealogy} from './genealogy-scene.js';
import {genealogyAt,genealogyLayer,genealogyResident} from './genealogy-model.js';

export function createWorld(canvas,{invalidate=()=>{}}={}){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));
  renderer.setClearColor(STUDY.background);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;
  const scene=new THREE.Scene();scene.background=new THREE.Color(STUDY.background);
  scene.fog=new THREE.Fog(STUDY.background,16,65);
  const camera=new THREE.PerspectiveCamera(43,1,.035,90);camera.position.set(0,0,8.4);
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  scene.add(new THREE.HemisphereLight('#fff5df','#6c7261',2.6));
  const key=new THREE.DirectionalLight('#fff4d8',3.2);key.position.set(-5,8,7);scene.add(key);
  const fill=new THREE.DirectionalLight('#b7c8c4',1.2);fill.position.set(6,-3,3);scene.add(fill);
  const geometries=new Set(),materials=new Set(),textures=new Set();
  let currentResources=null;
  const keepGeometry=g=>(geometries.add(g),currentResources?.geometries.add(g),g);
  const keepMaterial=m=>(materials.add(m),currentResources?.materials.add(m),m);
  const keepTexture=t=>(textures.add(t),currentResources?.textures.add(t),t);
  const plane=keepGeometry(new THREE.PlaneGeometry(1,1));
  const box=keepGeometry(new THREE.BoxGeometry(1,1,1));
  const grain=keepGeometry(new THREE.IcosahedronGeometry(1,0));
  const dummy=new THREE.Object3D();
  let disposed=false,sourceMap=null,mediaState=STUDY.perception?'loading':'unused';
  function canvasTexture(canvas){const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;keepTexture(t);return t;}
  if(STUDY.perception){
    sourceMap=new THREE.TextureLoader().load('../exhibition/assets/event-coordinate-map.png',t=>{
      if(disposed){t.dispose();return;}
      const original=t.image,limit=768;
      if(Math.max(original.width,original.height)>limit){
        const c=document.createElement('canvas'),ratio=limit/Math.max(original.width,original.height);
        c.width=Math.round(original.width*ratio);c.height=Math.round(original.height*ratio);
        c.getContext('2d').drawImage(original,0,0,c.width,c.height);t.image=c;t.needsUpdate=true;
      }
      mediaState='ready';invalidate();
    },undefined,()=>{if(!disposed){mediaState='unavailable';invalidate();console.error('Graybox source image unavailable: event-coordinate-map.png');}});
    sourceMap.colorSpace=THREE.SRGBColorSpace;textures.add(sourceMap);
  }
  function texture(kind,seed){
    const random=seeded(seed),c=document.createElement('canvas');c.width=c.height=512;
    const ctx=c.getContext('2d');ctx.fillStyle=kind==='charcoal'?'#242724':kind==='stone'?(STUDY.key==='paper'?'#77796b':'#9a9d93'):kind==='ink'?'#3b4039':'#dfd1b3';ctx.fillRect(0,0,512,512);
    for(let i=0;i<18000;i++){
      const x=random()*512,y=random()*512,bright=random()>.5;
      ctx.fillStyle=bright?'rgba(255,250,223,.10)':'rgba(34,37,28,.075)';
      ctx.fillRect(x,y,kind==='stone'?random()*4:random()*1.5,random()*2+.3);
    }
    if(kind!=='stone'&&kind!=='charcoal'){
      ctx.strokeStyle=kind==='ink'?'#a59a7955':'#857d5c33';ctx.lineWidth=.5;
      for(let i=0;i<550;i++){const x=random()*512,y=random()*512;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+10,y-3,x+24,y+4,x+40+random()*70,y+random()*9);ctx.stroke();}
      ctx.fillStyle=kind==='ink'?'#d1c5a0':'#746e55';ctx.font='9px monospace';
      for(let i=0;i<9;i++)ctx.fillText(['x ↦ 10⁻ˢ · x','material / 660','surface ≠ boundary','[ a fragment ]'][i%4],20,50+i*51);
    }
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());keepTexture(t);return t;
  }
  const paperTex=texture('paper',SLICE.seed),stoneTex=texture('stone',81),inkTex=texture('ink',121);
  function material(color,map=null,extra={}){const m=new THREE.MeshStandardMaterial({color,map,roughness:.95,side:THREE.DoubleSide,...extra});keepMaterial(m);return m;}
  const paper=material(STUDY.paper,paperTex),edgePaper=material(STUDY.edgePaper,paperTex),stone=material(STUDY.stone,stoneTex),dark=material(STUDY.dark,stoneTex),ink=material('#7e8577',inkTex),moss=material('#737a40');
  const celluloid=material('#b48448',paperTex,{transparent:true,opacity:.58,depthWrite:false,metalness:.15,roughness:.65});
  const fiber=material('#d7c7a5'),fiberDark=material('#7f765b');
  const oxide=material('#97503a');
  const plaster=material('#eeeee6',stoneTex);
  function mesh(parent,geometry,mat,position,scale,rotation=[0,0,0]){const m=new THREE.Mesh(geometry,mat);m.position.set(...position);m.scale.set(...scale);m.rotation.set(...rotation);parent.add(m);return m;}
  function label(parent,text,position,width,color='#4d5145'){
    const c=document.createElement('canvas');c.width=1024;c.height=160;const ctx=c.getContext('2d');
    ctx.fillStyle=color;ctx.font='32px monospace';ctx.fillText(text,10,70);ctx.fillRect(10,100,960,1);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;keepTexture(t);
    const m=new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide,depthWrite:false});keepMaterial(m);
    return mesh(parent,plane,m,position,[width,width*160/1024,1]);
  }
  function line(parent,points,color='#82785e',width=.012){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    const geometry=keepGeometry(new THREE.TubeGeometry(curve,28,width,5,false));
    return mesh(parent,geometry,material(color),[0,0,0],[1,1,1]);
  }
  const layers=new Map();
  function buildLayer(config){
    const resources={geometries:new Set(),materials:new Set(),textures:new Set()};currentResources=resources;
    const root=new THREE.Group();scene.add(root);const moving=[];
    const random=seeded(config.seed);
    let square=null,tiles=[];
    if(config.square){
      const palette={paper,stone,dark,celluloid,oxide,plaster};
      for(const v of config.volumes)mesh(root,box,palette[v.material],v.position,v.size,v.rotation);
      // Newly generated geometry, not an unverified reproduction of a painting.
      tiles=squareRecords(config.seed);
      const charcoal=material('#888d84',texture('charcoal',config.seed));
      // Warm cut edges/back belong to the object, not a second image panel.
      square=new THREE.InstancedMesh(box,config.registration?[edgePaper,edgePaper,edgePaper,edgePaper,charcoal,paper]:charcoal,tiles.length);root.add(square);
      if(STUDY.fullWorld)square.userData.role='square';
      label(root,'00 / SUSPENDED PLACE',[-2.6,-2.65,-.2],2.9);
    }
    // Off-axis architecture frames a central opening in the actual material.
    // The navigation axis and every nested child retain exactly the same origin.
    if(config.architecture){
      mesh(root,box,stone,[-3.6,-.7,-.9],[1.5,6.6,2.1],[.04,.18,-.02]);
      mesh(root,box,dark,[3.5,-1.4,-1.7],[.9,7,2.7],[.02,-.17,-.04]);
      mesh(root,box,stone,[.1,-3,-.8],[8,.5,5],[.04,.08,.01]);
      mesh(root,box,stone,[-.4,3.2,-2.3],[7.2,.24,1.4],[0,.1,-.015]);
      mesh(root,plane,ink,[-2,.6,.6],[1.1,2.4,1],[.12,.21,-.12]);
      mesh(root,plane,celluloid,[2.1,-.2,1.1],[1.1,2.1,1],[-.08,-.23,.16]);
      line(root,[[-2,3.8,-.1],[-1.95,1,-.15],[-1.8,-1.4,-.1]],'#736446',.018);
      line(root,[[2.7,3.6,-1],[2.5,.5,-.7],[2.3,-2.6,-.5]],'#786c52',.014);
      label(root,'01 / SUSPENDED MATTER',[-2.1,-2.35,.65],3.6);
      label(root,'GRAYBOX   —   MATERIAL STUDY',[.75,2.2,-1.6],2.6);
    }
    // Four finite paper laminae surround the opening; no glowing ring/teleport.
    if(config.panels){
      for(const [n,[x,y,w,h]] of config.panels.entries()){
        const mat=config.inkPanels?(n%2?ink:edgePaper):n===1?edgePaper:paper;
        const m=mesh(root,box,mat,[x,y,-.18+n*.06],[w,h,.035+random()*.04],[.025*(n-1),.04*(n-1),config.rotation*(n-2)]);
        moving.push({mesh:m,base:m.position.clone(),offset:new THREE.Vector3(x*.32,y*.23,(n-1)*.4),rotation:m.rotation.z});
      }
      mesh(root,plane,ink,[-.98,.4,.015],[.52,1.5,1],[.02,.05,-.04]);
      mesh(root,plane,celluloid,[1.34,-.38,.2],[.5,1.7,1],[.06,-.11,.18]);
      label(root,config.caption,[-1.5,1.72,.14],3.2);
      label(root,config.notation,[-1.2,-1.8,.3],2.7);
    }
    const records=fiberRecords(config.seed,config.fibers??0);
    if(config.architecture)for(const r of records){r.x=Math.sign(r.x)*(.58+Math.abs(r.x)*.3);r.y*=.45;r.z*=.1;r.length*=.25;r.width*=.3;}
    const fibers=records.length?new THREE.InstancedMesh(box,config.interior?fiber:edgePaper,records.length):null;if(fibers)root.add(fibers);
    const chips=new THREE.InstancedMesh(grain,config.interior?fiberDark:moss,config.grains??0);if(config.grains)root.add(chips);
    const chipPositions=[];
    for(let i=0;i<chips.count;i++){
      const angle=random()*Math.PI*2,r=.75+random()*2.6;
      dummy.position.set(config.architecture?(i%2?-1:1)*(1+random()*.4):Math.cos(angle)*r,Math.sin(angle)*r*(config.architecture?.5:1),config.architecture?.1:-1+random()*1.7);dummy.rotation.set(random()*3,random()*3,random()*3);const size=(.025+random()*.08)*(config.architecture?.35:1);dummy.scale.set(size,size*.6,size*.7);dummy.updateMatrix();chips.setMatrixAt(i,dummy.matrix);chipPositions.push(dummy.position.toArray());
    }
    const strands=[];
    for(let i=0;i<config.strands;i++){
      const side=i%2?-1:1,x=side*(.65+random()*2.2),z=-1+random()*2;
      strands.push(line(root,[[x- .3,-3.3,z],[x,-1.5,z+.3],[x+side*.45,.2,z-.1],[x-.1,2.1,z+.4],[x+.5,3.4,z]],i%3?'#b5a27e':'#676b4c',config.interior?.022:.013));
    }
    if(config.interior){
      label(root,'003 / THE PAPER INTERIOR',[-1.7,2.15,-.3],3.6);
      label(root,'a constituent becomes a world',[-1.6,-2.1,.3],3.4);
      mesh(root,plane,ink,[-2.6,.8,-1],[.8,1.9,1],[.1,.3,-.14]);
      mesh(root,plane,celluloid,[2.6,-.8,-.2],[.7,2,1],[.05,-.2,.18]);
      // The end of this study remains visibly material, not a fake final board.
      mesh(root,plane,paper,[0,0,-3.5],[.8,1.2,1],[.03,-.08,.07]);
    }
    const shared={mesh,plane,box,grain,material,keepGeometry,keepMaterial,canvasTexture,label,palette:{paper,edgePaper,stone,dark,celluloid,oxide,plaster}};
    const artifact=config.genealogy?createGenealogy(root,config,shared):config.spatial?createSpatialStudy(root,config,shared):config.kind||config.field?createArtifact(root,config,shared):{};
    if(!STUDY.genealogy&&!STUDY.rhythm&&(STUDY.fullWorld||STUDY.fieldStudy))createSpatialComposition(root,config,{mesh,plane,box,material,keepGeometry,canvasTexture,palette:{paper,stone,dark,celluloid,oxide}});
    const optical=config.opticalPanels?createPerceptionPanels(root,{...config.opticalPanels,anchor:config.exponent},{plane,mesh,material,texture:canvasTexture,sourceMap}):null;
    // Geometry/texture data are shared; small material clones allow continuous
    // layer retirement without a visible pop or global opacity side effects.
    const localMaterials=new Map();
    function localMaterial(original,role){
      const id=`${original.uuid}/${role}`;
      if(!localMaterials.has(id)){const copy=original.clone();copy.transparent=true;copy.forceSinglePass=true;keepMaterial(copy);localMaterials.set(id,{material:copy,opacity:original.opacity,depthWrite:original.depthWrite,role});}
      return localMaterials.get(id).material;
    }
    root.traverse(object=>{if(!object.material)return;
      let ancestor=object;while(ancestor!==root&&!ancestor.userData.role)ancestor=ancestor.parent;
      const role=ancestor.userData.role||'midground';
      object.material=Array.isArray(object.material)?object.material.map(m=>localMaterial(m,role)):localMaterial(object.material,role);
    });
    const layer={root,config,records,fibers,moving,chipPositions,localMaterials,square,tiles,resources,optical,...artifact};
    currentResources=null;layers.set(config.exponent,layer);return layer;
  }
  function releaseLayer(layer){
    scene.remove(layer.root);layer.root.traverse(object=>{if(object.isInstancedMesh)object.dispose();});
    for(const kind of ['geometries','materials','textures'])for(const item of layer.resources[kind]){item.dispose();({geometries,materials,textures})[kind].delete(item);}
    layers.delete(layer.config.exponent);
  }
  let draws=0,lastMs=0,lastExperience=null;
  const scoreWarm=new THREE.Color(STUDY.background),scoreCool=new THREE.Color('#dbe6e2');
  const genealogyColors=[[9,'#18303c'],[6,'#bccdcb'],[3,'#b7b19a'],[0,'#d4d9cf'],[-3,'#584b36'],[-6,'#d7dcd4'],[-9,'#d6cec0']].map(([e,c])=>[e,new THREE.Color(c)]);
  function render(state){
    const started=performance.now();
    const experience=STUDY.genealogy?genealogyAt(state.exponent,reducedMotion.matches):STUDY.rhythm?experienceAt(state.exponent,reducedMotion.matches):null;lastExperience=experience;
    if(experience){
      scene.background.copy(scoreWarm).lerp(scoreCool,experience.backgroundMix);
      if(STUDY.spatial){scene.background.set('#d8dfd8').lerp(new THREE.Color('#6b5b42'),smooth(.22,.85,-state.exponent)).lerp(new THREE.Color('#102737'),experience.notation);scene.fog.near=12;scene.fog.far=100;}
      if(STUDY.genealogy){
        for(let i=1;i<genealogyColors.length;i++){const [a,c]=genealogyColors[i-1],[b,d]=genealogyColors[i];if(state.exponent<=a&&state.exponent>=b){scene.background.copy(c).lerp(d,smooth(b,a,a+b-state.exponent));break;}}
        scene.fog.near=14;scene.fog.far=110;
      }
      scene.fog.color.copy(scene.background);renderer.toneMappingExposure=experience.light;camera.fov=experience.fov;camera.updateProjectionMatrix();key.intensity=2.4+experience.light*.65;
    }
    for(const config of STUDY.layers??SCENES){const relative=config.exponent-state.exponent;if((STUDY.genealogy?genealogyResident(config,state.exponent,.35):relative>=-3.25&&relative<=1.6)&&!layers.has(config.exponent))buildLayer(config);}
    for(const layer of layers.values()){const relative=layer.config.exponent-state.exponent;if(STUDY.genealogy?!genealogyResident(layer.config,state.exponent,.8):relative< -3.8||relative>2.2)releaseLayer(layer);}
    for(const layer of layers.values()){
      const t=STUDY.genealogy?genealogyLayer(layer.config,state.exponent,experience):layerTransform(layer.config.exponent,experience?.visualExponent??state.exponent);
      const layerScore=experience&&!STUDY.genealogy?scoredLayer(layer.config.exponent,experience):null;
      if(layerScore)t.opacity=layerScore.opacity;
      // Inner material becomes legible as the square opens, rather than
      // protruding through its closed front surface at the initial viewpoint.
      if(!STUDY.rhythm&&STUDY.squareEntry&&layer.config.exponent<0&&state.exponent>-.2)t.opacity*=Math.max(0,Math.min(1,(-state.exponent-.04)/.16));
      layer.root.scale.setScalar(t.scale);layer.root.visible=t.opacity>0;if(!layer.root.visible)continue;
      const relative=layer.config.exponent-state.exponent;
      const weights=STUDY.genealogy?{midground:1,genePlace:1-smooth(.15,2.3,-state.exponent),geneObject:1,geneImprint:1-smooth(2.55,2.8,-state.exponent),geneSkin:1-smooth(6.6,8.5,-state.exponent),geneFiber:(1-experience.extraction*.75)*(1-experience.decay),geneCarrier:(1-experience.extraction*.85)*(1-experience.decay),geneSection:smooth(3.15,4.55,-state.exponent)*(1-experience.decay),geneSamples:smooth(3.4,5,-state.exponent)*(1-experience.decay),geneGenerated:smooth(3.1,4.4,-state.exponent)*(1-experience.decay),geneText:(.2+.8*experience.notation)*(1-experience.decay),genePrint:1-experience.extraction,geneHuman:experience.board}:layerScore?{midground:1,axisSquare:squarePresence(layerScore.squarePhase),skin:layerScore.skin,contour:layerScore.contour,notation:layerScore.notation}:(STUDY.fullWorld||STUDY.fieldStudy)&&layer.config.kind!=='ledger'?{...compositionWeights(relative),axisSquare:squarePresence(relative)}:null;
      for(const child of layer.root.children)child.visible=(weights?.[child.userData.role||'midground']??1)>.001;
      if(STUDY.genealogy)layer.root.traverse(object=>{if(object.userData.role)object.visible=(weights[object.userData.role]??1)>.001;});
      for(const m of layer.localMaterials.values()){m.material.opacity=m.opacity*t.opacity*(weights?.[m.role]??1);m.material.depthWrite=m.depthWrite&&m.material.opacity>=.995;}
      layer.suprematist?.update(layer.config.exponent-state.exponent);
      layer.field?.update(relative,experience?{...experience,...layerScore}:null);
      layer.spatial?.update(relative,{...experience,...layerScore});
      layer.genealogy?.update(state.exponent,experience);
      for(const m of layer.moving){m.mesh.position.copy(m.base).addScaledVector(m.offset,t.decomposition);m.mesh.rotation.z=m.rotation+t.decomposition*m.base.x*.1;}
      if(layer.square){
        for(let i=0;i<layer.tiles.length;i++){
          const p=squarePose(layer.tiles[i],state.exponent,layer.config.registration);
          dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,0,p.rotation);
          dummy.scale.set(p.width,p.height,p.thickness??.018);dummy.updateMatrix();layer.square.setMatrixAt(i,dummy.matrix);
        }
        layer.square.instanceMatrix.needsUpdate=true;layer.square.computeBoundingSphere();
      }
      // Deterministic deformation is a function of scale alone: no history/tick.
      for(let i=0;i<layer.records.length;i++){
        const r=layer.records[i],spread=1+t.decomposition*.23;
        dummy.position.set(r.x*spread,r.y*spread,r.z-t.decomposition*.3);
        dummy.rotation.set(.1*Math.sin(i),.18*Math.cos(i),r.angle+t.decomposition*.16*Math.sin(i));
        dummy.scale.set(r.width,r.length*(1+t.decomposition*.14),r.width*.5);dummy.updateMatrix();layer.fibers.setMatrixAt(i,dummy.matrix);
      }
      if(layer.fibers){layer.fibers.instanceMatrix.needsUpdate=true;layer.fibers.computeBoundingSphere();}
    }
    if(STUDY.perception||STUDY.finiteObservation){const p=observationPose(state,reducedMotion.matches);camera.position.set(p.x*(experience?.parallax??1),p.y*(experience?.parallax??1),p.z);camera.lookAt(0,0,0);}
    else{camera.position.set(0,0,8.4);camera.rotation.set(state.pitch,state.yaw,0,'YXZ');}
    renderer.render(scene,camera);draws++;lastMs=performance.now()-started;
  }
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  function dispose(){disposed=true;for(const layer of layers.values())releaseLayer(layer);for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();renderer.dispose();}
  function snapshot(){
    const surfaceLayer=[...layers.values()].find(l=>l.config.registration);
    let surface={enabled:false};
    if(surfaceLayer){
      const matrix=new THREE.Matrix4(),project=point=>{point.applyMatrix4(surfaceLayer.root.matrixWorld).project(camera);return {x:(point.x+1)*canvas.clientWidth/2,y:(1-point.y)*canvas.clientHeight/2};};
      const tiles=surfaceLayer.tiles.map((record,i)=>{
        surfaceLayer.square.getMatrixAt(i,matrix);
        const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
        const actual=corners.map(([x,y])=>project(new THREE.Vector3(x,y,.5).applyMatrix4(matrix)));
        const reference=corners.map(([x,y])=>project(new THREE.Vector3(record.x+x*record.width,record.y+y*record.height,0)));
        return {depth:matrix.elements[14],points:actual,errorPx:Math.max(...actual.map((p,j)=>Math.hypot(p.x-reference[j].x,p.y-reference[j].y)))};
      });
      surface={enabled:true,visible:surfaceLayer.root.visible,tiles,registrationErrorPx:Math.max(...tiles.map(t=>t.errorPx))};
    }
    const panels=[...layers.values()].filter(l=>l.optical).map(l=>{const p=l.optical;
      const points=p.targets.map(target=>{const point=target.getWorldPosition(new THREE.Vector3()).project(camera);return {x:(point.x+1)*canvas.clientWidth/2,y:(1-point.y)*canvas.clientHeight/2};});
      const spread=Math.max(...points.map(point=>Math.hypot(point.x-points[0].x,point.y-points[0].y)));
      return {anchor:p.anchor,visible:p.group.parent.visible,points,spreadPx:spread};
    });
    const ledger=[...layers.values()].find(l=>l.ledger);
    const board=ledger?.root.visible?(()=>{const points=[[-.5,-.5],[.5,.5]].map(([x,y])=>{const p=ledger.ledger.localToWorld(new THREE.Vector3(x,y,0)).project(camera);return {x:(p.x+1)*canvas.clientWidth/2,y:(1-p.y)*canvas.clientHeight/2};});return {points,visible:true};})():{visible:false};
    return {residentLayers:layers.size,board,draws,lastRenderMs:lastMs,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,experience:lastExperience?{...lastExperience,renderedFov:camera.fov,exposure:renderer.toneMappingExposure}:null,
      perception:{enabled:!!STUDY.perception,media:mediaState,textureSize:sourceMap?.image?[sourceMap.image.width,sourceMap.image.height]:null,camera:camera.position.toArray(),panels},
      surface,
      layers:[...layers.values()].sort((a,b)=>b.config.exponent-a.config.exponent).map(l=>({anchor:l.config.exponent,visible:l.root.visible,scale:l.root.scale.x,sample:l.root.visible?(l.square??l.fibers)?.instanceMatrix.array.slice(0,16):null,
        genealogy:l.genealogy?{kind:l.genealogy.kind,skinBands:l.genealogy.bands.length,imprint:l.genealogy.imprint?{morph:l.genealogy.imprint.morphTargetInfluences[0],vertex:l.genealogy.imprint.localToWorld(l.genealogy.imprint.getVertexPosition(0,new THREE.Vector3())).toArray()}:null,carrierVertex:l.genealogy.carrierMesh?.localToWorld(l.genealogy.carrierMesh.getVertexPosition(0,new THREE.Vector3())).toArray(),witnesses:l.genealogy.witnesses.map(w=>({...w,world:l.root.localToWorld(new THREE.Vector3(...w.point)).toArray(),screen:(()=>{const p=l.root.localToWorld(new THREE.Vector3(...w.point)).project(camera);return [(p.x+1)*canvas.clientWidth/2,(1-p.y)*canvas.clientHeight/2];})()})),peels:l.genealogy.peels.slice(0,2).map(p=>({position:p.mesh.position.toArray(),rotation:p.mesh.rotation.y})),sectionSample:l.genealogy.bands.find(b=>b.s===0)?.mesh.geometry.attributes.position.array.slice(0,9),generated:l.genealogy.cages.slice(0,3).map(c=>({center:c.mesh.position.toArray(),scale:c.mesh.scale.x})),roles:Object.fromEntries([...l.localMaterials.values()].map(m=>[m.role,m.material.opacity]))}:null,
        spatial:l.spatial?{kind:l.spatial.kind,attachments:l.spatial.attachments,pose:l.spatial.pose,scale:l.spatial.frame.scale.toArray(),rotation:l.spatial.frame.rotation.toArray().slice(0,3),anchors:l.spatial.anchors.map(a=>({name:a.name,position:a.object.getWorldPosition(new THREE.Vector3()).toArray()}))}:null,
        composition:l.suprematist?{family:l.config.suprematist.family,count:l.suprematist.records.length,poses:l.suprematist.objects.slice(0,3).map(o=>({position:o.position.toArray(),rotation:o.rotation.toArray().slice(0,3)}))}:null,
        field:l.field?{details:l.field.details.length,roles:Object.fromEntries([...l.localMaterials.values()].filter(m=>['skin','contour','notation'].includes(m.role)).map(m=>[m.role,m.material.opacity])),hosts:l.field.hosts.map(h=>h.position.toArray()),square:l.field.core?{position:l.field.core.position.toArray(),size:l.field.core.scale.toArray(),opacity:l.field.core.children[0].material[4].opacity,
          screen:[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,y])=>{const p=l.field.core.localToWorld(new THREE.Vector3(x,y,.5)).project(camera);return [(p.x+1)*canvas.clientWidth/2,(1-p.y)*canvas.clientHeight/2];})}:null}:null}))};
  }
  resize();return {render,resize,dispose,snapshot};
}
