# GBG-115 / 同一世界中的进入、留下与找回：实际证据

2026-12-03 · 基线 `8720387aad9223665a0d17872395166f599e36cf`。
最终源码与验收脚本：`4e86441b23de4e320553f9bb6a1e2818e912713a`。
执行者自查和画面复核，非独立 QA、作者体验认可或 G1/G2 通过。

## 已执行结果

| 检查 | 实际结果 | 原始资料 |
| --- | --- | --- |
| 模型 | 39 PASS（115 新增 8 + 既有 31） | [完整 stdout](logs/model-final.log) |
| 新默认主线完整往返 | 8 组 PASS，页面/资源 errors=[]，1,872 采样帧 | [结果与全部帧](mainline/mainline-result.json)、[实录](mainline/mainline-complete-round-trip.webm)、[stdout](logs/mainline-final.log) |
| 既有整体框架回归 | 10 组 PASS，errors=[] | [结果](framework/world-result.json)、[实录](framework/interaction-framework.webm)、[stdout](logs/framework-final.log) |
| 昼夜/雨水/航行完整周期 | 4 组 PASS，errors=[] | [结果](rhythm/continuity-result.json)、[实录](rhythm/shared-rhythm-and-travel.webm)、[stdout](logs/continuity-final.log) |
| 保留入口 | legacy v5 / parts / grid 共 3 组 PASS，errors=[] | [结果](compatibility/compatibility-result.json)、[stdout](logs/compatibility-final.log)、三张实际截图 |
| 独立研究集成回归 | 6 组 PASS，errors=[]，完整共同周期到下一轮天亮 | [结果](research-regression/integration-result.json)、[实录](research-regression/shared-studies-touch-and-cycle.webm)、[stdout](logs/entry-final.log) |
| 默认一键预览 | 实际打开 localhost 主线，使用既有 4322 服务 | [stdout](logs/launcher.log) |

合计 39 模型 + 31 组浏览器。各套只计最终运行一次，不将首轮/中途的重复 PASS 累加。完整周期是真实可见且未暂停时间，不使用快进、修改时钟或 mock。所有最终资料对应上述源码，制作文档/媒体归档在后续提交加入；未把文档提交当作重新录制。

## 主线实际做了什么

主线实录从 v5 的世界与一张真实来源字条迁移开始，进入同一场域中的三个代理，按真实 UI 操作：
1. 自主前往原 m000 的外侧，W 穿过外侧/有厚度黑暗/内部；点实际连接点发信号，在内部留下字条，再实际 S 回到外部。
2. 前往原 m012，普通滚轮被实体表面阻挡；点击切孔，W/S 通过同一个孔往返。切孔记录同时进入原世界事件和基底 scar，原孔没有随离开消失。
3. 从另一对象的主线痕迹打开原内部字条，返回真实内部位置。原世界 tick 不倒退。
4. 前往原 m024，先在完整表面留字条，再实际 W 冲击；片号和片内偏移保留。退回看碎片，点选两片留下弹性连接，再将另一字条附在某片上。
5. 离开后碎片继续运动；再次从痕迹找回该片。暂停/重载保留整份世界、孔洞/碎片/连接、字条与实际视点。
6. 实际 390×844 Chrome CDP 双指移动同一相机；在暂停的作用模式不误切孔/连接。seed 评审页面不覆盖正常 v6；v5 与独立研究原字节保持。

帧中始终 FOV=58，包含 boundary 的 outside/dark/inside、aperture 的 outside/opening/inside 和 fracture 的 outside/inside。最大相邻相机世界位移约 0.65429（包含显式跨对象主动导航）；具体帧/时刻保留，不把这个数当作性能或审美定论。主线最初仍六按钮且没有滑条，认知八节点保留；三处对象导航在原有“去哪里”内，未新增常驻参数面板。

## 可直接查看的真实关键帧

- [同场域的边界外侧](mainline/02-boundary-in-original-field.png) → [有厚度黑暗](mainline/03-thick-dark-boundary.png) → [内部不同组织](mainline/04-interior-in-same-scene.png)。
- [实体阻挡](mainline/08-ordinary-advance-blocked.png) → [真实开口](mainline/09-real-opening-in-mainline.png) → [穿过同一个孔](mainline/10-through-own-opening.png)。
- [回到内部字条](mainline/11-return-to-interior-note.png)、[真实冲击后](mainline/13-real-impact-fragments.png)、[碎片新连接](mainline/14-connected-fragments.png)、[找回运动中的片](mainline/15-refind-moving-piece.png)。
- [重载后的同一主线](mainline/16-restored-mainline.png)、[实际窄屏双指](mainline/17-narrow-touch-navigation.png)。

## 首轮失败、复核与修正

原资料在 [review](review) 和 logs，未覆盖或删改。三次未提交中间状态不伪造源码 SHA。
- [主线 attempt1](review/mainline-attempt1/mainline-result.json)：1 组后 FAIL。测试从认知层 5 前往另一对象仍为 5，等待数值不够，镜头还未到达就读取 activePassage。增加只读 navigating 观测并等待实际导航结束。不是以直接注入相机替代 UI。
- [主线 attempt2](review/mainline-attempt2/mainline-result.json)：7 组后 FAIL，实际机制均已走完。字节比较在离页前采样，而离页保存会更新相机。改为 outgoing pagehide 完成后读取正常槽，再验证 seed 页不写。原失败 stdout 含完整断言，未裁剪，日志较长。
- [整体 attempt1](review/framework-attempt1/world-result.json)：认知标题“表面”被邻近对象名覆盖，真实 UI 契约缺陷。改为节点标题保留，局部名放副标题，最终 10 组重新通过。
- 画面复核发现内部出现旧源对象的盒形选择框，已对代理关闭。代码复核补上：单次手势只做一次离散作用、局部单位缺省不产生 NaN 近裁剪、完整表面的字条在破碎后绑定原片、存档作用 payload 验证及原入口回退。均随最终模型/主线/兼容复跑；不称作独立 QA。

## 环境、复现与边界

[environment.json](environment.json) 含实际 Node/Chrome/Playwright/macOS 版本、视口、命令、环境变量、源提交与保护引用。[SOURCE-SHA256SUMS](SOURCE-SHA256SUMS) 对源码依赖和测试脚本逐一绑定；[SHA256SUMS](SHA256SUMS) 校验此包资料。模型直接用 node --test；浏览器需已安装 Playwright/系统 Chrome，并将 environment 的变量带入对应命令，GRAYBOX_EVIDENCE_DIR 指定新的目录。仓库不捆绑 Playwright。

仅真实 Chrome headless 桌面与窄视口/模拟双指；Safari、实体触屏、声音、GPU 基准、Godot 新几何、共享/离线演化未运行。旧展厅/Observer/尺度原入口业务代码未改，本轮不重复宣称其历史测试为新结果。原独立研究的有限平面开口、有界固定朝向碎片/弹簧限制仍在。源基底健康/痕迹连接是明确的有限试验，不是完整物质交换、真实应力或通用生态；具体见 [工作包](../../GBG-115-MAINLINE-PASSAGES.md)。

默认 `preview-genesis.command` / `node scripts/preview-genesis.mjs` 仅打开本机主线。main、archive/genesis-slice-001、冻结 GENESIS、作者原文与旧证据不改；未部署或新增 API，G1 保持 REVIEW。

源码/制作文档 diff --check 通过；完整差异检查仅提示原始 launcher stdout 末尾空行。保留原始字节与校验，不为消除提示裁剪实录日志。
