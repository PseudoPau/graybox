// Real opt-in server API only. Empty/unavailable never becomes simulated public data.
export function createLedgerReader(container){
  const controller=new AbortController(),signal=controller.signal;
  const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
  const status=el('p','正在连接留言处…');status.className='notice';status.setAttribute('role','status');
  const list=el('section');list.setAttribute('aria-label','公开留言');
  const form=el('form');form.className='board-form';
  const inputs={};for(const [name,title,tag,max] of [['signature','署名','input',40],['message','留言','textarea',800]]){const label=el('label',title),field=el(tag);field.name=name;field.maxLength=max;field.required=true;field.disabled=true;field.autocomplete=name==='signature'?'nickname':'off';label.append(field);form.append(label);inputs[name]=field;}
  const trap=el('input');trap.name='website';trap.tabIndex=-1;trap.autocomplete='off';trap.hidden=true;form.append(trap);
  const submit=el('button','提交留言');submit.disabled=true;form.append(submit);
  container.replaceChildren(status,list,form);let token=null,available=false;
  async function request(path,options={}){const response=await fetch('/api/graybox/ledger'+path,{...options,signal,cache:'no-store'});const data=await response.json();if(!response.ok)throw new Error(data.error||'留言服务暂时不可用。');return data;}
  function show(messages){list.replaceChildren();if(!messages.length){list.append(el('p','目前还没有通过审核的公开留言。'));return;}
    for(const m of messages){const article=el('article');article.append(el('p',m.message),el('small',`${m.signature} · ${m.createdAt.slice(0,10)}`));list.append(article);}
  }
  (async()=>{try{const data=await request('');if(!data.available){status.textContent='留言服务尚未开放。这里没有模拟的访客留言。';return;}available=true;show(data.messages);token=(await request('/challenge')).token;status.textContent='公开留言经审核后显示。提交会真实保存为待审核；阅读与输入期间航行暂停。';for(const f of Object.values(inputs))f.disabled=false;submit.disabled=false;}
    catch(error){if(!signal.aborted)status.textContent=error.message;}
  })();
  form.addEventListener('submit',async event=>{event.preventDefault();if(!available||!token||submit.disabled)return;submit.disabled=true;
    try{await request('',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({signature:inputs.signature.value,message:inputs.message.value,website:trap.value,token})});status.textContent='留言已持久保存，等待审核。审核通过后会公开显示。';inputs.message.value='';token=null;token=(await request('/challenge')).token;}
    catch(error){if(!signal.aborted)status.textContent=error.message;}
    finally{if(!signal.aborted)submit.disabled=!token;}
  });
  return {dispose(){controller.abort();}};
}
