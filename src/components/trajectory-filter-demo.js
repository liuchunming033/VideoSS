export const trajectoryFilterDemo = {
  id: 'trajectory-filter',
  name: 'Agent 轨迹分段条与验证筛选',
  group: '数据与证据',
  desc: '3–5 条多轮 Agent 轨迹（items 或 scene.rows）各压成一条由「思考 / 行动」两类小格组成的分段条；verifier 逐行打勾或打叉，失败行展开并高亮出错步，通过行进入下一阶段。',
  duration: 11,
  title: '把整段 Agent 轨迹压成小格，再逐行验证筛留',
  subtitle: '两类小格：思考 / 行动 · 失败展开到出错步，通过进入下一阶段',
  source: '原创示例 · 模拟 Agent 轨迹与验证结果，非真实运行日志',
  items: [
    {
      title: '查订单',
      text: '定位订单并读取物流',
      icon: 'infra.database',
      pass: true,
      steps: [
        {kind: 'think', label: '解读问题'},
        {kind: 'act', label: '调用订单查询'},
        {kind: 'think', label: '核对状态'},
        {kind: 'act', label: '读取物流轨迹'},
        {kind: 'think', label: '判断可回答'},
        {kind: 'act', label: '生成回复'},
        {kind: 'think', label: '自检事实'},
        {kind: 'act', label: '返回结果'}
      ]
    },
    {
      title: '改地址',
      text: '修改已发货订单的收货地址',
      icon: 'software.build',
      pass: false,
      steps: [
        {kind: 'think', label: '识别改址意图'},
        {kind: 'act', label: '读取订单'},
        {kind: 'think', label: '校验订单状态'},
        {kind: 'act', label: '写入新地址', error: true},
        {kind: 'think', label: '生成回执'},
        {kind: 'act', label: '发送回执'},
        {kind: 'think', label: '记录变更'}
      ]
    },
    {
      title: '申请退款',
      text: '部分退款并通知用户',
      icon: 'quality.gate',
      pass: true,
      steps: [
        {kind: 'think', label: '确认退款金额'},
        {kind: 'act', label: '查询支付流水'},
        {kind: 'think', label: '核对可退额度'},
        {kind: 'act', label: '发起部分退款'},
        {kind: 'act', label: '写审计日志'},
        {kind: 'think', label: '组织通知'},
        {kind: 'act', label: '发送通知'},
        {kind: 'think', label: '检查回执'},
        {kind: 'act', label: '关闭子任务'}
      ]
    },
    {
      title: '升级工单',
      text: '转交人工并带上上下文',
      icon: 'agent.team',
      pass: false,
      steps: [
        {kind: 'think', label: '判断需人工'},
        {kind: 'act', label: '汇总会话上下文'},
        {kind: 'think', label: '选择技能组'},
        {kind: 'act', label: '创建升级工单'},
        {kind: 'act', label: '附加历史记录', error: true},
        {kind: 'think', label: '通知用户等待'}
      ]
    }
  ]
};
