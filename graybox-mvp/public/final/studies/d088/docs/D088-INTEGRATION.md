# D088 · Phase 1 集成与运行验证

**工作分支**：`dsh/d088-experience-finish`。本地以 D087 最终证据提交 `c0e3f63`（内容对应远端 D087 head `66d1c5e`）为祖先，叠加源码候选 `63651643042d3b7580069e73261f8a286e0ff3bc` 的运行时/集成源码（`archive.template`、`integration/{build,banks,inside,deposition,stream-membrane,manuscript}.js`、`smoke.cjs`、`d086-check.cjs`、`capture-voyage.cjs`）；D087 的页面/证据保留作为历史，D088 以源码候选为运行时基线。远端 `dsh/d088-experience-finish` 已从候选 `6365164` 建立父线；git pack 多次因传输/体积失败，故最终用 GitHub Git Data/Contents API 将源码、重建 HTML、公开页面与视频写入该分支。远端分支只有候选基线和 D088 相关文件，不包含本地 D087 私有证据；完整原始证据仍在本地 worktree。

**依赖**：最终构建改用 **three 0.187.0 + esbuild 0.28.2**（与源码候选报告一致）；本地 node_modules 通过 `/tmp/d088-deps` 安装。构建命令：

```bash
cd studies/d085
NODE_PATH=/tmp/d088-deps/node_modules:/Users/zhwei/Documents/dev/spatial-canvas/node_modules:/Users/zhwei/Documents/dev/graybox/eyes/node_modules \
  node integration/build.cjs
```

## 当前构建

- `LivingArchive.html`（three 0.187.0）12,343,897 bytes；`plan-data.js` 4,827,956 bytes。未手改生成 HTML。
- 默认双文件格式；已生成 `--standalone` 单文件（17,171,801 bytes），用于离线/分享。`file://` 离线测试：双文件 4.35s 载入、单文件 4.58s 载入，均能开始航行，无 pageerror；记录在 `evidence/d088/offline/offline.json`。
- 构建依赖为精确版本；`plan-data.js` 与候选报告的 plan 大小一致。
- 旧 D086 紧凑膜面模块仍保留但路线使用 `stream-membrane.js` 的连续壳面；`build.cjs` 导入的 `createMembrane/stageParams` 只剩类型/共享导入，未在路线实例化。需要在下一次清理时确认不打包死代码（非本轮阻塞）。

## 测试

- `node contracts/check.cjs`：**68 works / 71 parts**（D088 改图时复跑）。
- `node smoke.cjs`：6 项 PASS（手稿、谷地收藏、手动结束/重置、重叠方向/模糊、12/30/60/120 Hz 制动、暂停观察与回溯）。
- `d086-check.cjs`：PASS reload, return, projection, reset and sealed lines；D088 将旧“3 条底稿”断言更新为 **底层质量 ≥20、侧看后 67 条、分层 base/strokes 与旧 lines 兼容**，断言强度没有降低；旧 `lines.length=4` 被替换为 `lines = base + strokes` 与 profile 检查。
- 浏览器（Chromium / ANGLE Metal，Intel UHD 630，1440×900）：开始、桥 5.84/6.0/6.3、T03/T04、工作室、手稿、36 件全收集和 B-004 真实点击通过；无 pageerror，只有 favicon 404。
- Phase 1 证据：`evidence/d088/phase1/`。

## 管理入口

- 公开评审入口：`graybox-mvp/public/final/studies/d088/index.html`（iframe、双/单文件链接、正倒航录像、31 点 contact sheet、性能表、已知问题与六份文档）。
- 交付目录：`graybox-mvp/public/final/studies/d088/`；本地证据：`studies/d085/handoff/dsh/experience/evidence/d088/`。
- 本分支不合并 main、不发布 Pages；远端分支推送/父线状态见交付消息。

## 已解决（本轮）

- T02 桥硬切 → 5.9–6.55 的桥面溶入线骨架；保留持续可见的桥洞轮/水/工业；默认 observe。
- T03 场饱和 → 基础场有留量；A-010 与观察符号进入几何/河床；A/B/C/D 同位置对照成立。
- 锚点固定在 berth → 纸作端每帧跟随真实 holder；18 根保持；F-001 自身静置。
- 工作室“幽灵”远处 → 取消雾衰减并透明淡入，15.8 起墙/桌/架与开口连续；无突然房间盒。
- 手稿空白/3 条桥线 → 三个构图实验；选择 C（trace），保留 60 条基线构图、A-010/观察/收藏会改变底稿；底色与笔迹分层，旧存档仍按 lines 工作。
- B-004 中心点击、全 36 件实际按钮收集、刷新/重置/第二次进入通过。

## 仍为候选/未完成

- `14.4–15.4` 内部偏暗、F 纸作仍是纤维挂接非完全嵌入；这是 D087 已知的艺术/空间缺口，未强行用新平面解决。
- SwiftShader 下多个区段 <1 fps（见 `D088-PERFORMANCE.md`）；仅硬件满足连续体验。
- 触控板/真实 MacBook 尚未和 Safari/iOS 同测。
- 作者尚需确认 T02 桥的透明溶入是否作为最终美术；以及 C 稿保留大量留白的尺度。
- Codex 独立验收尚未开始；本轮不能自称 release。

## 远端交付

- 远端分支父线：`integration/d087-source-candidate` `6365164`；首批源码 commit `54eb220`，重建 HTML `eef4d5a`，随后公开页面/构建/视频通过 Contents API 写入（head 见交付消息）。
- 本地完整候选：分支 `dsh/d088-experience-finish`（HEAD 见交付消息，含完整 `evidence/d088/`）；远端公开页面与本地页面内容一致，但本地的原始逐点证据目录未全部复制到远端。
- 未合并 main、未发布 Pages；等待 Codex 独立验收和作者美术判断。
