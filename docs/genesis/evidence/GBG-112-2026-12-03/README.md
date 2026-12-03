# GBG-112 · 手势与尺度穿越实测

2026-12-03，主体源码提交 `e6899e4a33868d1abecc7c77cbdf1b87c0c2e87e`，书签路径补修 `60bc01b889088e02310664fec3a28a7051c9de2d`，基线 `5e3f9e0a892970ecfab89ff91fd03190c277514a`。本包是执行者在真实 Chrome 上的自查，非独立 QA、作者验收、最终视觉或性能结论。G1 / GBG-112 保持 REVIEW。

| 检查 | 真实结果 | 证据 |
| --- | --- | --- |
| 导航、世界、生态、材料模型 | 23 项 PASS | [模型日志](logs/model.log) |
| 滚轮/捏合/W-S、两级构成、作用/字条/返回/重载 | 8 组 PASS；615 帧含 0/1/2 级，FOV 全为 58°，根坐标全不变 | [结果及逐帧数据](scale/scale-result.json)、[日志](logs/scale.log) |
| 自由方向与反向行进 | 3 组 PASS；原地转向后按新方向行进，无轨道回转 | [结果](free/flight-result.json)、[截图](free/free-direction.png)、[日志](logs/free.log) |
| 八节点、观察/作用/留下、跨节点回返与窄屏 | 10 组 PASS | [结果](flow/world-result.json)、[日志](logs/flow.log) |
| 真实双指、焦点、v1/v2/v3 实际存档迁移 | 6 组 PASS；旧槽字节保留，v3 实际视点保留到 v4 | [结果](input/input-result.json)、[日志](logs/input.log) |
| 共同环境完整周期及节点间连续移动 | 4 组 PASS；163 个行进帧，最大相邻采样位移约 0.1981 世界单位 | [结果](continuity/continuity-result.json)、[日志](logs/continuity.log) |
| 非中心局部书签、节点离开与 Back | 1 组 PASS；`[0,9]` 路径、相机位置与世界准确恢复 | [结果](bookmark/bookmark-result.json)、[实录](bookmark/local-bookmark.webm)、[日志](logs/bookmark.log) |

合计 23 项模型检查、32 组不同的浏览器检查；所有最终结果中的错误列表为空。主体六套结果对应 e6899e4；补修只改变 Back 的来源帧传递，专项书签及受影响的 [整体 10 组重跑](flow-bookmark-fix/world-result.json) 对应 60bc01b，不重复计数，也不宣称未受影响的整套录屏在补修后重录。尺度帧采样含主动节点跳转与字条返回，不用整体位移阈值代替尺度正确性：由实际深度、来源、视点、世界不变和坐标不变分别断言。环境记录确实经过雨水浸润、干燥、日落、夜晚及次日天亮；没有手动推进世界时钟来冒充运行。

## 实际观看

- [滚轮穿越、局部作用、字条、退回、跨节点追溯及重载录屏](scale/gesture-scale-and-source.webm)
- [Chrome CDP 双指张开/捏合实录](scale/touch-scale.webm)（留下模式下导航不变成误写）
- [共同节律与连续穿行完整录屏](continuity/shared-rhythm-and-travel.webm)
- 截图：[整体](scale/01-macro.png)、[表面](scale/02-surface.png)、[材料](scale/03-material.png)、[局部字条](scale/04-local-note.png)、[反向退回](scale/05-return-by-gesture.png)、[追溯回局部](scale/06-return-to-local-source.png)、[重载](scale/07-reloaded-local-scale.png)、[W/S 进入](scale/08-keyboard-material.png)、[双指进入](scale/08-real-pinch-material.png)。

视频与截图来自真实浏览器渲染；未绘制效果图、未改录屏画面。两级、每级 17 个几何部件是当前可逆构成草模，仍共用原物质状态，不能读作独立微观生态、无限递归或美术定稿。八认知节点也不是八个已完成场景。

## 失败保留

- [环境首轮 FAIL](failures/continuity-attempt1/continuity-result.json)、[原日志](failures/continuity-attempt1.log)、[失败截图](failures/continuity-attempt1/continuity-failure.png)、[原录屏](failures/continuity-attempt1/shared-rhythm-and-travel.webm)：39 个行进采样帧最大相邻位移约 3.1524。物质坐标未变、没有页面错误；墙钟动画在稀疏帧下追赶进度。已将节点跳转与书签返回改为每帧最多推进 50ms，再通过最终同阈值检查。高负载会延长动画，没有放宽断言或把失败文件覆盖为 PASS。
- [模型首轮日志](failures/model-attempt1.log)：确定性移动计算出现 `-10.000000000000298`，精确数组等号误报；测试改为 `1e-8` 数值容差，产品计算未因此更改，最终 23 项 PASS。
- [局部书签首轮 FAIL](failures/bookmark-attempt1/bookmark-result.json)、[原日志](failures/bookmark-attempt1.log)、[原录屏](failures/bookmark-attempt1/local-bookmark.webm)：真实节点离开后 Back 恢复相机坐标但漏传来源帧，局部路径从 `[0,9]` 变为 `[0,0]`。补修仅传回保存的 camera.frame；同测试原断言及整体 10 组随后通过。该失败运行在主体 e6899e4 加新检查的工作树上。

首轮是修复前的工作树实测，没有伪称其对应最终源码提交。主体源码与测试摘要见 [SOURCE-SHA256SUMS](SOURCE-SHA256SUMS)，补修后的摘要见 [SOURCE-FOLLOWUP-SHA256SUMS](SOURCE-FOLLOWUP-SHA256SUMS)，媒体与本包校验见 [SHA256SUMS](SHA256SUMS)。历史 GBG-101 至 111 证据未覆盖。

## 复现

在仓库根执行 `node scripts/preview-genesis.mjs`，本机入口为 <http://127.0.0.1:4322/genesis-world/index.html>；已有服务会复用。使用滚轮/触控板/双指接近或后退，拖动转向，W/S 沿当前视向继续；显式 `?seed=20261203` 隔离正常存档。测试命令、环境变量、浏览器及视口见 [environment.json](environment.json)，运行浏览器检查前设置其中的环境变量。Playwright 与 Chrome 使用本机安装，未新增 npm 依赖。

仅测试 Chrome headless 桌面与窄视口及 CDP 触摸事件。实体触屏、Safari、声音与原生 GPU 性能未验收。没有部署、没有模型 API 或备用 API；main、archive 与 Genesis 原文不改动。
