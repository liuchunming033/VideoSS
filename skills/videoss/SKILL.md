---
name: videoss
description: 使用 VideoSS 资产库制作技术解读封面、分镜、HTML 动画及 Video Spec。适用于将文章、课件、论文、技术白皮书或口播稿转成技术视频，查找封面模板、动画组件、语义 SVG 图标，输出指定场景、配置 Seed TTS、导入本地配音、生成字幕与 MP4 或检查作品是否符合统一视觉规范。Use for VideoSS technical explainers, storyboards, narration, subtitles, audio-driven timing, HTML animation and optional MP4 export; do not use for unrelated video editing.
---

# VideoSS 技术视觉生产

在同一份 VideoSS 源码上工作，**先策划内容和 Spec，再渲染；优先查找和组合既有资产**。带口播的完整视频预览走「一段有声样片 → 用户确认 → 整片有声预览」，不要等到导出 MP4 才补配音。引擎默认不联网；云端合成需明确授权。

## 定位工程

从当前工作目录找到 VideoSS 仓库根（package.json 的 name 为 @local/videoss，且包含 src/index.js）。在根目录执行下文命令；Node.js 20+，无需安装第三方依赖。
如果技能从其他目录加载，使用本技能的 `scripts/videoss.mjs --root /实际/VideoSS目录 <command>`，它只转发到仓库 CLI；不要下载第二套引擎，也不要猜测路径。找不到仓库时要求用户提供或解压仓库。
先阅读工程 AGENTS.md；执行：

```bash
npm run agent -- info
```

所有 CLI 结果为 JSON（npm 本身可能打印命令前缀）。需要纯 JSON 时用 `node scripts/agent.js ...`。命令失败先查看错误并修正，不要绕过验证。

## 选择工作模式

| 请求 | 执行方式 |
|---|---|
| 完整技术解读或带口播的新版预览 | 先确认分镜和配音来源，再试听一场；确认音色、读音和节奏后生成整片有声 HTML、字幕、分镜、Video Spec 和验收报告 |
| 仅看画面或明确不要配音 | 用 agent CLI 生成纯视觉 HTML，交付时明确标注未配音 |
| 仅封面 | 选择 cover，编辑首场景，调用 poster；无需编排正文 |
| 仅分镜策划 | 产出分镜及经校验的 Spec，不强制渲染 |
| 查询视觉资产 | search / describe；只返回与内容匹配的已注册 ID |
| 局部视觉检查 | frame；使用原有 Spec 指定时间点，不重建布局 |
| 视觉审查 | review + 真实浏览器或实际画面检查；不能仅凭 JSON 报告签字 |
| 完整配音与 MP4 | 阅读 [音视频生产](references/audio-production.md)，使用 video CLI；凭据及网络授权必须由用户提供 |

## 生产流程

1. **理解内容。** 读用户提供的材料，明确受众、目标、关键结论与来源。仅在必要信息缺失时询问。没有明确时长时可建议 45–60 秒，标明这是规划值；正文基于事实，不捏造指标、原文或引文。
2. **规划分镜。** 每个场景一个核心观点，先输出口播稿和逐场分镜；读取 [分镜参考](references/production-workflow.md)，使用 [分镜模板](assets/storyboard.md)。逐场填写「计划使用的动画组件名称」及对应注册 `组件 ID`（例如「流程节点 / `flow`」），名称和 ID 从当前组件目录确认，不自行编造；把口播和分镜表一起交用户确认顺序、组件和重点。口播有真实时间戳时遵循实际时间，不要伪造配音同步。
3. **检索与选择。** 先查看 [资产选择指南](references/asset-selection.md)，使用下列命令查询真实资产及可接受条目范围；不要臆造 ID。
   ```bash
   npm run agent -- search --type component --query "架构"
   npm run agent -- search --type icon --query "知识"
   npm run agent -- describe --type cover --id paper
   npm run agent -- describe --type design
   ```
4. **写 Video Spec。** 阅读实际 schema 和检索返回的 example。初稿可用 [完整示例](assets/video-spec.json) 或 `npm run agent -- init --template paper --out projects/my-video/video-spec.json`。init 复制的是注册模板参考内容，必须改写成用户真实内容。默认采用 editorial；首场景 cover + template，poster.aspectRatios 三画幅，图标使用 items[].icon。不要在 Spec 内写自定义 HTML/SVG。
5. **校验。** 用 `npm run agent -- validate --spec projects/my-video/video-spec.json --seconds 60`（仅在时长目标确定时加 seconds）。修正所有错误。此为引擎校验和特定渲染约束，不代表事实准确或视觉已验收。
6. **生产。** 带口播的预览按下节走有声流程，样片交付后停下来等确认。只有明确仅看画面、项目本来没有旁白，或用户同意先看静音稿时，才用下面的纯视觉命令：
   ```bash
   npm run agent -- produce --spec projects/my-video/video-spec.json --out outputs/my-video --seconds 60
   ```
   查看 manifest.json、review.json、storyboard.html、video.html 和 posters/。已有目录不要自动覆盖；另建版本目录。封面模式用 poster 命令；局部画面用 frame 命令。具体 CLI 见 [命令参考](references/commands.md)。
7. **验收。** 使用真实浏览器播放并逐场检查，看实际输出而非仅看结构；根据 [验收清单](references/review-checklist.md) 核查。无法视觉验收时明确标记待验收。向用户交付实际生成的文件、资产来源、时长及明确的限制。有项目专用定制效果时，按下节在交付中附「入库候选」清单。只有真正生成 MP4 后才能宣称交付 MP4。需要配音、字幕时使用下文的媒体流程。

## 项目专用效果与入库候选

- 优先复用或重新组合现有注册组件。只有现有组件确实无法表达某篇稿子的核心看点时，才按用户授权为该视频做项目专用实现；不要为了单个项目直接改动公共 `src/components/`、组件注册表、Schema、组件目录或全站组件数量。
- 定制效果放在该项目的专属文件或构建脚本中，保持确定性纯时间渲染、主题 Token、内容转义、离线资源与必要的浏览器检查；不要把它伪装成已验收的公共组件。
- 项目目录维护 `promotion-candidates.md`（格式见 [入库候选记录模板](assets/promotion-candidates.md)）。没有定制效果时记录「无」；交付前填写每个候选的名称、项目内位置、解决的问题、可复用场景、与现有组件的关系、建议通用参数、依赖和验证证据，状态区分「仅项目专用」「建议入库」「待用户确认」「已入库」。
- 最终交付回复必须附「入库候选」摘要；没有定制效果就明确写「无」。只提出建议并说明理由，不自动升格为公共组件。用户明确确认后，才把它改造成带参数约束、示例、文档和测试的公共组件，并保留项目出处。

## 配音、字幕和 MP4

- 将口播写入每个需要配音的场景 `narration.text`。如用户提供录音，使用 `narration.audio` 指向相对 Spec 文件的本地音频，可附相对秒数 cues；不需要配音的场景省略 narration。
- 先读取 [音视频生产](references/audio-production.md)，运行 `npm run video -- doctor`。已有授权的本地录音就用它，否则向用户确认配音来源；Seed TTS 需已授权的 `voice_id` 和明确同意发送文稿、接受可能的费用。缺配置时直接说明，不静默降级为无声、不更换服务、不代装依赖。Chromium 只影响 MP4 导出，不阻止生成有声 HTML。
- **先试听一场。** 用 `npm run video -- sample ... --scene 场景ID` 选择一场有代表性的真实分镜（可省略场景 ID，默认第一场有口播的场景），交付生成的 `preview.html`。云端样片只发送这一场口播；检查音色、术语读音、语速、字幕和画面节奏，然后停下来等用户明确确认。样片完成、打开或未经回应均不算确认。
- **确认后再补齐。** 用 `npm run video -- produce ...` 输出完整 `preview.html`；Seed TTS 联网整片须同时传 `--approved-sample 样片目录` 与 `--allow-network`，复用已确认样段的缓存，只合成未缓存的文本。修改样段台词、音色或合成参数时，重新试听并获得确认。用户只授权样片时，确认样片不自动扩大付费/传输范围。
- 有声 preview 以 `preview.html` 为交付入口，保持同目录音频可用；`video.html` 是纯画面渲染中间文件。整片预览确认后，如需 MP4，用 `video export` 复用已有音轨和字幕，不再请求云端配音。
- 实际音频时长驱动正文时间轴，字幕优先使用服务端字词时间戳；缺时间戳时标注 estimated，不伪称精确对齐。配音与视觉都必须听看验收。

## 资产与代码边界

- 用户视频项目放在 projects/（策划、来源、Spec）和 outputs/（交付产物）；不得把一次性内容直接写入公共组件或修改历史示例。
- 只有现有组件无法表达核心内容时，才提出新增资产方案；项目内定制按上节留在项目中，用户确认入库后才更新唯一 src/、schema、registry（若涉及模板或案例）和测试，执行 npm test。禁止构建第二套资产或手改 dist/。
- 仅使用用户提供或权利明确的素材。完整离线生产要求栅格图片嵌入 data URL，不读取或下载远程素材。
- 不部署网站、不访问外部服务、不安装额外依赖，除非用户另行授权；Seed TTS 例外必须有显式 allow-network。只交付实际生成和验证的格式，不声称完成音视频或视觉验收。
