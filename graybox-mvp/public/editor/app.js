(()=>{
  const $=id=>document.getElementById(id),fields=['title','question','group','body'];
  const key=id=>'graybox.author-draft.'+id;
  let data=null,currentId=null,baseRevision=null,dirty=false,saving=false;
  const values=()=>Object.fromEntries(fields.map(id=>[id,$(id).value]));
  const status=(text,error=false)=>{$('status').textContent=text;$('status').classList.toggle('error',error);};
  const draft=()=>({id:currentId,revision:baseRevision,...values()});
  function stash(){if(!currentId||!dirty)return;try{localStorage.setItem(key(currentId),JSON.stringify(draft()));}catch{status('浏览器无法缓存草稿，请先下载当前草稿。',true);}}
  function load(id,{restore=true}={}){currentId=id;const item=data.chapters.find(c=>c.id===id);let saved=null;try{saved=restore?JSON.parse(localStorage.getItem(key(id))):null;}catch{}const valid=saved&&fields.every(f=>typeof saved[f]==='string');baseRevision=valid?saved.revision:data.revision;for(const f of fields)$(f).value=valid?saved[f]:item[f];dirty=!!valid;$('draft-note').textContent=valid?'已恢复这台浏览器中的未保存草稿。':'';status(valid?(baseRevision!==data.revision?'草稿对应的原稿已变化。请下载草稿，再重新载入对照。':'草稿已恢复，尚未更新展厅。'):'原稿已载入。',valid&&baseRevision!==data.revision);$('chapter').value=id;}
  async function fetchContent(){const response=await fetch('/api/content-admin',{cache:'no-store'}),value=await response.json();if(!response.ok)throw new Error(value.error||'无法读取原稿。');return value;}
  function populate(){const select=$('chapter');select.replaceChildren();for(const item of data.chapters){const option=document.createElement('option');option.value=item.id;option.textContent=item.title;select.append(option);}const groups=$('groups');groups.replaceChildren();for(const group of new Set(data.chapters.map(c=>c.group))){const option=document.createElement('option');option.value=group;groups.append(option);}select.disabled=false;$('save').disabled=false;}
  $('chapter').onchange=()=>{stash();load($('chapter').value);};
  fields.forEach(id=>$(id).addEventListener('input',()=>{dirty=true;stash();status('草稿保留在当前浏览器，点击保存后更新展厅。');}));
  $('reload').onclick=async()=>{if(saving)return;if(dirty&&!confirm('重新载入会丢弃当前未保存的输入。可以先下载草稿。确定继续？'))return;try{const id=currentId;data=await fetchContent();localStorage.removeItem(key(id));populate();load(id,{restore:false});}catch(error){status(error.message,true);}};
  $('download').onclick=()=>{if(!currentId)return;const v=values(),markdown=`# ${v.title}\n\n<!-- 分组：${v.group} -->\n<!-- 核心问题：${v.question} -->\n\n${v.body}\n`;const url=URL.createObjectURL(new Blob([markdown],{type:'text/markdown;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=currentId;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  $('editor').onsubmit=async event=>{event.preventDefault();if(saving||!data)return;saving=true;stash();$('save').disabled=true;$('chapter').disabled=true;fields.forEach(id=>$(id).readOnly=true);status('正在保存原稿并更新展厅…');try{const response=await fetch('/api/content-admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft())});const result=await response.json();if(!response.ok)throw new Error(result.error||'保存失败，输入仍保留。');const id=currentId;data=result;localStorage.removeItem(key(id));populate();load(id,{restore:false});status('已保存。展厅重新打开或刷新即可看到更新；没有调用 AI。');}catch(error){status(error.message,true);}finally{saving=false;$('save').disabled=false;$('chapter').disabled=false;fields.forEach(id=>$(id).readOnly=false);}};
  window.addEventListener('beforeunload',event=>{if(dirty){stash();event.preventDefault();event.returnValue='';}});
  fetchContent().then(value=>{data=value;populate();load(data.chapters[0].id);}).catch(error=>status(error.message,true));
})();
