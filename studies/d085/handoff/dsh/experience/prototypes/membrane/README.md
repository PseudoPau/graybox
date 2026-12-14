# T04 · Continuous Membrane prototype

**参考只取关系，不搬形**：Endless House（Frederick Kiesler）里吸引我们的是地面/墙/顶为同一张连续曲面、内外关系不靠两个独立模型、折叠与展开改变空间，而不是某一张立面或平面图。

## 为什么现在这样做

旧 T04 的复杂性主要来自环组数量和分岔线束；在 38 点审计里，12.5–16.3 反复出现相同环圈截面和离散段。这个原型把复杂性转到**一张连续膜面的参数**上：

- 一条中心线、一条连续缎带，不是 84 根独立线段。
- `wrap` 让膜面向内卷、重叠，形成内外关系；`fold` 是横断褶皱/杯口；`flare` 是端部展开；`twist` 让卷曲沿路径变化。
- 纤维（`buildMembraneFibers`）从同一张膜的表面采样生长，颜色与膜面分开，数量/位置受控；不生成随机离散线。
- 当前 2D 关系图：`prototype-2d.png`；3D：`index.html`；参数连续滑块在 3D 页面底部。

## 接口

```js
import { createMembrane, stageParams, MEMBRANE_STAGES } from '../../../../../integration/membrane.js'

const membrane = createMembrane(THREE, stageParams(0.78), { fibers: 14 })
scene.add(membrane.group)
membrane.rebuild(stageParams(0.42)) // continuous parameter update
```

- `stageParams(t)`：`t ∈ [0,1]`，四段 `flat / roll / wrap / unfold` 之间连续插值。
- `createMembrane(THREE, params, opts)`：返回 `{ group, mesh, fibers, params, rebuild(next) }`。
- `buildMembraneGeometry(THREE, params, segmentsU=96, segmentsV=28)`：只要几何体时使用。
- `buildMembraneFibers(THREE, params, count)`：从膜面采样生成纤维管。
- 当前原型参数：`tubeRadius=1.45`（缎带半宽基准）、`height=2.5`、`baseRadius=2.42`、`turns=1.0–1.2`；阶段参数见 `MEMBRANE_STAGES`。
- 运行时候选：`window.__dshMembrane.set(t)` 可在整条航程中重建膜面；Codex 的全局时间轴未占用。

## 航线中的候选

- `14–15` 的旧环束已从 `sections[14]/[15]` 清除；单张膜面位于右侧岸上，`scale .86`，`x=4.75, y=-1.05, z=-14*15.02`，默认 `stage .82`。
- 这是**候选**，不是最终美术验收；卷纸/描图纸/蓝晒图/底片等纸质作品仍漂浮、膜面近景空白、与 B-004 的对照关系仍是已知问题。
- B-004 环组按 WIP 移至 17.25 工作室，仍保留收藏；需要在后续轮次检查画面可见性。
