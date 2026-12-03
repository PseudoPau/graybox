# GBG-113 · 默认表征修正与历史 WIP 回归

2026-12-03。源码 `b7386b031f27ea1986b06035adb7731d56aa3132`，基线 `5ebbf5103135e6fb187586dffa751e6df344b7c0`。任务线 `codex/genesis-object-passages` → `dev/genesis`。执行者真实 Chrome 自查，不是独立 QA 或作者对新结果的认可，G1 保持 REVIEW。

本轮默认入口撤下“每个物质都显露相同两级构成”，远处显示真实邻接线、接近恢复原对象。没有实现黑暗内部、开洞、碎裂或新内部规则；它们是 [工作包中的逐主题提案](../../GBG-113-OBJECT-PASSAGES.md)。不要用 WIP 的通过结果声称这些候选已做好。

| 范围 | 实测结果 | 原始证据 |
| --- | --- | --- |
| 世界/生态/材料/导航模型 | 23 项 PASS | [日志](logs/model.log) |
| 默认：接近不列阵、关系远景、关系非材料表面、反向接近、v4 迁移、WIP 隔离 | 6 组 PASS，478 帧 | [逐帧结果](representation/representation-result.json)、[日志](logs/representation.log) |
| 默认：完整交互、八认知节点、作用/字条/来源、返回/保存、窄屏 | 10 组 PASS | [结果](flow/world-result.json)、[日志](logs/flow.log) |
| 默认：双指、焦点、真实 v1/v2/v3 迁移 | 6 组 PASS | [结果](input/input-result.json)、[日志](logs/input.log) |
| 默认：自由视向、W/S、原地转向 | 3 组 PASS | [结果](free/flight-result.json)、[日志](logs/free.log) |
| 默认：完整昼夜/雨水、实际物质变化与连续节点航行 | 4 组 PASS，63 个节点行进帧，最大相邻采样位移约 0.59165 世界单位 | [结果](continuity/continuity-result.json)、[日志](logs/continuity.log) |
| **历史 WIP**：两级构成及局部作用/字条/追溯/重载、W/S/双指 | 8 组 PASS，647 帧；仅 `?study=parts` | [结果](parts-wip/scale-result.json)、[日志](logs/parts-wip.log) |
| **历史 WIP**：非中心 `[0,9]` 局部书签离开与 Back | 1 组 PASS；仅 `?study=parts` | [结果](bookmark-wip/bookmark-result.json)、[日志](logs/bookmark-wip.log) |

合计 23 项模型、**默认 29 组浏览器检查 + 历史 WIP 9 组检查**。各套首次运行均 PASS，错误列表为空；原始目录名的 attempt1 是首轮编号，不代表曾 FAIL。本轮没有新增失败需要修复，旧失败仍在 112 等历史证据包，不改写。

交付文件核对发现仓库的 `*.log` 忽略规则漏提交了本包 8 份及 112 包 11 份原始日志。已为验收目录加入窄范围例外，补入磁盘上原有且匹配各自 SHA256SUMS 的文件；未重写日志、旧校验或旧提交。112 的早期提交仍缺这些文件，查看修复后的 dev/genesis 可得到完整包。这是交付完整性修正，不计作浏览器测试失败或新一轮产品能力。

默认 478 帧全部 FOV 58°、根坐标不变、构成深度为 0，实际经过中间淡出值并到达实体完全隐藏的关系远景；反向接近恢复实体。表征变化期间暂停世界不变；检查“关系不能磨蚀”时确实恢复运行并点击，断言没有新增访客作用，随后暂停核对世界未被导航改变。未把暂停时不能作用当作材料命中隔离的证明。大尺度的邻接线来自既有邻接数据，不编造社会/因果关系或全局跨群落连接。

## 实际观看

- [默认：接近原对象—退到关系—沿关系靠近的实录](representation/relations-and-approach.webm)
- 截图：[原对象](representation/01-original-object.png)、[接近且不列阵](representation/02-close-without-parts.png)、[仅关系线](representation/03-relations-only.png)、[沿关系再接近](representation/04-approach-from-relation.png)、[旧局部文字返回原物质](representation/05-legacy-note-at-source.png)、[显式旧构成 WIP](representation/06-explicit-parts-wip.png)。
- [完整环境周期实录](continuity/shared-rhythm-and-travel.webm)，包含实际雨水浸润、干燥、日落、夜晚与下一次天亮，未手动快进世界。
- 历史 WIP 回归：[两级及局部来源实录](parts-wip/gesture-scale-and-source.webm)、[真实 CDP 双指](parts-wip/touch-scale.webm)、[非中心局部书签](bookmark-wip/local-bookmark.webm)。旧 112 原始交付继续独立保留。

所有截图/录屏均为浏览器实际渲染，没有绘制效果图或修改媒体。CDP 触摸事件是自动化真实输入，不冒充实体触屏验收。

## 数据与复现

默认本机键 `graybox-genesis-passage-v5`，旧 v4/v3/v2/v1 不改写。实际迁移保留世界/文字/气候/事件及原始局部路径；旧内部视点在默认入口移到原物质外侧，旧局部字条在原来源旁显示。WIP 使用独立 `graybox-genesis-parts-wip-v1`，不污染默认槽或 v4。旧 grid 使用原 v2。世界 schema 没变；没有新 API、后台或离线模拟。

在仓库根运行 `node scripts/preview-genesis.mjs` 或双击 `preview-genesis.command`。默认 <http://127.0.0.1:4322/genesis-world/index.html>；WIP 在同一地址加 `?study=parts`；显式 `?seed=20261203` 隔离正常存档。滚轮/双指/W-S 前进后退，拖动转向。仅当前电脑访问，未部署。

[环境与确切命令](environment.json) 包含 Node、Playwright、Chrome、路径、视口和环境变量。先启动本地服务，设置其中变量后从根目录执行测试命令；Playwright 使用本机现有安装，未新增依赖。[源码/测试摘要](SOURCE-SHA256SUMS) 绑定上方源码提交，[本包校验](SHA256SUMS) 包含实际媒体与原始结果。

未运行或未完成：Safari、实体触屏、声音、GPU 性能基准、真正的单对象内部组织、孔洞/碎片持久状态和碰撞物理、作者正文与对象绑定。当前只是远近表征的可逆候选，不把“淡出实体”当作进入对象内部，也不把技术通过当作创作 Gate 通过。main、archive、冻结 Genesis、旧展厅及历史证据未改。
