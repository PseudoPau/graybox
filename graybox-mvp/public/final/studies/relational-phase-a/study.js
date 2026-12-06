import {worlds,joints,states,stateNames,gates} from './construction-data.js';
const $=s=>document.querySelector(s);
const el=(tag,text,className)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(className)n.className=className;return n;};
for(const [i,[coordinate,description]] of states.entries()){const row=el('div');row.append(el('b',coordinate),el('p',stateNames[i]),el('span',description));$('#state-list').append(row);}
for(const w of worlds){const article=el('article',null,'world');article.id=w.id;
 const head=el('div',null,'world-head');head.append(el('span',`${w.n} / ${w.range}`),el('h3',w.name));article.append(head,el('p',w.thesis,'thesis'));
 const drawing=el('div',null,'drawing');drawing.dataset.file=`${w.n}-${w.id}.svg`;article.append(drawing);
 const links=el('div',null,'drawing-links'),link=el('a','独立综合构造图 ↗');link.href=`drawings/${drawing.dataset.file}`;link.target='_blank';links.append(link);article.append(links);
 const dl=el('dl',null,'method');for(const [key,name] of [['material','M / 物性'],['action','F / 作用'],['history','H / 历史'],['scale','S / 比例'],['operators','条件与形态算子'],['absence','移除观者 / 删减检验']]){const row=el('div');row.append(el('dt',name),el('dd',w[key]));dl.append(row);}article.append(dl);
 const more=el('details');more.append(el('summary','局部继承、工程复用与未解决事项'),el('p',`继承部位：${w.focus}`),el('p',w.reuse),el('p',`待验证：${w.risk}`));article.append(more);$('#atlas').append(article);
 const reuse=el('div',null,'reuse-row');reuse.append(el('b',w.name),el('span',w.reuse));$('#reuse-list').append(reuse);
}
for(const j of joints){const row=el('article',null,'joint'),a=el('div'),b=el('div');a.append(el('span',`${j.id} / ${j.part}`,'tag'),el('h3',`${worlds.find(w=>w.id===j.from).name} → ${worlds.find(w=>w.id===j.to).name}`),el('code',`O = (${j.origin.join(', ')})`),el('code',`s = ${j.scale}`),el('code',`pitch / yaw / roll = ${j.rotation.join(' / ')}°`));
 for(const [title,key] of [['继承','retained'],['前进','transition'],['返回','reverse']]){const p=el('p');p.append(el('strong',title+' / '),document.createTextNode(j[key]));b.append(p);}row.append(a,b);$('#joint-list').append(row);
}
gates.forEach(([name,evidence,limit],i)=>{const row=el('div',null,'gate');row.append(el('span',String(i+1).padStart(2,'0'),'number'),el('b',name),el('span',evidence),el('em',limit));$('#gates').append(row);});
const errors=[];
await Promise.all([...document.querySelectorAll('.drawing')].map(async host=>{try{const r=await fetch(`drawings/${host.dataset.file}`);if(!r.ok)throw Error(`${r.status} ${host.dataset.file}`);const doc=new DOMParser().parseFromString(await r.text(),'image/svg+xml');if(doc.querySelector('parsererror'))throw Error('Invalid SVG');host.append(document.importNode(doc.documentElement,true));}catch(e){errors.push(e.message);host.append(el('p',`图纸加载失败：${e.message}`));}}));
try{const r=await fetch('drawings/local-frames.json');if(!r.ok)throw Error(r.status);const d=await r.json();$('#frame-data').textContent=JSON.stringify({convention:d.convention,route:d.route,frames:d.frames},null,2);}catch(e){errors.push(e.message);}
$('#annotations').addEventListener('change',e=>document.body.classList.toggle('no-annotations',!e.target.checked));
$('#route').addEventListener('change',e=>document.body.classList.toggle('show-route',e.target.checked));
$('#zoom').addEventListener('change',e=>document.documentElement.style.setProperty('--width',e.target.value+'%'));
document.documentElement.dataset.studyReady=errors.length?'error':'ready';
if(errors.length)console.error('Construction study:',errors);
