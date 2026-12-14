# D085 / Art Direction Compiler · 开工包
2026-12-14 | scope: DSH experience | status: implementation requested, not author accepted

## 0. 任务与基线
目标：把艺术作品中的观看、构成、物质、空间关系转化为连续航行中可感知的规则，而非增加艺术品贴图数量。交付真实的 LivingArchive 航行改进，以及能在下一事件复用的规则/生成方法。Art Direction Compiler 是生产方法，不是新引擎或新运行时框架。

远端基线 bfdb48342f8cecc7b5d77afcc7948cbe072b1d94；作者报告本地 86dc0ca（未推送，本包未审阅）。先保留并整合本地最新成果，不以远端旧代码覆盖。阅读本目录 REVIEW.md、STATUS.md、ASSET-MAP.md，以及 codex/d085-integration 的 studies/d085/handoff/codex/P04-SCENE-GAP-REVIEW.md（12-14 作者决议）。当前分工只负责 D085 experience；AGENTS.md 的 D081 任务指向历史项目，不要因此改动 D081、main 或其他分支。保留通用工程约束。
现有记录：68 works / 71 parts；E01 山水分层；E02 5.55–6.55 line portal，B-003 因货架感已删除；E03 A-010 收藏触发彩弧与持久状态。历史报告不代表本轮视觉验收。站位是 archive.template 的连续 pos 0–17.86，不是倍率。

作者已明确：地形函数不必统一；允许观察者驱动变形；允许收藏改变环境；艺术史、观看史、建筑制图史的生成性介入优先。已有手动打开收藏册、清空收藏/取消、重新启航、封存手稿、反向/悬停等语义不得回退。不要强制分离收藏物与地景，不要为了消除非物理变化损害艺术事件。

## 1. 四个生产 Skill（先轻量文档，后按需代码）
放入本目录 art-direction/，一个 SKILL.md 作为入口，4 个小节或 4 个独立规则文档皆可；不假定 harness 支持自动发现 skill。先读取实际 harness 机制，不能自动载入就明确在任务上下文引用。
- art-analysis：逐张核实图源、作品/作者/版权、可见事实与解释的区别；提取构图、几何/拓扑、材料、气候、行为、观看六维中的关键 1–3 维，不强求全部。对每一规则给至少一个具体视觉依据和失败反例。
- art-translation：将规则写成可编辑参数、算法、输入输出和共享对象关系，注明哪些是从作品推导的设计假设而非原作客观测量；选择现有 D084 registry/factories、D083 voyage、inside.js、banks.js 或最小局部 helper。一个生成器至少演示两种有效参数变体；不能以无意义随机化或单一最佳机位冒充可复用。
- scene-composition：先用 2D 草图/剖面/小规模真实预览证明主要关系；再接入原连续航行，定义主体、陪体、虚实、地面联系、光/色、入场—变化—出场和前后接缝。拼贴是允许的风格，漂浮矩形和无结构堆料不是。以作者批准的方向为准，不增加玩法说明、教学文字或无意义 HUD。
- visual-review：同机位真实前后图、侧视、连续帧、完整航行；保留负例。代码/VM smoke 不能替代视觉。通过门槛才接入候选，失败记录原因并回滚该局部，不删除其他成果。

规则卡最小 schema（Markdown 或 JSON/YAML 任选；保持可读）：
id; source(workId, creator, work, source URL, rights, part); observation; interpretation; visual_intent; scene/reach; existing_inputs; rule/algorithm; parameters(default/range/units); shared_geometry_or_state; entrance/peak/exit; reversible_or_persistent_semantics; negative_example; evidence_required; limitations.
每张规则卡要指向实际源文件/生成器与实机证据。无许可证的图仅作合法参考，不复制入 runtime；原始扫描/来源/CC BY 署名保留，禁止编造作品来源。

## 2. 第一批实验：T01–T04
P0：T01、T02、T03；P1：T04。各切片依次自检，不必等待 ChatGPT 在线才开始其他无阻塞工作；没有视觉能力时标明 pending_visual_review，允许完成技术候选，不得自称美术通过。优先实现效果，单项基础设施预算不超过实际美术生产；禁止以 4 张卡片或新目录结构替代四个实验。下面所有数值为可调整实验起点，不是艺术原作测量。核对本地实际事件窗口后可微调，不改全程站位契约。

### T01 / E01 山水与气候 · 2.5–5.2
参考：shitao-cliff、hokusai-red-fuji-met / storm-fuji、constable-cloud；现有 wave、reeds、roots、mist、falls 按需。另见 ASSET-MAP。意图：像穿行于具有构图逻辑的山水，近景藏露、远景呼吸，水岸、云雾和光成为同一幅空间；不是多幅画拼接。
- 至少三个有明确视差的层（近岸、中景、远山），主轮廓一强一弱，留水域/雾带作为负空间。通过同一局部岸线约束根、芦苇、岩石接触；不要求全局地形函数统一。分层雾颜色/透明度与相对深度、光向一致，云与地景共用气氛参数。保留纸边仅在构图有意义时。
- 用当前素材形态决定轮廓与色面，不把同一剪影均匀复制。E01 浮动 maquettes 重新依附地形、缩小或隐藏不必要的装饰（保留已认可收藏 ID/可达性）；收藏允许改变环境，改变必须可读。
- 先做 source→rule→2D composition（近/中/远、水、光向、空白）和参数 A/B，然后接入。证据 2.4、3.4、4.6、5.2 前后/侧视 + 到 E02 接缝。拒绝显著漂浮、矩形边、重复背景墙、颜色与雾层突变、所有主体同权。

### T02 / E02 拱桥与空间递归 · 5.2–6.8
参考 Wright aqueduct/ruins、Ruskin、Serlio、Vitruvius；Piranesi Carceri 作空间组织参考（先查现有作品/权利，不假定现有 Pompeii page 就是 Carceri）。原则：局部空间成立，整体随观看变化；桥、拱、路径、尺度层次，而不是复刻监狱。
- 保留 bfdb483 已清理的 line portal 和 6.0 对齐体验为对照，不恢复 B-003 黑色货架或原收藏槽。用同一组拱轴/轮廓/节点衍生实体边、结构线、投影线/截面；可用 Assembly/Fold 或局部 helper，以路径/基座、桥墩、遮挡、非均质尺度组织。尝试深度层 3–5、递归深度 2 左右、相对尺度 0.45–0.75 为起点；若损害干净轮廓就减量。允许观察者依赖的变形，但应为可重复感知的事件，而非漏洞。
- A：现有纯线拱；B：增加来自同一几何骨架的结构/投影变化；优先选择能保留纯线强度又让视点变化有意义的方案。进入时实体或线有来处，经过对齐/解构，离开时有去处。不要另做三套无关物体硬切、透明平面叠成墙、重复脚手架、桥墩悬空或挡住航线。
- 实机 5.2/5.55/6.0/6.55/6.8、侧视及反向穿越；示意剖面标出共享骨架、视点、路径。与 bfdb483 线拱实际对比；若新结构使事件变弱，保留原线拱并提交失败证据/较小改动。避免为追求物理不变性强行重建。

### T03 / E03 峡谷与抽象构成 · 9.3–11.7
参考 Kandinsky Composition VIII / A-010、Lissitzky Proun。保留黑方块完整轮廓至约定开口、现有 A-010 触发和持久语义；不把康定斯基当成墙纸或仅生成几条彩弧。
- 以地景已有边、切口、流线、轮廓的局部控制点为共享输入；点=作用中心，线=张力/流向，弧=旋转或波动，色面=作用域。用少量有层级的形体让物质关系逐渐被抽象关系接管。选取 1–2 条真正可见的作用规则（例如中心改变粒子/线的方向、色面切分局部轮廓）；不必造物理引擎。
- 未收藏时事件本身也有可读的空间；收藏后环境变化可见、与原作用规则一致。别把新表现仅做独立 UI、庆祝粒子或 crossfade。对状态使用既有 db/found 与生命周期，不再发明第二份收藏存储。明确 reset / reload / revisit / next voyage 原语义，以本地现行作者批准行为为准。
- 9.5、10、10.89 收前/收后、11.4、11.7，同一机位截图；刷新、反向、重新启航、取消/确认 reset，记录 found 与世界状态对应；采集真实点击证据。拒绝平铺康定斯基图片、无主体的随机彩线、前后状态矛盾、破坏黑方块入口。

### T04 / 纸张、纤维、形态发生 · 11.7–16.3
利用现有纸、墨、几何和手稿相关素材，若确实缺少才提出有来源的纸边/自然形态参考。Morphogenesis Lab 可作为方法参考；不直接合并其他分支或复制整个实验室。
- 用同一条裂隙/墨迹/轮廓作为种子，生成尺度相关的纤维分岔、膜片或线网；纸面细节靠近后成为可航行的形态，离开后回归表征。分支数量/长度/曲率/密度受控，限制细分和内存；考虑 seeded 随机、instancing/lines。保留原纸船、工作室、手稿、桌面观察仪器。
- A/B 稀疏和密集两组；13、15、16.3 同机位与过渡连续帧，17.86 到达；侧视看空间层次。拒绝单纯贴图缩放、毛球/杂乱线、突然替换场景或影响工作室到达。P1 可在 P0 成立后推进；若额度不足保留清晰可执行的候选与缺口。

## 3. 跨事件连续性、世界美术和技术约束
每个事件同时描述 source → rule → geometry/material/behavior → perceptual consequence；同一对象关系在相邻站位可追踪，允许变形/投影/尺度变化。连续性不等同于同一地形函数；原作者允许观察者依赖几何。主体相对尺度、方向光、色调和空白形成全程节奏；6.8–9.3 轮/轨道保持安静；到工作室回到身体尺度。不要强行贯穿同一色彩或堆满所有区段。局部实验验证后进入现有候选，不创建另一套世界或 UI。
实际构建链：studies/d085/archive.template + integration/build.cjs（读取 d083 voyage、d084 grove/registry、d085 inside/banks、works）；LivingArchive.html 是生成文件，不手改。允许扩展本地 helper，并在 build 中接入；不要修改共享 d083/d084 源码而影响其他版本，除非确实必要且单独说明/先协调。已有素材库不再无目标扩张。遵守版权，Claude glass 的 CC BY 署名保留。
性能目标：以同机器/浏览器本地 baseline 为准，记录 HTML 大小、加载时间、帧时/帧率、控制台错误；此前报告 17.1 MB、ANGLE Metal 4.2s/58.5fps 只作历史参考。若同条件有明显退化（例如帧时 +20% 或体积 +15%），先压纹理、实例化、减少透明 overdraw，再提交原因/取舍；不将 SwiftShader 与真 GPU 直接对比。不要引入付费 API、依赖新 GPU/引擎或外部服务，除非作者授权。

## 4. 视觉能力与证据闭环
启动时验证 harness 是否能实际理解图像：给同一真实截图/参考图，要求定位可见主体、遮挡、接触/缺陷、画面分区，并与可核实事实对照。能截图、读取文件或运行 Playwright 不等于有视觉能力。如果无图像输入或无法可靠描述，标注 no_vision/uncertain，不可根据代码声称画面好看。可用图像尺寸/色块分布/像素差、深度或几何、锚点/投影、hit-test、帧时做客观检查；不把数值当审美。无需购买 API。将图和问题放入统一证据包，由 ChatGPT 远端审阅；只有真实可读图才作为视觉证据，概念草图明确标注 schematic。
每个实验最少：规则卡、source thumbnail/链接及版权、2D 构图或剖面、baseline/after 同机位截图、关键侧视或连续帧、反例及修复、实现路径与 commit、参数变体、状态/性能结果。保留旧证据不覆盖。文件名标注站位、状态、revision；写 manifest（相机位置/viewport/DPR/browser/GPU/seed/收藏状态/debug 与命令）。报告 failed/skipped/blocked，不捏造。实际截图与概念图分开。ChatGPT/作者最终艺术验收独立于实现成功。

## 5. 执行与退出条件
1. 先 fetch、确认本地 86dc0ca 及未提交内容，读最新本地文件和文档，记录真正 baseline；既有本地修复优先保护。运行 build/smoke 与关键航行，保留起点 checkpoint。
2. 先 T01，再 T02，再 T03；每个最小研究→A/B→实际航行集成→回归→commit。高风险局部最多两种失败方法后保留原好版本、记录缺口并继续其他可做工作。T04 在不影响 P0 与回归时推进。不要因为卡片形式或审阅等待停掉已能推进的实现。
3. 全轴实际浏览器 forward + reverse（不是仅 debug teleport），固定站位 0/1/3/4.5/6/7.5/9.5/10/11/13/15/17.86，补 seams；录制完整航行。真实拾取（含遮挡/透明空隙）、速度/暂停/反向、到达不自动开册、手动开册、清空/取消、新航次、封存手稿保持、刷新/回访回归。确认现有 36/37 等数量与实际注册表一致，不硬改数字通过测试。
4. 在 studies/d085 执行现有 build（NODE_PATH 指向真实安装的 esbuild/eyes/node_modules）、node smoke.cjs；使用项目已有浏览器脚本或 Playwright 真实渲染，python3 -m http.server 8017；若本地有新命令以实况为准，记录完整命令与结果。VM smoke 不能替代 WebGL、视觉和真实性能测试。
5. 最终提交并推送 dsh/d085-experience（不 force，不改 main/integration/library，不发布）；由作者/Codex 决定后续集成。STATUS.md 追加当前 revision、完成/阻塞、实际测试；REVIEW.md 链接证据、每个方案取舍；ASSET-MAP.md 增加 source→rule→scene/behavior（只记录实际实现）。本目录新增 art-direction/SKILL.md、rules/、studies/（仅必要代码/草图索引）、anti-patterns/、evidence/art-translation/（或引用已有 evidence）；避免重复大图。汇总一张全轴联系图/真实截图接触表方便审阅。每个阶段保存可运行 commit。
完成定义：至少三个 P0 均有实际候选或明确失败回退证据，真实航行与功能不回退，源到规则到实现到证据可追踪，至少一个规则展示可复用的第二个有效参数变体，报告本轮尚需视觉验收之处；T04 完成或明确剩余任务。不能只交文档、素材或漂亮的独立静态图。作者验收及发布均不在本轮授权内。
