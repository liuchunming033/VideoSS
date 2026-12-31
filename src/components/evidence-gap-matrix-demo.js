// Original simulation: every source name and every disclosure state is fictional.
export const evidenceGapMatrixDemo = {
 id: 'evidence-gap-matrix',
 name: '证据缺口矩阵',
 group: '数据与证据',
 desc: '以来源为列、检查项为行，逐格扫描已报告、未报告、未验证与不适用四种披露状态，并在底部汇总计数。',
 duration: 12,
 title: '多模型披露情况（模拟）',
 subtitle: '三份虚构技术报告对照同一组检查项；颜色只表示是否写明，不代表能力高低。',
 source: '原创演示 · 三份报告、来源名称与全部披露状态均为虚构模拟，非真实评测',
 sources: ['青岚 R1 报告', '远山 V3 模型卡', '栖木开源版'],
 items: [
  {
   title: '上下文长度',
   text: '最大输入与输出窗口',
   icon: 'ai.context',
   cells: ['reported', 'reported', 'reported']
  },
  {
   title: '推理成本',
   text: '每百万 token 的计费口径',
   icon: 'quality.metric',
   cells: ['reported', 'absent', 'unverified']
  },
  {
   title: '失败案例',
   text: '公开已知的错误与局限',
   icon: 'quality.risk',
   cells: ['absent', 'reported', 'absent']
  },
  {
   title: '版本复核',
   text: '第三方复现与版本记录',
   icon: 'quality.verification',
   cells: ['unverified', 'absent', 'reported']
  },
  {
   title: 'API 限流',
   text: '商业接口的速率上限',
   cells: ['reported', 'absent', 'na']
  }
 ]
};
