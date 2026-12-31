export const spotlightDemo = {
  id: 'text-spotlight',
  name: '原文聚焦与旁注',
  group: '数据与证据',
  desc: '将 2–6 段原文、代码行或公式片段固定展示，按时间切换高亮与对应旁注。',
  duration: 12,
  title: '指数平滑：为什么新样本不会冲掉历史？',
  source: '原创演示 · 递推公式释义',
  items: [
    {title: 's₀ = x₀', text: '先用第一笔观测初始化，避免从一个凭空设定的基准开始。', enterAt: 0},
    {title: '0 < α < 1', text: 'α 是新观测的权重。α 越大，曲线跟随新观测越快。', enterAt: 2.5},
    {title: 'sₜ = αxₜ + (1 − α)sₜ₋₁', text: '新观测和上次平滑值各占一部分；更新时不必重新遍历历史。', enterAt: 5.5},
    {title: 'sₜ − sₜ₋₁ = α(xₜ − sₜ₋₁)', text: '改写后更直观：这次只向新观测移动差值的 α 倍。', enterAt: 8.5}
  ]
};
