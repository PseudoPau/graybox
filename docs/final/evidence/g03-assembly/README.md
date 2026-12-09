# G03 — Assembly 构造生成器 · 研究证据

2026-12-09 · DSH 02 · 分支 `study/g03-assembly` · 基线 `f8c391ab7696cf4030893f21d0ecd96be796bede`（origin/codex/world-building-system）· 实验端口 4362

**状态：已实现 + 技术验证 + 真实 Chrome 远景/近景截图与参数变化录屏；尚无作者/ChatGPT 艺术验收，也不代表真实工程承载能力。** 本目录所有 PNG 都是实机渲染截图（headless Chrome），不是参考图或合成图；录屏是真实 CDP screencast。

---

## 0. 交付摘要（对照 PROTOCOL §9）

| 项 | 值 |
| --- | --- |
| 分支 | `study/g03-assembly` |
| commit SHA | `46455b1a4fe4c1dc127a07c3791c66da6fe9f26e`（代码 + 本证据目录；本 README 的 SHA 补记提交见 `git log -1`） |
| 基线 SHA | `f8c391ab7696cf4030893f21d0ecd96be796bede` |
| 是否已 push | 已 push：`origin/study/g03-assembly`（`git push -u origin study/g03-assembly`，普通 push，未强推、未合并） |
| 改动目录 | `graybox-mvp/public/final/toolkit/assembly/`、`graybox-mvp/public/final/studies/g03-assembly/`、`graybox-mvp/tests/assembly.test.mjs`、`graybox-mvp/tests/g03-assembly-browser.mjs`、`docs/final/evidence/g03-assembly/` |
| 实验页 | `http://127.0.0.1:4362/final/studies/g03-assembly/index.html`（可加 `?preset=lattice-tower&camera=near&anchors=1&ui=0`） |
| 启动命令 | `cd /Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly && GRAYBOX_FINAL_PORT=4362 node scripts/preview-final.mjs` |
| 内核 | `graybox-mvp/public/final/toolkit/assembly/kernel.mjs` v0.1.0（纯 JS，无 Three/DOM 依赖） |
| 页面适配器 | `graybox-mvp/public/final/studies/g03-assembly/lab.js` |
| Node 测试 | `node --test graybox-mvp/tests/assembly.test.mjs` → **17 tests / 17 pass / 0 fail** |
| 浏览器证据 | `PLAYWRIGHT_MODULE=… node graybox-mvp/tests/g03-assembly-browser.mjs` → **PASS**，9 张 1440×960 截图 + 15.2 s 录屏（423 真实捕获帧），0 console/page error |
| 复现 | 相同 seed+参数两次独立调用输出 SHA-256 完全一致（`reproducibility.json`，三个预设均 `identical: true`） |

---

## 1. 创作目标与实际做法

G03 是 Graybox 中人工性的主要来源。本实现是**图驱动构造系统**，不是建筑立面生成器、也不是随机撒螺栓：

- **Node**：连接点/支撑/外部接口；**Edge**：杆件、管道；**Joint**：实际连接类型；**Attachment**：平台、梯子、栏杆、托架、阀组、吊装、基座等装配件。
- 几何与节点细节由**连接类型派生**：法兰由管径派生法兰盘/垫圈/螺栓圈；接环（rust coupling）派生套环、环体、分段凸耳与径向螺栓；鞍座派生钢鞍体/腹板/U 形夹带；节点板派生节点块、交叉节点板与螺栓；底座派生灌浆垫/底板/地脚螺栓；眼环（G02 锚点）派生安装板 + 焊接吊环。
- 所有节点坐标集中声明，杆件/节点硬件/附件/包络都由节点位置推导——因此移动 key node 会同步改变相关杆件长度、节点细节、附件与相机包络（见 §5 测试）。
- 三个预设拓扑与连接类型明显不同（不是只改 seed/尺寸/颜色）。

代码/参数/输出契约详见 `graybox-mvp/public/final/toolkit/assembly/README.md`。

---

## 2. 测试命令与真实结果

### 2.1 Node 内核测试

```bash
cd /Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly
node --test graybox-mvp/tests/assembly.test.mjs
```

真实结果（2026-12-09，本机）：`tests 17 / pass 17 / fail 0 / duration ≈ 2.2s`，完整输出见 [`test-results-kernel.txt`](test-results-kernel.txt)。覆盖：

- 图引用完整性：edge 端点存在、无自环/零长度、length 与节点距离一致；joint/attachment id 唯一；每个 part 的 `source` 都能回指真实 edge/joint/attachment；
- 确定性：同 seed+参数两次输出 `JSON.stringify` 完全一致；换 seed 会改变 authored layout 且仍通过校验；
- 包络：bounds 有限、min≤max、落地（min.y≈0）；part 平移/四元数有限且单位化；
- 参数传播：管道 key 节点、塔架悬挑臂端、平台梁端在 keySway/keyLift/span 下移动，相关杆件/节点硬件/附件/锚点同步、外部接口保持不动；
- 锚点：id 唯一、normal 单位、在包络内、每个锚点距真实几何 ≤0.2 m（不是 UI 标签）；管道有 clamp/ring 锚点，塔架有 node/ring + clamp 锚点；`exportAnchors` 为 JSON-safe 且只是拷贝；
- 非法输入：未知 preset/参数、越界、NaN、非整数的 seed/levels、奇数 ringBolts、非布尔开关等全部抛错（不静默夹取）；域边界值仍可用；
- 预算：最重参数组合（span14/levels5/ringBolts12/detail high 等）三预设均 ≤ 上限（最大 657 parts / 25,256 tris），超限抛错；
- 实例化统计：`instances>0`、`batches>0`，`drawCallsEstimate = parts − instances + batches`；
- 预设差异：三个预设的 role/joint/attachment 签名两两不同（pipe 无 leg、tower 有 nodeSplice/pipeBracket、platform 有 clevis/mastCap）。

### 2.2 真实浏览器证据

```bash
cd /Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly
# 先启动 4362 预览（后台作业）
PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
  node graybox-mvp/tests/g03-assembly-browser.mjs
```

真实结果：`status: PASS`，浏览器 = 系统 Chrome 158.0.8127.108（`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`，headless），viewport 1440×960 @1x，0 console/page error。完整输出见 [`test-results-browser.txt`](test-results-browser.txt)、[`result.json`](result.json)、[`manifest.json`](manifest.json)。

注：`manifest.json` 的 `workingHead` 记录的是证据生成时的 HEAD（基线 `f8c391a`），因为截图/录屏在提交前生成；代码与证据的实际提交 SHA 为 `46455b1`（本 README 的 SHA 补记提交见 `git log -1`）。

浏览器检查项：三预设均生成 >150 parts / >5000 tris、真实渲染出 InstancedMesh、渲染 instance 数不超过内核统计；三预设 far/near 机位；锚点 JSON 格式/有限/单位法线/在包络内；参数传播（keySway 后 key node 与关联杆件改变，非法 span 被拒绝，回到原参数得到相同构造 hash）；刷新页面同 seed/参数复现同一构造 hash；15.2 s 参数变化录屏（423 真实捕获帧，148 个参数采样点）。

---

## 3. 截图与录屏（绝对路径）

所有截图为 1440×960 真实 Chrome 渲染；相机/参数/stats/锚点数记录在 `manifest.json` 对应条目中。

| # | 文件（绝对路径） | 预设/机位 | 说明 |
| --- | --- | --- | --- |
| 1 | `/Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/shots/01-pipe-assembly-far.png` | Pipe Assembly / far | 完整管段：两端混凝土宿主、双支墩鞍座、阀门支管、弯头接环、门架吊夹、检修走道 |
| 2 | `.../shots/02-pipe-assembly-near.png` | Pipe Assembly / near | 近景连接：鞍座/夹带、法兰、rust 接环、吊夹、走道、栏杆、阀组 |
| 3 | `.../shots/03-lattice-tower-far.png` | Lattice Tower / far | 四腿塔架、X 斜撑、节点板、地脚、梯子、顶部平台、设备箱、穿塔管道、悬挑吊臂 |
| 4 | `.../shots/04-lattice-tower-near.png` | Lattice Tower / near | 近景：节点板/螺栓、悬挑臂、滑轮吊钩、栏杆、平台格栅 |
| 5 | `.../shots/05-cantilever-platform-far.png` | Cantilever Platform / far | 悬挑受力关系：A 架、主梁悬挑、压杆、锈色拉杆、双桅杆、配重、样本球 |
| 6 | `.../shots/06-cantilever-platform-near.png` | Cantilever Platform / near | 近景：样本托架/托环/滚轮、格栅、栏杆、梁端节点板 |
| 7 | `.../shots/07-lattice-tower-anchors.png` | Lattice Tower / far + anchors | 锚点调试层：4 个顶部 G02 环 + 吊臂环（橙）、2 个管道夹箍环（红），含法线方向 |
| 8 | `.../shots/09-lattice-tower-anchors-near.png` | Lattice Tower / near + anchors | 悬挑臂端眼环锚点近景（G02 挂点实例） |
| 9 | `.../shots/08-lab-ui-stats.png` | Lattice Tower / far + UI | 实验页 HUD：预设/参数/连接/附件开关、stats（parts/instances/batches/nodes/edges/joints/anchors/tris/verts/calls/bounds/hash） |

录屏（绝对路径）：

- `/Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly/docs/final/evidence/g03-assembly/g03-assembly-params.webm`
  - 15.2 s，VP8 WebM，1152×768，423 帧真实 CDP JPEG screencast（timestamps 重采样到 30 fps，帧率不是 GPU 性能测量）。
  - 内容：Cantilever Platform 连续参数变化——keyLift −0.30→+0.55→+0.12，keySway 0→−0.85→+0.85→+0.20；梁端/铺板/栏杆/拉杆/压杆/样本托架同步变化，相机随包络自动重新取景。
  - 采样记录：[`video-samples.json`](video-samples.json)（148 点，时间/参数/包络）；运动配置：[`config-cantilever-platform-motion.json`](config-cantilever-platform-motion.json)。
  - 从录屏中抽取的连续帧（用浏览器 `<video>` seek + canvas 抽取，不是重新渲染）：`frames/params-01s.png`、`frames/params-08s.png`、`frames/params-14s.png`。

两轮视觉迭代的对照截图：`iterations/round1-pipe-far.png`、`iterations/round1-tower-far.png`、`iterations/round2-pipe-far.png`、`iterations/round2-platform-far.png`（见 §7）。

---

## 4. 三个预设：名称、关键参数与差异

| 预设 | key params（默认） | 拓扑/连接方式差异 | 对应截图 |
| --- | --- | --- | --- |
| **Pipe Assembly** | seed 812, span 9, pipeScale 1, keySway 0, keyLift 0, ringBolts 6 | 线性管道路径：宿主 A→法兰→鞍座 1→带阀三通→鞍座 2→弯头/异径接环（key node）→门架吊夹→宿主 B；连接类型 = flange/saddle/tee/elbowCoupling/hangerClamp/hostCollar；节点 15 / 边 14 / 连接 15 / 附件 14 | 01、02 |
| **Lattice Tower** | seed 451, span 9（底宽 3.24m）, levels 4, bayHeight 2.1, keySway 0, keyLift 0 | 4 腿 × 4 层格构：16 腿段 + 20 水平梁 + 29 斜撑（3 面 X 撑、1 面交替单杆的不对称）、20 节点板 + 4 地脚 + 4 中部拼接环、顶平台/栏杆/设备箱/梯子、穿塔短管（2 个管夹支架）、悬挑吊臂 + 滑轮吊索；节点 26 / 边 70 / 连接 31 / 附件 10 | 03、04、07、08、09 |
| **Cantilever Platform** | seed 1290, span 9（悬挑 3.78m）, keySway 0, keyLift 0 | 双 A 架 + 深主梁悬挑 + 2 根混凝土基座压杆 + 2 根锈色拉杆回双桅杆 + 背拉索 + 随梁线倾斜的格栅 + 三面栏杆 + 梯子 + 样本托架（托环/滚轮/纸样球）+ 配重；连接类型 = clevis/gusset/mastCap/eyeLug/basePlate；节点 18 / 边 18 / 连接 20 / 附件 17 | 05、06、录屏 |

三个预设的 `span` 语义不同（见 kernel README 表格）：pipe 为管段水平长度，tower 为底宽 = 0.36×span，platform 为悬挑长度 = 0.42×span。所有参数的域、默认值与作用在 kernel README 中列出并在测试中验证。

---

## 5. 标准锚点（G03 → G02 复用接口）

`exportAnchors(result)`（页面按钮 “anchors JSON (G02)”）返回纯 JSON：

```json
{
  "id": "tower.ring.02",
  "kind": "ring",
  "position": [1.503962, 8.198, 1.503962],
  "normal": [0.707107, 0, 0.707107],
  "radius": 0.107812,
  "meta": {
    "host": "lattice-tower",
    "note": "study construction anchor; not engineering capacity",
    "attachment": "G02 eye lug"
  }
}
```

- 格式与 PROTOCOL §4 一致（id/kind/position/normal/up 可选/radius/meta）；`normal` 单位向量、指向连接外侧；`position` 位于真实连接几何上（测试断言距实际几何 ≤0.2 m）且在包络内；`up` 目前省略。
- 默认锚点：pipe 6（3 clamp + 1 ring + 2 surface）；tower 7（2 clamp + 5 ring，含 4 个顶部网片挂点 + 吊臂端）；platform 5（2 node + 3 ring，含 2 个桅杆顶 + 托架环）。
- 页面 `?anchors=1` 打开调试层：环 + 法线；截图 07/09 即该层。调试色为诊断色（蓝/橙/红/绿），不属于作品色板。
- 每个预设的完整锚点数组（含锚点坐标）在 [`reproducibility.json`](reproducibility.json) 的 `presets.*.anchors` 中。

---

## 6. 实例化/合批与几何数据（实测）

重复硬件（六角螺栓/地脚螺栓/螺母、接环分段凸耳、栏杆立柱与柱脚、梯子横档与支撑、格栅条、短撑）标记 `instanced: true`，由 study 适配器按 `(geometry, material)` 合并为 InstancedMesh；独有构件逐件 Mesh。实测（headless Chrome 1440×960）：

| 预设 | parts | instanced parts | InstancedMesh 批次 | 三角面（内核=实际渲染） | 渲染顶点 | 真实 draw calls（far shot） | 包络 (m) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Pipe Assembly | 232 | 108 | 7 | 13,520 | 14,202 | 133 | 11.92 × 4.00 × 4.29 |
| Lattice Tower | 509 | 265 | 8 | 21,340 | 27,066 | 254 | 5.82 × 9.30 × 5.41 |
| Cantilever Platform | 384 | 186 | 8 | 9,776 | 14,668 | 208 | 4.25 × 4.17 × 7.93 |

说明：内核 `stats.triangles` 由基础几何解析计算，与 Three 实际渲染三角面**完全一致**（上表）；内核 `stats.vertices` 是估算值（10k–21k），渲染顶点以上表为准。`drawCallsEstimate` 见 kernel README，真实 calls 比估算略高（几何缓存分组与阴影 pass 计数口径不同）。

真实 Chrome 上的画面帧率（页面内 fps 统计，非 GPU 基准）：headless 约 70–140 fps（1440×960，无 vsync 上限），仅供稳定性参考。

---

## 7. 两轮真实渲染迭代记录

### 第一轮（round 1）

- 看到的：三预设都能工作，但整体像 CAD 玩具：相机自动取景过松（结构只占画面 ~50%）；管道远景的坡道式空背景上出现"漂浮薄板"（失败的远景阶地块尝试）；空白区域大、对比弱；弯头处的门架有两根斜撑横穿管身显得杂乱；塔架顶部被裁切；样卷端面在近景中发黑（钢端板把纸卷端面盖成黑圆盘）；梯子支撑件方向错误（竖直薄片悬空）。
- 改的：用"投影包络角点二分求解距离"替代包围球估算，自动取景贴合且随参数自适应；删除失败的阶地块，改为干净浅色地面 + 接触阴影 + 远景由雾/渐变收束；删除门架冗余斜撑、降低横梁高度；把 blank flange 的锈色盖改为暖白盲板 + 锈色环；样卷改为纸样球（任意角度可读）；修正梯子支撑方向；修正 eye lug 环朝向（竖直吊环）；给管道加下挂检修导线与接线盒、给塔架加下部导线与接线盒（有明确用途的细部）。
- 对照：`iterations/round1-pipe-far.png`、`iterations/round1-tower-far.png`。

### 第二轮（round 2）

- 看到的：取景与整体空间关系明显改善；但近景被门架立柱的节点板"大平板"挡住（像漂浮广告牌）；塔架悬挑臂端眼环+吊滑轮+节点板堆在一起成一块"砖头"；样本托架侧板过大、样卷仍然是暗端面；结构材质仍然偏平；远景结构偏小。
- 改的：节点板支持局部尺寸倍率（门架/走道节点板缩小，塔架保留完整节点板）；吊装滑轮移到悬臂臂内侧，臂端只保留小节点板 + 眼环；样本托架重做（托环/滚轮/纸样球、侧板缩小），托环下移；把管/钢/混凝土/纸的材质加入共享微粗糙度/凹凸细节（adapter 侧 shading aid，非 kernel UV）；提高主光/环境对比、接触阴影、roughness 层级（leg/beam/secondary 三级 sage 绿 + 深色节点件）；远景取景进一步收紧；补 4 个顶部 G02 眼环、加宽调试锚点标记，增加 anchors 远景/近景截图。
- 对照：`iterations/round2-pipe-far.png`、`iterations/round2-platform-far.png`；最终：`shots/*`。

仍不满意但未继续（诚实记录）：整体仍偏"干净的建筑模型渲染"，没有参考图那种纸张/矿物材料质感与表面痕迹；近景构件表面仍是大色块；塔架顶部平台/栏杆在远景中偏细弱；远景负空间较大。这些需要材质系统 v0.2/G01 级材质与作者艺术方向判断，不应由本线程继续自作主张加装饰。

---

## 8. 失败案例、退步与已知限制

真实失败（均未隐藏）：

1. **浏览器脚本首次运行时挂起**：脚本没有 `browser.close()`，Playwright 保持事件循环导致进程不退出；已修复（finally 关闭 context/browser），并把视频循环的两次 `setParam` 合并为一次批量重建。
2. **远景"漂浮薄板"**：第一版为了让场景不空，在适配器里放了 3 块远景阶地薄板；实际渲染中因地面同色、阴影不可见，读成悬浮平板（`iterations/round1-*` 可见），已删除。这是一次失败的场景填充尝试，记录在案。
3. **样卷端面发黑**：纸卷轴沿 X、相机在 +X，端面盖了 steelDark 圆盘 → 远景像黑洞；已用纸样球替换。
4. **梯子支撑件悬空**：支撑盒长轴方向映射错误，渲染成竖直薄片悬在梯子旁；已改为沿法线的水平撑杆。
5. **回退**：没有任何"漂亮但伪造"的补救——删除的东西就写明删除了；没有把参考图或 AI 图当截图。

已知限制：

- **不做结构力学分析，不声称工程承载安全**；锚点/构件是研究构造。
- pipe 预设的混凝土"宿主块"和 study 页的场地/接触阴影是**研究代理**，不是 G01 地层输出，也不是正式世界内容。
- 未生成 G02 的网/索几何；只导出标准锚点供 G02 挂接。参考图里的网/纤维不在本线程范围内。
- 材质是内核导出的平涂 PBR 色 + study 适配器的共享微凹凸；无 UV、无贴图、无锈迹/磨损贴花、无 DCC 资产；无焊缝、倒角、管口壁厚开口等几何细节。
- 只有 box/cylinder/torus/sphere 四种基础几何。
- `detail: low` 与 `high` 只改变径向分段，细节层级主要靠构件粗细/连接件数量；未做 LOD。
- 浏览器证据只在本机 headless Chrome 158 上跑过；未测 Firefox/Safari/移动端/低端 GPU；页面 fps 不是 GPU 性能测量。
- 视觉品质是研究级：结构逻辑、构件层级、连接细节可读，但材料质感/表面痕迹/构图气质仍明显弱于参考分镜，**不能算艺术验收通过**。

---

## 9. 对照 G03 验收表自评

| 验收项 | 自评 | 依据/保留 |
| --- | --- | --- |
| 拓扑：杆件连接实际节点，无无效引用/零长度 | **通过（技术）** | 17 项 Node 测试含图引用/零长度/length 一致性；validateAssembly；浏览器复跑无错 |
| 装配：接环、板件、支撑方向与宿主几何正确对应 | **通过（技术+目视）** | 连接类型派生硬件（法兰/接环/鞍座/节点板/地脚/眼环/吊夹）；近景截图 02/04/06；锚点距真实几何 ≤0.2m 测试 |
| 参数传播：改跨度/节点位置后相关构件同步调整 | **通过（技术+录屏）** | 三预设 key node 传播测试；浏览器 hash/杆件长度变化；15.2s 参数录屏；相机随包络自适应 |
| 细节：接缝、粗细、构件层级有辨识度 | **部分通过，仍需艺术判断** | 三级构件粗细 + 三级 sage 绿 + 节点件深色 + 锈色接环/拉杆 + 螺栓/格栅/栏杆/梯子/导线；远端可读剪影，近端可读连接；但表面质感/痕迹不足，最终是作者审美判断 |
| 复用：输出标准锚点，可被 G02 消费 | **通过（接口）** | 标准格式 JSON、单位法线、在包络内、位于真实几何；各预设 5–7 个；页面按钮 + `?anchors=1` 调试层 + 截图 07/09；尚未与 G02 线程做真实联调（跨线程 review 再做） |
| 性能：重复构件合理实例化/合批 | **通过（技术）** | instanced 108/265/186 parts，批次 7/8/8；渲染 instance 数与内核一致；三角面 13.5k/21.3k/9.8k；真实 calls 133/254/208 |
| 形态多样性（Review 维度） | 有把握 | 三预设拓扑/连接类型/剪影明显不同（管道线 / 四腿格构 / 悬挑受力） |
| 视觉品质（Review 维度 30%） | **没把握/偏低** | 见 §7 结尾与 §8 限制；这是第一版研究级结果 |
| 可控性 | 有把握 | 页面参数/HUD/导出 config/锚点 JSON/preset 切换；非法值拒绝并提示 |
| 组合能力 | 有把握（接口） | 纯数据输出 + 标准锚点 + `views`/bounds/stats；G02 可直接消费；尚未做真实合成场景 |

---

## 10. 复现方式

```bash
cd /Users/zhwei/Documents/dev/graybox-worktrees/g03-assembly

# 1) 预览（后台作业；确认 4362 端口）
GRAYBOX_FINAL_PORT=4362 node scripts/preview-final.mjs

# 2) 内核测试
node --test graybox-mvp/tests/assembly.test.mjs

# 3) 真实浏览器证据（截图 + 录屏 + manifest + result）
PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
  node graybox-mvp/tests/g03-assembly-browser.mjs

# 4) 页面手检
open http://127.0.0.1:4362/final/studies/g03-assembly/index.html
#   可切三预设、调 span/levels/keySway/keyLift/ringBolts、开关附件、far/near/orbit、
#   anchors 调试层、导出 config 与 anchors JSON、reset
```

确定性：内核无 `Math.random`/时钟；同 seed+参数输出逐值一致（`reproducibility.json` 中三预设 full-output SHA-256 两次相同）。

---

## 11. 下一步建议

1. **与 G02 联调**：用本生成器导出的 tower ring/clamp 锚点，在真实组合场景中挂 G02 的网/索，验证跨生成器组合（G02 线程负责其几何）。
2. **材质升级**：复用 WB03 material v0.2 的宏观/介观/微观分离思路，给钢/管/混凝土做克制锈蚀与涂层磨损（本地图/选择性遮罩），不要靠加噪声。
3. **场景合成**：把已验证的 assembly + G01 地层/浅水 + 光/雾组成一个小型合成场景（D048 WB04/WB05 方向），检查远景/中景/近景层次与真实接触阴影。
4. **组件库化**：把 `joint` realization 抽成可配置的组件描述（如 flange bolt count/尺寸/材料），供世界场景按需选择；保持纯数据输出。
5. **作者审查**：请作者仅看 `shots/01–09` 与录屏，判断剪影/比例/细节密度是否接近航行分镜的"绿色钢塔 + 白色管道 + 橙色接环"语言；再决定是否继续质感与构图迭代。
