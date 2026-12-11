# 工程验证流程与证据矩阵

## 证据等级

| 等级 | 能证明什么 | 不能证明什么 |
| :--- | :--- | :--- |
| **Local Behavioral** | 指定输入与故障路径下的本地模块/脚本行为 | 真实浏览器交互、外部环境或主观听感 |
| **Browser E2E** | 真实浏览器（含 Headless Chrome CDP）中的页面渲染、离线音频渲染或控制台无报错 | 跨浏览器差异（如 Safari）或主观听感 |
| **Real Integration** | 命名目标环境/外部依赖（如 ffmpeg 声学分析链路）上的真实行为 | 其他运行环境或未覆盖场景 |
| **Human Acceptance** | 人工实际操作、听感、跨浏览器与性能走查记录 | 未走查的边界与未记录范围 |

## 变更面验证矩阵

仅登记本仓库真实存在且已验证的命令；改动涉及多个目录或其调用方时，取所有匹配行的并集执行。

| 变更面 | 必跑命令 | 关键失败断言 | 证据等级 |
| :--- | :--- | :--- | :--- |
| 文档与治理结构（`docs/`、`**/README.md`、`README.zh-CN.md`、`AGENTS.md`） | `node tools/check-docs.mjs` | 零失效本地链接、合法 `#anchor` 锚点、必需模块 `README.md` 非空、零孤儿 RFC | Local Behavioral |
| CI/CD 工作流（`.github/workflows/`） | `node tools/check-docs.mjs && node --test tests/*.test.mjs`（并做 YAML 语法校验） | 工作流语法合法、文档与零浏览器单测门禁通过；Chrome 启动参数与路径解析单测（`tests/chrome.test.mjs`）全绿 | Local Behavioral |
| 音频引擎与离线渲染（`src/audio/`、`src/state.js`、`tools/render.*`、`tools/chrome.mjs`） | `node --test tools/render.test.mjs` | 同 `seed` 两次离线渲染 WAV 的 SHA-256 完全一致，不同 `seed` 结果不同（需本机系统 Chrome/Chromium） | Browser E2E |
| 声学响度与频谱调校（`src/audio/` 音色/电平参数调整） | `node tools/render.mjs --scene rain-desk --seconds 30 --seed 1 --out renders/rain-desk.wav && sh tools/analyze.sh renders/rain-desk.wav` | 输出完整 16-bit WAV；满足下方声学质量基线（需 Chrome + ffmpeg；验后清理 `renders/`） | Real Integration |
| 界面与交互（`index.html`、`styles.css`、`src/main.js`、`src/i18n.js`、`src/ui/`、`tools/ui-shot.mjs`） | `node tools/ui-shot.mjs renders/ui && node --test tests/atmosphere.test.mjs` | 桌面/移动端多状态截图正常产出且最终输出 `console: clean`（任意未捕获异常或控制台 warning/error 将使 `tools/ui-shot.mjs` 以非零退出码失败；需 Chrome；验后清理 `renders/ui`），同时纯逻辑单测覆盖 WebGL 失败/上下文丢失时的独立 `#fx` 2D 回退、恢复重绘、`prefers-reduced-motion` 音频能量清零、事件驱动雷闪/晨光浴以及非播放态静置零定时器泄漏 | Browser E2E + Local Behavioral |
| 纯逻辑单元测试（`src/state.js`、`src/audio/rng.js`、`src/audio/music/theory.js`、`src/audio/ambience/thunder.js`、`src/i18n.js`、`src/ui/atmosphere.js`、`tools/chrome.mjs`、`tests/`） | `node --test tests/*.test.mjs` | 感知音量曲线与 `merge()` 无损兼容、PRNG 确定性与值域、和声声部间距/音域/五度转调、雷暴 `onThunder` 光声延迟元数据与确定性（`tests/thunder.test.mjs`）、双语文案完备性、光窗氛围渲染器色板查询/2D 回退/上下文恢复/减弱动态清零/事件联动与静置收敛（`tests/atmosphere.test.mjs`），以及跨平台 Chrome 路径解析与 Linux CI 参数构造（`tests/chrome.test.mjs`）全部通过（需 Node.js ≥ 22.12，零 Chrome 依赖；亦由 `mise run test:unit` / `mise run check` 调用） | Local Behavioral |

## 声学与功能验收基线

音频合成、场景预设或交互链路改动须满足以下基线：

- **声学指标（Real Integration，`render.mjs` + `analyze.sh` / `bands.sh`）**：
  - 全部内置场景集成响度 **−22 ~ −16 LUFS**，真峰值 **< −1 dBTP**，**0 削波采样**，**DC 偏移 < 0.001**。
  - 音乐频谱：8 kHz 以上能量较 1 kHz 附近低 **≥ 20 dB**（柔和不刺耳），无明显 30 Hz 以下次低频能量。
- **实时播放与跨端体验（Human Acceptance）**：
  - `python3 -m http.server` 打开即用，Chrome 与 Safari 均可播放，控制台无错误/警告。
  - 任意参数拖动、声源开关、场景切换无咔嗒/爆音。
  - 后台标签页连续播放 10 分钟无断音（Web Worker 调度 + 隐藏态 2 s 前瞻窗口）。
  - 自定义音频导入 → 无缝循环 → 刷新页面后仍保留并可播放。
  - M 系列 Mac 开启全部声源层时单核 CPU 占用 **< 15%**。

## 完成定义（Definition of Done）

- 修复缺陷前先记录可复现失败证据，采用最小根因修复。
- 针对确切候选 Git 树运行所有命中的矩阵命令并确认通过。
- 清理临时渲染与截图产物（如 `renders/` 下的测试输出）；在同一提交中更新受影响的 L1 `README.md` 与本矩阵；删除已结算的 L2 计划。
- 若因环境限制（如无 Chrome、未测 Safari 或未人工听感验收）未能达到更高等级证据，必须如实报告未验证缺口。
