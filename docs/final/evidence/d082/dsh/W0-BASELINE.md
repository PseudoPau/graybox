# D082-W / W0 — 现有空间事实冻结（T01）

日期：2026-12-12 · 角色：DSH / 空间生产 · 分支 `dsh/d082-space` · 基线 `7ee2d05b212500a9502bb3cb482245c3e7360bd7`

本文件只记录实机读到的事实。没有执行的浏览器、Blender 或资产检查不写成结论。

## 1. 工作树与基线

| 项 | 实测值 |
|---|---|
| 共同基线 | `origin/codex/world-building-system` = `7ee2d05`（`git fetch origin` 后仍为该提交） |
| 主仓库 | `/Users/zhwei/Documents/dev/graybox`（工作树有他人未提交文件，未触碰） |
| 本工作树 | `/Users/zhwei/Documents/dev/graybox-d082-dsh` |
| 本分支 | `dsh/d082-space`（从 `7ee2d05` 创建，未覆盖已有分支） |
| 本地预览 | `GRAYBOX_FINAL_PORT=4372 node scripts/preview-final.mjs` |
| 候选 URL | `http://127.0.0.1:4372/final/studies/world-review-v2/world.html` |
| 变体 URL | `http://127.0.0.1:4372/final/studies/world-review-v2/world.html?variant=d082-space` |

注意：`scripts/preview-final.mjs` 的实际默认入口是 `production-recollection/hud-world.html`，不是 `world-review-v2/world.html`；共享包中「默认查看 world-review-v2」的说法与实际脚本不符。world-review-v2 通过同一静态服务器的显式路径访问。并行使用 4372，未占用 4350/4351。

## 2. 资产哈希与加载事实

| 文件 | 字节 | SHA256 |
|---|---:|---|
| `graybox-v2-patch.glb`（当前基线资产） | 14,123,856 | `774ed3622bd8864cdbafd9c7f31248c20eb5a74cba154aa51f9ad795d5743317` |
| `motions.json` | 1,129 | `8918ccaf42432518f6f6488dddfe9e80ed7554f38c44f11c366f2e4b7ff2730a` |
| `adapter.js` @7ee2d05 | — | `e37d082e1ee517091c1c7bcbe533262b01a228d28a784556047bf301c9836f4e` |
| `passage-v2.js` @7ee2d05 | — | `2fd49219ce9b6bb12075f774d22636b8947d9228c0f9022820a6d77b5d6286ac` |
| `world.html` @7ee2d05 | — | `a8779405100edca65e9f4afd04d08131eaf3b527dd0d9439c82ec04fcb343fb4` |

**报告 hash 与文件 hash 不一致（已记录，不擅自改基线）**：D081-OVERNIGHT 写「当前候选 GLB sha256 `b6585aa8…`」，但实际 `graybox-v2-patch.glb` 的 SHA256 是 `774ed362…`。`adapter.js` 里的 `GLB_BUILD='d081-c3-b6585aa8'` 只是缓存 bust 字符串，不是文件 hash。以实际文件 hash 为准。

GLB 结构：281 nodes / 280 meshes / 273 materials；加载器实际使用 `?glb=` 或默认 `./graybox-v2-patch.glb?build=d081-c3-b6585aa8`。页面控制台 0 console error、0 page error（19 状态与 A/B 采集均无错误）。

## 3. 相机与尺度

`window.world.setPosition(e)` 的 `position = e`，页面读数 `scale = -1.5 * e`。宏观段相机为 `worldCamera(e)` 的 z 轴路径（x=y=0，朝 −z，FOV 55°）：

| 尺度 | e | 相机 z | 备注 |
|---:|---:|---:|---|
| +9 | −6 | 80,000 | 原行星全景 |
| +8 | −5.333 | ≈46,100 | 宏观插值 |
| +7 | −4.667 | ≈22,500 | 实机读数 22,661 |
| +6 | −4 | 9,500 | S04 |
| +5 | −3.333 | 2,957 | S05 |
| +4 | −2.667 | 902.5 | S06 |
| +3 | −2 | 270 | S07 |
| +2 | −1.333 | 85.4 | 进入原 D032 世界 |
| +1 | −0.667 | 27.5 | 黑面接近 |
| 0 | 0 | 9 | 黑面 |
| −1…−5 | 正 e | 原 D032 内段 | 保护区 |

尺度 −1…−5 的保护带由 adapter 的 `protectedBand` 恢复 ACES/曝光/太阳，必须与基线逐像素对照；本批在 −1/−3/−5 实测 diff = 0（见 `protected.json`）。

## 4. 实机证据

- 19 尺度：`baseline/state-9.jpg` … `baseline/state-m9.jpg`（1280×800，DPR 1，Chrome headless，ANGLE Metal / Intel UHD 630）。
- 连续中间帧：`mid/baseline-7.jpg` … `mid/baseline-3.jpg`（+7→+3，每 0.25 尺度）。
- SEAM-S02（0→−1）：`seams/baseline-s02-*.jpg`；SEAM-S04（−5→−6）：`seams/baseline-s04-*.jpg`。
- 同机位 A/B：`ab/baseline-6/5/4/3.jpg`。
- 全部静帧冻结 `world.setTime(3)`、`freezeMotion(true)`，避免运动相位差。

## 5. 具体缺陷（对象名 / 位置 / 证据）

1. **`d081_bull_silhouette`**：2D 纸片牛，世界包围盒约 x 45…2450、y −307…1382、z 1766…1800。在 +5 机位占画面约 29%（640 射线采样 185 个命中），读成一堵斜切的深色墙，遮住水域与远崖。证据 `baseline/state-5.jpg`、`ab/baseline-5.jpg`。
2. **`d081_corridor_frames` / `d081_path_arches` / `d081_vessel_ties`**：1,596 / 170 / 180 triangles，均由互不相连的 4 顶点面片组成（连通分量 1,011 / 85 / 108 个），弧线是分段折线，近看有折角与缝，不能作为「连续绳索」证据。证据 `ab/baseline-5.jpg` 顶部与 `baseline/state-4.jpg` 顶部。
3. **`d081_flora` + `d080_woven_strands`**：+6 左坡的白色竖直「草」，无分组、无高度/颜色层次；`d080_woven_strands` 为运行时 320×26 线场，读成白色乱线。证据 `baseline/state-6.jpg`。
4. **`d081_path_pillars`**：1,920 triangles、1,560 个连通分量；+4 走廊里大量相同细柱，遮挡且无构造层级。证据 `baseline/state-4.jpg`。
5. **`d080_canyon_left/right`**：1,446 / 1,182 triangles，饱和色带、无侵蚀沟、无坡脚堆积和平顶变化；+6 两侧是平涂色块山。证据 `baseline/state-6.jpg`。
6. **`d080_stream_water` / `d080_stream_bank` / `author_shore_*`**：水面为硬边 ribbon，岸线按每站 x 偏移生成，弯道处内外岸错位；+4 水岸是锯齿/鳍状。证据 `baseline/state-4.jpg` 左下。
7. **`d081_vessels`**：三组巨陶表面是光滑奶油色块，无口沿、无圈足、无接触阴影；+5 读成沙丘而非陶器。证据 `ab/baseline-5.jpg`。
8. **材质**：GLB 以顶点色为主、baseColor 全白，外景缺少 roughness/法线/纸纤维差异；整体偏白偏塑料。证据全部 `baseline/state-*.jpg`。
9. **SEAM-S02**：0 附近黑面穿越/−0.9 交接仍在；本批未修，保留证据。
10. **SEAM-S04**：−5→−6 整场切换仍在；本批未修，保留证据。

## 6. 基线性能（同环境）

1100×700、DPR 1、headless Chrome、ANGLE Metal / Intel UHD 630：

| 尺度 | draw calls | triangles | 稳定 fps |
|---:|---:|---:|---:|
| +6 | 126 | 308,233 | 59.9 |
| +5 | 102 | 303,482 | 59.9 |
| +4 | 56 | 301,179 | 59.9 |
| +3 | 42 | 293,479 | 59.9 |

以上为 `window.world.stats()` 最后 30 帧中位数。采集时机器上曾有并行 Codex `run-d082-narrative.cjs` 的 headless Chrome 占 GPU（见交付报告的并发说明）；代表值取无并发时的会话。

## 7. 复现命令

```sh
cd /Users/zhwei/Documents/dev/graybox-d082-dsh
GRAYBOX_FINAL_PORT=4372 node scripts/preview-final.mjs
PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
  node graybox-mvp/public/final/studies/world-review-v2/space/tests/capture-d082.cjs
```

未执行：Blender、离线 GLB hash 复核之外的资产重烘焙、真实设备移动端。`world.html`、`passage-v2.js`、`production-recollection/` 未修改。
