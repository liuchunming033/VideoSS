export const causalAttentionDemo = {
 id:'causal-attention',
 name:'因果注意力回看',
 group:'概念与结构',
 desc:'2–6 个 token 排成一列，下三角矩阵展示每个 query 只能看自己和左侧 key 的权重；上三角为因果 mask。各行按时间展开，右侧同步显示当前 query 的可见位置权重，可选模型层数与注意力头标签。',
 duration:12,
 title:'每个 token 只能回头看它前面的 token',
 subtitle:'下三角是可见位置：query 逐行展开，未来位置被因果 mask 遮住',
 source:'原创示例 · 示意 5 个 token 的注意力权重，非真实模型输出',
 layer:2,
 layers:6,
 head:'一个注意力头',
 items:[
  {title:'今天',text:'第 1 个 token',icon:'relation.timeline'},
  {title:'天气',text:'第 2 个 token',icon:'ai.context'},
  {title:'很',text:'第 3 个 token',icon:'knowledge.rule'},
  {title:'好',text:'第 4 个 token',icon:'quality.verification'},
  {title:'？',text:'待生成位置',icon:'ai.prompt'}
 ],
 weights:[[100],[34,66],[12,33,55],[8,18,28,46],[5,12,20,27,36]]
};
