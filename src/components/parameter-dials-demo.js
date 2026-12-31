export const parameterDialsDemo = {
 id: 'parameter-dials',
 name: '参数旋钮仪表盘',
 group: '数据与证据',
 desc: '用 2–6 个圆形刻度盘逐项揭示参数：指针从最小值扫到目标值，当前旋钮高亮，已到值的读数保持，最终同屏对照全部参数。',
 duration: 12,
 title: '四个旋钮，调出不同的推荐倾向',
 subtitle: '全部读数为原创模拟参数，仅用于演示组件，不代表真实系统或评测结论。',
 source: '原创演示 · 模拟参数，非真实推荐结果或实验数据',
 items: [
  {title: '召回权重', value: .65, min: 0, max: 1, decimals: 2, unit: '/1', text: '决定候选池里谁先被看见', enterAt: .5, icon: 'ai.search'},
  {title: '排序权重', value: .35, min: 0, max: 1, decimals: 2, unit: '/1', text: '决定精排分在总分中的占比', enterAt: 2.8, icon: 'relation.compare'},
  {title: '多样性 λ', value: .8, min: 0, max: 1, decimals: 2, unit: '/1', text: '越大越倾向展示不同主题', enterAt: 5.1, icon: 'relation.layers'},
  {title: '时效窗口', value: 14, min: 0, max: 30, decimals: 0, unit: '天', text: '超过窗口的内容会逐步降权', enterAt: 7.4, icon: 'relation.timeline'}
 ]
};
