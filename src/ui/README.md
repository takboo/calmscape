# `src/ui/` — 界面视觉与交互辅助

与 `index.html`、`styles.css`、`src/main.js` 配合实现方向 1「光窗 / The Aperture」极简舞台、哑光窗台触感控件与事件驱动低开销氛围渲染。

## 界面布局与交互契约

- **动态场景主题色**：切换内置场景（或基于内置场景保存的用户场景）时，按 `atmosphere.js` 导出的 `inkFor` / `inkRgbFor` / `baseFor` 同步更新根样式变量 `--ink` / `--ink-rgb` 与 `<meta name="theme-color">`，驱动窗框受光高光、墙面漫射溢光、播放环、活跃按键背光与滑块渐变平滑变色。
- **光窗舞台（`#sky` + `#fx`）**：暗室墙面（`#090b0f`）以奇偶镂空裁切出 6 种内置场景专属建筑窗洞（`rain-desk` 偏心十字细窗棂竖窗、`fire-cabin` 低矮罗马拱形壁炉口、`ocean-night` 宽幅水平观海狭缝、`forest-stream` 双隙垂直林间光井、`deep-focus` 正方形极简天窗、`classic-lofi` 黄昏百叶窗），切换场景执行 900 ms 48 点同构平滑形变（`prefers-reduced-motion` 下瞬切）；播放态清除窗内雾面，睡眠渐弱时由 `sleepProgress` 驱动哑光卷帘自窗顶平滑降下并收暗墙面漫射光。
- **顶部栏（`.top`）**：左侧 `calmscape` 字标（播放态右侧点亮柔和呼吸光点）；右侧纯文字按钮（番茄钟运行中显示倒计时、睡眠定时、中/英语言切换）。
- **底部暗墙窗台（`main.sill`）**：
  - 左侧 `.sill-meta`：当前场景名（`#scene-name` 搭配悬停/聚焦显示的 `#prev-scene` / `#next-scene` 箭头）与副标题 `#caption`（未播放时列出音乐与已开启环境层；播放程序化音乐时实时显示当前调式与和弦）。
  - 右侧 `.sill-controls`：依次排布渐进浮现提示 `#sill-hint`（`#pop` 弹出时自动隐藏防遮挡）、机械按压感 `#play-wrap` / `#play`（42×42 px，永久内联 SVG 含 `#play-ring` 与 280 ms 四顶点平滑形变双叶片 `#blade-l` / `#blade-r`，外缘随 `--energy` 微亮）、哑光内凹硬件键槽 `#dock`（音乐、8 种环境层、自定义音频首字徽标、导入、调音抽屉开关、静音与主音量）以及 6 窗形缩略图标轨 `#scene-dots`（配共享滑动滑块 `#scene-slider`）。
  - **原地更新与交互手势**：`#dock` 仅在自定义音频清单或语言变化时重建 DOM，其余状态变更原地更新属性与样式，保证悬停、点击 `.rippling` 触感波纹、滚轮 3% 步进调音量、参数浮层 `#pop`（悬停 / 触屏长按 / `:focus-visible`）与键盘焦点不中断；播放态连续 5 s 无操作且无面板打开时进入 `body.idle`，淡出顶部栏、窗台控件与切换箭头。
- **零 `backdrop-filter` 哑光层叠面板**：`#pop`、右侧调音抽屉 `#drawer`、`#dialog` 与 `#toast` 均采用深色哑光表面、1 px 细腻边框与层叠阴影（不使用 `backdrop-filter`），并通过全局 `[hidden] { display: none !important }` 防止隐藏态遮挡交互。

## 模块列表

- `atmosphere.js` — 双层光窗氛围渲染器，导出 `atmosphere(canvas, read, opts)` 及色板查询 `inkFor(id)`、`inkRgbFor(id)`、`baseFor(id)`；返回值 `refresh` 同时挂载 `refresh.thunder({ dist, side, peak })` 与 `refresh.bell()` 事件入口：
  - `#sky`（主背景层）：当提供独立 `#fx` 画布时，启用降分辨率（`0.38×`）WebGL 1.0 `mediump` 安全整数谐波有机网格渐变与极光轻纱片元着色器（`u_time` 按 `2π` 共享周期无缝回绕，含交错梯度噪声三角抖动消色带与轻量指针视差）；当 WebGL 不可用、着色器编译失败或触发 `webglcontextlost` 时，自动由独立的 `#fx` 2D 画布绘制回退天空，并在 `webglcontextrestored` 时立即重绘；双参数调用 `atmosphere(canvas, read)` 直接使用 `#sky` 2D 上下文。
  - `#fx`（光窗与室内遮罩层）：在 48 点窗洞内渲染克制的 8 层环境微现象（1–3 道滑落凝露水痕与缓雾尾迹、壁炉底光与上升微星、海浪光带、溪流柔波、风丝与花粉、夏夜萤火、纯噪声浮尘），叠加暂停态雾面、睡眠卷帘、窗棂/百叶与 1 px 窗框高光；外围以 `#090b0f` 奇偶裁切遮罩 `#sky`，并投射方向性墙面漫射溢光。
  - **声画同步与静置节能**：移除视觉侧随机雷暴计时器，仅由 `refresh.thunder()` 触发偏向 `side` 侧的冷调云闪（alpha ≤ 0.14，近雷 `dist < 0.45` 于约 0.36 s 后触发二次微闪回波）及投射至暗墙的斜向窗框/窗棂投影（衰减 ~0.75 s，`prefers-reduced-motion` 下不闪烁，仅在雷层开启时保留 ≤ 0.06 静态微光）；`refresh.bell()` 触发 4.0 s 温暖晨光浴；非播放态且全部过渡/衰减归零后自动停止 `setTimeout` / `rAF` 调度（0 fps 静置），由 `refresh()` / `thunder()` / `bell()` / `resize` / `visibilitychange` 立即唤醒；播放态维持约 30 fps 并读取 `engine.analyser` 更新 `--energy`（`prefers-reduced-motion` 下清零）。
- `components.js` — 内联 SVG 图标集 `icon(name)`、6 个内置场景 `14×14` 窗形缩略 SVG `apertureGlyph(id)`（未知 ID 回退 `rain-desk`）与 HTML 转义工具 `escapeHtml()`。
- `chime.js` — 独立番茄钟提示音 `timerChime()`：在主混音器尚未启动时，于用户设定定时器的手势中预热一段 24 kHz 16-bit 合成 PCM WAV `Blob` 供 `<audio>` 播放，避免为响铃单独唤醒主 `AudioContext`。
