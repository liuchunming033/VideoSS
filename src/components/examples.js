
const D=(id,group,name,desc,title,items,extra={})=>({id,group,name,desc,duration:10,title,kicker:"工程方法 · 知识可视化",subtitle:"将复杂工程概念转换为易理解、可验证的结构。",source:"原创示例 · AI Native 工程学习",items,...extra});
export const demos=[
D("cover","叙事","课程封面","主题、关键词与系列识别","让 Agent 真正跑起来",[{title:"任务"},{title:"工具"},{title:"验证"}],{headline:"AGENT ENGINEERING",duration:6,subtitle:"从工具调用走向可靠执行"}),
D("hook","叙事","问题与核心观点","问题引入、结论落点","为什么 Agent 不能只依赖模型？",[{title:"模型能力",text:"理解任务、生成候选方案"},{title:"工程能力",text:"执行、状态管理和反馈"}],{subtitle:"可靠性来自模型与工程机制的协同。"}),
D("agenda","叙事","章节目录","建立学习路径，明确内容范围","今天讲清四个问题",[{title:"检索",text:"获取任务相关知识"},{title:"工具",text:"执行外部操作"},{title:"记忆",text:"维持长期上下文"},{title:"验证",text:"检查结果"}]),
D("cards","概念与结构","概念卡片","拆解多个类型、角色或要素","RAG 的三个关键步骤",[{title:"Retrieve",icon:"ai.search",text:"寻找相关证据"},{title:"Rerank",icon:"quality.evaluation",text:"按相关性重排"},{title:"Generate",icon:"ai.inference",text:"基于证据生成回答"}]),
D("compare","概念与结构","对照比较","展示新旧方式或两类方案","从直接回答到检索增强",[{title:"直接生成",text:"问题 → 模型 → 回答"},{title:"检索增强",text:"问题 → 检索 → 上下文 → 回答"}]),
D("flow","概念与结构","流程节点","表达步骤顺序、输入输出和串行流程","一个 Coding Agent 如何执行任务",[{title:"理解",icon:"software.spec",text:"读取 Spec"},{title:"计划",icon:"agent.planner",text:"拆解任务"},{title:"执行",icon:"agent.tool",text:"调用工具"},{title:"验证",icon:"software.test",text:"运行测试"}]),
D("architecture","概念与结构","系统架构","表达控制面、执行面和基础设施","Agent Harness 的核心层级",[{title:"任务入口",icon:"software.intent",text:"Intent · Spec"},{title:"编排与调度",icon:"agent.orchestrator",text:"Planner · Context · Policy"},{title:"执行与验证",icon:"agent.tool",text:"Tools · Sandbox · Evals"}]),
D("loop","概念与结构","闭环推理","表达循环控制、反馈与自我修正","执行—观察—修正闭环",[{title:"01 计划",text:"确定下一步"},{title:"02 行动",text:"调用工具"},{title:"03 观察",text:"获取结果"},{title:"04 修正",text:"更新状态"},{title:"05 复核",text:"验收目标"},{title:"06 完成",text:"返回证据"}]),
D("mapping","概念与结构","关系映射","展示文件、角色、系统之间的对应关系","工程资产如何支持验证",[{title:"spec.md",text:"验收标准"},{title:"tests/",text:"验证规则"},{title:"evidence.json",text:"执行证据"}]),
D("tree","工程实践","目录结构","展示文件、项目组成与代码资产","一个可验证的 Agent 项目",[{title:"agent/"},{title:"├── spec.md"},{title:"├── tools/"},{title:"├── tests/"},{title:"└── evidence.json"}]),
D("code","工程实践","代码解释","突出代码片段与运行结果","定义一个可执行的验收条件",[{title:"def verify(result):\n    assert result.status == 'success'\n    assert result.evidence is not None\n    return True",text:"断言目标状态与证据均满足要求。"}]),
D("trace","工程实践","执行轨迹","展示调用、工具结果、错误和恢复","Agent 执行过程",[{title:"Search",text:"找到相关文档"},{title:"Read",text:"提取验收标准"},{title:"Test",text:"验证产物"}]),
D("metric","数据与证据","核心指标","通过大数字与说明突出量化信息","如何衡量 Agent 表现",[{title:"任务成功率",value:82,text:"示例数据 · %"}, {title:"验证覆盖率",value:95,text:"示例数据 · %"}]),
D("bars","数据与证据","水平数据对比","多组指标可视化","不同验证策略的示意对比",[{title:"规则检查",value:62},{title:"自动测试",value:78},{title:"组合验证",value:91}],{subtitle:"所有数据仅用于展示组件能力，不代表实际实验结果。"}),
D("chart","数据与证据","柱状图","用于评测比较与模型表现","任务通过率示例",[{title:"基线",value:52},{title:"检索",value:70},{title:"工具",value:81},{title:"验证",value:93}],{subtitle:"示例数据，不代表真实评测结果。"}),
D("paper","数据与证据","证据卡片","展示研究结论、证据摘要和引用位置","从实验结论回到工程实践",[{title:"研究结论",text:"评测应该关注任务是否真正完成，而非答案看起来是否合理。"}, {title:"证据位",text:"这里可以替换为合法使用的论文图表或报告摘录。"}],{source:"示意证据卡 · 未引用真实研究"}),
D("table","总结","全景对照表","适合结尾沉淀和截图复习","Agent 工程关键能力速查",[{title:"上下文",text:"知识检索与状态管理",value:"相关性 / 充分性"},{title:"执行",text:"工具调用与权限控制",value:"任务成功率"},{title:"验证",text:"测试、断言与证据",value:"误判率 / 覆盖率"}]),
D("takeaway","总结","结论与行动","收束观点，并给出可执行建议","工程实践的三个关键动作",[{title:"定义目标",text:"Spec 明确验收边界"},{title:"控制执行",text:"工具调用可追踪"},{title:"自动验证",text:"用真实证据确认结果"}])];
