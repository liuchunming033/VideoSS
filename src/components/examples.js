import {reviewDemos} from "./evaluation-examples.js";
import {spotlightDemo} from './spotlight-examples.js';
import {rankingDemo} from './ranking-examples.js';
import {architectureFocusDemo} from './architecture-focus-demo.js';
import {contentRetentionDemo} from './content-retention-demo.js';
import {matrixVersionsDemo} from './matrix-versions-demo.js';
import {equationStepsDemo} from './equation-steps-demo.js';
import {dataFunnelDemo} from './data-funnel-demo.js';
import {frameTransformDemo} from './frame-transform-demo.js';
import {deadlineRaceDemo} from './deadline-race-demo.js';
import {duplicateFoldDemo} from './duplicate-fold-demo.js';
import {annotatedFigureDemo} from './annotated-figure-demo.js';
import {thresholdRangeDemo} from './threshold-range-demo.js';
import {parameterDialsDemo} from './parameter-dials-demo.js';
import {evidenceGapMatrixDemo} from './evidence-gap-matrix-demo.js';
import {backpropSpanDemo} from './backprop-span-demo.js';
import {tokenMergeDemo} from './token-merge-demo.js';
import {denoiseStepsDemo} from './denoise-steps-demo.js';
import {tokenHeatmapDemo} from './token-heatmap-demo.js';
import {wakeCycleTimelineDemo} from './wake-cycle-timeline-demo.js';
import {prefixCacheDemo} from './prefix-cache-demo.js';
import {observationMaskingDemo} from './observation-masking-demo.js';
import {retrievalHopDemo} from './retrieval-hop-demo.js';
import {indexBuildDemo} from './index-build-demo.js';
import {quotaRebalanceDemo} from './quota-rebalance-demo.js';
import {vetoGateDemo} from './veto-gate-demo.js';
import {durableWorkflowDemo} from './durable-workflow-demo.js';
import {versionInvalidationDemo} from './version-invalidation-demo.js';
import {memoryLifecycleDemo} from './memory-lifecycle-demo.js';
import {recedingPlanDemo} from './receding-plan-demo.js';
import {promptPatchDemo} from './prompt-patch-demo.js';
import {bootstrapCiDemo} from './bootstrap-ci-demo.js';
import {streamingDraftDemo} from './streaming-draft-demo.js';
import {videoPatchesDemo} from './video-patches-demo.js';
import {crossFrameAttentionDemo} from './cross-frame-attention-demo.js';
import {filmstripReviewDemo} from './filmstrip-review-demo.js';
import {mergeVersionsDemo} from './merge-versions-demo.js';
import {commandFilesDemo} from './command-files-demo.js';
import {weightInspectDemo} from './weight-inspect-demo.js';
import {speculativeDecodeDemo} from './speculative-decode-demo.js';
import {eventMetricMatrixDemo} from './event-metric-matrix-demo.js';
import {samplingLoopDemo} from './sampling-loop-demo.js';
import {queueBatchDemo} from './queue-batch-demo.js';
import {graphExploreDemo} from './graph-explore-demo.js';
import {trajectoryFilterDemo} from './trajectory-filter-demo.js';
import {layerPipelineDemo} from './layer-pipeline-demo.js';
import {scoreHeatmapDemo} from './score-heatmap-demo.js';
import {causalAttentionDemo} from './causal-attention-demo.js';
import {embeddingSpaceDemo} from './embedding-space-demo.js';
const {id:matrixDemoId,component:matrixDemoComponent,...versionedMatrixExample}=matrixVersionsDemo;
const D=(id,group,name,desc,title,items,extra={})=>({id,group,name,desc,duration:10,title,kicker:"工程方法 · 知识可视化",subtitle:"将复杂工程概念转换为易理解、可验证的结构。",source:"原创示例 · AI Native 工程学习",items,...extra});
export const demos=[
D("cover","叙事","课程封面","主题、关键词与系列识别","让 Agent 真正跑起来",[{title:"任务"},{title:"工具"},{title:"验证"}],{headline:"AGENT ENGINEERING",duration:6,subtitle:"从工具调用走向可靠执行"}),
D("hook","叙事","问题与核心观点","问题引入、结论落点","为什么 Agent 不能只依赖模型？",[{title:"模型能力",text:"理解任务、生成候选方案"},{title:"工程能力",text:"执行、状态管理和反馈"}],{subtitle:"可靠性来自模型与工程机制的协同。"}),
D("agenda","叙事","章节目录","建立学习路径，明确内容范围","今天讲清四个问题",[{title:"检索",text:"获取任务相关知识"},{title:"工具",text:"执行外部操作"},{title:"记忆",text:"维持长期上下文"},{title:"验证",text:"检查结果"}]),
D("cards","概念与结构","概念卡片","拆解多个类型、角色或要素","RAG 的三个关键步骤",[{title:"Retrieve",icon:"ai.search",text:"寻找相关证据"},{title:"Rerank",icon:"quality.evaluation",text:"按相关性重排"},{title:"Generate",icon:"ai.inference",text:"基于证据生成回答"}]),
D("compare","概念与结构","对照比较","展示新旧方式或两类方案","从直接回答到检索增强",[{title:"直接生成",text:"问题 → 模型 → 回答"},{title:"检索增强",text:"问题 → 检索 → 上下文 → 回答"}]),
D("flow","概念与结构","流程节点","表达步骤顺序、输入输出和串行流程","一个 Coding Agent 如何执行任务",[{title:"理解",icon:"software.spec",text:"读取 Spec"},{title:"计划",icon:"agent.planner",text:"拆解任务"},{title:"执行",icon:"agent.tool",text:"调用工具"},{title:"验证",icon:"software.test",text:"运行测试"}]),
D("architecture","概念与结构","系统架构","表达控制面、执行面和基础设施","Agent Harness 的核心层级",[{title:"任务入口",icon:"software.intent",text:"Intent · Spec"},{title:"编排与调度",icon:"agent.orchestrator",text:"Planner · Context · Policy"},{title:"执行与验证",icon:"agent.tool",text:"Tools · Sandbox · Evals"}]),
 D("loop","概念与结构","闭环推理","表达循环控制、反馈和自我修正；可选展示轮次预算与退出条件。","有限轮次内如何完成检索？",[{title:"计划",text:"选定下一条查询"},{title:"检索",text:"读取相关证据"},{title:"复核",text:"判断证据是否充分"}],{subtitle:"证据足够则提交；超过预算则标记信息不足。",source:"原创演示 · 模拟检索轨迹",loopControl:{budget:3,rounds:2,outcome:'success',successLabel:'证据充分，提交答案',exhaustedLabel:'信息不足，交给人工'}}),
D("mapping","概念与结构","关系映射","展示文件、角色、系统之间的对应关系","工程资产如何支持验证",[{title:"spec.md",text:"验收标准"},{title:"tests/",text:"验证规则"},{title:"evidence.json",text:"执行证据"}]),
D("tree","工程实践","目录结构","展示文件、项目组成与代码资产","一个可验证的 Agent 项目",[{title:"agent/"},{title:"├── spec.md"},{title:"├── tools/"},{title:"├── tests/"},{title:"└── evidence.json"}]),
D("code","工程实践","代码解释","突出代码片段与运行结果","定义一个可执行的验收条件",[{title:"def verify(result):\n    assert result.status == 'success'\n    assert result.evidence is not None\n    return True",text:"断言目标状态与证据均满足要求。"}]),
D("trace","工程实践","执行轨迹","展示调用、工具结果、错误和恢复","Agent 执行过程",[{title:"Search",text:"找到相关文档"},{title:"Read",text:"提取验收标准"},{title:"Test",text:"验证产物"}]),
D("metric","数据与证据","核心指标","通过大数字与说明突出量化信息","如何衡量 Agent 表现",[{title:"任务成功率",value:82,text:"示例数据 · %"}, {title:"验证覆盖率",value:95,text:"示例数据 · %"}]),
D("bars","数据与证据","水平数据对比","多组指标可视化","不同验证策略的示意对比",[{title:"规则检查",value:62},{title:"自动测试",value:78},{title:"组合验证",value:91}],{subtitle:"所有数据仅用于展示组件能力，不代表实际实验结果。"}),
D("chart","数据与证据","柱状图","用于评测比较与模型表现","任务通过率示例",[{title:"基线",value:52},{title:"检索",value:70},{title:"工具",value:81},{title:"验证",value:93}],{subtitle:"示例数据，不代表真实评测结果。"}),
D("paper","数据与证据","证据卡片","展示研究结论、证据摘要和引用位置","从实验结论回到工程实践",[{title:"研究结论",text:"评测应该关注任务是否真正完成，而非答案看起来是否合理。"}, {title:"证据位",text:"这里可以替换为合法使用的论文图表或报告摘录。"}],{source:"示意证据卡 · 未引用真实研究"}),
D("table","总结","全景对照表","适合结尾沉淀和截图复习","Agent 工程关键能力速查",[{title:"上下文",text:"知识检索与状态管理",value:"相关性 / 充分性"},{title:"执行",text:"工具调用与权限控制",value:"任务成功率"},{title:"验证",text:"测试、断言与证据",value:"误判率 / 覆盖率"}]),
D("takeaway","总结","结论与行动","收束观点，并给出可执行建议","工程实践的三个关键动作",[{title:"定义目标",text:"Spec 明确验收边界"},{title:"控制执行",text:"工具调用可追踪"},{title:"自动验证",text:"用真实证据确认结果"}]),
D("panel-replay","工程实践","多面板执行回放","2–4 个并行面板按时间接力聚焦，保留已出现的上下文。适用于工具调用与系统交互。","请求如何到达工具",[
 {title:"上下文",text:"请求：核对订单状态\n实体：订单 A-102",enterAt:.6},
 {title:"模型",text:"选择订单查询工具\n参数：order_id = A-102",enterAt:2.6},
 {title:"工具",text:"状态：已出库\n更新时间：14:20",enterAt:4.6}
],{subtitle:"上下文、模型、工具始终保留在同一画面。",source:"原创演示 · 模拟执行记录"}),
D("code-results","工程实践","代码与运行结果联动","对照修改前后的代码，并错峰揭晓 1–5 个用例的输出。适用于修复与回归演示。","逐个验证编号补零",[
 {title:"输入 7",value:"0007",enterAt:1.2},
 {title:"输入 42",value:"0042",enterAt:2.8},
 {title:"输入 999",value:"0999",enterAt:4.4},
 {title:"输入 1234",value:"1234",enterAt:6}
],{snippet:{before:"return str(number)",after:"return str(number).zfill(4)"},subtitle:"补零覆盖短编号，四位编号保留原值。",source:"原创演示 · 示例代码和用例"}),
D("context-timeline","数据与证据","上下文用量时间线","2–7 次调用共用容量刻度，分段展示保留量和新增量。适用于解释上下文累积和压缩。","逐轮观察上下文占用",[
 {title:"首次请求",value:1800,retained:0,enterAt:.5},
 {title:"检索结果",value:3800,retained:1800,enterAt:1.6},
 {title:"工具输出",value:6100,retained:3800,enterAt:2.7},
 {title:"整理摘要",value:2800,retained:2000,enterAt:3.8},
 {title:"继续验证",value:3900,retained:2800,enterAt:4.9}
],{capacity:8000,subtitle:"摘要压缩后，下一轮有更多可用容量。",source:"原创演示 · 示例 token 数"}),
D("rollback-compare","工程实践","检查点与回滚对照","双轨对照相同修改，一轨以弧线回到检查点，一轨停在修改后。适用于撤销和恢复。","回滚能恢复到哪个状态",[
 {title:"记录了检查点",label:"保存快照",value:"修改文件",text:"发起回滚时，沿记录返回已保存版本。",enterAt:3.8},
 {title:"直接修改",label:"原始状态",value:"修改文件",text:"当前版本仍保留这次修改。"}
],{subtitle:"两条轨道共用相同的时间方向。",source:"原创演示 · 模拟版本状态"}),
D("test-matrix","数据与证据","测试结果矩阵","两版对照（2–7 项），或多版本回放（3–5 版、2–60 项），同一批用例原位更新。",versionedMatrixExample.title,versionedMatrixExample.items,versionedMatrixExample),
D("diagnostic-table","工程实践","诊断表逐行展开","按讲解顺序在 2–5 条检查项中展开当前证据。适用于故障排查和评测复盘。","从表格定位失败环节",[
 {title:"输入",text:"同一问题持续出现",value:"核查上下文",detail:"请求记录\norder_id = A-102 · 已传给模型",enterAt:.7},
 {title:"工具",text:"工具返回空结果",value:"核查查询参数",detail:"工具日志\n查询值 = a-102 · 查询区分大小写",enterAt:3.2},
 {title:"验证",text:"补充边界用例",value:"重跑参数测试",detail:"回归记录\nA-102 通过 · a-102 通过",enterAt:6}
],{subtitle:"展开当前证据时，仍能看到整张排查清单。",source:"原创演示 · 模拟排查记录"})
,
 ...reviewDemos(D),spotlightDemo,rankingDemo,architectureFocusDemo,contentRetentionDemo,
 equationStepsDemo,dataFunnelDemo,frameTransformDemo,deadlineRaceDemo,duplicateFoldDemo,annotatedFigureDemo,
 thresholdRangeDemo,parameterDialsDemo,evidenceGapMatrixDemo,backpropSpanDemo,
 tokenMergeDemo,denoiseStepsDemo,tokenHeatmapDemo,wakeCycleTimelineDemo,
 prefixCacheDemo,observationMaskingDemo,retrievalHopDemo,indexBuildDemo,
 quotaRebalanceDemo,vetoGateDemo,durableWorkflowDemo,versionInvalidationDemo,memoryLifecycleDemo,
 recedingPlanDemo, promptPatchDemo, bootstrapCiDemo, streamingDraftDemo, videoPatchesDemo, crossFrameAttentionDemo, filmstripReviewDemo, mergeVersionsDemo, commandFilesDemo, weightInspectDemo, speculativeDecodeDemo, eventMetricMatrixDemo, samplingLoopDemo, queueBatchDemo, graphExploreDemo, trajectoryFilterDemo, layerPipelineDemo, scoreHeatmapDemo, causalAttentionDemo, embeddingSpaceDemo
];
