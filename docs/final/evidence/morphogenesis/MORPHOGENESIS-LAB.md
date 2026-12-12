# Morphogenesis Lab — Phase B / C 交付

候选页面：`graybox-mvp/public/final/studies/morphogenesis/index.html`
（本地服务 `http://127.0.0.1:4350/final/studies/morphogenesis/index.html`）
源码：`morph.js`（生成内核）+ `lab.js`（场景/实验/UI）+ `index.html`
证据：`graybox-mvp/public/final/studies/morphogenesis/evidence/`
审计：`PHASE-A-AUDIT.md`（现有分段式形体的问题与替换映射）

## 一、生成器内核（morph.js）

| 模块 | 算法 | 关键参数 | 接口 |
| --- | --- | --- | --- |
| 连续曲线 | Catmull–Rom（centripetal）+ 弧长重采样 + Frenet/平行传输帧 + 变半径/扭转/分梢 Sweep | samples, tension, radiusFn, twist, taper | `curveFromPoints`, `tubeFromPoints`, `tubeGeometry`, `braidGeometry`, `catenaryPoints` |
| 流场 | 3D value-noise 势场求旋度（curl noise）+ RK 流线积分 + 障碍排斥/吸引子 | scale, curlSeed, steps, dt, obstacles, attractors | `curl3`, `streamline`, `flowFieldGeometry` |
| 波场 | 多波源叠加 `Σ a·sin(k·d−ωt+φ)/(1+decay·d)` + 障碍阴影衰减 + 顶点位移 | sources(k,a,w,phase), amplitude, obstacle, decay | `waveHeight`, `makeWavePlane` |
| 生长网络 | Space Colonization：吸引点→最近节点方向平均→步进→kill radius；融合边（anastomosis） | attractors, influence, step, kill, join, maxIter | `growthNetwork`, `growthGeometry` |
| 曲面纤维 | 参数/位移曲面 + 表面方向场积分 + 法线偏移附着 | amp, freq, roll, count, steps, off | `wavySheet`, `fibresOnSheet` |
| 反应扩散 | Gray–Scott 双组分（9 点 Laplacian，周期性边界）+ 浓度→位移/纹理 | f, k, size, steps, seed | `reactionDiffusion` |
| 侵蚀/隐式 | 液滴水力侵蚀高度场（冲刷/沉积/滑移）+ SDF smooth-min/subtract + 行进四面体网格化（法线取 SDF 梯度，面向按梯度修正） | droplets, erosion, deposit, k, res | `erodedHeightfield`, `heightfieldGeometry`, `sdfToGeometry` |
| 复合 | 波场位移地面 + 流场流线 + 生长网络共享空间 | flow, wave, growth 权重 | 由 Lab 实验 8 组合 |

所有生成器使用可复现 seed（`rng(seed)`，mulberry32），参数在 Lab UI 中实时打印；
几何量级记录在 `evidence/stats.json`。

## 二、八组独立实验（Phase B）

统一材质语言（矿岩 / 墨黑 / 纸 / 陶土 / 水 / 纤维）、统一三点光、浅纸色背景、地面与
比例网格；每组 3 组参数（显著差异）× 3 视角（overall / local / close），
文件名 `evidence/<编号-实验>/p{1..3}-{view}.jpg`（共 72 张）。

1. **连续绳索/悬垂** — 单股重索 / 三股编织缆 / 张力纤维束；锚点以柱脚+柱帽落地，悬链线连续，近距可见截面连续、无折线接缝。
2. **流场/涡旋** — 缓流 / 涡旋（吸引子）/ 绕流编织（3 障碍）；流线按速度着色，动态示踪点沿流线运动。
3. **波场/多源干涉** — 双源 / 弧列 5 源 / 障碍干涉；石质水槽承载，水面顶点位移+法线更新，动画相位推进。
4. **菌丝生长网络** — 密集菌丝 / 各向生长 / 融合环网；分支沿父链连续成管、半径随层级衰减、融合边连接成网；动态活动示踪点。
5. **附着纤维/曲面** — 缓起伏纸面 / 强折叠 / 撕裂边缘；纤维起点/路径/法线偏移均在同一曲面上，附着处无悬空。
6. **反应扩散/浮雕** — 斑点 (f=.0367,k=.0649) / 迷宫 (.029,.057) / 波状 (.014,.054)；场每帧推进并驱动表面位移与贴图，真实动态。
7. **侵蚀/隐式曲面** — 侵蚀高地（液滴沟壑）/ 隐式熔合（smooth-min 融合体）/ 侵蚀腔体（SDF subtract）；行进四面体网格化 + 梯度法线。
8. **耦合形态** — 流场主导 / 波场主导 / 均衡编织；波场抬起纸面、流场纤维在上方穿过、生长网络在汇流处附着，三生成器共享空间与时间。

动态证据：`evidence/clips/{wave,rd,growth,coupled}.webm`（各 8s，含 still）。

## 三、Phase C 自主评审（淘汰 / 保留）

- 已淘汰：菌丝初版"逐边独立短管"（像串珠/香肠，分段感明显）→ 改为父链连续管；
  流场初版黑线描边过重（像铁丝）→ 降半径、速度着色；波场初版过暗且无容器感 →
  提亮水体并加石槽；SDF 初版三角形面片闪烁（法线取单点+绕向不一致）→
  逐顶点梯度法线 + 按梯度统一绕向；RD 初版发散/全暗（边界索引与 Laplacian 错）→
  修正周期索引与 9 点 Laplacian，24 个小核播种。
- 仍不达标（如实记录）：菌丝末梢仍有少量突变收尖；SDF 在 res=52 下轮廓仍有
  轻微台阶（近距可见）；波场大尺度近似"涌浪"，与真实多源干涉的细密纹理相比
  仍偏粗；曲面纤维在强折叠处有局部拉伸；流场示踪点偏少。
- 与 Graybox 相容性：黑/纸/矿岩/水/纤维的语言一致；不使用外来资产；实验独立
  于主候选，不覆盖世界基线。

## 四、性能（headless Chromium 1200×760，实际渲染统计）

见 `evidence/stats.json`：三角面 4.5k（绳索）→ 267k（耦合）；draw calls 1–9；
纹理 1–21（RD/SDF 会生成 1 张 DataTexture，其余为默认）。所有实验 8 组在当前
机器上保持可交互；耦合实验（267k tris）建议在集成时做 LOD/合并。

## 五、Phase D 计划（未执行，按任务书不覆盖主候选）

在 `world-review-v2` 的**独立 variant** 中做替换实验：
1. 场景绳索/拱架/垂索 → `curves`（弧长+PTF+变截面）；
2. 河岸/河床 → `wave/erosion` 驱动的地形切割与水面位移；
3. −1…−5 外围的纤维/菌丝层 → `growth`（不进入保护几何内部，仅外部接近段）；
4. 巨陶容器 → SDF 内外壳（保留 0 号方块绝对几何）；
5. 0…−2 纸面 → 曲线卷边 + 反应扩散浮雕纹理；
6. −6…−9 静默场 → 低幅波场/反应扩散残余（服务于 S04 共享边界方案）。
每个替换：同机位 before/after、面数/性能、与保护区回归检查，单独 checkpoint。

## 六、运行与控制

- `1–8` 切换实验；`p` 播放/暂停；`v` 循环视角；`b` 循环参数组；←/→ 翻页；拖拽旋转、滚轮推拉。
- URL 参数可复现：`?exp=6&preset=2&view=close&ui=0`；`ui=0` 隐藏面板用于截图。
- 独立实验场不修改主候选 `world-review-v2`，不影响其 SHA 与运行时。
