export const equationStepsDemo = {
 id:'equation-steps',
 name:'公式推导步骤',
 group:'数据与证据',
 desc:'把 2–5 步公式推导写在固定纸面上：前序式保留在上方作为推导痕迹，当前式大号呈现，旁注随步骤切换，可选符号表同步标出本步用到的符号。',
 duration:12,
 title:'方差公式：为什么等于“平方的均值减均值的平方”？',
 source:'原创演示 · 方差恒等式的代数推导',
 items:[
  {label:'定义',title:'σ² = (1/n) Σ (xᵢ − μ)²',text:'对 n 个观测，先求每个值与平均值 μ 的偏差平方，再取平均。'},
  {label:'展开',title:'(xᵢ − μ)² = xᵢ² − 2xᵢμ + μ²',text:'把完全平方展开；这里只改写括号里的式子，值没有变化。'},
  {label:'逐项求和',title:'Σ(xᵢ − μ)² = Σxᵢ² − 2μΣxᵢ + nμ²',text:'逐项相加，μ² 一共出现 n 次；再用 Σxᵢ = nμ 代入中间项。'},
  {label:'合并同类项',title:'Σ(xᵢ − μ)² = Σxᵢ² − nμ²',text:'代入后中间两项是 −2nμ² + nμ²，合并得到 −nμ²。'},
  {label:'除以 n',title:'σ² = (1/n) Σ xᵢ² − μ²',text:'先平方再平均，再减去平均值的平方；两者次序不同，结果通常不相等。'}
 ],
 variables:[
  {symbol:'n',meaning:'观测个数'},
  {symbol:'xᵢ',meaning:'第 i 个观测的值'},
  {symbol:'μ',meaning:'平均值 (x₁ + … + xₙ) / n'},
  {symbol:'σ²',meaning:'方差，即偏差平方的平均'}
 ]
};
