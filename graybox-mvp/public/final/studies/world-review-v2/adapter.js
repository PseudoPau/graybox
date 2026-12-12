// D032 review candidate. Original scene stays intact; only render-time visibility is overridden outside the protected band.
export async function installV2({THREE,scene,camera,renderer,getExponent,getTime}){
 const PARAMS=new URLSearchParams(location.search);
 const TEST_GLB=PARAMS.get('glb');
 const VARIANT=PARAMS.get('variant');
 const VARIANT_GLB=VARIANT==='d082-space'?'./variant-d082-space.glb?variant=d082-space':null;
 // explicit ?glb= wins over the named variant; the default stays the frozen
 // baseline so A/B comparisons remain byte-identical.
 const GLB_BUILD='d081-c3-b6585aa8';
 const GLB_URL=TEST_GLB||VARIANT_GLB||('./graybox-v2-patch.glb?build='+GLB_BUILD);
 const response=await fetch(new URL(GLB_URL,import.meta.url));if(!response.ok)throw Error(`GLB ${response.status}`);
 const bytes=await response.arrayBuffer(),dv=new DataView(bytes);if(dv.getUint32(0,true)!==0x46546c67)throw Error('Not GLB');
 const jsonLen=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,jsonLen))),start=28+jsonLen;
 const unsupported=new Set();
 const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
 const NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
 const arr=(id)=>{const a=j.accessors[id],v=j.bufferViews[a.bufferView],T=CT[a.componentType];if(!T)throw Error('Unsupported accessor type '+a.componentType);if(v.byteStride&&v.byteStride!==NC[a.type]*T.BYTES_PER_ELEMENT)throw Error('Unsupported byteStride');return new T(bytes,start+(v.byteOffset||0)+(a.byteOffset||0),a.count*NC[a.type]);};
 // -------- node hierarchy / world transforms --------
 const parents=new Map();j.nodes.forEach((n,i)=>{if(n.children)for(const c of n.children)parents.set(c,i);});
 function localMatrix(n){if(n.matrix)return new THREE.Matrix4().fromArray(n.matrix);const t=n.translation||[0,0,0],q=n.rotation||[0,0,0,1],sc=n.scale||[1,1,1];return new THREE.Matrix4().compose(new THREE.Vector3(t[0],t[1],t[2]),new THREE.Quaternion(q[0],q[1],q[2],q[3]),new THREE.Vector3(sc[0],sc[1],sc[2]));}
 function worldMatrix(i){const chain=[];let k=i;while(k!==undefined){chain.unshift(k);k=parents.get(k);}const m=new THREE.Matrix4();for(const idx of chain)m.multiply(localMatrix(j.nodes[idx]));return m;}
 // -------- textures (loaded from GLB bufferViews; current assets have none) --------
 const texCache=new Map();
 function loadTexture(texIndex){if(texCache.has(texIndex))return texCache.get(texIndex);
  const tex=j.textures[texIndex],img=j.images[tex.info===undefined?tex.source:tex.source];if(!img)return Promise.resolve(null);
  if(img.bufferView===undefined){unsupported.add('external image uri');return Promise.resolve(null);}
  const bv=j.bufferViews[img.bufferView];const blob=new Blob([new Uint8Array(bytes,start+(bv.byteOffset||0),bv.byteLength)],{type:img.mimeType||'image/png'});
  const url=URL.createObjectURL(blob);const p=new Promise((res)=>{new THREE.TextureLoader().load(url,(t)=>{t.flipY=false;URL.revokeObjectURL(url);res(t);},undefined,()=>{unsupported.add('texture decode failed');res(null);});});
  texCache.set(texIndex,p);return p;}
 for(const ext of (j.extensionsUsed||[]))if(/KHR_materials|KHR_texture|EXT_texture/.test(ext))unsupported.add('extension '+ext);
 function makeMaterial(m,p,uv,color){const v=m.pbrMetallicRoughness||{},c=v.baseColorFactor||[1,1,1,1];
  const col=new THREE.Color().setRGB(c[0],c[1],c[2],THREE.LinearSRGBColorSpace);
  const mat=new THREE.MeshStandardMaterial({color:col,roughness:v.roughnessFactor??.8,metalness:v.metallicFactor??0,side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide,vertexColors:!!(color)});
  if(m.alphaMode==='BLEND'){mat.transparent=true;mat.opacity=c[3];}else if(m.alphaMode==='MASK'){mat.alphaTest=0.5;}
  if(m.emissiveFactor)mat.emissive=new THREE.Color().setRGB(m.emissiveFactor[0],m.emissiveFactor[1],m.emissiveFactor[2],THREE.LinearSRGBColorSpace);
  if(uv&&v.baseColorTexture){mat.map=null;/* async attach below */}
  return mat;
 }
 function buildGeometry(p){const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(arr(p.attributes.POSITION).slice(),3));
  if(p.attributes.NORMAL!==undefined)g.setAttribute('normal',new THREE.BufferAttribute(arr(p.attributes.NORMAL),3));else g.computeVertexNormals();
  if(p.attributes.TEXCOORD_0!==undefined)g.setAttribute('uv',new THREE.BufferAttribute(arr(p.attributes.TEXCOORD_0),2));
  if(p.attributes.COLOR_0!==undefined){const a=j.accessors[p.attributes.COLOR_0];const raw=arr(p.attributes.COLOR_0);const itemSize=NC[a.type];
    if(a.componentType===5126)g.setAttribute('color',new THREE.BufferAttribute(raw,itemSize));
    else{const norm=new Float32Array(raw.length);const max=a.componentType===5121?255:65535;for(let i=0;i<raw.length;i++)norm[i]=raw[i]/max;g.setAttribute('color',new THREE.BufferAttribute(norm,itemSize));}}
  if(p.indices!==undefined)g.setIndex(new THREE.BufferAttribute(arr(p.indices),1));
  else unsupported.add('non-indexed primitive');
  if(p.mode!==undefined&&p.mode!==4){unsupported.add('primitive mode '+p.mode);}
  if(!g.attributes.normal)g.computeVertexNormals();
  g.computeBoundingSphere();return g;}
 const original=[];scene.traverse(o=>{if(o.geometry)original.push(o)});
 const outer=new THREE.Group(),final=new THREE.Group();outer.name='D070 exterior';final.name='D070 terminal';scene.add(outer,final);
 const motions=await (await fetch(new URL('./motions.json',import.meta.url))).json(),anim=[];
 function findMesh(group,name){
  const direct=group.getObjectByName(name);
  const isMesh=(o)=>o&&o.isMesh&&o.geometry;
  if(isMesh(direct))return direct;
  let found=null;
  group.traverse(o=>{if(!found&&isMesh(o)&&(o.name===name||o.name.startsWith(name+'_p')))found=o;});
  return found;
 }
 window.grayboxV2FindMesh=(name)=>{for(const g of [outer,final]){const m=findMesh(g,name);if(m)return m;}return null;};
 for(let ni=0;ni<j.nodes.length;ni++){
  const n=j.nodes[ni];if(n.mesh===undefined)continue;
  const meshDef=j.meshes[n.mesh],wm=worldMatrix(ni),nodeName=n.name||('node'+ni);
  const end=nodeName.startsWith('V2_')&&!nodeName.startsWith('V2_black')&&!nodeName.startsWith('V2_square');
  const group=new THREE.Group();group.name=nodeName;group.userData.reviewV2=true;
  let firstMesh=null;
  for(let pi=0;pi<meshDef.primitives.length;pi++){
    const p=meshDef.primitives[pi],mDef=j.materials[p.material]||{};
    const g=buildGeometry(p);
    if(!wm.equals(new THREE.Matrix4()))g.applyMatrix4(wm);
    const v=(mDef.pbrMetallicRoughness||{});
    const hasUv=!!(g.attributes.uv&&v.baseColorTexture);
    const mat=makeMaterial(mDef,p,g.attributes.uv,g.attributes.color);
    if(nodeName==='V2_black_square_full'){mat.color.setHex(0x121416);mat.roughness=1;}
    if(hasUv){mat.map=await loadTexture(v.baseColorTexture.index);if(mat.map)mat.map.colorSpace=THREE.SRGBColorSpace;}
    const o=new THREE.Mesh(g,mat);o.name=meshDef.primitives.length>1?nodeName+'_p'+pi:nodeName;o.userData.reviewV2=true;
    o.castShadow=true;o.receiveShadow=true;
    group.add(o);if(!firstMesh)firstMesh=o;
    if(motions[nodeName]){if(!group.userData.motion){group.userData.motion={group,meshes:[],m:motions[nodeName]};anim.push(group.userData.motion);}group.userData.motion.meshes.push({o,base:g.attributes.position.array.slice()});}
  }
  (end?final:outer).add(group);
 }
 if(unsupported.size)console.warn('[reviewV2] unsupported glTF features:',Array.from(unsupported).join(', '));
 renderer.shadowMap.needsUpdate=true;
 window.__seamDebug={outer:null,final:null};window.grayboxV2Groups={outer,final};
 window.__visOriginal=original;window.__visOuter=outer;window.__visFinal=final;
 window.grayboxV2Pick=(nx,ny)=>{const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(nx,ny),camera);const hits=ray.intersectObjects([outer,final],true);return hits.slice(0,6).map(h=>({name:h.object.name,dist:+h.distance.toFixed(2),point:h.point.toArray().map(v=>+v.toFixed(2))}));};
 window.grayboxV2Camera=()=>({pos:camera.position.toArray().map(v=>+v.toFixed(2)),fov:camera.fov});
 window.grayboxV2OriginalInfo=()=>original.map((o,i)=>{const b=new THREE.Box3().setFromObject(o);const m=o.material;return {i,name:o.name||'',visible:o.visible,color:m&&m.color?m.color.getHexString():'',opacity:m&&m.opacity!==undefined?+m.opacity.toFixed(2):1,min:b.min.toArray().map(v=>+v.toFixed(2)),max:b.max.toArray().map(v=>+v.toFixed(2)),tris:o.geometry&&o.geometry.attributes&&o.geometry.attributes.position?Math.round(o.geometry.attributes.position.count/3):0};});
 window.grayboxV2ProjectAll=()=>{const v=new THREE.Vector3();return original.map((o,i)=>{const b=new THREE.Box3().setFromObject(o);b.getCenter(v);const p=v.clone().project(camera);return {i,color:o.material&&o.material.color?o.material.color.getHexString():'',visible:o.visible,ndc:[+p.x.toFixed(3),+p.y.toFixed(3),+p.z.toFixed(3)]};});};
 window.grayboxV2ScreenBoxes=()=>original.map((o,i)=>{const b=new THREE.Box3().setFromObject(o);const cs=[];for(let k=0;k<8;k++){const v=new THREE.Vector3((k&1)?b.max.x:b.min.x,(k&2)?b.max.y:b.min.y,(k&4)?b.max.z:b.min.z).project(camera);cs.push([v.x,v.y]);}const xs=cs.map(c=>c[0]),ys=cs.map(c=>c[1]);const m=o.material;return {i,color:m&&m.color?m.color.getHexString():'',visible:o.visible,minx:+Math.min(...xs).toFixed(2),maxx:+Math.max(...xs).toFixed(2),miny:+Math.min(...ys).toFixed(2),maxy:+Math.max(...ys).toFixed(2)};});
 window.grayboxV2PickVisible=(nx,ny)=>{
  const scale=-1.5*getExponent();
  const useOuter=scale>-.9, useFinal=scale< -5.55;
  const targets=useOuter?[outer]:(useFinal?[final]:original);
  const ray=new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(nx,ny),camera);
  const hits=ray.intersectObjects(targets,true);
  return hits.slice(0,8).map(h=>{let idx=-1;if(targets===original){let q=h.object;while(q){const i=original.indexOf(q);if(i>=0){idx=i;break;}q=q.parent;}}const g=h.object.geometry;const m=h.object.material;return {name:h.object.name||('#'+idx),idx,dist:+h.distance.toFixed(2),tris:g&&g.attributes&&g.attributes.position?Math.round(g.attributes.position.count/3):0,color:m&&m.color?m.color.getHexString():'',point:h.point.toArray().map(v=>+v.toFixed(1))};});
 };
const SHORE_DEFAULTS={seed:11,region:{maxAbsX:140,zMin:20,zMax:140,yMin:-70,yMax:25},
 points:{enabled:true,step:2,radius:[0.045,0.15],offset:[0.12,0.87],lift:[0.02,0.16],palette:['d9d3c3','c9c2ae','9ba07c','b08a6c','8a8d78','e4ded0']},
 lines:{enabled:true,offsets:[0.22,0.78],tickStep:9,colors:['8a5a3a','5c6b5a'],opacity:0.85},
 faces:{enabled:true,step:7,width:[0.6,2.2],drop:[0.05,0.4],palette:['e9e3d3','d4cdb9','bfb8a2','9ba07c']},
 texture:{enabled:true,width:1.8,profile:[0.06,-0.02,-0.16],palette:['e9e4d6','d9d3c3','c9c2ae','b9b29c','9ba07c']}};
function mergeShoreSpec(spec){const S=JSON.parse(JSON.stringify(SHORE_DEFAULTS));if(!spec)return S;
 const dig=(d,n)=>{if(n&&typeof n==='object'&&!Array.isArray(n)){for(const k of Object.keys(n)){if(d[k]&&typeof d[k]==='object'&&!Array.isArray(d[k]))dig(d[k],n[k]);else d[k]=n[k];}}};
 dig(S,spec);return S;}
function makeShoreline(THREE,outer,initialSpec){
 let spec=mergeShoreSpec(initialSpec);let group=null,lastStats=null;
 const c=(hex)=>new THREE.Color('#'+hex);
 function hash(n,seed){const v=Math.sin((n+seed*971.3)*127.1)*43758.5453;return v-Math.floor(v);}
 function loopsOf(band){const g=band.geometry,pos=g.attributes.position,idx=g.index;const edges=new Map();
  for(let i=0;i<idx.count;i+=3){const a=idx.getX(i),b=idx.getX(i+1),cc=idx.getX(i+2);
   for(const [u,v] of [[a,b],[b,cc],[cc,a]]){const k=u<v?u+'|'+v:v+'|'+u;const e=edges.get(k);if(e)e[2]++;else edges.set(k,[u,v,1]);}}
  const adj=new Map(),isB=new Set();
  for(const e of edges.values()){if(e[2]!==1)continue;const u=e[0],v=e[1];isB.add(u);isB.add(v);
   (adj.get(u)||adj.set(u,[]).get(u)).push(v);(adj.get(v)||adj.set(v,[]).get(v)).push(u);}
  const seen=new Set(),loops=[];
  for(const startNode of isB){
   if(seen.has(startNode))continue;
   let loop=[startNode],cur=startNode,prev=null;seen.add(cur);
   while(true){const n=(adj.get(cur)||[]).filter(x=>x!==prev);
    if(!n.length)break;const nxt=n[0];
    if(nxt===loop[0])break;
    if(seen.has(nxt))break;
    loop.push(nxt);seen.add(nxt);prev=cur;cur=nxt;}
   if(loop.length>=10)loops.push(loop);
  }
  return {pos,loops};}
 function generate(){
  if(group){outer.remove(group);group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});group=null;}
  const band=findMesh(outer,'T_sedge');if(!band||!band.geometry||!band.geometry.index){lastStats={error:'no T_sedge'};return;}
  const {pos,loops}=loopsOf(band);const S=spec,seed=S.seed||0;
  const R=S.region,near=(x,y,z)=>Math.abs(x)<R.maxAbsX&&z>R.zMin&&z<R.zMax&&y>R.yMin&&y<R.yMax;
  const picks=loops.filter(l=>l.some(i=>near(pos.getX(i),pos.getY(i),pos.getZ(i))));
  // merged instanced-point geometry (single draw call)
  const P=S.points,ico=new THREE.IcosahedronGeometry(1,0).toNonIndexed(),icoPos=ico.attributes.position.array;
  const pPos=[],pCol=[];let pebbles=0;
  // lines
  const lineSegs=[[],[],[]],L=S.lines;let ticks=0;
  // faces + texture band
  const fPos=[],fCol=[],fIdx=[];const T=S.texture;let faceQuads=0;
  const tPos=[],tCol=[],tIdx=[];let bandQuads=0;
  for(const loop of picks){
   const pts=loop.map(i=>[pos.getX(i),pos.getY(i),pos.getZ(i)]);
   let cx=0,cz=0;for(const q of pts){cx+=q[0];cz+=q[2];}cx/=pts.length;cz/=pts.length;
   const n=pts.length;
   const outAt=(k)=>{const a=pts[(k+n-1)%n],b=pts[(k+1)%n];let tx=b[0]-a[0],tz=b[2]-a[2];const Ln=Math.hypot(tx,tz)||1;tx/=Ln;tz/=Ln;let ox=-tz,oz=tx;if((pts[k][0]-cx)*ox+(pts[k][2]-cz)*oz<0){ox=-ox;oz=-oz;}return [ox,oz];};
   if(P.enabled){
    for(let k=0;k<n;k+=P.step){
     const p=pts[k],o=outAt(k),h1=hash(k*3.1+p[0],seed),h2=hash(k*7.7+p[2],seed),h3=hash(k*1.3,seed);
     const r=P.radius[0]+(P.radius[1]-P.radius[0])*h1, ox=o[0]*(P.offset[0]+(P.offset[1]-P.offset[0])*h2), oz=o[1]*(P.offset[0]+(P.offset[1]-P.offset[0])*h2);
     const px=p[0]+ox,py=p[1]+P.lift[0]+(P.lift[1]-P.lift[0])*h3,pz=p[2]+oz;
     const col=c(P.palette[Math.floor(h1*P.palette.length)%P.palette.length]);
     for(let v=0;v<icoPos.length;v+=3){pPos.push(px+icoPos[v]*r,py+icoPos[v+1]*r*0.8,pz+icoPos[v+2]*r);pCol.push(col.r,col.g,col.b);}
     pebbles++;
    }
   }
   if(L.enabled){
    for(let k=0;k<n;k++){
     const a=pts[k],b=pts[(k+1)%n],oa=outAt(k),ob=outAt((k+1)%n);
     lineSegs[0].push(a[0]+oa[0]*L.offsets[0],a[1]+0.05,a[2]+oa[1]*L.offsets[0], b[0]+ob[0]*L.offsets[0],b[1]+0.05,b[2]+ob[1]*L.offsets[0]);
     lineSegs[1].push(a[0]+oa[0]*L.offsets[1],a[1]+0.02,a[2]+oa[1]*L.offsets[1], b[0]+ob[0]*L.offsets[1],b[1]+0.02,b[2]+ob[1]*L.offsets[1]);
     if(k%L.tickStep===0){lineSegs[2].push(a[0],a[1]+0.05,a[2], a[0]+oa[0]*L.offsets[1],a[1]+0.02,a[2]+oa[1]*L.offsets[1]);ticks++;}
    }
   }
   if(S.faces.enabled){
    for(let k=0;k<n;k+=S.faces.step){
     const p=pts[k],o=outAt(k),h1=hash(k*5.3+7,seed),h2=hash(k*2.9+3,seed);
     const w=S.faces.width[0]+(S.faces.width[1]-S.faces.width[0])*h1,drop=S.faces.drop[0]+(S.faces.drop[1]-S.faces.drop[0])*h2;
     const col=c(S.faces.palette[Math.floor(h2*S.faces.palette.length)%S.faces.palette.length]);
     const base=fPos.length/3,x2=p[0]+o[0]*w,z2=p[2]+o[1]*w;
     fPos.push(p[0],p[1]+0.06,p[2], p[0]+o[0]*w*0.55,p[1]+0.02-drop*0.4,p[2]+o[1]*w*0.55, x2,p[1]-drop,z2, p[0]+o[0]*w*0.4,p[1]+0.03-drop*0.15,p[2]+o[1]*w*0.4);
     for(let r=0;r<4;r++)fCol.push(...(r===0?c('e9e3d3'):col).toArray());
     fIdx.push(base,base+1,base+2,base,base+2,base+3);faceQuads++;
    }
   }
   if(T.enabled){
    const BW=T.width;
    for(let k=0;k<n;k++){
     const a=pts[k],b=pts[(k+1)%n],oa=outAt(k),ob=outAt((k+1)%n);
     const base=tPos.length/3,t1=hash(k*4.1,seed),t2=hash(k*8.3+1,seed);
     const inner=c(T.palette[Math.floor(t1*T.palette.length)%T.palette.length]).lerp(c('e9e4d6'),0.45);
     const mid=c(T.palette[Math.floor(t2*T.palette.length)%T.palette.length]).lerp(c('b9b29c'),0.35);
     tPos.push(a[0],a[1]+T.profile[0],a[2], a[0]+oa[0]*BW*0.5,a[1]+T.profile[1],a[2]+oa[1]*BW*0.5, a[0]+oa[0]*BW,a[1]+T.profile[2],a[2]+oa[1]*BW,
               b[0],b[1]+T.profile[0],b[2], b[0]+ob[0]*BW*0.5,b[1]+T.profile[1],b[2]+ob[1]*BW*0.5, b[0]+ob[0]*BW,b[1]+T.profile[2],b[2]+ob[1]*BW);
     for(const cc of [inner,mid,mid,inner,mid,mid])tCol.push(cc.r,cc.g,cc.b);
     tIdx.push(base,base+1,base+4,base+1,base+3,base+4,base+1,base+2,base+5,base+1,base+5,base+4);bandQuads++;
    }
   }
  }
  group=new THREE.Group();group.name='D077_shoreline_detail';
  if(pebbles){const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pPos,3));pg.setAttribute('color',new THREE.Float32BufferAttribute(pCol,3));pg.computeVertexNormals();
   const pm=new THREE.Mesh(pg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.95,metalness:0}));pm.name='D077_shore_points';group.add(pm);}
  if(L.enabled){const cols=[L.colors[0],L.colors[1],L.colors[0]];
   for(let i=0;i<3;i++){const seg=lineSegs[i];if(!seg.length)continue;const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(seg,3));
    group.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:c(cols[i]),transparent:true,opacity:L.opacity})));}}
  if(faceQuads){const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(fPos,3));fg.setAttribute('color',new THREE.Float32BufferAttribute(fCol,3));fg.setIndex(fIdx);fg.computeVertexNormals();
   group.add(new THREE.Mesh(fg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.96,metalness:0,side:THREE.DoubleSide})));}
  if(bandQuads){const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(tPos,3));bg.setAttribute('color',new THREE.Float32BufferAttribute(tCol,3));bg.setIndex(tIdx);bg.computeVertexNormals();
   group.add(new THREE.Mesh(bg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.97,metalness:0,side:THREE.DoubleSide})));}
  outer.add(group);
  lastStats={loops:picks.length,pebbles,ticks,faceQuads,bandQuads,seed:spec.seed};
 }
 return {get spec(){return spec;},get stats(){return lastStats;},rebuild:function(partial){spec=mergeShoreSpec(partial?JSON.parse(JSON.stringify(Object.assign({},spec,partial))):spec);generate();return lastStats;},generate};
}
function makeStrataCut(THREE,outer,initialSpec){
 // Organic strata cut — runtime port of the D062 layer_stack/solid_prism idea,
 // reworked for irregular, organic outcrops: irregular block lengths, polygonal
 // footprints with a wavy back edge, per-layer erosion receding, slow noise-driven
 // up/down relief (instead of a strict alternation) and occasional taller outcrops.
 // One generator serves any focal boundary; nothing is hidden or removed.
 const STRATA=['f7f5ee','ede0b0','e68c94','c2434a','8c8a36','d18c38','f7f5ee','e68c94','db735c','ede0b0','f7f5ee','4f85a8'];
 const DEFAULTS={seed:11,region:{maxAbsX:110,zMin:20,zMax:120,yMin:-70,yMax:25},
  blockLen:[0.8,2.6],depth:[1.2,3.2],depthJitter:0.40,layers:[3,6],thickness:[0.08,0.30],
  jag:0.6,liftRange:[-1.3,1.3],outcropChance:0.15,erode:[0.03,0.15],sink:0.32,palette:STRATA};
 let spec=JSON.parse(JSON.stringify(DEFAULTS));
 if(initialSpec){const merge=(d,n)=>{if(n&&typeof n==='object'&&!Array.isArray(n)){for(const k of Object.keys(n)){if(d[k]&&typeof d[k]==='object'&&!Array.isArray(d[k]))merge(d[k],n[k]);else d[k]=n[k];}}};merge(spec,initialSpec);}
 let group=null,lastStats=null;
 const c=(hex)=>new THREE.Color('#'+hex);
 const hash=(n,seed)=>{const v=Math.sin((n+seed*971.3)*127.1)*43758.5453;return v-Math.floor(v);};
 const noise=(x,z,seed)=>0.5*Math.sin(x*0.21+seed*1.1)+0.3*Math.sin(z*0.17+seed*1.7)+0.2*Math.sin((x+z)*0.11+seed*2.3);
 function loopsOf(band){const g=band.geometry,pos=g.attributes.position,idx=g.index;const edges=new Map();
  for(let i=0;i<idx.count;i+=3){const a=idx.getX(i),b=idx.getX(i+1),cc=idx.getX(i+2);
   for(const [u,v] of [[a,b],[b,cc],[cc,a]]){const k=u<v?u+'|'+v:v+'|'+u;const e=edges.get(k);if(e)e[2]++;else edges.set(k,[u,v,1]);}}
  const adj=new Map(),isB=new Set();
  for(const e of edges.values()){if(e[2]!==1)continue;const u=e[0],v=e[1];isB.add(u);isB.add(v);
   (adj.get(u)||adj.set(u,[]).get(u)).push(v);(adj.get(v)||adj.set(v,[]).get(v)).push(u);}
  const seen=new Set(),loops=[];
  for(const startNode of isB){
   if(seen.has(startNode))continue;
   let loop=[startNode],cur=startNode,prev=null;seen.add(cur);
   while(true){const n=(adj.get(cur)||[]).filter(x=>x!==prev);
    if(!n.length)break;const nxt=n[0];
    if(nxt===loop[0])break;
    if(seen.has(nxt))break;
    loop.push(nxt);seen.add(nxt);prev=cur;cur=nxt;}
   if(loop.length>=10)loops.push(loop);
  }
  return {pos,loops};}
 function addPrism(V,I,C,poly,y0,y1,col){
  const n=poly.length,base=V.length/3;
  for(const [x,z] of poly){V.push(x,y0(x,z),z);}
  for(const [x,z] of poly){V.push(x,y1(x,z),z);}
  for(let k=0;k<n;k++)C.push(col.r,col.g,col.b);
  for(let k=0;k<n;k++)C.push(col.r,col.g,col.b);
  for(let k=1;k<n-1;k++){I.push(base,base+k,base+k+1);}
  for(let k=1;k<n-1;k++){I.push(base+n,base+n+k+1,base+n+k);}
  for(let k=0;k<n;k++){const a=base+k,b=base+(k+1)%n;I.push(a,b,n+b,a,n+b,n+a);}
 }
 function generate(){
  if(group){outer.remove(group);group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});group=null;}
  const band=findMesh(outer,'T_sedge');if(!band||!band.geometry||!band.geometry.index){lastStats={error:'no T_sedge'};return;}
  const {pos,loops}=loopsOf(band);const seed=spec.seed||0,R=spec.region;
  const near=(x,y,z)=>Math.abs(x)<R.maxAbsX&&z>R.zMin&&z<R.zMax&&y>R.yMin&&y<R.yMax;
  const picks=loops.filter(l=>l.some(i=>near(pos.getX(i),pos.getY(i),pos.getZ(i))));
  const V=[],I=[],C=[];let blocks=0,layerCount=0,outcrops=0;
  for(const loop of picks){
   const pts=loop.map(i=>[pos.getX(i),pos.getY(i),pos.getZ(i)]);
   let cx=0,cz=0;for(const q of pts){cx+=q[0];cz+=q[2];}cx/=pts.length;cz/=pts.length;
   const n=pts.length;
   const outAt=(k)=>{const a=pts[(k+n-1)%n],b=pts[(k+1)%n];let tx=b[0]-a[0],tz=b[2]-a[2];const L=Math.hypot(tx,tz)||1;tx/=L;tz/=L;let ox=-tz,oz=tx;if((pts[k][0]-cx)*ox+(pts[k][2]-cz)*oz<0){ox=-ox;oz=-oz;}return [ox,oz];};
   let start=0;
   while(start<n){
    const bi=blocks;const h1=hash(bi*3.7+0.5,seed),h2=hash(bi*7.1+1.3,seed),h3=hash(bi*1.9+2.7,seed),h4=hash(bi*11.7+5.1,seed);
    const wantLen=spec.blockLen[0]+(spec.blockLen[1]-spec.blockLen[0])*h1;
    let acc=0,end=start;
    while(acc<wantLen&&end<n-1){const a=pts[end],b=pts[end+1];acc+=Math.hypot(b[0]-a[0],b[2]-a[2]);end++;}
    if(end<=start)end=Math.min(start+1,n-1);
    const isOut=hash(bi*15.3+2.2,seed)<spec.outcropChance;if(isOut)outcrops++;
    // front edge: the actual serrated boundary points of this block
    const front=[];for(let m=start;m<=end&&m<n;m++)front.push(pts[m]);
    if(front.length<2){start=end+1;continue;}
    const baseDepth=spec.depth[0]+(spec.depth[1]-spec.depth[0])*h2;
    // front length; skip tiny slivers so the outcrops stay chunky
    let frontLen=0;for(let m=1;m<front.length;m++)frontLen+=Math.hypot(front[m][0]-front[m-1][0],front[m][2]-front[m-1][2]);
    if(frontLen<0.30){start=end;continue;}
    // organic footprint: smooth base depth with mild variation (no needles)
    const back=front.map((p,m)=>{const idx=Math.min(start+m,n-1);const o=outAt(idx);
      let d=baseDepth*(0.85+0.30*hash(bi*5.5+m*3.3,seed))+0.18*spec.depthJitter*noise(p[0],p[2],seed);
      d=Math.max(0.55,Math.min(4.2,d));
      return [p[0]+o[0]*d,p[2]+o[1]*d];});
    const poly=front.map(p=>[p[0],p[2]]).concat(back.slice().reverse());
    // shoelace area: skip needles / degenerate footprints
    let area=0;for(let m=0;m<poly.length;m++){const a=poly[m],b=poly[(m+1)%poly.length];area+=a[0]*b[1]-b[0]*a[1];}area=Math.abs(area)/2;
    if(area<0.14){start=end;continue;}
    const bcx=back.reduce((a,p)=>a+p[0],0)/back.length, bcz=back.reduce((a,p)=>a+p[1],0)/back.length;
    // organic up/down relief: slow noise + block jitter, no strict alternation
    const lift=spec.liftRange[0]+(spec.liftRange[1]-spec.liftRange[0])*(0.5+0.5*noise(bcx,bcz,seed*3.1))+(h4-0.5)*0.25;
    const yBase=(front.reduce((a,p)=>a+p[1],0)/front.length)+lift-(spec.sink||0.3);
    let layers=Math.round(spec.layers[0]+(spec.layers[1]-spec.layers[0])*h3)+(isOut?2:0);
    let y=yBase;
    const blockColorBase=Math.floor(noise(bcx*0.7,bcz*0.9,seed*2.1)*0.5*STRATA.length);
    for(let li=0;li<layers;li++){
     const th=spec.thickness[0]+(spec.thickness[1]-spec.thickness[0])*hash(bi*11.3+li*5.1,seed);
     const er=spec.erode[0]+(spec.erode[1]-spec.erode[0])*hash(bi*4.4+li*2.2,seed);
     const col=c(spec.palette[(((blockColorBase+li)%spec.palette.length)+spec.palette.length)%spec.palette.length]).lerp(c('e9e4d6'),0.22);
     // per-layer footprint recedes from the back edge (erosion) and jitters slightly
     const polyL=poly.map(([x,z],m)=>{const dToBack=Math.min(1,Math.abs(m-front.length)/Math.max(1,poly.length-front.length));return [x+(bcx-x)*er*dToBack*0.5+(hash(bi*2.2+li*1.7+m,seed)-0.5)*0.03, z+(bcz-z)*er*dToBack*0.5];});
     const y0=(x,z)=>y+0.025*Math.sin(x*1.7+z*2.3+li*0.8);
     const y1=(x,z)=>y+th-0.025*Math.sin(x*1.3+z*1.9+li*0.6);
     addPrism(V,I,C,polyL,y0,y1,col);layerCount++;
     y+=th;
    }
    blocks++;start=end;
   }
  }
  if(!V.length){lastStats={error:'no blocks'};return;}
  let bad=0;for(let vi=0;vi<V.length;vi++){if(!Number.isFinite(V[vi]))bad++;}if(bad){lastStats={error:'non-finite vertices',bad};console.warn('strata non-finite',bad);return;}
  group=new THREE.Group();group.name='D079_strata_cut';
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
  group.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.94,metalness:0,side:THREE.DoubleSide})));
  outer.add(group);
  lastStats={loops:picks.length,blocks,layerCount,outcrops,tris:Math.round(I.length/3),seed:spec.seed};
 }
 return {get spec(){return spec;},get stats(){return lastStats;},rebuild:function(partial){if(partial){const np=JSON.parse(JSON.stringify(spec));Object.assign(np,partial);spec=np;}generate();return lastStats;},generate};
}
function buildRealBank(){
  // Coplanar overlap between T_sediment (water band), T_sedge (shore band) and
  // T_ground (datum) is the source of the shoreline sawtooth. Fix with a real
  // height difference and a continuous bank face:
  //  - lower the water band (real water level below the bank),
  //  - raise the shore band slightly (real bank top),
  //  - build ordered, vertex-shared vertical ribbons along both boundaries so the
  //    edge reads as a continuous bank with thickness.
  const out={water:null,bank:null,faces:0};
  const c=(h)=>new THREE.Color(h);
  function boundaryLoops(obj){
    const g=obj.geometry,pos=g.attributes.position,idx=g.index;if(!idx)return[];
    const edges=new Map();
    for(let i=0;i<idx.count;i+=3){const a=idx.getX(i),b=idx.getX(i+1),cc=idx.getX(i+2);
      for(const [u,v] of [[a,b],[b,cc],[cc,a]]){const k=u<v?u+'|'+v:v+'|'+u;const e=edges.get(k);if(e)e[2]++;else edges.set(k,[u,v,1]);}}
    const adj=new Map(),isB=new Set();
    for(const e of edges.values()){if(e[2]!==1)continue;const u=e[0],v=e[1];isB.add(u);isB.add(v);
      (adj.get(u)||adj.set(u,[]).get(u)).push(v);(adj.get(v)||adj.set(v,[]).get(v)).push(u);}
    const seen=new Set(),loops=[];
    for(const startNode of isB){
      if(seen.has(startNode))continue;
      let loop=[startNode],cur=startNode,prev=null;seen.add(cur);
      while(true){const n=(adj.get(cur)||[]).filter(x=>x!==prev);
        if(!n.length)break;const nxt=n[0];
        if(nxt===loop[0])break;
        if(seen.has(nxt))break;
        loop.push(nxt);seen.add(nxt);prev=cur;cur=nxt;}
      if(loop.length>=3)loops.push(loop);
    }
    return loops.map(l=>l.map(i=>[pos.getX(i),pos.getY(i),pos.getZ(i)]));
  }
  function smoothBoundary(obj,iters){
    const pos=obj.geometry.attributes.position;
    const loops=boundaryLoops(obj);
    for(const loop of loops){
      // loop carries positions; re-extract indices for writing
      const pts=loop.map(p=>[p[0],p[2]]);
      let curve=pts.slice();
      for(let it=0;it<iters;it++){
        const nx=[];for(let k=0;k<curve.length;k++){const a=curve[k],b=curve[(k+1)%curve.length];
          nx.push([0.75*a[0]+0.25*b[0],0.75*a[1]+0.25*b[1]]);
          nx.push([0.25*a[0]+0.75*b[0],0.25*a[1]+0.75*b[1]]);}
        curve=nx;
      }
      // map original loop vertices onto the smoothed curve
      for(const [x,y,z] of loop){
        let best=1e30,bx=x,bz=z;
        for(let k=0;k<curve.length;k++){const a=curve[k],b=curve[(k+1)%curve.length];
          const dx=b[0]-a[0],dz=b[1]-a[1];const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1e-9)));
          const qx=a[0]+dx*t,qz=a[1]+dz*t;const dd=(x-qx)**2+(z-qz)**2;
          if(dd<best){best=dd;bx=qx;bz=qz;}}
        let found=-1;for(let i=0;i<pos.count;i++){if(Math.abs(pos.getX(i)-x)<1e-4&&Math.abs(pos.getZ(i)-z)<1e-4){found=i;break;}}
        if(found>=0){pos.setX(found,bx);pos.setZ(found,bz);}
      }
    }
    pos.needsUpdate=true;obj.geometry.computeVertexNormals();
  }
  function ribbon(obj,offLo,offHi,slopeLo,slopeHi,colLo,colHi){
    const loops=boundaryLoops(obj);let faces=0;
    for(const loop of loops){
      const n=loop.length;if(n<3)continue;
      let cx=0,cz=0;for(const p of loop){cx+=p[0];cz+=p[2];}cx/=n;cz/=n;
      const V=[],C=[],I=[];const lo=c(colLo),hi=c(colHi);
      for(let i=0;i<n;i++){
        const [x,y,z]=loop[i];const prev=loop[(i+n-1)%n],next=loop[(i+1)%n];
        let tx=next[0]-prev[0],tz=next[2]-prev[2];const L=Math.hypot(tx,tz)||1;tx/=L;tz/=L;
        let ox=-tz,oz=tx;if((x-cx)*ox+(z-cz)*oz<0){ox=-ox;oz=-oz;}
        V.push(x+ox*slopeLo,y+offLo,z+oz*slopeLo, x+ox*slopeHi,y+offHi,z+oz*slopeHi);}
      for(let i=0;i<n;i++){const a=2*i,b=2*((i+1)%n);I.push(a,a+1,b+1,a,b+1,b);}
      for(let i=0;i<n;i++){C.push(lo.r,lo.g,lo.b,hi.r,hi.g,hi.b);}
      const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(V,3));wg.setAttribute('color',new THREE.Float32BufferAttribute(C,3));wg.setIndex(I);wg.computeVertexNormals();
      const w=new THREE.Mesh(wg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.95,metalness:0,side:THREE.DoubleSide}));
      w.name=obj.name+'_bank_face';outer.add(w);faces+=2*n;
    }
    return faces;
  }
  const sed=findMesh(outer,'T_sediment');
  const bank=findMesh(outer,'T_sedge');
  const WATER_DROP=0.42,BANK_LIFT=0.16;
  if(sed){
    smoothBoundary(sed,2);
    const faces=ribbon(sed,0,WATER_DROP,0.24,0,0x9fb3ab,0xe4ded0);
    const g=sed.geometry,pos=g.attributes.position;
    for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)-WATER_DROP);
    pos.needsUpdate=true;g.computeVertexNormals();
    out.water={dropped:WATER_DROP,faces};
  }
  if(bank){
    smoothBoundary(bank,2);
    const faces=ribbon(bank,-BANK_LIFT,0,0,0.16,0xb9a06a,0xd6bb81);
    const g=bank.geometry,pos=g.attributes.position;
    for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+BANK_LIFT);
    pos.needsUpdate=true;g.computeVertexNormals();
    out.bank={lifted:BANK_LIFT,faces};
  }
  out.faces=(out.water?out.water.faces:0)+(out.bank?out.bank.faces:0);
  return out;
}
  const EXPOSURE_OVERRIDE=PARAMS.get('exposure')||'1.1';
 const TM_OVERRIDE=PARAMS.get('tm');
 const FIXTURE_MOVE=PARAMS.get('fixtureMove')==='1';
 const SUN_DIR=new THREE.Vector3(-3,6,5).normalize();
 let sunLight=null;scene.traverse(o=>{if(o.isDirectionalLight&&!sunLight)sunLight=o;});
 if(sunLight){if(!sunLight.target||!sunLight.target.parent)scene.add(sunLight.target);}
 const TM_MAP={aces:THREE.ACESFilmicToneMapping,agx:THREE.AgXToneMapping,neutral:THREE.NeutralToneMapping,linear:THREE.LinearToneMapping};
 // W05 baseline choice: Neutral tonemapping keeps material saturation under the
 // corrected linear colour pipeline (ACES default washed the palette out).
 renderer.toneMapping=TM_MAP[TM_OVERRIDE]??THREE.NeutralToneMapping;
 function restoreProtectedLook(){
   renderer.toneMapping=THREE.ACESFilmicToneMapping;
   renderer.toneMappingExposure=1.18;
   if(sunLight){sunLight.position.set(-3,6,5);sunLight.target.position.set(0,0,0);
     const sc=sunLight.shadow.camera;sc.left=-8;sc.right=8;sc.top=8;sc.bottom=-5;sc.near=0.1;sc.far=30;sc.updateProjectionMatrix();}
 }
 function fitShadow(){
   if(!sunLight)return;
   const reach=(typeof camera.far==='number'&&isFinite(camera.far))?camera.far:100;
   const R=Math.min(Math.max(reach*0.10,12),5000);
   const fwd=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
   const focus=camera.position.clone().add(fwd.multiplyScalar(Math.max(R*0.55,8)));
   sunLight.target.position.copy(focus);
   sunLight.position.copy(focus).add(SUN_DIR.clone().multiplyScalar(R*2.2));
   const sc=sunLight.shadow.camera;sc.left=-R;sc.right=R;sc.top=R;sc.bottom=-R;sc.near=0.1;sc.far=R*6;sc.updateProjectionMatrix();
   sunLight.shadow.bias=-0.00015;sunLight.shadow.normalBias=Math.max(0.05,R*0.004);
   renderer.shadowMap.needsUpdate=true;
 }
 // simple environment for water reflection (bounded; no new renderer)
 let waterEnv=null;
 try{
   const envScene=new THREE.Scene();
   const skyMat=new THREE.MeshBasicMaterial({color:0xdfe8ea,side:THREE.BackSide});
   const skyMesh=new THREE.Mesh(new THREE.SphereGeometry(50,16,12),skyMat);envScene.add(skyMesh);
   const groundMat=new THREE.MeshBasicMaterial({color:0x8a8f7c,side:THREE.BackSide});
   const groundMesh=new THREE.Mesh(new THREE.SphereGeometry(49,16,12,0,Math.PI*2,Math.PI/2,Math.PI/2),groundMat);envScene.add(groundMesh);
   const pmrem=new THREE.PMREMGenerator(renderer);pmrem.compileEquirectangularShader();
   waterEnv=pmrem.fromScene(envScene,0.04).texture;
 }catch(e){}
 function applyWaterEnv(){
   if(!waterEnv)return;
   scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.name&&/^(d079_water|d080_water)/.test(String(o.material.name))){
     o.material.envMap=waterEnv;o.material.envMapIntensity=0.9;o.material.needsUpdate=true;}});
 }
 let fillLight=null;
 try{
   fillLight=new THREE.DirectionalLight(0xdfe8ef,0.85);
   fillLight.position.set(6,4,-3);
   scene.add(fillLight);
 }catch(e){}
 const real=renderer.render.bind(renderer);
 renderer.render=(s,c)=>{if(s!==scene)return real(s,c);const protectedBand=(()=>{const sc=-1.5*getExponent();return sc>=-5.01&&sc<=-0.99;})();
 if(fillLight)fillLight.visible=!protectedBand;
 if(protectedBand){restoreProtectedLook();}
 else{if(EXPOSURE_OVERRIDE)renderer.toneMappingExposure=parseFloat(EXPOSURE_OVERRIDE);fitShadow();}
 if(FIXTURE_MOVE){const t=getTime();for(const g of outer.children){let n=0;g.traverse(o=>{if(o.isMesh)n++});if(n>1)g.rotation.y=t*0.6;}}
 const scale=-1.5*getExponent(),t=getTime();const D=window.__seamDebug||{};let useOuter=D.outer!==null?D.outer:scale>-.9,useFinal=D.final!==null?D.final:scale< -5.55;if(D.outer!==null||D.final!==null){useOuter=D.outer===true;useFinal=D.final===true;}const fullyFinal=useFinal&&(D.final===true||scale<=-5.8);
  outer.visible=useOuter;final.visible=useFinal;if(!window.__noForceVisible)for(const g of [outer,final])for(const o of g.children)o.visible=true;
  for(const entry of anim){if(!useOuter)continue;const {m,meshes,group}=entry;if(m.type==='cloth'){for(const {o,base} of meshes){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=base[3*i],q=Math.max(0,Math.min(1,(x-m.pivot[0]-37)/m.length));a.setY(i,base[3*i+1]+m.amplitude*q*Math.sin(t*2.4-q*4));}a.needsUpdate=true;}}else if(m.type==='gate'){const a=m.amplitude*Math.sin(t*.67),p=new THREE.Vector3(...m.pivot);group.rotation.y=a;group.position.copy(p).sub(p.clone().applyAxisAngle(new THREE.Vector3(0,1,0),a));}else{group.position.set(m.amplitude*Math.sin(t*.6+m.phase),m.amplitude*.18*Math.sin(t*1.7+m.phase),m.amplitude*.5*Math.cos(t*.6+m.phase));}}
  if(typeof WOVEN!=='undefined'&&WOVEN&&WOVEN.update&&useOuter)WOVEN.update(t);
  if(typeof DYN!=='undefined'&&DYN&&DYN.update)DYN.update(t,useOuter);
  const hidden=[];if(useOuter||fullyFinal)for(const o of original){if(o.visible){hidden.push(o);o.visible=false;}}
  try{return real(s,c);}finally{for(const o of hidden)o.visible=true;}
 };
 // Author-requested removals (2026-12-10): the two circled source sheets at
// scale -5.42 and -2.26. Identified by the exact bbox centres measured from the
// runtime; removed from the scene (the supplied files are untouched).
const REMOVE_IDX=[380,382];
const removedSheets=[];
const removeObjs=[];
for(const i of REMOVE_IDX){const o=original[i];if(o)removeObjs.push({i,o});}
for(const {i,o} of removeObjs){
  const m=o.material;
  const ok=!!(m&&m.color&&m.color.getHexString()==='ffffff'&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position&&Math.round(o.geometry.attributes.position.count/3)===375);
  if(!ok){removedSheets.push({idx:i,verified:false,skipped:true});continue;}
  if(o.parent)o.parent.remove(o);
  const k=original.indexOf(o);if(k>=0)original.splice(k,1);
  removedSheets.push({idx:i,verified:ok});
}
window.grayboxV2RemovedSheets=removedSheets;
let shoreSpecIn=null;try{const rs=await fetch(new URL('./shoreline-spec.json',import.meta.url));if(rs.ok)shoreSpecIn=await rs.json();}catch(e){}
 const TOOLS_ON=(new URLSearchParams(location.search)).get('tools')==='1';
 const shoreGen=makeShoreline(THREE,outer,shoreSpecIn);if(TOOLS_ON)shoreGen.generate();
 let strataSpecIn=null;try{const rstr=await fetch(new URL('./strata-spec.json',import.meta.url));if(rstr.ok)strataSpecIn=await rstr.json();}catch(e){}
 const strataGen=makeStrataCut(THREE,outer,strataSpecIn);if(TOOLS_ON)strataGen.generate();
 window.grayboxV2Strata={spec:strataGen.spec,stats:()=>strataGen.stats,rebuild:(p)=>strataGen.rebuild(p)};
 window.grayboxV2Shore={spec:shoreGen.spec,stats:()=>shoreGen.stats,rebuild:(p)=>{const st=shoreGen.rebuild(p);window.grayboxV2Shore.spec=shoreGen.spec;return st;}};
 window.grayboxV2ShoreDetail=shoreGen.stats;
 applyWaterEnv();
 try{
   // precompile both bands once off-camera so the S02/S04 reveal does not hitch
   const wasFinal=final.visible, wasOuter=outer.visible;
   final.visible=true; outer.visible=false; renderer.compile(scene,camera);
   final.visible=false; outer.visible=true; renderer.compile(scene,camera);
   final.visible=wasFinal; outer.visible=wasOuter; renderer.shadowMap.needsUpdate=true;
 }catch(e){}
 // D080 P02 woven landscape — seeded strand bundle with a real wind field, replacing
 // the old lifted-skin surfaces (which are removed from the exported asset).
 const WOVEN=(()=>{
   const seed=3.7, STRANDS=320, SEG=26;
   const region={x0:-2100,x1:-900,z0:4300,z1:6500,y0:20,y1:640};
   const rnd=(n)=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
   const base=new Float32Array(STRANDS*SEG*3), pos=new Float32Array(STRANDS*SEG*3);
   const cols=new Float32Array(STRANDS*SEG*3);
   const anchors=[];
   for(let s=0;s<STRANDS;s++){
     const u=rnd(s*3.1+seed), v=rnd(s*7.7+seed*2.3), w=rnd(s*1.9+seed*3.1);
     const ax=region.x0+(region.x1-region.x0)*u;
     const az=region.z0+(region.z1-region.z0)*v;
     const ay=region.y0+(region.y1-region.y0)*(0.25+0.75*w);
     anchors.push([ax,ay,az]);
     const len=140+260*rnd(s*5.3+1.1);
     // strand hangs down and drifts with a curvature varying per strand
     for(let k=0;k<SEG;k++){
       const t=k/(SEG-1);
       const x=ax+Math.sin(t*2.4+u*6)*40*t + (v-0.5)*120*t;
       const z=az+Math.cos(t*1.8+v*5)*36*t;
       const y=ay-len*t;
       const i=(s*SEG+k)*3;
       base[i]=x;base[i+1]=y;base[i+2]=z;
       pos[i]=x;pos[i+1]=y;pos[i+2]=z;
       const c=0.55+0.35*w;
       cols[i]=c*0.95;cols[i+1]=c*0.93;cols[i+2]=c*0.85;
     }
   }
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.BufferAttribute(pos,3));
   g.setAttribute('color',new THREE.BufferAttribute(cols,3));
   const idx=[];
   for(let s=0;s<STRANDS;s++){for(let k=0;k<SEG-1;k++){const a=s*SEG+k,b=a+1;idx.push(a,b);}}
   g.setIndex(idx);
   const lines=new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0.9}));
   lines.name='d080_woven_strands';
   // sparse points at strand midpoints for density variation
   const pV=new Float32Array(STRANDS*3);
   for(let s=0;s<STRANDS;s++){const i=(s*SEG+Math.floor(SEG*0.6))*3;pV[s*3]=base[i];pV[s*3+1]=base[i+1];pV[s*3+2]=base[i+2];}
   const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pV,3));
   const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:0xf2ead6,size:2.2,sizeAttenuation:true,transparent:true,opacity:0.8}));
   pts.name='d080_woven_points';
   const grp=new THREE.Group();grp.name='d080_woven_field';grp.add(lines,pts);
   outer.add(grp);
   const wind=(t,x,z)=>{
     const a=0.6*Math.sin(t*0.6+x*0.0012+z*0.0007)+0.4*Math.sin(t*1.1+z*0.0021);
     return {x:a*14, z:Math.cos(t*0.5+z*0.0015)*10};
   };
   return {strands:STRANDS,segments:SEG,group:grp,update(t){
     const a=lines.geometry.attributes.position.array;
     for(let s=0;s<STRANDS;s++){
       const ax=anchors[s][0],az=anchors[s][2];
       const w=wind(t,ax,az);
       for(let k=0;k<SEG;k++){
         const i=(s*SEG+k)*3;const t2=k/(SEG-1);
         a[i]=base[i]+w.x*t2*t2; a[i+2]=base[i+2]+w.z*t2*t2;
       }
     }
     lines.geometry.attributes.position.needsUpdate=true;
   }};
 })();
 window.grayboxV2Woven=WOVEN;
 // D081 M01 — shared-wind dynamics: paper flyer, hanging light group, water droplets/ripples.
 const DYN=(()=>{
   const windAt=(t,x,z)=>{
     const a=0.6*Math.sin(t*0.6+x*0.0012+z*0.0007)+0.4*Math.sin(t*1.1+z*0.0021);
     return {x:a*14, y:2.5*Math.sin(t*0.9+x*0.002), z:Math.cos(t*0.5+z*0.0015)*10, w:a};
   };
   // --- paper flyer (P03): flat folded-paper triangles, path + banking + wind drift
   const flyerGeo=new THREE.BufferGeometry();
   const fv=new Float32Array([0,0,0, 26,0,-8, 0,0,-3, 0,0,0, 0,0,-3, -12,0,-9, 0,1.5,0, 0,0,-3, 26,0,-8]);
   flyerGeo.setAttribute('position',new THREE.BufferAttribute(fv,3)); flyerGeo.computeVertexNormals();
   const flyer=new THREE.Mesh(flyerGeo,new THREE.MeshStandardMaterial({color:0xf2ecdc,roughness:0.9,metalness:0,side:THREE.DoubleSide}));
   flyer.name='d081_paper_flyer'; outer.add(flyer);
   // --- hanging light group (P04): curved support line + strands + luminous endpoints
   const lightGrp=new THREE.Group(); lightGrp.name='d081_hanging_lights';
   const supPts=[]; for(let i=0;i<=20;i++){const t2=i/20;supPts.push(new THREE.Vector3(-420+840*t2, 95+40*Math.sin(Math.PI*t2), 700+1500*t2));}
   const supGeo=new THREE.BufferGeometry().setFromPoints(supPts);
   lightGrp.add(new THREE.Line(supGeo,new THREE.LineBasicMaterial({color:0x8a7a5e,transparent:true,opacity:0.9})));
   const lit=[]; const litPos=[];
   for(let i=1;i<20;i+=2){
     const p=supPts[i];const L=60+110*((i*37)%100)/100;
     const sg=new THREE.BufferGeometry().setFromPoints([p,new THREE.Vector3(p.x,p.y,p.z-L)]);
     lightGrp.add(new THREE.Line(sg,new THREE.LineBasicMaterial({color:0x9a8a6a,transparent:true,opacity:0.75})));
     const lm=new THREE.Mesh(new THREE.SphereGeometry(4.5,8,6),new THREE.MeshBasicMaterial({color:0xfff0c8}));
     lm.position.set(p.x,p.y,p.z-L); lightGrp.add(lm); lit.push(lm);
   }
   outer.add(lightGrp);
   // --- droplets + ripples at the macro pool edge (P06 subset)
   const drops=[]; const dropGeo=new THREE.BufferGeometry();
   const dpos=new Float32Array(160*3), dvel=[];
   for(let i=0;i<160;i++){const a=(i*0.618033)*Math.PI*2,r=300+900*((i*13)%7)/7;
     dpos[i*3]=-810+Math.cos(a)*r; dpos[i*3+1]=200+500*((i*7)%5)/5; dpos[i*3+2]=-4738+Math.sin(a)*r*2.6; dvel.push([-3-4*((i*3)%5)/5,-8-6*((i*5)%7)/7]);}
   dropGeo.setAttribute('position',new THREE.BufferAttribute(dpos,3));
   const dropsObj=new THREE.Points(dropGeo,new THREE.PointsMaterial({color:0xbfd6d8,size:4.2,sizeAttenuation:true,transparent:true,opacity:0.85}));
   dropsObj.name='d081_droplets'; outer.add(dropsObj);
   const ripples=[]; const ripGrp=new THREE.Group(); ripGrp.name='d081_ripples';
   for(let i=0;i<8;i++){
     const g=new THREE.RingGeometry(6,8,28); const m=new THREE.MeshBasicMaterial({color:0xcfe4e4,transparent:true,opacity:0.35,side:THREE.DoubleSide});
     const r=new THREE.Mesh(g,m); r.rotation.x=-Math.PI/2; ripGrp.add(r); ripples.push({m:r,phase:i*0.9,scale:0});
   }
   outer.add(ripGrp);
   return {windAt, update(t,useOuter){
     if(!useOuter)return;
     // flyer: closed path around the basin at height 260..420, banking + wind drift
     const ft=t*0.11; const cx=Math.sin(ft*2*Math.PI)*520, cz=1250+Math.cos(ft*2*Math.PI)*560;
     const nx=Math.sin((ft+0.01)*2*Math.PI)*520, nz=1250+Math.cos((ft+0.01)*2*Math.PI)*560;
     const w=windAt(t,cx,cz);
     flyer.position.set(cx+w.x*2.0,170+70*Math.sin(t*0.4)+w.y,cz+w.z*2.0);
     flyer.lookAt(nx+w.x*2,170+70*Math.sin(t*0.4),nz+w.z*2);
     flyer.rotateZ(0.5*Math.sin(t*0.7)); flyer.rotateX(0.25*Math.sin(t*0.5));
     // hanging lights sway in the same wind
     for(let i=0;i<lit.length;i++){const lm=lit[i];const base=-40-70*((i*37)%100)/100;lm.position.y=95+40*Math.sin(Math.PI*((i*2+1)/20))+base+4*Math.sin(t*0.8+i);lm.position.x=lm.position.x+Math.sin(t*0.6+i)*0.6;}
     // droplets fall and respawn; ripples expand from landing
     const arr=dropsObj.geometry.attributes.position.array;
     for(let i=0;i<160;i++){
       const j=i*3; arr[j]+=dvel[i][0]*0.06; arr[j+1]+=dvel[i][1]*0.06*60/60; arr[j+2]+=Math.sin(t*0.5+i)*0.15;
       if(arr[j+1]<-4){arr[j+1]=80+90*((i*7)%5)/5; arr[j]=-520+Math.cos(i*1.7)*420; arr[j+2]=950+Math.sin(i*1.7)*320;}
     }
     dropsObj.geometry.attributes.position.needsUpdate=true;
     for(const rp of ripples){rp.phase+=0.006; const ph=rp.phase%1; rp.m.position.set(-520+Math.cos(rp.phase*6.28)*360,-2.2,950+Math.sin(rp.phase*6.28)*260); rp.m.scale.setScalar(1+ph*22); rp.m.material.opacity=0.3*(1-ph);}
   }};
 })();
 window.grayboxV2Dyn=DYN;
 const RUNTIME_BANK=(new URLSearchParams(location.search)).get('bank')==='1';
 const realBank=RUNTIME_BANK?buildRealBank():null;
 window.grayboxV2RealBank=realBank;
 window.grayboxV2={outer:outer.children.length,final:final.children.length,original:original.length,protectedBand:[-5,-1],getScale:()=>-1.5*getExponent(),variant:VARIANT||null,glbUrl:GLB_URL};
 if(VARIANT==='d082-space'&&!TEST_GLB){
  // an explicit ?glb= fixture wins over the named variant; the variant runtime
  // is not installed in that diagnostic mode.
  const runtime=await import('./space/runtime.js');
  await runtime.install({THREE,scene,camera,renderer,outer,final,getExponent,getTime,findMesh});
 }
 // Read-only debug handle for spatial diagnostics and D082 evidence tooling.
 // It exposes existing objects only; it never changes the camera or world.
 window.grayboxV2Debug={scene,camera,THREE,outer,final,original,renderer};
}
