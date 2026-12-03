# GBG-114 · 三份单对象研究的真实交付

2026-12-03。最终实现提交 `219a1acb7c4a6560ca4e3b21ed62170e32e069e9`，基线 `db867abf535eccb72eb4a166c8eb7c69642607db`，任务线 `codex/genesis-entry-studies` → `dev/genesis`。作者要求“挨个研究”，因此按边界、开口、解构的顺序制作，保留三个源码检查点并在共同框架回归。执行者自查，不冒充独立 QA 或作者创作认可；G1 保持 REVIEW。

| 范围 | 真实结果 | 原始证据 |
| --- | --- | --- |
| 研究模型 8 项 + 既有导航/世界/生态/材料 23 项 | 31 项 PASS | [模型日志](logs/model-final.log) |
| 01 边界：厚度/黑暗/内部连接、信号、同路退出、重载与来源 | 4 组 PASS；320 帧含 outside/dark/inside，FOV 恒为 58°，最大相邻相机步长约 0.31936 | [结果及逐帧](boundary/boundary-result.json)、[日志](logs/boundary.log) |
| 02 开口：实体阻挡、实际切孔与遮挡改变、双向通行、保存、真实冲击 | 5 组 PASS | [结果](aperture/aperture-result.json)、[日志](logs/aperture.log) |
| 03 解构：真实冲击、源几何碎片、受力重连、返回及保存 | 4 组 PASS；最终为不等体积/不等质量模型 | [结果](fracture/fracture-result.json)、[日志](logs/fracture.log) |
| 集成：真实双指、三份切换、离开后运动、全周期/迁移/隔离及窄屏 | 6 组 PASS；完整实际世界周期到 tick 512 | [结果](integration/integration-result.json)、[日志](logs/integration.log) |
| 原默认入口整体回归 | 10 组 PASS，八认知节点/作用/字条/来源/返回/重载/窄屏仍成立 | [结果](default-regression/world-result.json)、[日志](logs/default-regression.log) |
| 旧/新一键本地预览 | 两条命令均执行成功，复用既有本机服务 | [原入口](logs/default-launcher.log)、[研究入口](logs/study-launcher.log) |

合计 **31 项模型、19 组研究/集成浏览器检查、10 组默认回归**。最终结果错误列表为空。未把正常复制的测试初始夹具当真实访客历史；复制保留/隔离通过真实 localStorage 与页面重载验证，正常 v5 原字节不变。

## 三份实际媒体

| 研究 | 完整实录 | 关键截图 |
| --- | --- | --- |
| 01 边界 | [进入—内部作用—同路退出—历史](boundary/boundary-round-trip.webm) | [外部](boundary/01-outside.png)、[真实厚度的黑暗](boundary/02-dark-thickness.png)、[内部组织](boundary/03-inside-organisation.png)、[传播](boundary/04-propagating-signal.png)、[退回](boundary/05-return-outside.png) |
| 02 开口 | [实体阻挡—切开—穿过—返回—恢复](aperture/opening-round-trip.webm) | [原遮挡](aperture/01-blocked-view.png)、[切孔后的视野](aperture/03-visible-through-real-opening.png)、[穿过](aperture/04-through-opening.png)、[返回后仍存在](aperture/05-same-opening-on-return.png)、[真实撞开](aperture/07-real-impact-opening.png) |
| 03 解构 | [原对象—冲击—碎片运动—重连—返回](fracture/fracture-round-trip.webm) | [原对象](fracture/01-intact-source.png)、[冲击碎片](fracture/02-real-impact-fragments.png)、[重连受力](fracture/03-reconnected-motion.png)、[外侧回看](fracture/04-return-to-broken-source.png)、[恢复及来源](fracture/05-restored-fracture-history.png) |
| 共同状态 | [390px 实际双指、跨研究状态与完整共同周期](integration/shared-studies-touch-and-cycle.webm) | [双指](integration/01-real-pinch-navigation.png)、[窄屏开口](integration/02-narrow-opening.png)、[离开后运动](integration/03-offscreen-state-continues.png)、[雨](integration/04-shared-rain.png)、[夜](integration/05-shared-night.png)、[次日天亮](integration/06-next-dawn.png) |

均为实际 Chrome 渲染与输入录制，没有绘制效果图、修改媒体或通过测试接口重置相机冒充往返。各研究主要往返使用真实 W/S；“回到外侧”按钮是主动导航，不能替同路退出断言。双指使用 CDP 真实触摸事件，未冒充实体手机测试。完整环境周期在可见页面实际等待，没有手动快进世界。

## 修正、检查点与执行中断

[首轮复核记录](review/REVIEW-NOTES.md) 与 [原边界技术结果](review/boundary-attempt1/boundary-result.json)、[原日志](review/boundary-attempt1.log)、[原录屏](review/boundary-attempt1/boundary-round-trip.webm) 保留。首轮 4 组技术 PASS，但视觉发现外界从内壁漏入，且重载后丢了浏览器全局的逐帧数组。后加背面内壁与黑暗中的空间参照、改为重载前保存帧；最终 320 帧另存，没有覆盖原结果或假称首轮无问题。该修复前工作树未单独提交，不伪造其 SHA。

顺序源码检查点：边界 `58a43f64f2ccc767ba2d2ea4807debad3957dea8`，开口 `659dfc1d5adb2de230818da95fe1f2b9875ad545`，首版碎裂/重连 `7baf5adaee61009945e566e2c9a6942587b2a7c8`。第三份随后从规则切分改为原不规则几何的不等体积分块，质量和弹簧受力一并改变；最终模型、碎裂和集成已重跑。边界/开口/默认回归的未变化媒体没有伪称另行重录。

一次浏览器复跑因自动审批 usage limit 在启动前中断，未执行。作者要求继续后同权限路径恢复并通过；不是产品测试 FAIL，也没有绕过审批。最终各套测试均真实运行完成。

## 运行与数据边界

双击仓库根 `preview-entry-studies.command` 或执行 `node scripts/preview-entry-studies.mjs`，打开 <http://127.0.0.1:4322/genesis-entry/index.html>，顶部 01/02/03 直接切换。原 `preview-genesis.command` 仍打开默认整体草模。只在当前电脑运行，未部署。

首次从正常 v5/v4 复制世界，研究状态放在独立 `graybox-genesis-entry-studies-v1`；三份在副本中共用时钟。原世界与字条不覆盖。m000/m012/m024 是可逆来源代理，不是作者已选主题/正文绑定；研究几何使用独立局部坐标，孔洞/碎片扩展状态尚未与原生态 health/wet 双向合并。物理近似用同一世界 tick 的细分步骤，暂停与离页规则沿用当前世界，不增加后台/离线演化。

03 是有界质点/弹簧近似：分块质量按体积分配、总质量归一为 1，固定朝向、阻尼、速度上限及活动范围；完整对象碰撞为包围球近似。没有碎片互碰/旋转刚体、应力模拟、观察者反冲或一键还原。02 最多五个不重叠圆孔，当前不是任意三维 CSG。01 的六节点与延迟是实验夹具。以上均不是最终世界规律或材料美术。

实际命令、环境、视口及源码阶段说明见 [environment.json](environment.json)；[源码摘要](SOURCE-SHA256SUMS) 绑定最终实现提交，[媒体与结果校验](SHA256SUMS) 覆盖本包。Playwright 使用本机既有安装，无新增依赖。Safari、实体触屏、声音、GPU 性能基准和 Godot 新几何移植未运行。main、archive、冻结 Genesis、作者原文、旧展厅和历史证据不变；技术通过未视作创作 Gate 通过。
