# D089 · 膜面抵达工作室：DSH 切片交付

**交付分支**：`dsh/d089-membrane-arrival`（从 `dot/d089-finish@057fab9a7333e10618a0f6ea6a8d8b5618cf9606` 建；本切片只做一个提交，提交哈希见远端分支头和交付消息）。
**D088 唯一基线**：`dsh/d088-experience-finish@2690e6ace48e4e252c6bb7b881e32222f72df191`（即 `dot/d089-finish` 的父提交）。
**范围**：只改 T04 的 13.5–16.4。未合并 `main`，未发布 Pages，未扩馆藏/收藏册，未改观察输入或手稿数据模型。

## 结果

- 在普通速度、无 debug/seek 的 D088 录像上，14.4 是膜面内壁占满画面、失去可读尺度的位置；15.0 的窗/书架轮廓首次能辨认，15.4 才把窗、桌、书架读成同一个工作室。
- D089 在膜面自身开出一道与工作室窗线对齐的长缝：14.4 起缝口已显出窗/桌的片段，14.9 起能读出工作室，15.4 工作室完整落在缝口/开口后面。缝口由同一张膜面的方向、边和纤维系统构成，没有第二张膜、房间盒、叠加遮罩或瞬移。
- F-005（底片）移到 15.60，贴到同一道缝的远端；三根原有挂线改为落在缝口边缘，真实点击通过。此前 D088 在 16.2 悬在工作室左上角的大底片不再进入 16.2 画面；其余纸作不重做。
- 工作室淡入窗口从 14.85–15.70 提前到 13.95–15.25，让缝口里先有可读的窗线；不是全局提亮，没有改灯光、房间盒，也没有改现有膜面的半径/wrap/色值参数。**遗留观感**：14.4 左缘还可能透出原有开口中的一小块房间；14.4–14.9 仍应读作过渡/撕口，不应夸成已经完成的第二个世界。

## 证据

### 录制环境

macOS 15.8.3 / x86_64，Playwright Chrome 159 headless，1440×900，`--use-angle=metal --enable-gpu --ignore-gpu-blocklist`，状态渲染器为 `ANGLE (Intel, ANGLE Metal Renderer: Intel(R) UHD Graphics 630)`；普通 1× 路线；只用 `#begin/#hold/#reverse` 和进度 UI，录像无 debug、无 seek。软件渲染未在本轮重复测量；D088 的 SwiftShader 已低于 5 fps，不能拿它替代硬件结论。原始值在 `evidence/d089/environment.json`、两侧 `capture.json` 和 `stills.json`。

### 录像与截图

- D088 对照：`evidence/d089/baseline/{forward.webm,reverse.webm}`；`pos-13_5.png` 到 `pos-16_4.png`，五站是 `pos-14_4 / 14_9 / 15_4 / 15_8 / 16_2`，实际位置在 `stills.json`。
- D089 候选：`evidence/d089/final/{forward.webm,reverse.webm}`；同位置截图；实际位置在 `final/stills.json`。
- 五站并排：`evidence/d089/compare/five-stops.png`。D089 正向实际 13.501→16.402（21.582 s），倒向 16.435→13.500（21.959 s）；两侧控制台都只有 favicon 404。
- `markers.json` 是“第一处无尺度参照 / 第一处能辨认工作室 / 第一处窗线”等判断的文字记录。

### 交互与闭环

- 普通路线实际点击：F-005（底片）在 15.618 点击，计数 1/36；B-004（无尽之屋）在 17.265 点击，计数 2/36。真实鼠标点击，未用状态注入。
- 到达 17.86 后打开收藏册、在纸上实际拖一笔、封存；第二航 2.405 处 `第 1 航的手稿` 按钮进入世界，收藏册出现 `H-001 · 两张大陆`；`H-001` 的 `base=63`、`strokes=1`，`db.found` 只有 F-005 与 B-004。原始记录：`evidence/d089/verify/verify.json` 与同目录截图。
- 原构建/契约：`node contracts/check.cjs` → `68 works 71 parts`；`node smoke.cjs` 五项断言通过；`node d086-check.cjs` 通过（`PASS reload, return, projection, reset and sealed lines`）。三项均在最终构建上重跑；两侧控制台只有 favicon 404。

### 13.5–16.4 帧时间

见 `D089-PERFORMANCE.md` 与 `evidence/d089/performance/{baseline,final}.json`；同一机器、同一脚本、同一设置，沿普通路线只在 13.5–16.4 内收 rAF 间隔。D088/D089 的中位数都是 **33.3 ms**、p95 都是 **33.4 ms**（643 个间隔）；不以 fps 目标当作测量。

## 实现（仅切片）

改动文件：

- `integration/stream-membrane.js`：新增 `D089_TEAR` / `tearV()`；在膜面材质里以 per-fragment cutout 开出 0.0028 v 宽的长缝；新增 `buildTearFibers()`（沿两道缝缘的亮色纤维和少量短纤维）与 `nearestTearPoint()`；重建时同步重建缝缘纤维。缝的近端对准 14.4 的窗口中心视线（约 u .40 / v .51），远端对准 14.9–15.4 的窗口左缘视线（约 u .88–.99 / v .64）。没有增加膜面张数、房间盒、遮罩平面或新模型。
- `integration/banks.js`：F-005 的三根纸作挂线改用 `nearestTearPoint()`，落在缝口边缘；其他纸作仍用原来的最近表面点。
- `archive.template`：F-005 从 `[-1.44,.57,15.84]` 移到 `[-2.2,1.4,15.6]`；工作室淡入窗口改为 13.95–15.25。
- `integration/build.cjs`：仅为导入 `nearestTearPoint`。
- `LivingArchive.html`：由 `integration/build.cjs` 重建，未手改。

`plan-data.js` 未变（4,827,956 B）；最终 `LivingArchive.html` 为 12,345,839 B。原 D088 为 `LivingArchive.html` 12,343,897 B。

## 取舍与未做

- 仍在 14.4 左缘保留原开口带来的细小房间泄露；没有为了消掉它而收紧膜面或加遮罩。
- F-003 / F-004 未改，仍可能有“挂着的纸作”观感；本轮按“至少一件、其余不重做”只做 F-005。
- F-005 的采集停靠点从 15.84 改到 15.60，以离开工作室并落在缝口；收藏、计数和状态机仍是原来的。
- 未测：Safari/iOS、真实 MacBook 屏幕、其他 GPU、长时挂机/memory、触控板压力、软件渲染。上表硬件结论只覆盖这台 macOS/Chrome/Intel UHD 630 会话。

## 复现

在 `studies/d085`：

```bash
NODE_PATH=/tmp/d088-deps/node_modules:/Users/zhwei/Documents/dev/spatial-canvas/node_modules:/Users/zhwei/Documents/dev/graybox/eyes/node_modules \
  node integration/build.cjs
python3 -m http.server 8031 --bind 127.0.0.1
# http://127.0.0.1:8031/LivingArchive.html
```

依赖：`three 0.187.0`、`esbuild 0.28.2`（`/tmp/d088-deps`）；录制与验证脚本在 `evidence/d089/scripts/`。D088 对照页面由 D088 工作树在 8033 端口提供。

## 给 Dot

本轮停在候选分支，不合并主线和 Pages。请优先看 `evidence/d089/final/{forward,reverse}.webm` 和 `compare/five-stops.png`，特别是：14.4–14.9 的撕口是否真的被视为“膜面本身的路”，15.4–15.8 那条亮缝/纤维/F-005 是否读成连续结构，以及 16.2 工作室是否干净。若真实播放器仍把这里读成过渡，下一轮应先处理“感知到世界改变了”而不是继续加细节。
