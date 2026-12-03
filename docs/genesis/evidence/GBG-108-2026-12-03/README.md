# GBG-108 / 整体框架运行证据

2026-12-03 · 基线 `128a0c3b857743b5d0397e7aa740be61e96cc784` · `codex/genesis-interaction-framework`。旧 GBG-101、G1、GBG-107 证据不改动。

> 作者实际否定了这版连续性与规则可理解性；本目录归档为 108A 历史运行证据，技术通过不代表体验认可。当前修正见 GBG-109。

## 实际结果

| 检查 | 结果 | 证据 |
|---|---|---|
| 框架 7 项 + 反应 6 项 + 原状态模型 4 项 | PASS 17 项 | [原始输出](model-tests.txt) |
| 实际 Chrome 完整交互闭环 | PASS 10 组，0 页面/资源错误 | [JSON](runtime/world-result.json)、[输出](runtime-tests.txt) |
| 实际浏览器双指/焦点输入 | PASS 3 组，0 页面错误 | [JSON](input/input-result.json)、[输出](input-tests.txt)、[截图](input/touch-and-focus.png) |
| 本地一键预览 | 实际复用既有服务并打开新的 /genesis-world/index.html | [环境与源码摘要](environment.json) |

[完整浏览器实录](runtime/interaction-framework.webm)：Playwright recordVideo，960×640，实际点击/按住、穿行、世界作用、留下及追溯过程，未合成演示帧。它包含 QA 暂停/窄视口等操作，并非最终宣传片。

最终画面：

- [整体入口](runtime/01-overall-entry.png)
- 八个数据视图：[时代](runtime/node-0.png)、[制度](runtime/node-1.png)、[城市](runtime/node-2.png)、[建筑](runtime/node-3.png)、[房间](runtime/node-4.png)、[方块](runtime/node-5.png)、[表面](runtime/node-6.png)、[材料](runtime/node-7.png)
- [进入局部](runtime/02-enter-local.png)、[水分观察](runtime/03-observer-water.png)、[离开方块后继续演化](runtime/04-world-continues-away.png)
- [访客字条与来源](runtime/05-source-bound-note.png)、[通过实际痕迹返回来源](runtime/06-return-by-trace.png)
- [窄视口整体](runtime/07-mobile-overall.png)、[窄视口八节点导航](runtime/08-mobile-atlas.png)

## 失败保留

- [attempt-1](attempt-1/world-result.json)：前 6 组通过，0 页面错误。实际返回路径缺陷：从痕迹查看字条时已经跳来源，再点“回到来源”第二次入栈，Back 返回同一处。修为当前位置阅读、明确选择来源时只跳一次。保留失败截图与实际录屏。
- [attempt-2](attempt-2/world-result.json)：前 2 组通过，0 页面错误。测试在模型更新后、下一帧渲染前取可见数误报。改为等待实际渲染局部视图；保留当次失败截图与实录。这不是第二个世界数据缺陷。
- 自查发现定时刷新重建工具按钮会丢焦点、双指释放可能误开文字输入；修正后分别用主流程及独立 CDP 输入检查验证。CDP 是浏览器输入，不是实体触屏测试。

这里只复制两次失败的 JSON、失败画面和录屏，避免混入工作输出目录里先前通过轮次的残留截图；最终 runtime 来自最后一次完整通过。

## 重跑

先用 `node scripts/preview-genesis.mjs` 启动本地预览。Playwright/Chrome/FFmpeg 路径见 environment.json，不作为仓库依赖提交；设置 PLAYWRIGHT_MODULE 指向本机可用安装，录屏还需 FFmpeg。

```sh
node --test graybox-mvp/tests/world-model.cjs graybox-mvp/tests/ecology.cjs graybox-mvp/tests/material-model.cjs
GRAYBOX_BASE_URL=http://127.0.0.1:4322 GRAYBOX_EVIDENCE_DIR=graybox-mvp/output/framework GRAYBOX_RECORD=1 node graybox-mvp/tests/world-framework.cjs
GRAYBOX_BASE_URL=http://127.0.0.1:4322 GRAYBOX_EVIDENCE_DIR=graybox-mvp/output/framework-input node graybox-mvp/tests/world-input.cjs
```

执行者自查，技术通过不等于作者认可。旧入口/生态源码未改，本轮未重复运行其全部真实浏览器/Godot/展厅/同步套件。实体触屏、Safari/Firefox、声音、独立访客理解度、真实城市/制度叙事、完整递归世界、作者原文绑定、文字/图像变行为、AI、共享/离线世界、部署未运行或未实现。

SHA256SUMS 校验此目录除清单本身外的文件；environment.json 另含源码摘要。
