# ABI v1 · 同一份 Three 0.182.0 / WebGL2
登记 registry/dsh.json，version 1，items 数组。路径相对 studies/d084。每项形如
```json
{"id":"D-001","name":"圆规","entry":"assets/tools/compass.mjs","source":"原创程序建模","rights":"original","batch":"B01"}
```
以上仅示范。填写真实来源、权利与依赖，授权不明只交自制占位和链接，不打包原图。简称、肖像和外部图不替代真实资产。
- ESM 导出 create({THREE,id,seed,variant})，允许 Promise。模块不自行导入 Three，不依赖 DOM、联网、全局随机或自建帧循环。Node 可实例化。共享 entry 按 id 分发。默认无外部加载器。
- 返回 {root,anchors:{focus},update({time,dt,state}),dispose()}。root 为独立 Object3D，不挂场景。focus 为树内 Object3D，采集由宿主射线检测 root 后取 focus。可加铰点、握柄等命名节点。自产资源自行释放。宿主管挂载、显隐、尺度、碰撞、采集、历史与音效。
- 米制、Y 向上、正面朝 +Z、相机朝 −Z。单物件底部中心为原点，按实物尺寸制作，世界放大由宿主做。variant 为 world 或 archive，保持相同单位与轴心。time、dt 用秒，state 缺省 {}，可选 open 为 0..1，mode 为 still/drift/submerged/stained，载体预留名为 surface 的 Mesh 和 0..1 UV。画迹输入 state.strokes 为多条折线，每点 [u,v]，左上原点。给定 seed/time 可重现。示例见 examples/fixture.mjs。
- 环境独立登记 registry/dsh-scenes.json，使用相同工厂，另附 bounds、入口、出口、留空走廊和预览相机。标准预览段 z=+7 到 −7，中心线半径 0.65m 留空，非正式场景尺寸。禁止自行切镜或搬移黑方块。环境不计收藏数量。
- npm test 检查物件 ID、模块路径、实例、锚点、双版本、有限边界和重复构造末帧包围盒一致。不能证明画质、性能、环境净空或资源零泄漏，这些由生产方另附实测。接口变更提出提案，Codex 发布兼容版本后才切换。
