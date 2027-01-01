export const weightInspectDemo = {
 id:'weight-inspect', name:'权重/神经元检查三视图', group:'数据与证据',
 desc:'权重矩阵按输入排成棋盘热图，激活投影成二维散点簇，输出改动逐列配成前后对点图；三块始终同时可读，试验计数与极稀疏比例收束到最终检查结果。',
 duration:11, title:'三视图同时检查：权重、激活与输出改动', subtitle:'棋盘热图看输入权重，散点看激活聚类，配对点图看每列前后的改动', source:'原创示例 · 模拟权重与激活数据，非真实训练结果',
 items:[
  {title:'权重矩阵', text:'6 个输入 × 6 个神经元', icon:'relation.matrix'},
  {title:'激活投影', text:'14 个激活点 · 3 簇', icon:'ai.embedding'},
  {title:'输出变化', text:'4 组前后对比', icon:'relation.compare'}
 ],
 matrix:[
  [0.92,0, -0.71,0,0.18,0],
  [0,0.64,0, -0.12,0,0],
  [-0.48,0,0.83,0,0,0.27],
  [0,0,0,0.55, -0.66,0],
  [0.11,0, -0.09,0,0,0.74],
  [0,0.42,0,0,0,0]
 ],
 scatter:[
  {x:0.18,y:0.78,label:'计费'},{x:0.24,y:0.72,label:'计费'},{x:0.29,y:0.80,label:'计费'},{x:0.22,y:0.64,label:'计费'},{x:0.33,y:0.70,label:'计费'},
  {x:0.68,y:0.30,label:'授权'},{x:0.75,y:0.24,label:'授权'},{x:0.80,y:0.31,label:'授权'},{x:0.72,y:0.38,label:'授权'},{x:0.85,y:0.20,label:'授权'},
  {x:0.48,y:0.86,label:'回退'},{x:0.55,y:0.82,label:'回退'},{x:0.60,y:0.76,label:'回退'},{x:0.51,y:0.72,label:'回退'}
 ],
 bars:[
  {label:'同意率', before:0.42, after:0.61},
  {label:'误触发', before:0.28, after:0.11},
  {label:'理解度', before:0.55, after:0.72},
  {label:'成本', before:0.60, after:0.47}
 ],
 trials:128
};
