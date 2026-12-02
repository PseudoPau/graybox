# GBG-101 / 基线审计

2026-12-02 · 源码审计及运行接续。早期阻塞记录保留；最新运行结论见文末及 [GBG-101 验收记录](GBG-101-RUNTIME-REVIEW.md)。
主线基线 68c69a6631d75ad8e2a3d3d562954c362c45cbd6；开发线起点 aab07feffeaaf4ee42bf78a5c79eff516c0c8f73。
作者已确认世界观收束，可以进入开发；不代表批准引擎、美术或最终范围。

## 可复用矩阵（已直接阅读远端源码）
| 部分 | 证据 | 判断 |
|---|---|---|
| 现有展厅 | graybox-mvp/public/exhibition/app.js：8 章、全文、来源、hash 深链接、localStorage 阅读/相机状态；scene.js：Three.js、OrbitControls、八岛、镜头/观察切换、motionLevels | 保留全文、来源与回到原位的交互契约；不继承展厅平面作为新世界 |
| 连续尺度试航 | graybox-mvp/public/scale-probe/experience.js：Canvas 2D、exponent、yaw、velocity、加速/反向、seek、tour、reader；index.html 包含键鼠/滑杆 | 复用航行控制的思想与原型对照。它不是 Three.js，也不是真实世界模拟；不能把指数缩放当成八种认知层级 |
| 内容 | content/spark/graybox/writings/00-preface.md 至 08-fragments-and-open-claims.md；content/spark.lock.json；展厅 content.json、exhibits.json | 继续固定快照、原文只读与来源；本轮不重写正文 |
| 认知尺度映射 | explorations/2026-11-30/drafts/slices.md（11/24，旧稿）与 GENESIS §8 | 保留八个已确认节点；旧稿明确文章顺序≠空间顺序，机构/制度名称差异与旧稿映射待复核 |
| 服务 | graybox-mvp/server.mjs：Node 静态服务，根跳转展厅，GET/HEAD，/api/content-admin 返回 410 | 独立 spike 可由现有服务访问，不改入口；正式引擎未决定 |
| 测试 | graybox-mvp/tests/exhibition.cjs：八篇全文、相机、返回、存储、WebGL、移动布局及网络错误检查；browser.cjs 需要 Playwright/浏览器；tests/test_spark_sync.py、scripts/sync-spark.py | 旧测试保留并在真实 checkout 中重跑；不可用 mock 代替浏览器验收 |
| 旧方案与 Studio | explorations/README.md 记录各分支；ARCHITECTURE.md 记载 Studio 生产归档边界 | 历史分支不删除；新世界内创生与 Studio 接续另做数据契约 |

## 最大缺口
旧展厅有镜头与阅读状态，试航有尺度与速度，但本次读取的实现中没有独立于观察者、可演化、可追溯的世界状态模型。优先验证这一层，而不是继续添加展厅几何。旧稿的视觉、内容、代码应当分别复用，不做整体搬迁。

## 早期环境的运行证据（历史记录）
- PASS：GitHub 远端读取基线/目录及上述源码；Genesis 原始文件 Git blob 1d8fa4fcf7cb4283b218637f6d771deebad716c1 与远端一致。
- BLOCKED：本地 git ls-remote https://github.com/PseudoPau/graybox.git HEAD 报 Could not resolve host: github.com。未获得完整 checkout；既有展厅、尺度试航、Python 同步测试均 NOT RUN。
- BLOCKED：Chromium 对新 spike 的 file:// 及 127.0.0.1 本地 HTTP 访问均报 ERR_BLOCKED_BY_ADMINISTRATOR；没有浏览器截图或真实渲染验收。
- PASS（新 spike，不是旧工程）：Node v22.16.0 JS 语法与 Node VM mock DOM/Canvas 交互测试；观察者阈值改变不改变物质坐标、世界聚集参数改变坐标、节点直达、透镜切换、时间步进、事件序号、mock localStorage 恢复和重置。真实浏览器 localStorage、画面与手感仍 NOT RUN。
- Godot 未在当前容器发现；未做 UE/Godot 对比、性能或部署测试。不得据此锁定 Web。

## 早期审计的下一步（历史记录）
原型审计可交 REVIEW，运行缺项单独保留。GBG-102 开始 Day 000 体验脚本，GBG-104 提前进行可丢弃观察者 spike；GBG-103 美术对比仍待完成。正式 G2 前要求真实运行证据与作者对体验方向的评审。

## 本地运行接续 / 2026-12-02

运行基线 `864acb1733ae8bc7450cda32332089b06ec8f0ac`，与历史存档 `archive/genesis-slice-001` 起点一致。macOS 15.8.3 / Node 24.15.0 / Python 3.10.1 / Playwright 1.65.1 / Chrome 158.0.8127.89。运行当前 checkout 的服务于 `127.0.0.1:4321`；沙箱内服务 EPERM、Chrome SIGABRT，获得工具执行权限后可运行；默认端口被占用，未停止原进程。

- PASS：Python 同步测试 5/5；`sync-spark.py --check` 固定快照一致。
- PASS：既有 `exhibition.cjs` 9 组（真实 WebGL2、八篇全文与图片、相机/阅读保存、hash、移动布局、无 API/资源错误）。
- PASS：既有 `exhibition-sources.cjs` 7 组（14 份来源、筛选、原图/批注、真实 canvas 点击、动势、移动布局）。
- PASS（观察脚本执行）：`communication.cjs` 到达问题/路线/材料路径，记录 4 张问题卡、4 个 Mission、14 份来源、0 页面异常。脚本内的推荐结论不是作者认可，也不是自动化审美验收。
- PASS：新增 `genesis-runtime.cjs` 9 组真实浏览器检查，覆盖尺度六阶段、输入/阅读/完整播放、Observer 参数隔离、自由选择八个占位节点、步进、事件序号、localStorage、80 条上限与重置。
- FAIL（首轮新增测试夹具，已修）：range `fill()` 已触发 change，测试又派发一次 change，导致实际 14 条而预期 12 条。删除重复派发后复跑通过；失败日志/截图保留于 `attempt-1/`。
- 已知问题 `104-F01`：滑杆保存的最新事件不立即显示；不影响已验证的持久化，但事件可观测性需修。见阈值截图与结果 JSON（storedEvents 非空、displayedHistory 为空）。
- NOT RUN：实体移动设备/Safari/Firefox、帧时/包体性能基准、Godot/UE 同场景、生产部署、AI/多人/离线演化。

复用结论保持：展厅提供全文/来源/相机契约；尺度试航提供连续航行对照；Observer 提供可丢弃的状态隔离实验。三个入口都不是已完成的新世界。真实画面可打开，但真实材料、八个实景与创造闭环仍缺失。

全部命令、截图和校验索引见 [证据目录](evidence/GBG-101-2026-12-02/README.md)。GBG-101 DONE；GBG-104 及 G1 Gate 保持未完成。下一步见 [视觉与技术实验建议](NEXT-EXPERIMENTS.md)。
