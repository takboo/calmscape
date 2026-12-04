# Calmscape

工作专注用的程序化 Lofi / 环境音混音器。纯静态站点（`index.html` + 原生 ES Modules + CSS），无需构建、无外部依赖，所有内置音乐与环境音均通过 Web Audio API 实时程序化合成，并支持导入本地音频文件无缝循环播放。

## 核心原则

1. **安静优先**：默认处于“低存在感、能柔和遮蔽环境噪声”的响度与偏暗频谱，默认鼓组为“轻”或关闭。
2. **自由组合与自定义**：每一层环境音与乐器均支持独立开关、音量与音色调节；支持导入本地音频作为环境层或替代音乐通道。
3. **零版权、零网络依赖**：内置声音全部程序化实时生成，无音频素材包、不发起外网请求、无循环接缝。
4. **零依赖、零构建**：仅使用原生 HTML / CSS / ES Modules，`python3 -m http.server` 即可运行；辅助工具仅使用 Node.js 内置模块与系统命令。
5. **音质可度量**：音频引擎兼容 `OfflineAudioContext`，可通过命令行离线导出 WAV 并用 `ffmpeg` 进行响度、真峰值与频谱验收。

## 快速启动

```sh
python3 -m http.server
```

在浏览器访问本地静态地址（如 `http://localhost:8000`）即可使用。

## 目录总览

- [index.html](index.html) / [styles.css](styles.css) — 静态入口页与极简视觉样式
- [src/](src/README.md) — 应用主控、状态与场景预设、双语文案，以及 [音频引擎](src/audio/README.md) 与 [界面视觉](src/ui/README.md)
- [tests/](tests/README.md) — 零依赖 Node.js（`node:test`）纯逻辑单元测试套件（状态、PRNG、乐理、双语文案）
- [tools/](tools/README.md) — 零依赖 Node.js + 系统 Chrome CDP 离线渲染、声学分析、UI 截图与文档门禁脚本
- [docs/README.md](docs/README.md) — EGM 治理文档索引（L1 权威文档 / L2 活跃计划 / Backlog / L3 探索 RFC）
- [AGENTS.md](AGENTS.md) — 仓库开发与代理协作红线

## 常用验证命令

```sh
# 文档链接、锚点与 EGM 结构门禁（零 npm 依赖）
node tools/check-docs.mjs

# 纯逻辑单元测试（零 npm / 零 Chrome 依赖）
node --test tests/*.test.mjs

# 离线渲染可复现性测试（依赖本机已安装 Google Chrome）
node --test tools/render.test.mjs
```

完整变更面验证矩阵与验收基线见 [docs/workflow.md](docs/workflow.md)。
