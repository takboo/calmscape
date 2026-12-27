# Calmscape

[简体中文](README.zh-CN.md) · [Listen online](https://takboo.github.io/calmscape/)

A boat is making its way into the harbour. Turn on the radio, slide the window open, and listen to the water come a little closer. Pick up a postcard when you feel like going somewhere else.

![A wooden window, a radio and a small boat coming home after dark](docs/assets/home.png)

**Eight places, eight recordings.** Take a favourite piece with you or let each place choose its own. The browser mixes the music with wind, water, fire and the sounds of the things you touch. No account is needed. The app only requests files from its own site. Imported audio stays on your device.

## Settle in

- Click the radio or press Space to play or pause. Turn the dial clockwise or drag the radio up to raise the music. Turn it all the way down to hear the room on its own.
- Pick a postcard or press 1–8. Swipe across the radio or choose a track under **…** to keep it playing as you move. Switch on **音乐跟随场景** to follow the postcards again.
- Under **…** you can balance music and ambience, switch to live synthesis or use a local audio file. Headphone surround affects the surroundings only. It starts off. For comparison, turn off any extra system spatial processing first.
- Tab to an object and try the arrow keys, Enter or Space. Escape closes a panel. The scenes respect reduced motion.
- In the sand garden, leave the radio on and try drawing a line.

<details>
<summary>The postcards and the things within reach</summary>

| Key | Place | Recording | Within reach |
| --- | --- | --- | --- |
| 1 | 归航 · Harbour | 归灯 | Sliding window and lamp |
| 2 | 听潮 · Lighthouse | 雾汐 | Mist on the round window |
| 3 | 夏渡 · Ferry landing | 晴渡 | Wind bell and curtain |
| 4 | 枫庭 · Maple courtyard | 一盏 | A cup of tea |
| 5 | 青溪 · Stream | 石上 | The surface of the water |
| 6 | 雪舍 · Snowbound cabin | 余烬 | A log fire |
| 7 | 静室 · Quiet room | 留白 | Sand and a stone |
| 8 | 雨巷 · Rainy lane | 夜行 | Bamboo blind |

</details>

## Run locally

From the repository root, serve the files and open [the local site](http://127.0.0.1:8000/). The site uses native ES modules, CSS, Canvas and Web Audio. No npm install or build step is required.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

To take all eight places offline, use Node.js 22.12 or later and fresh output paths.

```sh
node tools/release.mjs renders/calmscape renders/Calmscape.html
```

Open the resulting `Calmscape.html` directly in a browser. The web version loads media on demand and needs connectivity for places it has yet to fetch. A local file and a hosted page may have separate browser storage.

Importing a track requires permission to save files in browser storage. If a private window refuses to save a track, try a regular window. The eight recordings and live synthesis work with storage disabled.

## Contributing

Start with the [creative notes](docs/experience.md), then see the [source guide](src/README.md), [verification and deployment](docs/workflow.md) and [documentation index](docs/README.md). See [media notes](assets/README.md) for the origins of the art and recordings. Code is licensed under the [MIT License](LICENSE).
