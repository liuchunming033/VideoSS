# 组合用法示范（9 个，全部可运行）

这 9 个组合来自小红书视频复核，全部通过现有组件按顺序组合实现，**不新增组件**，也不改变组件库数量。每个配方已在 `examples/combination-recipes.json` 中给出 3 个可运行场景，并在 `dist/library/library-expansion-preview.html` 中提供跳转入口。

通用用法：先从 Studio 的组件库复制每个组件的示例 Spec，替换为真实内容；按下面顺序放入 `scenes`。这些是组合结构示范，不是包含事实内容的完整视频 Spec。

## 影子模式 `shadow-mode`

- 用途：影子模式
- 组合：compare（旧流程/只读 Agent）+ panel-replay（真实流量双轨）+ flow（输出不执行）
- 状态：可运行组合
- 示例场景：`examples/combination-recipes.json` 中 ID 前缀 `shadow-mode-` 的 3 个场景（compare → panel-replay → flow）
- 证据来源：#32

## 程序/候选进化池 `program-evolution`

- 用途：程序/候选进化池
- 组合：loop（采样/生成/评估/写回）+ branching-runs（多候选）+ run-metrics/test-matrix（评分）+ table/recap-wall（留存）
- 状态：可运行组合
- 示例场景：`examples/combination-recipes.json` 中 ID 前缀 `program-evolution-` 的 3 个场景（loop → branching-runs → run-metrics）
- 证据来源：#42、#68、#13

## 评测攻防叙事 `eval-tamper`

- 用途：评测攻防叙事
- 组合：code-results/panel-replay（检查/改判卷/反汇编工具）+ diagnostic-table（证据）+ veto-gate（恢复官方测试才判真）
- 状态：可运行组合
- 示例场景：`examples/combination-recipes.json` 中 ID 前缀 `eval-tamper-` 的 3 个场景（code-results → diagnostic-table → veto-gate）
- 证据来源：#26、#24

## 判分器看环境终态 `judge-endstate`

- 用途：判分器看环境终态
- 组合：panel-replay（参考终态/Agent 终态）+ diagnostic-table（逐字段差异）+ test-matrix（0 分/重判）
- 状态：可运行组合
- 示例场景：`examples/combination-recipes.json` 中 ID 前缀 `judge-endstate-` 的 3 个场景（panel-replay → diagnostic-table → test-matrix）
- 证据来源：#57

## 上下文减压三路径 `context-pressure`

- 用途：上下文减压三路径
- 组合：context-timeline（容量）+ observation-masking（压缩/外置/摘要）+ content-retention（遗漏约束对照）
- 状态：可运行组合
- 示例场景：`examples/combination-recipes.json` 中 ID 前缀 `context-pressure-` 的 3 个场景（context-timeline → observation-masking → content-retention）
- 证据来源：#65、#18

## 抽样规模与重复轮次 `sampling-scale`

- 用途：抽样规模与重复轮次
- 组合：data-funnel（原始数据子集）+ loop（重复训练轮次）+ bars/metric（累计次数/上限）
- 状态：可运行组合
- 示例场景：`examples/combination-recipes.json` 中 ID 前缀 `sampling-scale-` 的 3 个场景（data-funnel → loop → bars）
- 证据来源：#6

## 停钩子测试与返工 `stop-hook-rework`

- 用途：停钩子测试与返工
- 组合：loop（测试→回灌→重试/交人）+ code-results（测试输出）+ panel-replay（日志）
- 状态：可运行组合
- 示例场景：`examples/combination-recipes.json` 中 ID 前缀 `stop-hook-rework-` 的 3 个场景（loop → code-results → panel-replay）
- 证据来源：#50

## 多候选择优留档 `candidate-choice`

- 用途：多候选择优留档
- 组合：branching-runs（多份候选）+ run-metrics（择优）+ table/recap-wall（保留理由）
- 状态：可运行组合
- 示例场景：`examples/combination-recipes.json` 中 ID 前缀 `candidate-choice-` 的 3 个场景（branching-runs → run-metrics → table）
- 证据来源：#68、#13

## 温度-采样-下轮输入 `token-probability`

- 用途：温度-采样-下轮输入
- 组合：bars（同一候选两温度的概率）+ token-heatmap（优势）+ context-timeline（选中词进入下一轮）
- 状态：可运行组合
- 示例场景：`examples/combination-recipes.json` 中 ID 前缀 `token-probability-` 的 3 个场景（bars → token-heatmap → context-timeline）
- 证据来源：#63、#33

