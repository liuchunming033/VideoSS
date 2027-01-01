# 资产选择

## 封面模板

| 意图 | 模板 ID |
|---|---|
| 课程与系列化知识 | course |
| 核心技术概念、定义 | concept |
| 论文、报告、白皮书 | paper |
| 趋势分析、行业洞察 | insight |
| 工程过程、解决方案 | engineering |

实际条目数量与配置通过 describe 读取，并遵守引擎校验。先展示原稿中最重要的概念，不强行增加装饰性图标。

## 动画组件

按表达关系选而非按流行样式选：概念集合 cards、对照 compare、步骤 flow、循环 loop、系统关系 architecture、层级 tree、映射 mapping、数值 metric/bars/chart、表格 table、代码 code、工具轨迹 trace、证据 paper、开头 hook、总结 takeaway。每次从 catalog 确认注册名称、ID、项目数和具体参数；在口播与逐场分镜表中同时填写计划使用的动画组件名称与组件 ID，两者指向同一组件；禁止自定义不存在的字段。

技术过程的细化表达可再查当前目录：原文与旁注 `text-spotlight`、检索排序 `retrieval-ranking`、架构逐点聚焦 `architecture-focus`、跨轮保留 `content-retention`、公式推导 `equation-steps`、多阶段漏斗 `data-funnel`、图像前后变换 `frame-transform`、截止时间竞速 `deadline-race`、重复项折叠 `duplicate-fold`、图像引线标注 `annotated-figure`、阈值区间 `threshold-range`、参数旋钮 `parameter-dials`、证据缺口矩阵 `evidence-gap-matrix`、反向传播边界 `backprop-span`、token 合并 `token-merge`、逐步去噪 `denoise-steps`、token 优势热力 `token-heatmap`、Run/Asleep 唤醒时间轴 `wake-cycle-timeline`、前缀缓存 `prefix-cache`、观察遮蔽与上下文截断 `observation-masking`、多跳检索实体接力 `retrieval-hop`、倒排索引构建 `index-build`；`bars` 支持 `delta`/`log`，`loop` 支持 `loopControl` 或 `stateFlow`。新增组件还包括：配额再分配 `quota-rebalance`、独立门禁 `veto-gate`、持久执行与续跑 `durable-workflow`、版本失效 `version-invalidation`、记忆生命周期 `memory-lifecycle`、滚动计划 `receding-plan`、指令原位修订 `prompt-patch`、重采样区间 `bootstrap-ci`、流式草稿 `streaming-draft`、视频时空块 `video-patches`、跨帧注意力 `cross-frame-attention`、审阅胶片 `filmstrip-review`、并行合并 `merge-versions`、命令与文件联动 `command-files`、权重三视图 `weight-inspect`、投机解码 `speculative-decode`、事件指标矩阵 `event-metric-matrix`、温度采样循环 `sampling-loop`、消息队列合批 `queue-batch`、搜索树 `graph-explore`、轨迹筛选 `trajectory-filter`。评测场景还有分层过滤流水线 `layer-pipeline`（代码 → LLM → 人工这类逐层拦截与升级，流量为示意）与逐维度分数热力表 `score-heatmap`（Likert 等量表分数，按列填入、突出弱项）。序列内因果注意力用 `causal-attention`（下三角权重矩阵与因果 mask），编号、向量与邻近空间映射用 `embedding-space`（聚类包络与余弦相似度连线）。23 个现有组件还可通过场景级 `extension` 对象启用扩展层，详见 `docs/library-expansion-motion.md`。先按内容关系选用最贴近的组件，不用一种动画套所有段落。需要整片持续章节导航时，在 Video Spec 顶层设置 `chapterNav: true`（模板层，不占用场景组件）；静态帧不渲染此导航。

## 语义资产

用 search --type icon 检索单个清晰概念；中文词搜不到时用英文关键词、同义词或组别再搜。返回的是词法检索，不是语义模型的保证。选择语义匹配的唯一 ID，写入 items[].icon；无合适项可以留空，不强行造图标。图标颜色随 editorial 主题或 cover tone 自动适配。

## 视觉规范

读取 describe --type design 返回的当前 Token；默认保持纸色、衬线标题、统一图标、较少文字。不要每页重新指定主题，不用系统 emoji 替代已注册图标。选择已有配色。实际浏览器检查小字号、对比度、文字长度与图形关系。
