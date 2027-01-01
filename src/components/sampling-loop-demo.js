export const samplingLoopDemo = {
  id: 'sampling-loop',
  name: '温度采样与上下文回灌',
  group: '数据与证据',
  desc: '同一组候选在低温与高温下并排给出 softmax 概率；每轮按固定分位采样，把选中的词追加进对话，再作为下一轮输入。低温柔性集中、高温更发散，回灌会改变下一轮分布。',
  duration: 11,
  title: '同一组候选，低温更确定、高温更发散',
  subtitle: '被抽中的词写回对话，连同上下文进入下一轮；低温柔性复现，高温每轮换词',
  source: '原创示例 · 模拟 logits 与确定性采样，非真实模型输出；回灌规则为被采样的词下轮 +0.35 logit',
  prompt: '读完材料，下一步：',
  temperatures: [0.2, 1.4],
  rounds: 3,
  feedback: 0.35,
  items: [
    {title: '复现', value: 2.6, icon: 'quality.verification'},
    {title: '对照', value: 1.5, icon: 'relation.compare'},
    {title: '拆解', value: 0.8, icon: 'knowledge.procedure'},
    {title: '跳过', value: 0.2, icon: 'strategy.lights'}
  ]
};
