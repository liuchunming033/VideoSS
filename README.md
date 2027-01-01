# VideoSS · 用一份 Video Spec 制作技术视频

<img src="docs/images/videoss-brand.svg" alt="春和 Studio 和 VideoSS Skill 通过 Video Spec 共用 VideoSS 生产引擎" width="380">

VideoSS（Video Spec System）把封面、分镜和动画写在同一个 JSON 文件里。你可以用春和 Studio 选模板、预览并导出 Spec，再在本地生成 SVG 封面、HTML 动画，或加入旁白和字幕后导出 MP4。当前资产库包含 5 套封面模板、82 个注册动画组件、72 个原创语义图标和 3 套视频主题。

[在线打开春和 Studio](https://studio.liuchunming.cn/studio.html#cover) · [完整示例 Spec](examples/software3.0.json) · [全组件示例 Spec](examples/all-components.json) · [VideoSS Skill](skills/videoss/SKILL.md)

## 快速开始

在浏览器打开工作台，选择封面模板，修改标题和内容，预览后导出 Video Spec。工作台也可以直接导出封面。

本地使用需要 **Node.js 20+**，视觉功能无需安装第三方 npm 包。

```bash
git clone https://github.com/liuchunming033/VideoSS.git
cd VideoSS
npm run dev
```

打开 [本地预览](http://127.0.0.1:4173/)。也可以执行 `npm run build`，在浏览器直接打开 `dist/standalone/index.html` 离线使用工作台。品牌站的静态输出位于 `dist/website/`。

## 组件库与动效文档

82 个动画组件都登记在 `src/components/registry.js`，并带有 JSON Schema 参数约束、可运行示例和确定性渲染测试。按讲解关系选择组件，再查对应文档：

| 分组 | 数量 | 代表组件 |
| --- | --- | --- |
| 叙事 | 4 | `cover`、`hook`、`agenda`、`document-journey` |
| 概念与结构 | 15 | `cards`、`flow`、`architecture`、`loop`、`architecture-focus`、`token-merge`、`wake-cycle-timeline` |
| 工程实践 | 19 | `panel-replay`、`code-results`、`diagnostic-table`、`rollback-compare`、`holdout-reveal` |
| 数据与证据 | 41 | `metric`、`bars`、`chart`、`data-funnel`、`equation-steps`、`denoise-steps`、`token-heatmap`、`prefix-cache`、`observation-masking`、`retrieval-hop`、`index-build`、`quota-rebalance`、`veto-gate`、`bootstrap-ci`、`weight-inspect`、`trajectory-filter` |
| 总结 | 3 | `table`、`takeaway`、`recap-wall` |

动效文档：

- [原文、排序与循环](docs/explainer-motion.md)：`text-spotlight`、`retrieval-ranking`、带预算的 `loop`。
- [架构、修复与内容保留](docs/deep-dive-motion.md)：`architecture-focus`、多版本 `test-matrix`、`content-retention`。
- [工程解说组件](docs/engineering-motion.md)：`panel-replay`、`code-results`、`context-timeline`、`rollback-compare`、`test-matrix`、`diagnostic-table`。
- [评测与证据组件](docs/evaluation-motion.md)：`document-journey`、`branching-runs`、`evidence-trace`、`coverage-zoom`、`run-metrics`、`trend-lines`、`mapping-fan-in`、`judge-calibration`、`score-wiring`、`holdout-reveal`、`recap-wall`、`layer-pipeline`、`score-heatmap`。
- [公式、数据、图像与 token 动效](docs/visual-storytelling-motion.md)：`equation-steps`、`data-funnel`、`frame-transform`、`deadline-race`、`duplicate-fold`、`annotated-figure`、`threshold-range`、`parameter-dials`、`evidence-gap-matrix`、`backprop-span`、`token-merge`、`denoise-steps`、`token-heatmap`、`wake-cycle-timeline`。
- [检索与上下文动效](docs/retrieval-context-motion.md)：`prefix-cache`、`observation-masking`、`retrieval-hop`、`index-build`。
- [注意力与嵌入空间动效](docs/attention-embedding-motion.md)：`causal-attention`、`embedding-space`。
- [组件库扩展动效](docs/library-expansion-motion.md)：第二批 5 个 P1、16 个 P2 新组件与 23 个可选扩展层，全部已接入；含 `extension` 用法与预览命令。
- [组件库评审清单（已落地）](docs/component-backlog.md)：25 个新组件、23 项扩展与 9 个配方全部完成（结构化版本见 [component-backlog.json](docs/component-backlog.json)）。
- [组合用法示范](docs/combination-recipes.md)：9 个不新增组件的组合配方，全部有可运行示例。

本轮扩展预览见 [examples/library-expansion.json](examples/library-expansion.json)（25 个新组件 + 23 个扩展 + 9 个配方）。执行 `npm run render -- examples/library-expansion.json dist/library/library-expansion.html` 与 `node scripts/build-expansion-preview.js` 后，打开 `dist/library/library-expansion-preview.html` 可从左侧跳转到任一场景。

组合案例见 [engineering-motion.json](examples/engineering-motion.json)、[evaluation-motion.json](examples/evaluation-motion.json)、[visual-storytelling-motion.json](examples/visual-storytelling-motion.json)、[visual-storytelling-p2.json](examples/visual-storytelling-p2.json) 与包含全部 82 个场景的 [all-components.json](examples/all-components.json)。构建后可直接打开 `dist/library/all-components.html` 连续播放。工作台与 CLI 另有按 ID 查询的章节：

```bash
npm run agent -- info
npm run agent -- describe --type component --id token-heatmap
npm run agent -- search --type component --query "去噪"
```

## 制作封面和 HTML 动画

从工作台导出的 Spec 开始，或者复制 [Software 3.0 示例](examples/software3.0.json)。首场景使用 `cover` 和一个封面模板，后续场景填写各自的内容、时长和组件。可以在工作台查询组件、案例和图标，再按 [Video Spec Schema](schemas/video-spec.schema.json) 编辑 JSON。

```bash
mkdir -p projects/demo
cp examples/software3.0.json projects/demo/video-spec.json

# 修改 Spec 后运行
npm run agent -- validate --spec projects/demo/video-spec.json
npm run render -- projects/demo/video-spec.json outputs/demo/video.html
npm run poster -- projects/demo/video-spec.json outputs/demo/posters
```

在浏览器打开 `outputs/demo/video.html` 播放。封面命令按 Spec 里的画幅清单导出 SVG。需要 PNG 时，安装 Inkscape CLI，并在封面命令末尾加 `--png`。

如果还需要 HTML 分镜和校验报告，可以用下面一条命令生成整套视觉产物。每次指定一个新输出目录。

```bash
npm run agent -- produce --spec projects/demo/video-spec.json --out outputs/demo-visual
```

## 加入旁白、字幕与 MP4

### 使用自己的录音

安装 FFmpeg 和 FFprobe。参考 [带旁白的 Spec 示例](examples/narrated-demo.json)，在每个需要旁白的场景填写 `narration.text`。使用已录好的音频时，填写 `narration.audio`，路径相对于 Spec 文件。例如，把 `intro.wav` 放在 `video-spec.json` 同级目录。

```json
{"narration": {"text": "这里写这一幕的口播。", "audio": "intro.wav"}}
```

```bash
npm run video -- sample --spec projects/demo/video-spec.json --provider external-audio --out outputs/demo-sample
# 试听样片的 preview.html，确认后：
npm run video -- produce --spec projects/demo/video-spec.json --provider external-audio --out outputs/demo-audio
```

本地录音无需 API Key。生成后打开 `outputs/demo-audio/preview.html` 检查画面和旁白，并复核导出的 SRT/VTT。没有可靠时间戳的字幕会标记为估算。Seed TTS 的逐字时间戳会先对齐到原稿每个字，字幕按原稿标点断句（保留标点与英文空格）；在 `items[].cue` 写口播关键词，元素就在这个词开口时出现。`review.json` 的 `staticMotion` 报告超过 4 秒没有新画面的时长。

### 使用可选的云端配音

引擎默认 `provider=none`（不联网）。带口播的完整预览建议先试听一场，再生成剩余配音。若选用 Seed TTS 3.0，将 `config/local.example.json` 复制为 `config/local.json` 并填入已获授权的 `tts.voice`，再在本地 `.env` 或环境变量中配置 `SEED_TTS_API_KEY`。为需配音的场景填写 `narration.text`。

```bash
npm run video -- sample --spec projects/demo/video-spec.json --config config/local.json --provider seed-tts --allow-network --out outputs/demo-tts-sample
# 打开样片的 preview.html，确认音色、读音和节奏后：
npm run video -- produce --spec projects/demo/video-spec.json --config config/local.json --provider seed-tts --allow-network --approved-sample outputs/demo-tts-sample --out outputs/demo-tts
```

`--allow-network` 允许向服务发送文稿，可能产生费用，需用户授权。样片只合成一场（可用 `--scene 场景ID` 指定）；整片联网需要已确认且与当前配置匹配的样片，直接复用该样片的缓存。整片交付打开 `outputs/demo-tts/preview.html` 听看，字幕可在导出前复核。见 [音视频使用指南](skills/videoss/references/audio-production.md)。

### 导出 MP4

MP4 导出还需要 Python 3、Playwright 和 Chromium。安装后用 `doctor` 检查环境。

```bash
python3 -m pip install -r requirements-video.txt
python3 -m playwright install chromium
npm run video -- doctor
npm run video -- export --project outputs/demo-audio --out outputs/demo-mp4
```

`--project` 指向上一步生成的目录。若使用云端配音，改为 `outputs/demo-tts`。导出阶段会复用已有音频。

## 用 Coding Agent 制作

### 1. 安装 VideoSS Skill

把这句话发给你的 Coding Agent。

```text
安装这个 Skill：https://github.com/liuchunming033/VideoSS/tree/main/skills/videoss
```

### 2. 用 Skill 制作视频

Skill 就绪后，把文章、讲稿或其他素材和下面这段 Prompt 一起发给 Agent。

```text
请使用 VideoSS Skill，把我提供的素材做成一段约 60 秒的技术解读。先确认口播稿、分镜和配音来源。给我一段带实际画面的有声 HTML 样片，等我确认音色、读音和节奏后，再用已确认的旁白生成整片有声 HTML、字幕、分镜和三种画幅的封面。先确认整片预览，再导出 MP4。
```

[Agent 命令参考](skills/videoss/references/commands.md) · [资产选择指南](skills/videoss/references/asset-selection.md) · [验收清单](skills/videoss/references/review-checklist.md)

## 目录与开发

| 路径 | 作用 |
| --- | --- |
| `src/components/` | 动画组件与示例（注册表 `registry.js`） |
| `src/core/` | Spec 校验、时间上下文、渲染与导出 |
| `src/studio/`、`apps/website/` | 春和 Studio 与品牌站 |
| `schemas/` | Video Spec JSON Schema |
| `examples/` | 组合案例与全组件示例 |
| `docs/` | 组件文档与视觉说明 |
| `skills/videoss/` | Agent Skill 与参考手册 |
| `scripts/` | 构建、render、video、agent CLI |
| `tests/` | `node --test` 测试 |

常用命令：

```bash
npm run build              # 生成 dist/library、dist/standalone、dist/website
npm test                   # 构建并运行全部测试（当前 201 项）
npm run render -- examples/all-components.json dist/library/all-components.html
```

`dist/`、`releases/` 与 `outputs/` 为构建产物或本地工作目录，已被 Git 忽略；请不要手改构建产物。

## 许可

代码、文档及项目原创的示例与语义图标采用 [MIT 许可证](LICENSE)。品牌与设计参考图见 [资产说明](ASSETS.md)。发布变更见 [发布记录](CHANGELOG.md)。
