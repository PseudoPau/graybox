# D082 / 给 Codex 的接口与整合说明

分支 `dsh/d082-space` · 基线 `7ee2d05` · 基础交付 `47b47b8d66cd3d6561d5d641864c4b6767b2646d` · 过渡修复 `4536c6eaca59dfdaaa8621266aa66a8a9f080f2b`
DSH 只负责空间侧；本文件是交接，不要求 Codex 读 GLB 内部结构。

## 1. 运行开关与优先级

| URL | 加载 | 说明 |
|---|---|---|
| `world.html` | 原 `graybox-v2-patch.glb` | 冻结基线，A/B 对照用 |
| `world.html?variant=d082-space` | `variant-d082-space.glb` + DSH runtime | 空间切片；含 M01/M02/信号 |
| `world.html?glb=variant-d082-space.glb` | 只加载变体 GLB，不装 runtime | 诊断用；无云/无信号 |
| `world.html?glb=graybox-v2-patch.glb` | 纯基线，不装 runtime | 与 `?variant=` 同时出现时 `?glb=` 优先 |
| `world.html?variant=d082-space&experience=d082` | 空间切片 + Codex 前景 | 合并后完整切片；两个开关独立 |

规则：**显式 `?glb=` > `?variant=d082-space` > 默认基线**。同时带 `?glb=` 与 `?variant=` 时按纯基线 fixture 处理，DSH runtime 不安装；这样 Codex 的 A/B 不会被云/材质/信号污染。

## 2. 只读信号

调用：

```js
const s = window.grayboxSceneSignals?.();
// s.version === 1
// s.variantId === 'd082-space'
// s.quality === 'live' | 'unavailable'
// s.signals: [{ id, kind, bearingDeg, distance, strength }]
```

约束：

- 只读；不改变相机、不触发世界修改、不写存档。
- 只在 `2.55 < scale < 6.70`（+3…+6 附近）返回信号；切片外返回 `{signals: [], quality:'live'}`；场景未就绪返回 `quality:'unavailable'`。
- `bearingDeg` 相对相机：0° 正前方，顺时针，右侧 +90°，范围 [0,360)。
- `distance` 是 Three.js 场景单位，不是物理米。
- `strength` 0…1，按各自真实探测半径归一化：`clamp(1 - distance/range, 0, 1)`；光学信号若被实体遮挡再乘 0.15（仍上报，语义是「真实存在但当前不可见」）。
- 建议按帧读取或 5–10 Hz 节流；接口缺少时走安全降级（`?.()`）。
- 方向/距离来自真实已加载对象位置，不是随机回波；没有数据时返回空数组。

稳定 ID（本批契约，不随节点增删改名）：

| id | kind | 真实对象/世界位置 | 出现区间（约） | range | 探测规则 |
|---|---|---|---|---|---|
| `vessel-aureole` | landmark | `d081_vessels`，第一组巨陶口沿附近 (−396, 92, 1675) | +6…+4 | 4200 | 光学：射线遮挡 ×0.15 |
| `arch-threshold` | structure | `D082_arches_m01` z≈1900 拱顶 (0, ground+250, 1862) | +5…+4 | 3000 | 光学 |
| `pond-mirror` | water | `D082_water`，z≈720 水面 | +4…+3 | 2200 | 场信号，不做遮挡 |
| `ring-observatory` | landmark | `actor_lens` 红环 (79, 0, 388.6) | +4…+3 | 1200 | 光学 |
| `span-threshold` | structure | `D082_span_cable_m01` +6 跨谷索 (0, ground+640, 7800) | +6 | 5200 | 光学 |
| `basin-rim` | landform | 左崖 z≈6200 | +6…+3 | 9000 | 场信号，不做遮挡 |

实测样例（`signals.json` 有完整四档）：

```json
// +5
{"version":1,"variantId":"d082-space","quality":"live","signals":[
  {"id":"vessel-aureole","kind":"landmark","bearingDeg":342.84,"distance":1345.2,"strength":0.68},
  {"id":"arch-threshold","kind":"structure","bearingDeg":0,"distance":1095.5,"strength":0.635},
  {"id":"span-threshold","kind":"structure","bearingDeg":180,"distance":4844.4,"strength":0.068},
  {"id":"basin-rim","kind":"landform","bearingDeg":220.86,"distance":4293.1,"strength":0.523}]}
```

Codex 侧建议：
- Radar 结构轮廓可用 `arch-threshold`/`span-threshold`；地形近场用 `basin-rim`；水域用 `pond-mirror`；旧节点/观察用 `ring-observatory` 与 `vessel-aureole`。
- 不要依赖 `strength` 的绝对物理含义；它只表示「相对该目标探测半径的接近程度」。
- 若某目标在剧情上需要隐藏，请按 `id` 过滤，不要要求 DSH 删对象。

## 3. M01 实际替换的源映射

- 内核：`graybox-mvp/public/final/studies/morphogenesis/morph.js`
  - `curveFromPoints`（centripetal Catmull–Rom）、`tubeFromPoints`（弧长采样 + 平行传输标架 + 变半径/扭转/锥化）、`braidGeometry`（多股编织）、`catenaryPoints`（悬链线）。
- 生成：`world-review-v2/space/structures.mjs`
  - `archFrame(z)`：5 跨，z = 650/1250/1900/2600/3400；控制点从地面锚点 → 拱顶 → 对侧锚点；`radiusFn` 6.4→3.0 变半径；90 采样、7 边；副索与吊纤维跟随同一 frames。
  - `rigging()`：4 条巨陶/崖壁拉索，2 股编织。
  - `spanCable(z=7800)`：+6 跨谷索，3 股编织 + 吊纸。
  - `supports()`：4 个锚固柱，位于崖脚。
- 被替换/隐藏的旧构件（只在 `?variant=` 内由 runtime 图层关闭，GLB 基线节点保留）：
  `d081_corridor_frames`、`d081_path_arches`、`d081_path_pillars`、`d081_vessel_ties`、`d081_bull_silhouette`、`d081_flora`、`d080_canyon_left/right`、`d080_stream_water/bank`、`d081_foam/reeds/river_rocks/river_cross_*`、`d081_ground_slabs/rock_spires`。
- 参数/seed 在 `d082-manifest.json`；生成命令：
  `node graybox-mvp/public/final/studies/world-review-v2/space/build-variant.mjs`

## 4. 第二内核 M02

`space/runtime.js` 内 `windAt(t,x,z)` + `flow()`（障碍排斥）驱动：

- 40 个云片（单 mesh，1 draw call，随相机 billboard，缓慢漂移）
- 140 个纸屑/纤维点（单 Points，1 draw call）
- 26 条风迹线（单 LineSegments，1 draw call）
- 同一条风场；不是三条独立随机动画

视觉上风迹很淡，主要靠云与纸屑读出；若 Codex 前景需要更强的风，请回传给 DSH 调，不要在 HUD 里伪造。

## 5. 不要做

- 不要改 `world-review-v2/space/`、`adapter.js` 的变体分支、`variant-d082-space.glb`；如必须改，记录文件/函数/原因/最小改动，交回 DSH。
- 不要为了 HUD 去改 `world.html` 的相机、FOV、55° 或原始轨迹。
- 不要把 DSH 的 domain 网格精度、M01 绳构当叙事 UI 的可点击对象；信号接口足够。
- 不要合并 main / 发布 Pages / 改作者手册；最终整合按 shared 文档由 Codex 在 `codex/d082-integration` 做。

## 6. 已知边界（请按此做降级）

- 信号只在 +3…+6 附近 live；+2 以下、+7 以上返回空数组。
- `?glb=` 诊断模式无 runtime、无信号；HUD 必须安全降级。
- +6 的拱架被距离剔除（`scale>5.65`），只有跨谷索可见；这是为 60 fps 做的，不是 M01 缺失。
- +3 空间仍偏空，Codex 的前景档案/地标可以补，但不要因此掩盖空间本身的问题。
- **边界**：D082 图层在 scale≈2.55（+3→+2）整体消失、在≈6.95（+7→+6）整体出现，硬切、无淡出；+3→+2 的衔接需要 Codex 的前景/黑面进入节奏一起考虑，或下一轮由 DSH 加淡出。
- 性能：1100×700 清场会话 +6/+5/+4/+3 均 59.9；并发 headless Chrome 占 GPU 时 +6/+5 会掉到 30，`performance.json` 两套都保留。

## 7. 证据

`docs/final/evidence/d082/dsh/`：`README.md`、`DELIVERY.md`、`W0-BASELINE.md`、`manifest.json`、`signals.json`、`performance.json`、`protected.json`、`ab/`、`baseline/`、`variant/`、`seams/`、`mid/`、`regression/trip-plus6-to-plus3.webm`。
