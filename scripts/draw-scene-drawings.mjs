// Nineteen states as abstract drawings, not pictures.
//
// One drawing language across the sheet: a datum, a stroke hierarchy
// (thin / medium / accent), section hatching, projection rays, dimension
// ticks and a corner index. Each scene picks a drawing type — plan, section,
// axonometric, field, notation — the way a construction set would.
//
//   node scripts/draw-scene-sketches.mjs

import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const W = 380, H = 250;
const INK = '#22261f', MID = '#4d5347', SOFT = '#8a9084', LINE = '#c3c6bb',
  ACCENT = '#b05a33', PAPER = '#f5f3ec';

// ── drawing primitives ─────────────────────────────────────────────────────
const ln = (x1, y1, x2, y2, o = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.c || INK}" stroke-width="${o.w ?? .8}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const pg = (pts, o = {}) =>
  `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${o.hatch ? 'url(#hatch)' : (o.fill || 'none')}" stroke="${o.c || 'none'}" stroke-width="${o.w ?? .8}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const pl = (pts, o = {}) =>
  `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${o.c || INK}" stroke-width="${o.w ?? .8}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const ci = (x, y, r, o = {}) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.fill || 'none'}" stroke="${o.c || INK}" stroke-width="${o.w ?? .8}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const tx = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" fill="${o.c || SOFT}" font-size="${o.s || 7}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" letter-spacing="${o.ls || .06}em" text-anchor="${o.a || 'start'}">${s}</text>`;
const dim = (x1, y1, x2, y2, label) => {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return `${ln(x1, y1, x2, y2, {c: SOFT, w: .5})}
  ${ln(x1, y1 - 3, x1, y1 + 3, {c: SOFT, w: .5})}${ln(x2, y2 - 3, x2, y2 + 3, {c: SOFT, w: .5})}
  ${tx(mx, my - 4, label, {s: 6, a: 'middle'})}`;
};
const rays = (x, y, n, len, spread, o = {}) => {
  let out = '';
  for (let i = 0; i < n; i++) {
    const a = (-spread / 2 + spread * i / (n - 1)) * Math.PI / 180 - Math.PI / 2;
    out += ln(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, {c: o.c || MID, w: .5, dash: o.dash || '3 4'});
  }
  return out;
};
const contour = (cx, cy, rings, step, squash = .45) => {
  let out = '';
  for (let r = 1; r <= rings; r++) {
    const rad = step * r, pts = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48 * Math.PI * 2;
      const wob = 1 + .16 * Math.sin(t * 3 + r) + .08 * Math.sin(t * 5 - r * 2);
      pts.push([cx + Math.cos(t) * rad * wob, cy + Math.sin(t) * rad * wob * squash]);
    }
    out += pl(pts, {c: r === 2 ? MID : LINE, w: r === 2 ? 1 : .6});
  }
  return out;
};

// ── the nineteen drawings ──────────────────────────────────────────────────
const D = [];

const scene = (n, exp, world, title, type, body, notes) => D.push({n, exp, world, title, type, body, notes});

// 01 boundary plan
scene('01', '10⁹', 'Extent', '已知世界的边界', 'PLAN / 边界',
  `${pg([[40, 60], [120, 44], [230, 52], [330, 70], [344, 176], [244, 196], [120, 190], [36, 172]], {c: INK, w: 1.2})}
   ${pg([[150, 92], [196, 92], [196, 138], [150, 138]], {c: INK, w: 1.4})}
   ${rays(173, 115, 5, 96, 120, {c: MID, dash: '2 5'})}
   ${dim(36, 208, 344, 208, 'extent · 10⁹')}
   ${tx(150, 84, '1 unit', {s: 6})}`,
  '边界是唯一的线；方块只是坐标原点。');

// 02 section through a dome
scene('02', '10⁸', 'Extent', '人造宇宙', 'SECTION / 穹顶',
  `${pg([[60, 200], [60, 90], [90, 56], [120, 46], [190, 46], [220, 54], [250, 86], [250, 200]], {hatch: true, c: INK, w: 1.1})}
   ${pg([[120, 200], [120, 60], [190, 60], [190, 200]], {fill: PAPER, c: 'none'})}
   ${ci(155, 74, 12, {c: ACCENT, w: 1.4})}
   ${rays(155, 74, 7, 86, 90, {c: ACCENT, dash: '4 5'})}
   ${ln(40, 200, 330, 200, {w: 1.2})}
   ${tx(40, 214, 'section a–a · light admitted through one aperture', {s: 6})}`,
  '光只从一个孔进来，其余是围合。');

// 03 elevation array
scene('03', '10⁷', 'Extent', '组织的外部', 'ELEVATION / 阵列',
  `${[70, 108, 146, 184, 246, 284].map(x => pg([[x, 60], [x + 18, 64], [x + 18, 194], [x, 190]], {c: INK, w: 1})).join('')}
   ${pg([[208, 52], [224, 56], [224, 196], [208, 192]], {c: 'none'})}
   ${ln(216, 40, 216, 206, {c: ACCENT, w: 1.6, dash: '6 4'})}
   ${dim(70, 214, 302, 214, 'six bays · one gap')}
   ${tx(40, 44, 'elevation', {s: 6})}`,
  '节奏由重复给出，外部由那条缝给出。');

// 04 axonometric megastructure
scene('04', '10⁶', 'Organization', '巨构', 'AXONOMETRIC / 层叠',
  `${[0, 1, 2, 3].map(i => {
    const y = 176 - i * 30, dx = i * 10, dy = -i * 6;
    return pg([[70 + dx, y + dy], [250 + dx, y + dy - 12], [286 + dx, y + dy - 2], [106 + dx, y + dy + 10]], {c: INK, w: 1}) +
      pg([[70 + dx, y + dy], [70 + dx, y + dy + 3], [250 + dx, y + dy - 9], [250 + dx, y + dy - 12]], {fill: MID});
  }).join('')}
   ${[90, 140, 190, 240].map(x => ln(x, 176, x + 12, 122, {c: SOFT, w: .6, dash: '3 3'})).join('')}
   ${dim(286, 70, 286, 176, 'n plates')}
   ${tx(40, 44, 'exploded axonometric', {s: 6})}`,
  '层叠本身是剖面，柱网只是它落地的理由。');

// 05 cable net
scene('05', '10⁵', 'Organization', '空间的编织', 'FORCE / 索网',
  `${[0, 1, 2, 3, 4, 5].map(i => pl([[70, 196], [110 + i * 6, 120 - i * 4], [190, 92 + i * 3], [280, 120 + i * 5], [300, 190]], {c: i === 2 ? INK : MID, w: i === 2 ? 1.1 : .6})).join('')}
   ${[0, 1, 2, 3, 4, 5].map(i => pl([[70, 120 + i * 8], [150, 96 + i * 6], [230, 100 + i * 7], [300, 126 + i * 9]], {c: LINE, w: .55})).join('')}
   ${ln(70, 196, 70, 100, {w: 1.4})}${ln(300, 190, 300, 96, {w: 1.4})}
   ${tx(40, 44, 'net / tension lines', {s: 6})}`,
  '力被画成线，空间是这些线之间的空隙。');

// 06 building section
scene('06', '10⁴', 'Organization', '建筑的切面', 'SECTION / 构造',
  `${pg([[60, 200], [60, 60], [300, 60], [300, 200]], {c: 'none'})}
   ${pg([[60, 200], [300, 200], [300, 60], [60, 60]], {hatch: true, c: 'none'})}
   ${pg([[118, 200], [118, 60], [242, 60], [242, 200]], {fill: PAPER, c: INK, w: 1})}
   ${[110, 150, 190].map(y => ln(118, y, 242, y, {w: 1.1})).join('')}
   ${[130, 230].map(x => ln(x, 60, x, 200, {w: 1.1})).join('')}
   ${dim(242, 200, 242, 60, 'h')}
   ${tx(124, 104, 'A', {s: 7})}${tx(124, 144, 'B', {s: 7})}${tx(124, 184, 'C', {s: 7})}`,
  '一张剖面同时说清结构、材料与光。');

// 07 contours
scene('07', '10³', 'Terrain', '材料地貌', 'CONTOUR / 等值',
  `${contour(190, 132, 6, 15, .62)}
   ${pl([[40, 196], [110, 150], [190, 128], [268, 146], [330, 184]], {c: ACCENT, w: 1.6})}
   ${ln(40, 206, 350, 206, {w: 1})}
   ${tx(40, 44, 'contours at 10 m', {s: 6})}
   ${tx(280, 108, 'ridge', {s: 6})}`,
  '地形不是山，是一组等值线被拉起来。');

// 08 canyon section
scene('08', '10²', 'Terrain', '峡谷与切层', 'SECTION / 层理',
  `${pg([[30, 200], [30, 70], [120, 54], [150, 200]], {hatch: true, c: INK, w: 1})}
   ${pg([[350, 200], [350, 64], [260, 50], [228, 200]], {hatch: true, c: INK, w: 1})}
   ${[0, 1, 2, 3].map(i => ln(30, 96 + i * 26, 150 - i * 3, 88 + i * 26, {c: i === 1 ? ACCENT : MID, w: i === 1 ? 1.2 : .7})).join('')}
   ${[0, 1, 2, 3].map(i => ln(350, 92 + i * 26, 228 + i * 4, 86 + i * 26, {c: i === 1 ? ACCENT : MID, w: i === 1 ? 1.2 : .7})).join('')}
   ${ln(150, 200, 228, 200, {c: 'none'})}
   ${tx(40, 44, 'strata · passage', {s: 6})}`,
  '两壁之间是通道，层理是它的刻度。');

// 09 site axonometric
scene('09', '10¹', 'Terrain', '场所的外部', 'AXONOMETRIC / 场地',
  `${pg([[60, 160], [190, 120], [330, 152], [200, 200]], {fill: PAPER, c: INK, w: 1})}
   ${pg([[60, 160], [60, 166], [200, 206], [200, 200]], {fill: MID})}
   ${pg([[178, 138], [196, 133], [196, 165], [178, 170]], {fill: INK})}
   ${ci(178, 138, 2, {c: INK})}${ci(196, 133, 2, {c: INK})}
   ${dim(60, 214, 330, 214, 'site')}
   ${tx(40, 44, 'platform + one object', {s: 6})}`,
  '台地给出场地，方块给出人。');

// 10 black square elevation
scene('10', '10⁰', 'Object', '黑色方块', 'ELEVATION / 正投影',
  `${pg([[140, 66], [240, 66], [240, 186], [140, 186]], {fill: '#1b1f1a', c: INK, w: 1.2})}
   ${dim(140, 200, 240, 200, '1 : 1')}
   ${dim(258, 66, 258, 186, 'h')}
   ${ln(120, 66, 140, 66, {c: SOFT, w: .5, dash: '3 4'})}${ln(120, 186, 140, 186, {c: SOFT, w: .5, dash: '3 4'})}
   ${tx(120, 58, 'front elevation', {s: 6})}`,
  '只有一条边要准，其余全给它。');

// 11 wall section with light
scene('11', '10⁻¹', 'Object', '表面成为空间', 'SECTION / 光',
  `${pg([[40, 200], [40, 40], [170, 40], [170, 200]], {fill: '#1b1f1a', c: INK, w: 1})}
   ${pg([[170, 40], [206, 40], [206, 200], [170, 200]], {c: 'none'})}
   ${pg([[206, 40], [350, 40], [350, 200], [206, 200]], {hatch: true, c: 'none'})}
   ${pg([[96, 40], [104, 40], [104, 200], [96, 200]], {c: 'none'})}
   ${rays(100, 120, 6, 120, 60, {c: ACCENT, dash: '5 5'})}
   ${tx(40, 216, 'slit · light', {s: 6})}`,
  '墙先成立，缝才把墙变成入口。');

// 12 fiber field
scene('12', '10⁻²', 'Object', '印迹与纤维', 'MACRO / 纤维',
  `${Array.from({length: 26}, (_, i) => {
    const x = 50 + (i % 13) * 23, y = 70 + Math.floor(i / 13) * 80;
    return pl([[x, y], [x + 10, y + 22], [x + 4, y + 46], [x + 14, y + 70]], {c: i % 5 === 0 ? ACCENT : LINE, w: i % 5 === 0 ? 1 : .55});
  }).join('')}
   ${pg([[60, 120], [140, 96], [210, 128], [150, 168]], {c: INK, w: .8, dash: '4 3'})}
   ${tx(40, 44, 'fibres + ink', {s: 6})}`,
  '没有面，只有方向和墨停下的地方。');

// 13 laminate exploded
scene('13', '10⁻³', 'Matter', '材料内部', 'AXONOMETRIC / 分解',
  `${[0, 1, 2, 3, 4].map(i => {
    const y = 180 - i * 26, dx = i * 7;
    return pg([[70 + dx, y], [250 + dx, y - 14], [292 + dx, y - 4], [112 + dx, y + 10]], {c: i === 2 ? ACCENT : INK, w: i === 2 ? 1.2 : .9}) +
      pg([[70 + dx, y], [112 + dx, y + 10], [112 + dx, y + 13], [70 + dx, y + 3]], {fill: MID});
  }).join('')}
   ${ln(70, 180, 70, 76, {c: SOFT, w: .5, dash: '2 4'})}
   ${dim(300, 76, 300, 150, 'five laminae')}
   ${tx(40, 44, 'layer stack', {s: 6})}`,
  '厚度就是内容；缝在层与层之间。');

// 14 rings section
scene('14', '10⁻⁴', 'Matter', '纤维的断面', 'SECTION / 断面',
  `${[0, 1, 2].map(i => {
    const cx = 110 + i * 92, cy = 132, r = 38 - i * 8;
    return ci(cx, cy, r, {c: INK, w: 1}) + ci(cx, cy, r * .62, {c: MID, w: .8}) + ci(cx, cy, r * .28, {c: MID, w: .8}) +
      ci(cx, cy, r * .1, {fill: i === 2 ? ACCENT : INK, c: 'none'});
  }).join('')}
   ${ln(362, 132, 380, 132, {c: SOFT, w: .5})}
   ${tx(40, 44, 'cross sections · 3 samples', {s: 6})}`,
  '同一断口，三种年轮。');

// 15 crystal axonometric
scene('15', '10⁻⁵', 'Matter', '晶体与颗粒', 'AXONOMETRIC / 晶体',
  `${pg([[150, 196], [188, 108], [232, 128], [226, 196]], {fill: PAPER, c: INK, w: 1.2})}
   ${pg([[188, 108], [232, 128], [214, 76], [176, 84]], {fill: '#e8e5d8', c: INK, w: 1})}
   ${pg([[226, 196], [232, 128], [214, 76], [208, 150]], {fill: '#dcd9c9', c: INK, w: 1})}
   ${ln(188, 108, 214, 76, {c: MID, w: .6, dash: '3 4'})}
   ${ln(226, 196, 214, 76, {c: MID, w: .6, dash: '3 4'})}
   ${pg([[262, 196], [276, 132], [292, 196]], {c: ACCENT, w: 1.2})}
   ${[96, 112, 310, 328].map((x, i) => ci(x, 178 + (i % 2) * 8, 2.2, {fill: MID, c: 'none'})).join('')}
   ${tx(40, 44, 'facets + growth axes', {s: 6})}`,
  '斜面决定反光，生长方向决定它像什么。');

// 16 notation construction
scene('16', '10⁻⁶', 'Rules', '表征与符号', 'NOTATION / 构造',
  `${ln(50, 200, 340, 200, {c: MID, w: .8})}${ln(50, 200, 50, 60, {c: MID, w: .8})}
   ${pg([[50, 200], [110, 150], [230, 170]], {c: 'none'})}
   ${ln(50, 200, 110, 150, {c: ACCENT, w: 1.2})}${ln(110, 150, 230, 170, {c: MID, w: .8})}${ln(230, 170, 50, 200, {c: MID, w: .8})}
   ${ci(110, 150, 2.6, {fill: ACCENT, c: 'none'})}${ci(230, 170, 2.6, {fill: ACCENT, c: 'none'})}
   ${dim(50, 216, 110, 216, 'u')}${dim(110, 216, 230, 216, 't')}
   ${tx(244, 150, 'p = sectionPoint(t,u)', {s: 7, c: INK})}
   ${tx(244, 164, 'r = o + λ(p − o)', {s: 7, c: INK})}
   ${tx(40, 44, 'construction', {s: 6})}`,
  '公式不是注释，是这张图的尺寸线。');

// 17 residual traces
scene('17', '10⁻⁷', 'Rules', '残余的痕迹', 'TRACE / 残迹',
  `${Array.from({length: 6}, (_, i) => ln(50, 80 + i * 22, 330, 76 + i * 22, {c: i % 2 ? LINE : MID, w: .7, dash: i % 2 ? '2 6' : null})).join('')}
   ${[0, 1, 2, 3].map(i => ln(90 + i * 62, 70, 96 + i * 62, 200, {c: LINE, w: .6, dash: '1 5'})).join('')}
   ${tx(120, 122, 't = 4.62', {s: 7, c: MID})}
   ${ci(96, 100, 2, {fill: ACCENT, c: 'none'})}
   ${tx(40, 44, 'grid decays outward', {s: 6})}`,
  '规则退成淡线，只剩走向和几个编号。');

// 18 single surface
scene('18', '10⁻⁸', 'Rules', '最后的表面', 'ELEVATION / 单面',
  `${pg([[70, 70], [310, 60], [310, 200], [70, 210]], {fill: PAPER, c: INK, w: 1})}
   ${pg([[70, 210], [310, 200], [344, 186], [104, 196]], {fill: '#e3e0d2', c: 'none'})}
   ${rays(330, 40, 5, 150, 26, {c: ACCENT, dash: '5 6'})}
   ${ln(190, 66, 190, 194, {c: SOFT, w: .5, dash: '2 4'})}
   ${tx(40, 44, 'one plane · raking light', {s: 6})}`,
  '光落在面上，面之后什么都没有。');

// 19 ledger notation
scene('19', '10⁻⁹', 'Human', '留言处', 'NOTATION / 记号',
  `${Array.from({length: 7}, (_, i) => ln(50, 80 + i * 17, 330, 80 + i * 17, {c: LINE, w: .5})).join('')}
   ${Array.from({length: 3}, (_, i) => ln(60 + i * 100, 70, 60 + i * 100, 196, {c: LINE, w: .5, dash: '2 5'})).join('')}
   ${pl([[70, 118], [86, 110], [100, 120], [118, 112], [136, 124]], {c: INK, w: 1.1})}
   ${pl([[170, 152], [186, 146], [198, 154], [216, 148]], {c: MID, w: .9})}
   ${pl([[262, 96], [278, 90], [292, 98]], {c: ACCENT, w: 1.2})}
   ${tx(70, 190, '2019.11', {s: 6})}
   ${tx(40, 44, 'ledger · entries', {s: 6})}`,
  '表格退成线，字迹才是内容。');

// ── sheet ──────────────────────────────────────────────────────────────────
const panel = s => `
<figure class="panel">
  <div class="draw"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${s.title}">
    <defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="7" stroke="#22261f" stroke-width=".55"/>
    </pattern></defs>
    <rect width="${W}" height="${H}" fill="${PAPER}"/>
    <g stroke-linecap="square">
    ${s.body}
    </g>
    <text x="14" y="230" fill="${SOFT}" font-size="6.5" font-family="ui-monospace, monospace" letter-spacing=".1em">${s.n} · ${s.exp}</text>
    <text x="366" y="230" fill="${SOFT}" font-size="6.5" font-family="ui-monospace, monospace" text-anchor="end">${s.type}</text>
  </svg></div>
  <figcaption><h3>${s.title}</h3><p>${s.notes}</p><p class="w">${s.world}</p></figcaption>
</figure>`;

const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Graybox / 19 个场景抽象图纸</title>
<style>
:root{color-scheme:light}*{box-sizing:border-box}
body{margin:0;padding:46px 40px 70px;background:#eae9e2;color:#22261f;font:14px/1.7 Inter,"Segoe UI","Microsoft Yahei",sans-serif}
header{max-width:1200px;margin:0 auto 30px}
.eyebrow{font-size:9px;letter-spacing:.22em;color:#6a6f63;margin:0 0 12px}
h1{font-family:Georgia,"Songti SC",serif;font-weight:400;font-size:30px;margin:0 0 10px}
header p{max-width:52em;color:#5c6157;margin:0 0 6px}
.legend{font:9px ui-monospace,monospace;color:#8a9084;margin-top:10px;letter-spacing:.04em}
.grid{max-width:1200px;margin:0 auto;display:grid;grid-template-columns:repeat(3,1fr);gap:24px 18px}
.panel{margin:0;background:#f5f3ec;border:1px solid #d6d4c8}
.draw{border-bottom:1px solid #e0ddd0}
.draw svg{display:block;width:100%;height:auto}
figcaption{padding:10px 12px 12px}
h3{font-family:Georgia,"Songti SC",serif;font-weight:400;font-size:14px;margin:0 0 3px}
figcaption p{margin:0;font-size:11px;line-height:1.6;color:#4d5347}
figcaption .w{font-size:9px;color:#8a9084;letter-spacing:.08em;margin-top:4px}
@media(max-width:1000px){.grid{grid-template-columns:repeat(2,1fr)}}
@media(max-width:640px){body{padding:26px 14px 44px}.grid{grid-template-columns:1fr}}
</style></head><body>
<header>
<p class="eyebrow">GRAYBOX · NINETEEN STATES · DRAWING SET</p>
<h1>19 个场景 · 抽象图纸</h1>
<p>一套图纸语言：一条基准线、三级线宽（细 / 中 / 强调）、剖切填充、投影射线、尺寸线与角标。每格选一种图纸类型——平面、剖面、轴测、场、记号——像一套施工图那样分工。</p>
<p class="legend">INK #22261f · ACCENT #b05a33 · HATCH 45° · DIM 6pt · SCALE NOTE 每格右下</p>
</header>
<main class="grid">
${D.map(panel).join('\n')}
</main></body></html>`;

writeFileSync(path.join(root, 'docs/final/scene-drawings.html'), html);
console.log(`scene-drawings.html · ${D.length} panels`);
