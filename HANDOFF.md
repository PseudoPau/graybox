# Graybox 交接

## 现在是什么

一件作者作品：八个切片＋一个可以飞进去的尺度场＋一台记录停留时间的飞行器。

- 定义与边界：[PRODUCT.md](PRODUCT.md)
- 计划与进度：[PLAN.md](PLAN.md)

## 现在的状态（2026-11-24）

- **已成立**：八个切片各自的文本、正文编辑器、上一版展厅（可运行）。
- **在计划中**：尺度场与驾驶舱，处于阶段 0 之前，尚未实现。
- **已切出**：制作工作台（试作台）为独立项目 `dev/graybox-studio`，不在本仓库。

旧展厅保留在 `graybox-mvp/public/exhibition/`，作为参考和阅读入口，不再扩展。

## 结构与分类

八个切片按**关系 × 谁定条件**排成 4×2：与世界／与他人／与做法／与之后，对 对方定／你定。图在 `drafts/class-map.png`，位置图在 `drafts/position-map.png`，切片清单在 `drafts/slices.md`。

## 接下来最多三步

1. 阶段 0：一条航线——一件东西、接近、抵近、穿过、退回。验收：五步走通，退回找得到路。
2. 阶段 1：八格按 4×2 排布，转向能在任意两格之间抵达。
3. 阶段 2：两端——拉到最外认不出，拉到最内不再是东西。

## 本地运行

```sh
cd graybox-mvp
node server.mjs
```

打开 http://127.0.0.1:4320/ （进入上一版展厅）。正文编辑在 `/editor/index.html`。

需要 Node 与 Python 3。构建：`python3 graybox-mvp/scripts/build-exhibition-content.py`、`python3 texts/graybox/build.py`。

## 关键文件

- `texts/graybox/`：正文唯一来源，不要直接改 `public/exhibition/content.json`。
- `graybox-mvp/`：服务、编辑器、上一版展厅。
- `drafts/`：分类图、位置图、参考、切片。`drafts/archive/` 是被取代的探针。
- `PLAN-2026-11.md`：旧计划存档。

## 未定

- 航行时钟：航行中明示，还是离开时才给。
- 八格各自的材料：现有 14 项来源不够八格各配两三件。
- Atlas 的接入方式：从方块内部进入，还是独立入口。

## Git

分支 `main`。本轮改动（试作台切出、入口改展厅、文档重写、清理冗余）尚未提交；提交前用 `git status` 核对。`data/`、`output/`、`runtime-work/` 不发布。
