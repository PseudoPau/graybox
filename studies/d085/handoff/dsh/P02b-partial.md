# D085 / P02b 部分入库（4/12）· 28 件

- 实现提交：`8ed30a77caab640774aa3a62aef4e0c76ab7b89e`
- 校验：`node contracts/check.cjs 28` → **28 works 28 parts**
- 目标 36 件，还差 8 件；本批只入库通过轮廓门槛的 4 件

## 已入库 4 件

| workId | 类别 | 原作 | 来源 | 许可 | 裁法 |
|---|---|---|---|---|---|
| `hokusai-storm-fuji` | mountain | 北斋《Storm below Mount Fuji》，约 1830–32 | Met 36492 | CC0 | 暗/红色山体掩码，天空去掉 |
| `hokusai-red-fuji-met` | mountain | 北斋《South Wind, Clear Sky (Red Fuji)》，Met 印本 | Met 55736 | CC0 | 红色山体 + 暗色掩码，蓝天空/云去掉 |
| `denis-cloud` | cloud | Simon Denis《Cloud Study (Early Evening)》，约 1786–1806 | Met 438642 | CC0 | Canny 云边缘线稿 |
| `lionel-cloud` | cloud | Lionel Bicknell Constable《Cloud Study at Hampstead Heath》，1850–87 | Met 341074 | CC0 | Canny 云边缘线稿 |

全部 Met Open Access（CC0）；原图和透明 PNG 在各自 `library/<workId>/`。

## 未入库 8 件（为什么）

候选与问题：

- `hokusai-kanaya-fuji`（Met 56365）：满幅风景，线稿把天空/田地/人物全框进来。
- `hokusai-nakahara-fuji`（Met 56384）：同上，富士只是背景。
- `kano-mist`（Met 45070）：挂轴装裱边和纸底无法用全局键去掉。
- `hiroshige-mist`（Met 36520）：满幅版画，雾带与前景连在一起。
- `wright-ruins` / `wright-buildings` / `wright-street` / `wright-tower`（Met 405720/405728/405729/405730）：Wash 素描纸底与淡墨亮度接近，纸色键保不住“透明纸底”。

这三轮（P02a 初版、P02a 二版、P02b）都撞到同一个问题：**满幅纸本作品用自动纸色/边缘分割，只能得到矩形纸底或断线**，达不到你定的“沿对象轮廓、去矩形底色”。

## 需要你决定

1. **人工逐件描轮廓**：我为这 8 件逐个定义 20–60 个轮廓点，再生成 alpha。质量可控，但每件要手工，速度慢。
2. **本地分割模型**：装 SAM/rembg 一类模型自动出 mask，再人工修边。需要下载模型、跑 CPU/GPU；可能比手工快，但要先验证。
3. **换源**：只收“单一对象 + 干净背景”的作品（富士、补子、型纸、云研究），把山/建筑的数量目标改成更容易达到的比例。

在决定前，P02b 停在 4/12，总数 28；没有把 8 件坏资产提交。

## 证据

- 浅/深底：`handoff/dsh/evidence/P02b/P02b-partial-light.png`、`P02b-partial-dark.png`
- 可复跑（仅 4 件）：`handoff/dsh/tools/build_p02b.py`
