# Calmscape — 工作专注用的 Lofi / 环境音混音器 · 设计规格 v1

> 设计 & 音频调校：Claude（审核者）｜开发：GPT-6.2 Astra
> 参考：https://lofiscape.com/en（音乐电台 + 场景环境音混音）。用户痛点：默认音乐**太嘈杂**、背景音**不是自己喜欢的类型**、不能自由组合。

## 0. 产品原则

1. **安静优先**：默认状态是“几乎察觉不到但能盖住环境噪声”的音量与频谱。默认鼓组为“轻”，音乐整体偏暗、偏软。
2. **完全自由的背景音**：每一层声音独立开关、音量、音色参数；用户可导入自己的音频文件作为背景层。
3. **零版权、零网络依赖**：所有内置音乐与环境音均由 Web Audio **实时程序化合成**，无需音频素材、无需联网，永不重复（无循环接缝）。
4. **零依赖、零构建**：纯静态站点（`index.html` + 原生 ES Modules + CSS），`python3 -m http.server` 即可运行。不引入 npm 依赖、不用打包器、不用框架。
5. **音质可度量**：引擎必须能在 `OfflineAudioContext` 中渲染，并提供命令行导出 WAV 的工具，供审核者用 ffmpeg 做响度/峰值/频谱分析调校。

## 1. 目录结构（建议）

```
index.html
styles.css
src/
  main.js                 # 启动、UI 绑定
  state.js                # 状态 + localStorage 持久化 + 预设
  i18n.js                 # zh（默认）/ en 文案
  audio/
    engine.js             # createEngine(ctx, {seed}) —— 必须接受任意 BaseAudioContext
    master.js             # 总线 / 母带链
    rng.js                # 可播种 PRNG（mulberry32）
    scheduler.js          # 前瞻调度器（Worker 计时）
    timer-worker.js
    worklets/noise-processor.js   # white/pink/brown 噪声 AudioWorklet
    music/
      theory.js           # 调式、和弦、进行、voicing
      generator.js        # 生成小节事件
      instruments/{epiano,pad,bass,drums,melody}.js
      tape.js             # wow/flutter、饱和、音色
    ambience/
      rain.js wind.js ocean.js fire.js stream.js night.js thunder.js noise.js
      custom.js           # 用户导入音频（无缝循环 + IndexedDB）
    reverb.js             # 程序化脉冲响应
  ui/
    scene.js              # 背景视觉（canvas，低开销）
    components.js
tools/
  render.mjs              # 无依赖：Node 内置 WebSocket + CDP 驱动系统 Chrome，离线渲染导出 WAV
  render.html             # 被 render.mjs 打开的渲染页
  analyze.sh              # ffmpeg ebur128 / astats / showspectrumpic 报告
```

## 2. 音频图（Signal Flow）

```
[EP]─┐
[Pad]┤
[Bass]┼─► musicBus ─► tape(wow/flutter → saturation → tone LPF/shelves) ─► musicGain ─┐
[Drums]┤                         └──► reverbSend ─► Convolver ─► reverbReturn ───────┤
[Melody]┘                                                                             ├─► masterBus ─► glue comp ─► limiter ─► masterGain ─► (Analyser) ─► destination
[Rain][Wind][Ocean][Fire][Stream][Night][Thunder][Noise][Custom…] ─► ambienceBus ────┘
```

- 每个声源层都有自己的 `GainNode`（音量）和必要的 `StereoPannerNode`/立体声宽度处理。
- 所有参数变化一律 `setTargetAtTime(value, now, τ)`（τ：音量 0.08s，滤波 0.15s，开关淡入淡出 1.2s），**严禁直接赋值 `.value` 造成咔嗒声**。
- 播放/暂停：masterGain 1.5s 淡入/淡出，淡出完成后 `ctx.suspend()`。
- 音量滑块 → 感知曲线：`gain = slider === 0 ? 0 : dbToGain(-50 + 50 * slider)`（slider ∈ [0,1]）。

### 母带链（初始参数，审核者会调）

| 节点 | 参数 |
|---|---|
| glue `DynamicsCompressor` | threshold −20 dB, knee 12, ratio 2.5, attack 0.02, release 0.25 |
| limiter `DynamicsCompressor` | threshold −3 dB, knee 0, ratio 20, attack 0.002, release 0.1 |
| masterGain 默认 | 0.7 |
| 目标 | 默认预设集成响度 **−20 ~ −18 LUFS**，真峰值 **< −1 dBTP**，无削波 |

## 3. 音乐引擎（程序化 Lofi / Ambient）

### 3.1 时间与调度
- 前瞻调度器：计时器跑在 **Web Worker**（`timer-worker.js`，25 ms tick），调度窗口 **0.25 s**；页面隐藏时（`visibilitychange`）把窗口扩到 **2 s**，防止后台标签页节流导致断音。
- 时值以 16 分音符为最小格；swing：偶数 16 分延后 `swing ∈ [0.5, 0.62]`（默认 0.56）。
- 人性化：音头时间 ±12 ms（高斯），力度 ±12%，和弦扫弦（strum）每音 8–22 ms 由低到高。
- 所有随机均来自可播种 PRNG，`seed` 相同 → 离线渲染结果可复现。

### 3.2 乐理
- 调：从 {C, D♭, D, E♭, F, G♭, A♭, A, B♭} 中随机，大调/多利亚/自然小调。每 **32 小节** 可能（40%）转到关系调或近关系调，转调经过一个 ii–V。
- 和弦全部为 7/9/11 和弦；进行库（每 4 或 8 小节一组，加权随机）：
  - `ii7 – V9 – Imaj7 – vi7`
  - `Imaj7 – vi9 – ii9 – V13sus`
  - `vi9 – IVmaj7 – Imaj7 – V7sus`
  - `Imaj9 – IVmaj9`（ambient，两和弦长循环）
  - `i9 – iv9 – VIImaj7 – IIImaj7`（小调）
- Voicing：
  - 左手/中音区：shell + 色彩音（3、7、9），范围 **C3–G4**，相邻音不小于小二度×2 时避免低于 E3 的三度（避免低音区浑浊）。
  - **voice leading**：与上一和弦各声部总移动量最小（穷举转位/八度，取最小）。
  - 根音只交给 Bass，C2–C3。

### 3.3 乐器（初始音色设计，审核者会调）

| 乐器 | 合成方式 | 包络 / 滤波 | 默认电平 |
|---|---|---|---|
| **E-Piano**（主角） | FM：carrier sine；mod1 比 1:1，index 起始 1.8 → 0.4（τ 0.35s）；mod2 比 14:1（“tine” 金属感），index 0.6，衰减 τ 0.04s；轻微失谐的第二 carrier（+3 cents）做合唱 | A 4 ms / 衰减 τ = 1.6 s（随音高升高而缩短）/ 释放 0.4 s；震音 4.5 Hz 深度 8%（全局共享 LFO，带立体声自动声像 ±0.25）；力度→亮度：后接 lowpass，cutoff = 1800 + 2600·vel Hz | −14 dB |
| **Pad** | 3 × sawtooth（−7, 0, +7 cents）+ 1 × triangle 低八度 | A 2.5 s / R 4 s；lowpass 900 Hz，Q 0.5，LFO 0.07 Hz ±250 Hz；立体声：左右各一组不同失谐 | −24 dB |
| **Bass** | sine + 少量 triangle（−12 dB） | A 8 ms / 衰减 τ 0.9 s；lowpass 220 Hz；节奏：每小节 1–2 个音（1 拍 + 偶尔 3 拍的 and） | −16 dB |
| **Drums** | **Kick**：sine 110→48 Hz（τ 0.04），amp τ 0.18；**Snare/Rim**：带通噪声 1.6 kHz Q 0.8 τ 0.07 + 185 Hz sine τ 0.05（用 rim 代替 snare 更安静）；**Hat**：高通 7 kHz 噪声 τ 0.03，力度随机 0.3–0.6 | 鼓总线 lowpass **5.5 kHz**、轻度饱和；模式：经典 boom-bap 变体 4 种，每 8 小节可能加一次 fill（极轻） | 关 / 轻(−26 dB, 默认) / 标准(−20 dB) |
| **Melody** | 柔和 sine + 2 倍频（−18 dB）“钢片琴/kalimba”感，A 3 ms 衰减 τ 0.8 s | 只用当前和弦的五声音阶，C5–C6；每小节出现概率 0.25；音符送 30% 混响 | −22 dB |

### 3.4 “Tape” Lofi 着色（只作用于 musicBus）
- Wow/Flutter：`DelayNode`(base 12 ms)，delayTime 由 LFO 调制：wow 0.45 Hz ±1.2 ms + flutter 6.3 Hz ±0.08 ms。暴露一个 0–1 “磁带感” 参数（缩放深度），默认 0.4。
- 饱和：`WaveShaper`，`tanh(k·x)/tanh(k)`，k=1.6，`oversample='4x'`，前后增益补偿保持响度一致。
- 音色：highshelf 7 kHz −5 dB；lowshelf 150 Hz +1.5 dB；lowpass（“温暖度” 参数 0–1 → 14 kHz…4.5 kHz，指数映射，默认 0.6 ≈ 8 kHz）；highpass 35 Hz 去次低频。

### 3.5 混响
- `ConvolverNode`，IR 程序化生成：立体声去相关噪声 × 指数衰减（RT60 默认 2.8 s），IR 本身先过 lowpass 6 kHz 并随时间加深滤波（越往后越暗），预延迟 18 ms。
- 每乐器 send：EP 0.25、Pad 0.45、Melody 0.35、Drums 0.06、Bass 0。

### 3.6 音乐模式（预设）
| 模式 | BPM | 乐器 | 说明 |
|---|---|---|---|
| **Lofi Chill** | 72 | 全部，鼓=轻 | 经典 lofi，但比参考站点安静得多 |
| **Ambient Focus**（默认） | 56 | Pad + EP（稀疏，每和弦 1 次）+ Melody 低概率 | 无鼓、无低频冲击，最适合深度工作 |
| **Piano Night** | 64 | EP + Bass | 夜晚独奏感 |
| **关闭音乐** | – | – | 只听环境音 |

用户可在任意模式下单独开关/调节每件乐器音量、BPM（50–90）、温暖度、磁带感、混响量、鼓强度。

## 4. 环境音（程序化，永不循环）

基础：`noise-processor` AudioWorklet 输出 white / pink（Voss-McCartney 或 Paul Kellet 滤波）/ brown（积分 + 泄漏，归一化），每声道独立随机流（天然立体声去相关）。所有“随机事件”层（雨滴、火星爆裂等）用主线程前瞻调度器按泊松过程生成。

| 层 | 合成方法 | 用户参数 |
|---|---|---|
| **雨** | 底噪：pink → highpass 500 Hz → lowpass 7 kHz；雨滴：泊松 rate 40–220/s 的短噪声脉冲（3–15 ms，带通 1.5–6 kHz 随机，Q 2–6，随机声像 ±0.8，电平随机 −30…−12 dB）；“屋檐/窗户”：brown → lowpass 350 Hz 低电平 | 强度（同时缩放底噪、滴落率）、近/远（lowpass 截止 3k–9k） |
| **雷声** | 每 45–150 s 随机一次：brown → lowpass 120–350 Hz，A 0.3–1.5 s，衰减 4–9 s，叠加 2–4 个子隆隆；可选一个高频“霹雳” 0.1 s | 频率（稀少/偶尔/频繁）、开关 |
| **风** | pink → bandpass，中心频率由平滑随机游走（0.05–0.2 Hz）在 250–1100 Hz 漂移，Q 0.8–3；增益同步起伏（阵风）；左右声道独立游走 | 强度、音高（低沉 ↔ 呼啸） |
| **海浪** | brown + pink 混合 → lowpass，截止与增益按 8–14 s 不规则周期（每浪随机）涨落：涌起 3–5 s、拍岸、退去 5–8 s，退去时高频“沙沙”（pink highpass 2k 低电平） | 浪大小、距离 |
| **壁炉** | 底噪：brown → lowpass 450 Hz（“呼呼”燃烧，慢速 0.3 Hz 起伏）；噼啪：泊松 2–14/s，偶发成簇（burst 3–8 个间隔 10–40 ms），每个为 1–4 ms 冲激 → 带通 1–5 kHz → τ 5–25 ms；偶尔低频“砰”（150 Hz，τ 60 ms） | 火势、噼啪密度 |
| **溪流** | pink → 4 个并联带通（Q 6–12），中心频率快速随机跳变（每 30–120 ms，600–3000 Hz）产生“汩汩”；加 brown 低频底 | 水量 |
| **夏夜虫鸣** | 3–6 个“蟋蟀”声部：sine 4.2–5.2 kHz，按 chirp 模式（每 chirp 3–5 个 15 ms 脉冲，间隔随温度式节奏 0.4–1.2 s）调幅；每声部随机声像、各自远近（lowpass 与电平）；**电平必须很低**（默认 −32 dB），否则刺耳 | 数量、距离 |
| **纯噪声** | white / pink / brown 三选一 + 可调 tilt（lowpass 300 Hz–16 kHz） | 颜色、明暗 |
| **自定义导入** | 见 §5 | 每文件独立音量/开关 |

所有环境层默认关闭，除非被场景预设启用。每层卡片：图标 + 名称 + 开关 + 音量滑块 + 展开后的 1–2 个音色参数。

## 5. 自定义背景音（核心需求）
- 支持拖拽或文件选择导入 mp3/wav/ogg/m4a/flac（以 `decodeAudioData` 能解的为准），可多文件，每个文件成为一个新的环境层。
- **无缝循环**：使用两个 `AudioBufferSourceNode` 交替播放，在循环点做 **3 s 等功率交叉淡化**（buffer < 8 s 时退化为 `loop=true`）。
- 每层：名称（可改）、音量、开关、可选 lowpass“变远”、删除。
- 持久化：原始文件 Blob 存 **IndexedDB**，层设置存 localStorage；刷新后自动恢复（解码延迟到首次播放）。
- 也可选择“用作音乐”：导入的文件可放进 music 通道替代程序化音乐（同样经过可选 Tape 着色），满足用户想听自己的歌单。

## 6. 场景预设（一键 + 用户可保存自己的）
| 场景 | 音乐 | 环境 |
|---|---|---|
| 雨夜书桌（默认） | Ambient Focus 40% | 雨 50%（中、远）+ 雷 偶尔 |
| 壁炉小屋 | Piano Night 35% | 壁炉 55% + 风 15%（低沉） |
| 海边夜晚 | Ambient Focus 30% | 海浪 55% + 虫鸣 15% |
| 林间溪流 | 关闭 | 溪流 50% + 风 10% |
| 深度专注 | 关闭 | 棕噪声 45% |
| 经典 Lofi | Lofi Chill 50% | 雨 25% |

“保存当前为场景”：命名并保存所有层参数到 localStorage；可删除、可导出/导入 JSON。

## 7. UI / 视觉

- 风格：深色、低对比、柔和（背景 `#0f1115` 系，文字 `#cfd3da`，强调色暖琥珀 `#e0a96d`），大量留白，无闪烁。字体用系统字体栈。
- 布局：
  - 全屏背景：`canvas` 程序化场景（深色渐变夜空/窗户 + 随“雨”层强度变化的细雨线、随“壁炉”层的暖色光晕呼吸）。≤ 30 fps，`prefers-reduced-motion` 时静态；标签页隐藏时停止绘制。
  - 底部居中：大播放/暂停按钮 + 主音量 + 当前和弦/调式小字（如 “E♭ Dorian · Fm9”）。
  - 右侧可收起面板（移动端为底部抽屉），三个标签：**音乐** / **环境音** / **场景**。
  - 顶部角落：番茄钟（25/5 可配置，结束时柔和钟声 + 音乐不打断）与 睡眠/停止定时器（到时 30 s 渐弱后暂停）。
- 快捷键：Space 播放/暂停，M 静音，1–6 切换场景，`[` `]` 主音量。
- Media Session API：媒体键播放/暂停，显示标题“Calmscape — 场景名”。
- 浏览器自动播放策略：首次点击播放才创建/恢复 AudioContext。
- 可访问性：所有控件可键盘操作，`aria-label`，滑块有数值提示。
- 中文默认，右上角可切 English。

## 8. 离线渲染 & 审核工具（必须交付）

1. `createEngine(ctx, { seed })` 不得引用 `window`/DOM，能在 `OfflineAudioContext` 中运行（AudioWorklet 在离线上下文中同样可用）。调度器在离线模式下改为**一次性预排程**全部事件（不用计时器）。
2. `tools/render.html?scene=<id>&seconds=<n>&seed=<n>&overrides=<json>`：构建引擎、离线渲染 48 kHz 立体声、编码 16-bit WAV。
3. `tools/render.mjs`：**零 npm 依赖**。启动本地静态服务器（node:http）+ 系统 Chrome（`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome --headless=new --remote-debugging-port=…`），用 Node 内置 `WebSocket` 走 CDP，取回 base64 WAV 写入 `renders/<name>.wav`。
   用法：`node tools/render.mjs --scene rain-desk --seconds 60 --seed 1 --out renders/rain-desk.wav`，以及 `--layer rain --seconds 30`（单层独奏）、`--music lofi-chill`（只音乐）。
4. `tools/analyze.sh <wav>`：输出 ebur128 集成响度 / LRA / 真峰值、astats（峰值、RMS、DC、削波计数）、并生成 `renders/<name>.spectrum.png`（showspectrumpic, log 频率轴）。

## 9. 验收标准（审核者会逐条检查）

- [ ] `python3 -m http.server` 打开即可用，控制台无错误/警告；Chrome 与 Safari 均可播放。
- [ ] 任意参数拖动、开关、切场景无咔嗒/爆音。
- [ ] 后台标签页 10 分钟连续播放无断音（Worker 调度）。
- [ ] 所有内置场景：−22 ~ −16 LUFS，真峰值 < −1 dBTP，0 削波，DC < 0.001。
- [ ] 音乐频谱：8 kHz 以上能量比 1 kHz 附近低 ≥ 20 dB（“不刺耳”），无 30 Hz 以下明显能量。
- [ ] 自定义导入：导入 → 无缝循环 → 刷新后仍存在。
- [ ] CPU：M 系列 Mac 上开所有层 < 15% 单核（Activity Monitor 粗测即可）。
- [ ] `render.mjs` 与 `analyze.sh` 能跑通并产出 WAV + 报告。
