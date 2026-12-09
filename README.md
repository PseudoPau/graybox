# Graybox

**An ongoing world-building experiment and a personal toolkit for 3D creation.**

Graybox 是我的 World Building 实验地，一个持续长大的开放世界，也是我长期从事三维空间创作与工具设计过程中不断积累、发展的一套重要 Toolkit。

我在这里尝试创造一种可以被进入、观察和逐渐认识的世界。文字、图像、材料、空间和规则彼此联系；当观察的尺度发生变化，一张图可以成为一处地貌，一道折痕可以成为一个房间，物质的内部又可能显露出生成它的关系和规则。

世界的生长也包含创造它的过程。新的空间、材料、算法和创作工具不断进入 Graybox，曾经的实验、失败与设计判断也作为创作的地层留在其中。它既是作品，也是我研究观看、表达、生成与工具如何共同塑造世界的场所。

## The World

当前开发中的世界沿一条可逆的尺度轴展开，从 +9 到 −9，在十九个尺度点之间前进、停留与折返。相邻空间通过真实的构造、材料、表征或生成关系延续。黑方块是其中的原初物质，而不是通向另一张地图的传送门。

世界持续生长是项目的长期方向；当前实现仍处于实验阶段。“开放”指创作与世界的演化保持开放，不代表已实现自由漫游或完整的自主生成。

[连续长卷](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/graybox-mvp/public/final/studies/continuous-scroll/continuous-scroll.html) · [航行分镜](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/graybox-mvp/public/final/studies/continuous-scroll/flight-storyboard.html) · [场景参考](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/docs/final/SCENE-REFERENCES.md)

![Graybox continuous world — visual study](https://raw.githubusercontent.com/PseudoPau/graybox/2322c8cf71550bc7be09e0411941bf3a548ccdac/graybox-mvp/public/final/studies/continuous-scroll/continuous-scroll.jpg)

*连续尺度的视觉试画，作为后续空间构建的艺术方向，并非实时渲染。*

## Building the World

Graybox 以网页为运行环境，探索程序化构造、精制资产与艺术编排的协作方式。生成器、算法、材质和可执行 Skill 从实际创作需求中产生；必要时借助 Blender 等 DCC 或 AI 生产资产，再进入网页中的世界。这些能力既服务于当前世界，也逐渐成为我在其他 3D 创作、空间设计与工具研发中可以复用的个人技术资产。Graybox 是它们的试验场：在真实的创作问题中发现、构建、验证工具，再用新的工具打开下一轮创作。

创作过程中的图稿、实验、失败与判断通过 Evidence Map 和 Reference Book 保留。旧版本和分支作为历史材料存在，不要求所有实验都进入当前世界。

## Explore

[在线展览（早期版本）](https://pseudopau.github.io/graybox/) · [当前开发分支](https://github.com/PseudoPau/graybox/tree/codex/world-building-system) · [Spark](https://github.com/PseudoPau/Spark) · [Atlas](https://pseudopau.github.io/Atlas/)

目前正在研究纸质地貌、材料与构造生成，将程序化几何、材质、精制资产和空间编排沉淀为可复用的 Toolkit。首个研究是 Paper Geology；新几何内核已经提交，视觉实验与验收仍在进行。

- [World Building System · 生产计划、架构与协作协议](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/docs/final/WORLD-BUILDING-SYSTEM.md)
- [Study 001 · Paper Geology](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/docs/final/STUDY-001-PAPER-GEOLOGY.md)
- [当前开发状态](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/STATUS.md)
- [开发版本 README](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/README.md)

## Run locally

当前研究版本位于 `codex/world-building-system`。如需在独立目录体验：

```sh
git clone --branch codex/world-building-system https://github.com/PseudoPau/graybox.git graybox-study
cd graybox-study
node scripts/preview-final.mjs
```

需要 Node。打开 [http://127.0.0.1:4350/](http://127.0.0.1:4350/)。更多研究入口、测试与限制见[开发版本 README](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/README.md)。新版本尚未正式发布；线上展览仍为早期作品。

## Archive

历史展厅、尺度试航、Studio 探索与写作同步流程仍然保留。main 的既有实现可用 `node graybox-mvp/server.mjs` 在本地 4320 端口运行。此前的项目定位与完整操作说明见[历史 README（2026-12-09 更新前）](https://github.com/PseudoPau/graybox/blob/d7148a4988e356c547ffdfd6b66fd8065f44d88b/README.md)及[探索索引](explorations/README.md)。

Graybox 的创作仍在继续。
