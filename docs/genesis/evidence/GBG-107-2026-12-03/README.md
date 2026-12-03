# GBG-107 / 真实运行证据

2026-12-03 · 基线 `19a54ebbbfaca2807c321d91ee6b57e4c1cc6917` · `codex/genesis-readable-reactions`。原 GBG-101 与 G1-2026-12-02 证据未改动。

## 最终结果

| 检查 | 实际结果 | 记录 |
|---|---|---|
| 反应模型 + 原物质/观察者模型 | PASS 10 项 | [Node 原始输出](model-tests.txt) |
| 默认探索的实际 Chrome UI | PASS 9 组，0 页面/资源错误 | [最终 JSON](runtime/reaction-result.json)、[原始输出](runtime-tests.txt) |
| 原 WIP A/B 工作台回归 | PASS 9 组，0 页面/资源错误 | [JSON](workbench/material-lab-result.json)、[输出](workbench-tests.txt)、16 张截图 |
| 一键预览 | 复用既有本地服务并打开浏览器，HTTP 200；脚本语法通过 | [环境与源码摘要](environment.json) |

实际软件浏览器录屏：[完整验收实录](runtime/readable-reactions.webm)。由 Playwright recordVideo 在操作真实页面时录制为 960×640，没有合成演示帧或剪掉失败来冒充一次通过；首轮失败另存。视频还包含窄视口/存档等 QA 操作，不是对外宣传片。

最终关键帧：

- [真实接触落点](runtime/01-contact-target.png) → [磨痕](runtime/02-scar.png) → [松脱与暴露](runtime/03-exposed-interior.png)
- [干燥种子附着](runtime/04-dry-seed-attached.png) → [等待后未发芽](runtime/05-dry-seed-failed.png)
- [同处浸润](runtime/06-water-and-spread.png) → [延迟发芽](runtime/07-germination.png) → [基底上的生长](runtime/08-growing-on-substrate.png)
- [暂停与实际痕迹](runtime/09-paused-traces.png)、[390×844 窄视口](runtime/10-narrow-viewport.png)

## 保留失败与迭代

[首轮 JSON](attempt-1/reaction-result.json)：FAIL，前 7 组通过、0 页面/资源错误。失败来自测试在正常页离页前取了存档字符串，pagehide 正常保存末帧之后字符串变化，被误判为隔离 seed 页面写入。修正测试在离页后取基准，再等待/验证 seed 试验不覆盖正常存档。首轮 11 张图与真实录屏保留，不覆盖。

[中间通过记录](attempt-2/reaction-result.json)：修正后 9 组通过。随后补充短点击精确一次、播种每手势一次及材料类型匹配，最终版本再次完整跑通并重录到 runtime。这里保留中间 JSON，避免重复存储相同通过轮次的所有截图。

## 可复现命令

先运行 `node scripts/preview-genesis.mjs`；默认回环端口 4322。Playwright 不入库，`PLAYWRIGHT_MODULE` 指向本机已安装的模块；录屏还需要其 FFmpeg，实际路径见 environment.json。

```sh
node --test graybox-mvp/tests/ecology.cjs graybox-mvp/tests/material-model.cjs
GRAYBOX_BASE_URL=http://127.0.0.1:4322 GRAYBOX_EVIDENCE_DIR=graybox-mvp/output/gbg107 GRAYBOX_RECORD=1 node graybox-mvp/tests/reaction-study.cjs
GRAYBOX_BASE_URL=http://127.0.0.1:4322 GRAYBOX_EVIDENCE_DIR=graybox-mvp/output/gbg107-workbench node graybox-mvp/tests/material-lab.cjs
```

执行者自查，不是独立 QA 或作者通过。Chrome headless、桌面与窄视口、CDP 输入不代表实体手机。实际 v1 迁移、正常存档恢复、隔离 seed、两块材料切换已验证；未运行 Safari/Firefox、声音、跨设备理解测试、Godot 新反应迁移、AI/多人/离线世界或部署。WIP 帧间隔仍只是 headless 观察，不是新探索的设备性能承诺。未改部分的旧展厅/来源/尺度/Observer/Spark 测试沿用前轮记录，本轮没有冒称再次运行。

SHA256SUMS 校验此目录内除校验清单自身外的文件；environment.json 同时记录实际被测源码摘要，生成清单后不再修改原始证据。
