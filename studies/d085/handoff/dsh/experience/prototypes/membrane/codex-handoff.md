# Codex handoff · D086 T04 membrane

- **空间资产**：`integration/membrane.js` 是不依赖飞行循环的纯几何/材质构建模块。`createMembrane(THREE, params)` 返回 group；`stageParams(t)` 把 `t` 连续映射到四段形态。
- **可驱动参数**：`t`（0–1，一次连续变形）；局部参数 `wrap / fold / flare / twist / turns / tubeRadius / height / baseRadius`；纤维 `fibers` 数量。
- **运行时接口**：`window.__dshMembrane.get()` / `set(t)`。当前候选在 `banks.js` 中间接放在 `14–15`，是 DSH 的静态落位；全局时序、事件窗口、与 F 系列收藏的时序都应由 Codex 决定。
- **状态依赖**：膜面只看参数和局部 `clock` 摆动；不读写收藏状态、不改变 `pos`、不改变运行速度、不调用 book。
- **建议接入**：Codex 用自己的连续时间驱动 `set(t)`；若进入正式事件，请把当前 `sections[14]/[15].clear()` 与 `membraneRoute` 可见窗口替换成事件控制，不要复制 `stageParams` 的数值进核心。
- **尚未接入**：T02 的同一骨架实体/表面/投影连续参数（下一轮）；T04 与 F 系列收藏/书页的挂接。
