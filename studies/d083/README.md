# D083 · 港湾工作室 / 第三版
![CPU 固定机位](tide/proof.png)

第 17–19 场的单帧研究。帆船接近木马凳，纸模港湾与窗外吊机相邻，红灯呼应现实桌面，行星仪呼应旅程开头。窗外石拱桥仅作占位，DSH 接入时替换。尚未完成投影对齐、桌面停靠、取书或现实房间联动。

GLB 的 Orrery 和 Book 分组保持世界坐标。移开时先沿 +Y 抬起 Orrery，保留 Book。底座内侧 X 为 .423 至 .757，底板下表面 Y 为 .858。前板 Z 从 .412 起，留 X .633 至 .674 的书签槽。验证脚本检查分组和静态边界，未做运动碰撞验证。

当前入口 tide/make.py → bash build.sh → python3 verify.py。港湾地形、灯塔、栈桥、帆船、短书签，28 个网格 25089 三角形。CPU 预览修正了负数阴影射线长度，启用反射、木纹、色调映射和边缘压暗。仅用于构图和光影判断。GLB 无这些后处理。旧 evidence 目录的三张图和 blend 都属于 0fe5933，Render.command 复用旧机位参数生成新版，尚未验证。DSH 的窗外模块继续独立工作，保持灯塔轮廓清晰。

---

# D083 · Tide 固定机位验证 / 2026-12-13
基线 7ee2d05，当前只做虚假工作室。baseline-v1/D083.md 为早期设计记录，本次只收录文字，未复制其中引用的参考图及归档。此次取本地 sample-v4，未核实与另存 Graybox-Tide.zip 相同。无主线改动。

![既有 Cycles 样片](tide/evidence/paper.png)


## 复验
在 studies/d083/tide 下运行。Node 24、Three 0.182.0、Python 3、Clang。构建会覆盖派生文件，请在干净工作树执行。

    npm install --ignore-scripts --no-package-lock
    bash build.sh
    python3 verify.py
    bash Render.command

本轮复用已安装的 Three。build 和 verify 已通过。make.py 固定种子 61，米制 Y 向上。JSON 经 Three 导出 GLB、回读为 19 组 15320 三角形，由 CPU 生成 1100×700 proof.png。JSON 和回读 bin 与本地 v4 一致。proof.cpp 仅供此固定模型，禁止直接扩大网格规模。验证脚本的计数只适用于冻结样板。

Cycles 从同一 JSON 建模，坐标 (x,-z,y)，独立生成材质和灯光。GLB 不携带该节点图。evidence 是 v4 既有 16 采样输出，raw 20.09 秒、clay 22.11 秒、paper 26.20 秒。新增 Render.command 使用 Blender 4.2 CPU 四线程，在 run-* 生成三套场景和帧。当前执行环境 Blender 4.2.9 在 Metal 设备探测时崩溃，未复验新入口。旧 paper.blend 可单独打开，请另设输出路径。无实时性能或美术通过结论。

## 分工与交接
DSH 请从 codex/d083-tide 分出 dsh/d083-window，只写 studies/d083/modules/window/。先做窗外地形的近中远三层，交付 generate.py、window.json、README。以 tide/make.py 现有窗外山形范围为边界，保留窗格、桌面与天空亮部。远层压低对比，近层打破等距锯齿，避免与桌面细杆重叠成一排。不要改房间或机位。命令 python3 generate.py 应在模块目录生成可重复的 window.json。每批 [标签,线性RGB,扁平XYZ,扁平三角索引]，标签 Window 前缀，米制 Y 向上，索引从零开始。列出替换哪些旧几何、包围盒、种子、面数及复跑命令。以分支提交交接。

Codex 独占 tide/、相机、材质、灯光、合成及集成。下一次先复跑 Cycles，检查纸折处黑边、书签入水和桌下暗部。锁光照后单独替换窗外几何，保留原图和同机位对照。DSH 不需等待灯光调试。待作者看过对照再决定是否扩展场景。本轮不做航线、全轴或发布。
