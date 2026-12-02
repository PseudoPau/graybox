# GBG-101 / 本地运行验收与交付

2026-12-02（Asia/Shanghai）· G1 Pre-production · 工程审计 DONE；创作评审未完成。

## 来源、范围与实际交付

- 输入 SHA：`864acb1733ae8bc7450cda32332089b06ec8f0ac`，`origin/dev/genesis` 与 `origin/archive/genesis-slice-001` 在接手时均指向此提交。
- main 基线：`68c69a6631d75ad8e2a3d3d562954c362c45cbd6`。Genesis blob 仍为 `1d8fa4fcf7cb4283b218637f6d771deebad716c1`。
- 任务分支：`codex/gbg-101-runtime-acceptance`；集成目标：`dev/genesis`。PR/最终 SHA 以远端 Git 记录及本次交接消息为准（避免在提交中自引用提交 SHA）。G1 跟踪：[Issue #1](https://github.com/PseudoPau/graybox/issues/1)。
- 执行：Codex 在完整本地 checkout 运行并自查。未启动子代理、独立 QA 或后台持续任务；自查不冒充独立评审或作者认可。
- 实际文件：新增 `graybox-mvp/tests/genesis-runtime.cjs`；本记录、`NEXT-EXPERIMENTS.md`、证据目录；更新 README / STATUS / BACKLOG / DECISIONS / BASELINE-AUDIT / SPIKE-001。
- 非目标：不改业务代码、作者正文、入口、GENESIS、历史存档；不实现新美术、不选定引擎、不部署、不合并 main。符合 GBG-101 及 D001–D009 的接续边界。

## 运行方式与环境

macOS 15.8.3 / Intel x86_64，Node `v24.15.0`，Python `3.10.1`，Playwright `1.65.1`，系统 Chrome `158.0.8127.89`。Three.js 为仓库固定的 r180。无依赖升级，无引擎安装。

```sh
# 仓库根目录；4320 已被既有进程占用，本轮使用 4321。
GRAYBOX_PORT=4321 node graybox-mvp/server.mjs
```

实际入口：

- 展厅：<http://127.0.0.1:4321/exhibition/index.html>
- 尺度试航：<http://127.0.0.1:4321/scale-probe/index.html>
- Observer Lab 001：<http://127.0.0.1:4321/genesis-probe/index.html>

浏览器依赖由本机已有安装提供，未加入项目依赖。复现时 `PLAYWRIGHT_MODULE` 指向可用的 Playwright；本轮实际路径、浏览器路径、时间与命令见 [environment.json](evidence/GBG-101-2026-12-02/environment.json)。如果系统默认浏览器不同，设 `BROWSER_EXECUTABLE`。这些变量只影响验收工具。

```sh
python3 -m unittest discover -s tests -v
python3 scripts/sync-spark.py --check

# 以下命令需要先 export PLAYWRIGHT_MODULE=/本机/playwright/模块路径
GRAYBOX_EXHIBITION_URL=http://127.0.0.1:4321/exhibition/index.html node graybox-mvp/tests/exhibition.cjs
GRAYBOX_EXHIBITION_URL=http://127.0.0.1:4321/exhibition/index.html node graybox-mvp/tests/exhibition-sources.cjs
GRAYBOX_EXHIBITION_URL=http://127.0.0.1:4321/exhibition/index.html node graybox-mvp/tests/communication.cjs
GRAYBOX_BASE_URL=http://127.0.0.1:4321 node graybox-mvp/tests/genesis-runtime.cjs
```

既有脚本写入被 gitignore 的 `graybox-mvp/output/`；本轮将原始输出复制到版本化证据目录。新增脚本默认写入 `output/genesis-runtime/`，可用 `GRAYBOX_EVIDENCE_DIR` 指定目录。不要在复跑时覆盖这次证据；使用新的日期/运行目录。

## 验收结果

| 检查 | 实际结果 | 证据与解释 |
|---|---|---|
| 固定内容同步 | PASS，5/5 Python tests | `spark-sync-tests.log`；损坏包/路径越界/章节身份/离线重建/策展保留 |
| 快照与 lock | PASS | `spark-snapshot-check.log`；未从网络同步新内容 |
| 既有展厅 | PASS，9 组检查 | `exhibition-test-result.json`；WebGL2、实际 canvas 点击、8 篇全文、原图、相机/阅读状态、3 视图、深链、移动端、零 API/资源/页面错误 |
| 来源档案 | PASS，7 组检查 | `exhibition-sources-test-result.json`；14 来源、过滤、原图/标注、实际点击、动势中间状态/收回、移动来源抽屉 |
| communication | PASS，脚本执行与观察结果 | `communication-test-result.json`；4 问题卡、4 Mission、14 来源、6 个资料字段、页面错误为空；此脚本没有完整断言，其内置推荐文案不是创作认可 |
| 尺度 + Observer | PASS，9 组检查 | `genesis-runtime-result.json`；新增真实浏览器验收，非 mock |
| JS 语法 | PASS | `syntax-check.log`；server、展厅 app/scene、scale、新增验收脚本 |
| 首轮新增测试 | FAIL，测试夹具错误，已修复 | `attempt-1/` 保留日志/JSON/截图；详见下文，未归咎业务代码 |
| Safari/Firefox、实体手机、FPS/帧时/包体 | NOT RUN | 窄视口与 headless Chrome 不足以证明这些结果 |
| Three.js / Godot / UE 同场景比较、AI、共享世界、离线演化、部署 | NOT RUN | 本轮没有这些构建或测试，不以旧展厅替代引擎对照 |

新增探针验收实际覆盖：六个几何阶段的 slider 访问；W 前进、真实指针按住倒退、暂停；回到尺度 1；完整试航暂停/续播/结束；阅读暂停并保留位置；390×844 阅读与场景布局。Observer 验证 120 物质点、阈值 65 时可见 42 点且坐标不变、世界聚集 75 时坐标改变；轨迹透镜不改变物质；八个占位节点均可直达；推进时间改变坐标；12 条事件连续编号；真实 localStorage 重载一致；85 次追加后只保留末尾 80 条；重置后重载仍为初态。

## 失败、问题与视觉检查

1. 环境：沙箱内启动服务得到 `EPERM`，Chrome 启动得到 `SIGABRT`。使用工具批准的沙箱外执行后均能运行。默认 4320 是 `EADDRINUSE`，因此改用 4321，没有终止其他进程。GitHub 连接器与 web 工具曾连接失败；公开文档用系统 curl 校验，GitHub 连接器随后恢复。备用手动提取 Git 凭据的 API 路径被自动审批拒绝，没有执行该凭据访问方案，也未绕过拒绝。
2. 测试夹具：Playwright 对 range 的 `fill()` 已触发 input/change；首轮新增测试再次 `dispatchEvent('change')`，两次 slider 各多记一次，共得到 14 条而非 12 条。删除重复派发后完整复跑，退出码 0。第一轮与第二轮证据分目录保留，不覆盖失败历史。
3. `104-F01`（实物缺陷，未修）：Observer 滑杆的 onchange 只 `record()`，未 `refresh()`，记录已落 localStorage，画面事件栏却停在上次结果。`observer-threshold.png` 中可见 42 点且事件栏为空；结果 JSON 的 `observations.threshold` 保存了已记录的 eye 事件和空的显示文本。下一次交互/重载会显示。下一工作包需用实际键盘/指针提交验证“每次一条且立即显示”。
4. 已人工查看真实桌面/窄视口截图：展厅为浅色展陈与阅读，尺度为线框几何，Observer 为平面彩色点/线与参数栏。三者可以运行，但都不能证明 Genesis 所需的真实材料、纯抽象世界与认知层级质变已经成立。Observer 移动版需要纵向滚动到控件；“没有横向溢出”不等于手感已获认可。
5. Observer 的 80 条上限、重置清空、仅手动时间都是实验限制。尺度试航在独立浏览器没有本地持久化契约（源码仅接可选 widgetState），本轮不声称其刷新后保留航行位置。展厅的 8 篇与认知节点的 8 层不是同一套内容映射。

截图索引、SHA256 与原始结果见 [证据 README](evidence/GBG-101-2026-12-02/README.md)。截图是本地真实浏览器输出，无生成图或合成界面。

## 自查、完成定义与回滚

GBG-101 的目录/复用盘点、实际运行、已有测试、真实画面、通过/失败/未运行区分和可交接建议均已交付，故标记 DONE。GBG-104 的浏览器子步骤完成，引擎对照未做；GBG-102/103/105/106 与 G1 Gate 均没有因此自动完成。作者待决策：本轮无；待实际 A/B 样片后再评审最多 1–3 个取舍。

执行者复核范围：实际源码、测试结果 JSON/日志、代表性桌面/窄视口画面、`git diff --check`、原文 blob、业务/快照 diff 为空。无独立 QA 签字。按制作流程通过任务 PR 进入开发线；PR 中给出实际变更及检查记录。

可逆性：本轮只增验收脚本、证据和制作记录。回滚时在开发线上 revert 本次交付提交/集成提交，不重置分支、不改历史存档；测试输出保留于对应提交。下一步执行包见 [NEXT-EXPERIMENTS](NEXT-EXPERIMENTS.md)。
