# D085 / DSH 下一轮执行指令：Art Direction Compiler
2026-12-14 | 适用分支 dsh/d085-experience | 本轮仅 D085

你现在的目标是实际改善 LivingArchive 的艺术表现与连续事件，而不是继续无目标收集素材或写规划。完整开工包：[ART-DIRECTION-START-PACK.md](ART-DIRECTION-START-PACK.md)。在改动任何代码前完整阅读；本文件是本轮入口，开工包是详细任务、约束、验收标准。保留其他分支职责和历史通用规则。

## 同步（保护作者本地成果）
远端原基线 bfdb483，作者报告本地提交 86dc0ca；此次远端仅新增任务文档。
1. 在现有 D085 experience worktree 执行 git status --short、git branch --show-current、git rev-parse HEAD、git fetch origin；确认本地工作和未提交内容不丢失。
2. 如本地与远端分叉，检查 git log --left-right --graph HEAD...origin/dsh/d085-experience 及共同祖先；保留本地 86dc0ca，使用非破坏性的 merge 整合远端；若有冲突，审查两边真实改动，保留本地有效修复及远端文档，不盲选 ours/theirs。遇到复杂冲突先保存 checkpoint，并报告。禁止 reset --hard / force push / 覆盖作者成果。不要盲目 git pull --rebase。需要先读文档时可用 git show origin/dsh/d085-experience:studies/d085/handoff/dsh/experience/ART-DIRECTION-START-PACK.md。
3. 记录同步后 baseline，读取现有 REVIEW/STATUS/ASSET-MAP、实际 runtime source 及本包指明的 Codex 12-14 决议；不能把历史记录当成当前运行结果。

## 本轮顺序
- P0 T01：山水、气候、地景接触与层次，修正 E01 漂浮卡片。
- P0 T02：在纯线拱对照上，用同一骨架表达实体/结构/投影及递归关系，不恢复 B-003 货架。
- P0 T03：峡谷、切口与抽象力场共享关系，保留 A-010 持久状态与黑方块入口。
- P1 T04：纸张、墨迹与纤维分岔的跨尺度变化，保留工作室。
逐项做规则卡→低成本构图→可运行变体→原航行整合→实机证据→局部 commit。允许正常、可逆的实现决策，不必等待每一步人工回复；重大体验改动/付费服务/发布须另获批准。不能可靠看图就标明，并交付实机图给 ChatGPT 审核，绝不编造视觉通过。失败局部保留可运行好版本，记录后继续其他任务。

## 交付
实际 LivingArchive 候选、可复用规则/生成器、反例、匹配实机前后图/侧视/连续帧、完整正反航行及功能回归；更新本目录 STATUS.md / REVIEW.md / ASSET-MAP.md。构建源文件后生成 HTML，执行真实测试并记录命令。只推送 dsh/d085-experience，正常 fast-forward；不要合并 main、发布或改 library/integration 分支。若本地资源或冲突使推送不可安全进行，保留本地 commit 与证据，报告确切阻塞。
结束时以一份简洁报告回答：实际改变了什么、源作品如何改变生成规则、效果和失败证据在哪里、全程/收藏回归是否通过、提交 SHA、仍需作者/ChatGPT 判断的是什么。实现完成 ≠ 美术验收通过。
