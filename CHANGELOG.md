# 发布记录

## 未发布

春和 Studio 与 VideoSS 共用仓库和构建流程。品牌站静态产物输出至 Git 忽略的 `dist/website/`。

- 动画组件从 v1.0.0 的 18 类扩展到 53 个：补齐原文聚焦、检索排序、带预算闭环、工程回放与诊断、评测证据、公式与数据、图像变换、引线标注、阈值/旋钮/证据矩阵、梯度边界，以及 `token-merge`、`denoise-steps`、`token-heatmap`、`wake-cycle-timeline` 四个 token 与时间状态组件。
- `bars` 增加 `delta` / `log` 模式；`loop` 支持 `loopControl` 与 `stateFlow`；`test-matrix` 支持 3–5 版回放；Video Spec 顶层可选 `chapterNav`。
- 新增 5 份组件文档与 4 份组合示例，`examples/all-components.json` 扩展到 53 个场景。
- 测试扩展到 147 项，覆盖三主题确定性渲染、组件时序、参数校验与工作台 UI。

## v1.0.0

VideoSS 首个公开版本。

- 使用一份 Video Spec 生成三种画幅的封面、分镜和可播放的离线 HTML 动画。
- 提供春和 Studio 工作台、五类封面模板、18 类动画组件和 72 个原创语义图标。
- 提供 VideoSS Skill 和 Agent CLI，用于检索资产、校验 Spec、预览帧和生成视觉产物。
- 使用可选本地媒体工具链导入录音、同步时间轴、生成字幕并导出 MP4。Seed TTS 3.0 需显式启用。
- 源代码采用 MIT 许可证。品牌和参考素材的使用范围见 [资产说明](ASSETS.md)。
