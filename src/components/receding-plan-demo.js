export const recedingPlanDemo = {
 id:'receding-plan',
 name:'滚动规划窗口',
 group:'工程实践',
 desc:'2–6 步纵向计划窗口：已执行步骤高亮、当前步骤推进、未来计划变暗；每到新观测到达，同一位置的步骤替换为动作队列中的下一批（2–3 个阶段，可用 phaseAt 指定观测时刻）。',
 duration:10,
 title:'新观测一到，只替换尚未执行的动作',
 subtitle:'滚动窗口保留已执行步骤；观测到达后，同一位置换成下一批动作',
 source:'原创示例 · 模拟计划与观测，不代表真实运行记录',
 phaseAt:[3.6,7],
 observations:[
  '两条结论缺少来源，先把“改写结论”换成“补引用后再改写”。',
  '校验发现两处失效链接，先把“运行校验”换成“换来源再复验”。'
 ],
 items:[
  {title:'确认需求', text:'锁定三处必须核对的事实', icon:'quality.evaluation', state:'done'},
  {title:'收集证据', text:'从本地文档检索并保存出处', icon:'ai.search', state:'active'},
  {title:'改写结论', text:'只保留有来源支持的表述', state:'planned'},
  {title:'运行校验', text:'逐条检查引用是否可打开', icon:'quality.verification', state:'planned'},
  {title:'补充边界', text:'复测无来源与失效引用两种情形', state:'planned'},
  {title:'整理交付', text:'附上来源清单与核对记录', state:'planned'}
 ]
};
