# 测试入口

```sh
node --test tests/*.test.mjs studies/letters/checks/*.test.mjs studies/duet/checks/*.test.mjs
```

这些测试只依赖 Node.js 内置模块。[旅途时刻与画中物件](../studies/letters/README.md#复验与录片)和[九景现场演奏](../studies/duet/README.md#复验)各有单测。真实浏览器渲染、播放、交互与回退另见[验证流程](../docs/workflow.md)。

| 关注点 | 测试 |
| --- | --- |
| 画幅选择、灯光、道具依赖、旋转和失败重试 | [places](places.test.mjs) |
| 录音的按需读取、迟到的解码、暂停和两份缓存 | [records](records.test.mjs) |
| 检查本机导入、拒绝损坏文件、导入过程中换曲 | [library](library.test.mjs) |
| 开始与暂停、音频设备中断和重试 | [player](player.test.mjs) |
| 环境音、房间、雷声与音频处理器 | [acoustics](acoustics.test.mjs) · [thunder](thunder.test.mjs) · [worklets](worklets.test.mjs) |
| 混音预设、存档合并、随机序列与和声 | [state](state.test.mjs) · [rng](rng.test.mjs) · [theory](theory.test.mjs) |
| 独立的氛围绘制与合成预设的中英文标签 | [atmosphere](atmosphere.test.mjs) · [i18n](i18n.test.mjs) |
| Chrome 路径、服务范围和导出的文件边界 | [chrome](chrome.test.mjs) · [release](release.test.mjs) |

也可用 `mise run check` 运行文档和单元测试，或用 `mise run test:render` 调用[浏览器音频测试](../tools/render.test.mjs)。
