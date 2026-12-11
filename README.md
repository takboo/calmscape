<div align="center">

<img src="docs/assets/logo.svg" alt="Calmscape emblem" width="84" height="84">

# Calmscape

**Quiet-first procedural lofi & ambient soundscape mixer — zero dependencies, zero build, 100% Web Audio API.**

English | [简体中文](README.zh-CN.md)

[![CI](https://github.com/takboo/calmscape/actions/workflows/ci.yml/badge.svg)](https://github.com/takboo/calmscape/actions/workflows/ci.yml)
[![Deploy GitHub Pages](https://github.com/takboo/calmscape/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/takboo/calmscape/actions/workflows/deploy-pages.yml)
[![Live Demo](https://img.shields.io/badge/demo-GitHub%20Pages-0f151d?style=flat)](https://takboo.github.io/calmscape/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-2ea043?style=flat)](#quick-start)
[![Web Audio API](https://img.shields.io/badge/Web%20Audio%20API-procedural-47617d?style=flat)](src/audio/README.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat)](LICENSE)

</div>

---

Calmscape is a pure static web app (`index.html` + native ES Modules + CSS) that synthesizes warm, low-presence lofi music and non-looping ambient soundscapes in real time using the browser's Web Audio API. It makes zero external network requests at runtime, requires no bundler or audio sample packs, and also lets you import local audio files with seamless crossfaded looping.

## Preview

![Calmscape — Fireside cabin scene (English)](docs/assets/preview-fireside-en.jpg)

| Rainy desk scene (Chinese UI) | Tuning drawer & scene mixer |
| :---: | :---: |
| ![Calmscape — Rainy desk scene](docs/assets/preview-rain-zh.jpg) | ![Calmscape — Tuning drawer](docs/assets/preview-drawer.jpg) |

## Core Principles & Features

- **Quiet-First Procedural Synthesis** ([`src/audio/`](src/audio/README.md)):
  - **5 procedural instruments** ([`src/audio/music/`](src/audio/music/README.md)) — Electric Piano (dual-carrier FM), Pad, Bass, Drums, and Melody — driven by a voice-leading harmony engine (`theory.js`), humanized 16th-note swing scheduler, analog-style Tape chain (wow/flutter, `tanh` saturation, shelving & warmth LPF, 35 Hz HPF), and procedural stereo IR reverb (`18 ms` pre-delay, `2.8 s` darkening decay).
  - **8 non-looping ambient layers** ([`src/audio/ambience/`](src/audio/ambience/README.md)) — Rain, Thunder, Wind, Ocean, Fireplace, Stream, Night insects, and Noise — powered by custom `AudioWorklet` processors (`calmscape-noise`, `calmscape-impulses`, `calmscape-bubbles`) and a seedable PRNG (`rng.js`).
  - **Acoustic & playback safeguards**: 40 Hz 4th-order HPF on the ambient bus (preventing sub-bass ear pressure), master glue compressor + limiter, click-free `setTargetAtTime` parameter smoothing across all controls, and a Web Worker lookahead scheduler (`2 s` window when backgrounded) for uninterrupted playback.
- **Custom Local Audio Import** ([`src/audio/ambience/custom.js`](src/audio/ambience/README.md)):
  - Drop or select local audio files for seamless looping via a **3 s equal-power crossfade** (clips `≥ 8 s`; native loop for shorter clips) with a distance low-pass filter.
  - Use any imported track as an ambient layer or replace the music channel with optional Tape coloring.
  - Stored entirely on-device: raw audio blobs in `IndexedDB` (`calmscape-library`, store `files`) and mixer/scene state in `localStorage` (`calmscape.v1`) with lazy decoding and JSON scene import/export.
- **Aperture Stage, Tactile Sill & Audio-Visual Sync** ([`src/ui/`](src/ui/README.md)):
  - Dual-layer architectural Aperture backdrop: `#sky` runs a downscaled WebGL 1.0 organic mesh-gradient & silk-veil shader (with automatic independent 2D fallback on `#fx` if WebGL is unavailable or loses context, plus `prefers-reduced-motion` static mode), while `#fx` masks the exterior through 6 scene-specific morphing window silhouettes (900 ms 48-point isomorphic morph), directional room-wall spill, restrained interior micro-phenomena (sparse 1–3 glass condensation tracks, hearth sparks, lunar sea bands, etc.), paused frosted mist, and a descending matte shutter during sleep fade-out.
  - True event-driven audio-visual sync & zero-idle overhead: `thunder.js` emits read-only `onThunder` metadata so visual cloud blooms and cast mullion shadows lead distant rumble by up to `2.5 s`; Pomodoro bells trigger a synchronized 4.0 s golden dawn wash; paused resting states settle to 0 fps with zero animation timers.
  - Matte dark-wall sill controls (zero `backdrop-filter`): recessed tactile plunger play switch with a 280 ms dual-blade Play ↔ Pause SVG morph, persistent hardware-channel dock (click detents, hover/long-press/focus popovers, scroll-wheel 3% volume nudging), 6-aperture silhouette scene rail with sliding indicator, 5 s idle chrome fade-out during playback, bilingual `zh`/`en` UI, and global keyboard shortcuts (`Space` play/pause, `M` mute, `1`–`6` scenes, `[` / `]` master volume, `Esc` dismiss popovers/drawer).
- **Measurable Offline Rendering** ([`tools/`](tools/README.md)):
  - `createEngine(ctx, { seed })` has zero DOM references and runs inside `OfflineAudioContext` with deterministic floating-point summing (`route()` / `finishRoutes()`), enabling reproducible WAV renders (`tools/render.mjs`) and `ffmpeg` LUFS / true-peak / spectral verification.

### Built-in Scenes & Music Modes

| Scene | Default Music Mode | Default Active Ambience |
| :--- | :--- | :--- |
| **Rainy desk** (`rain-desk`) | `ambient-focus` (42%) | Rain (42%), Thunder (40%, `occasional`) |
| **Fireside cabin** (`fire-cabin`) | `piano-night` (40%) | Fireplace (45%), Wind (15%, low pitch) |
| **Ocean at night** (`ocean-night`) | `ambient-focus` (40%) | Ocean (42%), Night insects (30%) |
| **Forest stream** (`forest-stream`) | `off` | Stream (50%), Wind (10%) |
| **Deep focus** (`deep-focus`) | `off` | Noise (45%, `brown`) |
| **Classic lofi** (`classic-lofi`) | `lofi-chill` (50%) | Rain (25%) |

| Music Mode | Default BPM | Default Instruments | Character |
| :--- | :---: | :--- | :--- |
| `ambient-focus` | 56 | Pad, E-Piano, Melody | Sparse sustained chords, gentle upper-voice ornaments, 12% melody density |
| `lofi-chill` | 72 | All 5 (drums `light`) | Classic boom-bap groove variants with occasional soft rim fills |
| `piano-night` | 64 | E-Piano, Bass | Intimate late-night electric piano & warm sub bass |
| `off` | — | None | Ambience or custom imported music only |

## Live Demo & One-Click Deploy

- **Live Demo**: **[https://takboo.github.io/calmscape/](https://takboo.github.io/calmscape/)**

### One-Click Static Hosting

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ftakboo%2Fcalmscape)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/takboo/calmscape)
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/takboo/calmscape)

### GitHub Pages Auto-CD

1. Fork this repository (or push to `main`).
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. On every push to `main` touching `index.html`, `styles.css`, `src/**`, or [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) (or via manual `workflow_dispatch`), GitHub Actions runs the verification gates and publishes only the static runtime files (`index.html`, `styles.css`, `src/` without `README.md`, plus `.nojekyll`).

> Any static host (Nginx, Caddy, Cloudflare Pages, S3, etc.) works out of the box with **zero build command** — serve `index.html`, `styles.css`, and `src/`.

## Quick Start

Serve the repository root with any local static HTTP server (native ES Modules + `AudioWorklet` require HTTP rather than `file://`):

```sh
python3 -m http.server
# or via mise:
mise run serve
```

Then open [http://localhost:8000](http://localhost:8000) in a modern browser.

## Repository Structure

- [index.html](index.html) / [styles.css](styles.css) — Static entry page and matte zero-`backdrop-filter` Aperture & sill UI styles
- [src/](src/README.md) — Application orchestration, state & scene presets, bilingual copy, [procedural audio engine](src/audio/README.md) ([music](src/audio/music/README.md) / [ambience](src/audio/ambience/README.md)), and [visual atmosphere & UI](src/ui/README.md)
- [tests/](tests/README.md) — Zero-dependency `node:test` pure-logic unit tests (state, PRNG, music theory, thunder metadata, i18n, atmosphere renderer, Chrome launcher helpers)
- [tools/](tools/README.md) — Zero-dependency Node.js + Chrome CDP offline WAV rendering, acoustic analysis, UI smoke capture, and EGM doc gate
- [.github/workflows/](.github/workflows/) — Automated [CI](.github/workflows/ci.yml) (docs, unit tests, deterministic render, UI smoke) and [GitHub Pages CD](.github/workflows/deploy-pages.yml)
- [docs/README.md](docs/README.md) — EGM documentation index (L1 authoritative docs, L2 plans, backlog, L3 RFCs)
- [AGENTS.md](AGENTS.md) — Repository engineering red lines and collaboration contract

## Verification & Quality Gates

All checks use Node.js built-ins and system tools with zero npm dependencies:

```sh
# EGM documentation links, anchors & structure gate
node tools/check-docs.mjs

# Pure-logic unit tests (Node.js >= 22.12, no browser required)
node --test tests/*.test.mjs

# Default local gate via mise (docs + unit tests)
mise run check

# Deterministic offline WAV rendering test (requires local Chrome/Chromium)
node --test tools/render.test.mjs
```

See [docs/workflow.md](docs/workflow.md) for the complete change-surface verification matrix and acoustic quality baselines.

## License

Released under the [MIT License](LICENSE).
