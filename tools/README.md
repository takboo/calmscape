# `tools/` — 离线渲染、声学分析与治理门禁工具

零 npm 依赖的本地开发、声学调校与治理工具集，仅依赖 Node.js 内置模块、系统 Google Chrome、ffmpeg 与 POSIX sh / Python 3。

## 治理与测试工具

- `check-docs.mjs` — 零依赖 EGM 文档门禁脚本（读取仓库根目录 `egm-docs.config.json`），校验本地 Markdown 链接、标题 `#anchor` 锚点、模块 `README.md` 非空及 L3 RFC 规范。
  ```sh
  node tools/check-docs.mjs
  ```
- `render.test.mjs` — 离线渲染可复现性测试（`node:test`），校验相同 `seed` 两次离线渲染 WAV 的 SHA-256 一致、不同 `seed` 结果不同。
  ```sh
  node --test tools/render.test.mjs
  ```

## 离线渲染与声学/视觉审核工具

- `chrome.mjs` — 启动仅绑定 `127.0.0.1` 的本地静态服务器（拒绝越出仓库根目录的路径访问）与 Headless Chrome/Chromium，通过 Node 内置 `WebSocket` 封装 CDP 会话（`withChrome`）；同时导出纯辅助函数 `resolveChromePath`（优先读取 `CHROME_PATH` 环境变量，否则按 `darwin` / `linux` / `win32` 探测常见安装路径）与 `chromeArgs`（在 Linux `CI` 或 `CHROME_NO_SANDBOX=1` 环境下自动附加 `--no-sandbox`、`--disable-dev-shm-usage` 与 ANGLE/SwiftShader 参数）。
- `render.mjs` / `render.html` — 通过 Headless Chrome 驱动 `OfflineAudioContext` 离线渲染 48 kHz 16-bit 立体声 WAV 到 `renders/`（或 `--out` 指定路径）。支持查询参数/命令行选项：`--scene <id>`、`--layer <id>`、`--music <mode>`（三选一）、`--seconds <n>`、`--seed <n>`、`--overrides <json>`、`--out <path>`。
  ```sh
  node tools/render.mjs --scene rain-desk --seconds 60 --seed 1 --out renders/rain-desk.wav
  node tools/render.mjs --layer rain --seconds 30 --seed 1
  node tools/render.mjs --music lofi-chill --seconds 30 --seed 1
  ```
- `analyze.sh <wav>` — 调用 `ffmpeg`（`ebur128` / `astats` / `showspectrumpic`）与 `python3` 输出集成响度（LUFS）、响度范围（LRA）、真峰值（dBTP）、DC 偏移、RMS/峰值、16-bit 削波采样数，并生成对数频率轴频谱图 `renders/<name>.spectrum.png`。
- `bands.sh <wav...>` — 对比统计一个或多个 WAV 的 LUFS、真峰值、LRA、7 段分频带（`<60`、`60-250`、`250-1k`、`1k-2.5k`、`2.5-5k`、`5k-10k`、`>10k` Hz）RMS/峰值与立体声相位相关性。
- `stems.sh [tag] [seconds]` — 批量渲染全部 8 个环境层、3 种音乐模式与 5 件单乐器分轨 WAV 到 `renders/review/<tag>/`（默认 `base`、`40` 秒）。
- `ui-shot.mjs [outDir]` — 通过 CDP 截取桌面（1440×900，含浮层、调音抽屉、播放/空闲态、中英文切换）与移动端（390×844）截图到 `renders/ui`，并汇总未捕获异常与控制台 warning/error；无问题时输出 `console: clean`（退出码 `0`），存在任意问题时打印详情并设置 `process.exitCode = 1`。
