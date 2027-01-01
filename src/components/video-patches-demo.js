export const videoPatchesDemo = {
  id: 'video-patches', name: '视频时空分块与潜变量转换', group: '概念与结构',
  desc: '2–4 个相邻帧先叠成时空体，再切成 2–6 × 2–6 的网格块；每块保留通道数并压成潜变量条，最后重排为视频 token。适合解释视频编码器里帧、块、通道与 token 的对应关系。',
  duration: 11, title: '一帧一帧的视频，如何变成模型读得懂的 token？', subtitle: '相邻帧先叠成时空体，再切块、压缩、重排成一维序列',
  source: '原创示例 · 示意 4 帧、4×4 网格与 3 通道，非真实模型输出',
  frames: ['t=0', 't=1', 't=2', 't=3'], gridCols: 4, gridRows: 4, channels: 3, tokens: 16,
  items: [
    {title: '帧组', text: '同一位置沿时间对齐', icon: 'ai.multimodal'},
    {title: '网格块', text: '4×4 切分', icon: 'software.architecture'},
    {title: '潜变量', text: '每块 3 条通道', icon: 'infra.storage'}
  ]
};
