// Build the static GitHub Pages tree from graybox-mvp/public.
//
// The runtime server only reads files from public/, so the published site is a
// plain mirror of that directory with the research evidence folders and the
// ignored Genesis engine export left out. Paths stay identical to local
// preview: /final/studies/production-recollection/hud-world.html resolves the
// same way on 127.0.0.1:4350 and on the Pages URL.
//
//   node scripts/build-pages.mjs          # writes output/pages
//
// The one exception is the D032 evidence folder, which the review page links
// and displays; it is copied back after the generic exclusion.

import {cp, mkdir, readdir, rm, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'graybox-mvp/public');
const output = path.join(root, 'output/pages');

// Directories that never belong on the public site: research evidence (heavy
// screenshots and recordings), the git-ignored Godot export and any local
// dependency folders.
const excludedNames = new Set(['evidence', 'genesis-engine', 'node_modules', '.DS_Store']);
// The D032 review page shows its own evidence set, and compares three figures
// against the D031 evidence. Everything else marked evidence stays in the repo.
const reinstated = [
  'final/studies/production-recollection/evidence',
  'final/studies/production-world/evidence/E.png',
  'final/studies/production-world/evidence/F.png',
  'final/studies/production-world/evidence/Reference-Book.png',
];

const landing = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#e6e5df">
<title>Graybox</title>
<style>
:root{--ink:#282b26;--secondary:#63665e;--paper:#e6e5df;--line:#c8ccc0;--accent:#536548;color-scheme:light}
*{box-sizing:border-box}
html,body{margin:0;min-height:100%}
body{background:var(--paper);color:var(--ink);font:14px/1.8 Inter,"Segoe UI","Microsoft Yahei",sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:760px;margin:0 auto;padding:clamp(48px,12vh,120px) 28px 64px}
.eyebrow{font-size:9px;letter-spacing:.18em;color:var(--secondary);margin:0 0 26px}
h1{font-family:Georgia,"Songti SC","Noto Serif CJK SC",serif;font-weight:400;font-size:clamp(38px,7vw,64px);letter-spacing:.16em;line-height:1;margin:0 0 18px}
.lead{max-width:34em;font-family:Georgia,"Songti SC","Noto Serif CJK SC",serif;font-size:15px;line-height:2;color:#4b5046;margin:0 0 54px}
nav{display:flex;flex-direction:column;border-top:1px solid var(--line)}
a.entry{display:grid;grid-template-columns:1fr auto;gap:6px 24px;align-items:baseline;padding:23px 4px;border-bottom:1px solid var(--line);color:inherit;text-decoration:none;transition:background .18s,transform .18s}
a.entry:hover,a.entry:focus-visible{background:#eeece5;transform:translateX(3px)}
.entry-title{font-family:Georgia,"Songti SC","Noto Serif CJK SC",serif;font-size:21px;line-height:1.4}
.entry-meta{grid-column:1;font-size:11px;line-height:1.85;color:var(--secondary);max-width:38em}
.entry-go{grid-row:1 / span 2;grid-column:2;align-self:center;font-size:15px;color:var(--accent)}
footer{margin-top:56px;font-size:10px;letter-spacing:.04em;color:#72776b;display:flex;flex-wrap:wrap;gap:8px 20px}
footer a{color:inherit}
@media (max-width:560px){main{padding:44px 22px 52px}.entry-title{font-size:19px}}
</style>
</head>
<body>
<main>
<p class="eyebrow">AN AUTHOR'S WORLD IN PROGRESS · D032</p>
<h1>GRAYBOX</h1>
<p class="lead">一个持续发展的作者世界。按尺度与运动组织，不是可以自由漫游的场地。</p>
<nav>
<a class="entry" href="final/studies/production-recollection/hud-world.html">
<span class="entry-title">航行视野</span>
<span class="entry-meta">从黑面退到外部，再连续进入最深处。W 往里，S 往外，按住 Shift 加速，滚轮也能前后移动。</span>
<span class="entry-go" aria-hidden="true">↗</span>
</a>
<a class="entry" href="exhibition/index.html">
<span class="entry-title">展厅</span>
<span class="entry-meta">关于观看、替身、表征与造世界。一条可以跳过的观看路线，也可以自由进入对象和资料。</span>
<span class="entry-go" aria-hidden="true">↗</span>
</a>
<a class="entry" href="final/studies/production-recollection/index.html">
<span class="entry-title">制作记录</span>
<span class="entry-meta">材料、图像与生成；原始资料、构造图与实机证据。技术检查通过不等于艺术验收。</span>
<span class="entry-go" aria-hidden="true">↗</span>
</a>
</nav>
<footer>
<span>Graybox / Final Edition</span>
<a href="https://github.com/PseudoPau/graybox">源码 ↗</a>
</footer>
</main>
</body>
</html>
`;

await rm(output, {recursive: true, force: true});
await mkdir(output, {recursive: true});

await cp(source, output, {
  recursive: true,
  filter: src => {
    const rel = path.relative(source, src);
    if (!rel) return true;
    return !rel.split(path.sep).some(part => excludedNames.has(part));
  },
});

// fs.cp creates the destination directory before filtering its children, so
// excluded folders can survive as empty shells.
async function pruneEmpty(directory) {
  let kept = 0;
  for (const entry of await readdir(directory, {withFileTypes: true})) {
    const full = path.join(directory, entry.name);
    if (!entry.isDirectory()) {
      kept += 1;
      continue;
    }
    const nested = await pruneEmpty(full);
    if (nested) kept += nested;
    else await rm(full, {recursive: true, force: true});
  }
  return kept;
}
await pruneEmpty(output);

for (const rel of reinstated) {
  await cp(path.join(source, rel), path.join(output, rel), {recursive: true});
}

await writeFile(path.join(output, '.nojekyll'), '');
await writeFile(path.join(output, 'index.html'), landing);

async function measure(directory) {
  let bytes = 0;
  let files = 0;
  for (const entry of await readdir(directory, {withFileTypes: true})) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      const nested = await measure(full);
      bytes += nested.bytes;
      files += nested.files;
    } else {
      bytes += (await stat(full)).size;
      files += 1;
    }
  }
  return {bytes, files};
}

const {bytes, files} = await measure(output);
console.log(`pages build → ${path.relative(root, output)}`);
console.log(`${files} files, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
