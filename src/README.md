# `src/` — 应用源码总览

Calmscape 的前端运行时源码，使用浏览器原生 ES Modules，无构建步骤与第三方依赖。

## 顶层文件

- `main.js` — 应用入口与交互编排：渲染顶部栏、底部暗墙窗台（场景标题/副标题、渐进提示 `#sill-hint`、280 ms 双叶片形变播放键、持久化原地更新的硬件键槽 `#dock`、6 窗形场景滑轨 `#scene-dots`）、参数浮层、调音抽屉与弹窗；将 `createEngine` 的 `onThunder` 回调按 `ctx.currentTime` 调度到 `atmosphere` 视觉雷闪（暂停/切场景/关闭雷层自动清理待触发定时器），同步传递睡眠 30 s 渐弱进度 `sleepProgress` 与番茄钟 4.0 s 晨光浴 `bell()`；管理播放/暂停淡入淡出与 `AudioContext.suspend()`、`localStorage` 持久化、用户场景保存/导入/导出、本地音频导入与延迟解码、Media Session 集成、播放 5 s 无操作空闲淡出态及全局快捷键。
- `state.js` — 全局状态模型、内置 6 个场景预设、4 种音乐模式预设、感知音量曲线换算与向后兼容的状态合并函数 `merge(base, patch)`。
- `i18n.js` — 中英双语（`zh` 默认 / `en`）文案字典与 `translate(lang, key)` 查询函数。

## 状态模型与持久化契约

- **音量感知曲线**：滑块值 $v \in [0, 1]$ 映射为增益 `level(v) = v === 0 ? 0 : 10 ** ((-50 + 50 * v) / 20)`，反向换算为 `sliderFor(g)`；默认主音量增益对应 `0.7`（`sliderFor(0.7)`）。
- **持久化存储**：
  - `localStorage` 键名 `calmscape.v1`：保存当前混音状态 `mix`、界面语言 `lang`、用户自定义场景列表 `saved`、番茄钟/睡眠定时分钟数（`workMin` / `restMin` / `sleepMin`）及上次非关闭音乐模式 `lastMode`。
  - 启动加载与用户场景导入均经由 `merge(scene(id), patch)` 仅合并已知字段并裁剪数值范围（`bpm ∈ [50, 90]`、`swing ∈ [0.5, 0.62]`、其余连续参数 `∈ [0, 1]`），保证旧版存档无损兼容。
  - 场景导入/导出 JSON 格式为 `{ version: 1, scenes: [...] }`。
- **内置场景预设**（定义于 `state.js`）：

| 场景 ID | 中文名 | 音乐模式与音量 | 默认开启的环境层与音量 |
| :--- | :--- | :--- | :--- |
| `rain-desk`（默认） | 雨夜书桌 | `ambient-focus` 42% | 雨 42%（强度 0.5 / 距离 0.3）+ 雷 40%（`occasional`） |
| `fire-cabin` | 壁炉小屋 | `piano-night` 40% | 壁炉 45% + 风 15%（音高 0.15，低沉） |
| `ocean-night` | 海边夜晚 | `ambient-focus` 40% | 海浪 42% + 虫鸣 30% |
| `forest-stream` | 林间溪流 | `off` | 溪流 50% + 风 10% |
| `deep-focus` | 深度专注 | `off` | 纯噪声 45%（`brown`） |
| `classic-lofi` | 经典 Lofi | `lofi-chill` 50% | 雨 25% |

## 全局快捷键

- `Space`：播放 / 暂停（按钮聚焦或输入控件聚焦时不拦截）
- `M`：静音 / 取消静音
- `1`–`6`：快速切换 6 个内置场景
- `[` / `]`：以 3% 步进调低 / 调高主音量
- `Esc`：依次关闭当前参数浮层或调音抽屉

## 子目录

- [audio/](audio/README.md) — Web Audio 程序化音乐与环境音引擎（兼容在线与 `OfflineAudioContext` 离线渲染）。
- [ui/](ui/README.md) — 极简背景氛围画布、SVG 图标组件与独立定时器提示音。
