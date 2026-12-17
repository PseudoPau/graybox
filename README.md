# Graybox

**A world in the making.**

通过创造世界来认识和表达世界。Graybox 始于 2022 年的空间与表征实验，2026 年引入程序化生成、实时三维交互与 AI 辅助制作。空间、物质、关系、尺度、时间和观看构成持续发展的创作方法。

[在线作品与制作档案](https://pseudopau.github.io/graybox/) · [Atlas](https://pseudopau.github.io/Atlas/)

![Continuous World — 航行分镜](https://pseudopau.github.io/graybox/assets/editorial/flight-square.jpg)

*航行视觉研究，非运行截图。*

## 01 / 作品与研究

| 作品 | 入口 | 当前开发或研究来源 |
| --- | --- | --- |
| Continuous World | [作品与制作](https://pseudopau.github.io/graybox/continuous-world.html) | [三维世界研究基线](https://github.com/PseudoPau/graybox/tree/codex/world-building-system) |
| Gray Books / Living Archive | [Living Archive 体验（已发布）](https://pseudopau.github.io/graybox/final/studies/living-archive/index.html) · [故事工作稿](https://github.com/PseudoPau/graybox/blob/codex/d085-integration/studies/d083/baseline-v1/D083.md) | [Living Archive RC1 源码](https://github.com/PseudoPau/graybox/tree/release/living-archive-rc1/studies/d085) |
| Morphogenesis | [形态发生独立体验](https://pseudopau.github.io/Atlas/morphogenesis/) · [八组算法实验](https://pseudopau.github.io/graybox/final/studies/morphogenesis/index.html) | [独立作品仓库](https://github.com/PseudoPau/morphogenesis) · [算法研究](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/docs/final/evidence/morphogenesis/MORPHOGENESIS-LAB.md) |
| Paper Geology | [可调参数实验](https://pseudopau.github.io/graybox/final/studies/visual-lab/index.html) | [地层与材料研究](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/docs/final/STUDY-001-PAPER-GEOLOGY.md) |

Gray Books / Living Archive 已获作者验收并公开发布；完整源码保留在 `release/living-archive-rc1`，main 继续承担项目导航，不合并两套运行时。Continuous World 的三维研究分支仍按各自节奏推进。

### 项目组织

Graybox 是长期的世界建造实验与个人 Toolkit。当前阶段的几条线分别承担不同工作，彼此共享材料与制作方法，但不强行合并运行时：

- **Graybox**：长期世界建造实验与个人 Toolkit。
- **Continuous World**：连续尺度、空间关系与构造方法的研究。
- **Gray Books**：以航行、观察、收藏和记忆为核心的作品线。
- **Living Archive**：Gray Books 当前已验收并公开发布的版本。
- **Making Archive**：历史实验、证据、来源与制作判断；保留失败与回滚。

## 02 / 创作资料索引

本 README 是项目导航。按材料用途查找，不必在历史分支中搜索同名文件。

| 内容 | 主要入口 |
| --- | --- |
| 创作目的、七条原则、五种创作语言 | [Creative Framework](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/docs/CREATIVE-FRAMEWORK.md) |
| 2022 年原始截图与来源 | [Origin archive](https://github.com/PseudoPau/graybox/tree/gh-pages/assets/origin) |
| 艺术与建筑制图研究 | [Scene References](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/docs/final/SCENE-REFERENCES.md) |
| Gray Books 故事与镜头工作稿 | [D083 制作基准](https://github.com/PseudoPau/graybox/blob/codex/d085-integration/studies/d083/baseline-v1/D083.md) |
| Living Archive 体验、来源与许可 | [公开入口](https://pseudopau.github.io/graybox/final/studies/living-archive/index.html) · [许可与署名](https://github.com/PseudoPau/graybox/blob/release/living-archive-rc1/graybox-mvp/public/final/studies/living-archive/credits.html) · [RC1 验收](https://github.com/PseudoPau/graybox/tree/release/living-archive-rc1/release/living-archive-rc1) |
| Continuous World 视觉分镜与逐帧脚本研究 | [航行分镜](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/graybox-mvp/public/final/studies/continuous-scroll/flight-storyboard.html) · [分镜设计档案](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/docs/final/D055-CONTINUOUS-STORYBOARD-DESIGN-ARCHIVE.md) |
| 空间构造、材质、生成工具与生产方法 | [Spatial Production Method](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/docs/final/SPATIAL-PRODUCTION-METHOD.md) · [World Building System](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/docs/final/WORLD-BUILDING-SYSTEM.md) |
| 资产登记与来源 | [三维资产登记](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/docs/final/ASSET-INVENTORY.md) · [D085 图像资产库](https://github.com/PseudoPau/graybox/tree/dsh/d085-library/studies/d085/library) |
| Making Archive｜制作、失败与测试证据 | [三维研究档案](https://github.com/PseudoPau/graybox/tree/codex/world-building-system/docs/final/evidence) · [历史探索](explorations/README.md) |

## 03 / 当前开发地图

2026-12-17 快照。下表区分发布、研究基线、当前集成与分工。分支中的目标、交接与实际交付记录决定执行范围；本索引不改变任务授权。

| 分支 | 角色 | 入口 |
| --- | --- | --- |
| `main` | 项目总入口；保留原主线历史实现 | 本页 |
| `gh-pages` | 已发布的项目主页与公开实验 | [在线页面](https://pseudopau.github.io/graybox/) |
| `codex/world-building-system` | Continuous World 三维生产研究、生成工具、创作纲领所在基线 | [状态](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/STATUS.md) · [README](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/README.md) |
| `codex/d085-integration` | Gray Books D085 集成 | [目标](https://github.com/PseudoPau/graybox/blob/codex/d085-integration/studies/d085/GOALS.md) · [Codex 交接](https://github.com/PseudoPau/graybox/tree/codex/d085-integration/studies/d085/handoff/codex) |
| `dsh/d085-experience` | D085 体验工作分支，待集成审查 | [分支](https://github.com/PseudoPau/graybox/tree/dsh/d085-experience) |
| `dsh/d085-library` | D085 图像资产生产、出处与许可 | [开工范围](https://github.com/PseudoPau/graybox/blob/dsh/d085-library/studies/d085/DSH_START.md) |
| `release/living-archive-rc1` | Gray Books / Living Archive 已验收源码与发布记录；main 保持项目导航 | [公开体验](https://pseudopau.github.io/graybox/final/studies/living-archive/index.html) · [验收报告](https://github.com/PseudoPau/graybox/blob/release/living-archive-rc1/release/living-archive-rc1/RC1-ACCEPTANCE-REPORT.md) |

D082–D084 分支保留各阶段叙事、空间和体验成果。Genesis、Explore、Spark 相关旧分支及四个 study/g0* 生成器分支保留历史研究。是否归档、合并或删除，必须先核对未合并提交、资产、当前任务及回滚需求；本次未做分支处置。

## 04 / 本地运行

Continuous World 三维研究：

```sh
git clone --branch codex/world-building-system https://github.com/PseudoPau/graybox.git graybox-study
cd graybox-study
node scripts/preview-final.mjs
```

打开 http://127.0.0.1:4350/ 。详细入口与限制见[开发 README](https://github.com/PseudoPau/graybox/blob/codex/world-building-system/README.md)。

Gray Books / Living Archive（RC1 已发布）:

```sh
# 从已验收的 RC1 源码分支获取
git clone --branch release/living-archive-rc1 https://github.com/PseudoPau/graybox.git graybox-archive
cd graybox-archive/studies/d085
npm ci
npm run build:rc1
# 从仓库根目录起一个静态服务，打开 /final/studies/living-archive/
```

源码入口与构建说明见 [Living Archive README](https://github.com/PseudoPau/graybox/blob/release/living-archive-rc1/studies/d085/README.md)。两个研究版本共享材料方法，但不要将它们的运行时或发布入口混同。完整 `studies/d085` 源码与交接/证据保留在 RC1 源码分支，未整体合并进 main；main 通过公开入口和源码分支保持可追溯。

## 05 / 历史

[本次整理前的 README](https://github.com/PseudoPau/graybox/blob/36ecb6c10ad77e4f90f1fbbb27d5a055e8587cc7/README.md) · [2026-12-09 以前的 README](https://github.com/PseudoPau/graybox/blob/d7148a4988e356c547ffdfd6b66fd8065f44d88b/README.md) · [历史探索目录](explorations/README.md)

旧主线仍可用 `node graybox-mvp/server.mjs` 在 4320 端口查看。此索引没有修改运行代码、合并开发分支或替代各作品的验收。
