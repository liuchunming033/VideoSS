export const graphExploreDemo = {
  id: 'graph-explore',
  name: '搜索树逐层扩枝与最高分下钻',
  group: '数据与证据',
  desc: '2–6 个带分数的树节点（items 或 scene.nodes，parent 指向父节点下标、id 或 title）：从根开始，每层只扩展当前节点的子节点，比较分数后选择最高分继续，直到叶子。节点状态、边状态与路径面板逐步变化，最终给出选中节点与得分；同分时优先 chosen 标记。',
  duration: 10,
  title: '搜索树每层只走分数最高的那根枝',
  subtitle: '扩展当前节点的子节点 → 比较分数 → 选最高分继续，最终停在得分 0.93 的叶子',
  source: '原创示例 · 模拟带分数的搜索树，非真实检索轨迹',
  items: [
    {id: 'root', title: '问题拆解', value: 0.4, icon: 'agent.planner'},
    {id: 'retrieve', title: '检索证据', value: 0.71, parent: 'root', icon: 'ai.rag'},
    {id: 'answer', title: '直接作答', value: 0.55, parent: 'root', icon: 'ai.prompt'},
    {id: 'verify', title: '交叉验证', value: 0.88, parent: 'retrieve', icon: 'quality.verification'},
    {id: 'cite', title: '单条引用', value: 0.63, parent: 'retrieve', icon: 'knowledge.trust'},
    {id: 'audit', title: '归因复核', value: 0.93, parent: 'verify', icon: 'quality.audit'}
  ]
};
