export const eventMetricMatrixDemo = {
 id:'event-metric-matrix', name:'事件写回指标矩阵', group:'数据与证据',
 desc:'3–5 个用户历程事件逐行追加；每个事件只高亮并累加它影响的指标格，撤回类事件同时标记“介入+1”，累计行与事件行同步更新。',
 duration:11, title:'每发生一件事，只写回它影响的指标格', subtitle:'事件逐行追加，指标只改受影响的列；撤回类事件标记“介入+1”', source:'原创示例 · 模拟用户历程与指标变化，非真实用户数据',
 metrics:['理解','信任','成本','风险'],
 items:[
  {title:'用户提出首次请求', text:'询问能否按用量计费', effects:['理解'], icon:'knowledge.fact'},
  {title:'系统给出解释与示例', text:'补充计费边界与示例', effects:[{metric:'理解',delta:1},{metric:'信任',delta:1}], icon:'knowledge.rule'},
  {title:'用户确认并启用', text:'授权自动续费', effects:[{metric:'信任',delta:1},{metric:'成本',delta:-1}], icon:'quality.verification'},
  {title:'用户撤回自动续费授权', text:'撤回上一步授权', kind:'withdraw', effects:[{metric:'信任',delta:-1},{metric:'风险',delta:1}], icon:'quality.risk'},
  {title:'系统切换为手动确认', text:'每次续费都需再次确认', effects:[{metric:'成本',delta:1},{metric:'风险',delta:-1}], icon:'software.operations'}
 ]
};
