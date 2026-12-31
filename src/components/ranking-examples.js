export const rankingDemo = {
 id:'retrieval-ranking',
 name:'关键词检索排序',
 group:'数据与证据',
 desc:'逐项呈现候选的关键词命中与得分贡献，随后按总分重排；同分保留候选原序。',
 duration:10,
 title:'搜索「缓存、超时、重试」时，谁排在前面？',
 source:'原创演示 · 文档和分数均为模拟数据',
 queryTerms:['缓存','超时','重试'],
 items:[
  {title:'缓存失效手册',text:'归纳常见缓存失效场景。',scores:[2.8,null,null]},
  {title:'超时与退避指南',text:'讲解超时控制及重试退避。',scores:[null,2.4,2.2]},
  {title:'缓存读写故障排查',text:'用三步检查处理读写超时与重试。',scores:[2.3,2.1,1.5]},
  {title:'超时日志索引',text:'整理超时报错对应的日志位置。',scores:[null,2.8,null]}
 ]
};
