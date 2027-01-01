export const indexBuildDemo = {
 id:'index-build',
 name:'倒排索引构建与增量更新',
 group:'数据与证据',
 desc:'逐词扫描 2–5 篇文档，把「词项 → 文档 × 次数」逐行填入倒排表；可追加或替换一篇文档，只高亮并重算受影响的词项。',
 duration:11,
 title:'倒排索引：从文档到词项表',
 subtitle:'逐词扫描建立映射；新增文档只更新受影响的词',
 source:'原创示例 · 模拟邮件集合与词项',
 items:[
  {title:'邮件 A', tokens:['发票','差旅','发票','报销']},
  {title:'邮件 B', tokens:['发票','住宿']},
  {title:'邮件 C', tokens:['差旅','审批']}
 ],
 update:{mode:'append', title:'邮件 D', tokens:['差旅','住宿','补贴']}
};
