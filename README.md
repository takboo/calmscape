# Calmscape · 沿途

[简体中文](README.zh-CN.md) · [Start at the harbour](https://takboo.github.io/calmscape/) · [Visit the original eight rooms](https://takboo.github.io/calmscape/classic.html)

A boat is making its way into the harbour. Turn on the radio, slide the wooden window open and listen to the water come a little closer. Pick up a postcard when you feel like going somewhere else.

![Moonlight on the harbour, a radio and a lamp by the window](docs/assets/journey.png)

Nine paintings, each with its own live score. The browser draws the scene, makes the sounds around you and plays the music as you go. You can listen while you work. Every now and then, look up to see what made that sound.

## Settle in

- **Listen.** Click the radio or press Space to play or pause. Hold the case, tap its handle or press R to bring it closer. The three knobs control music, surroundings and overall volume, from left to right. Press the brass bird to take a tune with you. The return key on the radio brings back the local music.
- **Travel.** Tap the postcard on the stand to visit the next place. Hold it for a closer look. The small photo on the desk takes you back. Tap the postmark, swipe across the card or press P to see all nine. Number keys 1–9 take you straight there.
- **Write.** Tap the pencil or press M to leave a letter for tomorrow. Press the stamp and wait for the red postmark. When you come back, open the envelope and tap the photo. An unstamped draft stays under the pencil until you close the page.
- Tab to an object and try the arrow keys, Enter or Space. Escape puts it down. The scenes respect reduced motion.

<details>
<summary>Browse the nine postcards and their music</summary>

| Key | Place | Live score | Within reach |
| --- | --- | --- | --- |
| 1 | 归航 · Harbour | 灯影 | Sliding window and lamp |
| 2 | 听潮 · Lighthouse | 隔雾 | Mist on the round window |
| 3 | 夏渡 · Ferry landing | 南风 | Wind bell and curtain |
| 4 | 青岚 · Mountain station | 半句 | Wooden sign and puddles |
| 5 | 枫庭 · Maple courtyard | 回音 | A cup of tea |
| 6 | 青溪 · Stream | 鱼书 | The surface of the water |
| 7 | 雪舍 · Snowbound cabin | 围炉 | A log fire |
| 8 | 静室 · Quiet room | 一笔 | Sand and a stone |
| 9 | 雨巷 · Rainy lane | 晚归 | Bamboo blind |

</details>

## The original rooms

Open the postcards and tap the paper boat at the top left to cross between [沿途](https://takboo.github.io/calmscape/) and [檐下](https://takboo.github.io/calmscape/classic.html). The boat opens another page, so stamp any letter you want to keep before you leave. The [original rooms](docs/assets/home.png) still have their eight recordings. Open **…** there for your music library, live synthesis presets, sleep timer and headphone surround.

No account is needed. The app only requests files from its own site. The new rooms remember your lamp, window and one stamped letter in your browser. The original rooms still read your existing library. Letters and imported files stay on your device. Listening works with storage disabled, though you may lose a letter or be unable to save a new track.

## Run locally

Serve the repository root and open [the local site](http://127.0.0.1:8000/). The site uses native ES modules, CSS, Canvas and Web Audio. No npm install or build step is required.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

To take either edition offline, use Node.js 22.12 or later and fresh output paths.

```sh
node tools/release.mjs renders/calmscape renders/Calmscape.html renders/Classic.html
```

Open `Calmscape.html` for the nine paintings or `Classic.html` for the original eight. Each file works on its own. The paper boat connects the web editions only. Local files and hosted pages may have separate browser storage.

## Contributing

Start with the [creative notes](docs/experience.md), then see the [nine paintings](studies/duet/README.md), [original rooms](src/README.md), [verification and deployment](docs/workflow.md) and [documentation index](docs/README.md). See [media notes](assets/README.md) for the origins of the art and recordings. Code is licensed under the [MIT License](LICENSE).
