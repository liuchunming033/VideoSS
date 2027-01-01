export const filmstripReviewDemo = {
  id: 'filmstrip-review', name: '预览-胶片-审阅标记联动', group: '工程实践',
  desc: '3–5 个时刻的胶片随扫描逐格出现，大图放大当前帧；问题在对应时刻插旗，计数同步增加。修改重渲后同一格原地从问题变为通过，已修复与待处理计数一起更新。可选 scene.marks 用帧序号或 {index,label} 补充标记；item.status 为 fixed 的帧会在重渲后通过，issue 的帧保持待处理。',
  duration: 11, title: '审阅标记，怎样跟着同一帧一起更新？', subtitle: '先逐格铺开胶片并放大当前帧，再在问题时刻插旗；修改重渲后同一位置变为通过',
  source: '原创示例 · 示意 4 帧与 2 处审阅标记；修改与重渲仅为演示状态，非真实视频',
  marks: [{index: 1, label: '字幕越界'}, {index: 2, label: '图形遮挡'}],
  items: [
    {title: '首帧 · 构图', text: '主体居中，安全区干净。', status: 'ok', icon: 'ai.multimodal'},
    {title: '第 2 帧 · 字幕', text: '字幕越过右侧安全区。', status: 'fixed', icon: 'software.operations'},
    {title: '第 3 帧 · 图形', text: '图形盖住主标题。', status: 'fixed', icon: 'software.architecture'},
    {title: '末帧 · 收束', text: '结尾信息完整。', status: 'ok', icon: 'quality.verification'}
  ]
};
