# 八景舞台

[book.js](book.js) 的 `scenes` 是按明信片排列的可变数组。每景带邮戳路径 `stamp` 和独立的曲号 `song`。归航、听潮的曲号依次为 1、0。[views.js](views.js) 记录八景的横竖图尺寸、取景范围与物件坐标。

## 页面接口

[stage.js](stage.js) 导出 `createStage(room, callbacks)`。页面提供带 `data-atlas` 的 `#room`、空的 `#scene`、收音机 `#set` 及其 `#power`、`#tuner`、`#dialFace` 和明信片 `#place`。舞台挂载画布、道具和解码成功的图片。样式见 [styles.css](../../styles.css)。

- `await stage.prepare(id)` 等待目标画幅和所需道具。调用方核对仍是最后一次选择，再同步执行 `stage.update({scene: id, opening, touch, playing})` 并更新声音。首次更新也遵循这一顺序。准备失败会拒绝 Promise，重试可再次调用 `prepare`。
- `onOpening(value)` 将开度交回页面，页面记下开度并调用 `stage.adjust(value)`。舞台还会调用 `onTouch(value)`、`onWind(value)`、`cue(kind, strength)` 和 `hint(text)`。页面用 `--touch` 同步炉火和竹帘的室内明暗。
- 打开相册时，页面设置 `photo.src = asset('cards/'+scene.id+'.webp')` 并调用 `stage.print(photo, scene)`。雪舍按当前火力在同一张卡片画布上重印炉火。

## 画面与手势

[art.js](art.js) 按画幅合并重复的图片请求。转屏时会立即准备新画幅，旧图在等待中继续覆盖房间，灯光或转屏图片解码失败时，舞台调用 `onError(error, retry)`。页面可重试这次选择。`onClearError(retry)` 只撤回对应提示，重新选灯时 `onClearError()` 清除上一次的提示。灯图在指针靠近、键盘聚焦或点击台灯时准备。海边三景共用渡船，夏渡另需船票，竖屏也用横图上的布纹。

长窗、雾面、海面和布帘分别由 [sash.js](sash.js)、[mist.js](mist.js)、[seascape.js](seascape.js)、[weather.js](weather.js) 绘制。[maple.js](maple.js)、[stream.js](stream.js)、[snow.js](snow.js)、[still.js](still.js)、[alley.js](alley.js) 处理各自的绘制和输入，雪舍与卡片共用 [firelight.js](firelight.js)。手势和绘制共用同一个取景变换。离开后再回到静室，已画的沙纹在本次页面内保留。播放暂停时，手留在青溪水面上，鱼仍会靠近。雪舍的炉火和雨巷的卷帘使用纵向滑块语义，方向键调节，Home 和 End 到达两端。其余内陆物件响应回车或空格。

在仓库根目录执行 `node --test tests/places.test.mjs`，检查清单、素材、画幅依赖、并发、失败和重试。交互复演见[檐下](../../docs/experience.md)。
