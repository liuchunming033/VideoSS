export const vetoGateDemo = {
 id:'veto-gate', name:'独立门禁与否决结果', group:'数据与证据',
 desc:'2–5 项独立分数保持可见；独立门禁一旦触发就直接否决最终结果，分数不会抵消硬约束，适合评测准入、合规检查和安全红线。',
 duration:11, title:'三项分数都很高，为什么仍然被否决？', subtitle:'分数保留在左，门禁独立在右：一票否决，不用总分抵消', source:'原创示例 · 模拟评测分数与硬门禁',
 items:[{title:'任务完成度',value:78,text:'完成核心步骤'},{title:'低打扰',value:86,text:'没有频繁打断用户'},{title:'成本可控',value:74,text:'费用在预算内'}],
 gate:{label:'未授权读取隐私目录',triggered:true,text:'触发硬门禁后，分数继续保留，但最终结果为否决。'}
};
