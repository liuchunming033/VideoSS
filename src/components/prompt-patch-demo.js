export const promptPatchDemo = {
 id:'prompt-patch',
 name:'反馈驱动的指令原位修订',
 group:'工程实践',
 desc:'2–6 句指令纵向排布；失败回执进入后，只对命中的句子原位新增或改写并高亮，未命中句保持原样；侧边权重卡始终显示未动。feedback 可指定到达时刻与命中的句子。',
 duration:11,
 title:'回执只改命中的句子，权重保持不动',
 subtitle:'新增引用约束、改写语气与检查；其余句子原位保留，权重卡未动',
 source:'原创示例 · 模拟指令、失败回执与权重参数，不代表真实评测结果',
 weight:0.7,
 items:[
  {title:'角色', text:'你是周报编辑，只输出要点。', mode:'keep'},
  {title:'语气', text:'只陈述有来源支持的内容，不做推断。', before:'语气尽量生动，可适当推断。', mode:'replace', icon:'ai.prompt'},
  {title:'引用', text:'每个数字后标注可打开的来源。', mode:'add', icon:'knowledge.trust'},
  {title:'格式', text:'三条以内，每条不超过 30 字。', mode:'keep'},
  {title:'检查', text:'输出前逐条核对引用是否可打开。', before:'输出前通读一遍即可。', mode:'replace', icon:'software.review'}
 ],
 feedback:[
  {at:2.6, line:2, text:'失败回执：数字“17%”没有来源，读者无法复核。'},
  {at:5.8, lines:[1,4], text:'失败回执：出现推断性措辞，且漏掉了来源检查。'}
 ]
};
