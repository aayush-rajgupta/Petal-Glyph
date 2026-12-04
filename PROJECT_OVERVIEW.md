# Type Garden — Project Overview & Technical Documentation

This document records everything discovered across the Type Garden codebase: how the app works, its runtime architecture, rendering/generative botany engine, multiplayer system, poster/export tools, and file structure.

---

## 1. What Type Garden Is

**Type Garden** is an interactive generative typography web application where every character you type sprouts procedural botanical illustrations (stems, thorns, veined leaves, curls, and blooming roses) that weave behind and in front of the letterforms. It has two modes:

1. **Type mode** — Full-viewport interactive canvas where typing grows a living garden, `Space` cuts a word and triggers end-of-word blooms, `Backspace` withers the last letter, `Enter` clears the canvas, clicking spawns butterflies that perch on roses, and moving the pointer makes stems and roses lean toward the cursor.
2. **Poster mode** — A 1080×1080 square looping studio with custom text input, seed reshuffling (`Regrow garden`), 7 motion presets, 10 color palettes, and client-side export to video (`.mp4` / `.webm`) or a `.zip` archive of 30 fps PNG frames.

---

## 2. Original File Inventory

Before refactoring, the project consisted of:

- `index.html` (1,458 lines, ~92 KB) — Contained all HTML markup, `@font-face` rules, app CSS, overlay CSS, the `<x-dc>` template, the `Component extends DCLogic` JavaScript class (~1,115 lines), and the `#tg-copy` overlay script.
- `README.md` (24 lines) — Setup, missing live-site assets, Vercel deployment notes, and font license notice.
- `assets/dc-runtime.js` (1,911 lines, ~69 KB) — Generated "Design Component" (`x-dc`) runtime (`dc-runtime/src/*.ts`).
- `assets/react.min.js` (~10.7 KB) — React 18.3.1 production UMD build.
- `assets/react-dom.min.js` (~131.8 KB) — ReactDOM 18.3.1 production UMD build.
- `assets/gt-ultra.otf` (~24 KB) — Commercial display font **GT Ultra** (weights 100–900).
- `assets/font-*.woff2` (8 files) — Local WOFF2 subsets for **DM Mono** (400 & 500, `latin` & `latin-ext`) and **Playfair Display** (700, `cyrillic`, `vietnamese`, `latin-ext`, `latin`).

### Optional / External Assets Referenced (Not Bundled Locally)

Listed in `README.md` and referenced by `index.html`:

| Path | Used By | Behavior if Missing Locally |
| :--- | :--- | :--- |
| `/vendor-supabase.js` | `liveConnect()` | Network error caught; live multiplayer quietly stays offline. |
| `/glyphs.json` | `glyphs()`, `saveSVG()` | Falls back to `<text>` elements instead of `<path>` glyph outlines in exported SVGs. |
| `/source.txt` | Copy-bar script | "Copy code" shows `"Couldn’t copy. Try again."` if clicked. |
| `/_vercel/insights/script.js` | Vercel Web Analytics | 404s locally without affecting app functionality. |
| `/favicon.ico`, `/favicon.svg`, `/apple-touch-icon.png` | `<head>` icons | Standard browser icon requests. |

---

## 3. How the Runtime (`assets/dc-runtime.js`) Works

Type Garden is built on the **Design Component (`x-dc`)** runtime (`assets/dc-runtime.js`), which layers a custom HTML template compiler over React 18:

1. **Resource Remapping (`window.__resources`)**:
   - `index.html` maps unpkg React 18.3.1 UMD URLs to `/assets/react.min.js` and `/assets/react-dom.min.js` so the app runs without external CDN requests for React.
2. **Boot Sequence**:
   - `dc-runtime.js` hides raw `<x-dc>` markup (`x-dc{display:none!important}`), loads `React` and `ReactDOM`, creates the runtime registry, replaces `<x-dc>` with `<div id="dc-root">`, and mounts `StandaloneRoot`.
3. **Template Parsing & Directives**:
   - `<x-dc>` supports mustache interpolation (`{{ expr }}`), `<sc-for list="..." as="...">` loops, `<sc-if value="...">` conditionals, `<helmet>` head injection, `ref="{{ ... }}"`, event bindings (`sc-camel-on-pointer-down`, `sc-camel-on-click`, `sc-camel-on-input`, `sc-camel-on-change`), and dynamic pseudo-class attributes (`style-hover`, `style-focus`, converted into `.scp*` CSS rules with `!important`).
4. **Component Logic (`DCLogic`)**:
   - `dc-runtime.js` reads `<script type="text/x-dc" data-dc-script data-props="...">`.
   - `data-props` declares configurable component props (`boil`, `recoil`, `density`, `showHint`) with defaults and editor metadata.
   - `evalDcLogic()` executes the script body with `(DCLogic, StreamableLogic, React)` in scope and expects `Component` to be defined (`class Component extends DCLogic`).
   - Lifecycle mirrors React class components: `componentDidMount()`, `componentDidUpdate()`, `componentWillUnmount()`, `setState()`, `forceUpdate()`, and `renderVals()` which returns the flat view-model object bound into the `<x-dc>` template.

---

## 4. Application Architecture & Subsystems

### 4.1 Configurable Props & Palettes

- **Props (`data-props`)**:
  - `boil` (`boolean`, default `true`) — Hand-drawn frame-jitter animation (~8.3 fps step every 120 ms).
  - `recoil` (`int`, `0..80`, default `20` px) — How far the trailing tendril recoils when `Space` cuts a word.
  - `density` (`range`, `0.5..1.6`, default `1`) — Multiplier for upward stems, downward stems, leaf counts, and word-bridging stems.
  - `showHint` (`boolean`, default `true`) — Shows/hides the bottom hint & controls bar in Type mode.
- **10 Color Palettes (`PAL`)**:
  - Each entry defines `[name, background, flower, stem & leaf, flower line, type]`:
    1. `Rose noir` (`#000000`, `#FF1400`, `#3257FF`, `#FFB4A8`, `#FFFFFF`)
    2. `Paper` (`#F3EEE4`, `#FF3B1F`, `#1C2B8F`, `#FFD2C4`, `#111111`)
    3. `Midnight` (`#0D1B4C`, `#FF5A4E`, `#9FB4FF`, `#FFD6CF`, `#FFFFFF`)
    4. `Citrus` (`#0E1A12`, `#FF8A00`, `#1FA463`, `#FFE2B8`, `#FFF6E8`)
    5. `Orchid` (`#140A1F`, `#E63CFF`, `#2FB8A6`, `#F9D1FF`, `#FFFFFF`)
    6. `Moss` (`#133A2A`, `#FFB7C5`, `#7FD18B`, `#FFFFFF`, `#F6F1E7`)
    7. `Tomato` (`#FF1400`, `#FFF1E0`, `#0B0B0B`, `#FF1400`, `#000000`)
    8. `Butter` (`#FFE9A8`, `#E4002B`, `#0F5132`, `#FFC2C2`, `#1A1A1A`)
    9. `Blush` (`#FAD4D8`, `#C8102E`, `#274690`, `#FFE3E6`, `#1A1A1A`)
    10. `Mono` (`#000000`, `#F2F2F2`, `#6E6E6E`, `#000000`, `#FFFFFF`)

### 4.2 Typography Layout Engine

- Uses font stack `"GT Ultra","Playfair Display",Georgia,serif` at weight `700`.
- `mw(ch)` measures and caches normalized character advance widths (spaces scaled by `1.4`).
- `layoutCore(A, W, H, prevWrapped)`:
  - Starts with single-line sizing (`S0 = H * 0.28`, `maxW = W * 0.8`).
  - Automatically wraps multi-word text into lines using a 22-step binary search (`lo = 0.03 * H`, `hi = 0.15 * H`) with hysteresis (`prevWrapped`) so lines fit both horizontally (`<= 0.8 * W`) and vertically (`<= 0.82 * H` with `2.1 * S` line height).
- `layout(snap)` sets target coordinates (`tx`, `ty`, `tw`) and caret target (`ctx_`, `cty`); `frame()` exponentially eases rendered positions (`x`, `y`, `Sd`, `cx`, `cy`) toward targets.

### 4.3 Generative Botany & Layered Rendering

- **Deterministic Word Traits (`wordParams`)**: Each word gets a shared seed (`ws`) controlling rose probability, leafiness, lean, rose size, stem curvilinearity, and bridge probability.
- **Per-Letter Growth (`gen`, `grow`)**:
  - Generates 1–2 upward stems (first letter of a word always gets a rose on its first upward stem), optional downward stem, optional Bezier bridge connecting to the previous letter in the same word, a starting curl on `wi === 0`, and a trailing tendril (`tend`).
  - Stems may branch once (`depth: 1`), carry thorns (`thorns`), sprout leaves (`leaf`), and terminate in a `rose`, `fan`, `leaf`, or spiral `curl`.
  - `genEnd(l, rel)` sprouts 1–3 celebratory blooms/fans when `Space` cuts the end of a word.
- **Over/Under Weaving (`weave`, `layerAt`, `render`)**:
  - Each stem is divided into 1–3 cut intervals alternating between `layer 0` (behind the letterform) and `layer 1` (in front of the letterform), occasionally leaving a tiny gap at crossings.
  - Roses sitting over a letter body default to behind-text (`78%` `layer 0`, `22%` `layer 1`) to preserve legibility.
  - `render()` draws in 3 passes: `draw(0)` → letter glyphs (`B.text`) → `draw(1)`.
- **Organic Motion & Interaction**:
  - **Spring/Ease**: `spr()` (damped oscillation) drives leaf/petal opening; `eo()` drives stem extension and withering (`260 ms` in Type mode, `600 ms` in Poster mode).
  - **Growth Sway + Pointer Lean (`wpt`, `near`, `faceTurn`)**: Newly grown stems oscillate for 2.5 s; stems and rose faces smoothly bend toward the nearest active pointer (yours or a nearby multiplayer peer).
  - **Butterflies (`spawnFly`, `drawFlies`, `butterfly`)**: Clicking/tapping the canvas in Type mode spawns up to 6 butterflies that fly in from screen edges, perch on rose centers (`this.perch`), flutter periodically, and leave if their rose withers.
  - **Abstract Drawing Backend (`backend(g)` vs SVG builder)**: Both Canvas 2D and SVG export share the exact same `render()` pipeline via a 4-method backend interface (`fill`, `stroke`, `rect`, `text`), using quadratic midpoint smoothing (`path()`).

### 4.4 Input & Mobile / Touch Support

- **Desktop**: Global `keydown` handles printable characters, `Backspace`, `Enter` (clears), and `Ctrl/Cmd+S` (PNG) / `Ctrl/Cmd+Shift+S` (SVG).
- **Mobile & IME (`inputDiff`, `syncVV`)**:
  - A hidden 1×1 `<input data-tg="input">` holds a zero-width space sentinel (`U+200B`) so pressing Backspace on an "empty" mobile keyboard still triggers an `input` event.
  - `inputDiff()` diffs the previous and current input string to handle predictive keyboards that rewrite entire words at once, plus `compositionstart` / `compositionend` for IMEs.
  - On coarse-pointer (`pointer: coarse`) devices, `visualViewport` resize/scroll listeners update `--tg-top` and `--tg-h` CSS variables so the garden stays centered above the on-screen keyboard, and blur the input if the keyboard is dismissed via Android's back gesture.

### 4.5 Live Multiplayer (`liveInit`, `liveConnect`, `liveLocal`)

- **Identity**: Random 8-char ID, random flower nickname from 16 `FLOWERS`, random badge color from 8 `TINTS`.
- **Transport**:
  - **Production**: Dynamically loads `/vendor-supabase.js` after 1.2 s and joins Supabase Realtime channel `'garden'` (`LIVE.url`, `LIVE.key`) for presence tracking and `broadcast` events (`p` for cursor, `r` for planted rose).
  - **Local multi-tab mode (`?tglocal`)**: Uses `BroadcastChannel('tg-live')` with a 1 s heartbeat (`3.5 s` timeout) so multiple tabs on the same machine can test multiplayer without Supabase.
  - **Debug hook (`?tgtest`)**: Exposes the component instance as `window.__tg`.
- **Features**:
  - Live gardener counter (`N gardeners here`, shown when `N > 1` with a pulsing dot).
  - Up to 24 visible smooth-interpolated peer cursors (`40` tracked max, idle fade after 8 s, hidden after 45 s), with room-wide send rate throttling (~40 msgs/s).
  - Double-click / double-tap on the canvas plants a shared rose (`gifts`, up to 14 active, 60 s lifetime with a 2.2 s fade-out).
  - Disconnects after 60 s when tab is hidden (`visibilitychange`), reconnects on return.

### 4.6 Poster Mode & Exports

- **7 Presets (`PRESETS`)**:
  - `breathe` (3 s): Continuous sinusoidal sway + petal rotation.
  - `grow` (6 s): Letters bloom sequentially then wither back.
  - `typed` (5 s): Simulates typing with blinking caret, word-cut blooms, and pause.
  - `wind` (4 s): Traveling gust front sweeps left-to-right across the garden.
  - `reach` (6 s): A glowing orb (`st.C.line`) traces a figure-eight path and stems/roses follow it.
  - `scatter` (6 s): Letters bloom at seeded random times and fade out.
  - `visit` (7 s): A butterfly enters, visits two rose perches, and flies off.
  - *(Note: `posterDraw` also contains an internal `'reference'` branch for an expanding-bar intro animation.)*
- **Auto-Fit Framing (`buildPoster`)**: Computes the bounding box of both the type and all stems/leaves/roses, centering on the text and scaling so the entire garden clears a 6% margin inside `1080×1080`.
- **Exports**:
  - **Type Mode PNG (`savePNG`)**: Captures main canvas (without caret) to `garden.png`.
  - **Type Mode SVG (`saveSVG`)**: Uses `/glyphs.json` vector outlines if available (otherwise `<text>`) + vector `<path>`s for all botanical elements to download `garden.svg`.
  - **Poster Video (`exportVideo`)**: Steps `posterDraw` at 30 fps into an offscreen 1080×1080 canvas captured via `captureStream(0)` and `MediaRecorder` (`14 Mbps` MP4/H.264 or WebM/VP9 depending on browser support).
  - **Poster Frames (`exportFrames`, `zip`)**: Renders every frame at 30 fps as PNGs and packages them client-side into an uncompressed (`STORE`) ZIP archive with valid CRC-32 headers.

---

## 5. Refactored Modular Structure

All CSS and JS have been separated out of `index.html` into dedicated files, and unused overlay/telemetry files (`copy-bar.css`, `copy-bar.js`, Vercel analytics, and missing icon links) were removed:

### Stylesheets (`css/`)
- `css/fonts.css` — `@font-face` declarations for `DM Mono`, `Playfair Display`, and `GT Ultra`.
- `css/app.css` — Base document reset, Type mode canvas/bar/palette controls, peer cursor styles, Poster mode layout/cards, and responsive mobile/coarse-pointer media queries.

### JavaScript Modules (`js/`)
Loaded in order before `assets/dc-runtime.js` so `window.TG` and `window.createGardenComponent` are ready when `dc-runtime` boots:
- `js/config.js` — `TG.CONFIG`: Supabase `LIVE` credentials, `FLOWERS` nicknames, `TINTS`, `SENT` sentinel, font stack `F`, default colors `C`, 7 `PRESETS`, 10 `PAL` palettes, and `INITIAL_STATE`.
- `js/botany.js` — `TG.botanyMethods`: math/PRNG/Bezier helpers, canvas backend, procedural stem/leaf/thorn/rose growth (`wordParams`, `grow`, `gen`, `genEnd`), drawing primitives (`leaf`, `rose`, `thorn`), layered 3-pass renderer (`render`, `wpt`, `drawStem`, `drawEl`), and butterfly physics/drawing.
- `js/live.js` — `TG.liveMethods`: Supabase Realtime & `?tglocal` `BroadcastChannel` multiplayer, presence counter, peer cursor DOM elements, adaptive throttling, and double-tap rose gifts.
- `js/poster.js` — `TG.posterMethods`: Poster layout fitting (`buildPoster`), preset animations (`posterDraw`), and choreographed `Visitor` butterfly (`posterFly`).
- `js/export.js` — `TG.exportMethods`: `savePNG()`, `/glyphs.json`-backed `saveSVG()`, `MediaRecorder` `exportVideo()`, and client-side CRC32 uncompressed `zip()` for `exportFrames()`.
- `js/app.js` — `createGardenComponent(DCLogic, React)`: mounts lifecycle, desktop/mobile keyboard & `visualViewport` handling, word-wrap layout (`layoutCore`, `layout`), animation loop (`frame`, `paint`), `renderVals()`, and mixes `TG.*Methods` onto `Component.prototype`.

### HTML Entry (`index.html`)
- Loads `css/*.css` in `<head>`, maps local React UMD paths in `window.__resources`, loads `js/*.js` + `/assets/dc-runtime.js`, keeps the clean `<x-dc>` markup with dynamic `{{ ... }}` bindings, and boots `Component` in a 1-line `<script type="text/x-dc" data-dc-script>`.
