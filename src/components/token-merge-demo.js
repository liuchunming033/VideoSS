export const tokenMergeDemo = {
 id:'token-merge',
 name:'BPE 合并过程',
 group:'概念与结构',
 desc:'逐步把相邻的字符或 token 合并成更长的 token：当前对高亮并滑向中心合成新词块，右侧同步记录每一步；适合 BPE、分词与词表合并。',
 duration:13,
 title:'一个英文词怎样被切成 token？',
 subtitle:'示例按相邻合并规则逐步演示 · 合并顺序为演示设定',
 source:'原创示例 · 演示数据，不代表真实词表训练结果',
 initialTokens:['l','o','w','e','s','t'],
 items:[
  {title:'l + o → lo', text:'最高频的相邻字符对先合并。', from:['l','o'], to:'lo'},
  {title:'w + e → we', text:'合并后的片段继续参与下一轮。', from:['w','e'], to:'we'},
  {title:'lo + we → lowe', text:'词块逐步变长，序列随之变短。', from:['lo','we'], to:'lowe'},
  {title:'s + t → st', text:'另一对相邻字符也先合并。', from:['s','t'], to:'st'},
  {title:'lowe + st → lowest', text:'最终合成一个完整 token。', from:['lowe','st'], to:'lowest'}
 ]
};
