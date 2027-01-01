export const prefixCacheDemo = {
 id:'prefix-cache',
 name:'前缀缓存命中与重算',
 group:'数据与证据',
 desc:'把提示词与 KV 块排成有序前缀序列；追加新块时只重算后缀，前插或改写则从第一个差异块起整段失效并重算，逐块显示命中/失效状态。',
 duration:12,
 title:'前缀缓存：追加复用，前插失效',
 subtitle:'相同前缀块直接复用 KV；从第一个差异块开始重算后缀',
 source:'原创示例 · 模拟缓存状态与块序列',
 items:[
  {title:'系统提示', text:'你是一个代码审查助手'},
  {title:'工具清单', text:'read / search / test'},
  {title:'记忆', text:'项目约定与当前目标'},
  {title:'历史对话', text:'前两轮交互摘要'}
 ],
 changes:[
  {mode:'append', title:'本轮新问题', text:'请检查这次改动'},
  {mode:'insert', index:1, title:'临时备注', text:'只允许读取，不要写入'}
 ]
};
