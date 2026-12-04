# GBG-117 / 连贯视觉与直接趣味：实际证据

2026-12-04（Asia/Shanghai）· 基线 `a6c4075983fe2dbacbfc486611807e0d14242b75`。
运行源码 `9f8356a3b2a25e27f54201fc99d59e71df0db48c`；最终源码/启动器检查点 `2c541d1f6e4f238eb37f7a0a47527398f379f204`，后者只改启动相关文件，public 运行代码逐字节相同。后续提交只归档制作记录/媒体。

作者用 Powers of Ten 的连贯视觉、Sandspiel 的简单趣味校准目标。这里是一次有限实物验证；执行者自查与画面复核，非独立 QA、作者审美认可或 G1 通过。[工作包及下一步](../../GBG-117-CONTINUITY-PLAY.md)。

## 最终结果

| 检查 | 实际结果 | 原始资料 |
| --- | --- | --- |
| 既有模型 | 46 PASS，无新增物理模型验收声明 | [stdout](logs/model-final.log) |
| 独立连续/直接作用样片 | 8 组 PASS，errors=[]，1,359 连续采样帧、16 张实际截图 | [结果/帧/里程碑](study/continuity-result.json)、[完整实录](study/continuous-source-and-play.webm)、[stdout](logs/final.log) |
| 原默认三对象主线 | 8 组 PASS，errors=[]，1,175 帧 | [结果](mainline/mainline-result.json)、[实录](mainline/mainline-complete-round-trip.webm)、[stdout](logs/mainline.log) |
| 原默认连续认识/完整环境周期 | 10 组 PASS，errors=[]，1,578 帧、24 张实际截图 | [结果](default-recognition/recognition-result.json)、[实录](default-recognition/continuous-recognition-and-cycle.webm)、[stdout](logs/recognition.log) |
| v6 / v5 / parts / grid 历史入口 | 4 组 PASS，errors=[] | [结果](compatibility/compatibility-result.json)、[四张截图](compatibility)、[stdout](logs/compatibility.log) |
| 新本机启动器 | 实际打开 ?study=continuous，沿用已有 4322 服务 | [stdout](logs/launcher.log) |

共 46 模型 + 30 组浏览器，新增样片 8 组包含在其中。每套只计最终一次，不加中途重复 PASS。没有本轮新跑旧展厅/Observer/Spark/Godot 或保留 v6 整体框架的验收声明；那些历史结果以各自旧证据为准。

## 实际连续路线与作用

初始夹具是含原来源字条和三对象状态的 v7 世界，暂停。样片先完整复制它；相机首次定向原来源的实际表面，随后主要连续段只用真实 S/W，不打开层级菜单或中途注入相机：

- [来源初见](study/01-same-source-first-view.png) → 后退看 [同一来源在场域中](study/02-source-in-the-field.png)。
- 再前进到 [同一对象](study/03-same-object.png) → [自己的表面](study/04-own-surface.png) → [原处颗粒](study/05-grains-in-place.png) → [颗粒近处](study/06-between-grains.png)。
- 原路后退到 [表面](study/07-reverse-surface.png) → [对象](study/08-reverse-object.png) → [场域](study/09-reverse-field.png)。

表面距离约 37.23809 → 0.00630833，约 5,900 倍有限距离范围；相邻记录最大相机位移约 1.49106（发生在远处）。帧中 FOV=58、根物质坐标/细部父变换不变，四个颗粒的变换样本不变，暂停世界未被导航写入。13,000 颗粒生成一次，源代码没有按距离重排它们；帧样本不冒充对每个颗粒逐帧穷举。45 个实际几何探针比较空间哈希与全颗粒求交，包含有限长度射线，断言通过。没有 GPU/FPS 基准结论。

作用段继续用真实 UI，播放真实时间，不快进时钟：

1. 暂停时播撒不产生事件。继续世界后直接播撒，等待后 [干种失败](study/10-dry-seed-failed.png)，记录真实 seed-failed。
2. 切到浸润，按住材料实际改变 root wet / 相邻湿度，看到 [原处水分](study/11-water-on-the-same-source.png)。再次播撒，出现 [触点处的种子](study/12-a-seed-at-the-touch.png)，真实等待后 [原处发芽](study/13-germinated-at-the-source.png)。原规则的 wet / seed / germinate 事件存在。
3. 退回 [外侧看自己的改变](study/14-own-change-from-outside.png)，世界不倒退。暂停和 [重载](study/15-reload-keeps-own-change.png) 保留真实世界、字条、细部作用地址和位置。v7/独立研究原键逐字节不变。
4. [390px 实际 CDP 双指](study/16-narrow-two-finger-travel.png) 双向改变同一相机，没有暂停时的误作用或横向溢出。显式 seed 评审不写正常样片槽。
5. 独立准备的“m109 已松脱”存档实际验证另选既有活基底，不复活 m109，视点仍有效；不是在主路线中改变世界或相机。

四个初始控件来自无历史返回栈的夹具；若从真实存档继承返回栈，还会有“返回上次位置”。水滴/枝叶是原 wet/growth 的可读表征，作用仍以基底为单位；不是独立水流、颗粒生态、根系/刚体或最终材料美术。有限细部接触不会无限递归，也没有完成八个认知层的正式内容。

## 原始失败和首版复核

[review](review) 与 [logs](logs) 保留原始资料，未覆盖失败或把首版 PASS 当最终录制。

- [attempt1 启动日志](logs/attempt1.log)：录屏运行库路径未带入，浏览器建页前停止；没有产品验收结果或可伪造的截图。使用本机既有 PLAYWRIGHT_BROWSERS_PATH 后重跑，未新装依赖。
- [夹具 attempt2](review/fixture-attempt2/continuity-result.json)：0 组 FAIL，原 fixture 缺已有 passageSeq=0，与实际迁移结果严格比较不相等。[失败画面](review/fixture-attempt2/failure.png) / [实录](review/fixture-attempt2/continuous-source-and-play.webm) / [stdout](logs/attempt2.log) 保留。按真实既有协议准备夹具，不修改产品来忽略世界差异。
- [首个完整样片](review/first-complete/continuity-result.json)：7 组 PASS、1,115 帧。执行者在 [发芽近景](review/first-complete/13-germinated-at-the-source.png) 看到重叠粗枝和深度显示干扰；固定极小近裁剪改为随距离变化，枝条改为细枝/叶。颗粒拾取增加空间哈希候选，再对真实几何求交；最终另跑 8 组。原 [实录](review/first-complete/continuous-source-and-play.webm) 与 [stdout](logs/attempt3.log) 保留。未提交中间状态不伪造源码 SHA。

## 复现与边界

双击 preview-continuity.command / `node scripts/preview-continuity.mjs`，仅本机。原 preview-genesis.command 继续打开当前默认，两个入口不覆盖保存槽。[environment.json](environment.json) 记录实际环境、命令、保护引用；带入 testEnvironment，为每套设置新的 GRAYBOX_EVIDENCE_DIR。Playwright/系统 Chrome 来自本机环境，不捆绑入库。

[SOURCE-SHA256SUMS](SOURCE-SHA256SUMS) 对 64 份源码/脚本绑定 `2c541d1`；public 文件亦与 `9f8356a` 比较。[SHA256SUMS](SHA256SUMS) 校验归档文件。首版几何、输入与真实作用不通过技术数量宣称“达到参考作品水平”。

Chrome headless 桌面/窄屏、CDP 模拟触摸及本机应用内打开已实际执行。Safari/实体触屏/声音/GPU 基准/Godot 新几何未运行；源物质之外的微观组织、独立水滴/枝叶碰撞、完整多尺度内容与社会历史未制作。尚未锁定主题、视觉或引擎。

源码和制作文档 diff --check 通过；原始 launcher stdout 末尾空行保留。main、archive、冻结 Genesis、作者原文和旧证据未改；未部署、未新增 API。G1 仍 REVIEW，Q116-01 暂缓为阻塞问题，下一步以实际连贯观感和简单趣味为评审依据。
