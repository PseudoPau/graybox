# Graybox

**Final Edition** — 在连续尺度之间穿越的数字艺术作品，由 The World 与 Evidence Map 构成。打开直接进入 The World。

当前有效定义见 [DESIGN.md](DESIGN.md)，新增决策见 [DECISIONS.md](DECISIONS.md)，真实进度、测试与待验收事项见 [STATUS.md](STATUS.md)。工程协作规则见 [AGENTS.md](AGENTS.md)。旧定位文档与原型保留为历史材料。

## 当前制作 / P0.1 构造与 Phase C 准入

[**P0.1 构造审查页**](http://127.0.0.1:4350/final/studies/production-p01/index.html) · [**可交互相机稿**](http://127.0.0.1:4350/final/studies/production-p01/maquette.html)。构造图、保留目标、B→D→E 同源继承、九处实际停留及连续往返录屏已提交作者审查。当前是独立 Phase B 构造灰模，正式作品仍保留 Iteration 10；P0.2 高质量切片和 Phase C 尚未开始。[生产顺序与准入](docs/final/PRODUCTION-PLAN.md) · [实际证据、自评与限制](docs/final/evidence/production-p01/README.md)。

## 保留的 Phase B 视觉研究

[**当前图稿审查页**](http://127.0.0.1:4350/final/studies/relational-phase-b/index.html) · [**独立 D→E 简模**](http://127.0.0.1:4350/final/studies/relational-phase-b/de-study.html)。作者满意的 12 帧分镜和本版长卷保留，不再重做。简模验证同曲面实体/截线/端点的往返与交接，未修改主作品运行时。继续 Zoom out 后的外部世界和透视变化仍待验证。[实际结果与限制](docs/final/evidence/relational-phase-b/development/README.md)。

[**作者完整视觉设计定稿说明 / D025**](docs/final/PHASE-B-VISUAL-DESIGN-SPECIFICATION.md)：原文逐字节保留，明确各世界的画面/组织、接力继承、F 内部的 Reference Book、工程转译和八项视觉审查标准；最终综合图是一张包含三项研究的原图。Creative Direction 已收束，缺失早期长卷继续登记，不自动阻塞 Phase B。

[**Phase B 定稿方向 / D024**](docs/final/PHASE-B-VISUAL-DIRECTION.md)：世界长卷 A→C→B→D→E→F、黑色方块、连续 B→D→E→F 分镜；E/F 的投影/几何/绘图媒介；终点改为非具象 Reference Book / 空间化创作故事与档案。Phase B 可继续，Phase A 保留技术候选，Phase C 仍需作者审查。此次没有运行时修改。

[真实图稿与 provenance](docs/final/evidence/relational-phase-b/README.md)：作者已补充最终组合及 E/F 原图，均已实际查看并原字节归档；另恢复一张历史生成概念图。早期独立长卷仍缺件。旧留言功能仅在历史版本保留，不再是当前 P0。

## 保留的 Phase A 构造研究

[**Relational Morphogenesis — 完整构造研究页**](http://127.0.0.1:4350/final/studies/relational-phase-a/index.html)：总构造、连续尺度剖面、七个主要世界的综合图、六处具体继承坐标、物性/作用/历史/尺度与工程复用。可关闭标注、叠加路径、放大图纸；保留独立 SVG 和原始绘图源文件。[研究与限制](docs/final/PHASE-A-CONSTRUCTION.md) · [实际图稿与失败记录](docs/final/evidence/relational-phase-a/README.md)。

本阶段依据 Design Constitution v1.0，已同步设计提交 `6694779`。D024 已允许 Phase B 视觉开发，构造提案仍是候选而非艺术成品验收；没有改写作品运行时，也不把图纸检查视为艺术验收。下列 Iteration 10 仍是可体验的历史开发底稿。

## Final Edition 本地体验

```sh
node scripts/preview-final.mjs
```

打开 [http://127.0.0.1:4350/](http://127.0.0.1:4350/)，也可以双击 `preview-final.command`。Node 即可，无需安装运行依赖；保持终端开启，Control+C 停止。使用其他端口：`GRAYBOX_FINAL_PORT=4351 node scripts/preview-final.mjs`。

保留的完整运行底稿：[**World Genealogy · 10**](http://127.0.0.1:4352/final/index.html)。十九个尺度状态、七个主要世界、六个渲染根；从 0 的物件出发，S / ↓ 退远至 +9，W / ↑ 深入至 −9。松开停止，鼠标有限观察。物件印迹展开为同一条内部纤维；物质收束到自身截线、采样和公式；末端字符逐渐让出带名牌的留言处。[谱系、实际录屏、截图与失败记录](docs/final/ITERATION-10-WORLD-GENEALOGY.md)。

历史留言功能的独立预览（不是新方向的要求）：`GRAYBOX_FINAL_PORT=4352 GRAYBOX_ENABLE_LEDGER=true node scripts/preview-final.mjs`。需要时单独启动于 4352；当前 Phase A 使用 4350，其留言服务禁用。留言持久保存至忽略的本地目录，审核后公开显示；不含模拟留言。审核：`GRAYBOX_FINAL_PORT=4352 node scripts/moderate-final.mjs list`，随后 `approve ID` / `reject ID`。本地持久化尚非公共托管，无新增账号、费用或正式发布。

保留的 [**Spatial Art · 09**](http://127.0.0.1:4352/final/index.html?study=spatial) 及其 [12 秒](http://127.0.0.1:4352/final/index.html?study=spatial&pace=12)／[20 秒](http://127.0.0.1:4352/final/index.html?study=spatial&pace=20)对照入口仍可体验。[原始证据](docs/final/ITERATION-09-SPATIAL-ART.md)。

保留对照：[**Experience / Rhythm · 08**](http://127.0.0.1:4350/final/index.html?study=rhythm)。原三个片段、两次跃迁与 Score 配置保持。[Experience Score 记录](docs/final/EXPERIENCE-SCORE.md)。`&debug=1` 仅显示临时只读参数，不提供尺度跳转。

保留的两场景版：[**两个场景 · 正方形与场地**](http://127.0.0.1:4350/final/index.html?study=field)。入口是悬置场地，按 W / ↑ 深入到材料切层，S / ↓ 返回。正方形保持中心地位，尺寸随缩放及场地比例变化；先定义基本形体、线、布局和颜色，再以 PCG 丰富材料。这是历史两场景提案；其范围关卡已由 Iteration 10 的完整谱系制作取代。[设计与实现](docs/final/ITERATION-07-SQUARE-FIELD.md)。

当前默认是 **Iteration 10 / 完整尺度轴开发版**。`?study=world` 保留之前的完整 World。滚轮／触控板仍映射同一轴，两端停止后均可反向返回。`&ui=0` 供无 UI 复核；无自动播放或尺度快捷跳转。

保留的上一版构成研究把马列维奇《至上主义：34 张素描》的方向关系、偏心聚合与留白转译为固定种子的 PCG，接入 10¹～10⁹；接近时显露浅层厚度与错位，退远时复原。入口方块和内部材料保留。这是可体验的转译研究，尚非最终美术验收。[实现与来源记录](docs/final/ITERATION-06-SUPREMATISM.md)。

此前的空间构图研究参考 Perry Kulper 等，使用截断的近景切片、主构造、远处线场及简化目标，避免多层完整场景的重复缩放。原事件 diagram 保留在档案阅读，不作为世界装饰。[空间研究记录](docs/final/SPATIAL-REFERENCES.md)。

Evidence Map 的第一版继续保留，重新梳理暂缓。本轮创作图稿、谱系 SVG、实验、截图、录屏、几何样本与取舍按仓库既有归档方式保存，供后续编入 Evidence Map。作品尚未正式托管发布，未合并 main。

[纸张 · 01](http://127.0.0.1:4350/final/index.html?study=paper)、[方块／场所 · 02](http://127.0.0.1:4350/final/index.html?study=square)、[被否定的图面表达 · 03](http://127.0.0.1:4350/final/index.html?study=perception)及[方块构造 · 04](http://127.0.0.1:4350/final/index.html?study=surface)保留对照。
验证：

```sh
node --test graybox-mvp/tests/final-model.test.mjs graybox-mvp/tests/final-genealogy.test.mjs graybox-mvp/tests/final-ledger.test.mjs
node graybox-mvp/tests/final-genealogy-browser.mjs
node graybox-mvp/tests/final-ledger-reader-browser.mjs
```

浏览器检查需启动预览，并使用本机 Chrome 与已有 `eyes/node_modules/playwright`；可用 `BROWSER_EXECUTABLE` 指定浏览器。截图与检查结果写入忽略的 `output/final/`，交付证据保存在 `docs/final/evidence/`。检查浏览器成本不属于网站运行依赖。

审计、实施清单与阶段关卡：[docs/final/AUDIT.md](docs/final/AUDIT.md)。开发前的 EYES 源码与未提交修改已另存至本地历史快照分支 `codex/archive-pre-final-20261205`，现有目录未移动或覆盖。Final Edition 在 `codex/final-edition-slice` 开发，不改 main 或现有线上入口。

## 历史架构与既有入口（保留）

以下记录早期市场／展厅与 Studio 的分工，不作为 Final Edition 的当前定位。

Graybox 是一个可以航行的市场／展厅：在航行中发现 Studio 产生的成功品、失败品、半成品和被放下的版本，接近它们、体验、追溯，并把一些东西带回加工。

当前分工：**Spark 是原材料，Studio 是工厂／加工台，Graybox 是市场／展厅。** Studio 使用即时的 ASCII／terminal console 表达，Graybox 保留航行器体验。

新架构见 **[ARCHITECTURE.md](ARCHITECTURE.md)**；各阶段的方案、代码分支和运行方式见 **[探索索引](explorations/README.md)**。

当前完成情况、待办与执行顺序见 **[ROADMAP.md](ROADMAP.md)**。

## 当前能运行什么

- `eyes/`：EYES 自然沙盘实验。双击 `preview-eyes.command`，或进入 `eyes/` 执行 `npm run build && npm run preview`，打开 `http://127.0.0.1:4330/`。支持倒水、倒沙、落石、种植和日光；原方块版在 `/voxel.html` 保留对照。
- `graybox-mvp/public/exhibition/`：已有三维展厅、八切片阅读、原作与资料档案。
- `graybox-mvp/public/scale-probe/`：连续尺度几何试航，支持接近、穿越、反向返回、远离和固定阅读；没有模型调用。
- `explorations/`：既有设计、页面、场景、尺度与概念的保存版本。

全状态产物自动更新、航行中发现真实产物、Studio console 与周期生产尚未实现。已有展厅继续可用。

```sh
node graybox-mvp/server.mjs
```

打开 `http://127.0.0.1:4320/` 进入展厅，或 `/scale-probe/index.html` 查看尺度试航。需要 Node，无额外 npm 依赖；内容构建需要 Python 3。当前线上展览：[pseudopau.github.io/graybox](https://pseudopau.github.io/graybox/)。本轮推送源码，不更换线上展览。

## 与 Spark、Studio 的关系

| 部分 | 维护什么 |
|---|---|
| [Spark](https://github.com/PseudoPau/Spark) | 写作原稿、作者配图、目录、修订与内容导出 |
| [Studio](https://github.com/PseudoPau/graybox/tree/codex/explore-studio) | 选材料、设条件、模型生成、修改、候选比较、版本与导出 |
| Graybox | 产物与尝试索引、分支关系、航行发现、作品体验和策展内容 |

Spark 是正文唯一来源。Graybox 使用经过校验、随仓库提交的内容快照；启动时不需要 Spark 或 Studio 服务。Studio 目前保存为本仓库的独立探索分支，本地工程仍独立。

## 修改写作并同步

在同级 `spark/` 中修改 `writings/graybox/`，也可运行 `node server.mjs` 打开 `http://127.0.0.1:4340/` 编辑。保存会更新 Spark 导出包。随后在 Graybox 运行：

```sh
python3 scripts/sync-spark.py --source ../spark/exports/graybox
python3 scripts/sync-spark.py --check
```

`content/spark/graybox/` 是固定快照；`GRAYBOX.md`、根目录原作坐标图与展厅 `content.json` 是生成输出，不直接编辑。展厅资料分组和说明继续在 `graybox-mvp/content/` 与 `exhibits.json` 维护。

单独克隆本仓库后，`python3 scripts/sync-spark.py` 可以离线重建。旧的两个正文构建脚本保留兼容入口，读取固定快照。原正文编辑 URL 显示迁移说明，不再修改文章。

## 验证

```sh
python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/sync-spark.py --check
```

已有浏览器检查保留在 `graybox-mvp/tests/`，需要本机浏览器和 Playwright。历史方案保留在探索分支，原始文集仍可在历史提交找到。
