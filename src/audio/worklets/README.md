# 环境音 AudioWorklet

[noise-processor.js](noise-processor.js) 通过 `processorOptions.seed` 接收种子，使用 [rng.js](../rng.js) 生成可复现的随机序列。

| 处理器 | 输入与输出 |
| --- | --- |
| `calmscape-noise` | 输出白、粉红、棕色三路噪声，各有两个独立声道。 |
| `calmscape-impulses` | 接收[雨滴与火星事件](../ambience/common.js)，按采样帧激发共振滤波器。滤波状态、衰减和声像跨渲染块延续，输出立体声。 |
| `calmscape-bubbles` | [溪流层](../ambience/stream.js) 通过 `rate`（k-rate，默认 0，范围 0–1000 个/秒）控制立体声气泡。 |

气泡按当前速率逐样累计预期事件数。速率归零后，下一次触发的剩余等待量保持不变，已有气泡自然衰减。尾音结束后，处理器直接返回 `true`，保持静音并等待重新启用。每个气泡在生成时确定相位步长、上扬斜率和逐样衰减系数，起音为 0.6 ms。

在仓库根目录运行 `node --test tests/worklets.test.mjs`。测试提供 Worklet 的注册函数和采样时钟，直接导入实际处理器与随机源，验证启停、播种、双声道包络及重叠脉冲。此测试不测浏览器实时 CPU 占用。
