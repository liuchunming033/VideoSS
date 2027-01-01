# 检索与上下文动效：缓存、遮蔽、多跳与倒排索引

这组组件把 Agent 与检索系统里最难用静态图说清的四类过程做成确定性动画：前缀缓存命中与失效、观察遮蔽/上下文截断、多跳实体接力、倒排索引构建与增量更新。四个组件都自带时间调度，**不接受 `animations` 与 `items[].enterAt`**；示例均为原创模拟，不代表真实模型或线上数据。

| 组件 | 用途与核心画面 | 关键参数（详见 `schemas/video-spec.schema.json`） |
| --- | --- | --- |
| **前缀缓存** `prefix-cache` | 左侧前缀块序列按顺序排开；右侧显示每次变更的命中块数与重算块数。追加只在末尾重算；前插或改写从第一个差异块开始让后续块失效并重算，当前重算带进度条。 | `items` 2–6 个初始块：`title`≤16 字单行、`text`≤32 字单行可选；`changes` 1–3 次，必填 `mode`（`append` / `insert` / `replace`）与 `title`（≤16 字），`text`≤32 字可选；`insert`/`replace` 必填 `index`（`insert` 在 `0..当前长度`，`replace` 在 `0..当前长度-1`），`append` 不得带 `index`；可选 `at` 秒数，须严格递增且≤duration−0.2，默认按变更次数均匀排期，最终块数最多 9。`items[].enterAt` 不接受。 |
| **观察遮蔽与上下文截断** `observation-masking` | `roles` 模式：同一批观察分两列角色视角展示，不可见项保留斜纹占位并标「不可见」，逐行揭开。`truncate` 模式：候选长输出只留头尾、折叠中段，显示「中段 N 字已省略」与回灌提示。 | 必填 `mode`。`roles`：`views` 必须为 2 个单行角色名（各≤10 字）；`items` 2–6，`text` 必填单行≤48 字，`visible` 取 `both` / `first` / `second`；不得设置 `headChars`、`tailChars`、`collapseAt`、`warning`、`items[].truncate`。`truncate`：`items` 2–6，至少一项 `truncate: true`，`text`≤160 字、最多 3 行，被截断项的字符数必须大于 `headChars + tailChars`；`headChars`/`tailChars` 为 4–80 的整数（默认 24/18）；`collapseAt` 必须在 `duration/2` 到 `duration−0.2` 之间；`warning`≤60 字单行；不得设置 `views`、`items[].visible`。 |
| **多跳检索实体接力** `retrieval-hop` | 2–4 跳按顺序展开：每跳保留查询和证据，从证据中抽出实体并在下一跳查询中高亮；历史跳始终留在画面上，可选末尾答案卡。 | `items` 2–4，每项 `title`（查询，≤30 字单行）与 `text`（证据，≤80 字单行）必填；`entity`（≤20 字单行）对所有非最后一跳必填，且必须出现在该项 `text` 中（大小写敏感）；最后一跳可省略。可选 `answer`（≤60 字单行）、`answerLabel`（≤10 字，默认「答案」）。 |
| **倒排索引构建与增量更新** `index-build` | 左侧文档逐篇扫描词块，右侧按「词项 → 文档 × 次数」逐行填入倒排表；可追加或替换一篇文档，只高亮并重算受影响词项，未变项保留。 | `items` 2–5 篇文档，每项必填 `title`（≤16 字单行）与 `tokens`（2–6 个词，各 1–10 字单行）；可选 `update`：`mode` 为 `append`/`replace`，必填 `title` 与 `tokens`（2–6 个）；`replace` 必填 `index`（0..文档数−1）且 `append` 不得带 `index`。全部文档与 update 的词项去重后最多 10 个；索引按文档扫描顺序逐词建立。 |

四个示例分别在 `src/components/prefix-cache-demo.js`、`observation-masking-demo.js`、`retrieval-hop-demo.js`、`index-build-demo.js`。`observation-masking` 的默认示例展示 `truncate` 模式；`roles` 模式的最小 Spec 可参考测试 `tests/retrieval-cache-motion.test.js` 中的 `roles-demo`。
