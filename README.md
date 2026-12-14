# Graybox

**An ongoing world-building experiment and a personal toolkit for 3D creation.**

Graybox 是我的 World Building 实验地，一个持续长大的开放世界，也是我长期从事三维空间创作与工具设计过程中不断积累、发展的一套重要 Toolkit。

我在这里尝试创造一种可以被进入、观察和逐渐认识的世界。文字、图像、材料、空间和规则彼此联系；当观察的尺度发生变化，一张图可以成为一处地貌，一道折痕可以成为一个房间，物质的内部又可能显露出生成它的关系和规则。

世界的生长也包含创造它的过程。新的空间、材料、算法和创作工具不断进入 Graybox，曾经的实验、失败与设计判断也作为创作的地层留在其中。它既是作品，也是我研究观看、表达、生成与工具如何共同塑造世界的场所。

## The World

当前的体验沿一条可逆的尺度轴展开，从 +9 到 −9，在十九个尺度点之间前进、停留与折返。相邻空间通过真实的构造、材料、表征或生成关系延续。黑方块是其中的原初物质，而不是通向另一张地图的传送门。

世界持续生长是项目的长期方向；当前实现仍处于实验阶段。“开放”指创作与世界的演化保持开放，不代表已实现自由漫游或完整的自主生成。

[连续长卷](graybox-mvp/public/final/studies/continuous-scroll/continuous-scroll.html) · [航行分镜](graybox-mvp/public/final/studies/continuous-scroll/flight-storyboard.html) · [场景参考](docs/final/SCENE-REFERENCES.md)

![Graybox continuous world — visual study](graybox-mvp/public/final/studies/continuous-scroll/continuous-scroll.jpg)

*连续尺度的视觉试画，作为后续空间构建的艺术方向，并非实时渲染。*

## D087 · 连续空间与材料因果 · 2026-12-15

- 分支：`dsh/d087-spatial-continuity`；基线 D086 内容，未合并 main
- 当前入口：[D087 空间实验](graybox-mvp/public/final/studies/d087/index.html) · [LivingArchive](studies/d085/LivingArchive.html)
- 记录：`studies/d085/handoff/dsh/experience/D087-SPATIAL-AUDIT.md`、`D087-DESIGN-DECISIONS.md`；Codex 交接 `studies/d085/handoff/codex/D087-CODEX-HANDOFF.md`。
- 核心：`depositionAtPos` 共享场把 T03 色场、T04 连续壳面、纤维和纸质作品连成一条空间因果；一张膜，不做第二张。

## D086 · 空间与美术生产 · 2026-12-14

- 分支：`dsh/d086-world-art`；从 D085 集成候选继续，不是发布版本
- 当前入口：[D086 空间与美术](graybox-mvp/public/final/studies/d086/index.html) · [T04 连续膜面原型](graybox-mvp/public/final/studies/d086/membrane/index.html) · [LivingArchive](studies/d085/LivingArchive.html)
- 现有入口：[所有场景](graybox-mvp/public/final/scenes.html) 已加入 D086 条目
- 记录：`studies/d085/handoff/dsh/experience/D086-AUDIT.md`、`D086-WORLD-ART.md`；Codex 交接在 `studies/d085/handoff/codex/D086-WORLD-ART.md`。

## 临时集成预览 · 2026-12-14

- 分支：`integration/graybox-unified-preview`（临时，不是发布版本）
- 代码基线：Codex `codex/d085-integration` `9aa061e` + DSH `dsh/d085-experience` `4b3266c`；远端快照合并 `8086864`
- 当前入口：[统一预览页](graybox-mvp/public/final/studies/integration-preview/index.html) · [所有场景目录](graybox-mvp/public/final/scenes.html) · [LivingArchive 源文件](studies/d085/LivingArchive.html)
- 本页记录：分支处理状态、同机位前后对照、完整正/倒航录像、测试结果、已知设计问题。临时预览只用于整体检验，不替代作者验收。

## Building the World

Graybox 以网页为运行环境，探索程序化构造、精制资产与艺术编排的协作方式。生成器、算法、材质和可执行 Skill 从实际创作需求中产生；必要时借助 Blender 等 DCC 或 AI 生产资产，再进入网页中的世界。这些能力既服务于当前世界，也逐渐成为我在其他 3D 创作、空间设计与工具研发中可以复用的个人技术资产。Graybox 是它们的试验场：在真实的创作问题中发现、构建、验证工具，再用新的工具打开下一轮创作。

创作过程中的图稿、实验、失败与判断通过 Evidence Map 和 Reference Book 保留。旧版本和分支作为历史材料存在，不要求所有实验都进入当前世界。

## 当前研究 · 2026-12-09

工作分支：`codex/world-building-system`，基于 D042 的 +4→+3 可运行切片（`2322c8c`）。现阶段研究可复用的纸质地层、材质和构造生成能力，比较网页原生实现与 DCC 辅助生产，逐步达到航行分镜的空间视觉品质。

[生产计划、架构与协作协议](docs/final/WORLD-BUILDING-SYSTEM.md) · [当前状态](STATUS.md) · [设计与决策](DESIGN.md)

现有 Final Edition 是历史延续的实现线，而非作品的终点。尚未完成新的生成器、视觉实验或最终艺术验收。

## 本地体验

需要 Node，无需安装作品运行依赖：

```sh
node scripts/preview-final.mjs
```

打开 [http://127.0.0.1:4350/](http://127.0.0.1:4350/)，或双击 `preview-final.command`。使用其他端口：`GRAYBOX_FINAL_PORT=4351 node scripts/preview-final.mjs`。W / ↑ 深入，S / ↓ 退远，滚轮 / 触控板作用于同一轴；停止与反向均可用，鼠标只作有限观察。

| 审查入口（相对本地服务） | 用途 |
| --- | --- |
| [航行分镜 +9 → −9](http://127.0.0.1:4350/final/studies/continuous-scroll/flight-storyboard.html) | 第一人称静态分镜和尺度交接 |
| [连续长卷 +9 → −9](http://127.0.0.1:4350/final/studies/continuous-scroll/continuous-scroll.html) | 连续静态目标与构造剖面 |
| [+4 → +3 连续切片](http://127.0.0.1:4350/final/studies/production-recollection/diorama.html) | 按航行分镜重建：彩层切面—织网—洞口—白瀑—淡青水道—白拱—黑方块—悬挑盘；W/S 可停可退 |
| [D032 保留完整世界](http://127.0.0.1:4350/final/studies/production-recollection/world.html) | 生成对应、稳定配准、E→F 轻媒介与进入故事 |
| [D032 审查与录屏](http://127.0.0.1:4350/final/studies/production-recollection/index.html) | 实机停留／往返、D031 对照、技术与来源 |
| [深处的信件试样](http://127.0.0.1:4350/final/studies/production-recollection/spatial-review.html#inside) | 三维纸张、挂接、岸边叠压与贴水近景 |
| [沿折边进入湿信（试验）](http://127.0.0.1:4350/final/studies/production-recollection/letter-entry.html) | W/S 前进后退，可停；从水边经折边进入纸内 |
| **[连续世界 · 项目入口](http://127.0.0.1:4350/final/studies/production-recollection/hud-world.html)** | 项目从这里开始；构建版根路径直接就是它，没有中间页 |
| [所有场景索引](http://127.0.0.1:4350/final/scenes.html) | 22 个可运行三维场景 + 18 个审查页，按状态分组 |
| [山丘段 · 洞口与浅水](http://127.0.0.1:4350/final/studies/production-recollection/hill-slice.html) | 洞口、渗水、浅水盆地与坡肩平台；洞口长出机械臂与半出台面的飞行器 |
| [灰色段 · 墙缝与折板](http://127.0.0.1:4350/final/studies/production-recollection/grey-slice.html) | 宽水面—错墙夹缝—重新放开；`woods.js` 生成的撕裂板、斜撑、拉索与悬停机器 |
| [D031 保留完整世界](http://127.0.0.1:4350/final/studies/production-world/world.html) | 双向航行、独立世界运动、真实资料与稳定原件阅读 |
| [D031 审查／对照／录屏](http://127.0.0.1:4350/final/studies/production-world/index.html) | A/C/B/D/E/F 实机、构造、性能与 D030 比较 |
| [D032 原始资料](http://127.0.0.1:4350/final/studies/production-recollection/sources.html) | 十一份来源、署名／版权及实际决策 |
| [D031 原始资料](http://127.0.0.1:4350/final/studies/production-world/sources.html) | 十份来源、署名／版权及真实设计决策 |
| [D030 保留制作审查](http://127.0.0.1:4350/final/studies/production-continuum/index.html) | 局部修正、全段构造、录屏、对照与停留 |
| [完整连续候选](http://127.0.0.1:4350/final/studies/production-continuum/world.html) | 从 B 出发，S 退至 A，W 深入至 F／Reference Book |
| `/final/studies/production-continuum/passage.html` | 本轮修正后的 BDE 独立对照 |
| [D029 材料审查页](http://127.0.0.1:4350/final/studies/production-material/index.html) | 局部剥离构造图、D028 对照、实际录屏、停留与传播判断 |
| `/final/studies/production-material/passage.html` | 保留的 D029 可交互材料候选 |
| `/final/studies/production-p01/index.html` | P0.1 构造图、目标与继承说明 |
| `/final/studies/production-p01/maquette.html` | 可交互构造相机稿 |
| [B→D→E 重构审查页](http://127.0.0.1:4350/final/studies/production-bde/index.html) | 主要空间、构造依据、连续录屏与十二处停留 |
| `/final/studies/production-bde/passage.html` | 可交互的 B→D→E 候选，不是默认主作品或已验收版本 |
| `/final/studies/relational-phase-b/index.html` | 保留的长卷、十二帧分镜与视觉研究 |
| `/final/studies/relational-phase-a/index.html` | 保留的关系式构造候选与张力对照 |
| `/final/index.html` | Iteration 10 完整尺度底稿 |

默认预览不启用历史留言服务。作品尚未正式发布或合并 main；[线上旧展览](https://pseudopau.github.io/graybox/)不是 Final Edition。

## 文档如何使用

| 文档 | 权限与用途 |
| --- | --- |
| [WORLD-BUILDING-SYSTEM.md](docs/final/WORLD-BUILDING-SYSTEM.md) | D043 当前生产计划、架构与协作协议 |
| [DESIGN.md](DESIGN.md) | 当前有效设计及后续修订 |
| [设计宪章](docs/final/DESIGN-CONSTITUTION.md) | 空间与艺术原则；冲突处遵循后续明确作者决策 |
| [Phase B 完整视觉说明](docs/final/PHASE-B-VISUAL-DESIGN-SPECIFICATION.md) / [方向与来源](docs/final/PHASE-B-VISUAL-DIRECTION.md) | D024 / D025 的原文与图稿依据 |
| [DECISIONS.md](DECISIONS.md) | 有日期、来源与替代关系的决策 |
| [STATUS.md](STATUS.md) | 实际实现、测试、限制与待作者审查事项 |
| [AGENTS.md](AGENTS.md) | 工程协作、保存与发布规则 |
| [docs/final/evidence/](docs/final/evidence/) | 原图、provenance、失败与实际运行证据 |

`PRODUCT.md`、`ARCHITECTURE.md`、`ROADMAP.md`、Genesis、EYES 和早期 Studio 设想是历史材料，不覆盖上述当前定义。根 README 只作作品与开发入口，逐轮日志留在状态、决策和证据文档。

## 验证与保存

```sh
node --test graybox-mvp/tests/final-model.test.mjs graybox-mvp/tests/final-genealogy.test.mjs
python3 scripts/sync-spark.py --check
```

各研究的浏览器与录屏命令见 [STATUS.md](STATUS.md) 和对应证据目录。需要本机 Chrome 与已有 Playwright；技术通过不替代艺术或体验验收。

历史展厅、尺度试航和原型仍可运行，见 [graybox-mvp/README.md](graybox-mvp/README.md) 与[探索索引](explorations/README.md)。不删除原图、实验、失败证据、旧路由或留言数据；这些材料服务创作溯源与最终档案。

Spark 维护写作原稿，Graybox 使用可离线运行的固定快照。 [在线阅读与来源索引](docs/SPARK-INDEX.md)列出当前 Spark 文集、短内容和图像出处。更新文章后在本仓库执行：

```sh
python3 scripts/sync-spark.py --source ../spark/exports/graybox
python3 scripts/sync-spark.py --check
```

`content/spark/graybox/`、展厅正文和根 `GRAYBOX.md` 是快照或生成输出，不直接改写。Studio 是独立的历史生产探索，不是 Final Edition 的运行依赖。只在当前 `codex/*` 开发分支工作，最终合并与发布仍按作者确认执行。
