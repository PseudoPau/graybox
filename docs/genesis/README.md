# Graybox / Production HQ

2026-12-02 · dev/genesis · 初始化

本分支作为新版 Graybox 的独立制作工作区。main 与既有原型、Spark/Studio 架构及部署保持不变。当前为前期制作，不代表已批准游戏引擎、正式范围或上线日期。

## 工作入口
- [GENESIS](GENESIS.md)：冻结的创世文档，原文保留，C/D/E/O 不混用。
- [PRODUCTION](PRODUCTION.md)：角色、流程、阶段门、评审与交付。
- [BACKLOG](BACKLOG.md)：唯一工作队列、依赖与可验收输出。
- [DECISIONS](DECISIONS.md)：作者决策与制作假设分开；只在此维护生效状态。
- [STATUS](STATUS.md)：当前真实进展、阻塞、下一工作包。
- [REPOSITORY_BASELINE](REPOSITORY_BASELINE.md)：既有代码与体系的接续策略。
- [REVIEW_TEMPLATE](REVIEW_TEMPLATE.md)：评审、测试及交接记录格式。
- [GBG-101 运行验收](GBG-101-RUNTIME-REVIEW.md)：本地真实测试结果、失败项及交付记录；[截图与日志](evidence/GBG-101-2026-12-02/README.md)。
- [下一阶段实验建议](NEXT-EXPERIMENTS.md)：GBG-103/104 的早期提案；最新实施与作者纠正见下方 G1 实物评审包。
- [G1 实物评审包](G1-REVIEW-PACK.md)：上述提案的实际接续、作者最新纠正、新探索入口、WIP A/B、Godot 与验收；当前接手以此及 STATUS 为准。
- [内容审计](CONTENT-AUDIT.md) / [引擎实测](ENGINE-COMPARISON.md)：来源与公开边界、实际构建/状态对照及未完成项。

当前设计基准：[世界与引擎设计定稿 v1.0](WORLD-DESIGN.md)。按作者要求，从实际实验、失败和反馈收束为正式设计文稿，规定完整体验、世界结构、局部因果、逐对象边界、时间/规则、盒子、创造、内容/历史及验收。设计定稿与功能完成分开；[GBG-119 交付记录](GBG-119-DESIGN-DELIVERY.md) 列明本轮复核及真实实现缺口。

前次梳理：[GBG-118 / 世界与引擎框架提案](GBG-118-WORLD-FRAMEWORK.md)。保留为历史讨论稿，已由上述正式设计接替，不再作为当前方案队列。

最新运行样片：[GBG-117 / 连贯视觉与直接趣味](GBG-117-CONTINUITY-PLAY.md)。作者用 Powers of Ten 的连贯与 Sandspiel 的简单趣味校准目标；独立样片同一来源的对象/表面/固定细部连续往返，直接浸润/播撒与实际后果接通。双击 preview-continuity.command；原默认主线保留对照。Q116-01 暂缓为阻塞，G1 REVIEW，不宣称观感已获认可。

前次接续：[GBG-116 / 行进中的层级变迁](GBG-116-CONTINUOUS-RECOGNITION.md)。默认 v7 中，六个空间认识层随实际接近/后退连续变迁；时代/制度已做同位置的时间/规则视角。新实物、失败复跑与判断点 Q116-01 见工作包；八处正式内容未完成，G1 REVIEW。

前次接续：[GBG-115 / 回到主线构造](GBG-115-MAINLINE-PASSAGES.md)。三种进入机制已接到原物质场的三个来源，同一相机/时间/痕迹/字条/保存串起接近—进入—作用—离开—找回；不是跨研究页面切换。该轮默认使用 v6 主线；本轮 v7 已接续，v6/v5 和独立研究保留。G1 未通过，以此及 STATUS 为准。

前次接续：[GBG-114 / 依次研究三份对象](GBG-114-ENTRY-STUDIES.md)。作者要求“挨个研究”，已分别制作边界/黑暗与信号、真实开口/观看、解构/重连的完整往返样片，独立研究入口保留对照与来源，默认世界不替换。新试玩用 preview-entry-studies.command / node scripts/preview-entry-studies.mjs。G1 未通过，以此及 STATUS 为准。

前次接续：[GBG-113 / 逐对象穿越](GBG-113-OBJECT-PASSAGES.md)。作者否定缩放时重复列出构成，要求根据主题逐个设计；默认已撤下阵列，远处关系与原对象接近分离，旧构成保留 WIP。黑暗/开洞/破碎仍是各自候选，未代选。以此及 STATUS 为准。

前次接续：[GBG-112 / 手势与尺度穿越](GBG-112-GESTURE-SCALE.md)。作者肯定经过感并要求手势前进/后退穿越尺度；当轮移除固定轨迹，曾连接两级来源构成及作用/字条/返回；通用构成已被 D019 否定，导航与来源保留。G1 未通过。

前次接续：[GBG-111 / 空间航行](GBG-111-SPATIAL-PASSAGE.md)。作者将穿越感明确为纵深、速度及经过/接近/远离；当前默认使用疏密空间和真实视差，旧集中立方体保留独立存档。G1 未通过，以此与 STATUS 为准。停止的内部边界误读见 [GBG-110](GBG-110-BOUNDARY-EXPERIMENT.md)。

前次接续：[GBG-109 / 共同节律与连续空间](GBG-109-SHARED-RHYTHM.md)。作者否定 108A 的规则连贯性与穿行感；当前修正用共同环境进入物质，并保留同一空间坐标。该版为历史记录，当前以 GBG-111 与 STATUS 为准。

历史接续：[GBG-108 / 整体框架](GBG-108-INTERACTION-FRAMEWORK.md)。作者要求先建立整体机制；默认预览已改为整体入口，材料试验保留，细节精修暂停。该版行为为历史记录，当前以 GBG-111 及 STATUS 为准。

前轮接续：[GBG-107 / 作用与后果](GBG-107-READABLE-REACTIONS.md)。作者要求先继续制作再评结果；当前操作/保存行为以此与 STATUS 为准，原评审包保留。macOS 可双击仓库根 preview-genesis.command 打开本地探索。

每次接手先读 STATUS → BACKLOG → DECISIONS → GENESIS 中相关章节。禁止把设计稿视为已实现；禁止替作者确认创作方向；禁止自动合并 main、发布、使用付费模型或提交密钥。

GitHub Issues 用于跨会话跟踪阶段工作包；文件中的任务编号是稳定关联键。分支内文档为细粒度状态依据。分歧记录，不覆盖旧方案。
