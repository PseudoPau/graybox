# Graybox

**Final Edition** — 在连续尺度之间穿越的数字艺术作品，由 The World 与 Evidence Map 构成。打开直接进入 The World。

当前有效定义见 [DESIGN.md](DESIGN.md)，新增决策见 [DECISIONS.md](DECISIONS.md)，真实进度、测试与待验收事项见 [STATUS.md](STATUS.md)。工程协作规则见 [AGENTS.md](AGENTS.md)。旧定位文档与原型保留为历史材料。

## Final Edition 本地体验

```sh
node scripts/preview-final.mjs
```

打开 [http://127.0.0.1:4350/](http://127.0.0.1:4350/)，也可以双击 `preview-final.command`。Node 即可，无需安装运行依赖；保持终端开启，Control+C 停止。使用其他端口：`GRAYBOX_FINAL_PORT=4351 node scripts/preview-final.mjs`。

最新体验测试：[**Spatial Art · 09**](http://127.0.0.1:4350/final/index.html?study=spatial)：地貌与巨构场地 → 膜与纤维内部 → 公式生成的关系空间。W / ↑ 深入，松开停止，S / ↓ 返回。保留原 Experience Score；本轮等待作者艺术验收。[约 12 秒](http://127.0.0.1:4350/final/index.html?study=spatial&pace=12)／[约 20 秒](http://127.0.0.1:4350/final/index.html?study=spatial&pace=20)对照指完整 +0.55 → −2.2 区间，先退至外端再持续前进；不是自动播放。`&ui=0` 在关闭引导后隐藏 UI。[实际截图、三档录屏、图稿、失败与取舍](docs/final/ITERATION-09-SPATIAL-ART.md)。

保留对照：[**Experience / Rhythm · 08**](http://127.0.0.1:4350/final/index.html?study=rhythm)。原三个片段、两次跃迁与 Score 配置保持。[Experience Score 记录](docs/final/EXPERIENCE-SCORE.md)。`&debug=1` 仅显示临时只读参数，不提供尺度跳转。

保留的两场景版：[**两个场景 · 正方形与场地**](http://127.0.0.1:4350/final/index.html?study=field)。入口是悬置场地，按 W / ↑ 深入到材料切层，S / ↓ 返回。正方形保持中心地位，尺寸随缩放及场地比例变化；先定义基本形体、线、布局和颜色，再以 PCG 丰富材料。两场景确认后再扩展这一修正。[设计与实现](docs/final/ITERATION-07-SQUARE-FIELD.md)。

当前默认是 **Stage 02 / 完整尺度轴开发版**：从 10⁰ 的黑色方块出发，W / ↑ 深入至 10⁻⁹ 的留言处，S / ↓ 退远至 10⁹ 的已知世界边界。滚轮／触控板映射同一轴，轻移鼠标观察，松开减速并回正。七个关键尺度通过连续材料构成连接；两端停止后均可反向返回。

保留的上一版构成研究把马列维奇《至上主义：34 张素描》的方向关系、偏心聚合与留白转译为固定种子的 PCG，接入 10¹～10⁹；接近时显露浅层厚度与错位，退远时复原。入口方块和内部材料保留。这是可体验的转译研究，尚非最终美术验收。[实现与来源记录](docs/final/ITERATION-06-SUPREMATISM.md)。

正在优先调整前景／中景／远景的构图差异，并扩展 Perry Kulper 等空间参考。新构图使用截断的近景切片、主构造、远处线场及简化目标，避免多层完整场景的重复缩放。原事件 diagram 保留在档案阅读，不作为世界装饰。[空间研究记录](docs/final/SPATIAL-REFERENCES.md)。

Evidence Map 已有可旋转、缩放、平移、选中聚焦和阅读原图的第一版；依作者最新指示，后续重新梳理暂缓。公共留言 UI 尚未接通真实服务，提交明确禁用。已准备并隔离测试 Node 持久化／审核草稿，默认不开启，尚未托管、发布或合并 main。

[纸张 · 01](http://127.0.0.1:4350/final/index.html?study=paper)、[方块／场所 · 02](http://127.0.0.1:4350/final/index.html?study=square)、[被否定的图面表达 · 03](http://127.0.0.1:4350/final/index.html?study=perception)及[方块构造 · 04](http://127.0.0.1:4350/final/index.html?study=surface)保留对照。
验证：

```sh
node --test graybox-mvp/tests/final-model.test.mjs
node graybox-mvp/tests/final-browser.mjs
node graybox-mvp/tests/final-world-browser.mjs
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
