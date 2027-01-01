export const streamingDraftDemo = {
 id:'streaming-draft',
 name:'流式文本的暂定与定稿',
 group:'概念与结构',
 desc:'2–6 个 token 在同一位置逐段出现；带 revision 的 token 会在中途原位修订（旧词划去、新词淡入，可回退为更短的表述），已完成句子淡出到历史栏，最终在同一位置切换为 finalText。',
 duration:12,
 title:'流式输出：先写草稿，再原地改成定稿',
 subtitle:'token 逐段吐出，中途修订与回退；历史句淡出，最终文本仍在同一位置',
 source:'原创示例 · 模拟流式文本与修订轨迹，不代表真实模型输出',
 finalText:'先定位问题，再核对来源。把步骤写清楚，并标注出处。最后再复跑一遍，确认引用可打开。',
 items:[
  {title:'定位', text:'先定位问题，', icon:'ai.search'},
  {title:'收敛', text:'再给出一个完整结论。', revision:'再核对来源。', icon:'ai.inference'},
  {title:'展开', text:'把步骤写清楚，'},
  {title:'依据', text:'并说明依据。', revision:'并标注出处。', icon:'knowledge.trust'},
  {title:'复跑', text:'最后复跑一遍，'},
  {title:'确认', text:'确认结果一致。', revision:'确认引用可打开。', icon:'quality.verification'}
 ]
};
