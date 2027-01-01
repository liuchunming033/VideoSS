export const observationMaskingDemo = {
 id:'observation-masking',
 name:'观察遮蔽与上下文截断',
 group:'数据与证据',
 desc:'两种上下文治理形态：roles 模式下同一批观察分别从两个角色视角看，不可见项保留占位；truncate 模式下超长输出只保留头尾、折叠中段并显示省略字数与提示。',
 duration:10,
 title:'上下文太长？保留头尾，把中段折叠掉',
 subtitle:'工具输出超出预算：留头留尾、折叠中段，并把省略提示回灌给模型',
 source:'原创示例 · 模拟工具输出与省略提示',
 mode:'truncate',
 headChars:26,
 tailChars:18,
 items:[
  {title:'系统提示', text:'你是代码审查助手，先读变更，再给出最小修改建议。'},
  {title:'工具输出 · 文件 A', text:'diff 工具返回了 180 行内容：缓存命中分支、过期时间、回退路径、注释、调试日志以及三次历史修改的完整 diff，其中大部分与本次查询无关。', truncate:true},
  {title:'工具输出 · 文件 B', text:'grep 工具返回了仓库中 42 处同名调用、测试快照、生成文件与旧版文档，真正的调用点只有 2 处，其余内容会把上下文窗口挤满。', truncate:true},
  {title:'改用短命令', text:'只读取变更行，返回变更摘要与两个文件名。'}
 ]
};
