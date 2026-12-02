# GBG-104 / Observer Lab 001

可丢弃的 Web 技术实验；不属于正式游戏功能，不锁定引擎。
路径：graybox-mvp/public/genesis-probe/index.html
运行：从仓库根执行 node graybox-mvp/server.mjs，再打开 http://127.0.0.1:4320/genesis-probe/index.html。
Git blob c170490bd187f1439e5bfbadd9204e7465db229c；本地 SHA256 b560e88caa444e3a8d1e967ff7091a2e4e3beaa2f7edb54c7a535c599820eade。

实验：同一组 120 个程序化点，世界参数改变位置，观察者阈值改变可见集合，透镜切换改变绘制方式。8 个节点可直达，但目前仅改变导航标签；没有 8 个实景、连续跃迁、真实材料、AI、共同世界或自主流逝。时间仅手动 +1，事件仅记录已完成控件操作，本地最多保留 80 项；重置会清空试验。没有真实历史账本的保证。

测试：
- Node --check：PASS。
- Node VM mock DOM/Canvas/localStorage：PASS，验证世界/观察者隔离、跳转、透镜、步进、事件 5 条、恢复与重置。
- Chromium / file 和本地 HTTP：BLOCKED（ERR_BLOCKED_BY_ADMINISTRATOR）。没有实际页面截图。测试只说明脚本逻辑可执行，不能替代浏览器验证。
- 用 git hash-object 核对上传前文件与远端 blob，一致。

以上为最初容器环境的记录。2026-12-02 本地接续：真实 Chrome 浏览器验收已完成，参数隔离、8 个占位节点直达、手动步进、事件序号、localStorage 重载/重置与 80 条事件上限均通过。参见 [GBG-101 运行验收](GBG-101-RUNTIME-REVIEW.md) 和 [实际截图/日志](evidence/GBG-101-2026-12-02/README.md)。

已知缺陷 `104-F01`：滑杆 onchange 保存事件，但未 refresh 事件栏，下一次交互/重载才显示；本轮仅登记，不改实验源码。引擎对比、真实材料和自主演化仍未实现，GBG-104 保持 IN_PROGRESS。

下一步：修复事件栏即时反馈；按 [同场景对照建议](NEXT-EXPERIMENTS.md) 比较 Three.js 与游戏引擎的材料、过渡、状态、构建和维护成本。

2026-12-02 后续接续：`104-F01` 已修，滑杆 change 后立即 refresh；真实浏览器验证一次提交一条且立即显示。最上方 blob/摘要是最初实验文件的历史来源，修复后的文件自然不再具有该 blob。Godot/Web 对照实测及最新边界见 [ENGINE-COMPARISON](ENGINE-COMPARISON.md)；GBG-104 交 REVIEW，不等于完成引擎选择。
