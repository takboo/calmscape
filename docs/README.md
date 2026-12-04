# 文档索引（Calmscape）

## L1 权威模块文档（当前磁盘真实状态）

| 模块 | 入口 |
| :--- | :--- |
| 仓库总览、核心原则与协作红线 | [README.md](../README.md) · [README.zh-CN.md](../README.zh-CN.md) · [AGENTS.md](../AGENTS.md) |
| 工程验证流程、证据矩阵与验收基线 | [docs/workflow.md](workflow.md) |
| 应用源码总览（主控 / 状态预设 / 快捷键 / 文案） | [src/README.md](../src/README.md) |
| Web Audio 程序化音频引擎总览（信号流 / 母带 / Worklet） | [src/audio/README.md](../src/audio/README.md) |
| 音乐引擎（乐理 / 调度 / 乐器合成 / Tape） | [src/audio/music/README.md](../src/audio/music/README.md) |
| 环境音合成与自定义音频持久化 | [src/audio/ambience/README.md](../src/audio/ambience/README.md) |
| 极简界面、背景氛围与提示音 | [src/ui/README.md](../src/ui/README.md) |
| 无 Chrome 纯逻辑单元测试 | [tests/README.md](../tests/README.md) |
| 离线渲染、声学分析与治理工具 | [tools/README.md](../tools/README.md) |

## L2 活跃实施计划（按需创建，结算即删）

- 当前无活跃的 L2 计划。未立项候选项见 [docs/backlog.md](backlog.md)。

## 未立项候选池（Backlog）

- [docs/backlog.md](backlog.md) — 记录尚未承诺的改进构想、待决设计问题与探针依赖（既非 L1 事实，也非已立项 L2 计划）。

## L3 探索性 RFC（`EXPLORATORY / UNVERIFIED`）

| RFC | 唤醒 / 退场条件 |
| :--- | :--- |
| *（暂无）* | — |

> **EGM 分层规则**：
> 1. **L1 权威文档**（`README.md`、`src/**/README.md`、`tests/README.md`、`tools/README.md`、`docs/*.md`）：仅记录经核实的当前磁盘状态。
> 2. **L2 活跃计划**（`docs/plans/<slug>.md`）：仅为已承诺的 Level 2 目标创建；完成后将持久契约沉淀入 L1，并在同一提交中删除该 L2 文件及本页索引条目。
> 3. **未立项候选池**（`docs/backlog.md`）：仅存放未承诺的候选项。
> 4. **L3 探索性 RFC**（`docs/design/rfc-*.md`）：绝不作为实施规格使用；必须携带 `EXPLORATORY / UNVERIFIED` 横幅与强制退场条件，并在采纳、否决或过期后立即删除。
