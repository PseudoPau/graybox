# GBG-101 / 实际运行证据

2026-12-02 · Asia/Shanghai。本地真实 headless Chrome 输出，基线 `864acb1733ae8bc7450cda32332089b06ec8f0ac`。完整范围、命令、风险见 [交付记录](../../GBG-101-RUNTIME-REVIEW.md)。

## 代表性截图

| 入口 | 桌面 | 阅读/变化 | 窄视口 |
|---|---|---|---|
| 旧展厅 | [首屏](exhibition-entrance.png)、[平面](exhibition-plan.png) | [完整阅读](exhibition-reading.png)、[来源](exhibition-source-detail.png) | [展厅](exhibition-mobile.png)、[阅读](exhibition-mobile-reading.png)、[来源](exhibition-source-mobile-detail.png) |
| 尺度试航 | [整体](scale-object.png)、[组成](scale-unit.png)、[外部关系](scale-outside.png) | [阅读](scale-reader.png) | [场景](scale-mobile.png)、[阅读](scale-mobile-reader.png) |
| Observer Lab | [初态](observer-initial.png) | [阈值](observer-threshold.png)、[聚集](observer-world.png)、[透镜](observer-lens.png) | [纵向完整页面](observer-mobile.png) |

![旧展厅真实首屏](exhibition-entrance.png)

![尺度试航真实组成阶段](scale-unit.png)

![Observer 阈值 65：可见 42，事件栏显示滞后](observer-threshold.png)

## 机器结果与原始日志

- [环境/命令/退出码](environment.json)、[SHA256 清单](SHA256SUMS)。校验：在此目录执行 `shasum -a 256 -c SHA256SUMS`。
- [Spark 5 测试日志](spark-sync-tests.log)、[快照检查](spark-snapshot-check.log)、[语法检查](syntax-check.log)。
- 展厅：[结果 JSON](exhibition-test-result.json)、[完整日志](exhibition.log)。
- 来源：[结果 JSON](exhibition-sources-test-result.json)、[完整日志](exhibition-sources.log)。
- Communication：[观察 JSON](communication-test-result.json)、[日志](communication.log)；脚本内文字推荐不等于作者决定。
- 尺度/Observer：[最终结果 JSON](genesis-runtime-result.json)、[日志](genesis-runtime.log)。9 组 PASS；`observations.threshold` 留存事件栏滞后的状态证据。
- [首轮 FAIL JSON](attempt-1/genesis-runtime-result.json)、[原始日志](attempt-1/genesis-runtime.log)、[失败截图](attempt-1/probe-failure.png)。测试重复派发 change，修正测试后复跑；业务源码未改。

截图中的比例是桌面 1440×960 或窄视口 390×844（fullPage 可能更高）。窄视口不是实体手机；没有 Safari/Firefox、实际 GPU 性能、Godot/UE 或线上发布验收。原始浏览器结果使用 UTC ISO 时间，交付日期按 Asia/Shanghai。`output/` 是旧脚本的临时输出，本目录是本轮保留的副本；后续复跑请使用新目录。
