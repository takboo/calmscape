# `src/audio/` — Web Audio 程序化音频引擎

纯 Web Audio API 程序化音乐与环境音合成引擎。核心入口 `createEngine(ctx, { seed, onChord, onThunder })`（位于 `engine.js`）严禁引用 `window` 或 DOM，可运行于任意 `BaseAudioContext`（实时 `AudioContext` 或离线 `OfflineAudioContext`）。

## 音频信号流（Signal Flow）

```text
[EP / Pad / Bass / Drums / Melody]
  ├──► tape (wow/flutter → tanh saturation → shelves/warmth LPF → 35 Hz HPF) ──► musicFader (×15) ─┐
  └──► reverbSend ──► ConvolverNode (程序化 IR) ──► wetGain ───────────────────► musicFader (×15) ─┤
                                                                                                    ├─► masterBus
[Rain / Wind / Ocean / Fire / Stream / Night / Thunder / Noise] (各自 trims 校准)                  │
  └──► ambient 40 Hz 4阶高通 (串联 2×2阶 HPF) ─────────────────────────────────────────────────────┤
[Custom Files] ──► 可按需路由至 ambient / tape.input / musicFader ─────────────────────────────────┘

masterBus ─► glue comp ─► limiter ─► masterVolume ─► transportFade ─► AnalyserNode(fftSize 512) ─► destination
```

## 核心不变量与契约

- **严禁咔嗒/爆音**：所有运行时 `AudioParam` 变更一律通过 `nodes.js` 的 `target(param, value, time, tau)`（内部调用 `setTargetAtTime`）平滑过渡；常用时间常数：音量 `0.08 s`、滤波/调制 `0.15 s`、层开关淡入淡出 `1.2 s`。
- **声源校准与模式补偿**：`engine.js` 在母带动态前施加固定声源校准增益（`trims`：`rain 6.35`、`thunder 20`、`wind 9`、`ocean 7.5`、`fire 8.2`、`stream 7`、`night 32`、`noise 6.8`，音乐总线 `×15`）及模式响度补偿（`modeTrim`：`ambient-focus 1.75`、`piano-night 1.1`、`lofi-chill 1`），保证各场景与模式切换响度平衡。
- **环境音次低频防护**：环境音总线串接两级 `40 Hz`（Q 0.6）高通滤波构成 4 阶高通，消除棕噪声类底噪在 40 Hz 以下造成的“耳压”。
- **离线确定性与可复现性**：
  - 全部随机过程由可播种 PRNG（`rng.js`）派生子种子。
  - 在 `OfflineAudioContext` 下，多路动态瞬态汇合通过 `nodes.js` 的 `route()` / `finishRoutes()` 构造成平衡二叉树两两相加，消除原生多输入浮点求和顺序漂移，使相同 `seed` 的离线渲染逐字节一致。

## 核心文件

- `engine.js` — 组装总线、母带链、音乐与环境音图、自定义音轨路由及调度循环；通过可选只读回调 `onChord(label)` 与 `onThunder({ t0, soundAt, delay, dist, side, peak })`（默认 no-op，仅透传至 `thunder` 层，不改变 PRNG 派生顺序）向外通知和弦与雷暴元数据；暴露 `apply` / `start` / `stop` / `fade` / `hidden` / `offline` / `addFile` / `removeFile` / `bell` 接口。
- `master.js` — 母带链：
  - glue `DynamicsCompressorNode`：threshold `−20 dB`、knee `12`、ratio `2.5`、attack `0.02 s`、release `0.25 s`
  - limiter `DynamicsCompressorNode`：threshold `−3 dB`、knee `0`、ratio `20`、attack `0.002 s`、release `0.1 s`
  - 播放/暂停淡入淡出：`fade(on, seconds = 1.5)`，使用 `tau = seconds / 6` 过渡 `transport` 增益。
- `nodes.js` — 节点构建辅助、`target()` 平滑封装、饱和曲线 `shape()` 与离线确定性汇合 `route()` / `finishRoutes()`。
- `rng.js` — 可播种 PRNG，提供均匀分布、正态近似、区间采样、整数采样、指数间隔与子种子派生。
- `scheduler.js` / `timer-worker.js` — 前瞻调度器：在线模式由 Web Worker 计时，前台窗口 `0.25 s`，页面隐藏时（`visibilitychange`）扩至 `2 s` 防后台节流断音；离线模式调用 `offline(seconds)` 一次预排程全长事件。
- `reverb.js` — 程序化立体声脉冲响应（IR）：预延迟 `18 ms`、衰减时长 `2.8 s`（−60 dB 指数包络），生成过程中低通截止频率随时间从 `6 kHz` 逐步滚降至 `900 Hz`（越往后越暗）。
- `worklets/noise-processor.js` — 注册三个 `AudioWorkletProcessor`：
  - `calmscape-noise`：双声道独立随机流的 white / pink（Paul Kellet 滤波）/ brown（泄漏积分）三路噪声源；
  - `calmscape-impulses`：共振双二阶瞬态脉冲池（供雨滴与壁炉火星复用，避免频繁创建短命节点）；
  - `calmscape-bubbles`：基于 van den Doel (2005) 的 Minnaert 气泡流模型（供溪流层使用）。

## 子域文档

- [music/](music/README.md) — 程序化乐理、小节调度、5 件合成乐器、Tape 磁带着色与音乐模式规格。
- [ambience/](ambience/README.md) — 8 种程序化环境音合成实现与自定义音频无缝循环 / IndexedDB 持久化。
