# GBG-116 / 行进中的层级变迁：实际证据

2026-12-04（Asia/Shanghai）。基线 `afe365c7a5f9866bbd5b253ba226c1cb0b71816c`；运行代码 `5309ec026ce0c3e768321f21de167ceb95dc1c79`。最终源码/脚本检查点 `ab5bb78155751c6d13433f4dfb8f4246b3f5390a` 只修正兼容测试取样，两者 public 运行代码逐文件相同。后续提交归档文档和媒体，不把文档提交当作重新录制。

执行者实测和画面复核，非独立 QA、作者认可或 G1 通过。工作包仍为 REVIEW，详见 [GBG-116](../../GBG-116-CONTINUOUS-RECOGNITION.md)。

## 最终实际结果

| 检查 | 结果 | 原始资料 |
| --- | --- | --- |
| 模型 | 46 PASS：新增认识模型 7 + 既有 39 | [完整 stdout](logs/model-final.log) |
| 新默认连续认识、环境周期、保存与输入 | 10 组 PASS，errors=[]，5,285 采样帧、24 个实际截图 | [完整结果/帧/里程碑](recognition/recognition-result.json)、[实录](recognition/continuous-recognition-and-cycle.webm)、[stdout](logs/journey-final.log) |
| 新默认中的三种对象主线往返 | 8 组 PASS，errors=[]，1,647 帧 | [完整结果](mainline/mainline-result.json)、[实录](mainline/mainline-complete-round-trip.webm)、[stdout](logs/mainline-final.log) |
| 保留 v6 整体框架 | 10 组 PASS，errors=[] | [结果](framework/world-result.json)、[实录](framework/interaction-framework.webm)、[stdout](logs/framework-final.log) |
| v6 / v5 / parts / grid 保留入口 | 4 组 PASS，errors=[] | [结果](compatibility/compatibility-result.json)、[四张截图](compatibility)、[stdout](logs/compatibility-final2.log) |
| 本机默认启动器 | 实际打开最新默认入口，沿用 4322 本机服务 | [stdout](logs/launcher.log) |

共 46 模型 + 32 组浏览器；只计每套最终一次，不累加中途重复 PASS。新默认完整周期由真实未暂停时间走到雨水、夜晚、下一次天亮，不修改时钟或使用 mock。旧菜单精确契约在 `?world=mainline-v6` 上实跑，未把旧版检查当作新默认的自动层级验收。独立三对象 WIP 本轮未另跑全部研究脚本，新默认三对象已完整回归。

## 实录中实际发生的过程

新默认从一份含既有切孔/来源字条的 v6 夹具迁移，保留原键。测试初始相机放在实际外侧来源 m109 的观察线上，随后主要往返只用真实 W/S，不在中途注入相机或点选层级：

1. [远处既有关系](recognition/01-existing-relations-at-distance.png) → [区域边界](recognition/02-region-boundary.png) → [局部邻接](recognition/03-local-neighborhood.png) → [同一对象](recognition/04-source-object.png) → [实际表面](recognition/05-same-surface.png) → [同一表面的性质](recognition/06-material-properties.png)。按 S 反向经过同样层次，回到远处。
2. 暂停且相机原位切换 [时间](recognition/12-time-in-the-same-world.png) / [规则作用](recognition/13-rules-at-the-same-place.png)，不改变世界；随后观察 [真实降雨](recognition/14-real-rain-and-time.png)、[实际规则路径](recognition/15-actual-rule-paths.png)、[夜晚](recognition/17-shared-night.png) 和 [下一轮天亮](recognition/18-next-dawn-persists.png)。
3. [重载](recognition/19-reloaded-source-and-state.png) 保留共同世界、来源字条、对象状态、实际位置和暂停。另检查 [非中心滚轮接触](recognition/20-off-axis-surface-contact.png)、[局部靠近](recognition/20a-neighborhood-approach.png) 与 [返回整体](recognition/20b-return-overall.png)。
4. 390×844 真实 CDP 双指 [接近表面](recognition/21-touch-approach-surface.png) / [反向离开](recognition/22-touch-reverse.png)，改变同一相机与认识层，没有误作用。

主要连续帧采样覆盖完整环境周期，在重载前结束；后续输入/局部检查仍有实际视频和截图，不冒充同一段 5,285 帧。帧 JSON 保存 FOV、相机、真实表面距离、世界状态及认识权重。FOV 固定 58；来源坐标未重排。程序微纹理只是表征，不是真实孔隙或最终材质美术。

三对象另段实录覆盖原边界的厚度/黑暗/内部、原对象切孔及同孔往返、冲击碎片与再连接、来源/片内字条和痕迹返回、离开后继续变化、重载、窄屏触摸、seed 隔离。原三种机制没有被六层认识统一替换。

## 首轮失败与修正保留

[review](review) 保留结果；[logs](logs) 保留所有 stdout，没有覆盖首版失败证据。

- 模型初次 45/46：测试错误预期 6 个聚集区，夹具实际为 11。按真实数据修正断言，不新造聚集区，见 [初次 stdout](logs/model-initial.log)。
- [journey-attempt1](review/journey-attempt1/recognition-result.json) 在 3 组后失败：六层往返已完成，但零位移也进行了坐标往返，引入约 1e-14 的位置漂移。增加真正零位移时跳过转换的保护。保留该次 742 帧、全套截图、[视频](review/journey-attempt1/continuous-recognition-and-cycle.webm) 与 [stdout](logs/journey-attempt1.log)。
- 首版材料近景辨识弱，见 [首版](review/journey-attempt1/06-material-properties.png)。补充同表面多尺度纹理、法线、粗糙度与湿润/损伤映射后重新跑最终实际路线；[独立复核图](review/material-review.png) 使用早先记录视点做视觉检查，不拿它代替路线截图。
- 兼容初次对关闭的 dialog 使用 `isHidden()`，把父级隐藏误当作章节无内容；改为实际打开再检查。之后固定 450ms 采样在启动/GPU 负荷下早于实际渲染，误报 W 无移动。独立实际输入诊断证明旧入口相机能正常移动；最终脚本等渲染及实际速度，再放开按键并比较真实位置。没有直接注入移动结果。[preflight](review/compatibility-preflight/compatibility-result.json)、[complete](review/compatibility-complete/compatibility-result.json)、[final 初次](review/compatibility-final/compatibility-result.json) 均保留 FAIL 原件。
- 其他中途 PASS 只保留结果 JSON / stdout，不重复归档相同媒体，不混入最终总数。未提交中间状态不伪造源码 SHA。

## 环境、复现和边界

[environment.json](environment.json) 记录实际环境、命令和保护引用；带入其 `testEnvironment`，为每套指定新的 `GRAYBOX_EVIDENCE_DIR`。先运行本机启动器，再执行对应 Node 测试。仓库不捆绑外部 Playwright。

[SOURCE-SHA256SUMS](SOURCE-SHA256SUMS) 的 60 个源码/脚本文件已逐字节与 `ab5bb78` 比较；其中 public 文件亦与运行提交 `5309ec0` 比较。[SHA256SUMS](SHA256SUMS) 绑定归档资料。模型最终 stdout 46 通过，四套浏览器 errors=[]；源码及制作文档 diff --check 通过。原始 launcher 日志末尾空行保留。

仅实跑系统 Chrome headless、桌面/窄屏和 CDP 模拟触摸；Safari、实体触屏、声音、GPU 基准、Godot 新几何未运行。组织边界是既有物质的可逆表征，11 个聚集区无跨区邻接，不伪造城市连接、社会制度或文明历史。时代/制度是否需要独立可进入组织为 Q116-01 作者评审点，G1 保持 REVIEW。

未部署、未新增 API 或后台，不改 main、archive、冻结 Genesis、作者原文与历史证据。
