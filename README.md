# Graybox Studio

Studio 是人与模型共同制作和修改对象的工作台。围绕一个当前对象，选择材料、提出条件、限定修改范围、生成候选，体验后采用、放下或继续。

## 与 Spark、Graybox 的关系

- [Spark](https://github.com/PseudoPau/Spark) 维护写作原稿；Studio 只选取带版本来源的材料，不反向编辑文章。
- [Graybox](https://github.com/PseudoPau/graybox) 维护试作、孵化规则与谱系；Studio 提供通用生成和版本能力，也可以独立处理其他创作任务。
- [总架构](https://github.com/PseudoPau/graybox/blob/main/ARCHITECTURE.md) 记录数据归属与依赖。当前没有周期孵化调度，也没有自动向 Graybox 发布产物。

本轮将此独立工程保存为 Graybox 仓库中的 `codex/explore-studio` 分支。分支根目录就是 Studio，不与主分支的展厅混放。本地目录保持独立；以后若需要独立远端，可直接迁移该分支。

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
