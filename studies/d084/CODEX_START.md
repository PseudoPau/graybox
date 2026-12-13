# Codex · 主体验与验收
在 codex/d084-experience 工作。独占 core、navigation、interaction、collection、book、archive、narrative、renderer、registry/codex*.json、宿主入口。integration 上另维护 contracts、handoff/codex、integration 与集成构建。不要直接改 DSH 分支。
1. 以 D083 首航与终幕为回退。解除强制解锁，初速度、惯性、悬停、反向，第一人称跨尺度。优先 00–02、09–10、16–17。原版负尺度单独比对。
2. 接 v1 代理，做视线发现、采集副本、跨轮去重、收藏册和本地保存。空收藏也能抵达。策展 12 件 A/B/C 各 4 件，自制解读与图解、查证作者出处与许可，配 DSH 的 18 件。保存每航末页矢量原稿和稳定 ID，下一航至少投放一件旧作，可重新发现。
3. 实现内部登记预览、资料和状态管理，再完善音效、HUD 与历史关联。首轮验收跑零收藏、正常采集、倒航、重开和二次捡回笔迹，记录真实截图与失败。
4. 接手时 git fetch origin，列出 origin/dsh/d084-production 的 studies/d084/handoff/dsh/，按报告定位交接 SHA，核验路径、来源、数量和 npm test。在临时集成工作树先试合该批精确 SHA，检查实例释放、视线命中、模型尺度、双版本与实景。通过再合 integration，未通过不带入。写 handoff/codex/001.md 等，列批次 SHA、接收或返修、证据、重现、接口变更与下一任务。推 integration 供 DSH 拉取。保留两方提交历史，不合 main、不部署。未运行的会话不会自动轮询。
