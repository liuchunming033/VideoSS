// Original geometric glyphs, 64 × 64. Palette arguments are internal tokens only.
const r=(x,y,w,h,f,rx=5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+f+'"/>';
const c=(x,y,rad,f)=>'<circle cx="'+x+'" cy="'+y+'" r="'+rad+'" fill="'+f+'"/>';
const p=(d,f)=>'<path d="'+d+'" fill="'+f+'"/>';
const l=(d,s,w=4)=>'<path d="'+d+'" fill="none" stroke="'+s+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
const check=(x,y,s)=>l('M'+x+' '+y+'l7 7 12 -14',s,4);
const arrow=(x,y,X,Y,s)=>{const a=Math.atan2(Y-y,X-x);return l('M'+x+' '+y+'L'+X+' '+Y,s,3.5)+l('M'+(X-7*Math.cos(a-.6))+' '+(Y-7*Math.sin(a-.6))+'L'+X+' '+Y+'L'+(X-7*Math.cos(a+.6))+' '+(Y-7*Math.sin(a+.6)),s,3.5)};
const page=(a,b)=>r(13,7,38,50,a,5)+r(21,17,22,4,b,2)+r(21,26,22,4,b,2)+r(21,35,16,4,b,2);
const shield=(a,b)=>p('M32 5L54 15V30Q54 47 32 59Q10 47 10 30V15Z',a)+check(22,31,b);
const stack=(a,b,g)=>r(18,9,28,12,a)+r(12,26,40,12,b)+r(6,43,52,12,g);
const nodes=(a,b,g)=>l('M11 32H53',a,3)+c(11,32,8,a)+c(32,32,8,b)+c(53,32,8,g);
const bars=(a,b,g)=>r(9,35,12,20,b,3)+r(26,23,12,32,a,3)+r(43,9,12,46,g,3)+l('M5 56H59',a,3);
const ring=(a,g)=>l('M53 37A22 22 0 1 1 47 14',a,6)+p('M43 5L57 13L45 23Z',g);
const hub=(a,b,g)=>l('M32 32L12 12M32 32L52 12M32 32L12 52M32 32L52 52',a,3)+c(12,12,7,b)+c(52,12,7,b)+c(12,52,7,b)+c(52,52,7,g)+c(32,32,10,a);
const doc=(a,b,g)=>page(a,b)+r(37,40,20,16,g,4);
const db=(a,b,g)=>r(12,15,40,37,a,6)+c(32,15,20,b)+p('M12 15A20 8 0 0 0 52 15L52 15A20 8 0 0 0 12 15',a)+l('M14 31Q32 41 50 31M14 43Q32 53 50 43',b,3)+c(48,51,5,g);
// name/keywords are deliberately domain specific, not generic visual guesses.
const groups=[
 ['ai','AI 基础',[
 ['model','模型','LLM 大模型 神经网络 model reasoning', (a,b,g)=>hub(a,b,g)],
 ['prompt','提示词','prompt 指令 提问 提示 工程',(a,b,g)=>r(7,10,50,36,a,8)+p('M17 44V56L30 44Z',a)+l('M16 25L25 33L16 40M31 39H47',g,3)],
 ['context','上下文','context 上下文窗口 context window',(a,b,g)=>r(8,9,48,46,a,7)+r(14,15,36,34,b,4)+r(21,23,22,4,a,2)+r(21,32,15,4,g,2)],
 ['memory','记忆','memory 长期记忆 短期记忆 KV cache',(a,b,g)=>r(10,8,44,48,b,6)+r(18,15,28,33,a,4)+p('M37 15H45V34L41 31L37 34Z',g)+l('M23 29H32M23 37H36',b,3)],
 ['rag','检索增强','RAG 检索增强生成 retrieval generation',(a,b,g)=>r(6,10,26,38,a,5)+r(12,18,14,4,b)+r(12,26,14,4,b)+arrow(31,32,42,32,a)+r(43,19,16,26,g,4)],
 ['embedding','向量嵌入','embedding 向量 表征 向量空间',(a,b,g)=>l('M12 8V53H56',a,3)+c(23,41,5,b)+c(31,29,5,a)+c(42,22,5,g)+c(50,11,5,a)+arrow(12,53,40,16,a)],
 ['search','检索','search retrieve 检索 召回 搜索',(a,b,g)=>c(27,27,18,a)+c(27,27,12,b)+l('M40 40L55 55',a,8)+c(28,27,5,g)],
 ['multimodal','多模态','multi-modal 图像 文本 音频 多模态',(a,b,g)=>r(7,8,28,25,a)+r(36,8,21,25,b)+p('M12 28L20 17L31 28Z',g)+l('M40 21L44 14L48 26L53 17',a,2.8)+r(7,39,50,16,g)+l('M14 47H49',a,3)],
 ['inference','推理','inference 推断 生成 token decoding',(a,b,g)=>c(12,32,8,b)+arrow(22,32,30,32,a)+p('M39 13L57 32L39 51L21 32Z',a)+c(39,32,6,g)]
 ]],
 ['agent','Agent 工程',[
 ['agent','智能体','agent 智能体 autonomous 执行主体',(a,b,g)=>r(10,19,44,36,a,10)+l('M32 19V9',a,4)+c(32,8,5,g)+c(23,33,4,b)+c(41,33,4,b)+l('M24 44H40',g,4)],
 ['team','智能体团队','agent team swarm 多智能体 协作',(a,b,g)=>c(32,12,8,a)+c(13,30,8,b)+c(51,30,8,g)+r(23,23,18,32,a,5)+r(5,40,16,15,b)+r(43,40,16,15,g)],
 ['harness','Harness','harness 工程约束 agent harness 容器',(a,b,g)=>l('M19 9H8V55H19M45 9H56V55H45',a,5)+r(22,17,20,30,b)+c(32,32,7,g)],
 ['mcp','MCP','mcp model context protocol 上下文协议 接入',(a,b,g)=>r(8,10,18,22,a)+r(38,32,18,22,b)+l('M26 21H38V43',a,5)+c(38,21,6,g)+r(15,4,4,9,g,2)+r(45,52,4,8,a,2)],
 ['skill','Skill','skill 技能 可复用能力 操作能力',(a,b,g)=>r(6,7,23,23,a)+r(35,7,23,23,b)+r(6,36,23,23,g)+p('M35 36H50V43H58V59H35Z',a)],
 ['tool','工具','tool function calling 工具调用 插件',(a,b,g)=>p('M43 6L50 13L44 23L34 24L16 52L7 56L6 46L28 20L28 10L39 5L36 16L44 17Z',a)+c(12,50,3,g)],
 ['planner','计划器','planner 任务拆解 plan planning',(a,b,g)=>r(7,7,50,50,b,6)+r(13,14,10,10,a)+r(13,29,10,10,g)+r(13,44,10,7,a)+l('M29 19H49M29 34H49M29 47H43',a,3)],
 ['orchestrator','编排器','orchestration 编排 调度 orchestrator scheduler',(a,b,g)=>r(20,5,24,17,a)+l('M32 22V32H12V43M32 32H52V43M32 32V43',a,3)+r(5,43,14,15,b)+r(25,43,14,15,g)+r(45,43,14,15,b)],
 ['sandbox','沙箱','sandbox 隔离 安全运行 环境隔离',(a,b,g)=>p('M32 5L57 18V47L32 60L7 47V18Z',b)+l('M7 18L32 32L57 18M32 32V60',a,3)+r(24,12,16,11,g,3)]
 ]],
 ['software','软件工程',[
 ['spec','Spec','spec 规格 需求 验收标准 sdd',(a,b,g)=>page(a,b)+r(34,31,21,23,g,4)+check(37,41,a)],
 ['intent','意图','intent 业务目标 用户需求 story',(a,b,g)=>c(32,32,25,b)+c(32,32,16,a)+c(32,32,7,g)+arrow(54,7,34,28,a)],
 ['code','代码','code coding 编程 实现 源代码',(a,b,g)=>r(5,12,54,40,a,7)+l('M23 23L13 32L23 41M41 23L51 32L41 41',b,4)+l('M35 20L29 44',g,4)],
 ['architecture','架构','architecture 系统架构 模块 分层',(a,b,g)=>r(18,5,28,15,a)+l('M32 20V33M12 33H52M12 33V43M52 33V43',a,3)+r(5,43,22,15,b)+r(37,43,22,15,g)],
 ['test','测试','test testcase 测试用例 自动测试',(a,b,g)=>r(12,8,40,49,b,5)+r(22,4,20,10,a,4)+check(19,26,a)+check(19,42,a)+r(42,42,5,9,g,2)],
 ['review','代码评审','review code review CR 独立评审 审查',(a,b,g)=>page(a,b)+c(43,42,13,g)+l('M52 51L59 58',a,5)+check(36,41,a)],
 ['build','构建','build 编译 构建 CI artifact 产物',(a,b,g)=>p('M5 22L22 13L39 22L22 31Z',b)+p('M5 22V40L22 49V31Z',a)+p('M22 31L39 22V40L22 49Z',g)+p('M29 14L44 6L59 14L44 22Z',b)+p('M44 22L59 14V30L44 38Z',a)],
 ['deploy','部署','deploy release 发布 部署 CD',(a,b,g)=>r(8,43,48,14,a)+p('M23 31L32 5L41 31L32 39Z',g)+p('M15 34L24 23L24 39Z',b)+p('M49 34L40 23L40 39Z',b)+c(32,24,4,a)],
 ['operations','运维','ops maintain SRE 运维 监控 故障',(a,b,g)=>r(5,9,54,40,a,6)+l('M12 32H21L27 20L35 38L42 26H52',g,4)+l('M23 57H41M32 49V57',a,4)]
 ]],
 ['knowledge','知识治理',[
 ['fact','事实','fact 事实 系统事实 API 数据模型',(a,b,g)=>page(a,b)+c(43,46,6,g)],
 ['rule','规范','rule rules 规则 标准 约束 规范',(a,b,g)=>shield(a,g)],
 ['procedure','流程','procedure 流程 步骤 工序 sdlc',(a,b,g)=>nodes(a,b,g)],
 ['decision','决策','decision ADR 架构决策 选择 取舍',(a,b,g)=>r(7,8,50,48,b,7)+p('M32 14L49 32L32 50L15 32Z',a)+check(23,31,g)],
 ['experience','经验','experience 经验 教训 复盘 案例',(a,b,g)=>stack(a,b,g)],
 ['skill','知识技能','skill knowledge 知识技能 复用 知识执行',(a,b,g)=>r(7,8,22,47,a)+r(35,8,22,22,b)+r(35,36,22,19,g)+l('M13 18H23M13 26H23',b,3)],
 ['lifecycle','生命周期','lifecycle 采集 治理 消费 反馈 迭代',(a,b,g)=>ring(a,g)+c(32,32,9,b)],
 ['trust','可信分级','trust 权威 可信度 T1 T2 T3 T4 权限等级',(a,b,g)=>r(8,43,48,11,b)+r(13,29,38,11,g)+r(19,15,26,11,a)+c(32,6,4,a)],
 ['repository','知识仓库','repository knowledge base 知识库 工程知识 资产库',(a,b,g)=>r(7,11,50,44,a)+r(14,17,36,14,b,3)+r(14,35,36,14,b,3)+c(43,24,3,g)+c(43,42,3,g)]
 ]],
 ['quality','质量评测',[
 ['evaluation','评测','evaluation eval evals 评估 效果评测',(a,b,g)=>ring(a,g)+check(23,32,a)],
 ['metric','指标','metric KPI 指标 度量 性能',(a,b,g)=>bars(a,b,g)],
 ['verification','验证','verify 验证 断言 质量证据 可证明',(a,b,g)=>c(32,32,26,b)+c(32,32,19,a)+check(22,32,g)],
 ['gate','质量门禁','gate quality gate hooks 门禁 准入',(a,b,g)=>r(7,8,7,49,a,2)+r(50,8,7,49,a,2)+r(10,15,44,7,a,2)+r(17,26,30,24,b)+check(23,35,g)],
 ['safety','安全','safety secure 安全 合规 可信 AI',(a,b,g)=>shield(a,b)+c(51,49,8,g)],
 ['risk','风险','risk 风险 风险定级 告警',(a,b,g)=>p('M32 6L60 55H4Z',g)+l('M32 22V37',a,6)+c(32,46,3,a)],
 ['defect','缺陷','bug defect 错误 缺陷 修复',(a,b,g)=>r(19,16,26,39,a,12)+l('M19 25H10M19 36H7M19 47H10M45 25H54M45 36H57M45 47H54M25 16L20 8M39 16L44 8',a,3)+l('M32 24V48',g,3)],
 ['audit','审计','audit 审计 追溯 evidence trace',(a,b,g)=>page(a,b)+c(46,43,12,g)+l('M46 36V43L51 46',a,3)],
 ['feedback','反馈','feedback 闭环 改进 反馈学习',(a,b,g)=>l('M13 28Q17 8 37 10L51 17M51 17L42 18M51 17L48 8M51 36Q47 56 27 54L13 47M13 47L22 46M13 47L16 56',a,4)+c(32,32,9,g)]
 ]],
 ['infra','基础设施',[
 ['database','数据库','database 数据库 数据中台 SQL 存储',(a,b,g)=>r(12,15,40,35,a,5)+p('M12 15A20 8 0 0 1 52 15A20 8 0 0 1 12 15',b)+l('M13 28Q32 39 51 28M13 40Q32 51 51 40',b,3)+c(48,51,6,g)],
 ['cloud','云端','cloud 云端 云计算 云服务',(a,b,g)=>p('M14 49Q3 46 5 34Q7 23 17 23Q18 11 31 10Q45 9 49 24Q62 24 60 37Q58 49 48 49Z',a)+arrow(32,45,32,22,g)],
 ['server','服务器','server 服务器 计算节点 基础设施',(a,b,g)=>r(9,8,46,21,a)+r(9,35,46,21,a)+c(17,18,3,g)+c(17,45,3,g)+l('M28 18H47M28 45H47',b,3)],
 ['api','API','api 接口 HTTP REST RPC',(a,b,g)=>r(5,18,19,28,a)+r(40,18,19,28,b)+l('M24 25H40M24 39H40',a,4)+c(32,32,5,g)],
 ['storage','文件存储','storage file 文档存储 对象存储 artifact',(a,b,g)=>p('M6 14H27L33 21H58V54H6Z',a)+r(13,29,38,18,b,4)+r(21,35,22,5,g,2)],
 ['network','网络','network 拓扑 通信 网络连接',(a,b,g)=>l('M32 9L10 26L17 53H47L54 26Z M10 26H54M17 53L32 9L47 53',a,3)+c(32,9,6,g)+c(10,26,5,b)+c(54,26,5,b)+c(17,53,5,a)+c(47,53,5,a)],
 ['container','容器','container docker runtime 容器 运行时',(a,b,g)=>r(5,12,54,40,a,5)+r(12,19,40,26,b,3)+l('M22 22V42M32 22V42M42 22V42',a,3)+c(54,47,5,g)],
 ['event','事件','event trigger webhook 事件驱动 钩子',(a,b,g)=>c(32,32,26,b)+p('M34 7L15 35H29L27 57L49 28H35Z',a)+c(51,14,5,g)],
 ['queue','队列','queue message 消息队列 缓冲 异步',(a,b,g)=>r(7,19,12,26,b)+r(26,19,12,26,a)+r(45,19,12,26,g)+arrow(5,54,59,54,a)]
 ]],
 ['relation','通用关系',[
 ['compare','对比','compare comparison before after 对照 差异',(a,b,g)=>r(6,12,22,40,b)+r(36,12,22,40,a)+l('M13 23H21M13 34H21',a,3)+l('M43 23H51M43 34H51',g,3)],
 ['flow','串行流程','flow process workflow 链路 顺序 流转',(a,b,g)=>r(4,23,14,18,a)+arrow(18,32,27,32,a)+r(27,23,12,18,b)+arrow(39,32,48,32,a)+r(48,23,12,18,g)],
 ['loop','循环','loop cycle 闭环 循环 迭代',(a,b,g)=>ring(a,g)],
 ['mapping','映射','mapping relation 对应 转换 配对',(a,b,g)=>r(5,9,18,19,b)+r(5,36,18,19,b)+r(41,9,18,19,a)+r(41,36,18,19,g)+arrow(23,18,41,45,a)+arrow(23,45,41,18,a)],
 ['layers','分层','layers stack 层次 层级 加工分层',(a,b,g)=>p('M32 5L59 18L32 31L5 18Z',a)+p('M5 27L32 40L59 27V34L32 48L5 34Z',b)+p('M5 42L32 55L59 42V49L32 62L5 49Z',g)],
 ['tree','目录树','tree taxonomy hierarchy 目录 分类 树结构',(a,b,g)=>r(23,4,18,17,a)+l('M32 21V34H10V44M32 34V44M32 34H54V44',a,3)+r(2,44,16,15,b)+r(24,44,16,15,g)+r(46,44,16,15,b)],
 ['matrix','矩阵','matrix grid 四象限 表格 矩阵',(a,b,g)=>r(6,6,52,52,a,6)+r(11,11,19,19,b,3)+r(34,11,19,19,g,3)+r(11,34,19,19,g,3)+r(34,34,19,19,b,3)],
 ['timeline','时间线','timeline sequence 时间轴 路径 里程碑',(a,b,g)=>l('M9 32H55',a,4)+c(10,32,7,b)+c(32,32,7,a)+c(54,32,7,g)+l('M10 19V13M32 45V51M54 19V13',a,3)],
 ['converge','汇聚','converge merge 汇总 聚合 汇聚 输入输出',(a,b,g)=>c(9,11,6,b)+c(9,32,6,b)+c(9,53,6,b)+l('M15 11L35 32M15 32H35M15 53L35 32',a,3)+arrow(35,32,47,32,a)+r(48,21,12,22,g)]
 ]],
 ['strategy','战略与运营',[
 ['roadmap','路线图','roadmap 路线图 演进 三年规划 阶段',(a,b,g)=>l('M8 54L20 38L34 45L44 21L56 9',a,4)+c(8,54,6,b)+c(20,38,6,b)+c(34,45,6,a)+c(44,21,6,g)+p('M56 3L62 17L49 14Z',g)],
 ['goal','目标','goal objective 北极星 目标 战略',(a,b,g)=>c(32,32,26,a)+c(32,32,18,b)+c(32,32,10,g)+c(32,32,4,a)],
 ['milestone','里程碑','milestone 阶段 关键节点 里程碑',(a,b,g)=>l('M18 7V56H53',a,4)+p('M20 9H49L40 20L49 31H20Z',g)+c(18,56,5,b)],
 ['value','价值','value 业务价值 经营价值 成本 收益',(a,b,g)=>p('M32 5L58 18L48 43L32 59L16 43L6 18Z',a)+p('M32 5L42 18L32 43L22 18Z',g)+l('M6 18H58M16 43H48',b,2.5)],
 ['growth','增长','growth 增长 提升 效能 效率',(a,b,g)=>r(7,39,12,17,b)+r(25,30,12,26,a)+r(43,18,12,38,g)+arrow(8,29,54,6,a)],
 ['owner','责任人','owner 负责人 角色 职责 治理组织',(a,b,g)=>c(26,17,11,a)+p('M7 56V44Q7 30 26 30Q45 30 45 44V56Z',a)+c(48,43,13,g)+check(40,43,a)],
 ['factory','工厂','factory software factory 软件工厂 黑灯工厂 生产线',(a,b,g)=>p('M6 57V25L22 34V20L39 30V7H51V57Z',a)+r(15,43,9,9,b,2)+r(30,43,9,9,b,2)+r(45,43,9,9,g,2)],
 ['lights','分级灯态','lights 黑灯 暗灯 亮灯 分级 自主运行',(a,b,g)=>r(20,4,24,56,a,8)+c(32,15,7,b)+c(32,32,7,g)+c(32,49,7,'none')+l('M26 49H38',b,3)],
 ['portfolio','运营组合','portfolio 组合 运营 经营 价值核算',(a,b,g)=>c(32,32,26,a)+p('M32 32V6A26 26 0 0 1 58 32Z',b)+p('M32 32H58A26 26 0 0 1 32 58Z',g)+c(32,32,6,a)]
 ]]
];
export const visualGroups=Object.freeze(groups.map(([id,name])=>Object.freeze({id,name})));
export const visualCatalog=Object.freeze(groups.flatMap(([group,groupName,items])=>items.map(([key,name,words,draw])=>Object.freeze({id:group+'.'+key,group,groupName,name,tags:Object.freeze(words.split(' ')),kind:'pictogram',viewBox:'0 0 64 64',origin:'original',draw}))));
