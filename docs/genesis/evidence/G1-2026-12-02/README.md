# G1 / 本轮实际证据

2026-12-02 · 输入 `bea266f` · [完整评审包](../../G1-REVIEW-PACK.md)。这是实际本地运行记录，不是作者已认可的成品。

## 当前默认体验

![默认探索：没有口号、阅读入口或滑条](exploration/exploration-before.png)

[触碰之后](exploration/exploration-contact.png) · [浸润](exploration/exploration-wet.png) · [播撒/等候](exploration/exploration-growth.png) · [窄视口](exploration/exploration-mobile.png)

## 实际录屏

- [默认探索：触碰、浸润、播撒及等待](videos/exploration-gestures.webm)
- [WIP A：36 秒动作对照](videos/study-a-36s.webm)
- [WIP B：36 秒动作对照](videos/study-b-36s.webm)

三个文件都是实际 Playwright 浏览器录制的评审副本，仅转为 960×640 / VP9 以控制仓库体积。没有合成帧或生成式画面。[编码与原始录制摘要](videos/transcodes.json) · [原始录制的状态/事件](videos/original-recordings.json)。高分辨率原文件保留在本地 `graybox-mvp/output/g1/videos/`，不提交重复大文件。

A/B 录屏中的标题、滑条、占位节点、全文按钮属于显式 WIP 工作台。作者已否定把它们沿用成品；当前默认体验不出现这些布局或内容。

## 工作台与引擎

[A 整体](workbench/study-a-whole.png) · [A 表面](workbench/study-a-surface.png) · [A 材料](workbench/study-a-material.png) · [B 整体](workbench/study-b-whole.png) · [B 表面](workbench/study-b-surface.png) · [B 材料](workbench/study-b-material.png)

[Godot 实际整体](godot-whole.png) · [Godot 参数作用后](godot-material.png) · [状态对照](engine-parity.json) · [帧间隔/资源观察](godot-measurement.json) · [真实浏览器状态](godot-browser-result.json)

Godot 当前只对照原 120 单元参数 fixture；材质不完全等价，新反应生态未移植。不能据此给出画质/性能排名，或声称最终引擎已选定。

## 验收与失败记录

- [7 模型测试](model-tests.log)、[探索 6 组](exploration/reaction-result.json)、[WIP 9 组](workbench/material-lab-result.json)、[Observer/尺度 9 组](observer/genesis-runtime-result.json)。
- [旧展厅 9 组](exhibition-test-result.json)、[来源 7 组](exhibition-sources-test-result.json)、[Spark 5 测试](spark-tests.log)、[快照检查](snapshot-check.log)、[JS 语法](syntax-check.json)。
- 原始日志：`reaction-final.log` / `material-lab-final.log` / `observer-regression.log` / `exhibition-regression.log` / `sources-regression.log`。
- Godot：[干净重建日志](godot-build-clean.log)、[实际浏览器日志](godot-browser.log)、[下载及完整包校验](godot-download.log)。
- 首轮失败：[折叠重置按钮](attempts/bench-1/material-lab-result.json)、[浮点逐位相等](attempts/bench-2/material-lab-result.json)、[异步原文等待](attempts/bench-3/material-lab-result.json)、[Godot 初次配置日志](attempts/godot-initial-build.log)。分别修正测试/构建配置后完整复跑，没有抹掉失败。

[环境、命令、版本与源码摘要](environment.json)。浏览器脚本使用其中的 `PLAYWRIGHT_MODULE` / `BROWSER_EXECUTABLE`，并设 `GRAYBOX_BASE_URL=http://127.0.0.1:4322`；旧展厅脚本改设 `GRAYBOX_EXHIBITION_URL`。录屏还需可用的 Playwright ffmpeg，记录了实际临时工具路径。

在本目录执行 `shasum -a 256 -c SHA256SUMS` 校验证据。仅 Chrome headless 桌面与 390×844 窄视口；实体触屏/Safari/Firefox、声音、原生 GPU、AI/共享/离线世界、生产部署未验收。
