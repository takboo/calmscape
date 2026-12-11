# `src/audio/ambience/` — 程序化环境音与自定义音轨

提供 8 种永不循环的程序化环境音层、公共事件调度/脉冲池工具，以及用户本地音频导入与持久化模块。所有内置环境层均共享 `calmscape-noise` AudioWorklet 提供的立体声去相关 white / pink / brown 噪声，并在汇入母带前统一经过 `engine.js` 的 40 Hz 四阶高通与声源校准增益。

## 公共辅助（`common.js`）

- `coloured()` — 将指定颜色噪声经单级滤波接入目标总线。
- `events(r, interval, emit)` — 按前瞻时间窗口生成可复现随机事件流（泊松/随机间隔）。
- `pulses(c, dest, r)` — 封装 `calmscape-impulses` AudioWorklet，按时间排序批量发送瞬态共振脉冲事件，供雨滴与壁炉火星复用。

## 内置环境层规格（以当前代码为准）

| 模块 | 合成方法 | 用户参数（`state.js`） |
| :--- | :--- | :--- |
| `rain.js`（雨） | 粉红噪声（`500 Hz` 高通 + `7 kHz` 低通）+ 低电平棕噪声屋檐底（`350 Hz` 低通）；雨滴由 `calmscape-impulses` 按泊松率 `40–220 /s` 生成（`1.4–5.5 kHz`、Q `3–8`、声像 `±0.85`、偏态电平分布以突出偶发近处清晰雨滴）；整体经 `3–9 kHz` 低通控制远近。 | `intensity`（强度）、`proximity`（近/远） |
| `thunder.js`（雷声） | 导出 `thunder(c, noise, dest, r, onThunder = () => {})`。开启后 `6–16 s` 内触发首次事件（`t0`），后续按频率档位随机间隔（`rare 60–120 s` / `occasional 28–70 s` / `frequent 14–35 s`）；每次事件由距离 `dist ∈ [0, 1)` 计算光声延迟 `delay = min(2.5, dist * 2.5)`，将隆隆声（棕+粉红噪声经 `55 Hz` 高通与 `350–900 Hz` 低通塑造 3–6 个衰减波峰，持续 6–11 s）与近处（`dist < 0.45`）`1.2–2.6 kHz` 带通“霹雳”均调度于 `soundAt = t0 + delay`（因此首次雷声于 `t0 + delay` 抵达），并通过只读回调 `onThunder({ t0, soundAt, delay, dist, side, peak })` 上报元数据而不额外消耗 PRNG。 | `frequency`（`rare` / `occasional` / `frequent`） |
| `wind.js`（风） | 左右声道（`±0.85` 声像）各自独立的粉红噪声带通滤波，中心频率在 `250–1100 Hz` 间按 `2.5–10 s` 阵风步长做平滑随机游走，同步起伏增益与 Q 值（`0.8–3.0`）。 | `intensity`（强度）、`pitch`（低沉 ↔ 呼啸） |
| `ocean.js`（海浪） | 棕+粉红噪声混合主体 + `1.8 kHz` 高通退浪泡沫层；每浪（涌起 `3–5 s`、退去 `5–9 s`）预计算 256 点非对称自动化曲线（`setValueCurveAtTime`），起落精确落在波谷衔接无跳变，泡沫滞后于浪峰；浪大小与距离作用于独立静态节点，滑块即时生效。 | `size`（浪大小）、`distance`（距离） |
| `fire.js`（壁炉） | 棕噪声经 `80–650 Hz` 带通叠加 `0.3 Hz` 慢速呼吸调制形成燃烧底噪；噼啪火星经 `calmscape-impulses` 按泊松率 `2–14 /s` 生成（9% 概率成簇 3–8 个，间隔 `10–40 ms`，带通 `1–5 kHz`），并有 2.4% 概率附带 `150 Hz`（τ `60 ms`）木柴低频“砰”声。 | `intensity`（火势）、`crackle`（噼啪密度） |
| `stream.js`（溪流） | `calmscape-bubbles` AudioWorklet（Minnaert 气泡模型，半径 1.1–7 mm，约 `430 Hz–2.7 kHz` 上扬啁啾，泊松率 `60–400 /s`，关闭时归零省 CPU）经 `3.8 kHz` 低通，叠加 `900–1400 Hz` 粉红噪声宽带水流底与 `300 Hz` 棕噪声低频底。 | `flow`（水量） |
| `night.js`（夏夜虫鸣） | 3–6 个独立声部（按 `population` 激活），各由 `4.2–5.2 kHz` 正弦波按每次 3–5 脉冲（`15 ms` 脉冲，间隔 `0.4–1.2 s`）调幅，随机声像 `±0.9`，经随距离衰减的低通（`3.4–6.8 kHz`）保持极低听感电平。 | `population`（数量）、`distance`（距离） |
| `noise.js`（纯噪声） | 在 `white` / `pink` / `brown` 三路噪声源之间平滑切换，后接指数映射 `300 Hz–16 kHz` 低通滤波调节明暗。 | `color`（颜色）、`brightness`（明暗） |

## 自定义导入音频与持久化（`custom.js`）

- **无缝循环（`customLayer`）**：音频时长 `≥ 8 s` 时交替调度两个重叠 `AudioBufferSourceNode`，在循环点用 72 段平滑 `setTargetAtTime` 逼近 **3 s 等功率交叉淡化**（$\sin/\cos$）；时长 `< 8 s` 时退化为原生 `loop = true`。每层自带 `distance` 低通（`20 kHz → 650 Hz` 指数映射）模拟变远。
- **路由模式**：可在 `engine.js` 中作为普通环境层输出至 `ambient`，或切换为“用作音乐”（`music.customId`）替代程序化音乐，并可选是否经过 `tape` 磁带着色。
- **本地存储（`library`）**：原始音频 `Blob` 存入浏览器 **IndexedDB**（数据库名 `calmscape-library` v1，对象存储 `files`），层元信息存 `localStorage`（`calmscape.v1`）；刷新页面后延迟到首次播放或启用时再调用 `decodeAudioData` 解码。
