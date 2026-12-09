# Graybox

在连续尺度之间穿越的独立数字艺术作品。观者从黑色方块出发，进入材料、关系与生成规则；世界通过具体的包含、表征和生成关系彼此推导。

## 最终作品与边界

**Final Edition** 打开直接进入 The World，沿单一尺度轴前后航行、停止、折返，并作有限观察。保留 +9…−9 的十九个命名状态与七个语义世界；A→C→B→D→E→F 是当前视觉构造顺序，不用六个字母替换既有导航定义。

黑方块是原初物质，不是传送门。相邻尺度共享实际几何、局部坐标、采样或参数；不靠整场淡入淡出连接独立场景。主要构造与构图由作者选择，PCG 在其上丰富局部。

F 末端是非具象 **Reference Book**，用真实原稿、图稿、失败、决策与实机证据讲述创作。既有 Evidence Map 材料继续保留，重组暂缓。公共留言板是历史实现，已退出当前 P0。通用生成引擎、编辑器、自由漫游与游戏玩法均不在范围内。

## 当前阶段

截至 2026-12-08，当前版本为 **D032 / Recognition & Ending**。F 的初段使用 A 的同一地形，随后转为截线与参数；E 有可停留的三点配准；E→F 加入轻薄的纸状物、坐标与环形媒介，深处 F 转向数据，终点聚焦入口演变。D031 的完整世界成果继续保留。向外从承托进入错位构造群、连续地形与多中心轨道，向内保留 D030 材料与数据继承，增加真实来源的图像、Diagram、公式及生成样本运动。世界运动独立于航行：松开停止尺度，世界继续；阅读原件时稳定冻结。

黑面按作者后续要求改为前后叠合窄缝，逼近才显露深度；外缘可拉伸，并与邻近真实图像发生有边界的液化式融合／局部 UV 干扰。完整通路、源图与创作路径、关键／非关键画面、双向实机及实际性能证据见[本轮制作记录](docs/final/WHOLE-WORLD-ENRICHMENT.md)和 [STATUS.md](STATUS.md)。

本轮直接推进完整作品，不新增研究或审批阶段，不返回 BDE 完美度门槛。D030、默认 Iteration 10、历史与保留目标仍在；最终艺术／体验验收、main 合并与发布单独决定。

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
| [D032 最新完整世界](http://127.0.0.1:4350/final/studies/production-recollection/world.html) | 生成对应、稳定配准、E→F 轻媒介与进入故事 |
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
