# G04 — Fold · evidence / 证据

2026-12-09 · DSH 03 / DSH 03 · 独立生成器研究线程（Graybox Generator Research Protocol / G04）
分支 `study/g04-fold` · 基线 `f8c391ab7696cf4030893f21d0ecd96be796bede`（`origin/codex/world-building-system`）

> 这是**真实渲染的研究证据**，不是艺术验收。技术测试通过、截图存在，都不等于作者接受。
> 所有截图与录屏来自本 worktree 的真实 Chrome + WebGL 渲染，未使用参考图、AI 图或后期合成。

## 0. 交付摘要

| 项 | 内容 |
| --- | --- |
| 分支 / 基线 | `study/g04-fold` / `f8c391ab7696cf4030893f21d0ecd96be796bede` |
| 是否 push | 见最终报告（`git push -u origin study/g04-fold`，不合并、不强推） |
| 核心模块 | `graybox-mvp/public/final/toolkit/fold/kernel.mjs`（纯 ES module，无 THREE/DOM，v0.1.0） |
| 模块文档 | `graybox-mvp/public/final/toolkit/fold/README.md`（算法、参数域、薄壳/UV/撕裂/卷曲策略、限制） |
| 实验页 | `graybox-mvp/public/final/studies/g04-fold/index.html` + `lab.js` + `textures.js` |
| 启动 | `cd /Users/zhwei/Documents/dev/graybox-worktrees/g04-fold && GRAYBOX_FINAL_PORT=4363 node scripts/preview-final.mjs` |
| URL | <http://127.0.0.1:4363/final/studies/g04-fold/index.html> |
| Node 测试 | `node --test graybox-mvp/tests/fold.test.mjs` → **15 pass / 0 fail**（约 2.6 s） |
| 浏览器测试 + 证据采集 | `PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright node graybox-mvp/tests/g04-fold-browser.mjs` → **PASS**，0 console/page 错误 |
| 截图 | 16 张 1440×960（`screenshots/`）+ 3 张录屏连续帧 |
| 录屏 | `recording/paper-interior-enter-exit.webm`，**16.6 s**，997 帧真实 CDP screencast |
| 清单 | `manifest.json`（参数、相机、stats、全检查结果、文件大小与 sha256 前缀） |
| 采集原始输出 | `browser-result.json`（本次运行的 checks/screenshots/recording/errors） |

## 1. 三个预设

| 预设 | 构造 | 关键参数（默认） | 主要证据 |
| --- | --- | --- | --- |
| **Peeling Square** | 米白纸板（顶部折边、边缘撕口）立在地面上并略向后倾；黑墨纸的右下角沿一条斜向撕开线剥离，被撕开的角部真正抬离板面、卷成有半径和厚度的纸卷、伸进前方空间，露出浅色纸板、纸背印刷和投影；黑面保持大面积完整。 | `width 9, height 7, thickness .26, foldAngle .42, foldWidth .4, bend .35, curl .6, peel .8, tearPos .55, tearExtent .64, relief .35` | `peeling-square-far/near/scroll/hem.png` |
| **Folded Image** | 一张大幅印刷纸用两枚图钉钉在墙面上；上段柔性下垂，中段一条斜向锐折，右下角真实卷曲。**主视觉是程序化淡彩风景印刷**，图像随折面连续变形；坐标网格校准图只作为 UV 证据单独截图（`folded-image-test-grid.png`），不再作为 hero。 | `width 7.8, height 9.6, thickness .055, foldAngle .72, foldWidth .32, bend .55, curl .52, tearPos .7, tearExtent .3, relief .5` | `folded-image-far/near/detail/pins.png` |
| **Paper Interior** | 一整张印刷纸卷成可进入的大厅：两侧平折的“脚”、拱顶、两端撕裂开口、可观察者从外部连续进入内部再退出；内壁有一片揭层纸翼卷向室内，内部有暖光、吊挂的手绘纸片、长凳，开口外是淡彩水彩风景。 | `width 19, height 6.2, thickness .16, foldAngle .55, foldWidth .2, bend .5, peel .55, tearPos .5, tearExtent .6, relief .35` | `paper-interior-far/entry/inside/flap/threshold/exit.png` + 录屏 |

三个预设的形态、拓扑与空间尺度不同：A 是立面板材 + 边缘撕卷（~9 m）；B 是墙面悬挂的印刷面（~9.6 m 高）；C 是可步入的卷筒空间（19 m 长、6.2 m 拱高）。

## 2. 薄壳 / 厚度 / UV / 撕裂 / 卷曲 实现说明

- **闭合薄壳**：每个 surface 都是“上表面 + 下表面 + 沿真实边界环的侧壁”。中面 = 变形后的参数曲面，上下表面沿网格法线 `±thickness/2` 偏移，侧壁连接两者。侧壁使用独立顶点带，因此撕口边缘是锐利的、可看到厚度的纸层，而不是被平滑法线糊掉。侧壁有自己的 UV（`u`=沿边界弧长，`v`=0 正面→1 背面），实验页用它映射“纸层断面”纹理（暖白 + 极淡粉/蓝层线）。
- **厚度策略**：Peeling Square 板 0.26 m、墨纸按 `0.14 × thickness` 夹到 0.012–0.05 m；Folded Image 0.055 m；Paper Interior 壁 0.16 m、揭层纸翼 0.048 m。README 有完整表。
- **UV 保持**：每个顶点保留自己的纸面参数 `(i/nu, j/nv)`，没有任何变形后的重新投影。撕裂只是删除四边形，剩余顶点 UV 不变；同一 UV 同时给正面/背面材质，所以纸背的印刷标记会在被卷起后出现在正面可见的位置。`fold.test.mjs` 用“未变形 Folded Image 必须等于参数网格恒等映射”的用例证明 UV↔几何一一对应；Folded Image 近景截图可见网格/数字/文字跨折痕连续。
- **折叠**：曲率剖面 `κ(s)` → `θ=∫κ ds`，`X=∫cosθ ds`，`Y=∫sinθ ds`，在窄带内是弧长保持的锐折，在宽带内是柔性弯曲；曲率可沿纸面变化，所以折痕可以是斜的、会渐隐，而不是一张正弦曲面。实验页当前默认同时具有 ~56° 的斜向锐折和 ~11° 的柔性下垂。锐折的**着色法线**在折痕两侧做了单边法线拆分（几何仍闭合水密），因此折痕在近景读作折痕而不是圆弧。
- **卷曲**：同一积分器的另一端——大总转角集中在自由边附近，得到有真实半径和悬挑的纸卷；卷起区域是真实几何，有厚度、有内侧/外侧材质、有接触阴影。Peeling Square 的下边缘纸卷和 Paper Interior 内壁揭层纸翼都是同一族算子（分别沿边卷、沿墙下垂卷）。
- **剥离 / 揭层**：材料坐标从“剥离前沿”向自由边量取，再按曲率积分抬起、卷起；纸翼在连接边保持连续，被揭起的区域露出浅色纸板/内层。Paper Interior 的揭层纸翼就是把同一算子映射到内壁曲面上，形成“墙面揭起的一片纸”。
- **撕裂**：参数空间的不规则掩膜删除四边形（撕角、撕口、小洞、两端撕边），保留的四边形提取有向边界环；侧壁由这些真实边界环重建。闭合薄壳的撕口是真实拓扑边界，不是 alpha 贴图。极值参数下如出现“只在一点相连”的夹点，模块会局部补一个格并用文档说明；仍无法修复时抛错而不是静默画坏侧壁。
- **守恒的确定性**：seed + hash PRNG，无 `Math.random()`；相同参数两次生成逐值一致（Node 测试与浏览器内都验证）。

### 实验页可调参数与要求对照

| G04 要求 | 实验页控件 | kernel 参数 |
| --- | --- | --- |
| 折叠角度 | `fold angle` | `foldAngle` |
| 曲率 / 过渡宽度 | `soft bend` / `fold width` | `bend` / `foldWidth`（折痕过渡带宽；数值越小越锐） |
| 卷边程度 | `curl` / `peel` | `curl`（角部卷曲）/ `peel`（边缘剥离卷高、内壁揭层量） |
| 撕裂位置 / 范围 | `tear position` / `tear extent` | `tearPos` / `tearExtent` |
| 影响半径 | `fold width` + `tear extent`（折痕过渡带与撕边影响范围；本轮没有单独的 radius 参数，如实说明） | `foldWidth` / `tearExtent` |
| 厚度 | `thickness` | `thickness`（预设内部再派生板材/纸翼厚度） |
| 网格密度（低/中/高，带预算提示） | `grid` 下拉 + stats 里的 triangles / 400k 预算 | `quality` |
| 预设切换 / 测试图/风景图/纯色 | 预设下拉、`surface print` 下拉 | 预设 + 实验页材质层 |

## 3. 几何检查结果（真实运行）

`check:'full'` 在浏览器内对三个预设执行（`presetRuns.*.fullCheck`，`manifest.json` 可查）：

| 预设 | triangles | degenerate | boundaryEdges（闭合） | nonManifold | inconsistent | 采样自交（hits / 候选对） |
| --- | --- | --- | --- | --- | --- | --- |
| peeling-square | 71,232（board + ink-skin 两个闭合壳） | 0 | 0 | 0 | 0 | 0 / 120,000（每 surface） |
| folded-image | 44,312 | 0 | 0 | 0 | 0 | 0 / 120,000 |
| paper-interior | 55,972（rolled-shell + lining-flap 两个闭合壳） | 0 | 0 | 0 | 0 | 0 / 120,000 |

- 自交扫描是**有界、近似的**：空间哈希 + 三角形对测试，最多 120,000 候选对/面、共面接触不计。它是采样探针，不是“无自交”的数学证明。
- 进入/退出相机路径：对 Paper Interior 的 16 s 相机轨道取 97 个采样点，到最近表面的**最小净距 2.518 m**（`browser-result.json` 与 manifest 中 `checks`）。该净距只对生成器表面计算，不含实验页的吊挂纸片等 study 道具。
- 所有表面 signed volume > 0；正/背面绕序与各自材质分组一致（`fold.test.mjs` 中有材质分组绕序断言）。

## 4. 截图与录屏（绝对路径）

全部在 `/Users/zhwei/Documents/dev/graybox-worktrees/g04-fold/docs/final/evidence/g04-fold/` 下：

| 文件 | 内容 |
| --- | --- |
| `screenshots/peeling-square-far.png` | 预设 A 远景（3/4）：立板 + 大面积黑面 + 斜向角部剥离卷起 |
| `screenshots/peeling-square-near.png` | A 近景（3/4）：被撕开的角部抬起、卷边与纸层厚度 |
| `screenshots/peeling-square-scroll.png` | A 卷边细节：真实半径纸卷、纸背、纸板被遮住的阴影 |
| `screenshots/peeling-square-hem.png` | A 顶部折边与板材厚度 |
| `screenshots/folded-image-far.png` | 预设 B 远景（3/4）：淡彩风景印刷 + 锐折 + 柔性下垂 |
| `screenshots/folded-image-near.png` | B 近景：印刷图像跨折痕连续变形 |
| `screenshots/folded-image-detail.png` | B 锐折与右下角卷曲细节（风景印刷） |
| `screenshots/folded-image-test-grid.png` | B 坐标校准网格（仅 UV 证据，不作为主视觉） |
| `screenshots/folded-image-pins.png` | B 顶部钉接边缘细节 |
| `screenshots/paper-interior-far.png` | 预设 C 远景：外部看整张纸卷成的壳体 |
| `screenshots/paper-interior-entry.png` | C 入口：撕裂边缘 + 内部暖光 |
| `screenshots/paper-interior-inside.png` | C **内部视图**：暖光、吊挂纸片、长凳、开口外风景 |
| `screenshots/paper-interior-flap.png` | C 内壁揭层纸翼 |
| `screenshots/paper-interior-threshold.png` | C 门槛/入口边缘厚度 |
| `screenshots/paper-interior-exit.png` | C 从远端开口外回看壳体与暖光内部 |
| `screenshots/lab-ui.png` | 实验页 UI（参数/预设/stats/检查按钮） |
| `screenshots/tour-01-outside-approach.png` | 录屏 1 s 帧：外部接近入口 |
| `screenshots/tour-02-inside.png` | 录屏 8 s 帧：内部穿行 |
| `screenshots/tour-03-outside-return.png` | 录屏 16 s 帧：从远端开口外回看 |
| `recording/paper-interior-enter-exit.webm` | **16.6 s** 真实连续相机：外部→入口→内部→远端开口→外部回看，997 帧 CDP screencast 重采样 30fps |
| `iteration-1/*.png` | 第一轮真实渲染（保留失败/退步，见下） |

## 5. 两轮真实渲染迭代记录（含失败）

**Round 1**（`iteration-1/`）：第一版真实渲染。远看成立，但近看有三个硬问题：
1. 立面材质分组错误：`buildShell` 把前/后三角形**交错**写入同一 indices 区间，材质分组按连续区间分配 → 上半张正面显示成纸背、撕卷背面显示成墨色。首轮截图直接暴露（`r1-peeling-square-far.png` 里黑面变成"被白纸盖住"）。修复：前/后三角形分两个连续块输出，并新增“材质分组绕序/前后面法线互反”测试。
2. Paper Interior 的远端天空/风景板背面剔除，开口外是纯白背景。
3. 黑面用 `MeshStandardMaterial` 的高粗糙度高光在 bump 上形成石墨灰高光，不够“深黑”。

**Round 2**：修复材质分组、卷边改为沿下边缘的真实纸卷（此前撕角翻片会覆盖大半黑面、构图失衡）、黑面换用无高光 matte 材质 + 更细的纸纹 bump、黑面撕洞移到撕卷附近并加大不规则度、Paper Interior 增加内壁揭层纸翼（复用剥离算子）、内景暖光/吊挂纸片/长凳/远景水彩、锐折两侧单边法线拆分、相机与录屏路径重写。当前截图/录屏/检查均来自这一轮。

**Round 3 / lead feedback pass**（当前证据）：按 lead 的评审意见做一轮有边界的修改（未重写内核、测试保持）：
1. **Peeling Square**：把"底边卷边"改为**斜向角部剥离**——撕开线从底边斜切到右边，被解放的角部区域真正抬离板面并绕斜向撕开线卷起，卷高 ~1.2 m、有真实半径/厚度/纸背/投影；远/近景改为 3/4 机位，让"从表面到空间"的方向成为主读。黑面仍保持大面积完整。
2. **Folded Image**：默认 hero 改为程序化**淡彩风景印刷**（`textures.js` 的 `makeLandscapePrint`），图像随折面连续变形；原校准网格保留，但只在 `surface print = test` 时出现，并单独截图为 UV 证据。
3. **Paper Interior 背景深度**：远端开口外新增三层**真实几何的浅色纸质山脊**（z≈34/41/48 m），配合远景平面 backdrop 和雾，使内部→外部的接近过程有遮挡与有限视差；**限制**：远景仍是平面 study backdrop + 弱几何层，不是完整可漫游风景世界，视差有限，已在下方"已知限制"写明。
4. 取景：三个预设远景改为更 3/4、更收紧；近景对准撕边/纸层厚度（A）、折面与图像（B）、内部悬挂纸片与暖光（C）；`?ui=0`/`setUI(false)` 用于纯画面截图，HUD 单独一张 `lab-ui.png`。

已知的失败/退步也保留在 `iteration-1/`，不覆盖。

## 6. 真实测试命令与结果

```bash
cd /Users/zhwei/Documents/dev/graybox-worktrees/g04-fold
node --test graybox-mvp/tests/fold.test.mjs
# → tests 15 · pass 15 · fail 0 · duration ~2.6 s

GRAYBOX_FINAL_PORT=4363 node scripts/preview-final.mjs &   # 实验页
PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
  node graybox-mvp/tests/g04-fold-browser.mjs
# → status PASS；16 张截图；录屏 16.6 s / 997 帧；0 page/console/HTTP 错误
```

Node 测试覆盖：确定性（两次生成 deepEqual）、有限坐标、UV∈[0,1] 且每顶点一一对应、索引有效、无退化三角形、正/背面法线与材质分组绕序一致、焊接后闭合（boundaryEdges=0）、非流形/绕序不一致边=0、边界环闭合且相邻点相连、撕裂改变索引与边界长度、零剥离=平面/剥离产生真实离面高度、锐折 vs 柔性弯曲可区分且都产生空间深度、Paper Interior 尺度与相机走廊净距>0.8 m、非法输入抛错、参数极值合法、high 质量仍在 400k 三角预算内。

## 7. 对照验收表自评

| 项目 | 自评 | 依据 / 保留 |
| --- | --- | --- |
| 表征继承（测试图/文字随几何正确变形） | **通过（技术+视觉）** | Folded Image 网格/数字/文字跨折痕连续（近景截图）；黑墨面切成 ink-test 网格时可看 UV 在卷边处连续；UV 恒等测试。 |
| 折叠（可区分锐折与柔性弯曲） | **通过** | 同一张印刷纸上有斜向锐折（~56°，折痕法线拆分）与 ~11° 柔性下垂；测试区分两者空间深度；近景可见折痕。 |
| 撕裂（实际边界改变、有可见孔洞/分离边缘） | **通过** | 黑纸下边缘撕开 + 撕角 + 撕洞；Paper Interior 两端撕边；边界环数量/长度/索引数改变；闭合薄壳仍水密。 |
| 卷曲（真实翻卷和空间深度） | **通过** | 黑纸下边缘真实纸卷（真实半径、厚度、纸背、阴影）；内壁揭层纸翼；`peel depth` 测试。 |
| 几何（无退化面/明显翻面/意外自交） | **支持范围内通过** | 三预设 full check：0 退化、水密、绕序一致、采样自交 0。自交扫描是有界近似，不是证明；极值参数未穷举。 |
| 空间（至少一个预设可进入内部并连续退出） | **通过** | Paper Interior：87 个锚点/路径采样、相机轨道 16.6 s 真实录屏、最小净距 2.518 m；页面有 enter/exit 按钮、travel 滑杆、E/X/Space 键。 |

**未达到/没把握的点（诚实记录）**：
- 黑纸上的小撕洞在 medium 网格下有轻微块状感（增大网格或 high 质量会改善），我接受当前程度但这不是精致细节。
- Paper Interior 外壁的"印刷风景"看起来更像淡彩纸面/水痕而不是可读风景；可读的淡彩风景出现在两端开口与远景板上。我判断这符合"从平面进入空间"的方向，但**是否足够"看到一幅风景"需要作者判断**。
- 内部是"安静的大空间"方向，但室内道具（吊挂纸片、灯、长凳）是 study 布景，不是生成器输出；吊挂纸片作为组合关系是真实的（从内壁锚点垂下），但仍是研究道具。
- **Paper Interior 远景视差限制**：远端开口外是三层真实几何的浅色纸质山脊 + 一块平面远景 backdrop（+雾）。它提供有限的遮挡/视差和安静的大尺度和开口，但不是完整可漫游的风景世界；相机走出远端后回看时背景层在身后。这一点是研究布景的限制，不是生成器能力。
- 录屏是 1280×854（CDP 最大宽 1280）而不是 1440×960；截图是 1440×960。
- 相机净距只对生成器表面计算，不含吊挂纸片等道具；轨道从纸片之间穿过（真实渲染中无穿模，但没有把道具计入净距指标）。
- 只在 macOS + 系统 Chrome headless 验证；没有移动端/其他浏览器/性能基准。
- 没有做物理模拟、没有纤维级撕边、没有多层纸叠的层间接触；这些写在 README 限制里。

## 8. 组合接口 / 可复用性

- 输出是普通对象 + TypedArray + 语义化材质 key（`front`/`back`/`rim`），适配器只需 BufferGeometry + 材质映射；`surface.normals` 已给出（含折痕单边法线），adapter 不必重算。
- anchors 是真实几何位置（撕边中心、剥离前沿、纸卷、折痕中心、钉接点、内顶挂点），可被其他生成器/场景消费（PROTOCOL 锚点格式）。
- 三个预设中两个独立构造复用了同一族算子（卷曲、剥离：Peeling Square 与 Paper Interior 揭层纸翼），说明算子可组合而非一次性几何。
- 核心模块保持纯 JS（无 THREE/DOM），可 Node 端测试；预算与域校验在模块内。

## 9. 下一步建议（如果继续）

1. 把 Paper Interior 的外壁印刷改为**局部印刷带**（只有一段外壁像海报一样印风景，其余为纸色），让"风景→空间"的转译更可读；同时增加一个真正撕开的外壁窗口（真实开口，而不只是两端）。
2. 黑纸撕边加入纤维级细节：沿边界环生成极细的纸纤维条带（仍为真实几何，不影响水密），近景会更像纸。
3. 黑纸撕洞/撕边的网格自适应：在撕边附近细分（非均匀参数），消除块状感。
4. 给 Folded Image 增加一个"从平面走近、走进印刷面"的连续相机轨道：当相机贴近印刷面时画面展开为空间（例如印刷体逐渐被更近的纸层遮挡），验证"从图像到空间"的连续转译——这是 G04 的最终目标，本轮只做到"印刷面随几何真实变形"。
5. 把折痕/卷曲算子参数化为可复用的 `toolkit/fold` 公共函数（供其他生成器做局部折痕），并做一次跨生成器组合测试（例如与 G02 张力纤维的锚点相接）。

## 10. 证据文件清单

见 `manifest.json`：commit 信息、基线、URL、启动命令、浏览器、分辨率、每个预设的参数/相机/stats/全检查、截图列表与相机、录屏参数、以及每个证据文件的字节数与 sha256 前缀。
