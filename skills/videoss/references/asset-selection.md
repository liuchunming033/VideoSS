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

技术过程的细化表达可再查当前目录：原文与旁注 `text-spotlight`、检索排序 `retrieval-ranking`、架构逐点聚焦 `architecture-focus`、跨轮保留 `content-retention`、公式推导 `equation-steps`、多阶段漏斗 `data-funnel`、图像前后变换 `frame-transform`、截止时间竞速 `deadline-race`、重复项折叠 `duplicate-fold`、图像引线标注 `annotated-figure`、阈值区间 `threshold-range`、参数旋钮 `parameter-dials`、证据缺口矩阵 `evidence-gap-matrix`、反向传播边界 `backprop-span`、token 合并 `token-merge`、逐步去噪 `denoise-steps`、token 优势热力 `token-heatmap`、Run/Asleep 唤醒时间轴 `wake-cycle-timeline`；`bars` 支持 `delta`/`log`，`loop` 支持 `loopControl` 或 `stateFlow`。先按内容关系选用最贴近的组件，不用一种动画套所有段落。需要整片持续章节导航时，在 Video Spec 顶层设置 `chapterNav: true`（模板层，不占用场景组件）；静态帧不渲染此导航。

## 语义资产

用 search --type icon 检索单个清晰概念；中文词搜不到时用英文关键词、同义词或组别再搜。返回的是词法检索，不是语义模型的保证。选择语义匹配的唯一 ID，写入 items[].icon；无合适项可以留空，不强行造图标。图标颜色随 editorial 主题或 cover tone 自动适配。

## 视觉规范

读取 describe --type design 返回的当前 Token；默认保持纸色、衬线标题、统一图标、较少文字。不要每页重新指定主题，不用系统 emoji 替代已注册图标。选择已有配色。实际浏览器检查小字号、对比度、文字长度与图形关系。
