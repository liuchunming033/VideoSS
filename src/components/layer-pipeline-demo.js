export const layerPipelineDemo = {
 id:'layer-pipeline',
 name:'分层过滤流水线',
 group:'工程实践',
 desc:'2–4 个处理层从左到右串联，样本点持续流过：指定层把一部分样本拦入托盘，或升级到上方的复核层；focus 高亮当前讲解的层，callouts 按时间弹出标注。流量比例为示意。',
 duration:10,
 title:'评测样本怎样逐层分流？',
 subtitle:'便宜的检查在前，贵的判断在后；每层只处理自己能判断的部分',
 source:'原创示例 · 样本流量与比例均为示意，不代表真实统计',
 inputLabel:'样本',
 outputLabel:'完成',
 items:[
  {title:'规则检查',text:'判断有没有',divert:'reject',share:.2,label:'不合格'},
  {title:'模型评分',text:'判断好不好',divert:'escalate',share:.1,scoring:true},
  {title:'人工复核',text:'判断对不对'}
 ],
 callouts:[
  {target:0,text:'先拦明确的失败',at:2},
  {target:1,text:'再按标准打分',at:4.5},
  {target:2,text:'拿不准的交给人',at:7}
 ]
};
