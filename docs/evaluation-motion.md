# 评测与证据动画组件

用组件 ID 在春和 Studio 中检索、播放和导出 Spec。完整案例见 [evaluation-motion.json](../examples/evaluation-motion.json)。示例数据与图形均为原创演示。

| 组件 ID | 主要参数 | 适用场景 |
| --- | --- | --- |
| `document-journey` | 2–5 组文档。每组 `value` 为 1–999 页，`supplement: true` 表示稍后加入的来源。可用 `focusIndex` 展开一个分组的 `text`。 | 叠页、铺展、页数递增和目录归组 |
| `branching-runs` | 2–5 次运行，每项有 2–4 个 `steps` 和一个 `status`。可用 `headline` 命名共同输入。 | 对照同一任务的不同执行分支 |
| `evidence-trace` | 2–5 对证据与步骤。`text` 为证据摘录，`title` 为步骤名，`detail` 为对应判断。 | 在原文和轨迹间接力聚焦 |
| `coverage-zoom` | 2–5 个测试组。`value` 为 1–1000 项，`status` 区分通过、失败和未覆盖。可用 `focusIndex` 聚焦一组并展示其 `text`。 | 展示覆盖范围和漏测点 |
| `run-metrics` | 2–6 行任务，每行 `results` 等长，包含 2–6 次 `pass` 或 `fail`。 | 同一矩阵切换平均通过率、至少一次通过和每次通过 |
| `trend-lines` | 两条曲线共用 2–7 个 `axisLabels`。每条的 `samples` 为对应的 0–100 百分比。 | 同刻度下比较上升、下降及其他趋势 |
| `mapping-fan-in` | 2–7 项输入。`title` 为源，`value` 为目标文本。相同目标自动归组并显示计数。 | 展示分类、归一化和多对一合并 |
| `judge-calibration` | 2–6 个样本。`labels` 依次放置人工 A、人工 B 和模型标签。 | 区分人工分歧、模型不一致与人工共识 |
| `score-wiring` | 2–6 路输入。`value` 为 0–100 分，`included` 决定是否参与等权平均。 | 展示哪些证据真正进入了总分 |
| `holdout-reveal` | 两项分别代表开发集和保留集，`value` 为 1–1000 项。只给第二项填写 `score` 以及可选的 `enterAt`。 | 保留集保持封存，只揭晓汇总得分 |
| `layer-pipeline` | 2–4 层。`divert:'reject'` 的层把 `share`（0.02–0.5，示意）比例的样本拦入托盘，`label` 命名托盘；至多一层 `divert:'escalate'`，升级到画在上方的最后一层。`scoring: true` 的层在样本停留时显示三格打分。场景级 `focus` 高亮一层，`callouts`（1–4 条 `{target,text,at,place?,cue?}`）按时间出现；`inputLabel`、`outputLabel` 可选。流量为示意，画面固定角标「示意流量」。 | 代码规则 → LLM 打分 → 人工复核之类的分层过滤与升级 |
| `score-heatmap` | `scoreColumns` 1–5 列；2–6 行，每行 `scores` 与列等长，取 `scale`（默认 1–5 整数，跨度 ≤ 10）内的整数或 `null`。`columnAt` 指定各列填入时刻；`weakFocus {at, above}` 把 ≥ above 的格压暗；`highlights` 1–4 条 `{row,col,tone:'weak'|'watch',text?,at,cue?}`。 | Likert 逐维度打分、多版本逐项评分对照 |
| `recap-wall` | 5–7 张卡。`focusIndex` 指定中心卡。可用 `image` 与 `alt` 放入有权使用的缩略图。 | 从中心结论拉远到全片回顾 |

`focusIndex` 从 0 开始。`branching-runs` 和 `coverage-zoom` 中的 `status` 接受 `pass`、`fail`、`pending`。逐项揭晓可通过 `enterAt` 指定场景内秒数。文档铺展、统计口径切换和卡墙拉远按场景比例排期，也可通过 `animations` 调整对应事件的起止时间。保留集的示例内容无需写入 Spec。
