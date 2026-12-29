<a href="https://goker.dev">
  <img align="right" src="https://raw.githubusercontent.com/gokerDEV/f4player/master/assets/logo-animation.svg" width="44" alt="goker" />
</a>

[![License: MIT](https://img.shields.io/badge/license-MIT-111113.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-111113.svg)](#)
[![Registry: ui.goker.dev](https://img.shields.io/badge/registry-ui.goker.dev-111113.svg)](https://ui.goker.dev)
[![Series: The Return of the Living Dead](https://img.shields.io/badge/series-living%20dead-111113.svg)](https://goker.me/the-return-of-the-living-dead)

# f4player

Zero-dependency HTML5 video player Web Component (`<f4-player>`) + copy-paste React components for **coss ui**, **shadcn/ui**, and **React Spectrum 2** — resurrected from a 2011 Flash (AS3) FLV player.

**[Live Demo & Copy-Paste Docs →](https://gokerdev.github.io/f4player/)**

---

## 4 Ecosystems, One Clean Philosophy

| Ecosystem | Format | Install / Copy-Paste |
| :--- | :--- | :--- |
| **Native HTML** (`index.html`) | `<f4-player>` Web Component | `<script type="module" src="https://unpkg.com/f4player"></script>` or `bun add f4player` |
| **coss ui** (`coss.html`) | Base UI + Tailwind CSS (2 files) | `bunx shadcn@latest add https://ui.goker.dev/r/coss/f4-player.json` |
| **shadcn/ui** (`shadcn.html`) | Radix + Tailwind CSS (2 files) | `bunx shadcn@latest add https://ui.goker.dev/r/shadcn/f4-player.json` |
| **shadcn/ui** (`shadcn.html`) | Base UI + Tailwind CSS (2 files) | `bunx shadcn@latest add https://ui.goker.dev/r/shadcn/f4-player.json` |
| **React Spectrum 2** (`spectrum.html`) | `@react-spectrum/s2` (2 files) | Copy `registry/shared/use-f4-player.ts` + `registry/spectrum/f4-player.tsx` |

All three React variants share one zero-dependency headless hook (`registry/shared/use-f4-player.ts`) and ship with `classic-2011`, `modern`, and `minimal` themes using each library's native dark/light defaults (including React Spectrum 2 `Button variant="premium"`).

---

## Native `<f4-player>` Quick Start

```html
<script type="module" src="https://unpkg.com/f4player"></script>

<f4-player
  src="https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-720p.mp4"
  poster="https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-HD.jpg"
  skin="classic-2011"
></f4-player>
```

### Built-in Themes
- `classic-2011` — faithful slanted recreation of the original 2011 Flash skin
- `modern` *(default)* — dark/light aware floating control bar
- `compact` — tighter floating control bar for docs and embeds
- `minimal` — razor-thin progress line + essential controls only

### Optional Lazy Streaming Adapters (HLS & FLV / MPEG-TS)

```ts
import { F4PlayerElement } from 'f4player';
import { createHlsAdapter } from 'f4player/adapters/hls';
import { createFlvAdapter } from 'f4player/adapters/flv';

F4PlayerElement.registerAdapter(createHlsAdapter());
F4PlayerElement.registerAdapter(createFlvAdapter());
```

---

## Bundle Size (Transparent Numbers)

| Artifact | Raw (Minified) | Gzip | Brotli |
| :--- | :---: | :---: | :---: |
| `dist/f4player.js` (Core ESM + 4 themes) | **36.49 KB** | **10.16 KB** | **9.04 KB** |
| `dist/f4player.iife.js` (Script tag) | **37.05 KB** | **10.46 KB** | **9.28 KB** |
| `dist/adapters/hls.js` | **0.79 KB** | **0.55 KB** | **0.48 KB** |
| `dist/adapters/flv.js` | **0.93 KB** | **0.61 KB** | **0.54 KB** |

> **2011 vs 2026 note:** The 2011 `.swf` files were 10.1 KB on disk because SWF (`CWS`) uses built-in zlib compression on compiled bytecode — and required installing Adobe Flash Player. v2.0 transfers at ~9–10 KB compressed over HTTP with zero plugins and zero runtime dependencies.

---

## Development (Powered by Bun)

```bash
bun install
bun run dev        # Serves all 4 HTML pages + /r/*.json locally
bun run verify     # Registry + typecheck + bun test + build + size report
bun run build:demo # Builds all 4 pages + static registry into dist-demo/
```

## Legacy Flash Archive (2011–2018)

The original ActionScript 3 / Flash codebase (`v1.3.5`, GPLv3) is preserved intact in the [`legacy-as3`](https://github.com/gokerDEV/f4player/tree/legacy-as3) branch and [`v1.3.5-flash`](https://github.com/gokerDEV/f4player/releases/tag/v1.3.5-flash) git tag.



---

This is part of my ["The Return of the Living Dead"](https://goker.me/the-return-of-the-living-dead) project — returning 10+ year-old projects back to life with vibecoding (Gemini).


If you love free and open source software, [support me on GitHub](https://github.com/sponsors/gokerDEV).

---
<p>
  <a href="https://goker.dev">
    <img src="https://raw.githubusercontent.com/gokerDEV/f4player/master/assets/logo.svg" height="28" alt="goker" align="right" />
  </a>
</p>