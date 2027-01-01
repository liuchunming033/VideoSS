export const commandFilesDemo = {
 id:'command-files', name:'命令-文件树-内容预览联动', group:'工程实践',
 desc:'2–5 条命令依次执行：左侧文件树随请求新建或高亮文件，中间命令与结果逐行落下，右侧预览当前文件内容；读到的文本同步写入上下文，三栏始终联动。',
 duration:11, title:'一条命令，如何同时改写文件树、日志与上下文？', subtitle:'请求触发文件创建或命中；读到的事实进入上下文', source:'原创示例 · 模拟工作区、命令与文件内容',
 commands:['write notes/plan.md','read notes/plan.md','write src/rollback.js','write notes/rollback.md','read notes/rollback.md'],
 items:[
  {title:'notes/plan.md', text:'灰度发布计划：先放量 10%，观察 30 分钟。', kind:'create', icon:'knowledge.procedure'},
  {title:'notes/plan.md', text:'灰度发布计划：先放量 10%，观察 30 分钟。', kind:'hit', icon:'knowledge.procedure'},
  {title:'src/rollback.js', text:'function rollback() {\n  stopCanary();\n  restore(previous);\n}', kind:'create', icon:'software.code'},
  {title:'notes/rollback.md', text:'回滚规则：指标异常时立即停止灰度，并恢复上一版本。', kind:'create', icon:'knowledge.rule'},
  {title:'notes/rollback.md', text:'回滚规则：指标异常时立即停止灰度，并恢复上一版本。', kind:'read', icon:'knowledge.rule'}
 ]
};
