# Graybox · 展厅与正文编辑器

Graybox 的作品部分：可进入的三维展厅、八个切片的完整文本，以及维护正文的本机编辑器。不调用模型，不保存访客数据。

试作台已切出为独立项目 `dev/graybox-studio`，不在此目录。

## 启动

```sh
node server.mjs
```

打开 http://127.0.0.1:4320/ ，自动进入展厅 `/exhibition/index.html`。Node 无额外 npm 依赖。

端口可用 `GRAYBOX_PORT` 指定。正文构建需要 Python 3（非 Windows 默认 `python3`，Windows 默认 `python`），可用 `GRAYBOX_PYTHON` 指定解释器。

## 展厅

四面研究参照墙、八个主题对象、相机总览与靠近、深读正文，以及第二处对象的取景／绕看实验。观者可以沿四站观看路线，也可以自由进入对象和资料；路线不是章节顺序，也不强制完成。展厅没有模型请求，也不写入任何项目数据。

正文由分篇稿生成，更新文章后运行：

```sh
python3 scripts/build-exhibition-content.py
```

`public/exhibition/content.json` 与原图由该脚本生成。三维运行库复用本地 Three.js 文件，许可证位于 `public/exhibition/vendor/LICENSE`，预览不依赖外部 CDN。

## 正文编辑器

`http://127.0.0.1:4320/editor/index.html` 直接维护 `texts/graybox/` 中的 Markdown 原稿，保存时调用构建脚本更新展厅内容。原稿是唯一来源；保存前自动备份到 `data/text-backups/`，构建失败或检测到外部变化会回滚。

## 内容与来源

- `public/exhibition/exhibits.json`：材料档案、墙面陈列与对象操作说明（策展数据，不由正文编辑器维护）。
- `public/exhibition/content.json`：由分篇稿生成的展厅正文，不直接编辑。
- 对象标题统一来自正文，`exhibits.json` 不重复保存标题。

书目卡不代表已提供对应全文；策展关联不代表已验证历史影响。

## 检查

```sh
node tests/exhibition.cjs
node tests/exhibition-sources.cjs
node tests/communication.cjs
```

需要 Playwright 与本机 Chrome／Edge：脚本会按平台自动查找，也可用 `PLAYWRIGHT_MODULE`、`BROWSER_EXECUTABLE` 指定。截图与结果写入 `output/`，不调用模型。

## 原型边界

- 八处对象中只有第二处（取景／绕看）有可验证的操作与后果，其余为构造动画与“当前转译假设”标注。
- 入口四问、平面／轴测／剖面的语义与可读性仍在设计，未通过评审。
- 展厅可静态发布；发布脚本尚未固化。
