# GBG-111 / 实际验收证据

2026-12-03 · 最终源码 `32faf83a26398b65d156345701d6f68e1ff56943` · 基线 `128a0c3` · 执行者自查。完整来源及可复现命令见 [environment.json](environment.json)，源码摘要见 [source-sha256.json](source-sha256.json)。不是独立 QA 或作者创作认可。

| 检查 | 实际结果 | 证据 |
|---|---|---|
| 模型、旧材料规则及新空间夹具 | 22 / 22 PASS | [日志](model-tests.txt) |
| 真实 W/S 行进、经过/远离、视差、刹停/反向、重载 | 5 / 5 PASS | [结果及 1154 帧](flight/flight-result.json) · [日志](flight-tests.txt) · [完整实录](flight/spatial-passage.webm) |
| 八节点/世界/作用/字条/溯源/保存闭环 | 10 / 10 PASS | [结果](flow/world-result.json) · [日志](flow-tests.txt) · [完整实录](flow/interaction-framework.webm) |
| 双指、焦点、v1/v2→新槽位真实迁移及旧入口 | 5 / 5 PASS | [结果](input/input-result.json) · [日志](input-tests.txt) |
| 昼夜/雨水/物质后果及同空间导航 | 4 / 4 PASS | [结果及 60 帧](continuity/continuity-result.json) · [日志](continuity-tests.txt) · [完整周期实录](continuity/shared-rhythm-and-travel.webm) |

航行使用正常独立浏览器存档，先将世界真实推进到 tick 96 再暂停，以隔离镜头运动和物质演化；没有在录屏中伪造环境时间。其余闭环和完整环境录屏运行实际世界时钟。近景 m029、远景 m073 均为活物质；最近距离约 2.19 世界单位，指定直行段 29 次采样的近/远画面位移均值比约 59.27，最大相邻帧相机位移约 0.280。数值只对应这两个参照和这一段路径，不是通用体验指标或性能基准。

实际关键帧：[出发](flight/01-before-moving.png) · [接近](flight/02-approaching.png) · [经过](flight/03-passing-between-materials.png) · [离开后转向](flight/04-beyond-the-field.png) · [沿路后退](flight/05-reversing.png)。世界、来源、时间、位置逐帧数据保留，不用插画/合成图代替真实截图。

## 未通过与纠正

- [弯曲路线 FAIL](failure/flight-result.json)：1 组通过后，指定段的近/远画面位移对比未达到门槛；保留 [原始日志](failure/bending-route-tests.txt)、[画面](failure/flight-failure.png) 和 [录屏](failure/spatial-passage.webm)。主经过段转向使相机旋转掩盖视差，后改为平稳主航向；最终结果不覆盖此失败。此中间未提交候选没有完整源码树检查点，不能冒称等同最终源码或可严格复原；原始逐帧数据仍可复核。
- [最初夹具错误](failure/invalid-step-fixture.txt)：一次要求推进 96 tick，超出模型的单次上限，浏览器未启动；改为逐 tick 真实演化。
- [无效光学见证记录](failure/invalid-optical-witness.txt)：中间候选曾追踪隐藏/未存活的位置，不能用于证明可见物质的视差；最终脚本先断言两处见证均存活，再记录实际经过与画面位移。该次不计入通过结果。

Chrome headless 1440×960 / 390×844、CDP 双指；实体触屏、Safari/Firefox、声音、原生 GPU 性能和独立访客理解度未验收。引导路径不等于任意视点避障。相关制作边界见 [交付记录](../../GBG-111-SPATIAL-PASSAGE.md)。main / 历史存档 / GENESIS / 作者原文未改，未部署、未调用模型。
