// Wireframe sheet for the nineteen named states (+9 … −9).
// Each panel is a composition diagram, not a rendering: camera, masses,
// the lines that carry the reading, and what the scene must deliver.
//
//   node scripts/draw-scene-sketches.mjs
//   → docs/final/scene-sketches.html

import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const W = 360, H = 220, INK = '#2a2e28', SOFT = '#8d9288', LINE = '#b9bdb2',
  ACCENT = '#b8623c', PALE = '#e2e6da', PAPER = '#f4f2ec', DARK = '#1b1f1c';

// Shapes: r = rect, l = line, p = polyline/polygon, c = circle, t = text,
// d = dashed line. Coordinates are in panel space.
const S = (type, ...v) => ({type, v});

const scenes = [
  {n: '01', exp: '10⁹', world: 'Extent', title: '已知世界的边界',
   read: '一个闭合的边界，远处只有一个方块。',
   cam: '相机在边界外 80000，俯角 0°',
   shapes: [S('l', 20, 120, 340, 120, LINE, .8), S('p', [20, 120, 60, 96, 120, 88, 200, 92, 280, 86, 340, 100], 'none', INK),
            S('r', 178, 92, 6, 6, DARK), S('c', 178, 95, 26, 'none', SOFT, .7), S('t', 24, 24, '边界', SOFT, 10)]},

  {n: '02', exp: '10⁸', world: 'Extent', title: '人造宇宙',
   read: '穹顶罩住一片场，方块是唯一的人造物。',
   cam: '相机在 40000，仰角 +4°',
   shapes: [S('p', [30, 190, 40, 90, 90, 40, 180, 24, 270, 40, 320, 90, 330, 190], 'none', INK),
            S('l', 60, 150, 300, 150, LINE), S('r', 176, 140, 8, 10, DARK),
            S('c', 80, 60, 1.6, INK), S('c', 300, 44, 1.6, INK), S('c', 44, 120, 1.4, INK)]},

  {n: '03', exp: '10⁷', world: 'Extent', title: '组织的外部',
   read: '一排竖向构件把画面切成条；中间留一道缝。',
   cam: '相机在 9500，正对',
   shapes: [S('r', 20, 40, 22, 160, PALE), S('r', 64, 30, 18, 170, PALE), S('r', 104, 50, 20, 150, PALE),
            S('r', 236, 44, 20, 156, PALE), S('r', 280, 34, 18, 166, PALE),
            S('l', 180, 210, 180, 70, ACCENT, 1.2), S('r', 170, 110, 20, 26, 'none')]},

  {n: '04', exp: '10⁶', world: 'Organization', title: '巨构',
   read: '层层楼板叠起，人只能从柱网间看过去。',
   cam: '相机 1650，略俯',
   shapes: [S('r', 50, 150, 260, 10, PALE), S('r', 50, 116, 260, 10, PALE), S('r', 50, 82, 260, 10, PALE),
            S('l', 80, 210, 80, 70, INK), S('l', 140, 210, 140, 70, INK), S('l', 220, 210, 220, 70, INK), S('l', 280, 210, 280, 70, INK)]},

  {n: '05', exp: '10⁵', world: 'Organization', title: '空间的编织',
   read: '两组斜线互相穿过，形成编织面。',
   cam: '相机 900，正对',
   shapes: [S('p', [40, 190, 130, 40, 320, 60, 250, 200, 40, 190], 'none', INK),
            S('l', 50, 60, 270, 190, SOFT), S('l', 80, 50, 300, 175, SOFT), S('l', 110, 45, 320, 150, SOFT),
            S('l', 40, 120, 250, 30, ACCENT, .9), S('l', 70, 170, 290, 80, ACCENT, .9)]},

  {n: '06', exp: '10⁴', world: 'Organization', title: '建筑的切面',
   read: '一个切面露出三层，切口用亮边标出。',
   cam: '相机 500，正对切面',
   shapes: [S('r', 60, 70, 120, 120, PALE), S('l', 60, 110, 180, 110, INK), S('l', 60, 150, 180, 150, INK),
            S('l', 180, 70, 180, 190, ACCENT, 1.4), S('p', [180, 70, 240, 86, 240, 174, 180, 190], 'none', SOFT),
            S('t', 64, 62, 'A', SOFT, 9), S('t', 64, 106, 'B', SOFT, 9), S('t', 64, 146, 'C', SOFT, 9)]},

  {n: '07', exp: '10³', world: 'Terrain', title: '材料地貌',
   read: '一条主脊，两处褶皱，地平压得很低。',
   cam: '相机 900，俯角 −3°',
   shapes: [S('p', [20, 180, 70, 120, 120, 96, 180, 88, 240, 104, 300, 132, 340, 170], 'none', INK),
            S('l', 20, 150, 340, 150, LINE), S('p', [120, 96, 140, 130, 160, 96], 'none', SOFT),
            S('l', 40, 60, 320, 44, ACCENT, .7)]},

  {n: '08', exp: '10²', world: 'Terrain', title: '峡谷与切层',
   read: '两壁夹一条通道，壁上是分层色带。',
   cam: '相机沿通道，俯角 0°',
   shapes: [S('p', [20, 210, 40, 60, 90, 44, 120, 210], PALE), S('p', [340, 210, 320, 54, 270, 40, 240, 210], PALE),
            S('l', 40, 80, 120, 70, INK), S('l', 40, 110, 120, 104, ACCENT, .8), S('l', 40, 140, 120, 138, INK),
            S('l', 320, 74, 240, 64, INK), S('l', 320, 104, 240, 98, ACCENT, .8), S('l', 320, 136, 240, 132, INK)]},

  {n: '09', exp: '10¹', world: 'Terrain', title: '场所的外部',
   read: '一块台地，方块在台上，只占画面一小块。',
   cam: '相机 270，俯角 −5°',
   shapes: [S('p', [40, 170, 120, 140, 240, 140, 320, 170, 200, 200, 40, 170], PALE),
            S('r', 176, 112, 16, 30, DARK), S('l', 20, 200, 340, 200, LINE),
            S('c', 184, 127, 40, 'none', SOFT, .6)]},

  {n: '10', exp: '10⁰', world: 'Object', title: '黑色方块',
   read: '方块正面占画面四分之一，边缘清楚。',
   cam: '相机 9，正对',
   shapes: [S('r', 130, 60, 100, 100, DARK), S('l', 20, 180, 340, 180, LINE),
            S('l', 130, 60, 230, 60, ACCENT, .9), S('l', 230, 60, 230, 160, ACCENT, .9),
            S('t', 20, 30, '正面 / front', SOFT, 9)]},

  {n: '11', exp: '10⁻¹', world: 'Object', title: '表面成为空间',
   read: '黑面撑满画面，中间一条缝透出后面。',
   cam: '相机 3，贴面',
   shapes: [S('r', 0, 0, 360, 220, DARK), S('p', [150, 20, 190, 20, 210, 200, 160, 200], PAPER),
            S('l', 172, 20, 184, 200, ACCENT, 1)]},

  {n: '12', exp: '10⁻²', world: 'Object', title: '印迹与纤维',
   read: '画面几乎全是黑，只有几束纤维和墨迹。',
   cam: '相机 1.3，微距',
   shapes: [S('r', 0, 0, 360, 220, DARK),
            S('l', 90, 210, 120, 30, ACCENT, .8), S('l', 150, 210, 140, 40, SOFT, .7),
            S('l', 210, 205, 250, 50, SOFT, .7), S('l', 260, 200, 300, 80, ACCENT, .6),
            S('c', 140, 90, 3, PAPER), S('c', 250, 60, 2, PAPER)]},

  {n: '13', exp: '10⁻³', world: 'Matter', title: '材料内部',
   read: '四层薄片之间的空隙，光从侧面进来。',
   cam: '相机在层间，俯角 +10°',
   shapes: [S('p', [20, 70, 340, 40, 340, 54, 20, 84], PALE), S('p', [20, 104, 340, 74, 340, 88, 20, 118], PALE),
            S('p', [20, 138, 340, 108, 340, 122, 20, 152], PALE), S('l', 20, 60, 340, 30, INK),
            S('l', 20, 96, 340, 66, INK), S('l', 20, 130, 340, 100, ACCENT, .9)]},

  {n: '14', exp: '10⁻⁴', world: 'Matter', title: '纤维的断面',
   read: '一排断口，粗细不同，像年轮。',
   cam: '相机 0.5，正对断面',
   shapes: [S('c', 80, 120, 34, 'none', INK), S('c', 80, 120, 22, 'none', SOFT), S('c', 80, 120, 10, 'none', SOFT),
            S('c', 176, 116, 28, 'none', INK), S('c', 176, 116, 14, 'none', SOFT),
            S('c', 262, 124, 20, 'none', INK), S('c', 262, 124, 8, ACCENT), S('l', 20, 190, 340, 190, LINE)]},

  {n: '15', exp: '10⁻⁵', world: 'Matter', title: '晶体与颗粒',
   read: '两簇晶体从断口长出来，颗粒散在周围。',
   cam: '相机 0.3，略俯',
   shapes: [S('l', 20, 190, 340, 190, LINE),
            S('p', [96, 190, 112, 92, 128, 190, 96, 190], PALE, INK),
            S('p', [140, 190, 162, 58, 184, 190, 140, 190], PALE, INK),
            S('p', [196, 190, 210, 118, 224, 190, 196, 190], PALE, INK),
            S('p', [232, 190, 254, 84, 276, 190, 232, 190], PALE, INK),
            S('c', 70, 172, 2.6, ACCENT), S('c', 300, 176, 2.4, ACCENT), S('c', 290, 150, 1.8, SOFT),
            S('c', 60, 146, 1.8, SOFT)]},

  {n: '16', exp: '10⁻⁶', world: 'Rules', title: '表征与符号',
   read: '公式和坐标线直接立在空间里，不贴在任何面上。',
   cam: '相机 0.2，正对',
   shapes: [S('l', 40, 150, 320, 150, LINE), S('l', 40, 150, 40, 60, LINE),
            S('l', 40, 150, 100, 110, ACCENT, 1), S('t', 108, 106, 'p = sectionPoint(t,u)', INK, 10),
            S('t', 60, 190, 'r = o + λ(p − o)', INK, 10), S('l', 200, 150, 240, 90, SOFT, .8),
            S('l', 240, 90, 280, 90, SOFT, .8), S('c', 240, 90, 3, ACCENT)]},

  {n: '17', exp: '10⁻⁷', world: 'Rules', title: '残余的痕迹',
   read: '规则退成淡线，只剩走向和几处编号。',
   cam: '相机 0.1',
   shapes: [S('l', 20, 70, 340, 60, SOFT, .4), S('l', 20, 110, 340, 104, SOFT, .4),
            S('l', 20, 150, 340, 148, SOFT, .3), S('l', 120, 40, 140, 190, SOFT, .35),
            S('t', 150, 120, 't = 4.62', SOFT, 9), S('c', 120, 76, 2.4, ACCENT)]},

  {n: '18', exp: '10⁻⁸', world: 'Rules', title: '最后的表面',
   read: '只剩一层薄面，光从面后透出来。',
   cam: '相机 0.05',
   shapes: [S('r', 0, 0, 360, 220, PAPER), S('p', [60, 80, 300, 60, 310, 150, 70, 176], '#fbfaf4', INK),
            S('l', 60, 80, 300, 60, SOFT), S('l', 70, 176, 310, 150, SOFT),
            S('c', 190, 118, 46, 'none', ACCENT, .5)]},

  {n: '19', exp: '10⁻⁹', world: 'Human', title: '留言处',
   read: '一面墙，上面是访客留下的字与痕。',
   cam: '相机 0.02，正对墙面',
   shapes: [S('r', 20, 30, 320, 170, PAPER), S('l', 20, 30, 340, 30, INK),
            S('t', 46, 74, '来过。', INK, 12), S('t', 46, 108, '这里的风是从上面下来的', SOFT, 9),
            S('t', 46, 140, '2019.11', SOFT, 9), S('l', 46, 156, 180, 156, ACCENT, .8),
            S('t', 220, 70, '再次', SOFT, 11), S('l', 220, 120, 300, 128, SOFT)]},
];

const shapeToSvg = ({type, v}) => {
  const [a, b, c, d, e, f, g] = v;
  if (type === 'r') return `<rect x="${a}" y="${b}" width="${c}" height="${d}" fill="${e}" stroke="${f === 'none' ? 'none' : f || 'none'}" stroke-width="1"/>`;
  if (type === 'l') return `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${e}" stroke-width="${f || 1}"/>`;
  if (type === 'p') return `<polyline points="${a.join(' ')}" fill="${b === 'none' ? 'none' : b}" stroke="${c}" stroke-width="1.2"/>`;
  if (type === 'c') return `<circle cx="${a}" cy="${b}" r="${c}" fill="${d === 'none' ? 'none' : d}" stroke="${e || 'none'}" stroke-width="${f || 1}"/>`;
  if (type === 't') return `<text x="${a}" y="${b}" fill="${v[3]}" font-size="${v[4]}" font-family="Georgia, Songti SC, serif">${v[2]}</text>`;
  return '';
};

const panel = scene => `
<figure class="panel">
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${scene.title}">
    <rect width="${W}" height="${H}" fill="${PAPER}"/>
    ${scene.shapes.map(shapeToSvg).join('\n    ')}
    <text x="14" y="${H - 12}" fill="${SOFT}" font-size="9" font-family="ui-monospace, monospace">${scene.n} · ${scene.exp}</text>
  </svg>
  <figcaption>
    <h3>${scene.title}</h3>
    <p class="read">${scene.read}</p>
    <p class="meta">${scene.world} · ${scene.cam}</p>
  </figcaption>
</figure>`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Graybox / 19 个场景线框</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 48px 40px 72px; background: #ecebe4; color: #2a2e28;
         font: 14px/1.7 Inter, "Segoe UI", "Microsoft Yahei", sans-serif; }
  header { max-width: 1180px; margin: 0 auto 34px; }
  .eyebrow { font-size: 9px; letter-spacing: .22em; color: #6a6f63; margin: 0 0 12px; }
  h1 { font-family: Georgia, "Songti SC", serif; font-weight: 400; font-size: 30px; margin: 0 0 10px; }
  header p { max-width: 46em; color: #5c6157; margin: 0; }
  .grid { max-width: 1180px; margin: 0 auto; display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px 18px; }
  .panel { margin: 0; background: #f4f2ec; border: 1px solid #d6d4c8; }
  .panel svg { display: block; width: 100%; height: auto; border-bottom: 1px solid #e2dfd2; }
  figcaption { padding: 10px 12px 12px; }
  h3 { font-family: Georgia, "Songti SC", serif; font-weight: 400; font-size: 14px; margin: 0 0 4px; }
  p { margin: 0; }
  .read { font-size: 12px; line-height: 1.65; color: #3d4238; }
  .meta { font-size: 10px; color: #7a7f73; margin-top: 5px; }
  @media (max-width: 1100px) { .grid { grid-template-columns: repeat(3, 1fr); } }
  @media (max-width: 820px) { .grid { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 560px) { body { padding: 28px 16px 48px; } .grid { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<header>
  <p class="eyebrow">GRAYBOX · NINETEEN STATES · WIREFRAMES</p>
  <h1>19 个场景线框</h1>
  <p>每一格只回答一个问题：站在这个尺度上，第一眼该看到什么。图是构图线框，不是效果图；尺寸和机位是建议值。</p>
</header>
<main class="grid">
${scenes.map(panel).join('\n')}
</main>
</body>
</html>
`;

writeFileSync(path.join(root, 'docs/final/scene-sketches.html'), html);
console.log(`scene-sketches.html · ${scenes.length} panels`);
