# D090 · Experience Refinement · DSH 交付

**基线**：`dsh/d089-membrane-arrival@655c21c598f5336e224c7ea9f297907056be9c3d`。
**分支**：`dsh/d090-experience-refinement`（从上述基线建立；作者已原则上接受，作为下一轮集成基线；分支在确认后冻结，等待 Codex / Dot 集成及作者整体验收；不合并 main、不发布 Pages）。
**范围**：完整 0–17.86 正航/倒航走查 + 三项完成度修复。没有新增玩法、场景、藏品或交互方式；没有改材料场/全局架构、手稿、收藏、封存或全局事件接口。

## 1. 全程走查与前三项

方法：1440×900、1× 普通路线；正航 41 个停靠点用既有 `#hold` 停下取静帧，另录无 debug/无 seek 的完整正航+倒航 960×540 视频。D089 基线在 8031，D090 候选同一端口；对照基线的 `stills.json`、`voyage.json` 与候选同目录。

| 排序 | 问题（D089 基线） | 证据 | 影响 |
|---:|---|---|---|
| 1 | **T04 前景纸作 F-003/F-004 过大**：14.6 的描图纸把左侧画面切掉，15.4/15.6 的蓝晒图占满右下；D089 只把 F-005 接进膜缝 | `baseline/pos-14_6.png`、`pos-15_4.png`、`pos-15_6.png` | 最高：膜面到工作室的高潮段被两张前景纸遮住，构造关系读成“纸片贴镜头” |
| 2 | **T02 桥在 6.1–6.3 的石面透明叠影**：桥面石拱以半透明状态压在车轮/河岸上；D088 的“溶入线骨架”仍在，但叠影偏重 | `baseline/pos-6_2.png`、`pos-6_3.png` | 中高：位于前半程的中央转场，整屏叠影 |
| 3 | **T04 在 14.2–14.4 由旧开口漏出工作室**：房间先以灰色墙块出现，晚于膜缝的窗线才接管；D089 已记录为遗留 | `baseline/pos-14_2.png`、`pos-14_4.png` | 中：第二个空间提前出现，和“膜面是路”的读法冲突 |

未列入前三、未改的候选：F-005 在 15.8 仍偏大（但它是 D089 已建立的缝口纸作关系）；黑方块 8.6 的淡入、T03 其他材质、T02 线骨架形态均保留。完整正航/倒航观感看 `baseline/contact-sheet.png`、`final/contact-sheet.png` 和两侧的 full 视频。

## 2. 集中修复

### 1) F-003/F-004 的前景尺度

- `archive.template`：F-003 `span 1.75 → 1.25`，F-004 `span 1.73 → 1.25`，与 F-001/F-005 的工作尺度对齐。
- 不改位置、俯仰、roll、motion、作品 ID、采集停靠点、三根挂线和 F-005 的 D089 缝口关系。F-003/F-004 仍是同一批纸作、同一批纤维。
- 结果：14.6 的描图纸完整进入画面，不再切掉左下；15.4/15.6 的蓝晒图缩小到可与桌面/窗口并读的区域。点击仍为真实按钮（见下）。

### 2) T02 桥的石面消退

- `integration/banks.js`：`bridgeFadeValue = 1 - smooth((pos - 5.9) / .65)` → `1 - smooth((pos - 5.95) / .24)`。
- 保留桥的线拱骨架（`portalEvent` 和旧线层未动），只让石面在 6.2 前完成消退。6.0 仍有近石面，6.2 只见线骨架；不再出现 6.2 的大面积半透明石拱叠影。
- 取舍：D088 的溶入时间从 0.65 个航程单位缩短到 0.24；这是本轮最需要实现者/作者再看一眼的取舍。如果实机觉得过快，可以只调这一个常数，不影响纸作/房间修复。

### 3) T04 工作室的起始

- `archive.template`：`room.visible` 13.95 → 14.20，`roomFade` 从 `smooth((pos-13.95)/1.3)` → `smooth((pos-14.2)/.9)`。
- 目的：14.2 不再由旧开口先漏出灰色房间；14.4 的旧开口漏块消失，工作室仍从膜缝/开口里出现。D089 的膜缝、缝缘纤维、F-005 挂线均未动。
- 取舍：窗口线的完全显影略晚（14.4 更依赖缝缘纤维），但 studio 不再在缝口之外先“悬浮”出现。

## 3. 验证

- **构建**：`studies/d085/LivingArchive.html` 由 `integration/build.cjs` 重建（12,345,837 B）；`plan-data.js` 未变（4,827,956 B）。
- **契约/回归**：完整工作树上重跑 `contracts/check.cjs` → `68 works 71 parts`；`smoke.cjs` 六项通过（preserved manuscript / valley finds / manual ending and reset / overlapping directions and blur / braking and reversal / paused observation and retracing）；`d086-check.cjs` → `PASS reload, return, projection, reset and sealed lines`。
- **真实点击**（1440×900，普通路线，无 debug/seek）：F-003（描图纸）14.248、F-004（蓝晒图）15.248、F-005（底片）15.618、B-004（无尽之屋）17.268 全部可见且点击成功；计数 1/36→4/36。到 17.86 后打开收藏册、实际拖一笔、封存：run 2，`found` 含 F-003/F-004/F-005/B-004，`H-001` 的 `base=67`、`strokes=1`；第二航 2.39 处出现 `第 1 航的手稿` 按钮和 H-001 铜线，收藏册中有 `H-001 · 两张大陆`。原始记录：`evidence/d090/verify/verify.json` 及截图。
- **完整航行**：两边各录 960×540、无 debug/无 seek 的完整正航+倒航；D089 基线 135.282s/134.755s，D090 候选 135.280s/134.750s。两侧控制台只有 favicon 404。倒航另有 `baseline/full/reverse-contact-sheet.png`、`final/full/reverse-contact-sheet.png`。
- **性能**：见 `D090-PERFORMANCE.md`；1440×900 普通整程 D089/D090 中位数均为 16.7ms、p95 均为 33.4ms（D089 5511、D090 5707 个间隔，均值 24.716/23.841ms；完整数据在两个 `*-full.json`）。13.5–16.4 同法重测：D089 16.7/16.8ms，D090 16.7/16.8ms；D089 已交付文件里的旧 33.3ms 在本轮没有复现，报告里单独列出。没有把 fps 目标当作测量。
- **文件**：改动只剩 `archive.template`、`integration/banks.js`、重建的 `LivingArchive.html`；`D089_TEAR`、`stream-membrane.js`、`banks.js` 的纸作挂线逻辑和其他系统未动。

## 4. 取舍、已知问题与接口

- 未改 F-005 的尺度/位置/缝口关系；15.8 的底片仍是一块较大的前景纸作，但这是 D089 已建立的关系，本轮只处理未整合的 F-003/F-004。
- 桥在 6.1 仍有一小段透明过渡；速度是 D088 语义与本轮叠影修复的折中。若真实播放器认为变快，可保留线骨架、单独回调 `.65` 时间常数。
- 14.4 的工作室出现更依赖膜缝/纤维；未见旧开口灰块，但这是时间窗口调整，不是新增遮挡或修复几何。
- **接口**：没有新增全局 API、存档字段或手稿数据契约。D089 的 `D089_TEAR` / F-005 挂接路径、收藏/手稿/封存/事件接口保持原样；本次只是两个参数区和一个桥淡出常数。
- **未测**：Safari/iOS、真实 MacBook 屏幕、其他 GPU、触控板压力、长时间挂机/内存、软件渲染。全部证据是 macOS 15.8.3 / Chrome 159 headless / Intel UHD 630。

## 5. 复现

在仓库的 `studies/d085`：

```bash
# 一次性的干净依赖目录（精确版本；不依赖 /tmp/d088-deps）
npm install --prefix /tmp/graybox-d090-deps --no-audit --no-fund \
  --no-package-lock --save-exact three@0.187.0 esbuild@0.28.2
NODE_PATH=/tmp/graybox-d090-deps/node_modules node integration/build.cjs
python3 -m http.server 8031 --bind 127.0.0.1
# http://127.0.0.1:8031/LivingArchive.html
```

干净复现与依赖细节见 `D090-BUILD.md`；冻结确认与遗留分诊见 `D090-RELEASE-CHECK.md`。证据：`evidence/d090/{baseline,final,compare,verify,performance,scripts}`。两边的完整视频是 `baseline/full/{forward,reverse}.webm`、`final/full/{forward,reverse}.webm`；五点上下的对照是 `compare/top3-before-after.png`。

## 6. 交付状态

`dsh/d090-experience-refinement` 已按作者 2026-12-16 的“原则上接受”冻结为下一轮集成基线；本轮确认（石桥普通速度、干净构建、遗留分诊）见 `D090-RELEASE-CHECK.md`，构建细节见 `D090-BUILD.md`。不改产品代码，不合并 main、不发布 Pages；等待 Codex / Dot 集成及作者整体验收。
