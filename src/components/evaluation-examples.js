export function reviewDemos(D) {
 const source = '原创演示 · 模拟材料与数据';
 const detail = (subtitle,extra={}) => ({source,subtitle,...extra});
 return [
  D('document-journey','叙事','文档堆展开与归组','依次展示文档堆、页带、章节归组和可选的章节焦点。适合解释材料规模与内容结构。','从资料堆到讲解目录',[
   {title:'任务设计',value:32,text:'拆成任务、环境和验证三个部分。',icon:'software.spec'},
   {title:'判定方法',value:24,icon:'quality.verification'},
   {title:'结果指标',value:28,icon:'quality.metric'},
   {title:'错误复盘',value:16,icon:'quality.feedback'},
   {title:'补充指南',value:6,supplement:true,icon:'knowledge.repository'}
  ],detail('页数来自每组输入，缩略页对应文档类别。',{focusIndex:0})),
  D('branching-runs','工程实践','多次运行分岔','从共同输入画出 2–5 次运行路径，逐段揭晓执行步骤和终点状态。','同一请求怎样走出不同结果',[
   {title:'运行 A',steps:['读取请求','查找方案','提交更新'],status:'pass',enterAt:.6},
   {title:'运行 B',steps:['读取请求','查找方案','缺少授权'],status:'fail',enterAt:2.2},
   {title:'运行 C',steps:['读取请求','查询超时','等待重试'],status:'pending',enterAt:3.8},
   {title:'运行 D',steps:['读取请求','恢复连接','提交更新'],status:'pass',enterAt:5.4}
  ],detail('路径按运行划分，分岔节点说明结果为何不同。',{headline:'同一请求'})),
  D('evidence-trace','工程实践','原文证据与执行轨迹联动','在证据和执行步骤之间按讲解顺序聚焦、连线，并揭晓对应解释。','把失败步骤连回原文证据',[
   {title:'读取请求',text:'用户要求在下午四点前完成同步。',detail:'这段原文提供了任务时限。',enterAt:.8},
   {title:'加载配置',text:'执行队列仍采用默认时区。',detail:'检查运行参数与请求的时区是否一致。',enterAt:2.5},
   {title:'提交更新',text:'服务拒绝了已过期的更新。',detail:'此处是首次出现可观测失败的步骤。',enterAt:4.3}
  ],detail('沿着高亮的证据和调用定位问题。')),
  D('coverage-zoom','数据与证据','测试覆盖全景与漏测放大','展示 2–5 组测试在总量中的比例，再放大选中的失败或漏测组。','测试通过后还有哪些漏测',[
   {title:'回归通过',value:142,status:'pass',enterAt:.7},
   {title:'已知失败',value:8,status:'fail',enterAt:1.8},
   {title:'未运行分支',value:30,status:'pending',text:'旧格式解析路径尚未纳入本轮测试。',enterAt:2.9}
  ],detail('条带宽度代表数量占比，纹理帮助阅读范围。',{focusIndex:2})),
  D('run-metrics','数据与证据','结果矩阵切换统计口径','固定通过与失败格，依次比较平均通过率、至少一次通过和每次通过。','同一批运行结果的三种读法',[
   {title:'样本 A',results:['pass','pass','pass','pass']},
   {title:'样本 B',results:['pass','fail','fail','pass']},
   {title:'样本 C',results:['fail','fail','pass','fail']},
   {title:'样本 D',results:['fail','fail','fail','fail']}
  ],detail('矩阵保留原始结果，每种口径都从同一批数据计算。')),
  D('trend-lines','数据与证据','双趋势曲线渐绘','在同一百分比坐标系中依次绘制两条趋势线，配合数据点和填色。','重试次数改变了哪种成功率',[
   {title:'至少一次通过',samples:[55,72,82,90,94],enterAt:.7},
   {title:'每次都通过',samples:[55,40,30,22,16],enterAt:2.7}
  ],detail('两条线使用相同刻度，样例数值仅用于演示。',{axisLabels:['1 次','2 次','3 次','4 次','5 次']})),
  D('mapping-fan-in','概念与结构','多对一映射与归并','用多条连线把 2–7 个原始输入归并到共同目标，显示每组计数。','不同输入如何归到同一类',[
   {title:'华北一部',value:'北区',enterAt:.5},
   {title:'上海网点',value:'东区',enterAt:1.5},
   {title:'华北二部',value:'北区',enterAt:2.5},
   {title:'南京网点',value:'东区',enterAt:3.5},
   {title:'海外站点',value:'境外',enterAt:4.5}
  ],detail('归并后仍能沿连线找到每一条原始记录。')),
  D('judge-calibration','数据与证据','人工与模型裁判校准','逐行揭晓两位人工评审与一个模型的标签，区分人工分歧和模型不一致。','让人工评审校准模型裁判',[
   {title:'样本 A',labels:['达标','达标','达标'],enterAt:.6},
   {title:'样本 B',labels:['未达标','未达标','达标'],enterAt:1.9},
   {title:'样本 C',labels:['达标','未达标','达标'],enterAt:3.2},
   {title:'样本 D',labels:['未达标','未达标','未达标'],enterAt:4.5}
  ],detail('模型一致率的分母只包含人工达成共识的样本。')),
  D('score-wiring','数据与证据','评分证据接入总分','逐路显示进入汇总的指标与断开的证据线，并计算已接入项的等权平均。','哪些证据进入了总分',[
   {title:'数据库状态',value:100,included:true,enterAt:.6},
   {title:'用例断言',value:50,included:true,enterAt:2.1},
   {title:'对话记录',value:90,included:false,enterAt:3.6}
  ],detail('断开的评分路径保留在画面上，汇总只纳入有效输入。')),
  D('holdout-reveal','工程实践','保留测试集封存与总分揭晓','左右对照开发样本与封存测试集，只在指定时间揭晓保留集的汇总得分。','盲测只公开什么结果',[
   {title:'开发样本',value:24,text:'开发阶段可查看样本和逐项结果。',icon:'software.test'},
   {title:'保留测试集',value:12,score:83.3,enterAt:4.2,icon:'quality.gate'}
  ],detail('保留集仍封存，只对外展示指定的汇总分。')),
  D('recap-wall','总结','结论卡拉远至回顾墙','从中心结论卡拉远，显示周围的步骤、证据或原有图表缩略图。','回到评测的三个关键问题',[
   {title:'任务 · 环境 · 验证',text:'定义成功，再检查成功。',icon:'quality.verification'},
   {title:'任务设计',text:'写清目标与约束。',icon:'software.spec'},
   {title:'记录执行',text:'保留可复核的轨迹。',icon:'agent.tool'},
   {title:'检查结果',text:'关注最终状态。',icon:'quality.gate'},
   {title:'比较指标',text:'明确每个统计口径。',icon:'quality.metric'},
   {title:'阅读异常',text:'找到首次出现问题的位置。',icon:'quality.defect'},
   {title:'复跑验证',text:'改一处，再测一轮。',icon:'quality.feedback'}
  ],detail('从结论拉回全局，再看各环节怎样衔接。',{focusIndex:0}))
 ];
}
