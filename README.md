# Graybox

Graybox 是一个可以航行的市场／展厅：在航行中发现 Studio 产生的成功品、失败品、半成品和被放下的版本，接近它们、体验、追溯，并把一些东西带回加工。

当前分工：**Spark 是原材料，Studio 是工厂／加工台，Graybox 是市场／展厅。** Studio 使用即时的 ASCII／terminal console 表达，Graybox 保留航行器体验。

新架构见 **[ARCHITECTURE.md](ARCHITECTURE.md)**；各阶段的方案、代码分支和运行方式见 **[探索索引](explorations/README.md)**。

当前完成情况、待办与执行顺序见 **[ROADMAP.md](ROADMAP.md)**。

[在线展览](https://pseudopau.github.io/graybox/) · [在 Spark 阅读文集](https://pseudopau.github.io/Spark/editorial-preview/#contents) · [Atlas](https://pseudopau.github.io/Atlas/)

## 当前能运行什么

- `graybox-mvp/public/exhibition/`：已有三维展厅、八切片阅读、原作与资料档案。
- `graybox-mvp/public/scale-probe/`：连续尺度几何试航，支持接近、穿越、反向返回、远离和固定阅读；没有模型调用。
- `explorations/`：既有设计、页面、场景、尺度与概念的保存版本。

全状态产物自动更新、航行中发现真实产物、Studio console 与周期生产尚未实现。已有展厅继续可用。

```sh
node graybox-mvp/server.mjs
```

打开 `http://127.0.0.1:4320/` 进入展厅，或 `/scale-probe/index.html` 查看尺度试航。需要 Node，无额外 npm 依赖；内容构建需要 Python 3。当前线上展览：[pseudopau.github.io/graybox](https://pseudopau.github.io/graybox/)。本轮推送源码，不更换线上展览。

## 与 Spark、Studio 的关系

| 部分 | 维护什么 |
|---|---|
| [Spark](https://github.com/PseudoPau/Spark) | 写作原稿、作者配图、目录、修订与内容导出 |
| [Studio](https://github.com/PseudoPau/graybox/tree/codex/explore-studio) | 选材料、设条件、模型生成、修改、候选比较、版本与导出 |
| Graybox | 产物与尝试索引、分支关系、航行发现、作品体验和策展内容 |

Spark 是正文唯一来源。Graybox 使用经过校验、随仓库提交的内容快照；启动时不需要 Spark 或 Studio 服务。Studio 目前保存为本仓库的独立探索分支，本地工程仍独立。

## 修改写作并同步

在同级 `spark/` 中修改 `writings/graybox/`，也可运行 `node server.mjs` 打开 `http://127.0.0.1:4340/` 编辑。保存会更新 Spark 导出包。随后在 Graybox 运行：

```sh
python3 scripts/sync-spark.py --source ../spark/exports/graybox
python3 scripts/sync-spark.py --check
```

`content/spark/graybox/` 是固定快照；`GRAYBOX.md`、根目录原作坐标图与展厅 `content.json` 是生成输出，不直接编辑。展厅资料分组和说明继续在 `graybox-mvp/content/` 与 `exhibits.json` 维护。

单独克隆本仓库后，`python3 scripts/sync-spark.py` 可以离线重建。旧的两个正文构建脚本保留兼容入口，读取固定快照。原正文编辑 URL 显示迁移说明，不再修改文章。

## 验证

```sh
python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/sync-spark.py --check
```

已有浏览器检查保留在 `graybox-mvp/tests/`，需要本机浏览器和 Playwright。历史方案保留在探索分支，原始文集仍可在历史提交找到。
