export const contentRetentionDemo = {
 id:'content-retention',
 name:'跨轮内容保留追踪',
 group:'数据与证据',
 desc:'以原文事实为固定行，逐轮对照哪些内容保留、改写或丢失，并标出持续保留的指定事实。',
 duration:12,
 title:'公告重写三轮后，原文事实还剩哪些？',
 source:'原创演示 · 公告和各轮内容均为虚构',
 roundLabels:['首轮摘要','二轮缩写','三轮发布稿'],
 items:[
  {title:'维护窗口',text:'周五 22:00–23:00',pinned:true,history:[
   {status:'kept'},{status:'kept'},{status:'kept'}
  ]},
  {title:'影响范围',text:'仅停用在线缴费',history:[
   {status:'kept'},{status:'changed',value:'暂停支付服务'},{status:'kept'}
  ]},
  {title:'替代渠道',text:'可至线下窗口办理',history:[
   {status:'changed',value:'可到服务台处理'},{status:'lost'},{status:'lost'}
  ]},
  {title:'恢复通知',text:'恢复后发送站内信',history:[
   {status:'kept'},{status:'lost'},{status:'changed',value:'恢复后更新公告'}
  ]}
 ]
};
