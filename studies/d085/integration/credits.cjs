// Generate the public source/licence page from studies/d085/library. This is a
// delivery record, not a new runtime feature.
const fs=require('fs'),path=require('path')
const root=path.resolve(__dirname,'..')
const repo=path.resolve(root,'../..')
const lib=path.join(root,'library')
const out=path.join(repo,'graybox-mvp/public/final/studies/living-archive/credits.html')
const works=fs.readdirSync(lib,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>JSON.parse(fs.readFileSync(path.join(lib,e.name,'work.json'),'utf8'))).sort((a,b)=>a.workId.localeCompare(b.workId))
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const licenses={};for(const w of works)licenses[w.license]=(licenses[w.license]||0)+1
const rows=works.map(w=>`<tr><td><code>${esc(w.workId)}</code><br><b>${esc(w.title)}</b></td><td>${esc(w.artist)}<br><span class="meta">${esc(w.date)}</span></td><td>${esc(w.license)}</td><td>${esc(w.credit)}</td><td><a href="${esc(w.source)}">来源 ↗</a><br><a href="${esc(w.rights)}">许可 ↗</a></td></tr>`).join('\n')
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gray Books: Living Archive — Sources &amp; Licenses</title><style>
*{box-sizing:border-box}body{margin:0;background:#f4f2ec;color:#24221d;font:15px/1.65 Georgia,"Songti SC",serif}.wrap{max-width:1400px;margin:0 auto;padding:34px 48px 70px}a{color:#9b5034}small,.meta{font:11px/1.6 ui-monospace,Menlo,monospace;letter-spacing:.04em;color:#7c7567}h1{font-size:38px;font-weight:400;line-height:1.1;margin:10px 0 12px}h2{font-size:24px;font-weight:400;border-top:1px solid #d9d3c4;padding-top:18px;margin:30px 0 10px}table{width:100%;border-collapse:collapse;font-size:13px}th{text-align:left;font:10px ui-monospace,monospace;letter-spacing:.06em;color:#7a7263;border-bottom:1px solid #cfc6b4;padding:8px}td{vertical-align:top;border-bottom:1px solid #e0d9ca;padding:9px 8px}td:first-child{width:20%}td:nth-child(4){width:38%}.note{background:#ede8dc;border-left:3px solid #b56c4d;padding:12px 16px;margin:18px 0}.links a{margin-right:16px}@media(max-width:800px){.wrap{padding:24px 16px 50px}body{font-size:14px}table{font-size:11px}td,th{padding:6px 4px}}
</style></head><body><div class="wrap"><small>GRAYBOX / WORK 02</small><h1>Sources &amp; Licenses</h1><p class="links"><a href="./index.html">← Gray Books: Living Archive 入口</a><a href="./LivingArchive.html">打开体验 ↗</a></p><div class="note">本页列出 Gray Books: Living Archive 图像资产库中的全部 ${works.length} 件作品（${Object.entries(licenses).map(([k,v])=>esc(k)+' '+v).join(' / ')}）。当前运行时嵌入了 17 件；其余作品保留在公开库中。每件均给出原作、来源、许可与修改说明；所有素材仅采用明确的 PD、CC0 或 CC BY。CC BY 素材保留署名、许可链接与修改说明。</div><h2>全部作品</h2><table><thead><tr><th>作品</th><th>作者 / 年代</th><th>许可</th><th>署名 / 修改</th><th>链接</th></tr></thead><tbody>${rows}</tbody></table><p class="meta">本页由 studies/d085/library 的 work.json 生成；构建脚本见 integration/credits.cjs。生成日期：2026-12-17。</p></div></body></html>`
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html)
console.log('credits',works.length,licenses,'->',out)
