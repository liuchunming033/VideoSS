# 音频与视频成片流程

从 VideoSS 仓库根执行，不需要另装引擎。视觉制作依然使用 agent CLI；涉及旁白/字幕/MP4 时改用 video CLI。
先运行 npm run video -- doctor，报告 FFmpeg、FFprobe、Chromium 以及 key/voice 配置状态，不访问云服务。没有 Chromium 时仍可准备 HTML、音频和字幕，再在具备环境的机器上 export。

## Provider 选择

- none：默认，纯视觉，不生成真实旁白。
- external-audio：使用用户授权本地录音；在每个需配音场景填 narration.text 和 narration.audio（相对于 Spec 的路径）。可填 narration.cues [{text,start,end}]（本场音频秒数）。
- seed-tts：Seed TTS 3.0 HTTP；在 config/local.json 配置 voice，在本地 .env 或环境变量设置 SEED_TTS_API_KEY。仅在用户允许传输文稿并承担可能费用时，显式传 --allow-network。密钥不写入 Spec、不复制到输出。缓存命中无需联网。异常不许用静音或替代供应商假冒成功。

## 执行：先试听一场，再生成整片

先生成符合 Schema 的 Spec，给需配音的场景增加 narration.text；无旁白场景省略。
参考 examples/narrated-demo.json。不要直接交付演示文本。先选一场有代表性的分镜，最好包含专有词和需要核对节奏的动作。`--scene` 接受场景 ID；省略时取第一场有口播的分镜。如果所选不是封面，样片先静音展示 2 秒原封面以保持主题，然后只配该场。Seed TTS 示例：

```bash
npm run video -- sample --spec projects/video-spec.json --config config/local.json --provider seed-tts --scene scene-001 --out outputs/voice-sample --allow-network
```

给用户播放 `outputs/voice-sample/preview.html`，确认音色、语速、术语读音和音画节奏。**未经用户确认，不进入下一步。** 确认后、且传输与费用授权覆盖整片时：

```bash
npm run video -- produce --spec projects/video-spec.json --config config/local.json --provider seed-tts --approved-sample outputs/voice-sample --out outputs/voiced --allow-network
# 完整有声预览确认后，如需 MP4：
npm run video -- export --project outputs/voiced --out outputs/voiced-mp4
```

- `--approved-sample` 指向**用户已确认**的样片目录，不是程序代替用户确认。CLI 在联网前检查样片及其音频缓存是否仍匹配台词、音色、模型、语言、语速及音量。缓存缺失或内容已变化时停止，不自动重合成已审核的那一场。保留相同配置和缓存，只合成剩余未缓存的口播。全片已缓存时可不加 `--allow-network` 离线生成。
- 本地录音同样先用 `video sample --provider external-audio` 选一场试听；确认后用 `video produce --provider external-audio`。两个命令都不加 `--allow-network` 或 `--approved-sample`。没有授权的旁白来源时先询问；只在用户明确要求/同意纯视觉时用 `none`。
- 样片和整片有声预览均打开 `preview.html`，与同目录 `narration.wav` 一并保存或分享。`video.html` 只供纯画面渲染。新建输出目录，不覆盖。HTML 不需要 MP4 渲染依赖；确需 MP4 再检查 Python Playwright/Chromium 和 FFmpeg，未经授权不安装。适配器亦支持 `scripts/videoss.mjs --root /actual/VideoSS video doctor`。

## 检验
- timeline.json 的 actualAudioSeconds 是解码采样时长，场景时长是按帧量化的生产时长，不再伪造等于原计划时间。
- Seed 字词对齐优先：逐字时间戳先对齐到原稿每个字，字幕按原稿标点断句（保留标点、英文空格，单条约 18 字以内）；对不上的字超过两成时退回按词切分。外音有真实 cues 就使用，否则明确标记 estimated-by-text-weight 并人工校正，不能声称字级精确对齐。
- `items[].cue` 等关键词在有逐字时间戳时决定元素出现时刻；外音没有逐字时间戳时按字数比例估算，并在 timeline 的 `cueMode` 标为 estimated-by-text-weight。
- 有音轨时通过 preview.html 听看，音频为播放主时钟；MP4 仅在文件真实存在、FFprobe 检查通过后宣称已输出。字幕为可选择的软字幕轨。
- 视觉、读音、口播内容与字幕对齐、版权来源需人工/有视觉音频能力的 Agent 核对。review 状态 pending 不可以改成 passed 除非实际确认。
