# D088 · 五条旅程与实际重复验证

所有记录来自真实 `LivingArchive.html` 浏览器运行；A 的正航由 `capture-voyage.cjs` 无 `seek` 录制；B/C/D 使用调试 `seek` 到站点后做真实点击、拖看、倒航、手绘与封存，仅为了在可控时间重复验证。证据在 `evidence/d088/journeys/`，全收集在 `evidence/d088/collection/`。

| 旅程 | 经历 | 结果 | 证据 |
|---|---|---|---|
| **A · 第一次抵达** | 新访客从盒中启程；真实正航到终点；到达不自动打开收藏册；翻册、在纸上实际拖一笔、封存；进入下一次航行；刷新 | 到达 `end:true`、`bookOpen:false`；封存后 run 1→2，H-001（base 60 + strokes 1）；第二航 2.39 处 H-001 铜线进入世界；刷新后 H-001 仍在收藏册（“两张大陆”） | `A.json`、`A-paper-before-seal.png`、`A-second-run-H-001.png`；正航录像 `evidence/d088/flight/forward.webm` |
| **B · 侧看、收集与影响** | 新访客在 5.84 侧看桥并回正；收 A-010（构图八号 · 圆）与 A-004、B-004；真实拖动纸面封存 | imprint≈.82；A-010、A-004、B-004 入册；手稿 base 70（高于无收集的 60），且含 A-010 场/桥痕迹；封存成功 | `B.json`、`B-paper-before-seal.png` |
| **C · 倒航与再次穿过** | 侧看桥后真实点击“倒航”至 5.36，再正航至 6.27；回看桥/T02 | imprint .791 在倒航、正航中保持；状态连续，无重启；桥的过渡不再是硬切 | `C.json`、`C-bridge-before-reverse.png`、`C-bridge-reversing.png`、`C-bridge-forward-again.png`；倒航录像 `evidence/d088/flight/reverse.webm` |
| **D · 再次进入、再次留下** | 连续两次抵达、各留一张手稿（第二航收 A-010）；刷新；看两件手稿；重置再刷新 | 两航后 run=3，found A-010，H-001/H-002 分层保存；刷新后两件 H 均在收藏册；重置后 found 清空（0/36），H-001/H-002 仍保留；再刷新仍保留 | `D.json` |
| **E · 全然收集** | 沿航程逐个停靠点点击真实 `#finds`；收集全部 36 件；结合 D 的重置与手稿保留 | 36/36，32 个停靠点有可点项目；B-004 真实中心点击通过；没有清空手稿 | `collection/all.json`、`collection/all-36.png`；重置见 `D.json` 与 `d086-check.cjs` |

## 实际重复验证

- `A` 在 **不 seek** 的完整正航后进入封存流程；`forward.webm` 为实际正航（141.8 秒，1×），`reverse.webm` 为实际倒航（134.8 秒，1×）。
- 刷新回归：A 的 H-001、D 的 H-001/H-002 在两次刷新和一次重置后均保留；`db.found` 在重置后归零。
- 倒航：C 实测从 5.84 倒到 5.356，再正航回到 6.272，imprint 保持 .791；`smoke.cjs` 还覆盖 12/30/60/120 Hz 的制动与倒向。
- 旧边界：全收集后再进入时收藏册有 36 项，手稿项另计（计数分母 36 + H 手稿；A 第二航显示 0/37），不把 H 手稿算成馆藏收集。

## 未验证/限制

- B–E 的站点切换用 `seek`，不是全程实时航行；全程实时证据来自 A 的正/倒航录像。
- 没有在 Safari/iOS、真实触控板设备上重复；触控板输入仅由代码路径和桌面 Chromium 轮询检查。
- 尚未完成独立的 Codex 验收。
