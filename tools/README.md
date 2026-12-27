# 验证与导出工具

从仓库根运行。使用 Node.js 22.12 或更新版本内置模块。命令组合、验收标准及发布权限见[验证流程](../docs/workflow.md)。

## 发布文件

```sh
node tools/release.mjs renders/calmscape renders/Calmscape.html
node tools/ui-shot.mjs renders/ui renders/calmscape/ renders/Calmscape.html
```

[release.mjs](release.mjs) 需要一个全新的网站目录，可以再指定一个目录外的全新 HTML 路径。只传第一个参数时只导出网站。工具拒绝复用已有目的地、链接输入和未知的模块路径。网站直接复制原始文件，包含空的 `.nojekyll`。独立 HTML 通过 import map 内嵌模块，工作线程和音频处理器使用自包含地址，音画以同一组字节嵌入。生产网页不需要先运行这个命令。

- 依赖从 [main.js](../src/main.js) 开始。使用静态相对导入，用 `new Worker(new URL(..., import.meta.url))` 或 `addModule(new URL(..., import.meta.url))` 直接传入脚本位置。避免可选链和运行时拼接路径。检查由 V8 解析源码，不执行应用。新增样式、工作线程或场景素材要同步调整导出范围、[测试](../tests/release.test.mjs) 和[素材说明](../assets/README.md)。
- [ui-shot.mjs](ui-shot.mjs) 的三个可选参数依次为截图目录、网页入口和独立 HTML，入口必须位于仓库内。省略入口时检查根目录源码。用 [ui-driver.mjs](ui-driver.mjs) 检查首屏请求、画幅、操纵、音频输出、窄屏和减少动态效果。网页检查还覆盖关灯和转屏重试、火力重印、长按游鱼、关着音乐换景和曲库解码失败。指定独立 HTML 时也会在断网状态直接用文件打开。
- [chrome.mjs](chrome.mjs) 用临时配置启动无头 Chrome，静态服务绑定 `127.0.0.1` 的临时端口，核对真实路径。可传 `CHROME_PATH` 指定浏览器。测试不会访问日常浏览器的曲库。

## 声音与文档

- [render.mjs](render.mjs) 调用 [render.html](render.html) 在 Chrome 的离线音频上下文中合成双声道 48 kHz、16 位 PCM WAV。可用 `--scene`、`--layer`、`--music` 之一指定合成预设、环境层或演奏风格。可另传 `--seconds`、`--seed`、`--overrides` 和 `--out`。[render.test.mjs](render.test.mjs) 检查离线结果，也在实时音频上下文里检查延后解码、暂停换曲与恢复起音。
- [analyze.sh](analyze.sh) 用 FFmpeg 和 Python 3 分析响度、峰值、直流偏移和削波，生成频谱图。[stems.sh](stems.sh) 按层、风格和声部渲染，[bands.sh](bands.sh) 比较频带及立体声相关性。这里的预设和八份录音分开核对。
- [check-docs.mjs](check-docs.mjs) 依据 [egm-docs.config.json](../egm-docs.config.json) 核对本地链接、锚点、文档索引和目录说明。
