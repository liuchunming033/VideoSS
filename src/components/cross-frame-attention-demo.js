export const crossFrameAttentionDemo = {
  id: 'cross-frame-attention', name: '带空间锚点的跨帧注意力', group: '概念与结构',
  desc: '2–4 帧画面切成点阵网格。每个 item 的 anchor 是本站锚点格、target 是下一帧对应格（末项回到首帧）；先高亮 t0 锚点，再用 SVG 线跨帧连到移动目标的对应格，最后沿弧线回到原帧强调重点区域。坐标为 0 起始的格子序号。',
  duration: 11, title: '同一个目标换了位置，注意力怎样跨帧找到它？', subtitle: '在首帧选一个空间锚点，连线追到相邻帧的对应格，再把重点带回原帧',
  source: '原创示例 · 示意 3 帧、8×4 网格与坐标轨迹，非真实注意力结果',
  gridCols: 8, gridRows: 4,
  items: [
    {title: 't0 · 起始帧', anchor: {x: 1, y: 1}, target: {x: 4, y: 1}, icon: 'ai.multimodal'},
    {title: 't1 · 移动后', anchor: {x: 4, y: 1}, target: {x: 6, y: 2}, icon: 'software.operations'},
    {title: 't2 · 下一时刻', anchor: {x: 6, y: 2}, target: {x: 3, y: 2}, icon: 'ai.inference'}
  ]
};
