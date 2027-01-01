# 发布记录

## 未发布

春和 Studio 与 VideoSS 共用仓库和构建流程。品牌站静态产物输出至 Git 忽略的 `dist/website/`。

- 动画组件增至 82 个：新增 `causal-attention`（因果自注意力：下三角权重矩阵、未来位置 mask、当前 query 权重条）与 `embedding-space`（编号 → 向量 → 二维语义空间、聚类包络与余弦相似度连线）。两者来自《3分钟看懂大模型训练：从网页到第一个字》的复审，按用户确认入库。
- 动画组件增至 80 个：新增 `layer-pipeline`（分层过滤流水线：样本点持续流过 2–4 层，按层拦截或升级到复核层，`focus` 与定时 `callouts`）与 `score-heatmap`（逐维度分数热力表：量表分数逐列填入、压暗高分格、弱项 / 待关注描框）。两者来自 scores-to-pipeline 项目的定制动效，经用户确认入库。
- 旁白同步：Seed TTS 逐字时间戳对齐到原稿每个字，字幕按标点断句并保留原稿标点；`items[].cue`（以及 `callouts[].cue`、`highlights[].cue`、`weakFocus.cue`）让元素在关键词开口时出现，timeline 记录 `cueMode`。
- 节奏检查：`agent review` 与 `video produce` 的 review.json 新增 `staticMotion`（超过 4 秒无新画面事件的时长、占比与最差场景；连续运动组件不计）。
- 测试 201 项（含 layer-pipeline、score-heatmap、causal-attention、embedding-space 组件测试与旁白同步 / 节奏检查测试）。

- 动画组件从 v1.0.0 的 18 类扩展到 78 个：在原有 53 个基础上，加入 `prefix-cache`、`observation-masking`、`retrieval-hop`、`index-build`、`quota-rebalance`、`veto-gate`、`durable-workflow`、`version-invalidation`、`memory-lifecycle`，以及 16 个 P2 组件（`receding-plan`、`prompt-patch`、`bootstrap-ci`、`streaming-draft`、`video-patches`、`cross-frame-attention`、`filmstrip-review`、`merge-versions`、`command-files`、`weight-inspect`、`speculative-decode`、`event-metric-matrix`、`sampling-loop`、`queue-batch`、`graph-explore`、`trajectory-filter`）。
- `bars` 增加 `delta` / `log` 模式；`loop` 支持 `loopControl` 与 `stateFlow`；`test-matrix` 支持 3–5 版回放；Video Spec 顶层可选 `chapterNav`。
- 新增组件文档与组合示例，`examples/all-components.json` 扩展到 78 个场景；新增 `examples/all-additions.json`（25 新组件 + 23 扩展）、`examples/combination-recipes.json`（9 配方）与 `examples/library-expansion.json`（合并预览）。
- 测试扩展到 186 项，覆盖三主题确定性渲染、组件时序、参数校验、78 个组件示例、23 个扩展层、预览跳转与工作台 UI。
- 23 项现有组件扩展全部以可选 `extension` 层落地，原组件保持兼容；9 个组合配方全部可运行。组件候选清单、组合配方与扩展动效说明见 `docs/component-backlog.md`、`docs/combination-recipes.md`、`docs/library-expansion-motion.md`。
- 新增带跳转导航的扩展预览页：`dist/library/library-expansion-preview.html`。

## v1.0.0

VideoSS 首个公开版本。

- 使用一份 Video Spec 生成三种画幅的封面、分镜和可播放的离线 HTML 动画。
- 提供春和 Studio 工作台、五类封面模板、18 类动画组件和 72 个原创语义图标。
- 提供 VideoSS Skill 和 Agent CLI，用于检索资产、校验 Spec、预览帧和生成视觉产物。
- 使用可选本地媒体工具链导入录音、同步时间轴、生成字幕并导出 MP4。Seed TTS 3.0 需显式启用。
- 源代码采用 MIT 许可证。品牌和参考素材的使用范围见 [资产说明](ASSETS.md)。
