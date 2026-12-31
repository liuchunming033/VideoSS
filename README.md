# VideoSS · 用一份 Video Spec 制作技术视频

<img src="docs/images/videoss-brand.svg" alt="春和 Studio 和 VideoSS Skill 通过 Video Spec 共用 VideoSS 生产引擎" width="380">

VideoSS（Video Spec System）把封面、分镜和动画写在同一个 JSON 文件里。你可以用春和 Studio 选模板、预览并导出 Spec，再在本地生成 SVG 封面、HTML 动画，或加入旁白和字幕后导出 MP4。

[在线打开春和 Studio](https://studio.liuchunming.cn/studio.html#cover) · [完整示例 Spec](examples/software3.0.json) · [VideoSS Skill](skills/videoss/SKILL.md)

## 快速开始

在浏览器打开工作台，选择封面模板，修改标题和内容，预览后导出 Video Spec。工作台也可以直接导出封面。

本地使用需要 **Node.js 20+**，视觉功能无需安装第三方 npm 包。

```bash
git clone https://github.com/liuchunming033/VideoSS.git
cd VideoSS
npm run dev
```

打开 [本地预览](http://127.0.0.1:4173/)。也可以执行 `npm run build`，在浏览器直接打开 `dist/standalone/index.html` 离线使用工作台。品牌站的静态输出位于 `dist/website/`。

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
npm run video -- produce --spec projects/demo/video-spec.json --provider external-audio --out outputs/demo-audio
```

本地录音无需 API Key。生成后打开 `outputs/demo-audio/preview.html` 检查画面和旁白，并复核导出的 SRT/VTT。没有可靠时间戳的字幕会标记为估算。

### 使用可选的云端配音

默认 `provider=none`，仅生成视觉产物。若选用 Seed TTS 3.0，将 `config/local.example.json` 复制为 `config/local.json` 并填入 `tts.voice`，再在本地 `.env` 或环境变量中配置 `SEED_TTS_API_KEY`。为需配音的场景填写 `narration.text`。

```bash
npm run video -- produce --spec projects/demo/video-spec.json --config config/local.json --provider seed-tts --allow-network --out outputs/demo-tts
```

`--allow-network` 允许向服务发送文稿，可能产生费用。更多配置见 [音视频使用指南](skills/videoss/references/audio-production.md)。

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
请使用 VideoSS Skill，把我提供的素材做成一段约 60 秒的技术解读。先写口播稿和分镜，再选用仓库已有的封面模板、组件和图标，生成并校验 Video Spec。在新的 outputs/ 子目录输出三种画幅的封面、HTML 动画和分镜，最后给我文件路径。
```

[Agent 命令参考](skills/videoss/references/commands.md) · [资产选择指南](skills/videoss/references/asset-selection.md) · [验收清单](skills/videoss/references/review-checklist.md)

## 许可

代码、文档及项目原创的示例与语义图标采用 [MIT 许可证](LICENSE)。品牌与设计参考图见 [资产说明](ASSETS.md)。发布变更见 [发布记录](CHANGELOG.md)。
