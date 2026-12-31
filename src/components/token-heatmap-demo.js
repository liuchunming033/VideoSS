export const tokenHeatmapDemo = {
 id:'token-heatmap',
 name:'token 优势热力标注',
 group:'数据与证据',
 desc:'把一段生成文本拆成 token，按带符号的优势值给每个 token 叠加深浅不同的底色；按顺序揭示，并在侧栏显示当前 token 的分数、说明与色标。适合蒸馏、RL、奖励/优势分析。',
 duration:10,
 title:'哪些 token 被奖励，哪些被重罚？',
 subtitle:'颜色越深 = 优势绝对值越大 · 负值为红，正值为青',
 source:'原创示例 · 数值为模拟的 token 优势值，非真实训练结果',
 min:-1, max:1, decimals:2,
 negativeLabel:'负优势', positiveLabel:'正优势',
 items:[
  {title:'先', value:.82, text:'高优势：教师分布认可这个开头。'},
  {title:'验', value:.64, text:'与上下文一致的延续，获得正向优势。'},
  {title:'知', value:.40, text:'可接受，但奖励强度较低。'},
  {title:'识', value:.25, text:'低频但合理的搭配。'},
  {title:'需要', value:.90, text:'教师高度认可的推理关键词。'},
  {title:'长期', value:.55, text:'逻辑上合理的修饰。'},
  {title:'积累', value:.33, text:'语义连贯，优势为中等偏正。'},
  {title:'，', value:0, text:'标点不改变分布，热力为零。'},
  {title:'不能', value:-.12, text:'略有偏差，受到轻微惩罚。'},
  {title:'只靠', value:-.48, text:'逻辑转折偏离教师答案。'},
  {title:'直觉', value:-.95, text:'被重罚：与教师分布明显不符。'},
  {title:'。', value:0, text:'句末标点，热力为零。'}
 ]
};
