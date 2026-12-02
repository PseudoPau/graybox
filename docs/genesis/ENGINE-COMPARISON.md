# GBG-104 / 同场景技术记录

2026-12-02 · 可丢弃 spike，交 REVIEW；O001 仍 Open。

## 已真实运行

Web/Three.js 使用仓库 r180；Godot 使用官方 `4.7.2-stable` 便携包，SHA256 `c58a24e31d720be9d62f60cb5627c4e695fb72f21b0cfe1bc9ccaa9a3b3ba63e` 与官方发布元数据一致。运行包只在临时目录，没有系统安装。[官方发布](https://github.com/godotengine/godot/releases/tag/4.7.2-stable)。

Godot 全平台模板包约 1.28GB，本次仅按公开 ZIP 目录取出单线程 Web release 模板，并通过该记录的 CRC32。CRC 是切片完整性检查，不冒充整个模板包的官方 SHA 校验。大文件下载最初多次中断，最后从官方镜像分段取得并验证便携包；下载日志保留。

| 对象 | 实际结果 | 边界 |
|---|---|---|
| 独立状态实现 | Node 与 GDScript 读取同一 fixture，执行 5 个动作；事件完全一致，120 个单元坐标最大误差 `4.884981308350689e-15` | 确定性参数夹具，不是新反应生态的跨引擎移植 |
| Godot 构建 | headless 模型审计、资源导入、单线程 Compatibility Web export 均完成；初次配置缺 include/exclude_filter 有报错，补全后重建无这些错误 | 新增 `experiments/godot-material-lab/`；没有替换现有作品 |
| Godot 浏览器 | 真 Chrome 启动、120 单元、世界/观察者/接近控件、时间步进及 JS 桥接可用；页面异常 0，实际截图已保存 | 没有实体设备/非 Chromium/原生渲染验收 |
| Web 材料工作台 | A/B 相同 fixture、参数序列、相机路径、原文快照和存储；9 组真实浏览器检查通过 | 标题、全文及滑条仅是工作台，不是成品体验；见作者最新纠正 |
| 新探索入口 | 三种直接作用＋暂停；局部随机反应、状态保存、移动布局通过 6 组检查 | 反应层仅在 Web 实现；Godot 没有这些规则，不应混称同场景移植完成 |

## 观察到的成本

Web 工作台 1440×960 / DPR1 / Chrome headless，30 秒样本 A 为 1800 帧间隔（P50 16.7ms / P95 18.3ms），B 为 1801（P50 16.7ms / P95 17.3ms）。Godot Web 相同视口约 30 秒样本为 1750（P50 16.7ms / P95 32.1ms），本地首次到 ready 约 12.0 秒。原始结果位于证据目录。

这些是 rAF/引擎帧间隔，不是 GPU 执行时间；机器同时有浏览器与构建任务，两份材质/几何也未逐项做到等价。因此它们不能证明哪个引擎更快或画质更好。没有把本次数据当成移动设备、正式帧率或成本承诺。实现工时没有可靠独立计时，不补造精确工时。

本地 Godot 导出约 38MB Wasm，另有 JS/资源包；当前服务不压缩传输。Three.js 已固定 vendor 约 2MB，材料纹理以代码生成。包体与冷启动是实际后续验证项，不直接推导生产部署结论。Godot 的当前材质没有完整迁移 Web 的程序法线/环境贴图，B 的低面几何也只是意图对照；截图差异不能归因于引擎能力。

## 可重建交付

```sh
python3 scripts/build-genesis-engine.py \
  --godot /本机/Godot可执行文件 \
  --template /本机/web_nothreads_release.zip
node graybox-mvp/tests/engine-parity.mjs
GRAYBOX_PORT=4322 node graybox-mvp/server.mjs
# 打开 http://127.0.0.1:4322/genesis-engine/index.html
```

fixture 从 `public/genesis-lab/fixture.json` 在构建时复制，生成文件、缓存与导出均 gitignore。构建源、桥接代码、命令和实际证据进入版本控制；便携引擎与生成 Wasm 不提交仓库。当前 checkout 的本地导出保留，可直接访问；新 checkout 需按命令重建。服务新增 `.wasm` MIME，旧 HTTP/API 契约不变。

## 执行建议

继续用 Web 做下一轮可丢弃的交互验证：新直接作用已在同一工程可运行，原文/来源/浏览器回归也已接上。保留 Godot 对照源；如果后续需要独立客户端、复杂模拟工具或目标设备约束，再迁移同一反应模型和材质，补等价实测。UE 仍未运行，不宣称淘汰。

当前必须先评审的是直接作用与后果是否值得继续，而不是先做不可逆引擎决定。安装包、部署方式、模型成本或公共世界都没有因此获得批准。
