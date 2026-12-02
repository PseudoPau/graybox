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

下一步：在能够运行完整仓库的环境复测真实浏览器；对照相同场景的 Three.js 与游戏引擎，比较材料表现、过渡、状态、部署与迭代成本。