export const architectureFocusDemo = {
 id:'architecture-focus',
 name:'系统架构逐点聚焦',
 group:'概念与结构',
 desc:'先展示系统节点与显式连接，再逐点放大说明，最后返回全景；节点位置始终不变。',
 duration:16,
 title:'异步交付：请求怎样变成可核验的结果？',
 subtitle:'编排器分发任务，执行结果经核验后再回传。',
 source:'原创演示 · 假设的异步任务系统',
 items:[
  {title:'请求入口',text:'把目标和输入整理成任务描述，提交给编排器。'},
  {title:'编排器',icon:'agent.orchestrator',text:'根据任务要求选择执行器，并把任务状态关联到原始请求。'},
  {title:'执行器',icon:'agent.tool',text:'运行任务，将产物和执行记录一起交给核验环节。'},
  {title:'结果核验',icon:'software.test',text:'按验收条件检查产物与记录，再给出通过或退回的明确结论。'},
  {title:'交付回执',text:'汇总核验结论与产物位置，让请求方能查询结果。'}
 ],
 links:[{from:0,to:1,label:'提交'},{from:1,to:2,label:'分派'},{from:2,to:3,label:'送验'},{from:3,to:4,label:'结论'}]
};
