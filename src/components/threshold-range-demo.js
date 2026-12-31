export const thresholdRangeDemo = {
  id: 'threshold-range',
  name: '阈值区间定位',
  group: '数据与证据',
  desc: '在横向数轴上标出有效区间，2–5 个参数标记按时间从最小值滑入并停在各自数值；每个标记显示名称、数值、说明与区间内外状态。',
  duration: 12,
  title: '学习率乘数：步子太小或太大，会怎样？',
  subtitle: '原创模拟 · 0.5× 至 2× 为演示设定的有效区间，不代表真实训练结论',
  source: '原创演示 · 学习率乘数、有效区间与收敛描述均为模拟设定，非真实训练或测量数据',
  min: 0,
  max: 3,
  unit: '×',
  interval: {from: 0.5, to: 2, label: '有效区间'},
  items: [
    {title: '保守 · 0.2×', value: 0.2, text: '步长过小：模拟中损失下降很慢，训练拖得更久。'},
    {title: '基准 · 1×', value: 1, text: '落在有效区间内：模拟中损失平稳下降。'},
    {title: '激进 · 2.8×', value: 2.8, text: '步长过大：模拟中损失来回震荡，无法稳定。'}
  ]
};
