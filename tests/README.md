# `tests/` — 无 Chrome 纯逻辑单元测试

基于 Node.js 内置 `node:test` 与 `node:assert/strict` 的零依赖单元测试套件，直接通过原生 ESM 语法检测导入纯逻辑模块（需 Node.js `>= 22.12`），无需 `package.json`、浏览器或 Web Audio 环境。

## 测试文件

- `state.test.mjs` — 覆盖 [src/state.js](../src/state.js) 的感知音量曲线（`db` / `level` / `sliderFor`）、4 种音乐模式预设、6 个内置场景预设，以及 `merge()` 的向后兼容合并、数值裁剪、非有限数拒绝、枚举校验与 `custom` 数组清洗。
- `rng.test.mjs` — 覆盖 [src/audio/rng.js](../src/audio/rng.js) 的同种子确定性、32 位无符号种子归一化、异种子分歧性以及 `next` / `range` / `int` / `pick` / `normal` / `wait` / `seed` 的值域边界。
- `theory.test.mjs` — 覆盖 [src/audio/music/theory.js](../src/audio/music/theory.js) 的和声确定性、E3–B4 声部音域、相邻音程间距约束、Bass C2–B2 音域、C5–C6 五声旋律、标签格式及第 30 小节近关系五度 `ii7–V9` 转调桥段。
- `i18n.test.mjs` — 覆盖 [src/i18n.js](../src/i18n.js) 的中英查询、默认中文回退、未知键原样返回，以及 `src/state.js` 全部场景/模式/乐器/环境层/参数/枚举键的双语文案完备性。
- `thunder.test.mjs` — 覆盖 [src/audio/ambience/thunder.js](../src/audio/ambience/thunder.js) 的只读 `onThunder` 元数据（`t0` / `soundAt` / `delay` / `dist` / `side` / `peak`）、按距离延迟调度、同种子确定性与异种子分歧、默认 no-op 回调兼容性以及仅在近雷（`dist < 0.45`）创建 `bandpass` 霹雳滤波器。
- `atmosphere.test.mjs` — 覆盖 [src/ui/atmosphere.js](../src/ui/atmosphere.js) 的色板辅助导出（`inkFor` / `inkRgbFor` / `baseFor`）、WebGL 着色器编译失败与 `webglcontextlost` 时向独立 `#fx` 2D 画布的无缝回退、`prefers-reduced-motion` 下 `webglcontextrestored` 的单帧重绘、播放态减弱动态能量清零、无 `refresh.thunder` 调用时不自发乱闪、近/远雷区分与减弱动态静态封顶、`refresh.bell()` 晨光浴收敛以及非播放态过渡结束后无常驻定时器泄漏。
- `chrome.test.mjs` — 覆盖 [tools/chrome.mjs](../tools/chrome.mjs) 的 `resolveChromePath`（`CHROME_PATH` 覆盖与空白裁剪、`darwin`/`linux`/`win32` 候选路径探测、缺失二进制报错）与 `chromeArgs`（macOS / 非 CI Linux 保持默认参数、Linux `CI` 或 `CHROME_NO_SANDBOX=1` 附加沙箱与 SwiftShader 参数、末尾始终为 `about:blank`）。

## 运行命令

```sh
# 直接运行纯逻辑单元测试（与依赖 Chrome 的 tools/render.test.mjs 隔离）
node --test tests/*.test.mjs

# 或通过 mise 任务入口运行
mise run test:unit
mise run check
```
