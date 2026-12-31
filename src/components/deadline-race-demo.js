export const deadlineRaceDemo = {
 id:'deadline-race',
 name:'截止时间竞速',
 group:'数据与证据',
 desc:'在同一模拟时间轴上对照各参与方的完成耗时与截止时间，用逐条生长的竞速条、垂直截止线和按时/超时状态呈现延迟预算。',
 duration:12,
 title:'同一截止时间下，串行等待为什么更容易超时？',
 source:'原创演示 · 各环节耗时均为模拟数据，非真实测量',
 deadline:8,
 unit:'秒',
 deadlineLabel:'截止时间',
 items:[
  {title:'串行：检索后等待模型',value:10.4,text:'检索 2.2 秒、模型 7.0 秒、校验 1.2 秒'},
  {title:'并行：同时请求两路',value:7.6,text:'两路并行，最慢 6.2 秒，再汇合校验 1.4 秒'},
  {title:'缓存命中后直答',value:3.2,text:'缓存命中 2.0 秒，再花 1.2 秒做格式校验'},
  {title:'模型直答后补校验',value:8.9,text:'模型直答 7.1 秒，事后校验再花 1.8 秒'}
 ]
};
