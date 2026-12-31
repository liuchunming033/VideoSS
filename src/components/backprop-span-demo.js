export const backpropSpanDemo = {
 id: 'backprop-span',
 name: '反向传播梯度边界',
 group: '概念与结构',
 desc: '在水平层块上先从左到右点亮前向激活，再从右到左回传反向梯度，并在指定的最早接收层停住；更早的层冻结并标记不反传。',
 duration: 12,
 title: '反向传播：梯度只回传到 Attention',
 subtitle: 'Embedding 冻结，不参与反向更新。',
 source: '原创演示 · 简化 Transformer 层示意，仅用于说明梯度边界',
 // Earliest layer receiving gradient: Attention (index 1). The prefix before it (Embedding) is frozen.
 gradientStart: 1,
 items: [
  {title: 'Embedding', icon: 'ai.embedding', text: '词元映射为向量'},
  {title: 'Attention', icon: 'ai.context', text: '混合上下文信息'},
  {title: 'FFN', text: '逐位置非线性变换'},
  {title: 'Norm', text: '稳定激活数值范围'},
  {title: 'Head', text: '映射到输出词表'},
  {title: 'Loss', icon: 'quality.metric', text: '衡量预测与目标差距'}
 ]
};
