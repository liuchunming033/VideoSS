export const versionInvalidationDemo = {
 id:'version-invalidation', name:'版本差异驱动的重跑、重判与复用', group:'数据与证据',
 desc:'一次版本变更向上追溯依赖：部分产物直接复用，部分只重判，其余整段重跑，每项都标明处理动作与依据。',
 duration:11, title:'判题规则一改，哪些结果还要重算？', subtitle:'按依赖决定复用、重判或重跑，不让过期结果继续有效', source:'原创示例 · 模拟评测回归', version:'v1 → v2',
 change:'判题规则 v2：空答案记 0 分',
 items:[{title:'任务轨迹',text:'原始执行记录不变',action:'reuse'},{title:'原始判定',text:'按新标准重新判定',action:'regrade'},{title:'分数汇总',text:'重算平均分',action:'regrade'},{title:'回归报告',text:'重新运行生成',action:'rerun'}]
};
