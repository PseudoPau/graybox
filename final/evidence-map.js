import * as THREE from '../exhibition/vendor/three.module.js';
import {OrbitControls} from '../exhibition/vendor/OrbitControls.js';
import {ARCHIVE} from './config.js';
import {ARCHIVE_GROUPS,ARCHIVE_PLACEMENT,ARCHIVE_RELATIONS} from './archive-layout.js';

export function createEvidenceMap(container){
  const make=(tag,text,className)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(className)el.className=className;return el;};
  const shell=make('div',null,'evidence-shell'),toolbar=make('div',null,'evidence-toolbar');
  const hint=make('p','拖动旋转 · 滚轮缩放 · 右键 / Shift 拖动平移 · 点击材料聚焦');
  const overview=make('button','返回全局');overview.id='map-overview';toolbar.append(hint,overview);
  const stage=make('div',null,'evidence-stage'),canvas=make('canvas');canvas.setAttribute('aria-label','立体创作档案，亦可通过右侧目录选择材料');stage.append(canvas);
  const sidebar=make('aside',null,'evidence-sidebar'),detail=make('section',null,'evidence-detail'),list=make('nav',null,'evidence-index');list.setAttribute('aria-label','档案材料目录');
  detail.append(make('h3','选择一件材料'),make('p','原图、口述、原型与否定过程按六类人工编排。目录与空间中的材料对应；来源缺失处保留待补索引。'));
  const original=make('section',null,'archive-original');original.hidden=true;
  sidebar.append(detail,list);shell.append(toolbar,stage,original,sidebar);container.append(shell);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setClearColor('#ddd9cd');renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-12,12,10,-10,.1,100);camera.position.set(12,20,23);
  const controls=new OrbitControls(camera,canvas);controls.target.set(0,0,1);controls.enableDamping=true;controls.dampingFactor=.13;controls.minZoom=.6;controls.maxZoom=5;controls.minPolarAngle=.12;controls.maxPolarAngle=Math.PI*.46;controls.screenSpacePanning=true;controls.update();
  const resources=new Set(),cards=[],threads=[],categoryLabels=[],loaderQueue=[];let loading=0,selected=null,disposed=false,raf=0,focus=null,draws=0;
  const own=x=>(resources.add(x),x),plane=own(new THREE.PlaneGeometry(3.1,2.28));
  scene.add(new THREE.HemisphereLight('#fff9ed','#7c806d',3));const light=new THREE.DirectionalLight('#ffffff',2);light.position.set(-3,14,4);scene.add(light);
  function texture(c){const t=own(new THREE.CanvasTexture(c));t.colorSpace=THREE.SRGBColorSpace;return t;}
  function titleCanvas(title,subtitle,missing=false){const c=document.createElement('canvas');c.width=512;c.height=384;const ctx=c.getContext('2d');ctx.fillStyle=missing?'#d9d2c4':'#f0eade';ctx.fillRect(0,0,512,384);ctx.fillStyle='#343e33';ctx.font='17px monospace';ctx.fillText(subtitle.slice(0,43),24,34);ctx.font='24px "PingFang SC", sans-serif';const parts=title.match(/.{1,22}/gu)||[];parts.forEach((p,i)=>ctx.fillText(p,24,92+i*38));ctx.strokeStyle='#a59b80';ctx.beginPath();ctx.moveTo(24,324);ctx.lineTo(488,324);ctx.stroke();ctx.font='16px sans-serif';ctx.fillText(missing?'原始材料待补充':'选择 · 聚焦 · 阅读来源',24,356);return c;}
  function pump(){while(!disposed&&loading<2&&loaderQueue.length){const job=loaderQueue.shift();loading++;const img=new Image();img.onload=()=>{loading--;if(!disposed){const ctx=job.canvas.getContext('2d'),w=464,h=266,ratio=Math.min(w/img.width,h/img.height);ctx.fillStyle='#e7e0d2';ctx.fillRect(24,48,w,h);ctx.drawImage(img,24+(w-img.width*ratio)/2,48+(h-img.height*ratio)/2,img.width*ratio,img.height*ratio);ctx.fillStyle='#303b31';ctx.font='16px sans-serif';ctx.fillText(job.title.slice(0,30),24,356);job.texture.needsUpdate=true;wake();pump();}};img.onerror=()=>{loading--;if(!disposed){job.failed=true;wake();pump();}};img.src=job.href;}}
  for(const placement of ARCHIVE_PLACEMENT){
    const item=ARCHIVE[placement.index],c=titleCanvas(item.title,item.date,!item.href),t=texture(c);
    const group=new THREE.Group();group.position.set(...placement.position);group.rotation.y=placement.turn;scene.add(group);
    const material=own(new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide})),face=new THREE.Mesh(plane,material);face.rotation.x=-Math.PI/2;face.userData.index=placement.index;group.add(face);
    const edgeGeometry=own(new THREE.EdgesGeometry(plane)),edgeMaterial=own(new THREE.LineBasicMaterial({color:'#a49b85'})),edge=new THREE.LineSegments(edgeGeometry,edgeMaterial);edge.rotation.copy(face.rotation);edge.position.y=.008;group.add(edge);
    cards.push({index:placement.index,group,face,edgeMaterial,texture:t,canvas:c,item,requested:false});
    const button=make('button',item.title,'archive-select');button.dataset.index=placement.index;button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>select(placement.index));list.append(button);
  }
  for(const group of ARCHIVE_GROUPS){const label=make('span',group.title,'map-category');stage.append(label);categoryLabels.push({label,position:new THREE.Vector3(...group.position)});}
  for(const relation of ARCHIVE_RELATIONS){const a=cards.find(c=>c.index===relation.from).group.position,b=cards.find(c=>c.index===relation.to).group.position;const geometry=own(new THREE.BufferGeometry().setFromPoints([a.clone().add(new THREE.Vector3(0,-.08,0)),new THREE.Vector3((a.x+b.x)/2,-.2,(a.z+b.z)/2),b.clone().add(new THREE.Vector3(0,-.08,0))]));const material=own(new THREE.LineBasicMaterial({color:'#aea58e',transparent:true,opacity:.35})),line=new THREE.Line(geometry,material);scene.add(line);threads.push({line,relation});}
  function wake(){if(!raf&&!disposed)raf=requestAnimationFrame(tick);}
  function tick(now){raf=0;if(disposed)return;
    if(focus){const t=Math.min(1,(now-focus.started)/550),e=t*t*(3-2*t);controls.target.lerpVectors(focus.fromTarget,focus.target,e);camera.position.lerpVectors(focus.fromPosition,focus.position,e);camera.zoom=focus.fromZoom+(focus.zoom-focus.fromZoom)*e;camera.updateProjectionMatrix();if(t===1)focus=null;}
    const moving=controls.update();renderer.render(scene,camera);draws++;
    for(const item of categoryLabels){const p=item.position.clone().project(camera);item.label.hidden=Math.abs(p.x)>1||Math.abs(p.y)>1;item.label.style.left=`${(p.x+1)*stage.clientWidth/2}px`;item.label.style.top=`${(1-p.y)*stage.clientHeight/2}px`;}
    const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const card of cards)if(!card.requested&&card.item.image&&frustum.containsPoint(card.group.position)){card.requested=true;loaderQueue.push({href:card.item.image,canvas:card.canvas,texture:card.texture,title:card.item.title});}pump();
    if((moving||focus)&&!raf)wake();
  }
  controls.addEventListener('change',wake);controls.addEventListener('start',()=>{focus=null;wake();});
  function moveTo(target,zoom){focus={started:performance.now(),fromTarget:controls.target.clone(),target,fromPosition:camera.position.clone(),position:target.clone().add(new THREE.Vector3(12,20,22)),fromZoom:camera.zoom,zoom};wake();}
  function closeOriginal(){original.hidden=true;stage.hidden=false;shell.classList.remove('reading');resize();wake();}
  function openOriginal(item){
    original.replaceChildren();original.hidden=false;stage.hidden=true;shell.classList.add('reading');
    const head=make('div',null,'original-toolbar'),back=make('button','返回空间'),minus=make('button','−'),plus=make('button','＋');back.addEventListener('click',closeOriginal);head.append(back);
    const body=make('div',null,'original-content');original.append(head,body);
    if(item.image){let zoom=1;const img=make('img');img.src=item.image;img.alt=item.title;img.draggable=false;body.append(img);const update=()=>{img.style.width=`${zoom*100}%`;img.style.maxWidth='none';};minus.setAttribute('aria-label','缩小原图');plus.setAttribute('aria-label','放大原图');minus.addEventListener('click',()=>{zoom=Math.max(.5,zoom-.5);update();});plus.addEventListener('click',()=>{zoom=Math.min(5,zoom+.5);update();});head.append(minus,plus);update();}
    else if(item.href?.startsWith('./sources/')){
      body.append(make('p','正在读取原文…'));fetch(item.href).then(r=>{if(!r.ok)throw new Error('无法读取原文');return r.text();}).then(text=>{if(disposed||original.hidden)return;const doc=new DOMParser().parseFromString(text,'text/html');doc.querySelectorAll('script,style').forEach(n=>n.remove());const article=make('article');for(const node of [...doc.body.childNodes])article.append(document.importNode(node,true));article.querySelectorAll('a').forEach(a=>{a.href=new URL(a.getAttribute('href'),new URL(item.href,location.href)).href;a.target='_blank';a.rel='noopener';});body.replaceChildren(article);}).catch(()=>body.replaceChildren(make('p','原文暂时无法读取。可通过原始来源链接打开。')));
    }
  }
  function select(index){closeOriginal();selected=index;const card=cards.find(c=>c.index===index),item=card.item;for(const c of cards)c.edgeMaterial.color.set(c.index===index?'#a15338':'#a49b85');for(const thread of threads){const active=thread.relation.from===index||thread.relation.to===index;thread.line.material.opacity=active?.85:.16;thread.line.material.color.set(active?'#93684d':'#aea58e');}
    list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.index)===index)));
    detail.replaceChildren(make('p',item.category,'eyebrow'));const title=make('h3',item.title);title.id='archive-selected-title';detail.append(title,make('small',`${item.date} · ${item.type}`),make('p',item.question),make('p',item.relation),make('code',item.source));
    for(const relation of ARCHIVE_RELATIONS.filter(r=>r.from===index||r.to===index)){const b=make('button',relation.label,'archive-relation');b.addEventListener('click',()=>select(relation.from===index?relation.to:relation.from));detail.append(b);}
    if(item.image||item.href?.startsWith('./sources/')){const read=make('button',item.image?'展开原图 ↗':'展开原文 ↗','archive-read');read.addEventListener('click',()=>openOriginal(item));detail.append(read);}
    if(item.href){const link=make('a','打开原始来源 ↗');link.href=item.href;link.target='_blank';link.rel='noopener';link.className='archive-source';detail.append(link);}
    moveTo(card.group.position.clone(),1.9);
  }
  overview.addEventListener('click',()=>{closeOriginal();selected=null;moveTo(new THREE.Vector3(0,0,1),1);});
  const raycaster=new THREE.Raycaster();let down;
  canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});
  canvas.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)return;const bounds=canvas.getBoundingClientRect();raycaster.setFromCamera(new THREE.Vector2((e.clientX-bounds.left)/bounds.width*2-1,1-(e.clientY-bounds.top)/bounds.height*2),camera);const hit=raycaster.intersectObjects(cards.map(c=>c.face))[0];if(hit)select(hit.object.userData.index);});
  function resize(){if(disposed||stage.hidden)return;const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);const vertical=10;camera.left=-vertical*w/h;camera.right=vertical*w/h;camera.top=vertical;camera.bottom=-vertical;camera.updateProjectionMatrix();wake();}
  const observer=new ResizeObserver(resize);observer.observe(stage);resize();wake();
  return {dispose(){disposed=true;if(raf)cancelAnimationFrame(raf);observer.disconnect();controls.dispose();for(const r of resources)r.dispose();renderer.dispose();shell.remove();},snapshot(){const rect=canvas.getBoundingClientRect();return {selected,draws,camera:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom,textures:renderer.info.memory.textures,reading:!original.hidden,cards:cards.map(c=>{const p=c.group.getWorldPosition(new THREE.Vector3()).project(camera);return {index:c.index,x:rect.left+(p.x+1)*rect.width/2,y:rect.top+(1-p.y)*rect.height/2};})};}};
}
