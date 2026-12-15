# D090 · Performance regression

**环境**：macOS 15.8.3 / x86_64，Chrome 159 headless，1440×900，`--use-angle=metal --enable-gpu --ignore-gpu-blocklist`；状态渲染器 `ANGLE (Intel, ANGLE Metal Renderer: Intel(R) UHD Graphics 630)`。普通路线 UI 输入，无 debug/seek。

## Full route 0–17.85

脚本 `perf-d090-voyage.cjs`：从 `#begin` 到 17.85，连续采 `requestAnimationFrame` 间隔，丢弃前两个间隔。D089 基线页面由 `655c21c` 源码重建（8034 端口）；D090 是最终候选（8031 端口）。

| 指标 | D089 baseline | D090 final |
|---|---:|---:|
| 间隔数 | 5511 | 5707 |
| 中位数 | 16.7 ms | 16.7 ms |
| p95 | 33.4 ms | 33.4 ms |
| 均值 | 24.716 ms | 23.841 ms |
| 最大 | 249.9 ms | 250.0 ms |

原始值：`evidence/d090/performance/baseline-full.json`、`final-full.json`。两边都没有 pageerror；唯一控制台错误是 favicon 404。全航程中大多数帧为 16.7ms，慢段把 p95 拉到 33.4ms；两边相同。

## T04 segment 13.5–16.4

脚本 `perf-d089-segment.cjs`（与 D089 相同）：在进度 UI 位于 13.5–16.4 时采 rAF 间隔。D090 最后改动落在这一段，所以另测：

| 文件 | 说明 | 间隔数 | 中位数 | p95 |
|---|---|---:|---:|---:|
| `baseline-segment-d089.json` | D089 已交付证据里的 candidate 文件 | 643 | 33.3 ms | 33.4 ms |
| `baseline-segment-rerun.json` | 本次由 655c 页面重建后重测 | 1278 | 16.7 ms | 16.8 ms |
| `final-segment.json` | D090 最终候选 | 1280 | 16.7 ms | 16.8 ms |

**读法**：D089 已交付文件里的 33.3ms 在本轮同一台机器、同一脚本、同一个 655c 重建页面上没有复现（重测为16.7/16.8）；D090 候选与同一轮 D089 基线一致。没有从中推断“D090 加速了”；只据此判断本轮没有回归。该差异更可能来自早先 headless 采样时的运行条件，不应把旧文件当作 D090 的性能基线。本轮没有把 fps 目标当作测量。

## 未测

软件渲染（D089 已记录 SwiftShader 在 T04 低于 5fps）、Safari/iOS、真实 MacBook 屏幕、其他 GPU、长时间挂机/内存、触控板压力。以上只覆盖这台机器的这组硬件会话。
