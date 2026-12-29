# The Return of the Living Dead — Series Guide

> Resurrecting 10+ year-old abandoned open-source projects with modern web standards, zero bloat, and honest engineering — built with vibecoding (Gemini).

- **Series Hub:** [goker.me/the-return-of-the-living-dead](https://goker.me/the-return-of-the-living-dead)
- **Central UI Registry:** [ui.goker.dev](https://ui.goker.dev) *(repo: `/Users/goker/codes/ui` / `gokerDEV/ui`)*
- **Author Signature:** `goker` *(always lowercase, Latin `o`, never full name)*
- **Support:** [GitHub Sponsors](https://github.com/sponsors/gokerDEV) *(README)* · [Buy Me a Coffee](https://buymeacoffee.com/goker) *(web footer)*
- **License (v2+):** MIT *(original legacy code preserved untouched in `legacy-*` branch & tag)*

---

## 1. Purpose & Philosophy

1. **Bring Dead Stars Back to Useful Life:** Take 10+ year-old repositories (Flash, jQuery, legacy HTML5 experiments) that still carry GitHub stars or historical links, archive the original code intact, and rebuild them into genuinely usable modern tools.
2. **Copy-Paste & Zero-Lock-In First:** Developers do not want bloated black-box wrapper libraries. Every project ships:
   - A clean, zero-dependency **Native** web standard implementation (Web Component / vanilla ESM), AND
   - Ready-to-own **2-file copy-paste React components** (`hooks/use-<name>.ts` + `components/<name>.tsx`) for **coss ui**, **shadcn/ui**, and **React Spectrum 2**.
3. **Radical Honesty:**
   - Never hide uncompressed bundle sizes behind gzip numbers. Always report **raw minified · gzip · brotli** side-by-side.
   - Verify every demo asset URL, CORS header, light/dark contrast, and build before shipping.
4. **Preserve History:** Before rewriting any legacy repo, tag (`v1.x-legacy`) and branch (`legacy-*`) the original code so visitors can always compare **GitHub (live)** vs **<year> (dead)**.

---

## 2. Visual, Color & Typography System

Inspired by the editorial clarity of `coss.com/ui` — adapted to our own near-neutral palette and circular intersection grammar:

- **Blueprint Layout Frame:** Continuous vertical side rails (`border-inline: 1px solid`) at **`1416px`** max container width (`min(1416px, calc(100% - 24px))`) spanning header, sub-nav, main, and footer, crossed by full-bleed horizontal hairlines with **circular intersection dots** (`7px × 7px`, `border-radius: 9999px`) instead of squares.
- **No Decorative Noise:** Zero background gradients, zero neon glows, zero heavy drop shadows. Flat surfaces, hairline borders, and generous whitespace.
- **Full Rounded Pill Buttons:** All showcase site buttons, pills, nav links, tags, and theme buttons use `border-radius: 9999px`.
- **Color Mode (`prefers-color-scheme` default + Sun/Moon icon toggle):**
  - **Light:** `#fcfcfc` bg · `#f7f7f8` surface · `rgba(252,252,252,0.84)` header · `rgba(0,0,0,0.085)` grid · `#111113` text · `#6e6e77` muted
  - **Dark:** `#121213` bg · `#171719` surface · `rgba(20,20,22,0.82)` header · `rgba(255,255,255,0.08)` grid · `#f4f4f5` text · `#9b9ba4` muted
- **Fonts & Optical Sync:**
  - **UI & Prose:** [`Outfit`](https://fonts.google.com/specimen/Outfit) (Google Fonts, weights `400`, `500`, `600`).
  - **Code, CLI & Technical Meta:** [`Paper Mono`](https://www.cdnfonts.com/paper-mono.font) (`https://fonts.cdnfonts.com/css/paper-mono`, fallback `ui-monospace`).
  - **Optical Balance Rule:** `Paper Mono` has a taller/wider x-height than `Outfit`. Scale inline `code` to **`0.82em`** (`letter-spacing: -0.02em`) and mono labels/badges to **`10.5px`–`11.5px`** so mixed prose + inline code reads smoothly without visual jumps.
- **UI Library Theme Fidelity (No Generic Clones):**
  - Every copy-paste React component uses its **own library's default primitives, colors, and dark/light tokens**:
    - **coss ui:** Base UI + Tailwind CSS (`Button`, `Slider`, `Menu`, `bg-background/90`, `text-foreground`, `bg-primary`, `text-primary-foreground`).
    - **shadcn/ui:** Base UI + Tailwind CSS (`render` prop on triggers, `Button`, `Slider`, `DropdownMenu`, default `primary` / `background` / `foreground` tokens).
    - **React Spectrum 2:** `@react-spectrum/s2` (`Button variant="premium"` for primary actions, `ActionButton`, `Slider`, `MenuTrigger`, `layer-2` surface, `neutral` foreground).
  - Retro themes (e.g. `classic-2011`) keep our iconic silhouette/shape while adopting the target library's dark/light primary palette; all other themes (`modern`, `minimal`) follow the library's native visual language completely.

---

## 3. Showcase Page Architecture (4-Page Static Standard)

Every project repo hosts its own clean GitHub Pages site with **4 separate HTML pages** sharing `site/base.css`, `site/site.ts`, and `site/favicon.{svg,png}` (copied from `next.goker.dev/public/{icon.svg,favicon.png}`):

1. `index.html` — **Native** (Web Component / Vanilla JS)
2. `coss.html` — **coss ui** (Base UI + Tailwind CSS)
3. `shadcn.html` — **shadcn/ui** (Base UI + Tailwind CSS)
4. `spectrum.html` — **React Spectrum 2** (`@react-spectrum/s2`)

### Fixed Chrome & Layout Rules
- **Sticky Header (`54px`):**
  - Left: `ui.goker.dev / <project>` (`ui.goker.dev` bold, `/` muted, `<project>` medium)
  - Right: `GitHub (live)` · `<year> (dead)` · SVG Sun/Moon icon pill button
- **Ecosystem Sub-Nav (directly below header, right-aligned):**
  - 4 pill links (`justify-content: flex-end`): `Native` · `coss ui` · `shadcn/ui` · `React Spectrum` (`aria-current="page"` on active page)
- **Main Container (`1416px`, framed by blueprint rails):**
  - Concise intro (pill tag + title + short lead)
  - Wide 2-column showcase: clean live preview on the left (no noisy header bar above the demo), compact control column on the right (sample thumbnails/presets + stacked pill theme buttons)
  - Tabbed copy-paste code panel (populated directly from generated `r/*.json` so docs and code never drift)
  - Transparent bundle size / requirements table
- **Real Page Footer (`<footer>`, 2 framed bands):**
  - **Band 1 (Series Attribution — right-aligned `text-right`):**
    - *"This is part of my **"The Return of the Living Dead"** project. Shortly: I return my 10+ year-old projects back to life with vibecoding (Gemini)."* → `https://goker.me/the-return-of-the-living-dead`
    - *"Enjoy free open-source software and **buy me a coffee**."* → `https://buymeacoffee.com/goker`
  - **Band 2 (Brand & Network Row):**
    - Left: Mouse-tracking `goker` SVG logo (ported from `next.goker.dev`) + `MIT License`
    - Right: `gokerME` · `gokerDEV` · `gokerART` · `gokerIN` · `ui.goker.dev`

---

## 4. Standard `README.md` Blueprint (All Repos)

Every resurrected repository uses this exact README structure and stores its official brand assets in `assets/` — copied/exported strictly from `next.goker.dev` (never invent custom logo animations or fake SVG screenshots):

1. **Top-Right Animated Logo:** Exported directly from `next.goker.dev`'s `LogoAnimation` (`src/components/features/logo-animation.component.tsx`) and `DEFAULT_LOGO_IDLE_TRACKS` (`src/lib/logo.utils.ts`) into `./assets/logo-animation.svg` (`width="44"`, `scaleY(0)` full blink, dark/light adaptive via `@media (prefers-color-scheme: dark)`). Use the absolute `raw.githubusercontent.com` URL in `README.md` so images render cleanly on GitHub, npm, and JSR:
   ```html
   <a href="https://goker.dev">
     <img align="right" src="https://raw.githubusercontent.com/gokerDEV/<repo>/master/assets/logo-animation.svg" width="44" alt="goker" />
   </a>
   ```
2. **Top-Left Badges & Title:** Compact monochrome `#111113` badges (`License: MIT`, `Zero Dependencies`, `Registry: ui.goker.dev`, `Series: The Return of the Living Dead`) directly above `# <project>` + concise 1–2 sentence description + live demo link.
3. **Preview Visual:** Real captured screenshot at `./assets/preview.png` (optional, never a fabricated mock SVG) linking to the project's live GitHub Pages demo.
4. **Project Info Sections:**
   - 4-Ecosystem Install Table (`Native`, `coss ui`, `shadcn/ui`, `React Spectrum 2`)
   - Native Quick Start & Themes
   - Transparent Bundle Size Table (`Raw Minified | Gzip | Brotli`)
   - Development (`bun` commands)
   - Legacy Archive Link (`legacy-*` branch & tag)
5. **Standard Footer:** Series line + GitHub Sponsors support link + horizontal rule + right-aligned static `goker` wordmark (`./assets/logo.svg`, `height="28"`, eye pupils removed, dark/light fill adaptation):
   ```markdown
   ---

   This is part of my ["The Return of the Living Dead"](https://goker.me/the-return-of-the-living-dead) project — returning 10+ year-old projects back to life with vibecoding (Gemini).

   If you love free and open source software, [support me on GitHub](https://github.com/sponsors/gokerDEV).

   ---
   <p>
     <a href="https://goker.dev">
       <img src="https://raw.githubusercontent.com/gokerDEV/<repo>/master/assets/logo.svg" height="28" alt="goker" align="right" />
     </a>
   </p>
   ```

---

## 5. Centralized Registry Architecture (`ui.goker.dev`)

- **Project Repos** (e.g. `gokerDEV/f4player`): each owns its code, tests, 4-page GitHub Pages demo (`gokerdev.github.io/<repo>/`), and generates `r/{coss,shadcn,spectrum}/<id>.json` via `bun run build:registry`.
- **Registry Hub Repo** (`/Users/goker/codes/ui` → `gokerDEV/ui`, custom domain `CNAME: ui.goker.dev`):
  - Maintains `projects.json` listing all series repos.
  - `bun run sync` pulls `r/*.json` from local sibling repos (`../<repo>/r/`) during development; `bun run sync:remote` pulls from GitHub raw URLs in CI and merges `r/registry.json`.
  - Deploys automatically to GitHub Pages (`https://ui.goker.dev`), serving:
    - `https://ui.goker.dev/r/registry.json`
    - `https://ui.goker.dev/r/coss/<component>.json`
    - `https://ui.goker.dev/r/shadcn/<component>.json`
    - `https://ui.goker.dev/r/spectrum/<component>.json`

---

## 6. Toolchain Standard (Bun-First)

- **Runtime, Bundler, Test Runner & Dev Server:** `bun` (zero `npm`/`node`/Vite/Vitest boilerplate).
- **Zero Runtime Dependencies** on the core package (`dependencies` omitted/empty in `package.json`).
- **Standard Scripts:**
  - `bun run dev` — serves all 4 HTML pages + `/r/*.json` locally
  - `bun test` — unit & DOM tests (`@happy-dom/global-registrator`)
  - `bun run build` — ESM + IIFE + `.d.ts` (pre-generates pure TS assets like `src/styles.generated.ts` so JSR works with zero bundler-specific imports)
  - `bun run build:registry` — emits `r/` JSONs
  - `bun run build:demo` — builds all 4 HTML pages + `r/` into `dist-demo/`
  - `bun run size` — reports raw minified, gzip, and brotli sizes
  - `bun run verify` — full gate (`build:css` + `build:registry` + `typecheck` + `test` + `build` + `size`)
  - `prepublishOnly` — runs `bun run verify` before publishing
- **Dual Registry Publishing (npm + JSR — Zero-Token OIDC):**
  - **npm:** unscoped package name (`<project>`, e.g. `f4player`) with `"unpkg": "./dist/<project>.js"` so both `bun add <project>` and `https://unpkg.com/<project>` work out of the box. Automated via `.github/workflows/npm-publish.yml` (npm Trusted Publisher OIDC, Node 24 / `npm publish --provenance --access public`).
  - **JSR:** scoped under `@goker/<project>` via `jsr.json` targeting **100% JSR Score**: fast types (no `declare global`, no bundler-only import assertions), `@module` JSDoc on every entrypoint, JSDoc on ≥ 80% of exported symbols, description + runtime compatibility set in JSR Settings, and `.github/workflows/jsr-publish.yml` with `id-token: write` for OIDC provenance.

---

## 7. Series Roster (The Living Dead)

| # | Project | Legacy Era | Status | Modern Resurrection Direction |
| :-: | :--- | :--- | :---: | :--- |
| 1 | **`f4player`** | 2011 · Flash / AS3 | Live | `<f4-player>` Web Component + coss/shadcn/Spectrum copy-paste + lazy HLS/FLV |
| 2 | **`canvasResize`** | 2012 · Canvas / JS | Next | Zero-dep client-side image resize/compress (`OffscreenCanvas` / WebP / AVIF) + hook & UI |
| 3 | **`droparea`** | 2011 · jQuery HTML5 | Next | Accessible drag-and-drop file/image upload zone (`<drop-area>` + coss/shadcn/Spectrum) |
| 4 | **`donateme`** | 2012 · JS Widget | Next | Minimal multi-provider open-source support/tip widget (`<donate-me>` + copy-paste cards) |
| 5 | **`flipclock`** | 2012 · jQuery CSS3 | Next | Smooth accessible CSS/WAAPI split-flap clock & countdown (`<flip-clock>` + copy-paste) |
