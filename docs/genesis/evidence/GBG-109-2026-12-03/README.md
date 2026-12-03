# GBG-109 / 共同节律与连续空间证据

2026-12-03 · 开发线基线 `128a0c3b857743b5d0397e7aa740be61e96cc784` · 历史 108A 检查点 `37d74f9` · 新证据不覆盖此前目录。

| 检查 | 实际结果 | 记录 |
|---|---|---|
| 9 框架/环境 + 6 反应 + 4 原状态模型 | PASS 19 项 | [输出](model-tests.txt) |
| 整体实际浏览器闭环 | PASS 10 组，0 页面/资源错误 | [JSON](flow/world-result.json)、[输出](flow-tests.txt) |
| 共同环境和穿行帧采样 | PASS 4 组，0 页面/资源错误 | [原始逐帧数据](continuity/continuity-result.json)、[输出](continuity-tests.txt) |
| 双指/焦点/实际存档迁移 | PASS 4 组，0 页面错误 | [JSON](input/input-result.json)、[输出](input-tests.txt) |

## 实物

- [共同节律与穿行实录](continuity/shared-rhythm-and-travel.webm)：真实录制约一整个逻辑周期，未跳过等待或合成演示。里程碑 tick 从 2 到 513，无访客物质作用；下雨、材料吸水、雨停、夜晚和下一次天亮均来自同一模型。
- [完整操作闭环实录](flow/interaction-framework.webm)：八节点/进入退出/观察/播撒后离开/等待雨水发芽/字条/痕迹/返回/重载/窄视口。
- 环境关键帧：[初亮](continuity/01-dawn.png)、[同一空间远景](continuity/02-same-world-far.png)、[降雨](continuity/03-rain.png)、[返回原物质](continuity/04-rain-return.png)、[夜晚](continuity/05-night.png)、[下次天亮](continuity/06-next-dawn.png)。
- [水分观察](flow/03-observer-water.png)、[离开后发芽](flow/04-world-continues-away.png)、[字条及来源](flow/05-source-bound-note.png)、[痕迹返回](flow/06-return-by-trace.png)、[窄视口](flow/07-mobile-overall.png)。

视频由 Playwright recordVideo 直接录制，960×640。没有用后期构造世界反应。逐帧采样的长途穿行共 164 帧，所有材料坐标逐帧相同；相机最大相邻帧位移约 0.670 世界单位（验证阈值 2），路径总位移超过 10。这个数值只用于发现重置/瞬移，不是审美或舒适度评分。

环境里程碑分别为 tick 2（初亮）、27（远景）、95（降雨）、119（返回）、257（夜晚）、513（下一次天亮）。雨水直接进入真实暴露物质，访客动作记录数为 0；不是只改天空颜色。关闭/隐藏页面不补算环境时间，不能当全天候世界服务。

作者已指出问题的 108A 与其两次运行失败均保留在 [历史目录](../GBG-108-2026-12-03/README.md)。本轮修正的模型、完整流程、环境和输入检查均通过；历史技术通过不能作为本轮作者体验认可。

## 复现

用 `node scripts/preview-genesis.mjs` 启动/复用本地回环服务。Playwright/FFmpeg 的本机路径见 environment.json，需自行有可用模块，不入库。测试只使用本地静态资源。

```sh
node --test graybox-mvp/tests/world-model.cjs graybox-mvp/tests/ecology.cjs graybox-mvp/tests/material-model.cjs
GRAYBOX_BASE_URL=http://127.0.0.1:4322 GRAYBOX_EVIDENCE_DIR=graybox-mvp/output/flow GRAYBOX_RECORD=1 node graybox-mvp/tests/world-framework.cjs
GRAYBOX_BASE_URL=http://127.0.0.1:4322 GRAYBOX_EVIDENCE_DIR=graybox-mvp/output/rhythm node graybox-mvp/tests/world-continuity.cjs
GRAYBOX_BASE_URL=http://127.0.0.1:4322 GRAYBOX_EVIDENCE_DIR=graybox-mvp/output/input node graybox-mvp/tests/world-input.cjs
```

执行者自查。实际环境是 Chrome headless 桌面/390×844 与 CDP 双指；不代表实体触屏、Safari、独立访客理解测试或最终视觉。未部署、未调用模型/API，未迁移 Godot，未完成作者内容绑定/任意规则生成/离线共享世界。旧入口和生态规则未改动，本轮不冒称重新跑过旧展厅/Observer 全套。

SHA256SUMS 校验此目录文件（清单自身除外），environment.json 记录被测源码摘要。
