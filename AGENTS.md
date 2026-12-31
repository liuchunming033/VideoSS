# Video Assets — Coding Agent 工程约束

## 工作流
1. 先读取 README、schemas/video-spec.schema.json、dist/library/component-catalog.json。
2. 将口播稿转为 Composition Spec；不要先写重复 HTML。每一场景只表达一个要点。
3. 选择注册组件、真实内容和来源；分镜时序依据旁白时间戳。所有数据可追溯，不把 demo 数值当成事实。
4. 只在现有组件无法表达需求时扩展组件。新增资产必须明确参数约束、适用范围、示例和测试。
5. 调用 validateComposition 与 compileComposition 检查时序，再执行 npm run build 和 npm test。
6. 播放检查每个场景首、中、尾；长文本、包裹、对齐、视觉、证据与旁白匹配。未经视觉检查不得声称完成视觉验收。
7. 导出 HTML 或交给外部视频渲染适配器；实际配音/MP4 需另行合成。

## 工程规则
- 只有 src/components/ 内的组件决定内容布局；所有颜色使用主题 Token。
- 样式前缀 va-；不可污染宿主页面。
- 渲染必须为确定性纯时间函数，不能依赖随机数、Date.now()、setTimeout 或 DOM 查询。
- 使用 esc() 转义内容，校验所有数值、路径与数组。不要拼入任意脚本。
- 无外部 npm 依赖；不擅自新增第三方服务或网络请求。
- 不隐去示例数据标注。真实论文素材只用拥有权利的资产。
- 修改后 npm run build、npm test；若修改全部示例，再 npm run render -- examples/all-components.json dist/library/all-components.html。
- 不把 HTML 预览器声称为已验证的 HyperFrames / Remotion 原生适配，不将占位证据声称为真实研究。

## 统一封面约束
- 内容统一写入一个 Video Spec，首场景使用 cover + template，poster 只存视觉呈现参数。
- 生产用 renderPoster 与 renderScene 共享渲染器；须确保 16:9 海报内容等于视频第 0 帧。
- 新封面静态持有，动态演绎放在后续场景；三种画幅独立布局。
- 原始设计工作台是视觉试验工具，不会自动修改 Video Spec。

## 视觉一致性
- 默认 theme=editorial，封面与正文通过 src/themes/editorial.js 共用色彩 Token；不要每个场景单独指定风格。
- 栏目、品牌、配色以首场景为准；标题有衬线、正文无衬线，保持留白、细线及技术图形。
- 保留必要的内容标签、引用及字幕，不增加装饰性编号或播放计时。

## 技术语义视觉资产约束
- 使用 dist/library/visual-catalog.json 或 searchIcons 检索已有图标，确定语义匹配后将唯一 ID 写入 items[].icon。
- 不要在 Video Spec 中插入原始 SVG/HTML；选择已注册 ID，避免装饰性冗余图标。
- 遇到缺失语义，扩展 src/visuals/catalog.js/JSON Schema，更新资产目录，运行 build/test 并检查 SVG 小尺寸效果。
- 新建图标沿用 64×64 坐标、墨色/主题中间色/金色，四个系列配色共用相同几何。

## 统一视觉资产中心
- `dist/standalone/index.html` 为离线入口，只通过 `npm run build` 或 `npm run build:studio` 生成，不手工维护 dist 产物。
- `src/studio/registry.js` 登记工作台的封面、案例源文件；组件与图标读取现有注册表，不另建重复资产。
- `src/studio/design.js` 共享主题和动画预设；规范调整同步检查渲染器与工作台，避免两套规则。
- Agent 可先读取 `dist/library/studio-manifest.json`、`dist/library/design-tokens.json`、组件和图标目录，再选择模板、组件和资产 ID。
- 新资产与案例需经 Spec 校验、注册、构建和测试；保留原独立工作台的兼容访问。
- 工作台是离线管理与预览界面，不直接写回工程文件。模拟 DOM 测试不等于浏览器视觉验收。


## 单一源码与交付边界
- `src/` 是唯一引擎，`examples/` 是案例 Spec 真源；不要复制成第二套 engine 或将生成 HTML 反写入源码。
- 主题站源在 `apps/website/`，展示内容选择、品牌、域名等配置读取 config.json。新增模板/案例通过 src/studio/registry.js 登记；首页预览从当前渲染器输出，不维护第二份封面成品。
- `npm run build` 同时生成 dist/library、dist/standalone、dist/website。网站只部署 dist/website，发布时运行 npm test 和 npm run package。
- dist/ 与 releases/ 均为可丢弃构建产物，禁止手改；不提交到 Git。docs/images/legacy-posters 是历史 PNG 快照，不是构建输入。
- GitHub Actions 默认验证和上传产物。只有用户在仓库显式启用生产部署并配置凭据，才允许自动发布。不要在源码、日志或前端配置里写入凭据。
- 修改后检查资产索引路径、模板 SVG、案例源与网站产物字节一致；不能将自动化模拟测试冒充真实浏览器视觉验收。


## Agent Skill
- 技术视频、封面、分镜、资产查询、Spec 及审查请求先读取 skills/videoss/SKILL.md；这是唯一技能源码。项目内可选安装的副本不纳入 Git，不要手动维护多份。
- 优先使用 `npm run agent -- info/search/describe/init/validate/review/produce/poster/icon/frame`，查看 help 获得准确参数。CLI 不依赖已生成目录而查询当前源码。
- 每个用户项目在 projects/ 中保存内容和 Spec，在 outputs/ 中创建新的交付目录；不要为个人视频擅自修改公共组件或案例。
- produce 要求带模板的首屏封面、有效 Spec 和离线图片；失败不得产出伪造的成功报告。校验通过不代表视觉或事实验收。
- 项目技能是业务流程说明与工具适配器，不复制引擎。原有 agent CLI 只做视觉，不把视觉产物宣称为 MP4 或配音。video CLI 的报告须明确真实验收状态。


## 媒体链路
- 请求配音、字幕或 MP4 时读取 skills/videoss/references/audio-production.md，以 video CLI 执行。不得把音频 Key 写进 Spec、配置 JSON、网站、日志或发布包。
- 默认 none；Seed TTS 3.0 仅在用户显式授权传输文本与费用时使用 --allow-network。缓存命中无须联网；不以其他 TTS 或静音假冒真实合成。
- 外部录音需要用户授权的本地音频。时长由实际解码 PCM 生成，字幕无可靠时间戳必须标注 estimated，人工复核。没有 Chromium 则只交付准备产物，不伪造 MP4。
- MP4 经 FFmpeg probe 验证；合成测试夹具不能当成实际 HTML 渲染或云端配音验收。
