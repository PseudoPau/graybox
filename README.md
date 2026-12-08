# Graybox Studio

Studio 是这套创作系统的工厂／加工台：人与模型在这里选择原料、组合、生成、修改、试错、采用、放下和继续。Spark 提供原材料，Graybox 作为市场／展厅，让人在航行中发现这些产物。

## 与 Spark、Graybox 的关系

- [Spark 出版物](https://pseudopau.github.io/Spark/editorial-preview/)维护写作原稿；Studio 只选取带版本来源的材料，不反向编辑文章。[文集目录](https://pseudopau.github.io/Spark/editorial-preview/#contents) · [原稿档案](https://github.com/PseudoPau/Spark/tree/main/writings/graybox) · [配图与引用](https://github.com/PseudoPau/Spark/blob/main/docs/FIGURE-SOURCES.md)。
- [Graybox](https://github.com/PseudoPau/graybox) 维护产物场、发现与体验；Studio 负责生产规则、执行和周期调度，并提供产物、状态与生长关系。Studio 也可以独立处理其他创作任务。
- [总架构](https://github.com/PseudoPau/graybox/blob/main/ARCHITECTURE.md) 记录数据归属与依赖。当前没有周期孵化调度，也没有自动向 Graybox 发布产物。

本轮将此独立工程保存为 Graybox 仓库中的 `codex/explore-studio` 分支。分支根目录就是 Studio，不与主分支的展厅混放。本地目录保持独立；以后若需要独立远端，可直接迁移该分支。

## 已确认的视觉与产物流向

目标界面是即时的 ASCII／terminal console：等宽文字、字符框线、短操作，直接呈现输入、条件、真实运行状态、输出和错误。按钮和键盘均可操作。Console 是加工台的外壳，产物预览保留自身的图形与互动。

这条流程中的各种产物默认进入 Graybox，包括失败、半成品、未采用与被放下的版本。“采用”只选择当前继续加工的版本，不作为进入产物场的门槛。没有产物的失败留下尝试记录和状态摘要，产物可以从 Graybox 带回继续加工。

这是最新实现目标；当前仍是原有图形工作台，ASCII console、全状态自动归档和周期生产尚未编码。后续任务见 [ROADMAP.md](https://github.com/PseudoPau/graybox/blob/main/ROADMAP.md)。

## 运行

```sh
node server.mjs
```

打开 `http://127.0.0.1:4330/`。Node 无额外 npm 依赖；`GRAYBOX_STUDIO_PORT` 设置端口。真实生成需要本机已登录的 Codex CLI，可用 `GRAYBOX_CODEX_PATH` 指定路径。

`data/` 保存个人材料和项目，`runtime-work/` 保存执行中间文件，两者及日志都被忽略，不随仓库发布。`seed.json` 是明确标记为预置的可重建起点，不冒充模型产物。

## 从 Spark 选材料

在 Spark 构建导出包后运行：

```sh
node scripts/spark-material.mjs ../spark/exports/graybox chapter-04 > /tmp/spark-material.json
```

工具校验所选原稿和内容包摘要，输出含标题、正文与来源的单材料请求。它不改个人数据，也不发起生成。可以在工作台手动粘贴，或读取当前 `/api/project` 的 `project.revision`，将其加入该 JSON 后 POST 到本机 `/api/materials`。沿用现有修订冲突检查，不绕过工作台直接改 `data/project.json`。

## 当前能力与边界

- 已有材料选择、条件和范围、真实模型生成、候选比较、采用、放下、手动编辑、版本、停止与导出。
- 当前是单个工作对象的版本树，尚不是多项目任务队列。
- 未验证外部用户需求、跨项目记忆、自建 Agent 框架。真实生成依赖本机网络与额度，执行没有中间进度。
- 生成结果是自包含交互片段；执行记录明确未做浏览器运行验收。

## 检查

```sh
node --test tests/backend.mjs tests/spark-material.mjs
```

使用隔离临时项目和测试执行器，不调用模型。`tests/ui.cjs` 的真实执行检查需要 Playwright 和本机模型登录，不与上述离线检查混为一谈。
