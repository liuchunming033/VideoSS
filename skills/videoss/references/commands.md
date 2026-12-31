# VideoSS Agent CLI

从仓库根运行 `node scripts/agent.js help` 查看 JSON 命令契约。命令无网络依赖；退出码 0 成功、1 参数或文件错误、2 Spec/渲染校验失败。错误内容为 JSON；validate/review 的报告可能在 stdout，CLI 错误在 stderr。

| 命令 | 例子 |
|---|---|
| info | node scripts/agent.js info |
| search | node scripts/agent.js search --type icon --query 知识 --limit 10 |
| describe | node scripts/agent.js describe --type component --id architecture |
| init | node scripts/agent.js init --template paper --out projects/demo/video-spec.json |
| validate | node scripts/agent.js validate --spec projects/demo/video-spec.json --seconds 60 |
| review | node scripts/agent.js review --spec projects/demo/video-spec.json |
| produce | node scripts/agent.js produce --spec projects/demo/video-spec.json --out outputs/demo |
| poster | node scripts/agent.js poster --spec projects/demo/video-spec.json --out outputs/demo-cover |
| icon | node scripts/agent.js icon --id knowledge.fact --tone insight --size 192 --out outputs/fact.svg |
| frame | node scripts/agent.js frame --spec projects/demo/video-spec.json --time 5 --out outputs/frame.html |

search 支持 component、icon、cover、case；icon 支持 group 过滤。describe 支持 design（无 ID）、其他类型按 ID；cover/case 返回当前完整参考 Spec。init 生成参考草稿，不会自动写用户内容。

produce 需要首场景是带 template 的 cover；完整离线产物拒绝非内嵌图片引用，输入已存在输出目录会报错且不覆盖。posters/ 默认三画幅 SVG；PNG 另用 npm run poster -- spec.json output-folder --png（需求明确且 Inkscape、中文字体可用时）。frame 选择全视频时间轴上原有场景的完成态或过程帧，需要实际浏览器检查。

review.json / validate 的机器报告包含引擎结构检查、时间采样、封面与首帧一致性、时长与错误；manualReview 是 pending。不要把机器报告当作内容、排版、事实、旁白或版权已确认。交付前阅读验收清单。
