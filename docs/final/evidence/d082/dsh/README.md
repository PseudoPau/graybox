# D082-W / DSH 空间交付证据索引

分支 `dsh/d082-space` · 基线 `7ee2d05` · 候选 `world-review-v2/world.html?variant=d082-space`
证据生成：2026-12-12，Chrome headless / ANGLE Metal / Intel UHD 630，1100×700 与 1280×800。

## 怎么读

1. 先看 `DELIVERY.md`：任务 ID、状态、失败项与下一步。
2. `W0-BASELINE.md`：基线冻结、资产 hash、相机表、对象级缺陷。
3. `ab/`：+6/+5/+4/+3 同机位 A/B（`baseline-*.jpg` vs `variant-*.jpg`）；`*-m01-closeup-*.jpg` 为 M01 近景裁剪；`*-water-plus4.jpg` 为水岸近景。
4. `baseline/`、`variant/`：19 尺度静帧（`state-m1` 表示 −1，其余用 `m` 代负号）。
5. `seams/`：SEAM-S02（0→−1）与 SEAM-S04（−5→−6）细条。
6. `mid/`：+7→+3 每 0.25 尺度中间帧。
7. `signals.json`：`window.grayboxSceneSignals()` 在 +6/+5/+4/+3 的真实读数。
8. `performance.json`：清场会话与并发会话两组数据；代表值是清场会话。
9. `protected/`：+9/+8/+7/+2/+1/0/−1/−3/−5/−6 与基线的逐像素 diff（`diff-*.png` 为放大差异）。
10. `regression/trip-plus6-to-plus3.webm`：真实 W/S 连续航行（键鼠输入，非逐帧 setPosition）。
11. `transitions/`：+6↔+7 云幕、+3↔+2 纸幕的逐帧证据与 `transition-scan.json`；同一目录记录基线与变体在保护段的逐帧差值。
12. `SEAM-BASELINE-DIAGNOSIS.md`：−1.3 / −5.5 等突闪为何是基线、而非 DSH 变体。
13. `manifest.json`：全部 hash、状态、A/B 数值、性能、保护区 diff、控制台错误。
14. `CODEX-HANDOFF.md`：给整合者的接口、对象 ID、query 优先级。

## 产物

- 变体 GLB：`graybox-mvp/public/final/studies/world-review-v2/variant-d082-space.glb`
  SHA256 `176627a457a380df19b062175eb3e6de52adc512a66459bc120ed63dec46f32b`（23,154,104 bytes）
- 变体 manifest：同目录 `d082-manifest.json`（27 个新增节点、128,422 tris、seed/参数/隐藏节点）
- 生成脚本：同目录 `space/build-variant.mjs`、`space/{glb,glb-node,terrain,structures,life}.mjs`
- 运行时：`space/runtime.js`、`adapter.js`（仅 DSH 所有权范围内改动）
- 采集脚本：`space/tests/capture-d082.cjs`

## 快速复现

```sh
cd /Users/zhwei/Documents/dev/graybox-d082-dsh
GRAYBOX_FINAL_PORT=4372 node scripts/preview-final.mjs
PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
  node graybox-mvp/public/final/studies/world-review-v2/space/tests/capture-d082.cjs
```

## 状态一句话

+6…+4 的空间关系、M01 连续绳索、水岸共享边界与只读信号已技术通过；+6↔+7 / +3↔+2 已改为云幕/纸幕过渡，+6 内部构件剔除已去掉。+3 仍偏空，整体材质/艺术质量未达 Selva 基准；−5…−3 与黑方块的突闪是基线 SEAM，不是本变体，见 `SEAM-BASELINE-DIAGNOSIS.md`。按任务书标为「艺术待审」，不是作者验收。
