# 代理协作与工程红线（Calmscape）

1. **权威文档与 EGM 纪律**：
   - 就近目录的 `README.md`（遵循 **EGM / Elephant-Goldfish Model**：零历史假设，只描述当前经磁盘核实的真实状态）与 [docs/README.md](docs/README.md) 是架构与运维的单一事实来源。
   - 任何代码改动涉及目录职责、公共接口或验证命令时，必须在同一提交中同步更新对应的 L1 `README.md` 与 [docs/workflow.md](docs/workflow.md)。

2. **用户数据与本地持久化安全**：
   - 浏览器端持久化状态保存在 `localStorage`（键名 `calmscape.v1`）与 `IndexedDB`（库名 `calmscape-library`，对象存储 `files`）。
   - 所有状态字段与预设结构演进必须向后兼容（通过 `src/state.js` 中的 `merge()` 安全合并已知字段与缺省值），**严禁破坏性重置或清空用户已保存的场景与自定义音频库**。

3. **音频引擎与运行边界红线**：
   - **严禁咔嗒/爆音**：所有运行时 `AudioParam` 变更必须通过 `setTargetAtTime` 平滑过渡（见 `src/audio/nodes.js` 的 `target()`），禁止直接赋值 `.value` 造成突变。
   - **离线渲染与可复现性**：`src/audio/engine.js`（`createEngine(ctx, { seed })`）不得直接引用 `window` 或 DOM，必须兼容任意 `BaseAudioContext`（含 `OfflineAudioContext`）；所有合成随机源必须来自可播种 PRNG（`src/audio/rng.js`），离线多输入汇合必须经由 `route()` / `finishRoutes()` 保持确定性浮点求和顺序。
   - **纯前端零网络边界**：应用运行时不得发起任何外网请求或加载远程资源；本地开发工具（`tools/chrome.mjs`）仅绑定 `127.0.0.1` 并拒绝越出仓库根目录的文件访问。

4. **最小攻击面与反膨胀（YAGNI）**：
   - **严格零 npm 依赖、零构建**：本项目是纯静态原生 ESM + CSS 站点，辅助脚本仅使用 Node.js 内置模块与系统工具（Chrome / ffmpeg / python3）。未经用户明确批准，**严禁引入 `package.json` 第三方依赖、打包器或前端框架**。
   - 优先复用现有节点、状态模型与收敛分支，避免叠加冗余子状态机或缓存层；超过 `150` 行非测试净增/总改动的 diff 须审视其必要性，同时禁止为压行数牺牲可读性。
   - 每次提交前须按 [docs/workflow.md](docs/workflow.md) 的变更面矩阵运行对应验证命令；未经用户明确批准，严禁 `git push`、打 tag 或发布部署。

<!-- prod-skills:default-workflow:start -->
## 默认自动驾驶交付路由（`prod-ship`）

- 当自然语言请求要求实现非平凡功能、重构或缺陷修复时（无需显式输入斜杠命令），默认按 `prod-ship`（若已安装）推进：主会话保持架构与协调者高度，将实现与独立只读审阅分别委派（严禁开发与审阅直连），自动串联 `prod-audit` → `prod-settle` → `prod-verify` → `prod-gate`，并在获得明确授权前停在 commit/push 之前。若当前宿主未安装其中某项技能，则使用可用工具直接遵守同样的读写分离、`docs/workflow.md` 矩阵验真与提交前止步纪律，并如实报告缺失技能或隔离降级。
- 小型 Level 0 缺陷或文档修正保持轻量（`prod-repro` → `prod-verify`，无须 L2 计划仪式）；当任务仅授权定位/诊断时，交付结论后严格停在诊断边界，不修改生产代码。
<!-- prod-skills:default-workflow:end -->
