# Graybox 与 Studio 的探索索引

本轮保存于 2026-12-01。方案并行保留；一个方案被后续方向替代，不代表它的代码、图面或问题失去价值。最新职责见 [ARCHITECTURE.md](../ARCHITECTURE.md)。

| 探索 | 分支或记录 | 实际内容与边界 |
|---|---|---|
| 文集、三维展厅与本地正文编辑 | `codex/explore-authored-exhibition`，原提交 `6004c78` | 可运行作者作品；八切片当时在同仓维护，没有模型调用 |
| 作品与 Agent 集成 | `codex/explore-integrated-agent`，原提交 `ab87305` | 当时的集成工作台、生成和版本代码；历史运行器含旧平台路径，复用时看 Studio 分支 |
| 航线、抵近和固定阅读 | `codex/explore-scale-route`，原提交 `a215518` | `drafts/proto/index.html`，卡片可打开全文；用仓库根目录静态服务运行 |
| 连续尺度几何试航 | `codex/explore-scale-flight` | `graybox-mvp/public/scale-probe/`，加减速、反向、接近与远离、固定阅读；无真实模型调用 |
| 独立工作台 Studio | `codex/explore-studio` | 分支根目录为 Studio 工程；真实执行依赖本机模型登录，私有数据不入库 |
| 场景、构图、页面、尺度与开发草案 | [设计记录](2026-11-30/design/)、[早期草图](2026-11-30/drafts/) | 包含多版 HTML/SVG、分镜和图面；旧文档的计划、来源路径和评价只代表当时阶段 |
| 完整设计探索归档 | `codex/explore-design-archive` | 在旧代码基线上独立保存设计记录、图面和草稿，不覆盖各可运行方案 |
| 卡片网络、类神经体、创作母巢 | [方向记录](2026-11-30/DIRECTIONS.md) | 概念与研究判断；卡片网络和类神经体尚没有独立可验收的实现 |

更早的取舍与执行过程保存在 [历史计划](2026-11-30/PLAN-2026-11.md)。历史文档中的状态不覆盖新的架构定义。

连续尺度保留作者要求：从 1 接近 0，反向回到 1，再向 10 和更大的尺度展开；不能把单一对象缩放冒充不同尺度的内容表达。几何控制的完成没有解决作者提出的“静态、自说自话、信息无增量”问题。

## 运行与取用

已有展厅和几何试航可在主分支执行：

```sh
node graybox-mvp/server.mjs
```

- 展厅：`http://127.0.0.1:4320/exhibition/index.html`
- 连续尺度：`http://127.0.0.1:4320/scale-probe/index.html`

存档草图用仓库根目录静态服务：`python3 -m http.server 4322`，再打开 `/explorations/2026-11-30/drafts/proto/index.html` 或设计目录中的 HTML。不能直接双击需要 `fetch` 的页面。

Studio 单独克隆：

```sh
git clone --branch codex/explore-studio https://github.com/PseudoPau/graybox.git graybox-studio
cd graybox-studio
node server.mjs
```

历史分支是保存点，不自动接受主分支的写作迁移。不要在有未提交工作的目录切换历史分支，建议分别克隆。历史完整正文留在 Git 历史中；新写作只在 Spark 维护。
