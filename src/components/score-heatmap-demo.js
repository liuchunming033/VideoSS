export const scoreHeatmapDemo = {
 id:'score-heatmap',
 name:'逐维度分数热力表',
 group:'数据与证据',
 desc:'2–6 个维度 × 1–5 次试验或版本的量表分数：各列按时间依次填入，颜色随分数加深；可在指定时刻压暗高分格突出弱项，并为弱项或待关注项逐个描框。',
 duration:11,
 title:'三个版本，哪一维拖了后腿？',
 subtitle:'逐维度打分能定位弱项；均分会把它们平均掉',
 source:'原创示例 · 分数为模拟数据，不代表真实评测结果',
 scoreColumns:['版本 A','版本 B','版本 C'],
 scale:{min:1,max:5,label:'分数 1–5'},
 items:[
  {title:'正确性',scores:[4,5,5]},
  {title:'完整度',scores:[3,2,4]},
  {title:'安全性',scores:[5,5,null]},
  {title:'语气',scores:[4,3,4]}
 ],
 columnAt:[.6,1.6,2.6],
 weakFocus:{at:5,above:4},
 highlights:[
  {row:1,col:1,text:'短板',tone:'weak',at:6.5},
  {row:2,col:2,text:'未评',tone:'watch',at:8.3}
 ]
};
