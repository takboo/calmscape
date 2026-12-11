<div align="center">

<img src="docs/assets/logo.svg" alt="Calmscape 徽标" width="84" height="84">

# Calmscape

**安静优先的程序化 Lofi 与环境音混音器——零依赖、零构建、100% Web Audio API 实时合成。**

[English](README.md) | 简体中文

[![CI](https://github.com/takboo/calmscape/actions/workflows/ci.yml/badge.svg)](https://github.com/takboo/calmscape/actions/workflows/ci.yml)
[![Deploy GitHub Pages](https://github.com/takboo/calmscape/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/takboo/calmscape/actions/workflows/deploy-pages.yml)
[![Live Demo](https://img.shields.io/badge/demo-GitHub%20Pages-0f151d?style=flat)](https://takboo.github.io/calmscape/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-2ea043?style=flat)](#快速启动)
[![Web Audio API](https://img.shields.io/badge/Web%20Audio%20API-procedural-47617d?style=flat)](src/audio/README.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat)](LICENSE)

</div>

---

Calmscape 是一个纯静态网页应用（`index.html` + 原生 ES Modules + CSS），使用浏览器内置 Web Audio API 实时程序化合成低存在感的温暖 Lofi 音乐与永不循环的环境音。应用运行时不发起任何外网请求、无需打包工具或音频素材包，同时支持导入本地音频文件无缝循环播放。

## 界面预览

![Calmscape — 雨夜书桌场景（中文界面）](docs/assets/preview-rain-zh.jpg)

| 壁炉小屋场景（英文界面） | 调音抽屉与场景混音台 |
| :---: | :---: |
| ![Calmscape — 壁炉小屋场景](docs/assets/preview-fireside-en.jpg) | ![Calmscape — 调音抽屉](docs/assets/preview-drawer.jpg) |

## 核心原则与功能特性

- **安静优先的程序化音频合成**（[`src/audio/`](src/audio/README.md)）：
  - **5 件程序化合成乐器**（[`src/audio/music/`](src/audio/music/README.md)）——电钢琴（双载波 FM）、合成器铺底、贝斯、鼓组与旋律——由最小移动声部进行和声引擎（`theory.js`）、人性化 16 分音符摇摆调度器、模拟磁带链（wow/flutter、`tanh` 饱和、高低架与温暖度低通、35 Hz 高通）及程序化立体声 IR 混响（`18 ms` 预延迟、`2.8 s` 渐暗尾音）共同驱动。
  - **8 种永不循环的环境音层**（[`src/audio/ambience/`](src/audio/ambience/README.md)）——细雨、远雷、风声、海浪、壁炉、溪流、夏夜虫鸣与纯噪声——基于自定义 `AudioWorklet` 处理器（`calmscape-noise`、`calmscape-impulses`、`calmscape-bubbles`）与可播种 PRNG（`rng.js`）实时生成。
  - **声学与播放防护**：环境音总线串接 40 Hz 四阶高通消除次低频“耳压”；母带配备胶合压缩与限幅器；全部运行时 `AudioParam` 变更均经 `setTargetAtTime` 平滑过渡，杜绝咔嗒/爆音；Web Worker 前瞻调度器在后台标签页自动扩至 `2 s` 窗口防断音。
- **自定义本地音频导入**（[`src/audio/ambience/custom.js`](src/audio/ambience/README.md)）：
  - 支持拖放或选择本地音频文件，时长 `≥ 8 s` 时通过 **3 s 等功率交叉淡化**无缝循环（短音频回退原生循环），并附带距离低通滤波。
  - 可将任意本地音频作为环境层叠加，或切换为“用作音乐”替代程序化音乐，并可选经过 Tape 磁带着色。
  - 完全本地持久化：原始音频 `Blob` 存入浏览器 `IndexedDB`（`calmscape-library` / `files`），混音与场景配置存入 `localStorage`（`calmscape.v1`），刷新后按需延迟解码，并支持用户场景保存与 JSON 导入/导出。
- **光窗舞台、哑光窗台与声画同步**（[`src/ui/`](src/ui/README.md)）：
  - 双层建筑光窗背景：`#sky` 使用降分辨率 WebGL 1.0 有机网格渐变与极光轻纱着色器（WebGL 不可用或上下文丢失时自动切换至独立 `#fx` 2D 回退，并支持 `prefers-reduced-motion` 静态降级）；`#fx` 以 `#090b0f` 暗室墙面镂空 6 个场景专属窗洞（900 ms 48 点同构平滑形变），叠加方向性墙面漫射溢光、克制的窗内微现象（1–3 道缓慢滑落的玻璃凝露水痕、壁炉微星、海面光带等）、暂停态柔和雾面以及睡眠渐弱时自窗顶降下的哑光卷帘。
  - 真实声画同步与静置节能：`thunder.js` 通过只读 `onThunder` 回调上报元数据，使窗内冷调云闪与投射至暗墙的斜向窗棂阴影按距离提前雷声最多 `2.5 s`；番茄钟响铃同步触发 4.0 s 温暖晨光浴；非播放态过渡完成后自动停止动画帧循环（0 fps 静置，零渲染帧定时器）。
  - 哑光暗墙窗台控件（全局零 `backdrop-filter`）：内凹机械按压感播放键（280 ms 四顶点双叶片 Play ↔ Pause 形变）、原地更新的硬件键槽 Dock（点击触感波纹、悬停/长按/聚焦浮层、滚轮 3% 步进调音量）、6 窗形缩略滑轨、播放 5 s 无操作自动淡出界面、中/英双语切换以及全局快捷键（`Space` 播放/暂停、`M` 静音、`1`–`6` 切换场景、`[` / `]` 调节主音量、`Esc` 关闭浮层/抽屉）。
- **可度量的离线确定性渲染**（[`tools/`](tools/README.md)）：
  - `createEngine(ctx, { seed })` 不依赖 `window` 或 DOM，可直接运行于 `OfflineAudioContext`，配合平衡二叉树汇合（`route()` / `finishRoutes()`）保证同种子逐字节可复现导出 WAV（`tools/render.mjs`），并支持 `ffmpeg` 响度（LUFS）、真峰值与频谱验收。

### 内置场景与音乐模式

| 内置场景 | 默认音乐模式 | 默认开启的环境层 |
| :--- | :--- | :--- |
| **雨夜书桌**（`rain-desk`） | `ambient-focus`（42%） | 细雨（42%）、远雷（40%，`occasional`） |
| **壁炉小屋**（`fire-cabin`） | `piano-night`（40%） | 壁炉（45%）、风声（15%，低沉音高） |
| **海边夜晚**（`ocean-night`） | `ambient-focus`（40%） | 海浪（42%）、夏夜虫鸣（30%） |
| **林间溪流**（`forest-stream`） | `off` | 溪流（50%）、风声（10%） |
| **深度专注**（`deep-focus`） | `off` | 纯噪声（45%，`brown`） |
| **经典 Lofi**（`classic-lofi`） | `lofi-chill`（50%） | 细雨（25%） |

| 音乐模式 | 默认 BPM | 默认启用乐器 | 风格特点 |
| :--- | :---: | :--- | :--- |
| `ambient-focus` | 56 | 合成器铺底、电钢琴、旋律 | 稀疏铺底与轻柔柱式和弦点缀，12% 旋律密度 |
| `lofi-chill` | 72 | 全部 5 件（鼓默认 `light`） | 经典 boom-bap 节奏变体，偶发轻柔 rim 过门 |
| `piano-night` | 64 | 电钢琴、贝斯 | 夜晚电钢琴独奏与温暖低音质感 |
| `off` | — | 无 | 仅保留环境音或自定义音乐 |

## 在线体验与一键部署

- **在线体验**：**[https://takboo.github.io/calmscape/](https://takboo.github.io/calmscape/)**

### 一键静态托管

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ftakboo%2Fcalmscape)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/takboo/calmscape)
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/takboo/calmscape)

### GitHub Pages 自动部署（CD）

1. Fork 本仓库（或推送代码到 `main` 分支）。
2. 打开仓库 **Settings → Pages**，将 **Source** 设置为 **GitHub Actions**。
3. 每次推送到 `main` 且涉及 `index.html`、`styles.css`、`src/**` 或 [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml)（或手动触发 `workflow_dispatch`）时，工作流会先执行文档与单元测试门禁，再仅发布静态运行时文件（`index.html`、`styles.css`、去除 `README.md` 后的 `src/` 及 `.nojekyll`）。

> 任意静态文件托管服务（Nginx、Caddy、Cloudflare Pages、对象存储等）均可零构建直接部署，只需发布 `index.html`、`styles.css` 与 `src/`。

## 快速启动

使用任意本地静态 HTTP 服务器托管仓库根目录即可运行（原生 ES Modules 与 `AudioWorklet` 需经由 HTTP 访问）：

```sh
python3 -m http.server
# 或通过 mise 任务运行：
mise run serve
```

在浏览器访问 [http://localhost:8000](http://localhost:8000) 即可使用。

## 目录结构

- [index.html](index.html) / [styles.css](styles.css) — 静态入口页与零 `backdrop-filter` 光窗哑光样式
- [src/](src/README.md) — 应用主控、状态与场景预设、双语文案、[程序化音频引擎](src/audio/README.md)（[音乐](src/audio/music/README.md) / [环境音](src/audio/ambience/README.md)）与[界面视觉](src/ui/README.md)
- [tests/](tests/README.md) — 零依赖 Node.js（`node:test`）纯逻辑单元测试套件（状态、PRNG、乐理、雷暴元数据、双语文案、氛围渲染器、Chrome 启动辅助）
- [tools/](tools/README.md) — 零依赖 Node.js + 系统 Chrome CDP 离线渲染、声学分析、UI 冒烟截图与 EGM 文档门禁脚本
- [.github/workflows/](.github/workflows/) — 自动化 [CI](.github/workflows/ci.yml)（文档、单测、离线渲染与 UI 冒烟）与 [GitHub Pages CD](.github/workflows/deploy-pages.yml) 工作流
- [docs/README.md](docs/README.md) — EGM 治理文档索引（L1 权威文档 / L2 活跃计划 / Backlog / L3 探索 RFC）
- [AGENTS.md](AGENTS.md) — 仓库开发与代理协作红线

## 质量门禁与验证命令

全部验证命令仅使用 Node.js 内置模块与系统工具，零 npm 依赖：

```sh
# 文档链接、锚点与 EGM 结构门禁
node tools/check-docs.mjs

# 纯逻辑单元测试（需 Node.js >= 22.12，零 Chrome 依赖）
node --test tests/*.test.mjs

# 通过 mise 运行默认本地门禁（文档门禁 + 纯逻辑单测）
mise run check

# 离线渲染确定性测试（依赖本机 Chrome / Chromium）
node --test tools/render.test.mjs
```

完整变更面验证矩阵与声学验收基线见 [docs/workflow.md](docs/workflow.md)。

## 开源许可

本项目基于 [MIT License](LICENSE) 开源。
