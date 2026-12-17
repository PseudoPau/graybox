// The catalogue of every entry in the project. A scene is added here when it
// becomes runnable; the three new slices are entries in the same list, not a
// replacement for the older worlds.

export const scenes = [
  {id: 'living-archive', title: 'Gray Books · Living Archive · RC1', entry: 'studies/living-archive/index.html',
   group: 'current', contract: false, note: '当前 Living Archive 默认体验；D086–D088 为研究档案'},
  {id: 'd087-spatial-continuity', title: 'D087 · 连续空间与材料因果', entry: 'studies/d087/index.html',
   group: 'archive', contract: false, note: '研究档案 · T03/T04 共享沉积场；已由 Living Archive RC1 继承'},
  {id: 'd086-world-art', title: 'D086 · 空间与美术生产', entry: 'studies/d086/index.html',
   group: 'archive', contract: false, note: '研究档案 · 连续膜面原型与 T01/A-001/T03 继承'},
  {id: 'd088-experience-finish', title: 'D088 · 整体体验收束', entry: 'studies/d088/index.html',
   group: 'archive', contract: false, note: '研究档案 · D088 工程候选快照，不作为当前默认入口'},
  {id: 'unified-preview', title: 'D085 · 统一预览（临时集成）', entry: 'studies/integration-preview/index.html',
   group: 'archive', contract: false, note: '研究档案 · Codex 9aa061e + DSH 4b3266c；临时集成，不是发布'},
  {id: 'letter', title: '沿折边进入湿信', entry: 'studies/production-recollection/letter-entry.html',
   group: 'current', contract: true, note: '纸、折边、纸内；W/S 可停可退'},
  {id: 'hill', title: '山丘 · 洞口与浅水', entry: 'studies/production-recollection/hill-slice.html',
   group: 'current', contract: true, note: '洞口、渗水、盆地、坡肩平台、洞口机械'},
  {id: 'grey', title: '灰色 · 墙缝与折板', entry: 'studies/production-recollection/grey-slice.html',
   group: 'current', contract: true, note: '宽水面—夹缝—放开，折板、斜撑、Woods 生长、悬停机器'},

  {id: 'review', title: '空间审查 · 从地貌到信息内部', entry: 'studies/production-recollection/spatial-review.html',
   group: 'current', contract: false, note: '三段构成的审查页；#hill / #grey / #inside'},
  {id: 'hud', title: 'D032 航行视野 · 项目入口', entry: 'studies/production-recollection/hud-world.html',
   group: 'current', contract: false, note: '连续世界的起点；新版 HUD'},
  {id: 'world32', title: 'D032 完整世界', entry: 'studies/production-recollection/world.html',
   group: 'current', contract: false, note: 'A–F 连续世界，D032 主线'},
  {id: 'staging', title: 'B 展台', entry: 'studies/production-staging/index.html',
   group: 'current', contract: false, note: '台面、样本与墙图的原型（Orbit）'},
  {id: 'exhibition', title: '展厅（已退役，不再作为入口）', entry: 'exhibition/index.html',
   group: 'kept', contract: false, note: '保留文件；项目从连续世界开始'},
  {id: 'finalmap', title: 'Final Edition 世界索引', entry: 'index.html', group: 'current', contract: false, note: '八个切片的入口地图'},

  {id: 'world31', title: 'D031 完整世界', entry: 'studies/production-world/world.html',
   group: 'kept', contract: false, note: '保留版本'},
  {id: 'world30', title: 'D030 连续世界', entry: 'studies/production-continuum/world.html',
   group: 'kept', contract: false, note: '保留版本'},
  {id: 'p01', title: 'P0.1 构造相机', entry: 'studies/production-p01/maquette.html', group: 'kept', contract: false, note: '构造研究'},
  {id: 'bde', title: 'B→D→E 空间重构', entry: 'studies/production-bde/passage.html', group: 'kept', contract: false, note: '历史研究'},
  {id: 'material', title: '物性与形态发生', entry: 'studies/production-material/passage.html', group: 'kept', contract: false, note: '历史研究'},
  {id: 'continuum', title: 'D030 局部修正', entry: 'studies/production-continuum/passage.html', group: 'kept', contract: false, note: '历史研究'},
  {id: 'destudy', title: 'D→E 几何研究', entry: 'studies/relational-phase-b/de-study.html', group: 'kept', contract: false, note: '历史研究'},

  {id: 'g1world', title: 'G1 世界草模', entry: 'genesis-world/index.html', group: 'history', contract: false, note: '创世纪阶段'},
  {id: 'g1entry', title: 'G1 逐对象穿越', entry: 'genesis-entry/index.html', group: 'history', contract: false, note: '创世纪阶段'},
  {id: 'g1lab', title: 'G1 材料研究', entry: 'genesis-lab/index.html', group: 'history', contract: false, note: '创世纪阶段'},
  {id: 'g1probe', title: 'G1 观测探针', entry: 'genesis-probe/index.html', group: 'history', contract: false, note: '创世纪阶段'},
  {id: 'g1engine', title: 'G1 材料对照', entry: 'genesis-engine/index.html', group: 'history', contract: false, note: '引擎导出，体积大'},
  {id: 'scale', title: '尺度试航', entry: 'scale-probe/index.html', group: 'history', contract: false, note: '早期尺度实验'},
];

const groups = {
  current: '当前作品与主线 · 运行中',
  archive: '研究档案 · 非当前体验',
  kept: '保留版本 · 可打开',
  history: '历史原型 · 只读',
};

export function paint(root) {
  const byGroup = new Map();
  for (const scene of scenes) {
    if (!byGroup.has(scene.group)) byGroup.set(scene.group, []);
    byGroup.get(scene.group).push(scene);
  }
  const section = document.createElement('section');
  for (const [key, list] of byGroup) {
    const heading = document.createElement('h2');
    heading.textContent = `${groups[key]} · ${list.length}`;
    section.append(heading);
    const grid = document.createElement('div');
    grid.className = 'grid';
    for (const scene of list) {
      const card = document.createElement('a');
      card.className = 'card' + (scene.contract ? ' contract' : '');
      card.href = scene.entry;
      card.innerHTML = `<p class="id">${scene.id}</p><h3>${scene.title}</h3><p class="note">${scene.note}</p>${scene.contract ? '<p class="tag">新契约 · core/stage + core/rig</p>' : ''}`;
      grid.append(card);
    }
    section.append(grid);
  }
  root.append(section);
}
