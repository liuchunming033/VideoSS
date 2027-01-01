export const speculativeDecodeDemo = {
 id:'speculative-decode', name:'草稿-并行校验-接受/替换', group:'工程实践',
 desc:'3–6 位草稿由小模型逐字写出，大模型一次并行校验并逐位标记接受或替换；被拒后缀折返重算，接受长度与加速读数同步更新。',
 duration:11, title:'小模型先写草稿，大模型一次并行校验', subtitle:'接受前缀、替换首个分歧，被拒后缀折返重算', source:'原创示例 · 模拟草稿与校验结果，非真实模型输出',
 speed:2.3,
 items:[
  {draft:'前缀命中', correct:'前缀命中'},
  {draft:'以后，', correct:'以后，'},
  {draft:'只把改写的', correct:'只把改写的'},
  {draft:'整段', correct:'后缀'},
  {draft:'重新', correct:'重新'},
  {draft:'算。', correct:'计算。'}
 ]
};
