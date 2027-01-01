# 组件库扩展：21 个新组件与 23 个可选扩展层

本轮把评审清单中的 25 个新组件、23 项现有组件扩展和 9 个组合配方全部接入可运行组件库。其中 4 个检索组件（`prefix-cache`、`observation-masking`、`retrieval-hop`、`index-build`）见 [检索与上下文动效](retrieval-context-motion.md)；本文记录其余 21 个新组件和 23 个扩展层。该批完成后组件库为 78 个；后续又加入了 `layer-pipeline`、`score-heatmap`、`causal-attention`、`embedding-space`，当前为 **82 个注册组件**。

所有示例数据都是原创模拟，不代表真实用户、模型或研究结果。新组件均自带时间调度，不接受 `animations` 与 `items[].enterAt`。参数细节以 `schemas/video-spec.schema.json` 和 `src/core/validate.js` 为准。

## 第二批 P1 新组件（5 个）

| 组件 | 核心画面 | 关键字段 |
| --- | --- | --- |
| `quota-rebalance` | 固定总量分段条；各类份额同时此消彼长，总量保持不变 | `items` 2–5：`title`、`text`、`value`、`after`；`at` 可选 |
| `veto-gate` | 独立分数始终可见；硬门禁触发后一票否决，不能被高分抵消 | `items` 2–5：`title`、`text`、`value`（0–100）；必填 `gate {label, triggered, text?}` |
| `durable-workflow` | 执行到检查点后中断；保留已完成步骤，从第 K 步续跑 | `items` 3–6：`title`、`text`；`checkpoint` 为 1..n−1 |
| `version-invalidation` | 一次变更向上追溯依赖，逐项标明重跑、重判或复用 | `items` 2–5：`title`、`text`、`action`（`rerun`/`regrade`/`reuse`）；`change`、`version?` |
| `memory-lifecycle` | 常驻上下文与按需存储并排；越限后只转存非核心条目，显示 token 水位 | `items` 2–6：`title`、`text`、`value`、`keep`；`capacity` 必须容纳所有 `keep:true` |

## P2 新组件（16 个）

| 组件 | 核心画面 | 关键字段 |
| --- | --- | --- |
| `receding-plan` | 滚动计划窗口：已执行高亮、未来变暗；新观测到达时同位置替换下一批动作 | `items` 2–6：`title`、`text`、`state`（`done`/`active`/`planned`）；`phaseAt`、`observations` 可选 |
| `prompt-patch` | 失败回执命中指令原句，只对命中句原位新增/改写；权重卡保持未动 | `items` 2–6：`title`、`text`、`before`、`mode`（`keep`/`add`/`replace`）；`weight`、`feedback` |
| `bootstrap-ci` | 按预设重采样序列有放回抽题、原地重算、累积分布，再标观察值与区间 | `items` 2–4：`title`、`text`、`scores`；`questions`、`samples`、`observation`、`interval`、`confidence`、`flips` |
| `streaming-draft` | 同一位置逐段吐出文本；带 `revision` 的 token 原位修订，最后切换为定稿 | `items` 2–6：`title`、`text`、`revision`；`finalText` 可选 |
| `video-patches` | 相邻帧叠成时空体，切网格块、保留通道、压成潜变量条并重排为 token | `items` 2–5；`frames` 2–4、`gridCols`/`gridRows` 2–6、`channels` 1–8、`tokens` 1–64 |
| `cross-frame-attention` | 帧内网格选锚点，跨帧连线到移动目标格，再返回首帧强调 | `items` 2–4：`title`、`anchor {x,y}`、`target {x,y}`；`gridCols`/`gridRows` 2–12 |
| `filmstrip-review` | 大图预览 + 胶片逐格出现；问题插旗，重渲后同一格变为通过 | `items` 3–5：`title`、`text`、`status`（`ok`/`issue`/`fixed`）；`marks` 最多 6 |
| `merge-versions` | base / A / B 并排；互补改动合并，未对齐默认值标冲突并退回重分工 | `items` 2–5：`title`、`base`、`a`、`b`、`conflict?`、`text?` |
| `command-files` | 文件树、命令日志、内容预览三栏联动；读到的事实写入上下文 | `items` 2–5：`title`、`text`、`kind`（`create`/`read`/`hit`）；`commands` 与 items 一一对应 |
| `weight-inspect` | 权重棋盘热图、激活散点簇、输出前后配对点图三视图同步 | `items` 2–4（可选）、`matrix`、`scatter`、`bars`、`trials` |
| `speculative-decode` | 小模型逐字草稿，大模型并行校验；逐位接受/替换，被拒后缀折返 | `items` 3–6：`draft`、`correct`；`speed` 可选（这里不要求 title） |
| `event-metric-matrix` | 用户历程逐事件追加，只写回受影响指标格；撤回事件标“介入+1” | `items` 3–5：`title`、`text`、`effects`、`kind:'withdraw'?`；`metrics` 2–6 |
| `sampling-loop` | 同一候选在低/高温下改变概率与采样结果；选中词写回并进入下一轮 | `items` 2–5：`title`、`value` logit；`temperatures` 两项、`rounds`、`feedback`、`prompt` |
| `queue-batch` | 消息排队、高优插队、连续可批消息合批；冲突后单 worker 串行领取 | `items` 3–5：`title`、`text`、`priority?`、`batch?`；`arrivals` |
| `graph-explore` | 带分数的搜索树逐层扩枝，选最高分节点继续并保留路径 | `items` 2–6：`title`、`parent`、`value`、`chosen?`；恰有一个根节点 |
| `trajectory-filter` | 多轮轨迹压成思考/行动两类小格；verifier 逐行筛留，失败展开出错步 | `items` 3–5：`title`、`text`、`pass`、`steps[{kind,label,error?}]` |

## 现有组件扩展层（23 项）

扩展不是新组件。场景继续使用原组件，只需增加 `extension` 对象；未设置时旧 Spec 的渲染不变。扩展层显示在原组件下方，使用 `src/extensions/<component>.js` 独立渲染模块。

```json
{"component":"bars","extension":{"type":"bars","mode":"relative","items":[{"label":"方案 A","value":0.22}]}}
```

| 原组件 | `extension.type` / 模式 | 新增画面 |
| --- | --- | --- |
| `annotated-figure` | `trace`、`zoom`、`annotated-figure` | 原图描迹、局部读数、同坐标放大 |
| `content-retention` | `local-revision`，或 `mode:'retraction'` | 字段级旧/新修订并排；撤回沿依赖传播 |
| `retrieval-ranking` | `rrf` / `mode:'tokens'` | 多路排名按 1/(k+rank) 融合；逐查询 token 高亮 |
| `text-spotlight` | `cross-panel` / `mode:'constraints'` | 提示词条款与问题片段联动高亮；约束抽取 |
| `equation-steps` | `terms` / `mode:'softmax'` | 公式项展开为局部小曲线/图例；softmax 溢出改写 |
| `denoise-steps` | `dual-track` / `guidance` | 双轨预测、差值勾边与引导强度 |
| `trend-lines` | `trend`、`trend-lines` | 参考上限、第二段、阈值带与区间标注 |
| `bars` | `mode:'relative'` / `point` / `distribution` | 组均值相对优势、参考点图、两组分布对齐 |
| `run-metrics` | `mode:'rejudge'` / `ramp` | 换判分器逐项重算并标松/严；修复分数爬坡 |
| `test-matrix` | `dots` / `beforeAfter` / `filter` / `groups` / `verifier` | 96 题点阵、前后双行、原位筛选、分组成功率、假阳/假阴 |
| `diagnostic-table` | `mode:'order'` / `diff` / `terminal` / `ramp` | 失败重排、diff 激活检查、终态逐字段 diff、分数爬坡 |
| `panel-replay` | `mode:'interface'` / `artifacts` | 工具接口坏/好两版与结果压缩；并行产物换稿与复检 |
| `duplicate-fold` | `mode:'invalid'` / `blocks` | 样例与测试重合标 invalid；按标题分块保留命中 |
| `architecture-focus` | `mode:'leak'` | 撤掉一条边界，同图逐段点亮外泄路径 |
| `loop` | `mode:'keep-discard'` / `stop-hook` | 圆环展开为保留/丢弃直线；停钩子测试→回灌→交人 |
| `mapping` | `mode:'representations'` / `write-set` | Markdown/向量/图切换；写集不重叠的委派契约 |
| `flow` | `mode:'ownership'` / `propagation` | Agent/人工归属标签；依赖失效沿边传播 |
| `branching-runs` | `variant:'rollout'` / `fanout` / `conflict` / `review` | 8 叉 rollout、错误扇出、并行冲突、多轨迹复核 |
| `token-merge` | `token-merge` | 最长匹配 vs 合并记录重放两套切词与 id 对照 |
| `backprop-span` | `variant:'mismatch'` / `drill` | 缓存/重算失配→NaN（0÷0）；逐层形状下钻 |
| `agenda` | `agenda` | 顶部常驻步骤条 + 13 步环形路线图 |
| `document-journey` | `variant:'granularity'` / `chunks` | 目录粒度/面积对照；按标题切块并保留命中 |
| `cards` | `cards` | 单主项轮播、相邻预览与底部标签同步 |

## 预览与示例

```bash
npm test
npm run render -- examples/all-components.json dist/library/all-components.html
npm run render -- examples/all-additions.json dist/library/all-additions.html
npm run render -- examples/combination-recipes.json dist/library/combination-recipes.html
npm run render -- examples/library-expansion.json dist/library/library-expansion.html
node scripts/build-expansion-preview.js
```

- `examples/all-additions.json`：25 个新组件 + 23 个扩展，共 48 个场景。
- `examples/combination-recipes.json`：9 个配方，每个 3 个场景，共 27 个场景。
- `examples/library-expansion.json`：上述合并，共 75 个场景。
- `dist/library/library-expansion-preview.html`：带跳转导航的总预览页。
