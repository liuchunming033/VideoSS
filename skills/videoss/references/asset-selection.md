# 资产选择

## 封面模板

| 意图 | 模板 ID |
|---|---|
| 课程与系列化知识 | course |
| 核心技术概念、定义 | concept |
| 论文、报告、白皮书 | paper |
| 趋势分析、行业洞察 | insight |
| 工程过程、解决方案 | engineering |

实际条目数量与配置通过 describe 读取，并遵守引擎校验。先展示原稿中最重要的概念，不强行增加装饰性图标。

## 动画组件

按表达关系选而非按流行样式选：概念集合 cards、对照 compare、步骤 flow、循环 loop、系统关系 architecture、层级 tree、映射 mapping、数值 metric/bars/chart、表格 table、代码 code、工具轨迹 trace、证据 paper、开头 hook、总结 takeaway。每次从 catalog 确认可用 ID、项目数和具体参数；禁止自定义不存在的字段。

## 语义资产

用 search --type icon 检索单个清晰概念；中文词搜不到时用英文关键词、同义词或组别再搜。返回的是词法检索，不是语义模型的保证。选择语义匹配的唯一 ID，写入 items[].icon；无合适项可以留空，不强行造图标。图标颜色随 editorial 主题或 cover tone 自动适配。

## 视觉规范

读取 describe --type design 返回的当前 Token；默认保持纸色、衬线标题、统一图标、较少文字。不要每页重新指定主题，不用系统 emoji 替代已注册图标。选择已有配色。实际浏览器检查小字号、对比度、文字长度与图形关系。
