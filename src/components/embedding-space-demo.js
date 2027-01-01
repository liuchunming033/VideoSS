export const embeddingSpaceDemo = {
 id:'embedding-space',
 name:'编号到向量空间',
 group:'数据与证据',
 desc:'2–5 个对象从编号展开为向量，再落到二维语义空间。当前对象的向量逐个填入，点按时间出现；余弦相似度超过阈值的对象连线并标出分数。坐标可显式给 x/y，也可用向量前两维归一化投影。',
 duration:12,
 title:'同一个 token，从编号变成向量，再落到语义空间',
 subtitle:'编号 → 带符号向量 → 二维投影；意思相近的对象聚在一起并连线',
 source:'原创示例 · 示意 4 个对象的 4 维向量与投影，非真实模型输出',
 axisLabels:['语义维度 1','语义维度 2'],
 threshold:.8,
 items:[
  {title:'猫',id:'#1157',cluster:'动物',vector:[.86,.24,.14,.06],x:.70,y:.74,icon:'ai.embedding'},
  {title:'狗',id:'#1921',cluster:'动物',vector:[.74,.36,.10,.08],x:.82,y:.66,icon:'ai.embedding'},
  {title:'火车',id:'#6408',cluster:'交通',vector:[.10,.82,.34,.42],x:.20,y:.25,icon:'strategy.roadmap'},
  {title:'汽车',id:'#2523',cluster:'交通',vector:[.18,.70,.27,.38],x:.33,y:.18,icon:'strategy.roadmap'}
 ],
 background:[
  {x:.62,y:.81},{x:.88,y:.73},{x:.72,y:.61},{x:.84,y:.82},{x:.77,y:.60},
  {x:.11,y:.30},{x:.24,y:.12},{x:.39,y:.30},{x:.16,y:.17},{x:.30,y:.35}
 ]
};
