# 注意力与嵌入空间动效

这两个组件来自对《3分钟看懂大模型训练：从网页到第一个字》的再次审阅。它们补齐了当前组件库里的两个结构：序列内的**因果自注意力**，以及同一个对象的**编号 → 向量 → 语义空间**映射。

两者都不接受 `animations` 与 `items[].enterAt`，使用自身时间调度；示例数据均为原创示意，不代表真实模型输出或研究结果。

## 因果注意力 `causal-attention`

| 项目 | 说明 |
| --- | --- |
| 核心画面 | 2–6 个 token 排成行；下三角显示 query 对已出现 key 的权重，上三角是因果 mask。每行按时间依次展开，右侧同步显示当前 query 的权重条。 |
| 字段 | `items` 2–6：`title`≤16 字、`text?`、`icon?`；`weights?` 为三角矩阵，第 i 行有 i+1 个 0–100 的数且和为 100；`rowAt?` 为每行展开的绝对秒数（严格递增、≤duration−0.5）；`layer`/`layers` 为 1–12 的整数，`layer ≤ layers`；`head?`≤20 字。 |
| 默认值 | 不写 `weights` 时按「越靠右越近期」生成示意权重；不写 `rowAt` 时在前段到后段均匀展开。 |
| 数据属性 | 根节点 `data-causal-attention-phase`、`data-attention-row`、`data-sequence-length`、`data-masked-cells`；每格 `data-attention-row`、`data-attention-col`、`data-attention-weight`、`data-attention-masked`。 |
| 复用场景 | Transformer 自注意力、因果 mask、长上下文、代码补全上下文、RAG 上下文权重。 |

示例：5 个 token，`weights` 为下三角；第 2 行完整展开时，当前 query 只显示前 3 个可见位置。

## 编号到向量空间 `embedding-space`

| 项目 | 说明 |
| --- | --- |
| 核心画面 | 2–5 个对象从编号/名称展开为向量，再由当前对象的向量逐个填入；点按时间落入二维散点图，余弦相似度达到阈值时连线并标出 `cos` 分数；同一 `cluster` 的点有淡色包络。 |
| 字段 | `items` 2–5：`title`≤14 字、`vector` 3–8 个 -100–100 的数；可选 `id`≤12、`cluster`≤10、`x`/`y` 0–1（必须成对）；`threshold?` -1–1（默认 0.75）；`axisLabels?` 两个标签；`background?` 最多 60 个 `{x,y}` 点。 |
| 坐标 | 所有 item 都有 `x/y` 时直接使用；否则用向量前两维归一化投影到 0.14–0.86。 |
| 数据属性 | 根节点 `data-embedding-phase`、`data-focus-index`、`data-token-count`、`data-visible-count`、`data-edge-count`、`data-active-edges`、`data-embedding-dimensions`；向量格有 `data-vector-index`/`data-vector-value`。 |
| 复用场景 | token embedding、语义检索、向量数据库、聚类、推荐、异常检测。 |

示例：4 个对象、4 维向量；“猫/狗”和“火车/汽车”分别在动物与交通簇内连线，阈值 0.80。

## 查看与预览

```bash
npm test
npm run render -- examples/all-components.json dist/library/all-components.html
node scripts/agent.js describe --type component --id causal-attention
node scripts/agent.js describe --type component --id embedding-space
```

当前两个示例在 `examples/all-components.json` 末尾，工作台组件库可按名称或 ID 搜索。
