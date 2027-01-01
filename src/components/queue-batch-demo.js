export const queueBatchDemo = {
  id: 'queue-batch',
  name: '消息排队、插队与合批',
  group: '工程实践',
  desc: '时间轴上消息陆续到达：高优消息越过等待项插队，连续标为可合批的消息合并成一个回合；两个并发 run 争抢首轮冲突后，收件箱只由一个 worker 逐轮串行领取。',
  duration: 12,
  title: '新消息插队、连续消息合批，最后谁先被领取？',
  subtitle: '高优越过等待项 · 连续可批消息并成一轮 · 冲突后单 worker 串行领取',
  source: '原创示例 · 模拟消息到达、合批与领取时序，非真实运行记录',
  arrivals: [
    {index: 0, at: 0},
    {index: 1, at: 0.6},
    {index: 2, at: 1.1},
    {index: 3, at: 2.4},
    {index: 4, at: 3}
  ],
  items: [
    {id: 'q1', title: '用户提问', text: '总结本周的发布变更', icon: 'ai.prompt'},
    {id: 'q2', title: '日志汇总', text: '自动整理运行日志', icon: 'quality.audit', batch: true},
    {id: 'q3', title: '指标快照', text: '附上错误率与延迟', icon: 'quality.metric', batch: true},
    {id: 'q4', title: '线上告警', text: 'P1 · 支付接口错误率升高', icon: 'quality.risk', priority: 'high'},
    {id: 'q5', title: '追问补充', text: '补充说明影响范围', icon: 'ai.context'}
  ]
};
