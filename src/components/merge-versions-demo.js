export const mergeVersionsDemo = {
  id: 'merge-versions', name: '并行修改合并与冲突', group: '工程实践',
  desc: '2–5 项来自同一文件/产物的 base、版本 A、版本 B 并排展示；每项按顺序写入合并列。互补改动取并集自动合并，仅一侧改动自动采用，双方一致直接通过；conflict 为 true 的项保留双方值、高亮冲突并标记 rework 退回重分工。可选 text 作为补充说明，或在不提供 base/a/b 时作为 base 值。',
  duration: 11, title: '两个并行版本，哪些能自动合并，哪些要退回重分工？', subtitle: '同一份 base 上比较 A、B：互补改动取并集，未对齐的默认值高亮并标记 rework',
  source: '原创示例 · 示意配置项与分支修改，像素数值/选项均为演示用，非真实合并结果',
  items: [
    {title: 'render.js · 编码参数', base: 'q=fast', a: 'q=fast · crf=18', b: 'q=fast · audio=aac', text: '双方各加一个选项', icon: 'software.code'},
    {title: 'retry.js · 重试默认值', base: 'retries=2', a: 'retries=3', b: 'retries=5', conflict: true, text: '同一默认值被改成两个版本', icon: 'software.review'},
    {title: 'caption.js · 语言默认值', base: 'lang=zh', a: 'lang=zh-CN', b: 'lang=zh', text: '只有版本 A 改动', icon: 'software.code'},
    {title: 'export.js · 输出格式', base: 'format=mp4', a: 'format=mp4', b: 'format=mp4', text: '双方均未改动', icon: 'software.build'}
  ]
};
