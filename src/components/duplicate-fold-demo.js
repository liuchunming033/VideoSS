export const duplicateFoldDemo = {
  id: 'duplicate-fold',
  name: '重复项折叠',
  group: '数据与证据',
  desc: '逐条揭示记录并比对去重键，同键条目同色归组；非代表条目折叠淡出，最终保留首条并汇总。',
  duration: 12,
  title: '名单导出有 6 条，去重后只剩 3 个人',
  source: '原创演示 · 虚构报名记录与邮箱，仅作示例',
  foldLabel: '折叠重复项',
  unit: '条',
  items: [
    {title: '林夏', value: 'lin.xia@example.test', text: '产品设计｜线上场｜早鸟票'},
    {title: '周牧', value: 'zhou.mu@example.test', text: '前端工程｜线下场｜已提交作品'},
    {title: '林夏（再次提交）', value: 'lin.xia@example.test', text: '同邮箱，备注由“早鸟”改为“普通”'},
    {title: '苏禾', value: 'su.he@example.test', text: '内容运营｜线上场｜首次报名'},
    {title: '周牧（补录）', value: 'zhou.mu@example.test', text: '同邮箱，补录发票抬头'},
    {title: '林夏（代填）', value: 'lin.xia@example.test', text: '同邮箱，由同事代为补填报名信息'}
  ]
};
