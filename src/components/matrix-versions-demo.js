// Original, fictional CSV import suite. Each fixture stays in the same slot across all five snapshots.
const cases = [
 ['ppppp', ['单笔订单', '多笔订单', '标准日期', '整数金额', '两位小数', '零元订单', '普通备注', '无备注', '英文商品名', '中文商品名']],
 ['fpppp', ['缺少订单号', '缺少日期', '空金额', '空行', '首尾空格', '空白表头', '尾部空列', '空备注列']],
 ['ffppp', ['引号内逗号', '引号内换行', '双引号转义', 'CRLF 换行', '末行无换行', 'UTF-8 BOM', '全角标点', '表头列重排']],
 ['fffpp', ['重复订单号', '同批重复行', '跨批重复行', '历史单号复用', '同单多明细', '重复退款记录', '重复回执', '批次重传']],
 ['nnnpp', ['首批中断重试', '尾批中断重试', '全批重跑', '断点续传', '成功回执重试', '已入账批次重跑']],
 ['ffffp', ['大文件尾行', '大文件空行', '单批上限', '上限加一', '超长商品名', '超长备注', '大文件异常行']],
 ['pppfp', ['旧版列别名']],
 ['nnnnf', ['跨文件乱序退款']],
 ['nnnnp', ['多批并行导入']]
];
const result = {p: 'pass', f: 'fail', n: 'pending'};

export const matrixVersionsDemo = {
 id: 'matrix-versions-demo',
 component: 'test-matrix',
 duration: 15,
 title: '50 个固定用例追踪五次导入迭代',
 subtitle: '同一批 CSV 导入用例在五个版本中复跑；格子不移动，结果原位更新。',
 source: '原创演示 · 模拟 CSV 导入测试结果（非真实项目）',
 matrixVersions: [
  {label: 'V1 · 基线', detail: '首次复跑，隔离缺值、解析和重复导入问题。'},
  {label: 'V2 · 缺值', detail: '导入前校验必填字段，并跳过空行。'},
  {label: 'V3 · 解析', detail: '按 CSV 引号规则解析字段，而不是直接按逗号切行。'},
  {label: 'V4 · 重试', detail: '增加幂等键和续跑检查点，同时暴露旧列别名回归。'},
  {label: 'V5 · 大文件', detail: '修复分块边界并恢复旧列别名；乱序退款仍未通过。'}
 ],
 focusIndex: 18,
 items: cases.flatMap(([sequence, titles]) => titles.map(title => ({
  title,
  results: [...sequence].map(code => result[code]),
  ...(title === '引号内逗号' ? {
   text: '样例：A-017,"密封套件, 大号",2',
   detail: '直接按逗号切分，会把商品名错拆成两列；引号里的逗号应留在同一列。'
  } : {})
 })))
};
