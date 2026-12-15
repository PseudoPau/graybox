# D088 · Codex 独立验收交接

**状态**：DSH 工程候选，等待 Codex 独立验收；不是美术验收、不是公开发布。请以“真实体验里是否真的成立”为准，不只看 `db`/截图/自定义断言。

## 入口与构建

- 分支：`dsh/d088-experience-finish`。远端父线是 `integration/d087-source-candidate` `6365164`（Git/Contents API 建立；首批源码 commit `54eb220`）；本地完整候选同分支，包含完整原始证据。最终 head 见交付消息。
- 本地完整构装：`studies/d085/LivingArchive.html + plan-data.js`；单文件离线版在交付目录。
- 依赖：`three 0.187.0`、`esbuild 0.28.2`；命令见 `D088-INTEGRATION.md`。
- 站点入口：`graybox-mvp/public/final/studies/d088/index.html`（本地与远端分支均已生成，含双/单文件、视频、contact sheet 与文档）。
- 完整原始证据只在本地 worktree；远端分支包含公开页面、关键图像、视频、性能 JSON 与六份文档。

## 必须先独立复跑的项

1. `node contracts/check.cjs`（应为 **68 works / 71 parts**）。
2. `node smoke.cjs`（6 项 PASS）。
3. `NODE_PATH=... node d086-check.cjs`（reload/return/projection/reset/sealed lines；断言已按 D088 分层手稿更新）。
4. 浏览器真实操作：开始→5.84 侧看回正→倒航至 <5.4→再正航；观察 imprint 是否保持、桥是否不再硬切。
5. A-010 在 10.4 附近（构图八号 · 圆）真实点击；B-004 在 17.25 中心点击；确认不是只靠 `db` 注入。全 36 件真实 `#finds` 收集见 `evidence/d088/collection/all.json`。
6. 在 12.4–16.15 连续航行，检查 `__dshStream.builds()` 是否只增加一次；18 根挂接是否真正跟着纸作移动（9 根移动、F-001 静置）。
7. 新手稿：封存后 `drawings[].base`、`strokes`、`lines` 三者关系；刷新/重启/重置/第二次进入后 H 在世界和册中是否都在。
8. 工作室接近：14.9→15.8→16.2→16.4 是否还会出现悬空窗/桌架；淡入是否可接受。
9. 硬件 1440×900 与 SwiftShader 对比；当前数据见 `D088-PERFORMANCE.md`，请以同机结果为准。

## 本轮 DSH 明确主张的已完成项

- T02 桥不硬切，且 T02 侧视/观察参数保留；默认 `observe` 模式。
- T03 场不再从 11.8 起恒 1；A/B/C/D 同位置有可见差异；符号进入几何/河床方向。
- 纸作端挂接随真实 holder 实时移动，18 根计数不变；stream 输入不变时只重建一次。
- B-004 中心点击通过；36 件实际按钮全收集通过。
- 手稿：三构图实验、选 C、底层/笔迹分层保存、旧存档兼容、reset 保留 H。
- 工作室：15.0 半透明进入、15.8 成形，取消雾导致的幽灵悬浮。
- 正/倒航真实录像；A-D 旅程记录；SwiftShader 风险已量化。

## 已知缺口（不要将其当作已解决）

- 14.4–15.4 内部仍偏暗；F 纸作仍为挂接；`portalPlanes` 空数组不参与事件。
- SwiftShader 下流量段普遍 <1fps；硬件 Intel UHD 630 在 3.0/11.6 约 27–39fps；真实 MacBook、Safari/iOS 未测。
- 全 36 件是真点击，但探索仍是单一航线上的接近/点击，不是分支发现。
- 触控板/真实物理设备未同测；B–E 站点用 seek 做可重复验证，A 的全程正航不 seek。
- 远端 source-candidate 父线未通过 git fetch 严格建立；远端树/分支名以交付消息为准。
- 独立验收尚未进行；请不要使用“已接受/可发布”措辞，除非作者另有决定。
