# `src/audio/` — Web Audio 程序化音频引擎

纯 Web Audio API 程序化音乐与环境音合成引擎。核心入口 `createEngine(ctx, { seed, onChord, onThunder, onSpatialUnavailable })`（位于 `engine.js`）严禁引用 `window` 或 DOM，可运行于任意 `BaseAudioContext`（实时 `AudioContext` 或离线 `OfflineAudioContext`）。

## 音频信号流（Signal Flow）

```text
[EP / Pad / Bass / Drums / Melody]
  ├─► liveTape ─────────────────────────────────────┐
  └─► reverbSend → ConvolverNode (IR) → wetGain ───┴─► liveFader   ─┐
[Recording] → per-file trim → recordTape or direct ───► recordFader ─┴─► ×15 → room.music → masterBus

[8 built-in layers] ─► smoothed gain (on × layer × ambience × headroom × trim)
  ├─► Rain / Stream / Fire sparks → room.weather → stereo or HRTF → ambient
  ├─► Thunder / Wind / Ocean / Night → room.weather → stereo + optional 3D reflections → ambient
  ├─► Flame bed → stereo pan (0, or −0.24 in 3D) → ambient
  └─► Noise → ambient
[Custom ambience] ─► own volume → ambient
[Object cues] ─► ambience × strength → object pan → ambient
ambient ─► 2 × 40 Hz HPF → masterBus

masterBus ─► glue comp ─► limiter ─► masterVolume ─► transportFade ─► AnalyserNode(fftSize 512) ─► destination
```

## 八景与播放控制

[播放器](../player.js)持有播放相位和音频设备。调用 `createPlayer(mix, {onState, onSpatialUnavailable, onThunder}, {createEngine})` 后，首次 `play()` 或 `toggle()` 才打开设备。可注入异步建图函数，取回引擎后立即应用最新混音并启动。界面可在收到 `playing` 后独立解码歌曲，用 `addFile(id, buffer)` 接入。引擎不下载素材，也不写存档。

- `play()`、`pause()` 可重复调用，`toggle()` 切换目标。暂停先淡出 1.5 秒再挂起设备。期间仍可调整混音，`player.apply()` 只在播放中生效。下次播放先应用最新参数，再打开输出。设备中断对外报告 `paused`，设备恢复或页面重新可见时尝试继续。系统搁置自动恢复时，仍可按播放键唤醒设备。主动暂停会取消自动恢复。
- `engine.apply(mix)` 接收完整预设。传入运行时的 `mix.coast = {id, opening, wind, touch}` 时，[acoustics.js](acoustics.js) 调整玻璃透声、音乐高频、立体声宽度和两道短反射，[sounds.js](sounds.js) 给出五处内陆场景的图层与物件声。省略 `coast` 时沿用原预设，离线求和树不插入物件支路。
- `engine.cue(kind, strength = 1)` 返回本次是否发声。暂停、淡出、隐藏、主音量或环境音量为零、物件不属于当前地点以及冷却期内均返回 `false`。换景、静音和隐藏会收掉物件尾音。物件声使用独立的派生种子，汽笛和海声共用窗扇开度。
- `music.customId` 唯一指定录音，条目的 `on` 控制开关，`trim` 是该录音的线性校准增益。换景保留同一 ID 时，音源从原位置继续。未选中的带校准录音不会被当作环境文件播放。清空 ID 后由 `music.mode` 选择演奏或关闭。内置录音、校准值和房间参数均由调用方在运行时提供。录音与演奏各走一条磁带着色链。`modeTrim` 只补偿演奏音量，换音源时旧曲沿用原来的校准和音色淡出。

| 地点 ID | 传入的图层预设 | 影响声音的手势与可用 cue |
| --- | --- | --- |
| `home` | `ocean-night` | `opening` 控制窗扇，`slide`、`shut`、`lamp`、`horn` |
| `tide` | `ocean-night` | 固定玻璃，擦雾不改变海声 |
| `summer` | `ocean-night` | 敞廊，`bell`、`paper`、`cloth` |
| `maple` | `rain-desk` | `tea` |
| `stream` | `forest-stream` | `drop` |
| `snow` | `fire-cabin` | `touch` 控制火势，`stoke` |
| `still` | `deep-focus` | `sand`，由界面决定何时选曲 |
| `alley` | `classic-lofi` | `touch` 控制竹帘，`slats` |

## 核心不变量与契约

- 为**避免咔嗒和爆音**，运行时调整 `AudioParam` 必须通过 `nodes.js` 的 `target(param, value, time, tau)` 调用 `setTargetAtTime`。音量、滤波或调制、层开关的常用时间常数分别为 `0.08 s`、`0.15 s`、`1.2 s`。切换环绕时直达声与 HRTF 发送交叉淡化，淡入比淡出快，保留尾音。
- **环境总音量**与分层音量分别换算成增益再相乘，即 `level(layer.volume) × level(ambience)`，不改写分层参数。纯噪声受总量控制但绕过环绕。音乐和导入音频绕过环境总音量、叠层补偿与环绕。
- **每条内置支路只平滑一次有效增益**。关闭时目标为零，开启时将两级音量乘以叠层补偿和声源校准。开关切换或仅叠层补偿变化用 `1.2 s`，已开启层的音量与环境总量调整用 `0.08 s`。目标不变时保留原过渡。关闭或音量归零时沿用此前的音色淡出，避免下个场景的强度、距离等参数把尾音放大。
- **静音时预调音色**。淡出经过 7 个时间常数后，旧增益残余低于原值的 0.1%。此时恢复音量，音色参数先按 `2 ms` 时间常数平滑收敛，避免短暂听到旧音色。推子本身仍沿用原过渡，快速往返时仍在淡出的声音保持正常响应。
- **叠层平衡**按已开启的持续层数计算，含纯噪声，不含远雷。每层音量达到 36% 时计为一层，低于 36% 时按相对功率 `(level(volume) / level(0.36))²` 折算。壁炉的两条支路只计一层。设折算后的层数为 `n`，所有内置层共用增益系数 `1 / sqrt(1 + 0.34 × max(0, n − 1))`，随层开关平滑过渡。
- **恢复旧存档**时，`state.js` 的 `restoreMix()` 为缺少 `ambience` 的混音补入 `1`（单位增益），保留已存的音乐和分层音量。`spatial` 默认关闭。切换内置或已保存场景时沿用当前环绕偏好，环境总音量随场景切换。
- **声源校准与模式补偿**：`engine.js` 在母带动态前施加固定声源校准增益（`trims`：`rain 6.35`、`thunder 20`、`wind 9`、`ocean 7.5`、`fire 8.2`、`stream 7`、`night 32`、`noise 6.8`，音乐总线 `×15`）及模式响度补偿（`modeTrim`：`ambient-focus 1.75`、`piano-night 1.1`、`lofi-chill 1`），保证各场景与模式切换响度平衡。
- **环境音次低频防护**：环境音总线串接两级 `40 Hz`（Q 0.6）高通滤波构成 4 阶高通，消除棕噪声类底噪在 40 Hz 以下造成的“耳压”。
- **离线确定性与可复现性**：
  - 全部随机过程由可播种 PRNG（`rng.js`）派生子种子。
  - 在 `OfflineAudioContext` 下，多路动态瞬态汇合通过 `nodes.js` 的 `route()` / `finishRoutes()` 构造成平衡二叉树两两相加，消除原生多输入浮点求和顺序漂移，使相同 `seed` 的离线渲染逐字节一致。
  - 渲染前先 `apply(mix)`，再 `offline(seconds)`。在暂停渲染时，首次开启环绕、重开雷声、加入录音或触发物件声会经 `finishRoutes(ctx)` 接入新增支路，新增事件只排到原定渲染终点。

## 核心文件

- `engine.js` — 组装总线、母带链、音乐与环境音图、自定义音轨路由及调度循环。通过可选只读回调 `onChord(label)` 与 `onThunder({ t0, soundAt, delay, dist, side, peak })` 向外通知和弦与雷暴元数据。暴露 `apply` / `start` / `stop` / `fade` / `hidden` / `offline` / `addFile` / `removeFile` / `cue` / `analyser` / `bell` 接口。
- `spatial.js` — 仅在开启环绕、环境总音量大于零且至少一个已开启的内置自然声层音量大于零时，才创建四个固定方位的 HRTF `PannerNode`（右前窗边、左前壁炉、左后墙、右后墙）。后续切换复用这些节点。创建失败或浏览器未采用 HRTF 时沿用立体声路径，通过可选的 `onSpatialUnavailable()` 回调通知界面一次。
- `master.js` — 母带链：
  - glue `DynamicsCompressorNode`：threshold `−20 dB`、knee `12`、ratio `2.5`、attack `0.02 s`、release `0.25 s`
  - limiter `DynamicsCompressorNode`：threshold `−3 dB`、knee `0`、ratio `20`、attack `0.002 s`、release `0.1 s`
  - `fade(on, seconds = 1.5)` 以 `tau = seconds / 6` 过渡，淡出最后三分之一改用 `seconds / 30`。设备意外中断时在静止的音频时钟上重建静音输出。停止后重新播放会先留出 72 ms 排空延迟和压缩器缓冲。
- `nodes.js` — 节点构建辅助、`target()` 平滑封装、饱和曲线 `shape()` 与离线确定性汇合 `route()` / `finishRoutes()`。
- `rng.js` — 可播种 PRNG，提供均匀分布、正态近似、区间采样、整数采样、指数间隔与子种子派生。
- `scheduler.js` / `timer-worker.js` — 前瞻调度器：在线模式由 Web Worker 计时，前台窗口 `0.25 s`，页面隐藏时（`visibilitychange`）扩至 `2 s` 防后台节流断音。新解码的录音从当前时刻补入现有调度窗口。暂停后，`start(fillWindow)` 先把新到或新选的录音补入剩余窗口，再调度后续时段。已起播的录音和其余各层继续原有节奏。离线模式调用 `offline(seconds)` 一次预排程全长事件。
- `reverb.js` — 程序化立体声脉冲响应（IR）：预延迟 `18 ms`、衰减时长 `2.8 s`（−60 dB 指数包络），生成过程中低通截止频率随时间从 `6 kHz` 逐步滚降至 `900 Hz`（越往后越暗）。
- `worklets/noise-processor.js` — 注册三个 `AudioWorkletProcessor`：
  - `calmscape-noise`：双声道独立随机流的 white / pink（Paul Kellet 滤波）/ brown（泄漏积分）三路噪声源；
  - `calmscape-impulses`：共振双二阶瞬态脉冲池（供雨滴与壁炉火星复用，避免频繁创建短命节点）；
  - `calmscape-bubbles`：基于 van den Doel (2005) 的 Minnaert 气泡流模型（供溪流层使用）。

## 子域文档

- [music/](music/README.md) — 程序化乐理、小节调度、5 件合成乐器、Tape 磁带着色与音乐模式规格。
- [worklets/](worklets/README.md) — 噪声、脉冲和气泡处理器的输入输出及停启行为。
- [ambience/](ambience/README.md) — 8 种程序化环境音与录音循环。浏览器文件由[本机曲库](../library.js)管理。
