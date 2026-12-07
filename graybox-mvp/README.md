# Graybox · 已有展厅与尺度试航

本目录同时容纳当前 Final Edition 与历史展厅、八切片阅读、连续尺度试航。当前方向见上级 [README](../README.md)、[DESIGN](../DESIGN.md) 和 [STATUS](../STATUS.md)；旧 `ARCHITECTURE.md` 只代表历史分工。

Final Edition 从仓库根目录运行 `node scripts/preview-final.mjs`，默认端口 4350。以下 4320 命令与展厅说明用于保留的旧体验；不能把旧展览写成新版作品已经发布。

```sh
node server.mjs
```

展厅：`http://127.0.0.1:4320/exhibition/index.html`；尺度试航：`http://127.0.0.1:4320/scale-probe/index.html`。端口可用 `GRAYBOX_PORT` 指定。

## 正文来源

文章已迁至 [Spark](https://github.com/PseudoPau/Spark/tree/main/writings/graybox)。Spark 编辑器默认在本机 4340 端口。原 `editor/index.html` 保留迁移说明，`/api/content-admin` 返回 410。

展厅的 `content.json` 由上级固定快照生成；需要更新版本时，从仓库根目录运行：

```sh
python3 scripts/sync-spark.py --source ../spark/exports/graybox
```

目录内旧命令 `python3 scripts/build-exhibition-content.py` 仍可用，但只重建已经固定的快照，不会隐式读取同级 Spark 或请求网络。

## 仍由 Graybox 维护的内容

- `content/reader-references.json`：策展研究问题与章节关联。
- `public/exhibition/exhibits.json`：展品、资料档案、来源和操作说明。
- `public/exhibition/`：已有空间、阅读与交互；Three.js 许可证位于 `vendor/LICENSE`。
- `public/scale-probe/`：几何尺度探针，无模型调用，不代表完整孵化系统。

原正文编辑器、备份和回滚检查已迁至 Spark。已有展厅浏览器检查仍在 `tests/`，运行需要 Playwright 与本机 Chrome/Edge；用 `PLAYWRIGHT_MODULE` 和 `BROWSER_EXECUTABLE` 指定非默认位置。
