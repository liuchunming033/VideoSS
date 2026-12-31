# 工程解说动画组件

在春和 Studio 的组件库里按 ID 搜索，可播放预览并导出场景 Spec。六项合辑的源码见 [engineering-motion.json](../examples/engineering-motion.json)。示例使用模拟记录与数据。

| 组件 ID | 适用场景 | 参数约束 |
| --- | --- | --- |
| `panel-replay` | 工具调用、模型与外部系统交互 | 2–4 个面板。每项有 `title` 和 `text`，正文至多 105 字符、5 行。已展示的面板保留，最近的面板获得焦点。 |
| `code-results` | 代码修复及边界用例演示 | `snippet.before`、`snippet.after` 各至多 100 字符、2 行。1–5 个用例，各用 `title` 标记输入、`value` 提供结果文本。 |
| `context-timeline` | 上下文增长、截断及压缩 | `capacity` 为正整数，单位为 token。2–7 次调用，各用 `value` 表示总用量、`retained` 表示保留量，满足 `0 ≤ retained ≤ value ≤ capacity`。 |
| `rollback-compare` | 版本恢复与撤销 | 两条轨道各用 `title` 命名，`label` 与 `value` 为左右端点。可用 `text` 说明结果。首项的 `enterAt` 触发回滚，第二条轨道保留修改后的状态。 |
| `test-matrix` | 测试覆盖率与方案验证对照 | `matrixLabels` 为两个行标题。2–7 个测试用例，每项的 `baseline` 与 `status` 可用 `pending`、`pass`、`fail`。同列的两项结果一起更新。 |
| `diagnostic-table` | 故障排查与评测复盘 | 2–5 条记录，各用 `title`、`text`、`value` 提供表格内容，`detail` 为展开区文本，至多 135 字符、3 行。可选 `columns` 自定义三个列标题。 |

`enterAt` 以场景内秒数表示，省略时由组件安排。回滚轨迹、矩阵状态和诊断行展开使用组件自身的动效形态，可以通过动画时间轴调整触发时间。
