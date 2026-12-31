# 音频与视频成片流程

从 VideoSS 仓库根执行，不需要另装引擎。视觉制作依然使用 agent CLI；涉及旁白/字幕/MP4 时改用 video CLI。
先运行 npm run video -- doctor，报告 FFmpeg、FFprobe、Chromium 以及 key/voice 配置状态，不访问云服务。没有 Chromium 时仍可准备 HTML、音频和字幕，再在具备环境的机器上 export。

## Provider 选择

- none：默认，纯视觉，不生成真实旁白。
- external-audio：使用用户授权本地录音；在每个需配音场景填 narration.text 和 narration.audio（相对于 Spec 的路径）。可填 narration.cues [{text,start,end}]（本场音频秒数）。
- seed-tts：Seed TTS 3.0 HTTP；在 config/local.json 配置 voice，在本地 .env 或环境变量设置 SEED_TTS_API_KEY。仅在用户允许传输文稿并承担可能费用时，显式传 --allow-network。密钥不写入 Spec、不复制到输出。缓存命中无需联网。异常不许用静音或替代供应商假冒成功。

## 执行

先生成符合 Schema 的 Spec，给需配音的场景增加 narration.text；无旁白场景省略。
参考 examples/narrated-demo.json。不要直接交付演示文本。执行：

```bash
npm run video -- produce --spec projects/video-spec.json --config config/local.json --provider seed-tts --out outputs/voiced --allow-network
npm run video -- export --project outputs/voiced --out outputs/voiced-mp4
```

若用户没有授权云端语音，不加 allow-network 并选择用户提供的外音或 none。已有输出目录不可覆盖。一次性 MP4 需要 produce 加 --mp4，会先检查浏览器。安装可选 Python Playwright/Chromium 和 FFmpeg 必须由用户授权，参考仓库 README。项目技能适配器亦支持 `scripts/videoss.mjs --root /actual/VideoSS video doctor`。

## 检验
- timeline.json 的 actualAudioSeconds 是解码采样时长，场景时长是按帧量化的生产时长，不再伪造等于原计划时间。
- Seed 字词对齐优先；外音有真实 cues 就使用，否则明确标记 estimated-by-text-weight 并人工校正，不能声称字级精确对齐。
- 有音轨时通过 preview.html 听看，音频为播放主时钟；MP4 仅在文件真实存在、FFprobe 检查通过后宣称已输出。字幕为可选择的软字幕轨。
- 视觉、读音、口播内容与字幕对齐、版权来源需人工/有视觉音频能力的 Agent 核对。review 状态 pending 不可以改成 passed 除非实际确认。
