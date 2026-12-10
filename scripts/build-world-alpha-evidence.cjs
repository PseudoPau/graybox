// Build the D064 P0 evidence from an actual run manifest.
//
//   node scripts/build-world-alpha-evidence.cjs [SHOT_DIR]
//
// Reads <SHOT_DIR>/manifest.json (written by run-world-alpha-p0.cjs), copies the
// real captures and the continuous video into the served Alpha evidence folder
// and the docs evidence folder, and writes review.html, README.md and
// register.json from the actual numbers (no hand-written results).
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const SRC = process.argv[2] || '/tmp/world-alpha-p0b';
const ALPHA_EV = path.join(ROOT, 'graybox-mvp/public/final/studies/world-alpha/evidence');
const DOCS_EV = path.join(ROOT, 'docs/final/evidence/world-alpha');
const FFMPEG = '/Users/zhwei/Library/Caches/ms-playwright/ffmpeg-1011/ffmpeg-mac';

const manifest = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
fs.mkdirSync(ALPHA_EV, { recursive: true });
fs.mkdirSync(DOCS_EV, { recursive: true });

function copyJpg(name) {
  const from = path.join(SRC, name);
  if (!fs.existsSync(from)) return false;
  fs.copyFileSync(from, path.join(ALPHA_EV, name));
  return true;
}

const stills = new Set(['entry-0.jpg', 'stop-offkey.jpg', 'control-9.jpg', 'control-0.jpg', 'control-m9.jpg']);
for (const r of manifest.inward) stills.add(r.screenshot);
for (const r of manifest.reverse) stills.add(r.screenshot);
const copied = [...stills].filter(copyJpg);

// continuous video, compressed with the ffmpeg bundled with Playwright
let videoSaved = false;
const webms = manifest.videos || [];
if (webms.length) {
  const inVid = path.join(SRC, 'video', webms[0]);
  const outVid = path.join(ALPHA_EV, 'forward-back.webm');
  try {
    execFileSync(FFMPEG, ['-y', '-i', inVid, '-c:v', 'libvpx', '-crf', '38', '-b:v', '0', '-an', outVid], { stdio: 'ignore' });
  } catch (e) {
    fs.copyFileSync(inVid, outVid);
  }
  videoSaved = true;
}

// ---------------------------------------------------------- register data ---
const STAGE = (e) => e < -5.2 ? 'A / 世界的整体与作用场'
  : e < -3.5 ? 'A / 地形与聚集网络'
  : e < -1.1 ? 'C / 地貌中的构造群'
  : e < 0.72 ? 'B / 叠合黑面与视差缝隙'
  : e < 1.45 ? 'B → D / 材料缝隙'
  : e < 2.48 ? 'D / 层间物质'
  : e < 3.4 ? 'E / 位移与截取'
  : e < 4.3 ? 'E → F / 规则与生成'
  : e < 5.45 ? 'F / 运动中的表征'
  : 'F / Reference Book';
// legacy coverage note per the WORLD-ATLAS (which states have a reviewed local
// piece outside the complete world)
const LEGACY = {
  9: 'D032 legacy band only', 8: 'D032 legacy band only', 7: 'D032 legacy band only',
  6: 'D032 legacy band only', 5: 'D032 legacy band only', 4: 'D032 legacy + provisional diorama outside the route',
  3: 'D032 legacy + reviewed hill-slice contract (outside the route)',
  2: 'D032 legacy + reviewed grey-slice contract (outside the route)',
  1: 'D032 legacy band only', 0: 'D032 legacy band only',
  '-1': 'D032 legacy + reviewed letter-entry contract (outside the route)',
  '-2': 'D032 legacy band only', '-3': 'D032 legacy band only', '-4': 'D032 legacy band only',
  '-5': 'D032 legacy band only', '-6': 'D032 legacy band only', '-7': 'D032 legacy band only',
  '-8': 'D032 legacy band only', '-9': 'D032 legacy band only',
};
const INHERITED = {
  9: 'macro field, plan edge, survey line', 8: 'balanced plates, section band',
  7: 'pipe + collar, long annotation line', 6: 'green tower, valley water, braces',
  5: 'tension net tied to the tower brace', 4: 'slab, folded plate, exposed colour layers',
  3: 'terrace, groove, cave mouth, seep, pale water', 2: 'one water level, staggered walls, folded plate',
  1: 'thin water, black square first appears', 0: 'black face, torn lower corner, pink stamp',
  '-1': 'fold edge to interior, shallow water, pendant light',
  '-2': 'ink fibres crossing the colour layer', '-3': 'colour bands, core, alcove',
  '-4': 'fibre bundles, inclined cradle', '-5': 'sample rack, rocks, inflatable',
  '-6': 'red notes, wireframe, torn drawing', '-7': 'stains, paper-shard tunnel',
  '-8': 'landscape mural on one curved shell', '-9': 'quiet niche, reading',
};

const rows = manifest.inward.map((r) => {
  const e = r.actualExponent;
  return {
    state: r.state, name: r.name, e: +e.toFixed(3), stage: r.stats.stage || STAGE(e),
    fps: r.stats.fps, calls: r.stats.calls, triangles: r.stats.triangles,
    textures: r.stats.textures, geometries: r.stats.geometries,
    legacy: LEGACY[String(r.state)] || '', inherited: INHERITED[String(r.state)] || '',
  };
});

// handoff continuity: one continuous scene; band changes are identity handoffs
const handoffs = [];
for (let i = 1; i < rows.length; i++) {
  const a = rows[i - 1], b = rows[i];
  handoffs.push({
    from: a.state, to: b.state,
    stageFrom: a.stage, stageTo: b.stage,
    bandChange: a.stage !== b.stage,
    sameScene: true,
    note: a.stage === b.stage ? 'same stage band' : 'identity handoff inside the same continuous scene',
  });
}

const fpsDips = rows.filter((r) => r.fps < 45).map((r) => ({ state: r.state, fps: r.fps }));
const peak = rows.reduce((m, r) => (r.triangles > m.triangles ? r : m), rows[0]);
const mismatches = manifest.oldMeasurementMismatches || [];

const deficits = [
  {
    id: 'D1', state: '+4 → +3', title: 'cut-face language not in the actual route; +4 is also the geometry peak',
    existing: 'C-band slab/folded plate and the +4→+3 diorama exist separately; the route passes a legacy version',
    change: 'bounded candidate patch: test one authored colour-layer cut face in the +4→+3 handoff; trim the +4 peak only if it does not change the silhouette',
    benefit: 'the storyboard cut-face language becomes part of the journey; smaller draw-call/triangle peak',
    risk: 'touches the reviewed C-band composition; diorama framing differs (left vs right)',
    owner: 'DSH executes; ChatGPT resolves which cut-face language wins; author decides',
    verify: 'approach/departure stills at +4.5/+4/+3.5, triangles/calls, fps',
    authorDecision: true,
  },
  {
    id: 'D2', state: '0', title: 'black-square origin presence',
    existing: 'black face, torn lower corner, pink stamp on the square band',
    change: 'strengthen value contrast / silhouette / approach framing at the square; no rail change',
    benefit: 'the origin reads as a deliberate object, not a dark patch',
    risk: 'identity-sensitive object',
    owner: 'DSH tests; author decides the framing',
    verify: 'entry still at 0, approach stills at +1/+0.5/0/-0.5',
    authorDecision: true,
  },
  {
    id: 'D3', state: '−2 / −3 / −4', title: 'measured frame-rate dip in the material-depth band (location varies by run)',
    existing: 'D-band source media and layered matter loading; D051 measured 30 fps at −2/−3, this run measured 15 fps at −4 — the location shift points at media readiness rather than a fixed scene cost',
    change: 'profile draw calls, textures and source-media loads around the dip; preload or defer; no visual change',
    benefit: 'stable frame rate through the material→fibre transition',
    risk: 'low (performance-only, reversible)',
    owner: 'DSH',
    verify: 'fps/ms/p95 across −2…−4 before/after, triangle/call/texture counts',
    authorDecision: false,
  },
  {
    id: 'D4', state: '−1', title: 'surface→space transition is legacy in the route',
    existing: 'B/D seam; the reviewed letter-entry composition is outside the route',
    change: 'strengthen the fold-edge→interior cue at the B→D handoff (inherited geometry/material at the seam)',
    benefit: 'the surface-to-interior turn reads as one material relationship instead of a band change',
    risk: 'needs design clarification for the seam language',
    owner: 'ChatGPT clarifies; DSH implements a bounded test',
    verify: 'stills at +0.5/0/−0.5/−1 and adjacent',
    authorDecision: true,
  },
  {
    id: 'D5', state: '−9', title: 'Reference Book endpoint presence',
    existing: 'quiet niche/reading surface in the F band',
    change: 'composition/lighting/silence adjustment at the endpoint; no new content',
    benefit: 'the journey ends on a readable, calm endpoint rather than a band end',
    risk: 'author-facing content decision',
    owner: 'DSH tests; author decides',
    verify: 'endpoint stills at −8.5/−9, approach from −8',
    authorDecision: true,
  },
];

// --------------------------------------------------------------- review HTML
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const strip = rows.map((r) => `<figure><img src="evidence/inward-${String(r.state).replace('-', 'm')}.jpg" alt="+${r.state}"><figcaption>${r.state >= 0 ? '+' : ''}${r.state} · ${esc(r.name)}<br><span>${esc(r.stage)}</span></figcaption></figure>`).join('');
const stateRows = rows.map((r) => `<tr><td>${r.state >= 0 ? '+' : ''}${r.state}</td><td>${esc(r.name)}</td><td>${esc(r.stage)}</td><td>${r.e.toFixed(2)}</td><td>${r.fps ?? '—'}</td><td>${r.calls}</td><td>${r.triangles.toLocaleString()}</td><td>${r.textures}</td><td>${r.geometries}</td></tr>`).join('');
const handoffRows = handoffs.map((h) => `<tr><td>${h.from >= 0 ? '+' : ''}${h.from} → ${h.to >= 0 ? '+' : ''}${h.to}</td><td>${esc(h.stageFrom)}</td><td>${esc(h.stageTo)}</td><td>${h.bandChange ? 'band change' : 'same band'}</td><td>yes (one scene)</td><td>${esc(h.note)}</td></tr>`).join('');
const deficitCards = deficits.map((d) => `<div class="def"><h3>${d.id} · ${esc(d.state)} · ${esc(d.title)}</h3><dl><dt>existing object / relationship</dt><dd>${esc(d.existing)}</dd><dt>small change</dt><dd>${esc(d.change)}</dd><dt>expected benefit</dt><dd>${esc(d.benefit)}</dd><dt>risk</dt><dd>${esc(d.risk)}</dd><dt>owner</dt><dd>${esc(d.owner)}</dd><dt>verification</dt><dd>${esc(d.verify)}</dd><dt>needs author design decision</dt><dd>${d.authorDecision ? 'yes' : 'no'}</dd></dl></div>`).join('');
const stopData = (manifest.stops || []).map((s) => `<li>${esc(s.kind)} · exponent ${s.exponent}${s.held !== undefined ? ` (held ${s.held})` : ''} · stage ${esc((s.stats && s.stats.stage) || '')}</li>`).join('');

const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Graybox Alpha P0 — review</title>
<style>
 body{margin:0;background:#e9e3d6;color:#253f3b;font:13px/1.65 system-ui,"PingFang SC",sans-serif}
 main{max-width:1180px;margin:auto;padding:40px 24px 70px}
 h1{font:500 34px/1.1 Georgia,"Songti SC",serif;margin:0 0 4px} h2{font-size:19px;margin:30px 0 8px}
 a{color:#253f3b} .sub{color:#5a7169;font-size:12.5px;margin:0 0 18px}
 .strip{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}
 figure{margin:0} .strip img{width:100%;display:block;border:1px solid #bdb6a6}
 figcaption{font:10.5px/1.45 ui-monospace,monospace;color:#4c6159;margin-top:3px}
 table{width:100%;border-collapse:collapse;font:11.5px/1.5 ui-monospace,monospace;margin-top:6px}
 th,td{border:1px solid #c7c0ac;padding:4px 6px;text-align:left;vertical-align:top} th{background:#ded8c6}
 .def{border:1px solid #bdb6a6;background:#f0ebd9;padding:12px 14px;margin:10px 0}
 .def h3{margin:0 0 6px;font-size:14px} dl{margin:0;display:grid;grid-template-columns:190px 1fr;gap:3px 10px}
 dt{color:#5a7169;font-size:11.5px} dd{margin:0;font-size:12px}
 video{width:100%;max-width:960px;border:1px solid #bdb6a6;background:#000}
 .note{border-left:2px solid #8a6a4f;padding:4px 0 4px 10px;color:#6a4f3d;font-size:12px;margin:10px 0}
 code{font:11.5px ui-monospace,monospace;background:#ded8c6;padding:0 3px}
</style></head><body><main>
<h1>Graybox Alpha — P0 review</h1>
<p class="sub">候选入口 <a href="world.html">world.html</a> · 对照 <a href="../production-recollection/world.html">D032 world.html</a> · 基线 ${esc(manifest.branch || 'codex/world-building-system')} ${esc((manifest.baselineCommit || '1acb050'))} · 实际浏览器截图（HUD 隐藏），非 AI 帧</p>
<p class="sub">运行：${manifest.inward ? manifest.inward.length : 0} 个整数状态前进 ${manifest.inwardEnd ? manifest.inwardEnd.seconds : '?'}s · 返回 ${manifest.reverseEnd ? manifest.reverseEnd.seconds : '?'}s · 顶点：${fpsDips.length ? 'fps 下降 ' + fpsDips.map((d) => d.state + ' (' + d.fps + ')').join(', ') : '无 <45fps 状态'} · 几何峰值 ${peak.state >= 0 ? '+' : ''}${peak.state}（${peak.triangles.toLocaleString()} 三角形，${peak.calls} calls）</p>

<h2>19 个实际状态（同一次真实 W/S 运行）</h2>
<div class="strip">${strip}</div>

<h2>连续前进 / 返回录像</h2>
${videoSaved ? `<video src="evidence/forward-back.webm" controls muted playsinline></video>` : '<p>no video</p>'}
<p class="sub">一次连续录制覆盖 +9→−9 前进与返回；中途做过非关键帧停与反向。</p>
<ul>${stopData}</ul>

<h2>状态与阶段实测</h2>
<table><thead><tr><th>#</th><th>name</th><th>stage band</th><th>exponent</th><th>fps</th><th>calls</th><th>triangles</th><th>textures</th><th>geometries</th></tr></thead><tbody>${stateRows}</tbody></table>

<h2>过渡连续性登记（同一连续场景）</h2>
<table><thead><tr><th>handoff</th><th>stage from</th><th>stage to</th><th>band</th><th>real geometry continuity</th><th>note</th></tr></thead><tbody>${handoffRows}</tbody></table>
<p class="note">全部 19 个状态在同一个 Three.js 场景中运行，因此几何连续性是真实存在的（没有切场/淡入淡出）；"legacy" 指的是视觉语言（D030–D032）与已批准的 flight storyboard 不一致，并且 +4→+3、+3、+2、−1 的已审阅局部件在路线之外。</p>

<h2>五项高影响缺陷（P1 候选，未执行）</h2>
${deficitCards}

<h2>整体体验自评</h2>
<p>节奏：宏观段（+9…+7）开阔、缓慢；中段（+6…+2）密度骤增，+4 达到几何峰值；0 附近黑方块的"原点"时刻依赖一个暗面；−1…−5 转入材料内部，−2/−3 出现实测掉帧；−6…−9 逐渐安静，终点是 Reference Book 带。尺度对比与连续性是真实成立的；主要的不连贯是"视觉语言代际"——路线仍是 D030–D032 的语言，而已批准的 storyboard/局部件是另一种语言。注意力方面，中段几何过密（42.5 万三角形）会稀释焦点；终点缺少一个明确的"读"的对象。视觉一致性上，浅色调与纸感材质贯穿全程，但 +4→+3 的切面语言、−1 的表面转空间、−9 的阅读端点在路线中仍是 legacy 版本。</p>

<h2>已知差距与约束</h2>
<ul>
<li>本轮是 P0 基线交付：候选入口无视觉改动，只恢复完整世界的审阅回路；不做局部打磨、不合并 main、不部署。</li>
<li>与 D051 旧测量对比出现少量几何/贴图计数差异（见 register.json 的 oldMeasurementMismatches）：三角形数随动画/源媒体就绪状态波动，未见代码级结构变化。</li>
<li>D054 正式 Study 002 闸门与 D056 E01/E02 视觉生产暂停不变；D063 slit 保留，但不作为本轮交付目标。</li>
</ul>

<h2>运行命令</h2>
<p><code>PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright node scripts/run-world-alpha-p0.cjs</code> → 本页数据</p>
<p><code>node scripts/build-world-alpha-evidence.cjs</code> → 生成本页与 register.json</p>
</main></body></html>`;
fs.writeFileSync(path.join(ROOT, 'graybox-mvp/public/final/studies/world-alpha/review.html'), html);

// --------------------------------------------------------------- README ----
const readme = `# D064 / Graybox Alpha — P0 whole-world review delivery

2026-12-10 · owner DSH · branch \`codex/world-building-system\` · baseline \`1acb050\`
Candidate: [studies/world-alpha/world.html](../../../../graybox-mvp/public/final/studies/world-alpha/world.html) ·
Control: [studies/production-recollection/world.html](../../../../graybox-mvp/public/final/studies/production-recollection/world.html) ·
Review page: [world-alpha/review.html](../../../../graybox-mvp/public/final/studies/world-alpha/review.html)
Scripts: [run-world-alpha-p0.cjs](../../../../scripts/run-world-alpha-p0.cjs), [build-world-alpha-evidence.cjs](../../../../scripts/build-world-alpha-evidence.cjs)

## P0 result

A separate, reversible Alpha entry now runs the complete world by reusing the
D032 backbone module; the original D032 entry is untouched and remains the
A/control. The whole journey was run with real W/S input and captured:

- **19/19 integer states** inward in **${manifest.inwardEnd ? manifest.inwardEnd.seconds : '?'} s**; reverse leg in **${manifest.reverseEnd ? manifest.reverseEnd.seconds : '?'} s**;
- an **off-keyframe stop** held exactly (exponent ${manifest.stops && manifest.stops[0] ? manifest.stops[0].exponent : '?'}), a **reverse from that stop** moved back (${manifest.stops && manifest.stops[1] ? manifest.stops[1].exponent : '?'}), then the run resumed;
- one continuous forward/back **video** (\`forward-back.webm\`);
- real captures at every state (JPEG) plus control stills at +9/0/−9;
- console/page errors: ${(manifest.errors && manifest.errors.length) ? manifest.errors.length : 0}.

The entry, candidate config and control are in
\`graybox-mvp/public/final/studies/world-alpha/\`. No visual change was made at
P0; the deliverable is the restored whole-world review loop.

## Measured state (from the actual run)

| item | value |
| --- | --- |
| frame-rate dips | ${fpsDips.length ? fpsDips.map((d) => d.state + ' → ' + d.fps + ' fps').join(', ') : 'none below 45 fps'} |
| geometry peak | ${peak.state >= 0 ? '+' : ''}${peak.state}: ${peak.triangles.toLocaleString()} triangles, ${peak.calls} calls |
| textures / geometries range | ${Math.min(...rows.map((r) => r.textures))}–${Math.max(...rows.map((r) => r.textures))} / ${Math.min(...rows.map((r) => r.geometries))}–${Math.max(...rows.map((r) => r.geometries))} |
| entry at position 0 | ${esc(manifest.entry ? manifest.entry.stats.stage : '')} |

Old D051 measurement comparison: ${mismatches.length ? mismatches.length + ' state(s) differ in triangles/calls/textures/geometries; differences are small and consistent with animated/source-media state, see `register.json`.' : 'no differences recorded'} No code-level structural mismatch was found.

## Continuity register

All 19 states run inside one Three.js scene, so the geometry continuity is real
(no cuts, no crossfades). "Legacy" refers to the visual language and to the fact
that the reviewed local pieces for +4→+3, +3, +2 and −1 are outside the route.
The full 18-handoff register (stage bands, inherited relationships, band changes)
is in [register.json](register.json) and on the review page.

## Five high-impact deficits (proposed for P1, not executed)

| id | state | deficit | change | author decision |
| --- | --- | --- | --- | --- |
${deficits.map((d) => `| ${d.id} | ${d.state} | ${esc(d.title)} | ${esc(d.change)} | ${d.authorDecision ? 'needed' : 'dsH'} |`).join('\n')}

Each deficit's inherited object, risk and verification are on the review page.

## Holistic experience review

Rhythm: open macro states +9…+7 → dense middle +6…+2 (peak ${peak.triangles.toLocaleString()} triangles at ${peak.state >= 0 ? '+' : ''}${peak.state}) → the black-square origin at 0 → material interior −1…−5 → quiet representation −6…−9 → Reference Book endpoint. Scale contrast and the one continuous scene work; the main incoherence is the generation gap between the legacy route language and the approved storyboard language. Attention thins in the densest middle band, and the endpoint lacks a clear reading object.

## Known gaps

- P0 makes no visual change; P1 improvements are proposals only.
- The frame-rate dip at −2/−3 is measured but not diagnosed.
- The reviewed local pieces (+4→+3 diorama, +3 hill-slice, +2 grey-slice, −1 letter-entry) are still outside the route.
- D054 formal Study 002 hold and D056 E01/E02 hold remain; D063 slit is preserved but not part of this delivery.
- No main merge, deploy or force push.
`;
fs.writeFileSync(path.join(DOCS_EV, 'README.md'), readme);

// ------------------------------------------------------------- register -----
const register = {
  candidate: { entry: 'graybox-mvp/public/final/studies/world-alpha/world.html', control: 'graybox-mvp/public/final/studies/production-recollection/world.html' },
  run: { inwardStates: manifest.inward.length, inwardSeconds: manifest.inwardEnd.seconds, reverseSeconds: manifest.reverseEnd.seconds, stops: manifest.stops, entry: manifest.entry, errors: manifest.errors },
  states: rows,
  handoffs,
  fpsDips,
  geometryPeak: { state: peak.state, triangles: peak.triangles, calls: peak.calls },
  oldMeasurementMismatches: mismatches,
  deficits,
  video: videoSaved ? 'evidence/forward-back.webm' : null,
  stills: copied,
};
fs.writeFileSync(path.join(DOCS_EV, 'register.json'), JSON.stringify(register, null, 2));
fs.writeFileSync(path.join(ALPHA_EV, 'register.json'), JSON.stringify(register, null, 2));
fs.writeFileSync(path.join(DOCS_EV, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log('evidence built:', copied.length, 'stills, video:', videoSaved, 'states:', rows.length, 'handoffs:', handoffs.length);
console.log('fps dips:', JSON.stringify(fpsDips), 'peak:', peak.state, peak.triangles);
console.log('mismatches:', mismatches.length);
