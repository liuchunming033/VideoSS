# 技术解读动效：公式、数据、图像与不确定性

本组组件用于把技术内容中的**推导过程、数据流失、图像变化、时间约束与证据缺口**直接画出来。它们是可复用的确定性播放组件，不执行公式求解、图像生成、去重或测试；示例中的公式推导、图片、数字和计时均为原创演示或模拟数据，正式视频请替换成可核查的真实内容。

在本地工作台的「动画组件库」可按名称或 ID 检索、播放并复制场景 Spec。以下组件均无外部网络依赖，图片示例使用内嵌 PNG data URL。

## P0：优先新增

| 组件 | 用途与核心画面 | 关键参数（详见 `schemas/video-spec.schema.json`） |
| --- | --- | --- |
| **公式推导步骤** `equation-steps` | 前序推导行留在上方形成推导痕迹；当前公式大号呈现；旁注与可选符号表随当前步骤切换。适合数学公式、损失函数、递推关系。 | `items` 2–5；`title` 为单行公式（≤72 字），`text` 为旁注（≤96 字、最多 2 行），可选 `label`（≤10 字）、`enterAt`（严格递增、≤duration−0.9）。可选 `variables` 1–4 项 `{symbol≤10, meaning≤40}`。本组件自行计时，禁止 `animations`。不解析 LaTeX，使用 Unicode 纯文本。 |
| **多阶段数据漏斗** `data-funnel` | 2–5 阶段逐级收窄的漏斗条，显示各阶段真实数值、相对首阶段的保留比例、相对上一阶段的减少量；当前阶段高亮、已出现阶段保留。适合数据清洗、召回率、成本优化。 | `items` 2–5；`title`≤14 字单行、`text`≤52 字单行可选；`value` 为 1–1e15 的整数，必须单调不增；`unit` 可选≤8 字；可选 `enterAt` 严格递增。本组件自行计时，禁止 `animations`。 |
| **图像前后变换对照** `frame-transform` | 先展示变换前图片，再用擦除边界揭示变换后图片，最后依次高亮 1–3 个变化区域与图例。适合去噪、超分、局部重绘、风格迁移等图像任务。 | `items` 必须恰好 2 项：变换前/后各一，含 `title`（≤16 字单行）、`alt`（≤50 字单行）、`image`（仅内嵌 PNG/JPEG/WebP/GIF base64 data URL）；`wipeDirection` 可选 `left-to-right` / `right-to-left`；`focusRegions` 可选 1–3 项 `{x,y,w,h,label}`，坐标为 0–1 归一化，`w,h>0.01`，框须在图内，`label`≤14 字单行。建议两图均为 16:9。 |

## P1：高价值增强

| 组件 / 模式 | 用途与核心画面 | 关键参数 |
| --- | --- | --- |
| **`bars` · 差值模式** `barsMode: "delta"` | 每项从共同基线向上/向下生长的差值条，显示真实值、基线值及带正负号的 Δ（如 `+8` / `−7`）。 | `baseline` 必填（±1e15）；每项 `value` 为 ±1e15 内的有限数；`unit` 可选≤10 字。保留原 `percent` 模式（0–100）。 |
| **`bars` · 数量级模式** `barsMode: "log"` | 用对数刻度条长比较跨数量级的值（如 120 万 vs 1.2 亿），标签保留真实原值并注明「对数刻度」。 | 每项 `value` 为 `(0, 1e18]` 正数；`unit` 可选。基线若提供须为正数。 |
| **截止时间竞速** `deadline-race` | 同一模拟时间轴上多条进度条向前竞速，竖直截止线标记 deadline；显示模拟时钟、各参与方耗时和按时/超时状态。适合延迟预算、异步请求、流式超时。 | `deadline` 必填（0–1e6）；`items` 2–4，`title`≤18 字单行、`value` 为 0–1e6、`text`≤48 字单行可选；`enterAt` 可选（严格递增）；`unit`≤8 字、`deadlineLabel`≤24 字；本组件自行计时，禁止 `animations`。 |
| **`loop` · 迭代状态流** `stateFlow: {fixedWeight, inputLabel?}` | 模型参数固定不变，多个隐藏状态 `h₁…hₙ` 逐次更新；顶部固定「模型参数」与「输入」，底部强调「改变的是状态，不是权重」。适合 RNN/Transformer 循环、定点迭代、状态机。 | `fixedWeight` 必填（≤26 字）；`inputLabel` 可选（≤24 字）；`items` 2–6，每项 `title`（≤16 字单行，示例为 `h₁ = fθ(x)` 形式）、可选 `text`（≤32 字单行）。不得与 `loopControl` 同时使用；本组件自行计时，禁止 `animations`。原 `loop` 与 `loopControl` 用法保持不变。 |
| **重复项折叠** `duplicate-fold` | 4 个阶段：逐条扫描 → 显示去重键并同色归组 → 非代表条目折叠淡出 → 汇总「原 N → 唯一 M，折叠 N−M」。适合数据去重、缓存命中、代码重复。 | `items` 3–7，`title`≤20 字单行且唯一、`value` 为 1–30 字去重键/哈希字符串（同值即同组，首次出现者为代表）、可选 `text`≤42 字单行；`foldLabel`≤16 字、`unit`≤8 字。本组件自行计时，禁止 `animations` 和 `enterAt`。 |
| **图像引线标注** `annotated-figure` | 左侧离线示意图 + 右侧标注卡；按时间逐项出现虚线引线、锚点圆环与当前高亮卡片；全部出现后保持。适合设备/架构/人体/流程图逐点讲解。 | 场景级 `image` 必填（内嵌 PNG/JPEG/WebP base64 data URL）、`imageAlt` 可选（≤100 字）；`items` 1–5，`title`≤12 字单行、`text`≤40 字单行可选、`x,y` 为 0–1 归一化锚点（基于 16:9 显示区域中心裁剪）；`enterAt` 可选（严格递增）。本组件自行计时，禁止 `animations`。 |

## P2：边界、阈值、证据与训练范围

| 组件 / 模式 | 用途与核心画面 | 关键参数 |
| --- | --- | --- |
| **阈值区间定位** `threshold-range` | 一条共享数轴 + 有效区间色带；2–5 个标记按顺序从最小值滑到各自目标值并停在数轴上，显示参数名、精确值、说明和「区间内 / 越界」。适合学习率、风险阈值、温度、SLA 区间。 | `min < max` 必填；可选 `unit`≤8 字；可选 `interval` `{from,to,label?}`，`min≤from<to≤max`，`label`≤18 字。`items` 2–5：`title`≤16 字单行、`value` 位于 `[min,max]`、`text`≤36 字单行可选、`enterAt` 可选严格递增。本组件自行计时，禁止 `animations`。 |
| **参数旋钮仪表盘** `parameter-dials` | 2–6 个圆形刻度盘、指针从最小值扫到目标值，显示名称/读数/单位/说明；当前旋钮高亮，前面旋钮保留，最终同屏比较全部参数。适合混合检索权重、推荐权重、路由参数。 | `items` 2–6，每项 `{title≤14字单行, value, min, max}` 必填且 `min<max`、`value∈[min,max]`；`text`≤28 字单行、`unit`≤8 字、`decimals` 0–3、`enterAt` 可选。本组件自行计时，禁止 `animations`。 |
| **证据缺口矩阵** `evidence-gap-matrix` | 来源/模型为列、检查项为行，逐行扫描披露状态；区分「已报告 / 未报告 / 未验证 / 不适用」，保留已揭示单元格与底部状态计数。适合论文对照、模型卡比较、尽调。 | `sources` 为 2–4 个不重复单行列名（各≤14 字）；`items` 2–5 行：`title`≤18 字单行、`text`≤28 字单行可选、`cells` 与 `sources` 等长且每格为 `reported`/`absent`/`unverified`/`na`。本组件自行计时，禁止 `animations`。 |
| **反向传播梯度边界** `backprop-span` | 先在 3–8 个层块上从左到右点亮前向激活，再从右到左点亮反向梯度，到 `gradientStart` 指定的最早接受梯度的层停止；更早层弱化为「不反传」冻结层。适合 BPTT 截断、冻结层、LoRA。 | `gradientStart` 必填整数，`0≤gradientStart<items.length`；`items` 3–8：`title`≤12 字单行、`text`≤26 字单行可选。可选 `forwardLabel`≤16 字、`gradientLabel`≤16 字、`frozenLabel`≤12 字。本组件自行计时，禁止 `animations` 与 `items[].enterAt`。 |
| **全片章节导航** `chapterNav`（模板层） | 在 Video Spec 顶层设 `chapterNav: true` 后，HTML 播放器在标题与画布之间显示持续章节按钮；当前场景高亮，点击任一章节暂停并跳到该场景起点，播放/拖动时间轴时自动同步当前章节。不参与场景帧合成，不是组件库里的单场景组件。 | 顶层布尔值，默认关闭；章节标题取各场景 `scenes[].title`（换行折成空格），顺序即场景顺序。它属于 HTML 播放器外壳，静态帧/`renderScene` 不包含此栏。关闭时不改变旧版播放器输出。 |

## 追加 P1：token 与时间状态（来自第二轮 108 条笔记排查）

这一组补足三类现有组件不擅长表达的过程：token 如何被合并、画面如何按去噪步骤变清晰、每个 token 的带符号权重，以及 always-on 系统里 Run 与 Asleep 的时间构成。四个组件同样使用主题 Token、确定性时间函数与内嵌资源，不访问网络。

| 组件 | 用途与核心画面 | 关键参数（详见 `schemas/video-spec.schema.json`） |
| --- | --- | --- |
| **token 合并过程** `token-merge` | 一串字符/Token 贴片停在轨道上；每一步把相邻的 `from` 两个贴片标为高亮并滑向中心，渐隐后由合并出的 `to` 贴片接管；右侧「合并记录」逐步打勾，未到的规则显示为「待揭示」。适合 BPE、分词、词表合并。 | `initialTokens` 必填，2–16 个单行字符串（各≤12 字）；`items` 2–5：`title`≤28 字单行、`text`≤48 字单行可选、`from` 必须恰好两项（各≤10 字）、`to`≤20 字且必须等于 `from[0] + from[1]`；每一步的 `from` 必须按顺序在当前序列中相邻出现，否则校验失败（合并后序列长度 −1）。可选 `enterAt`（严格递增，≤duration−0.9）；`animations` 必须为空。贴片宽度按字符数估算，轨迹超过 556px 时整体等比缩放。 |
| **逐步去噪示意** `denoise-steps` | 2–5 张同一画面的步骤图叠放并按顺序交叉淡入；右侧显示大号步骤计数、步进轨道、当前标题/说明/时间标签；可在图片上叠加可选 latent 栅格，进度越靠后栅格越淡。适合扩散模型、迭代生成、由粗到细的修复过程。 | `items` 2–5，每项必须含 `title`≤16 字、`alt`≤60 字、`image`（仅内嵌 PNG/JPEG/WebP base64 data URL）；`text`≤48 字、`label`≤10 字（如 `t=700`）可选。第一步默认在 0 秒可见，禁止 `items[0].enterAt`；其余 `enterAt` 可选且严格递增。`grid` 可选 `{columns:3–12, rows:3–9, label?≤16}`。本组件自行计时，禁止 `animations`。为保证同一画面可比，所有步骤图建议相同尺寸与 16:9 比例。 |
| **token 优势热力** `token-heatmap` | 一段文本完整展示，每个 token 是一块可着色文本；按阅读顺序逐个揭示其背景热力：正值为 `--va-secondary` 青绿、负值为 `--va-accent` 赭红，颜色深浅 = `|value| / max(|min|,|max|)`；侧栏显示当前 token、带符号分数、说明、色标与图例。适合蒸馏、RL/GRPO、优势函数、重要性采样。 | `min < max` 必填（均在 ±1e6 内）；`items` 4–40，每个 token 一项：`title`≤24 字单行、`text`≤40 字单行可选、`value` 为该 token 的优势值且在 `[min,max]` 内；全部 `title` 合计≤260 字；`decimals` 0–3（默认 2）；`negativeLabel`/`positiveLabel`≤12 字可选。禁止 `items[].enterAt` 与 `animations`。侧栏始终显示最近揭示的 token，末尾停在最后一个 token。 |
| **Run / Asleep 时间轴** `wake-cycle-timeline` | 2–6 个严格交替的 Run / Asleep 段构成一条按持续时间缩放的彩色时间轴；每段显示状态、时长、标题与说明，休眠段强制标出 `zeroLabel`；每个「Asleep → Run」边界在下方弹出 `wakeLabel` 标记；顶部汇总运行/休眠总时长与唤醒次数。适合 always-on Agent、事件驱动、按需计费、休眠/唤醒。 | `items` 2–6，按时间顺序且 `state` 只能为 `run` / `asleep`，相邻状态必须交替并至少各出现一次；`title`≤16 字单行、`value` 0.01–1e6（相对时长，决定段宽）、`text`≤44 字单行可选；`unit`≤8 字，`runLabel`/`asleepLabel`/`zeroLabel`/`wakeLabel` 各≤12 字。禁止 `items[].enterAt` 与 `animations`。每段最小显示宽度 100px，极短段不会压成不可读宽度。 |

## 复制与修改

1. 在本地工作台 `dist/standalone/index.html` 打开「动画组件库」，搜索组件中文名或上表 ID；「复制 Spec」得到一份最小场景对象。
2. 把场景对象放进自己的 Video Spec `scenes` 数组，替换 `title`、`source`、`items` 等业务内容；封面首场景仍遵循 `cover + template` 规则。
3. 图片类组件（`frame-transform`、`annotated-figure`、`denoise-steps`）将原图转成内嵌 PNG/JPEG/WebP data URL；不要用远程图片 URL，以确保离线 HTML 可用。`denoise-steps` 的每一步应为同一画面的不同去噪阶段。
4. 运行 `npm run agent -- validate --spec <你的 spec>`，再用 `npm run agent -- produce --spec <你的 spec> --out outputs/<新目录>` 生成 HTML 与分镜，并按验收清单用真实浏览器播放检查。

## 完整示例

- 十段演示（封面 + 六个新增组件 + `bars` 两种扩展模式 + `loop` 状态流）：[打开离线动效预览](../outputs/technical-storytelling-preview/video.html)。
- 简版机器可读示例：`examples/visual-storytelling-motion.json`。
- P2 演示（顶部章节导航可点击，覆盖阈值尺、旋钮、证据矩阵、梯度范围带）：[打开 P2 离线预览](../outputs/technical-storytelling-p2-preview-v2/video.html)；示例源文件：`examples/visual-storytelling-p2.json`。
