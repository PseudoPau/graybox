# Morphogenesis · Phase A — 现有形体生成代码审计

基线：`codex/world-building-system`，D081 checkpoint 7 `500a001` + 材质检查点
`0c8ece6`（PBR 贴图）。审计对象：`scripts/blender/fix-review-v2-assets.py`
（场景资产生成器）与 `world-review-v2/adapter.js`（运行时动态/线场）。

## 结论

当前形体生产是"离散构件 + 沿轴随机放置"的组合：**连续关系用折线段近似、半径恒定、
截面无方向约束**，因此出现明显的分段感、折线感与拼接感；丰富度主要来自数量而非
形态本身。以下为可替换点与保留点。

## 需要替换（按视觉收益排序）

| 现状 | 代码位置 | 问题 | 替换生成器 |
| --- | --- | --- | --- |
| 走廊拱架 / 垂索 | `add_tube()`（D081 frames 段） | 路径逐段直管，无弧长重采样、无平行传输帧，接缝可见；恒半径 | `curves`: Catmull–Rom + 弧长 + PTF + 变半径 sweep |
| 巨陶拉索/地桩绳 | `d081_vessel_ties`（单段 4 面管） | 一根直管，张力/悬垂不可读 | `curves`: 悬链线 + 锚固 + 变截面 |
| 过河框架 | `d081_river_cross`（11 点折线直管） | 折点明显，拱形不连续 | `curves`: 样条拱 + 连续截面 |
| 泡沫线/纤维 | `d081_foam`, `add_fibre()` | 每段独立小管，端点悬空；无方向层级 | `curves` + `flow`: 流线管化 |
| 河岸/河床关系 | `build_band()` / `d080_stream_*` | 河是"放在地面上"的独立几何，未参与地形侵蚀 | `erosion` + `wave`: 河流切割河岸、沉积、波纹 |
| 芦苇 / 植物簇 | `add_cone()` | 圆锥重复，无骨架/分叉/透明度 | `growth` + 实例：分叉骨架、簇群、透明叶片 |
| 聚落块 | `d081_settlement`（盒体） | 盒子随机散布，无依附逻辑 | `growth/SDF`: 依附崖面/巨物的悬挂或嵌入围合 |
| 巨型陶容器 | `d081_vessels`（封顶旋转体） | 封顶实心，无内腔与壁厚 | `SDF`: 内外双壳、壁厚、边缘变薄 |
| 纸片/阈值带 | `d081_paper_*`（随机多边形） | 平面且无折叠/层叠/边缘 | `curves/SDF`: 弯曲、卷边、层叠纸层 |
| 编织线场（运行时） | `adapter.js` `WOVEN`（直线段+正弦位移） | 线是直线段拼接，风场无涡旋结构 | `flow` + `curves`: 卷曲流场驱动连续纤维 |
| 菌丝/纤维（负尺度候选） | 无 | 缺失 | `growth`: 空间殖民 + 融合节点 |

## 需要保留

- 保护区 −1…−5 原版几何、运动、投影与阅读体验（不动）。
- Black Square 的正面、位置、比例与黑面材质（绝对几何）。
- 现有导航/节奏/停航/反向/reader（passage-v2.js 不改机制）。
- 生成器可复现管线的资产命名、seed 与 GLB/adapter 通路（继续复用，不迁移引擎）。
- 水体单剖面共享边界（A02 的正确做法）保留，作为 `wave/erosion` 输出的载体。

## 基础设施缺口（本轮同步补齐）

- 连续曲线模块：弧长重采样、PTF 帧、变半径/扭转/分梢（新增 `morph.js`）。
- 流场：curl noise + RK 流线积分 + 障碍/吸引子（新增）。
- 波场：多源干涉、衰减、障碍阴影、表面位移（新增）。
- 生长网络：space colonization + 半径衰减 + 融合（新增）。
- 反应扩散：Gray–Scott CPU 场 + 浓度驱动位移/纹理（新增）。
- 侵蚀/隐式曲面：液滴侵蚀高度场 + SDF smooth-min/subtract + 行进四面体网格化（新增）。
- 统一材质/光照/展示与参数/性能记录：Morphogenesis Lab（Phase B，已建立）。

## 下一步

Phase B 实验场已完成 8 组（见 `MORPHOGENESIS-LAB.md`）。Phase C 参数样本与
淘汰记录在证据目录 `graybox-mvp/public/final/studies/morphogenesis/evidence/`。
Phase D 仅在独立 variant 中替换场景构件，不覆盖主候选基线，待确认后再合并。
