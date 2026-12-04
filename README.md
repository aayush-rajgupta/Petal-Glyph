<div align="center">

# Petal-Glyph

**Type, and watch your words bloom.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-petalglyph.vercel.app-FF1400?style=for-the-badge)](https://petalglyph.vercel.app)
[![Stack](https://img.shields.io/badge/HTML_%2F_CSS_%2F_JS-Static-3257FF?style=for-the-badge)](#deep-dive)
[![React 18](https://img.shields.io/badge/React-18.3.1_UMD-111111?style=for-the-badge&logo=react&logoColor=white)](#deep-dive)
[![No Build Step](https://img.shields.io/badge/Build_Step-None-1FA463?style=for-the-badge)](#quick-start)

<br>

[![Try it live](https://img.shields.io/badge/%E2%9C%A7_Try_it_live_%E2%86%92-000000?style=for-the-badge&labelColor=FF1400)](https://petalglyph.vercel.app)

<br>

<img src="docs/media/hero.gif" alt="Petal-Glyph live typing demo showing letters sprouting roses and leaves" width="100%">

</div>

---

## Table of Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Keyboard & Pointer Controls](#keyboard--pointer-controls)
- [Architecture Flow](#architecture-flow)
- [Deep Dive](#deep-dive)
- [Quick Start](#quick-start)
- [Deploy to Vercel](#deploy-to-vercel)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Credits & Licence](#credits--licence)

---

## Screenshots

| Type Mode (`Rose noir` · `Rose`) | Poster Mode (`Sakura` · `Cherry blossom`) |
| :---: | :---: |
| <img src="docs/media/type-mode.png" alt="Type Mode with Rose noir palette and Rose blooms" width="100%"> | <img src="docs/media/poster-mode.png" alt="Poster Mode 1:1 square studio with Cherry blossom and Sakura theme" width="100%"> |

<div align="center">

**Theme Menu (`Mixed` flowers · `Ocean` palette · `Falling petals` + `Fireflies`)**

<img src="docs/media/themes.png" alt="Theme popover showing 16 palettes, Surprise me, and 5 custom color pickers" width="100%">

</div>

---

## Features

### Type Mode
- **Generative Botanical Typography**: Every character sprouts procedural stems, thorns, veined leaves, curls, and blooms that weave **behind and in front** of each letterform.
- **Static Placeholder**: Displays `"try typing"` cleanly in the center when empty and disappears as soon as you type.
- **Pointer Sway & Butterflies**: Moving the cursor bends nearby stems and turns flower faces toward the pointer. Clicking or tapping the canvas spawns up to 6 butterflies that fly in and perch on blooms.
- **Mobile Keyboard Support**: Handles predictive soft keyboards and IME composition using a hidden input field with a zero-width sentinel (`U+200B`) and `visualViewport` tracking.
- **Optional Multi-Tab / Live Mode**: Supports local multi-tab cursor and rose sharing via `?tglocal` (`BroadcastChannel`), or Supabase Realtime when configured in [`js/config.js`](js/config.js).

### Poster Mode
- **Direct On-Stage Typing**: Type, backspace, or clear directly on the poster preview—no separate text box needed. Switching from Type mode carries your text over.
- **Regrow**: Generates a fresh botanical arrangement on demand while keeping the same seed deterministic for a given layout.
- **7 Motion Presets**:
  - `Breathe` (3s continuous sway)
  - `Grow & wither` (6s sequential bloom and fade)
  - `Typed` (5s simulated typing with caret and word-end blooms)
  - `Gust` (4s traveling wind wave)
  - `Reach` (6s stems following an orbiting light)
  - `Scatter` (6s seeded random bloom timings)
  - `Visitor` (7s choreographed butterfly visiting two perches)

### Flowers (9 Styles)
Switch live in either mode from the **Flower** menu:
`Rose` (default) · `Tulip` · `Sunflower` · `Daisy` · `Cherry blossom` · `Lotus` · `Lavender` · `Hibiscus` · `Mixed`

All 9 styles are drawn procedurally with the same hand-drawn curves, spring bloom growth, withering, boil jitter, and sway physics.

### Themes (16 Palettes + Custom + Surprise Me)
- **16 Built-In Palettes**: `Rose noir` (default), `Paper`, `Midnight`, `Citrus`, `Orchid`, `Moss`, `Tomato`, `Butter`, `Blush`, `Mono`, `Sakura`, `Neon`, `Ocean`, `Autumn`, `Gold`, `Pastel`.
- **Custom Colour Picker**: Adjust `Bg`, `Flower`, `Stem`, `Line`, and `Text` individually with native `<input type="color">` controls.
- **Surprise Me**: Generates a random, high-contrast 5-colour custom palette in one click.

### Effects (Seamless Loops)
Toggleable from the **Effects** menu in both modes:
- **Falling petals**: Drifting hand-drawn petals with periodic sway and rotation.
- **Fireflies**: Soft glowing orbs moving along closed Lissajous paths.

Both effects use integer harmonic periods so every Poster loop (`3s`–`7s`) wraps seamlessly with zero jumps at the loop boundary.

### Poster Sizes & Exports
- **Poster Aspect Ratios**: `1:1` (`1080×1080`), `9:16` (`1080×1920`), and `16:9` (`1920×1080`).
- **Type Mode Exports**:
  - `PNG` (`garden.png`, without the caret or placeholder)
  - `SVG` (`garden.svg` vector paths for all stems, leaves, flowers, effects, and text)
- **Poster Mode Exports**:
  - `Export MP4 loop` / `Export WebM loop` (`MediaRecorder` at 30 fps, `14 Mbps`)
  - `PNG frames (.zip)` (all 30 fps frames packaged client-side into an uncompressed ZIP with CRC-32 headers)

### Tactile 3D UI
- Cursor-tracking 3D tilt (`perspective(300px)`, up to `11°`), lift, and radial glare on buttons; subtler (`4°`–`5°`) tilt and layered shadows on control groups and the poster preview.
- Press-down scale and click-origin ripples, staggered fade/slide entrances, smooth state transitions, keyboard `:focus-visible` rings, touch-safe behavior (tilt disabled on touch, press feedback kept), and full `prefers-reduced-motion` support.

---

## Keyboard & Pointer Controls

| Input | Action |
| :--- | :--- |
| **Letters / Characters** | Grow letterforms and botanical elements (`Type` & `Poster` modes) |
| **`Space`** | Cuts the word, recoils the trailing tendril, and sprouts end-of-word blooms (`Type` mode) or inserts a space (`Poster` mode) |
| **`Backspace`** | Withers the last letter (`Type` mode) or removes the last character (`Poster` mode) |
| **`Enter`** | Clears the garden and returns to `"try typing"` |
| **`Escape`** | Closes any open control menu (`Flower`, `Theme`, `Effects`, `Size`) |
| **`Ctrl/Cmd + S`** | Downloads `garden.png` (`Type` mode) |
| **`Ctrl/Cmd + Shift + S`** | Downloads `garden.svg` (`Type` mode) |
| **Move Pointer** | Bends stems and turns flower faces toward the cursor; tilts UI controls |
| **Click / Tap Canvas** | Spawns a butterfly that perches on a nearby flower (`Type` mode) |
| **Double-Click / Double-Tap** | Plants a shared rose (when live multiplayer or `?tglocal` is active) |

---

## Architecture Flow

```mermaid
flowchart LR
  A["Keyboard / Touch Input"] --> B["Typography Layout<br/>(wrap + binary-search scale)"]
  B --> C["Plant Generation<br/>(seeded stems, leaves, 9 flower styles)"]
  C --> D["3-Pass Canvas Renderer<br/>(back layer -> glyphs -> front layer + effects)"]
  D --> E["Exports<br/>(PNG, SVG, MP4/WebM, PNG-frames ZIP)"]
```

---

## Deep Dive

<details>
<summary><strong>How it works</strong></summary>

1. **Design Component Runtime (`assets/dc-runtime.js`)**: Compiles the `<x-dc>` template in [`index.html`](index.html) (`{{ ... }}`, `<sc-for>`, `<sc-if>`, `sc-camel-on-*`) into React 18 components backed by `class Component extends DCLogic` in [`js/app.js`](js/app.js). React 18.3.1 UMD bundles are loaded from [`assets/`](assets/) via `window.__resources`.
2. **Word-Wrap & Auto-Fit Layout**: [`js/app.js`](js/app.js) measures character advance widths (`mw()`), wraps multi-word text using a 22-step binary search (`layoutCore()`), and eases rendered glyph coordinates (`frame()`). In Poster mode, `buildPoster()` in [`js/poster.js`](js/poster.js) computes the bounding box of both glyphs and all flowers/stems to center and scale the composition inside a 6% margin of `1:1`, `9:16`, or `16:9`.
3. **3-Pass Over/Under Weaving**: [`js/botany.js`](js/botany.js) splits each stem into alternating depth intervals (`layer 0` behind text, `layer 1` in front), drawing `layer 0` → glyphs → `layer 1` through a shared 5-method drawing backend (`fill`, `stroke`, `rect`, `text`, `dot`) used by both Canvas 2D and SVG export.
4. **3D UI Physics (`js/fx.js`, `css/fx.css`)**: Uses delegated pointer events on `document` and a self-stopping `requestAnimationFrame` spring loop driving CSS custom properties (`--fx-rx`, `--fx-ry`, `--fx-ty`, `--fx-sc`, `--fx-gx`, `--fx-gy`, `--fx-ga`) so React re-renders never overwrite animations or inline palette backgrounds.

</details>

<details>
<summary><strong>Project structure</strong></summary>

```text
Petal-Glyph/
├── index.html               # App shell, <x-dc> template, Open Graph meta tags, DCLogic bootstrap
├── README.md                # Project documentation
├── PROJECT_OVERVIEW.md      # Technical architecture notes
├── docs/
│   └── media/
│       ├── hero.gif         # Live typing animation
│       ├── type-mode.png    # Type mode screenshot
│       ├── poster-mode.png  # Poster mode screenshot
│       └── themes.png       # Theme menu & Mixed flowers screenshot
├── css/
│   ├── fonts.css            # @font-face rules for GT Ultra, DM Mono, Playfair Display
│   ├── app.css              # Type/Poster layout, compact menus, responsive mobile styles
│   └── fx.css               # 3D tilt, glare, ripples, staggered entrances, reduced motion
├── js/
│   ├── config.js            # Palettes, flower types, presets, poster sizes, initial state
│   ├── botany.js            # Seeded PRNG, 9 procedural flowers, 3-pass render, effects, butterflies
│   ├── live.js              # Optional BroadcastChannel (?tglocal) & Supabase Realtime multiplayer
│   ├── poster.js            # Poster framing, 7 presets, visitor butterfly, 1:1 / 9:16 / 16:9 support
│   ├── export.js            # PNG, SVG, MediaRecorder MP4/WebM loop, and CRC-32 ZIP builder
│   ├── app.js               # DCLogic component: lifecycle, layout, input/IME handling, view-model
│   └── fx.js                # Delegated 3D tilt springs, glare coordinates, press & click ripples
└── assets/
    ├── dc-runtime.js        # Design Component (<x-dc>) runtime
    ├── react.min.js         # React 18.3.1 production UMD
    ├── react-dom.min.js     # ReactDOM 18.3.1 production UMD
    ├── gt-ultra.otf         # Display serif font (commercial/trial — see Credits & Licence)
    └── font-*.woff2         # Local WOFF2 subsets for DM Mono & Playfair Display
```

</details>

<details>
<summary><strong>Configuration</strong></summary>

- **Defaults & Options ([`js/config.js`](js/config.js))**:
  - `INITIAL_STATE`: configures default `mode` (`'type'`), `preset` (`'breathe'`), `palette` (`0` = `Rose noir`), `flower` (`'rose'`), `effects` (`{ petals: false, fireflies: false }`), `posterSize` (`'1:1'`), and `seed` (`7`).
  - `LIVE`: leave `url` and `key` empty (`''`) to stay offline locally with zero 404s, or supply your own Supabase project credentials alongside `/vendor-supabase.js` to enable shared cursors and planted roses.
  - `GLYPHS_URL`: optional path (e.g. `'/glyphs.json'`) if you add glyph outline data for `<path>`-outlined text in SVG exports; otherwise `saveSVG()` automatically falls back to `<text>`.
- **Component Props (`data-props` in [`index.html`](index.html))**:
  - `boil` (`boolean`, default `true`) — hand-drawn frame jitter every 120 ms.
  - `recoil` (`int`, `0..80`, default `20`) — trailing tendril recoil distance on `Space`.
  - `density` (`range`, `0.5..1.6`, default `1`) — stem/leaf/bridge density multiplier.
  - `showHint` (`boolean`, default `true`) — toggles the Type mode bottom bar.
- **Query Flags**:
  - `?tglocal` — enables local multi-tab cursor & rose sharing via `BroadcastChannel('tg-live')`.
  - `?tgtest` — exposes the mounted component instance at `window.__tg` for debugging.

</details>

---

## Quick Start

> Opening `index.html` directly over `file://` will not work because assets use root-relative paths. Serve the folder over HTTP:

```bash
git clone https://github.com/<your-username>/Petal-Glyph.git
cd Petal-Glyph
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in your browser.

---

## Deploy to Vercel

1. Push this repository to GitHub (see the font licence warning in [Credits & Licence](#credits--licence) first).
2. Import the repository in [Vercel](https://vercel.com/new).
3. Set **Framework Preset** to **Other** and leave the **Build Command** and **Output Directory** empty.
4. Deploy.

---

## Roadmap

- [x] 9 procedural flower styles (`Rose`, `Tulip`, `Sunflower`, `Daisy`, `Cherry blossom`, `Lotus`, `Lavender`, `Hibiscus`, `Mixed`)
- [x] 16 themes + 5-channel custom colour picker + `Surprise me` generator
- [x] Seamless `Falling petals` and `Fireflies` effects
- [x] `1:1`, `9:16`, and `16:9` poster sizes with MP4/WebM and PNG-frames `.zip` export
- [x] Compact grouped menus & 3D tactile UI interactions
- [ ] Optional local-storage persistence for custom palettes and preferences
- [ ] Shareable URL presets for text, seed, flower, and theme

---

## Contributing

Contributions and bug reports are welcome:

1. Fork the repository and create a feature branch.
2. Keep the zero-build static HTML/CSS/JS setup intact—no bundler or Node build dependencies required.
3. Serve locally with `python -m http.server 8000` and verify both Type and Poster modes (plus exports and mobile layout) with zero console errors before opening a pull request.

---

## Credits & Licence

- **Original Type Garden concept & base**: [Akshat Agarwal](https://x.com/art_akshat)
- **Licence**: No open-source licence has been added to this repository yet. Please confirm licensing terms before redistributing or deploying modified copies.
- **Important Font Notice (`assets/gt-ultra.otf`)**: The bundled `assets/gt-ultra.otf` file is **GT Ultra Fine Trial** (`Copyright © 2015 by Noël Leu. All rights reserved.`), a commercial/trial typeface from Grilli Type. **Do not redistribute `assets/gt-ultra.otf` in a public GitHub repository or production site without an appropriate licence from Grilli Type.** If publishing without a GT Ultra licence, remove `assets/gt-ultra.otf` and its `@font-face` rule in [`css/fonts.css`](css/fonts.css) so the app cleanly uses the locally bundled **Playfair Display** WOFF2 fonts instead.
