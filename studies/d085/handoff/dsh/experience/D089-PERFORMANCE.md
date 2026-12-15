# D089 · 13.5–16.4 帧时间对照

**同机同设置**：macOS 15.8.3 / x86_64，Playwright Chrome 159 headless，1440×900，`--use-angle=metal --enable-gpu --ignore-gpu-blocklist`；状态渲染器 `ANGLE (Intel, ANGLE Metal Renderer: Intel(R) UHD Graphics 630)`。脚本 `perf-d089-segment.cjs`：普通 1× 路线，无 debug、无 seek；在进度 UI 位于 13.5–16.4 时收集 `requestAnimationFrame` 间隔，到 16.4 即停止。D088 基线用 D088 工作树的 `LivingArchive.html`（8033 端口），D089 用最终双文件构建（8031 端口）。

| 指标 | D088 baseline | D089 candidate | 差值 |
|---|---:|---:|---:|
| 采样间隔数 | 643 | 643 | 0 |
| 中位数 | 33.300 ms | 33.300 ms | 0 |
| p95 | 33.400 ms | 33.400 ms | 0 |
| 均值 | 33.487 ms | 33.488 ms | +0.001 ms |
| 最大 | 133.3 ms | 133.4 ms | +0.1 ms |

原始值：`evidence/d089/performance/baseline.json`、`final.json`。实际起点/终点：baseline 13.501→16.402，candidate 13.501→16.402；两侧控制台都只有 favicon 404。

**读法**：这是本次同条件对照，不是 fps 目标。普通路线在 headless 下以约 33.3 ms 的间隔采样，两侧完全一致；该轮 D088 固定位置测量（`seek` 后 1.5 s）曾报告 13.6–15.8 约 16.7 ms，方法不同，不能混作绝对性能承诺。若把它当作回归证据，D089 的缝口/纤维没有让这组 13.5–16.4 采样变慢；没有保留更重实现的理由。

**未测**：软件渲染（D088 的 SwiftShader 在 T04 已 <5 fps）、Safari/iOS、真实 MacBook 屏幕、其他 GPU、长时挂机/内存和触控板压力。以上只覆盖这台机器的这组硬件会话。
