export const bootstrapCiDemo = {
 id:'bootstrap-ci',
 name:'重采样分布与置信区间',
 group:'数据与证据',
 desc:'两组评分矩阵 + 确定性预设重采样序列：按样本有放回抽题、就地重算两组均值、把均值差累积为直方图与散点，最后标出观察值、置信区间与符号翻转。可用 groups/scores、samples、observation、interval、confidence、flips 覆盖示例字段。',
 duration:12,
 title:'同一批评分，重采样后区间才会浮现',
 subtitle:'有放回抽题、就地重算、累积分布；观察值与区间落在同一把尺上',
 source:'原创示例 · 模拟评分与确定性预设重采样，不代表真实评测或研究',
 items:[
  {title:'基线回答', text:'逐题评分示例 · 1–4 分', icon:'ai.inference', scores:[2,4,2,3]},
  {title:'引用校验版', text:'逐题评分示例 · 1–4 分', icon:'quality.verification', scores:[3,3,4,2]}
 ],
 questions:['事实核对','引用完整','逻辑一致','边界处理'],
 samples:[
  [0,0,1,3],
  [1,1,2,2],
  [2,2,3,3],
  [0,2,0,2],
  [1,3,1,3],
  [0,1,2,3],
  [2,2,0,0],
  [3,3,1,2],
  [0,1,1,2],
  [2,3,2,3],
  [1,2,3,0],
  [0,0,2,2]
 ]
};
