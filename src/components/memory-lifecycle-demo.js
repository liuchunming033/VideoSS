export const memoryLifecycleDemo = {
 id:'memory-lifecycle', name:'分层记忆的驻留、转存与失效', group:'数据与证据',
 desc:'常驻上下文与按需存储并排；容量越限后把非必要条目转存，只保留核心摘要，显示驻留/按需 token 与容量水位。',
 duration:11, title:'上下文塞不下时，哪些记忆转存、哪些常驻？', subtitle:'容量水位越限：常驻上下文只留必要摘要，原始内容按需回读', source:'原创示例 · 模拟 token 占用', capacity:8000,
 items:[{title:'系统提示',value:1200,keep:true},{title:'检索摘要',value:2600,keep:true},{title:'原始日志',value:5200,keep:false},{title:'旧对话',value:3600,keep:false}]
};
