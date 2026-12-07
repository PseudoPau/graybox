# Graybox

在连续尺度之间穿越的独立数字艺术作品。观者从黑色方块出发，进入材料、关系与生成规则；世界通过具体的包含、表征和生成关系彼此推导。

## 最终作品与边界

**Final Edition** 打开直接进入 The World，沿单一尺度轴前后航行、停止、折返，并作有限观察。保留 +9…−9 的十九个命名状态与七个语义世界；A→C→B→D→E→F 是当前视觉构造顺序，不用六个字母替换既有导航定义。

黑方块是原初物质，不是传送门。相邻尺度共享实际几何、局部坐标、采样或参数；不靠整场淡入淡出连接独立场景。主要构造与构图由作者选择，PCG 在其上丰富局部。

F 末端是非具象 **Reference Book**，用真实原稿、图稿、失败、决策与实机证据讲述创作。既有 Evidence Map 材料继续保留，重组暂缓。公共留言板是历史实现，已退出当前 P0。通用生成引擎、编辑器、自由漫游与游戏玩法均不在范围内。

## 当前阶段

截至 2026-12-07，重点是 **B→D→E 代表性构造与连续实机体验**：保留共享几何和可逆航行，依据已保留的十二帧分镜重构主要空间，检查尺度反转、材料向关系的转化、航行节奏和任意停留位置的构图。

P0.1 构造审查包已保留；同日 B→D→E 主空间重构候选已形成，附连续往返录屏及十二处非关键帧停留，等待艺术与体验审查。构造研究不等于高质量成品，也不表示已获作者艺术验收或 Phase C 准入。默认主作品仍是 **Iteration 10 历史运行底稿**；新研究独立于它。完整实况、检查结果及待审事项以 [STATUS.md](STATUS.md) 为准。

生产顺序：P0.1 构造确认 → P0.2 高质量 B→D→E → P0.3 A→C→B → P0.4 E→F → P0.5 Reference Book → P0.6 整合与发布候选。当前不扩展其他世界、不重做概念图。见[生产计划](docs/final/PRODUCTION-PLAN.md)。

## 本地体验

需要 Node，无需安装作品运行依赖：

```sh
node scripts/preview-final.mjs
```

打开 [http://127.0.0.1:4350/](http://127.0.0.1:4350/)，或双击 `preview-final.command`。使用其他端口：`GRAYBOX_FINAL_PORT=4351 node scripts/preview-final.mjs`。W / ↑ 深入，S / ↓ 退远，滚轮 / 触控板作用于同一轴；停止与反向均可用，鼠标只作有限观察。

| 审查入口（相对本地服务） | 用途 |
| --- | --- |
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

Spark 维护写作原稿，Graybox 使用可离线运行的固定快照。更新文章后在本仓库执行：

```sh
python3 scripts/sync-spark.py --source ../spark/exports/graybox
python3 scripts/sync-spark.py --check
```

`content/spark/graybox/`、展厅正文和根 `GRAYBOX.md` 是快照或生成输出，不直接改写。Studio 是独立的历史生产探索，不是 Final Edition 的运行依赖。只在当前 `codex/*` 开发分支工作，最终合并与发布仍按作者确认执行。
