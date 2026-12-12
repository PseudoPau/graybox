# D082-W / DSH 交付报告

角色：空间生产负责人 / 技术美术执行 · 分支 `dsh/d082-space` · 基线 `7ee2d05` · 基础交付 `47b47b8d66cd3d6561d5d641864c4b6767b2646d`；过渡修复 `4536c6eaca59dfdaaa8621266aa66a8a9f080f2b`（文档提交另计）

结论先行：**可运行的 `?variant=d082-space` 已交付**，M01 连续绳索/拱架/拉索、第二内核 M02 风场、水岸共享边界、+6…+4 空间重组和只读信号均已接入真实候选；+3 仍偏空，整体艺术质量未达 Selva 基准，标为「艺术待审」而不是作者验收。SEAM-S02/S04 保持原状并留证，未越界改保护段。

## 1. 状态总表

| 任务ID | 场次ID | 输入基线 | 具体修改 / 文件 | 提交SHA | 运行URL | 证据路径 | 测试结果（设备/视口/参数） | 失败或缺陷 | 对方需要的接口 | 下一步 |
|---|---|---|---|---|---|---|---|---|---|---|
| T01 W0 | S00–S07 | 7ee2d05 | 只读审计；记录 GLB/源文件 hash、相机、对象名、19 尺度、SEAM 原状 | 47b47b8 | `world.html?ui=0` | `baseline/` `mid/` `seams/` `W0-BASELINE.md` | 19/19 加载；0 console/page error；1100×700 59.9 fps | 报告 hash 与实际 GLB hash 不一致；`preview-final.mjs` 默认入口不是 world-review-v2 | — | 以实际 hash `774ed36…` 为基线；不改基线 |
| T09/T10 W1 | S04–S06 | 7ee2d05 | `adapter.js` + 新 `space/`；`variant-d082-space.glb`：连续拱架/拉索/跨谷索，由 morph.js 的 Catmull–Rom→弧长采样→平行传输标架→变半径 sweep 生成；隐藏 `d081_corridor_frames`/`d081_path_arches`/`d081_vessel_ties` | 47b47b8 | `world.html?variant=d082-space` | `ab/*-m01-closeup-*.jpg`, `ab/baseline-5.jpg` vs `variant-5.jpg`, GLB manifest | 拱架 14,580 tris、拉索 6,720、跨谷索 4,534；0 error；A/B 同机位 | 锚固点是从现有构件包围盒测得的近似值，未做结构有限元/真实受拉校核；部分拉索端点埋在陶体内，艺术近看仍需修 | Codex 不需要内部结构，只需读信号 | 作者看图后决定是否保留此组绳构比例 |
| T09/T10 第二内核 | S04–S05 | 7ee2d05 | `space/runtime.js` 的 M02：`windAt` + 障碍排斥 `flow`，驱动 40 云片、140 纸屑/纤维点、26 风流线；同一风场，合并为 3 个 draw call | 47b47b8 | 同上 | `variant/state-6.jpg`, `variant-5.jpg`, 录屏 | 云/点/线各 1 draw；+5 实机 59.9 fps；0 error | 风迹在画面中很淡，主要靠云与纸屑读出来；没有做 M07 | — | 若作者要更明确的「风」，提高风迹不透明度会破坏景观，需人工定夺 |
| T11/T15 W2 | S04–S07 | 7ee2d05 | 地形/台地/崖壁/河床/植被/纸路/远山：`space/terrain.mjs` `structures.mjs` `life.mjs`；共 27 节点 128,422 tris；水与岸从同一水线生成 | 47b47b8 | 同上 | `ab/baseline-*.jpg` vs `variant-*.jpg`；`mid/` | +6/+5/+4 空间层级、崖壁/台地/水岸/聚落同框；19 尺度无 error；保护带逐像素比对 | **+3 仍偏空**；台地读成「层叠鼓形」；色带偏图形化；水面无反射/泡沫；巨陶无口沿细节；没有 M07 侵蚀腔体；未做 LOD | 观测地标/编号由 Codex 定，DSH 只给真实位置 | 下一轮优先 +3 近景群落与巨陶口沿；材质继续深化 |
| T07 W3 | S04–S07 | 7ee2d05 | `window.grayboxSceneSignals?.()`：真实对象方位/距离/强度；光学信号做遮挡检测；只在 2.55≤scale≤6.70 返回；无相机改动 | 47b47b8 | 同上 | `signals.json`, `manifest.json` | +6/+5/+4/+3 均 live；0 error；schema 字段齐全 | 部分信号强度受遮挡乘以 0.15，语义需 Codex 侧确认；距离是 Three.js 单位 | 见 `CODEX-HANDOFF.md` | Codex 接 HUD 后可回传需要新增/删除的 ID |
| T16/T17/T18 W4 | 全轴 | 7ee2d05 | 19 尺度回归、保护区对照、性能、资源、SEAM 原状 | 47b47b8 | 同上 | `protected/`, `performance.json`, `regression/` | 19/19；保护带 −1/−3/−5/−6 diff=0；+9/+8/+7 最大 diff 126/68/86（≤0.26% 像素，AA/浮点）；+2/+1 最大 2；0 error | SEAM-S02/S04 未修；−6…−9 未重构；+6/+5 在并发 GPU 会话下会掉到 30 fps（清场会话 59.9） | — | 作者确认保护段后才允许动 S02/S04 |
| TR | +6↔+7 / +3↔+2 | 47b47b8 | 上边界 6.95→6.70；云幕/纸幕线性 0.44 尺度、峰值 0.985；去掉 5.65/4.55 内部构件剔除 | 4536c6e | 同上 | `transitions/`, `transition-scan.json`, `SEAM-BASELINE-DIAGNOSIS.md` | +6 137 calls/411,525 tris/59.9；+7、+2 幕布为 0；0 error | 幕布是屏幕空间过渡，不是几何缝合；−1.3/−5.5 仍为基线突闪 | 保留 runtime 幕布；不要用它掩盖 S02/S04 | Codex 合并时保留；S02/S04 另议 |
| W5 | — | — | 本报告、RESULTS、CODEX-HANDOFF、视频、复现脚本 | 47b47b8 | 同上 | 本目录 | 全部证据可复现 | 视频因录制开销为 30 fps；不代表实时性能 | — | 交 Codex 整合；不合并 main、不发布 Pages |

## 2. 交付物

- 变体 GLB：`variant-d082-space.glb`，SHA256 `176627a457a380df19b062175eb3e6de52adc512a66459bc120ed63dec46f32b`，23,154,104 bytes。
- 变体 manifest：`d082-manifest.json`，含基线 hash、隐藏节点、27 个新增节点、seed、M01 参数、复现说明。
- 生成：`space/build-variant.mjs`（Node，约 2 s；读取冻结基线，只追加几何；基线字节不变）。
- 运行时：`space/runtime.js`（气候/材质/水波/M02/信号/图层门控）。
- 适配：`adapter.js` 仅增加 `?variant=` 解析、runtime 安装、debug 只读句柄；未改 `world.html`、`passage-v2.js`。
- 采集：`space/tests/capture-d082.cjs`。

## 3. 实测数据

### 3.1 几何/加载

| 项 | 值 |
|---|---|
| 新增节点 | 27 |
| 新增 triangles | 128,422 |
| 新增 vertices | 207,386 |
| 主拱架 | 5 跨，14,580 tris，90 弧长采样 × 7 边，变半径 |
| 巨物拉索 | 4 条，6,720 tris，2 股编织 |
| +6 跨谷索 | 1 条，4,534 tris，3 股编织 + 吊纸 |
| 水面/岸 | 290 / 3,112 tris，同一水线，无法线偏移鳍 |
| 云/纸屑/风迹 | 40 / 140 / 26，各 1 draw call |

### 3.2 性能（1100×700，DPR 1，headless Chrome，ANGLE Metal / Intel UHD 630）

代表会话（无并发 GPU 任务）：

| 尺度 | 基线 calls/tris/fps | 变体 calls/tris/fps |
|---:|---|---|
| +6 | 126 / 308,233 / 59.9 | 137 / 411,525 / 59.9 |
| +5 | 102 / 303,482 / 59.9 | 106 / 393,756 / 59.9 |
| +4 | 56 / 301,179 / 59.9 | 62 / 389,213 / 59.9 |
| +3 | 42 / 293,479 / 59.9 | 50 / 364,457 / 59.9 |

新增几何约 +25% tris，仍在 60 Hz；做法：外景在地尺度用 Lambert 顶点色替代 PBR（水面保留 PBR），并把云/风迹/纸屑各合并为 1 个 draw call。`performance.json` 另存并发会话（Codex 同时运行 headless Chrome 时 +6/+5 掉到 30），原样保留，不掩盖。

### 3.3 保护区与切片外

`protected.json`（1280×800，`setTime(3)` 冻结）：

| 尺度 | MAD | 最大通道差 | 差异像素 | 结论 |
|---:|---:|---:|---:|---|
| +9 | 0.0010 | 220 | 0.01% | 视觉一致（AA/浮点） |
| +8 | 0.0026 | 233 | 0.06% | 视觉一致 |
| +7 | 0.0048 | 114 | 0.24% | 视觉一致（云幕在 +7 为 0） |
| +2 | 0.0517 | 2 | 5.03% | 最大 2/255，可忽略 |
| +1 | 0.0354 | 3 | 3.46% | 最大 3/255，可忽略 |
| 0 | 0 | 0 | 0 | 逐像素一致 |
| −1 | 0 | 0 | 0 | 逐像素一致 |
| −3 | 0 | 0 | 0 | 逐像素一致 |
| −5 | 0 | 0 | 0 | 逐像素一致 |
| −6 | 0 | 0 | 0 | 逐像素一致 |

切片在 `2.55 < scale < 6.70` 生效；`?glb=` 显式覆盖时 runtime 不安装（见 CODEX-HANDOFF）。

### 3.4 信号样例

```json
// +6
{"version":1,"variantId":"d082-space","quality":"live","signals":[
 {"id":"span-threshold","kind":"structure","bearingDeg":0,"distance":1704.9,"strength":0.672},
 {"id":"basin-rim","kind":"landform","bearingDeg":319.64,"distance":4336.5,"strength":0.518}]}
// +4（含光学遮挡后强度）
 {"id":"vessel-aureole","kind":"landmark","bearingDeg":207.14,"distance":873.0,"strength":0.119},
 {"id":"arch-threshold","kind":"structure","bearingDeg":180.0,"distance":959.7,"strength":0.68},
 {"id":"pond-mirror","kind":"water","bearingDeg":341.68,"distance":203.6,"strength":0.907},
 {"id":"ring-observatory","kind":"landmark","bearingDeg":8.74,"distance":519.9,"strength":0.567},
 {"id":"basin-rim","kind":"landform","bearingDeg":207.9,"distance":5998.3,"strength":0.334}
```

完整四档读数见 `signals.json`；字段满足 `interface.schema.json`。

### 3.5 本次针对“跳转/突闪”的修复

| 位置 | 处理 | 证据 |
|---|---|---|
| +6→+7 / +7→+6 | 上边界从 6.95 移到 6.70；云幕线性 0.44 尺度、峰值 0.985；+7 幕布为 0，基线不受污染 | `transitions/variant-boundary-6_7.jpg`、`transition-scan.json` |
| +3→+2 / +2→+3 | 纸幕在线性 2.55±0.22；+2 幕布为 0 | `transitions/variant-boundary-2_55.jpg` |
| +6 内部 | 取消 5.65 的拱架/拉索距离剔除与 4.55 的接近段剔除，消除构件跳变 | `ab/variant-6.jpg`（现在包含拱架），性能 +6 59.9 fps |
| −1.3 / −5.5 等 | **不是 DSH 变体引入**；基线与变体 MAD 完全相同；未用全场 fade 掩盖 S04 | `SEAM-BASELINE-DIAGNOSIS.md` |

## 4. 失败 / 未做 / 不声称

- **+3 仍偏空**：纸路、水、低岸、草石有了，但缺少 S07 要求的「内部生长构架与群落」密度；这是本批最弱的一段。
- **台地与崖壁**：垂直分层和坡脚堆积成立，但整体仍偏「层叠鼓形/色带图形化」，未达到 Selva 的自然复杂度。
- **水面**：共享水线消除了岸鳍，但没有反射探针、泡沫、湿边渐变；近看是平色。
- **巨陶**：仍是 D081 的光滑体量，本批没有成功加上口沿/圈足（尝试过的环带在透视下读成把手，已回退）。
- **M02**：风场真实驱动云、纸屑、风迹，但风迹太淡，视觉上主要靠云；未做 M07 侵蚀/SDF。
- **SEAM-S02 / SEAM-S04**：原状保留，未修；按任务书需作者确认后才能动保护段。
- **−6…−9**：未重构，仍沿用旧块面。
- **未做 LOD/instancing 深度优化**；未做 Blender 离线重烘焙；未做移动端/真实设备测试。
- **22 场完整手册**：本批只声称 S00–S06 首批 + S07 边界；不声称 22 场完成。
- **切片边界改为云幕/纸幕过渡**：D082 图层在 `scale≈6.70`（+6→+7 之间）与 `scale≈2.55`（+3→+2 之间）切换；切换瞬间用云幕/纸幕（线性 0.44 尺度，峰值 0.985）覆盖，+7 与 +2 本身幕布为 0、仍与基线一致。幕布是过渡处理，不是几何缝合；+7/+2 的基线内容没有重做。
- **+6 的距离剔除已去掉**：原先 +6 隐藏拱架/拉索（5.65）和 +4/+5 隐藏接近段（4.55），会产生内部构件跳变；现在整段保留，+6 为 137 calls / 411,525 tris，仍 59.9 fps。
- **−5…−3 与黑方块的突闪没有修**：实测基线与变体逐帧完全相同（−1.3→−1.4 MAD 361.69、−5.5→−5.6 MAD 94.55），属于原 D032/SEAM-S02/S04；详见 `SEAM-BASELINE-DIAGNOSIS.md`。

## 5. 文件所有权与回滚

- 只改 `world-review-v2/adapter.js` 与新增 `world-review-v2/space/`；`world.html`、`passage-v2.js`、`story/`、`hud/`、`production-recollection/`、原行星、黑方块、−1…−5 未改。
- 基线资产字节未改；变体独立文件。回滚：不加载 `?variant=d082-space` 即回到 `graybox-v2-patch.glb` 基线。
- 隐藏原 D081 构件通过 runtime 图层完成，不改 GLB 基线节点；`?glb=` 可随时对照。
- 未 force push、未 merge main、未发布 Pages、未改作者手册。
- **推送未完成**：2026-12-12 夜 GitHub HTTPS 连接超时/SSL_ERROR_SYSCALL，SSH 无可用公钥；分支与全部提交在本地工作树 `/Users/zhwei/Documents/dev/graybox-d082-dsh`，Codex 可直接读取或待网络恢复后 `git push -u origin dsh/d082-space`。详见 `PUSH-STATUS.md`。

## 6. 交给 Codex

见 `CODEX-HANDOFF.md`：query 优先级、6 个信号 ID、方位/距离/遮挡规则、调用频率、对象名、已知边界。整合 URL 建议：
`world.html?variant=d082-space&experience=d082`（两个开关同时开为完整切片；只开 Codex 开关仍是基线空间）。
