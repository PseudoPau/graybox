# Graybox

**在线展览：<https://pseudopau.github.io/graybox/>**

一件关于观看、替身、表征与造世界的作者作品。八个切片是主体，一个可以进入的尺度空间是入口。

从 Atlas 的门或水潭进入；展厅右下角的「← 回到 Atlas」回到出发点。这个仓库是作品的唯一来源，Atlas 只保留入口，不存副本。

## 是什么

- 八个切片，每个一个问题，合起来是一条从“我被造”到“我交出”的线。
- 一个可以飞进去的尺度场：从方块出发，向外到时代，向内到材料。
- 一台记录你停留多久的飞行器：比例尺、朝向、时钟。

不是产品，不是工具，不是平台。

## 现在能跑什么

飞行器形态还在计划里，尚未实现。仓库现在可运行的是上一版展厅：

- 展厅 `http://127.0.0.1:4320/`：可进入的三维空间、八个对象、资料库与八个切片的文本。
- 正文编辑 `http://127.0.0.1:4320/editor/index.html`：改原稿、自动备份、构建、回滚。
- 文集 [GRAYBOX.md](GRAYBOX.md)：八个切片连续阅读。

展厅是上一版形态，保留作参考，不再扩展。

## 怎么用

```sh
cd graybox-mvp
node server.mjs
```

打开 http://127.0.0.1:4320/ 。需要 Node 与 Python 3（构建正文用），无其他依赖。

改文章：编辑 `texts/graybox/` 下的分篇，然后

```sh
python3 graybox-mvp/scripts/build-exhibition-content.py   # 更新展厅正文
python3 texts/graybox/build.py                            # 更新合订本
```
