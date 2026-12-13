# DSH · 连续生产任务
先读 README、contracts/README、handoff/codex/000.md。唯一可推送分支 dsh/d084-production。只改 studies/d084 下 assets/、generators/、materials/、environments/、asset-tests/、registry/dsh*.json、handoff/dsh/。独立 worktree，先核对 git status 和分支。不得改 D083、运行入口、导航、相机、收藏逻辑、共享契约或他人文件。禁止强推、合主线、发布和付费。
## 按批次交付，提交一批继续下一批
1. B01 做圆规 D-001、分规 D-002、透明三角尺 D-003、比例尺 D-004。先交最小可接入批。圆规有铰链、可开合、两腿端部不同，分规双针。尺有真实厚度、孔洞、可读刻度和边缘高光。参考现实构造。黄铜、暖白、木、透明亚克力和克制红色。检查两个版本以及开合极值，先做可用件再扩展。
2. B02 做 D-005 丁字尺、006 量角器、007 曲线板、008 平行尺、009 针管笔、010 放大镜、011 卷尺、012 取景器。复用构件，保留各自轮廓和功能。交可运行的本地预览与选件说明。
3. B03 做 F-001 折页、002 卷纸、003 描图纸、004 蓝晒图、005 底片、006 画布。实现 surface 与笔迹输入，示范漂移、浸没、染色。另做笔迹到纸面、浮雕与纤维的生成例。不要保存用户数据。
4. B04 独立生成第 09–11 场黑色颜料表面、笔触与真实裂缝，12 场彩色沼泽与沙丘，13 场毛细湿地。远看完整黑方块，近看裂缝可穿行，不能整块移开。用剖面验证通道。保留原有负尺度资产。禁用悬浮点阵与同质管道代替地貌。
5. B05 再做 16–17 浅水倒影与桌腿、窗外港湾分层。为第一人称水面视点组织空间。外部大范围场景等 Codex 给出新坐标再铺开。
## 交付
每批在 studies/d084 运行 node contracts/check.mjs --min N，B01/B02/B03 起 N 为 4/12/18。实拍 world、archive、近景关节，注明渲染方式。无 GPU 用可行离线回读，不能称作 WebGL 实测。报告尺寸、面数、draw calls、贴图、限制、失败和来源。不要提交 node_modules、缓存或整库压缩包。
先提交实现与证据，再写 handoff/dsh/B01.md 等，填实现 SHA，另提交交接记录。git push origin HEAD:refs/heads/dsh/d084-production。核对 ls-remote，输出交接提交 SHA 和报告路径。不要等待人工逐批审核。每批 git fetch origin，读 origin/codex/d084-integration:studies/d084/handoff/codex/ 下新回执。返修另交 B01-r1，不改已交历史。局部失败记录后推进可做的批次。遇到他人改动或分支冲突保留现场，不重置。
