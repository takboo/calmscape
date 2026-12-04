# 未立项候选池（Backlog）

> **非权威池**：使用语义化 `kebab-case` ID 记录尚未承诺的改进构想、待决设计问题与外部探针依赖。绝不可将此处条目视为当前 L1 真实状态或已立项的 L2 计划。

## 候选项

### `pure-node-unit-tests`
- **目标**：为不依赖浏览器/Web Audio 的纯逻辑模块（如 `src/state.js` 的 `merge()` / `level()`、`src/audio/rng.js`、`src/audio/music/theory.js`）补充零依赖 `node:test` 单测，使核心状态与乐理回归可在无 Chrome 环境下快速验证。
- **已知边界**：不得引入任何 npm 测试框架，仅使用 Node.js 内置 `node:test` 与 `node:assert/strict`。
- **待决问题 / 探针依赖**：确认覆盖范围及是否统一通过 `node --test` 入口运行。
