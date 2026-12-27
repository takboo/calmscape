# 独立氛围绘制

[atmosphere.js](atmosphere.js) 为合成预设提供 WebGL 和 Canvas 2D 绘制，导出 `atmosphere(canvas, read, opts)` 及色板辅助函数 `inkFor`、`inkRgbFor` 和 `baseFor`。可单独执行 `node --test tests/atmosphere.test.mjs` 验证绘制回退、减少动态、雷声提示和休止时机。

这段绘制不在网站和离线版的模块依赖里。修改八张明信片的场景、触摸或取景，请看[场景舞台](../places/README.md)。
