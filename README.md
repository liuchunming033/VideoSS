# VideoSS · 全流程视频生产引擎

**VideoSS — Video Spec System（视频规范驱动生产系统）**

**一次内容策划，一份 Video Spec，同时生产封面与视频。**

春和 Studio 是基于 VideoSS 构建的可视化创作工作台；VideoSS Skill 面向 Coding Agent；两者共享 Video Spec、视觉资产库和生产引擎。品牌配置维护于 `apps/website/config.json`。

面向技术博主、课程创作者和 Coding Agent 的独立、参数化、可复用视觉资产库，适用于 AI 技术概念、论文及白皮书、行业趋势、工程实践等内容的可视化解读。资产库包含 18 类动画场景和五类封面模板，封面与视频首帧共享渲染接口。

使用 Node.js 20+ 运行 `npm run dev`，然后打开终端显示的本地地址。也可以运行 `npm run build`，直接打开 `dist/standalone/index.html` 使用离线工作台。首个公开版本的内容见 [发布记录](CHANGELOG.md)。

## 音频驱动的视频生产

媒体流程支持 Seed TTS 3.0、外部录音、字幕、音频驱动时间轴及可选 MP4 输出。默认 provider=none、不进行网络请求、不需要 API Key。`npm run agent -- produce` 生成无配音的视觉产物；完整媒体流程用 `npm run video`。

### 快速开始

1. Node.js 20+。原有视觉模式无第三方 npm 依赖。配音及媒体模式需系统安装 FFmpeg/FFprobe。
2. 如需 MP4，安装 Python 3 和可选浏览器捕获依赖（由使用者自行授权执行）：

   ```bash
   python3 -m pip install -r requirements-video.txt
   python3 -m playwright install chromium
   npm run video -- doctor
   ```

   也可在本地配置指定 `video.browserExecutable`、Python、FFmpeg、FFprobe 路径。浏览器使用本地中文字体，建议安装适合 CJK 的字体。doctor 实际尝试启动 Chromium，不调用云端。

3. Seed TTS 用户将 `config/local.example.json` 复制为 `config/local.json`，填写账号有权使用的 **Seed TTS 3.0 音色 ID**；将 `.env.example` 复制为 `.env`，填入自己的 `SEED_TTS_API_KEY`。环境变量优先于 .env。不要提交 key 或本地配置，不在网站前端读取 key。

   本适配器依据火山引擎 [Seed TTS 3.0 HTTP 流式 API](https://docs.volcengine.com/docs/doubao-voice/seed-tts-3-0-http-streaming) 设计，采用 3.0 音色、固定官方 HTTPS 地址、JSONL 事件解析、MP3 片段拼接和可选字词对齐。**不混用 2.0 音色或接口。** 真实调用需用户账号、网络及授权。默认语种 auto；实际测试发现北京区域不接受 zh-CN，故避免设置未获支持的显式语种。

4. 在 Video Spec 每个需配音的 scene 添加：

   ```json
   {"narration":{"text":"这里填写该场景的口播。"}}
   ```

   外部录音模式另填 `audio`（相对 Spec 的本地路径）及可选 `cues`（相对音频的秒数，元素 text/start/end）。无口播场景省略 narration。

### 命令

```bash
# 查看环境，不访问云端
npm run video -- doctor

# 纯视觉离线模式（无需密钥）
npm run video -- produce --spec examples/narrated-demo.json --provider none --out outputs/visual

# Seed TTS 3.0（显式授权传输脚本，可能产生费用）
npm run video -- produce --spec examples/narrated-demo.json --config config/local.json --allow-network --out outputs/voiced

# 外部用户录音：在 Spec 各需配音的场景设置 narration.audio
npm run video -- produce --spec projects/my-video.json --provider external-audio --out outputs/recorded

# 在已经准备好的产物上导出 MP4，不再调用 TTS
npm run video -- export --project outputs/voiced --out outputs/voiced-mp4
```

produce 可加 `--mp4` 一次性生成视频；会先验证 FFmpeg/Chromium 环境，再进行可能产生费用的云合成。无 key/无浏览器可先准备产物（不加 --mp4），随后 export。缓存命中不需要联网；缓存损坏需移除指定条目，程序不会悄悄替换。任何输出目录已存在均拒绝覆盖。

### 生产逻辑与交付边界

- 云音频缓存依据模型/音色/速度/音量/文本哈希，保存在本地 .videoss-cache/，不存 key；用户应谨慎保管并可按需删除，缓存可能含声音及字幕内容。
- 音频归一化到 48kHz 单声道 PCM，依据实际采样长度和可配置尾部静音按帧量化时长。无旁白的场景保持计划时长，统一对齐累计音频采样点。每场景最长 60 秒，单任务最多 15 分钟；超限拆分，不截断音频。
- Seed 词级对齐或外部自带 cues 优先；缺少时间戳则按文字权重估算，明确标注 estimated-by-text-weight。没有 ASR/强制对齐服务，估算字幕必须复核。
- 输出包括 `video-spec.json`、`timeline.json`、`video.html`（纯画面）、`storyboard.html`（分镜）、三画幅 SVG 封面、`narration.wav`（有音轨时）、`preview.html`（音频主时钟，以浏览器音频 controls 播放）、SRT/VTT、manifest、review。MP4 为可选 H.264/AAC/mov_text 字幕轨（非烧录字幕）。
- export 检查准备产物摘要，重新从 Spec 生成 HTML，用 Playwright逐帧捕获实际浏览器画面，FFmpeg 合成 MP4 并验证流和视频时长。真实视觉、音质及关键词发音必须人工/视觉 Agent 检查。
- 本次 Seed 协议通过模拟 JSONL 测试，并使用用户授权的密钥完成四段真实云端配音（云舟 3.0，约 21.53 秒，返回 provider-timestamps 字词时间戳）。密钥不随代码或产物发布。当前执行环境缺 Chromium 二进制：未验证真实 HTML 逐帧捕获。FFmpeg 的本地外音/时间轴以及 H264/AAC/mov_text 封装使用合成静音和画面测试夹具验证，不是生产视频。没有伪造带配音的成片。

## VideoSS Skill（面向 Coding Agent）

项目内的正式 Agent Skill 位于 [skills/videoss/SKILL.md](skills/videoss/SKILL.md)，使用同一个 VideoSS 引擎、组件、图标、模板及规范，不包含第二套资产。

| 入口 | 使用者 | 能力 |
|---|---|---|
| 春和 Studio 网站 | 创作者 | 查询、编辑、演示、预览资产 |
| VideoSS Skill | Codex / Claude Code 等 | 内容策划、资产检索、生成 Spec、机器校验、统一渲染 |
| VideoSS CLI / JS API | 自动化脚本和 Agent | 按注册表确定性执行 |

### 如何启用

解压完整工程并从仓库根启动 Coding Agent。可直接要求它读取 AGENTS.md 和 skills/videoss/SKILL.md，无需安装个人技能。可选执行下列一个命令，在本仓库生成相应的轻量技能副本（不影响全局或个人技能设置，不重复复制引擎）：

```bash
npm run skill:install -- codex
# 或
npm run skill:install -- claude
```

CLI 要求 Node.js 20+，不依赖第三方 npm 包。若宿主未自动加载项目技能，明确指向 SKILL.md 使用即可。本次未在实际 Codex/Claude Code 客户端验证自动发现。已有生成副本时安装命令拒绝覆盖；先审查差异、显式移除旧副本后重新生成。任何更新只编辑 skills/videoss/ 真源。

示例提示：**使用 VideoSS Skill，将我的白皮书章节制作成 60 秒技术解读视频，选择已有组件和图标，生成 Video Spec、三画幅封面、可播放动画和分镜，并执行校验。**

### Agent CLI（可组合命令）

```bash
npm run agent -- info
npm run agent -- search --type icon --query 知识治理
npm run agent -- describe --type component --id architecture
npm run agent -- init --template paper --out projects/demo/video-spec.json
# Agent 阅读原始材料并编辑项目 Spec，不能直接交付模板中的样例内容。
npm run agent -- validate --spec projects/demo/video-spec.json
npm run agent -- produce --spec projects/demo/video-spec.json --out outputs/demo
```

30 秒原创样例的端到端实操（无需修改原始素材即可验证命令）：

```bash
npm run agent -- produce --spec skills/videoss/assets/video-spec.json --out outputs/skill-demo --seconds 30
```

produce 自动生成 `video-spec.json`、`video.html`、`storyboard.html`、`posters/cover-{3x4,9x16,16x9}.svg`、`review.json`、`review-checklist.md` 与含 SHA-256 校验值的 `manifest.json`。已有输出目录拒绝覆盖；每次用新的目录。时长校验参数可选。详细指令见 `skills/videoss/references/commands.md`。

Agent 的**内容策划、图标语义选择、事实核对和视觉验收仍由 Agent/人完成**；CLI 负责确定性引擎验证、时间点渲染采样、首帧一致性检查和生成。机器报告的 visualReview 默认为 pending。完整离线生产拒绝外部/相对图片引用，需要用户提供可嵌入的素材。配音、字幕和 MP4 使用 `npm run video`。

`npm run package` 新增第四个 ZIP：轻量 skill 包，仅供项目分发，必须与完整 VideoSS 工程配合，不是独立视频引擎。

## 一套代码，多种交付

VideoSS 引擎、春和 Studio 网站和离线工作台共用一个仓库。所有封面、组件、语义图标、主题、案例均从 `src/` 和 `examples/` 注册生成。主题站首页展示的 SVG 封面与工作台使用同一渲染器；原始设计成品 PNG 保留为参考，不作为当前生产画面的事实源。

| 输出 | 入口 | 用途 |
|---|---|---|
| 春和 Studio 网站 | [dist/website/index.html](dist/website/index.html) | 展示品牌、资产与五合一工作台，可直接部署 |
| 独立工作台 | [dist/standalone/index.html](dist/standalone/index.html) | 自包含离线 HTML |
| 资产库 | [dist/library/studio-manifest.json](dist/library/studio-manifest.json) | 机器可读目录、全部图标、三画幅 SVG、案例播放器和分镜 |

线上工作台由 Cloudflare Worker 托管。[春和 Studio](https://studio.liuchunming.cn/)

主站作品频道的接入文件位于 `integration/`。构建网站时生成的 `dist/website/work-card.json` 会同步注册表中的资产数量。

### 统一命令

要求 Node.js 20+，无需 npm 安装。PNG 输出另需 Inkscape 与中文字体；默认构建只输出 SVG 封面，历史 PNG 参考保留在 docs/images 中。

| 命令 | 功能 |
|---|---|
| `npm run dev` | 完整构建后启动静态网站，访问 http://127.0.0.1:4173/ |
| `npm run build` | 统一生成三个 dist 目录 |
| `npm run build:library` | 仅重建资产库；manifest 的独立入口需另构建 studio |
| `npm run build:studio` | 单独重建自包含的离线工作台 |
| `npm run build:website` | 重建相依资产和工作台，再生成网站 |
| `npm test` | 先构建，再运行全量测试 |
| `npm run package` | 先构建、验证，再在 releases/ 生成资产库、离线工作台、静态网站和 Skill 四个 ZIP |
| `npm run render -- examples/my-video.json dist/my-video.html` | 渲染单个视频 |
| `npm run poster -- examples/my-video.json dist/my-posters [--png]` | 导出封面 |

### 统一管理入口

| 工作台 | 核心能力 | 快捷入口 |
|---|---|---|
| 封面创作 | 五类模板、三种画幅、编辑、导出 | [封面创作](dist/website/studio.html#cover) |
| 基础动画组件库 | 18 类组件、时间轴与 JSON 示例 | [动画组件](dist/website/studio.html#components) |
| 语义资产库 | 72 个技术语义图标、四套配色 | [语义资产](dist/website/studio.html#assets) |
| 视觉规范 | 色彩、字体、版式和动画规范 | [视觉规范](dist/website/studio.html#guide) |
| 视频案例库 | 4 个真实可运行的工程示例 | [视频案例](dist/website/studio.html#cases) |

工作台可导出 Spec，但不会直接写回源文件。Agent 先查询 [资产索引](dist/library/studio-manifest.json)、[设计规范](dist/library/design-tokens.json)、[组件目录](dist/library/component-catalog.json) 和 [图标目录](dist/library/visual-catalog.json)，再按 Video Spec 生产。

### 增量生产与自动部署

1. 修改 `src/`：资产几何、模板、组件或渲染规范；必要时同步 Schema。
2. 修改 `examples/` 与 `src/studio/registry.js`：登记封面、案例；首页展示选择维护在 `apps/website/config.json`。
3. 运行 `npm test && npm run package`；网站内容、SVG、资产目录与案例由构建同步生成，不手工编辑 dist。
4. 托管平台可以直接部署 `dist/website/`，或者使用仓库的 CI 流程。
5. GitHub Actions 默认验证 PR/main 并上传 ZIP 和网站产物；生产部署默认关闭。若使用 Cloudflare Pages，先创建项目、在仓库配置 secret `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`，配置 variable `CLOUDFLARE_PROJECT_NAME` 并在确认后设 `ENABLE_PAGES_DEPLOY=true`。此步骤尚未在真实远端运行验证。
6. 托管平台添加指定子域名并按平台提示配置 DNS/HTTPS；确认网页可访问后再将 `integration/work-card.json` 合并入个人网站「作品」栏目。

## 技术语义视觉资产库（Semantic Visual Asset Library）

新增 **72 个原创 Pictogram × 4 套主题配色**，用于技术概念、流程、卡片、数据、架构和封面。所有图标使用同一 64×64 SVG 坐标系，可独立导出、在组件中使用并随组件进入动画；不使用系统 Emoji，不依赖在线图标服务，不引用第三方图标。18 类场景均支持条目级 icon，新版封面节点也接受 icon，未指定时保持原有图标缺省行为。

![72 个技术语义图标资产全览](docs/images/semantic-visual-atlas.png)

### 资产分类

| 分类 | 命名空间 | 数量 |
|---|---|---:|
| AI 基础 | ai.* | 9 |
| Agent 工程 | agent.* | 9 |
| 软件工程 | software.* | 9 |
| 知识治理 | knowledge.* | 9 |
| 质量评测 | quality.* | 9 |
| 基础设施 | infra.* | 9 |
| 通用关系 | relation.* | 9 |
| 战略与运营 | strategy.* | 9 |

### 快速预览与挑选

- [技术语义图标工作台](dist/library/visual-studio.html)：中文及英文关键词搜索、分类过滤、4 套配色切换、预览、复制图标 ID / Video Spec 片段、下载 SVG。
- [知识治理动画示例](dist/library/semantic-visuals.html)：43 秒，五个场景，展示封面、六类知识卡片、架构、流程、结论中的图标复用。
- [知识治理分镜](dist/library/semantic-visuals-storyboard.html)：使用同一实际渲染器生成五个完成态画面。
- [机器可读图标目录](dist/library/visual-catalog.json)：唯一 ID、分类、名称、关键词、类型、坐标系、来源。
- 独立 SVG 文件：dist/library/icons/research、engineering、quality、insight，共 288 个文件。

### 统一 Video Spec

图标不是独立分镜，也不维护额外 Icon Spec。直接在现有场景条目中增加 icon 字段：

```json
{
  "component": "cards",
  "title": "六种知识，六种用法",
  "duration": 12,
  "items": [
    {"title":"事实","text":"API、架构、数据模型","icon":"knowledge.fact"},
    {"title":"规范","text":"编码规则、质量门禁","icon":"knowledge.rule"},
    {"title":"流程","text":"开发与发布","icon":"knowledge.procedure"},
    {"title":"决策","text":"ADR 与方案取舍","icon":"knowledge.decision"},
    {"title":"经验","text":"复盘教训","icon":"knowledge.experience"},
    {"title":"技能","text":"可执行工程方法","icon":"knowledge.skill"}
  ]
}
```

图标 ID 必须存在于目录中；任意 SVG、HTML 或未知 ID 不可从 Spec 注入。图标和条目一起按现有时间轴入场，暂不提供独立图标关键帧。正文颜色读取主题 Token，封面使用同一 SVG 几何及封面色系。首帧仍由统一封面 SVG 输出。

### Agent 选择与工程 API

```js
import { searchIcons, renderIcon, visualAssets } from './src/index.js';

const candidates = searchIcons('质量门禁', {group: 'quality'});
const id = candidates[0]?.id; // quality.gate
if (id) {
  const svg = renderIcon(id, {tone: 'insight', size: 192});
  // 可写入文件或用于自定义可视化
}
```

工作流程：内容策划 → 提取技术语义 → 关键词检索候选 → 选择并写入 icon → 编译校验 → 统一渲染。当前为确定性的词法搜索，不是嵌入模型或自动生成插画；AI Agent 可以根据内容自主选择合适的候选项。无合适匹配则保留无图标的条目，或新增经过审核的 SVG 资产。不要为了装饰而强制为每个条目添加图标。

扩展：在 src/visuals/catalog.js 增加唯一 ID、中英文语义标签、几何绘制函数；同步 JSON Schema 枚举，执行 build/test 并检查实际比例和小尺寸识别度。图标类型为原创 Pictogram，动态技术示意图继续复用已有 18 类 Scene Library。

## 封面同源视觉系统（默认）

正文沿用封面视觉，而非另外设计一套视频风格。共享色彩、字体、栏目、品牌和页边规则；技术图形使用低饱和单色底板、浅色结构节点、金色重点与清晰的留白。移除默认装饰性序号和帧内播放计时，保留明确指定的标签与必要的来源、字幕。

- 同源 Token：`src/themes/editorial.js`，封面和正文共用暖白纸色、墨色、四色系列配色。
- 若 `theme: "editorial"`，编译器读取第一场景的 `poster.tone`（未填写则按封面模板默认值），同时继承栏目、品牌和页脚信息；无需逐场景指定配色。
- research（绿）、engineering（蓝）、quality（紫红）、insight（暖棕）自动贯穿全片。
- 标题统一采用衬线字体，正文、节点和来源采用简洁无衬线字体；左侧竖线与上下细线沿用封面排版。
- 原有 clean / night 主题保留为主动选择的兼容模式，不自动继承封面。
- [39 秒播放示例](dist/library/software3.0.html) · [五帧静态分镜对照](dist/library/software3.0-storyboard.html)。

## 资产库体系

![视觉资产库体系](docs/images/asset-system.svg)

| 资产层 | 组成 | 作用 |
|---|---|---|
| 内容规格 | Video Spec / JSON Schema | 单一事实源，定义主题、场景、内容、时长、证据 |
| 场景资产 | 18 类场景组件 | 参数化表达概念、架构、流程、代码、数据与观点 |
| 封面资产 | 5 类 editorial cover 模板 | 按内容类型选择主视觉和封面结构 |
| 视觉基础 | 3 套视频主题、4 套封面配色、布局 | 维持系列风格，支持多画幅 |
| 动画基础 | 6 个确定性动画预设 | 把内容分段、分元素逐步呈现 |
| 渲染引擎 | 校验器、时间轴、SVG/HTML | 复用组件、按帧渲染、离线播放和静态导出 |
| 工程保障 | 示例、目录、测试、Agent 工程约束 | 降低重复实现，支持维护与扩展 |

## 五类封面模板

使用 Software 3.0 内容制作的五张完整原始设计成品（3:4），实际 PNG 已收入仓库。点击图片可查看原始大图。[封面编辑工作台](dist/library/cover-studio.html) 可在浏览器离线打开；五类模板均有可执行的 Video Spec。

<table>
<tr>
<td width="50%" valign="top"><strong>01 · 系列课程</strong> ｜ <code>course</code><br><a href="docs/images/covers/Software3.0封面_01_系列课程.png"><img src="docs/images/covers/Software3.0封面_01_系列课程.png" width="340" alt="系列课程封面成品"></a><br>系列知识体系、章节式讲解，固定课题名与系列识别。<br><a href="examples/covers/course.json">示例 Spec</a> · <a href="dist/library/posters/course-3x4.svg">统一渲染器输出</a></td>
<td width="50%" valign="top"><strong>02 · 技术概念</strong> ｜ <code>concept</code><br><a href="docs/images/covers/Software3.0封面_02_技术概念.png"><img src="docs/images/covers/Software3.0封面_02_技术概念.png" width="340" alt="技术概念封面成品"></a><br>聚焦一个概念，主标题配合核心机制或关系图。<br><a href="examples/covers/concept.json">示例 Spec</a> · <a href="dist/library/posters/concept-3x4.svg">统一渲染器输出</a></td>
</tr>
<tr>
<td valign="top"><strong>03 · 论文及白皮书解读</strong> ｜ <code>paper</code><br><a href="docs/images/covers/Software3.0封面_03_白皮书解读.png"><img src="docs/images/covers/Software3.0封面_03_白皮书解读.png" width="340" alt="白皮书解读封面成品"></a><br>突出原始研究、作者或资料名称，强调研究框架及可信来源。<br><a href="examples/covers/paper.json">示例 Spec</a> · <a href="dist/library/posters/paper-3x4.svg">统一渲染器输出</a></td>
<td valign="top"><strong>04 · 行业研究（本主题推荐）</strong> ｜ <code>insight</code><br><a href="docs/images/covers/Software3.0封面_04_行业研究.png"><img src="docs/images/covers/Software3.0封面_04_行业研究.png" width="340" alt="行业研究封面成品"></a><br>表达趋势、变化和战略判断，适合未来两年规划及产业演进。<br><a href="examples/covers/insight.json">示例 Spec</a> · <a href="dist/library/posters/insight-3x4.svg">统一渲染器输出</a></td>
</tr>
<tr>
<td valign="top"><strong>05 · 工程实战</strong> ｜ <code>engineering</code><br><a href="docs/images/covers/Software3.0封面_05_工程实战.png"><img src="docs/images/covers/Software3.0封面_05_工程实战.png" width="340" alt="工程实战封面成品"></a><br>突出工程问题、落地路径、工作流与闭环。<br><a href="examples/covers/engineering.json">示例 Spec</a> · <a href="dist/library/posters/engineering-3x4.svg">统一渲染器输出</a></td>
<td valign="middle"><strong>如何选择模板？</strong><br>讲一个体系 → 系列课程<br>解释一个名词 → 技术概念<br>解读一份原始资料 → 论文白皮书<br>表达趋势与判断 → 行业研究<br>解决一个工程问题 → 工程实战</td>
</tr>
</table>

对于《Software 3.0 未来两年技术白皮书》的一条宏观解读，推荐 **行业研究**：主线是软件生产方式重构与自主软件交付，而不是单一技术机制。若拆成多期内容，则适合采用系列课程作为固定栏目模板；正式白皮书专题采用论文及白皮书模板。

### 封面的设计规则

- 系列标签、核心标题、技术图形、关键词、品牌标识组成统一视觉语言，减少冗余装饰。
- 五类模板使用不同图形语义（流程、网络、分层、趋势路径、闭环），不只是更换颜色。
- 独立替换标题、关键词、图形节点和配色，无需复制页面。
- 封面配色：research（研究绿）、engineering（工程蓝）、quality（质量紫红）、insight（趋势棕）。
- 三种画幅：3:4（1080×1440）、9:16（1080×1920）、16:9（1920×1080）；按画幅重新排版而非裁剪。

**两类成品的区别：** 上面五张 PNG 为原始设计工作台的已制作示例，保留完整视觉设计；统一 SVG 渲染器实现五类封面的参数化结构，不保证与原始设计稿逐像素一致。下图是新渲染器实际生成的横版封面，也是统一示例视频的第一帧。

![统一渲染器实际输出：行业研究](docs/images/legacy-posters/insight-16x9.png)

## 封面与视频生产流程

![统一视频生产流程](docs/images/unified-workflow.svg)

之前封面和视频分别维护 Cover Spec 和 Video Spec，容易重复策划或发生标题、关键词及图形不一致。统一后，**封面就是视频的第一个场景，不再维护第二份内容规格**。

1. 输入资料：文章、白皮书、论文、课程或工程案例。
2. 内容策划：提炼一个核心观点，确定受众、口播结构和分镜。
3. 生成 Video Spec：第一场景选择 cover + template，poster 仅存视觉呈现参数；后续场景选择动画组件。
4. 校验与编排：检查组件参数、时间、证据来源及标题。
5. 输出两种形态：renderPoster() 生成海报，compileComposition() 生成可以按帧寻址的视频画面。
6. 视觉验收：检查不同画幅、视频首中尾帧、旁白与画面的同步，再交给外部视频合成工具。

### 第一帧如何复用

```text
Video Spec
 ├─ scenes[0] : cover + template + poster
 │     ├─ renderPoster(3:4 / 9:16 / 16:9) → SVG / PNG
 │     └─ renderScene(0) → 同一 16:9 SVG，静态持有
 ├─ scenes[1] : hook
 ├─ scenes[2] : architecture
 ├─ scenes[3] : flow
 └─ scenes[4] : takeaway
```

首场景不播放入场动画，保证第 0 帧已经完整显示封面；封面静态停留后再进入后续动态场景。16:9 封面与首帧使用相同 SVG 内容，在 960×540 视频母版中等比缩放。竖版共享内容和图形语义，布局根据画幅重排。

### 统一 Video Spec 示例

以下是 [39 秒 Software 3.0 示例](examples/software3.0.json) 的首场景与简化正文：

```json
{
  "schemaVersion": "1.0",
  "title": "Software 3.0 · 行业研究",
  "theme": "editorial",
  "fps": 30,
  "scenes": [
    {
      "id": "scene-000",
      "component": "cover",
      "template": "insight",
      "title": "软件生产方式\n正在重构",
      "duration": 4,
      "items": [
        {"title": "2026 基线"},
        {"title": "2027 重构"},
        {"title": "2028 自主"}
      ],
      "poster": {
        "tone": "insight",
        "series": "行业研究",
        "brand": "AI 工程笔记",
        "lead": "Software 3.0 · 2027—2028",
        "keywords": ["自主交付", "产线重构", "黑灯工厂"],
        "footer": "2027—2028",
        "aspectRatios": ["3:4", "9:16", "16:9"]
      }
    },
    {
      "id": "scene-001",
      "component": "hook",
      "title": "从 AI 辅助研发走向自主软件交付",
      "duration": 8,
      "items": [
        {"title": "过去", "text": "人工串联工程活动"},
        {"title": "未来", "text": "Agent Team 执行，确定性流程控制与验证"}
      ]
    }
  ]
}
```

`poster` 仅是首场景的视觉参数，不是独立 Cover Spec。其他字段与视频场景共用，旧版无 template 的动态封面仍可运行。新封面中 concept、engineering 要求 4 个节点，另外三类支持 2–4 个节点，标题为一至两行。

## 动画资产目录

18 类均有独立参数化渲染模块及默认示例，可打开 [动画组件交互预览](dist/library/catalog.html) 或读取 [机器可读目录](dist/library/component-catalog.json)。

| 分类 | 组件 ID | 用途 |
|---|---|---|
| 叙事 | cover / hook / agenda / takeaway | 封面、开场观点、目录、总结 |
| 知识 | cards / compare / mapping / tree | 概念、前后对照、关系、目录树 |
| 系统 | architecture / flow / loop | 系统架构、串行流程、闭环 |
| 工程 | code / trace | 代码讲解、工具调用轨迹 |
| 数据 | metric / bars / chart / table | 指标数字、横条图、柱状图、对照表 |
| 证据 | paper | 论文信息、引用及图示 |

视频主题：editorial（封面同源编辑出版）、clean（清爽）、night（深色）。动画预设：fade-up、fade-in、slide-left、scale-in、wipe、none。数字和图表另外使用确定性进度函数。动画只依赖输入时间，不依赖随机数或自驱动计时器。

## 工程目录

```text
VideoSS/
├── README.md
├── AGENTS.md
├── package.json
├── .github/workflows/ci.yml       # CI 验证、构建、可选部署
├── src/                         # 唯一资产引擎
│   ├── studio/                  # 五合一工作台及封面、案例注册
│   ├── components/              # 18 类动画组件、五类封面
│   ├── visuals/                 # 原创图标、检索与渲染
│   ├── animations/              # 动画预设
│   ├── themes/                  # 共用视觉 Token
│   ├── layouts/                 # 布局
│   └── core/                    # 校验、时间轴、渲染、首帧海报
├── apps/website/                # 品牌首页、文档、样式、配置
├── skills/videoss/              # 项目 Agent Skill、参考、模板、适配器
├── projects/                    # 用户生产项目（运行时创建、Git 忽略）
├── outputs/                     # 用户生产成果（运行时创建、Git 忽略）
├── config/                      # 默认及本地配置模板
├── requirements-video.txt       # 可选浏览器依赖
├── schemas/                     # Video Spec Schema
├── examples/                    # 封面、视频案例源
├── docs/images/                 # 资产体系、流程图、五封面原始 PNG
├── scripts/                     # 构建、打包、预览、导出
├── tests/                       # 引擎、网站、联动、交互测试
├── integration/                 # 主站作品卡片接入
├── releases/                    # npm run package 生成 ZIP（Git 忽略）
└── dist/                        # 构建产物（Git 忽略）
    ├── library/                 # 可移植索引、SVG、案例、Schema、Spec
    ├── standalone/index.html    # 自包含工作台
    └── website/                 # 直接部署
        ├── index.html
        ├── studio.html
        ├── docs.html
        ├── assets/
        └── catalog/
```

## 使用流程

### A. 即开即用，无需安装

解压后首先双击 `dist/website/index.html` 浏览主题网站，或双击 `dist/standalone/index.html` 离线使用五合一工作台。以下独立 HTML 保留作为兼容入口：

- `dist/library/cover-studio.html`：五类设计方案对比及独立编辑、导出。
- `dist/library/catalog.html`：18 个场景组件、主题、时间轴、JSON 编辑。
- `dist/library/software3.0.html`：39 秒封面首帧与正文统一示例。
- `dist/library/agent-engineering.html`：49 秒原版示例。
- `dist/library/all-components.html`：18 类场景全集。

封面创作工作台是交互式视觉试验工具，其编辑可导出 Spec，但不会自动写回工程中的 Video Spec 源文件；正式生产使用下述统一 JSON 和渲染命令。

### B. 创建自己的视频

要求 Node.js 20+，无需第三方 npm 依赖。PNG 输出另需 Inkscape CLI 和中文字体（SVG 不要求 Inkscape）。

```bash
npm run build
npm test
npm run dev
# 访问 http://127.0.0.1:4173/
# 复制模板并按内容修改
cp examples/software3.0.json examples/my-video.json
# 导出离线可播放 HTML
npm run render -- examples/my-video.json dist/my-video.html
# 从第一场景导出 SVG 海报
npm run poster -- examples/my-video.json dist/my-posters
# 可选：同时导出 PNG
npm run poster -- examples/my-video.json dist/my-posters --png
```

生产流程：阅读资料 → 生成口播及分镜 → 选择模板 → 修改统一 JSON → 校验、出海报和视频 → 对照口播验收。不要单独维护两套标题与图形。

### C. 作为代码资产调用

```js
import fs from 'node:fs';
import { renderPoster, compileComposition, validateComposition } from './src/index.js';

const spec = JSON.parse(fs.readFileSync('examples/software3.0.json', 'utf8'));
const errors = validateComposition(spec);
if (errors.length) throw new Error(errors.join('\n'));
const poster = renderPoster(spec, {ratio: '16:9'});
fs.writeFileSync('cover.svg', poster.svg);

const video = compileComposition(spec);
console.log(video.duration, video.fps); // 39, 30
const frame0 = video.renderFrame(0);
console.log(frame0.html.includes(poster.svg)); // true
const frame = video.renderAt(8); // 8 秒的确定性场景 HTML
```

场景 duration 为 2–60 秒；可使用 items[i].enterAt 或 animations 设置入场时间。动画覆盖优先于条目设置，超界时间会报错。详见 [规格 Schema](schemas/video-spec.schema.json) 及 [组件目录](dist/library/component-catalog.json)。

### D. 使用 Coding Agent 生产

将内容资料及仓库交给 Agent，先读 README、AGENTS.md、Schema、组件目录，再生成结构化 JSON。提示词示例：

> 根据输入资料生成一份 Video Spec。选择最适合的五类封面模板之一作为第一场景，复用封面主标题和图形。正文每场景只表达一个要点，优先复用已有场景资产。不要另写 Cover Spec 或重复 HTML。真实数据标注来源；运行校验、构建和测试，输出三种比例封面及视频预览。

## 扩展、验收与边界

新增场景：实现 render(spec, ctx)，更新 registry、Schema、示例与测试；新增封面变体时优先复用 SVG 布局和主题 Token。避免复制整页代码。

离线播放器公开 window.VideoAssets.seek(seconds)、seekFrame(frame)、pause()、duration、fps；URL 加 ?capture=1 隐藏播放控件。外部渲染器可逐帧捕获 960×540 HTML 画面，再用视频合成工具加入旁白、字幕和音轨。当前版本没有原生 HyperFrames / Remotion 插件，原有 HTML 播放器不直接生成 MP4；本地 video CLI 提供可选媒体编排与导出，未实现跨场景混合转场。原始封面截图与新 SVG 渲染的设计细节不同；中文字体和长文案需视觉验收。

自动化测试检查 18 个场景、全部主题和运动预设、5 类封面三比例、转义、字段及时序、静态持有、首帧复用、离线脚本等。自动化测试覆盖统一入口注册表、HTTP 服务、模拟 DOM 操作、跨层资源一致性、干净构建及 Skill 的资产查询、真实产物生成、错误处理、命令适配和项目级安装；当前环境未完成真实浏览器逐帧视觉回归。正式发布前应实际打开生成的 HTML，并检查不同设备及画幅下的文本、图形和时间对齐。

## 许可

VideoSS 源代码、文档及项目原创的示例与语义图标采用 [MIT 许可证](LICENSE)。春和 Studio 品牌标识和设计参考图的使用范围见 [资产说明](ASSETS.md)。
