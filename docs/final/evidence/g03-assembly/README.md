# G03 — Assembly 构造生成器 · 研究证据

2026-12-09 · DSH 02 · 分支 `study/g03-assembly` · 基线 `f8c391ab7696cf4030893f21d0ecd96be796bede`（origin/codex/world-building-system）· 实验端口 4362

**状态：已实现 + 技术验证 + 真实 Chrome 远景/近景/场地 context 截图与参数变化录屏；尚无作者/ChatGPT 艺术验收，也不代表真实工程承载能力。** 本目录 PNG 都是实机渲染截图（headless Chrome），不是参考图或合成图；录屏是真实 CDP screencast。

> 本轮（lead 要求的视觉 pass 3）只在 study 适配器与预设布局上做有限改动：加入明确标注为 proxy 的场地切面/湿地面/远山、程序化表面与局部磨损、塔架剪影（外扩基座 + 附属管架），并重拍截图/录屏。不扩展算法或 API，不抢 G01 地层生成器的工作。

---

## 0. 交付摘要（对照 PROTOCOL §9）

| 项 | 值 |
| --- | --- |
| 分支 | `study/g03-assembly` |
| commit SHA | 视觉 pass 3 提交：`56482191465cae66aade78e8caec48d2790be0c5`（pass 1/2 为 `46455b1` 加其前缀提交；本 README 的 SHA 补记提交见 `git log -1`） |
| 基线 SHA | `f8c391ab7696cf4030893f21d0ecd96be796bede` |
| 是否已 push | 已 push：`origin/study/g03-assembly`（普通 push，未强推、未合并） |
| 改动目录 | `graybox-mvp/public/final/toolkit/assembly/`、`graybox-mvp/public/final/studies/g03-assembly/`、`graybox-mvp/tests/assembly.test.mjs`、`graybox-mvp/tests/g03-assembly-browser.mjs`、`docs/final/evidence/g03-assembly/` |
| 实验页 | `http://127.0.0.1:4362/final/studies/g03-assembly/index.html`（`?preset=…&camera=far|near|context|orbit&anchors=1&ui=0`） |
| 启动命令 | `cd /Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly && GRAYBOX_FINAL_PORT=4362 node scripts/preview-final.mjs` |
| 内核 | `graybox-mvp/public/final/toolkit/assembly/kernel.mjs` v0.1.0（纯 JS，无 Three/DOM 依赖） |
| 页面适配器 | `graybox-mvp/public/final/studies/g03-assembly/lab.js` |
| Node 测试 | `node --test graybox-mvp/tests/assembly.test.mjs` → **17 tests / 17 pass / 0 fail**（[test-results-kernel.txt](</Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/test-results-kernel.txt>)） |
| 浏览器证据 | `PLAYWRIGHT_MODULE=… node graybox-mvp/tests/g03-assembly-browser.mjs` → **PASS**：12 张 1440×960 JPEG q92 截图（3 预设 × far/near/context + 锚点 2 + UI 1），0 console/page error；录屏 14.98 s（157 真实捕获帧，136 参数采样；CDP JPEG screencast 转 VP8）（[result.json](</Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/result.json>)、[manifest.json](</Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/manifest.json>)、[test-results-browser.txt](</Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/test-results-browser.txt>)） |
| 复现 | 同 seed+参数两次独立调用 full-output SHA-256 完全一致（三预设均 `identical: true`，[reproducibility.json](</Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/reproducibility.json>)） |

---

## 1. 创作目标与实际做法

G03 是 Graybox 中人工性的主要来源。本实现是**图驱动构造系统**，不是建筑立面生成器、也不是随机撒螺栓：

- **Node**：连接点/支撑/外部接口；**Edge**：杆件、管道；**Joint**：实际连接类型；**Attachment**：平台、梯子、栏杆、托架、阀组、吊装、基座等装配件。
- 几何与节点细节由**连接类型派生**：法兰由管径派生法兰盘/垫圈/贯通螺栓；接环（rust coupling）派生套环、环体、分段凸耳与径向螺栓；鞍座派生钢鞍体/腹板/U 形夹带；节点板派生节点块、交叉节点板与螺栓；底座派生灌浆垫/底板/地脚螺栓；眼环（G02 锚点）派生安装板 + 焊接吊环。
- 所有节点坐标集中声明，杆件/节点硬件/附件/包络都由节点位置推导——移动 key node 会同步改变相关杆件长度、节点细节、附件与相机包络（见 §2 测试）。
- 三个预设拓扑与连接类型明显不同（不是只改 seed/尺寸/颜色）。

视觉 pass 3 新增（study 层，kernel 只改 authored layout 与机位）：

1. **场地 proxy（study 内，明确非 G01 输出）**：浅色分层切面墙 + 阶地顶 + 湿地面/浅水光泽 + 远山/雾；host block 与基座并入切面/侧壁；代码 `userData.proxy`、HUD 注记、README/limitation 均明确标注。
2. **表面**：canvas/typed array 生成确定性的 color/roughness/height 贴图（涂装钢 / 混凝土 / 白管三组），用共享 `toolkit/materials/triplanar-material.js` 世界坐标映射（只 import，不修改共享文件）；节点/构件端部/圆柱边缘/地面接触处的磨损烘焙为逐顶点颜色（近节点、近地面、管口边缘），不是均匀噪声。
3. **剪影**：塔架基座外扩（底层半宽 1.2× 上部）+ 一侧新增附属管架（2 立柱 + 头部横梁 + 斜撑 + 2 个吊夹 + 垫块），托住穿塔短管两端；不再是矩形棱柱。图结构与锚点 id 保持。
4. **机位**：远景改为更低、更紧的 3/4 构图（让切面墙/地面进入画面）；近景重选为带螺栓/法兰的连接处（管道法兰 + 宿主法兰环；塔架管端盲法兰 + 吊夹；平台梁端节点板 + 拉杆）；新增 `context` 机位拍场地关系。

代码/参数/输出契约详见 `graybox-mvp/public/final/toolkit/assembly/README.md`。

---

## 2. 测试命令与真实结果

### 2.1 Node 内核测试

```bash
cd /Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly
node --test graybox-mvp/tests/assembly.test.mjs
```

真实结果（2026-12-09 视觉 pass 3 后重跑）：`tests 17 / pass 17 / fail 0`，完整输出见 [test-results-kernel.txt](</Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/test-results-kernel.txt>)。覆盖：图引用完整性、无零长度构件、确定性（同参数逐值一致、换 seed 改变布局）、包络/落地、参数传播（三预设 key node 与关联杆件/附件/锚点/portal/塔架管架/铺板同步）、锚点（唯一/单位法线/在包络内/距真实几何 ≤0.2 m/kind 覆盖）、非法输入拒绝、预算上限（最重参数 730 parts / 28,940 tris 仍 < 上限）、实例化统计、预设拓扑差异。

### 2.2 真实浏览器证据

```bash
cd /Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly
# 先启动 4362 预览（后台作业）
PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
  node graybox-mvp/tests/g03-assembly-browser.mjs
```

真实结果：`status: PASS`，浏览器 = 系统 Chrome 158.0.8127.108（headless），viewport 1440×960 @1x，0 console/page error。12 张截图、录屏 14.98 s / 157 真实捕获帧 / 136 参数采样（截图 JPEG q92，视频 VP8 CRF32，均为真实浏览器渲染/录制的有损压缩，不伪造）。完整输出见 [test-results-browser.txt](</Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/test-results-browser.txt>)、[result.json](</Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/result.json>)、[manifest.json](</Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/manifest.json>)。

浏览器检查项：三预设均生成 >150 parts / >5000 tris、真实渲染出 InstancedMesh；far/near/context 三种机位；锚点 JSON 格式/有限/单位法线/在包络内；参数传播（keySway 后 key node 与关联杆件改变、非法 span 被拒绝、回到原参数得到相同 hash）；刷新页面同 seed/参数复现同一 hash；15 s 参数变化录屏；context 机位与 far 机位相机位置不同。

---

## 3. 截图与录屏（绝对路径）

所有截图为 1440×960 真实 Chrome 渲染，以 JPEG q92 保存（有损压缩，便于证据体积；非参考图/合成图）；相机/参数/stats/锚点数记录在 `manifest.json` 对应条目中。录屏为真实 CDP screencast 转码。

| # | 文件（绝对路径） | 预设/机位 | 说明 |
| --- | --- | --- | --- |
| 1 | `/Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/shots/01-pipe-assembly-far.jpg` | Pipe / far | 低 3/4 远景：管道/法兰/支墩/弯头接环/门架走道，后方分层切面墙、湿地面、远山 |
| 2 | `.../shots/02-pipe-assembly-near.jpg` | Pipe / near | 法兰贯通螺栓 + 宿主环 + rust 接环 + 管道磨损近景 |
| 3 | `.../shots/03-pipe-assembly-context.jpg` | Pipe / context | 场地关系：host 块并入侧壁切面、支墩、走道、湿地/浅水光泽与远景 |
| 4 | `.../shots/04-lattice-tower-far.jpg` | Tower / far | 外扩基座 + 附属管架 + 穿塔短管 + 顶部平台/悬挑吊臂 + 切面墙 |
| 5 | `.../shots/05-lattice-tower-near.jpg` | Tower / near | 管端盲法兰（rust 环 + 螺栓）+ 吊夹 + 立柱/斜撑连接近景 |
| 6 | `.../shots/06-lattice-tower-context.jpg` | Tower / context | 塔架与场地切面/阶地/湿地/远山的整体关系 |
| 7 | `.../shots/07-cantilever-platform-far.jpg` | Platform / far | 悬挑受力关系 + 后方切面墙/阶地 |
| 8 | `.../shots/08-cantilever-platform-near.jpg` | Platform / near | 梁端节点板 + 螺栓 + 拉杆端 + 栏杆 + 格栅近景 |
| 9 | `.../shots/09-cantilever-platform-context.jpg` | Platform / context | 平台、支撑/拉杆、A 架、切面墙、湿地、远山的场地构图 |
| 10 | `.../shots/10-lattice-tower-anchors.jpg` | Tower / far + anchors | 锚点调试层：4 个顶部 G02 环 + 吊臂环（橙）、4 个管夹/吊夹环（红） |
| 11 | `.../shots/11-lattice-tower-anchors-near.jpg` | Tower / near + anchors | 眼环锚点近景（G02 挂点） |
| 12 | `.../shots/12-lab-ui-stats.jpg` | Tower / far + UI | 实验页 HUD（预设/参数/连接/附件/机位/stats/导出） |

录屏（绝对路径）：

- `/Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/g03-assembly-params.webm`
  - 14.98 s VP8 WebM，960×640，157 帧真实 CDP JPEG screencast（timestamps 重采样到 30 fps 并转码为 VP8 CRF32；是真实浏览器录制的有损压缩，不是 GPU 帧率测量）。
  - 内容：Cantilever Platform 连续参数变化——keyLift −0.30→+0.55→+0.12，keySway 0→−0.85→+0.85→+0.20；梁端/铺板/栏杆/拉杆/压杆/样本托架同步变化，相机随包络自动重新取景；场地 proxy 保持稳定。
  - 采样：[video-samples.json](</Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/video-samples.json>)（142 点）；运动配置：[config-cantilever-platform-motion.json](</Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/config-cantilever-platform-motion.json>)。
  - 从录屏抽帧（浏览器 `<video>` seek + canvas 导出 JPEG，非重新渲染）：`frames/params-01s.jpg`、`frames/params-08s.jpg`、`frames/params-14s.jpg`。

视觉迭代对照：`iterations/round1-*.jpg`（pass 1）、`iterations/round2-*.jpg`（pass 2）、`iterations/round3-site-v1-pipe-far.jpg`（pass 3 第一版场地：块状墙/硬边水池，失败）、`iterations/round3-site-v2-tower-far.jpg`（pass 3 修正后）。

---

## 4. 三个预设：名称、关键参数与差异

| 预设 | key params（默认） | 拓扑/连接方式差异 | 对应截图 |
| --- | --- | --- | --- |
| **Pipe Assembly** | seed 812, span 9, pipeScale 1, keySway 0, keyLift 0, ringBolts 6 | 线性管道路径：宿主 A→法兰（贯通螺栓）→鞍座 1→带阀三通→鞍座 2→弯头/异径 rust 接环（key node）→门架吊夹→宿主 B；连接类型 = flange/saddle/tee/elbowCoupling/hangerClamp/hostCollar；节点 15 / 边 14 / 连接 15 / 附件 14 | 01–03 |
| **Lattice Tower** | seed 451, span 9（底宽 3.24、基座外扩 1.2×）, levels 4, bayHeight 2.1 | 外扩基座 + 4 腿 × 4 层格构（16 腿段 + 20 水平梁 + 29 斜撑，3 面 X 撑、1 面交替单杆）；20 节点板 + 4 地脚 + 4 中部拼接环；顶平台/栏杆/设备箱/梯子；穿塔短管 + 2 管夹；**新增附属管架**（2 立柱 + 头部横梁 + 斜撑 + 2 吊夹 + 垫块，托住管端）；悬挑吊臂 + 滑轮吊索；节点 30 / 边 76 / 连接 37 / 附件 12 | 04–06、10–12 |
| **Cantilever Platform** | seed 1290, span 9（悬挑 3.78） | 双 A 架 + 深主梁悬挑 + 2 根混凝土基座压杆 + 2 根锈色拉杆回双桅杆 + 背拉索 + 随梁线倾斜的格栅 + 三面栏杆 + 梯子 + 样本托架 + 配重；连接类型 = clevis/gusset/mastCap/eyeLug/basePlate；节点 18 / 边 18 / 连接 20 / 附件 17 | 07–09、录屏 |

`span` 语义各预设不同（pipe 为管段长度，tower 为底宽 = 0.36×span，platform 为悬挑长度 = 0.42×span）。参数域与默认值见 kernel README。

---

## 5. 标准锚点（G03 → G02 复用接口）

`exportAnchors(result)`（页面按钮 “anchors JSON (G02)”）返回纯 JSON：

```json
{
  "id": "tower.ring.00",
  "kind": "ring",
  "position": [-1.439162, 8.198, -1.439162],
  "normal": [-0.707107, 0, -0.707107],
  "radius": 0.107812,
  "meta": {
    "host": "lattice-tower",
    "note": "study construction anchor; not engineering capacity",
    "attachment": "G02 eye lug"
  }
}
```

- 格式与 PROTOCOL §4 一致（id/kind/position/normal/up 可选/radius/meta）；`normal` 单位向量、指向连接外侧；`position` 在真实连接几何上（测试断言 ≤0.2 m）且在包络内；`up` 目前省略。
- 默认锚点：pipe 6（3 clamp + 1 ring + 2 surface）；tower 9（4 clamp + 5 ring：4 个顶部网片挂点 + 吊臂端环）；platform 5（2 node + 3 ring：2 桅杆顶 + 托架环）。
- 页面 `?anchors=1` 打开调试层：环 + 法线；截图 10/11 即该层。调试色为诊断色（蓝/橙/红/绿），不属于作品色板。
- 各预设完整锚点数组（含坐标）见 [reproducibility.json](</Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/reproducibility.json>) 的 `presets.*.anchors`。

---

## 6. 实例化/合批与几何数据（实测）

| 预设 | parts | instanced parts | 批次 | 三角面（内核=实际渲染） | 渲染顶点 | 真实 draw calls（far） | 包络 (m) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Pipe Assembly | 232 | 108 | 9 | 13,904 | 14,778 | 383 | 11.92 × 4.00 × 4.29 |
| Lattice Tower | 576 | 304 | 9 | 24,228 | 30,660 | 543 | 6.08 × 9.30 × 7.67 |
| Cantilever Platform | 384 | 186 | 8 | 9,776 | 14,668 | 408 | 4.25 × 4.17 × 7.93 |

说明：内核 `stats.triangles` 由基础几何解析计算，与 Three 实际渲染三角面**完全一致**（上表）；内核 `stats.vertices` 是估算值，渲染顶点以上表为准。真实 calls 包含阴影 pass 与 study 场地 proxy（切面墙/阶地/湿地/远山约 150–200 个独立 mesh），不是内核 `drawCallsEstimate` 的直接对照。headless Chrome 页面内 fps 约 60–110（1440×960，无 vsync 上限），仅供稳定性参考。

---

## 7. 视觉迭代记录（含本轮 pass 3）

### Pass 1（round 1，已完成）

- 看到：三预设能跑但像 CAD 玩具：取景过松（结构 ~50% 画面）；远景失败的"漂浮薄板"；门架斜撑横穿管身；塔架顶部被裁切；样卷端面发黑；梯子支撑方向错误。
- 改：投影包络角点二分求解取景；删除漂浮薄板；去门架冗余斜撑；blank flange 改暖白盲板 + 锈环；样卷改纸样球；修正梯子/眼环朝向；加下挂导线与接线盒；提高对比。
- 对照：`iterations/round1-*.jpg`。

### Pass 2（round 2，已完成）

- 看到：取景与空间关系改善，但近景被门架节点板大平板挡住；塔架臂端节点板+吊滑轮堆成砖头；样本托架侧板过大；材质偏平；远景偏小。
- 改：节点板局部尺寸倍率；吊装滑轮内移；样本托架重做；共享微凹凸；三级 sage 绿 + 深色节点件；取景收紧；4 个顶部 G02 眼环；锚点调试标记增强。
- 对照：`iterations/round2-*.jpg`。

### Pass 3（本轮，lead 要求的有限视觉 pass）

lead 判断（收到）：仍像"干净 CAD 模型放在白色虚空里"，与参考分镜的纸质/矿物/历史物质感差距明显，塔架剪影仍接近矩形棱柱。本轮只做有限视觉 pass，不扩展算法/API：

1. **场地 proxy（明确非 G01）**：加入连续的分层切面墙（8 层、变厚度、逐层前后错位、顶面阶地化、侧向切面成 L 形）、墙脚阶地与落石、墙脚湿痕、前景湿地面 + 浅水光泽、远处低山与雾；host block/塔架基座/平台基座与侧壁切面相互嵌入，读成场地切面而不是悬浮背景板。
2. **表面**：canvas/typed array 生成三组确定性贴图（涂装钢/混凝土/白管）——宏观色斑、介观刷痕/骨料/管面流痕、微观颗粒；经共享 triplanar 适配器世界坐标映射，不引入依赖、不改共享文件。磨损烘焙为逐顶点颜色：仅节点附近、圆柱端缘/箱体棱角、地面接触处出现克制的暖灰变暗，中段保持干净。
3. **剪影**：塔架底层外扩（底半宽 1.2× 上部，向上收分），一侧加附属管架（2 立柱 + 头部横梁 + 斜撑 + 2 吊夹 + 垫块）托住穿塔短管两端，打破矩形棱柱；管架/管夹同时新增 2 个 clamp 锚点。保持图结构与锚点 id。
4. **机位/重拍**：远景压低到更低 3/4 并收紧构图（切面墙/地面/远山进入画面）；近景改选带贯通螺栓/法兰/盲板的连接处；新增 `context` 机位（更松构图展示场地关系）。重拍 12 张截图与录屏。
5. **过程中真实失败/修正**（见 `iterations/round3-site-v1-pipe-far.jpg`）：第一版切面墙是"积木块 + 顶盖薄板"，读成砖墙/瓦楞；第二版出现孤立立柱状"牙齿"；前景硬边水池读成平面贴花；倾斜层理透镜探出墙面形成悬浮薄片（已删除）。最终改为：连续水平层带（逐层单一前后偏移、按层厚权重变化）+ 平滑阶地顶 + 湿地面上的柔和浅水光泽 + 无探出透镜。

仍未解决（诚实保留）：切面墙仍是 box 拼装的简化 proxy，近看是块体而非真实地层侵蚀；地面大面积仍偏平；水面只有光泽/湿痕，没有反射；表面变化在远景几乎不可见，整体仍偏"干净模型渲染"。这些需要 G01 地层/材质 v0.2 与作者艺术方向判断，本线程不越界。

---

## 8. 失败案例与已知限制

真实失败（未隐藏）：见 §7 pass 3 的场地/水的三轮修正（积木墙、牙齿、硬边水池、探出透镜），对照图 `iterations/round3-site-v1-pipe-far.jpg` 与最终 `iterations/round3-site-v2-*.jpg`；pass 1/2 的失败记录保留在 §7 与旧对照图。

已知限制：

- **不做结构力学分析，不声称工程承载安全**；锚点/构件是研究构造。
- **场地切面/湿地/浅水/远山是 study proxy**，由适配器用 box/plane 拼装、平面色板绘制，明确不是 G01 地层生成器输出，也不是正式世界内容；HUD/代码/README 均标注 `proxy`。
- pipe 的 host 块、塔架/平台基座与侧壁切面局部穿插，是研究代理的"并入切面"处理，不是精确地形/结构接口。
- 未生成 G02 的网/索几何；只导出标准锚点供 G02 挂接，尚未与 G02 线程真实联调。
- 材质为程序化 canvas 贴图 + 共享 triplanar 世界映射；无 DCC 资产、无真实扫描/烘焙、无锈蚀贴花；磨损为逐顶点色，分辨率受几何顶点限制（但足以在近景读到边缘/节点旧化）。
- 只有 box/cylinder/torus/sphere 四种基础几何；无焊缝/倒角/管口壁厚开口等几何细节；法兰近景仍可见分段棱面（径向 32 段）。
- 场地 proxy 增加约 150–200 独立 mesh（draw calls far 383–543）；未做合并/LOD；headless 页面 fps 60–110，非 GPU 基准。
- 浏览器证据只在本机 headless Chrome 158 验证；未测 Firefox/Safari/移动端/低端 GPU。
- 视觉品质仍是研究级：本轮明显改善了场地关系与塔架剪影、补了表面与局部磨损，但材料质感/表面痕迹/画面气质仍明显弱于参考分镜，**不能算艺术验收通过**。

---

## 9. 对照 G03 验收表自评

| 验收项 | 自评 | 依据/保留 |
| --- | --- | --- |
| 拓扑：杆件连接实际节点，无无效引用/零长度 | **通过（技术）** | 17 项 Node 测试 + validateAssembly + 浏览器复跑 |
| 装配：接环、板件、支撑方向与宿主几何正确对应 | **通过（技术+目视）** | 连接类型派生硬件；近景截图 02/05/08；锚点距真实几何 ≤0.2m 测试；法兰贯通螺栓可见 |
| 参数传播：改跨度/节点位置后相关构件同步调整 | **通过（技术+录屏）** | 三预设 key node 传播测试（含新增塔架管架/铺板/托架）；浏览器 hash/杆件长度变化；15 s 参数录屏 |
| 细节：接缝、粗细、构件层级具有辨识度 | **部分通过，仍需艺术判断** | 三级构件 + 三级 sage 绿 + 深色节点件 + 贯通螺栓/盲板/接环/焊缝环；近景可读；但表面质感/痕迹仍不足 |
| 复用：输出标准锚点，可被 G02 消费 | **通过（接口）** | 标准 JSON、单位法线、在包络内、位于真实几何；pipe 6 / tower 9 / platform 5；页面按钮 + 调试层 + 截图 10/11；未跨线程联调 |
| 性能：重复构件合理实例化/合批 | **通过（技术）** | instanced 108/304/186 parts，批次 9/9/8；三角面 13.9k/24.2k/9.8k |
| 形态多样性 | 有把握 | 三预设拓扑/连接类型/剪影明显不同；塔架加了外扩基座+附属管架 |
| 视觉品质（Review 30%） | **没把握/偏低（本轮有改善）** | 场地/剪影/表面/机位均有改进，但仍达不到参考分镜的纸质/矿物物质感；最终由作者判断 |
| 可控性 | 有把握 | 参数/HUD/机位/锚点/导出 config/JSON；非法值拒绝并提示 |
| 组合能力 | 有把握（接口） | 纯数据输出 + 标准锚点 + views/bounds/stats；未做真实合成场景 |

---

## 10. 复现方式

```bash
cd /Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly

# 1) 预览（后台作业；确认 4362 端口）
GRAYBOX_FINAL_PORT=4362 node scripts/preview-final.mjs

# 2) 内核测试
node --test graybox-mvp/tests/assembly.test.mjs

# 3) 真实浏览器证据（12 张截图 + 录屏 + manifest + result）
PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
  node graybox-mvp/tests/g03-assembly-browser.mjs

# 4) 页面手检
open http://127.0.0.1:4362/final/studies/g03-assembly/index.html
#   可切三预设、调参数、开关附件、far/near/context/orbit、anchors 调试层、导出 config 与 anchors JSON
```

确定性：内核无 `Math.random`/时钟；同 seed+参数输出逐值一致。场地 proxy 只依赖 preset 名（适配器内确定性 hash），不随参数抖动。

---

## 11. 下一步建议

1. 作者只审 `shots/01–12` 与录屏，判断"绿色钢塔 + 白色管道 + 橙色接环 + 浅色切面场地"的空间语言是否成立；若继续，下一轮应优先材料质感与场地自然度。
2. 与 G01 线程对齐：用真实地层/材质能力替换本 study 的场地 proxy（本线程不实现 G01）。
3. 与 G02 联调：用导出的 tower ring/clamp 锚点挂网/索，验证跨生成器组合。
4. 组件库化 joint realization；场地 mesh 合并/LOD；必要时引入 DCC/bake 资产以提高近景材质。
5. 保持纯数据输出与测试/证据同步；不要用合成图或未运行的结果替代真实截图/测试。
