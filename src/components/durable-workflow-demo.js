export const durableWorkflowDemo = {
 id:'durable-workflow', name:'持久执行、挂起与续跑', group:'工程实践',
 desc:'3–6 步任务在检查点中断后重启：前 checkpoint 步保留，只重跑剩余步骤，对比“从头重来”和“从第 K 步续跑”。',
 duration:11, title:'崩溃之后：从头重来，还是从第 3 步续跑？', subtitle:'前两步已存档：重启只重跑后三步，保留进度不重做', source:'原创示例 · 模拟执行步骤，非真实运行日志', checkpoint:2,
 items:[{title:'读取任务',text:'载入目标与约束'},{title:'规划步骤',text:'生成执行计划'},{title:'调用工具',text:'执行外部操作'},{title:'写入结果',text:'保存中间产物'},{title:'发送回复',text:'返回最终结果'}]
};
