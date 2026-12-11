# WI-2 Architecture & Design: Animation Enhancements

## Context

The v1.0.0 baseline (`main`, verified live at `http://192.168.100.90:8080` and byte-identical to `npm run build`) is a static-first Vite + Vanilla TypeScript + modular CSS site whose semantic HTML and Schema.org JSON-LD are generated at build time from `src/data/site.json` and `src/data/menu.json`.

In v1.0.0:
- Hero content renders statically (`opacity: 1`) with no entrance or scroll depth.
- Thirteen `.reveal` blocks share a single uniform `420ms` opacity + `16px` upward reveal with no sibling stagger.
- `src/styles/main.css` includes `color`, `background-color`, and `border-color` transitions on `.site-header`, `.nav-links a`, `.button`, `.contact-links a`, and `.footer-list a`.
- The mobile drawer toggles `[hidden]` instantaneously with no visual enter/exit transition.
- Reservation validation errors and status banners appear instantaneously with no entrance transition or decorative field focus accent.
- `vitest.config.ts` omits an `include` glob, causing `npm test` to also collect `.factory/skills/extract-design-md/tests/extract-live-url.test.mjs` (which fails when `puppeteer` is not installed in project `node_modules`).

### Baseline Viewport Geometry (Measured on Live Preview in Chromium 156)

To design zero-collision scroll paths and parallax caps, the live v1.0.0 build was measured at all four target viewports:

| Viewport | `#home` (`y`) | `h1` (`y`) | `.hero-tagline` (`y`) | `.hero-actions` (`y`) | `#catch` (`y`) | `.catch-copy` (`y`) | `.catch-image` (`x`, `y`) |
|---|---|---|---|---|---|---|---|
| `375×812` | `0..812` | `541..586` | `610..668` | `700..748` | `812..1460` | `892..1135` | `24..351`, `1167..1412` |
| `390×844` | `0..844` | `573..618` | `642..700` | `732..780` | `844..1504` | `924..1167` | `24..366`, `1199..1456` |
| `768×1024` | `0..1024` | `748..795` | `819..848` | `880..928` | `1024..1501` | `48..353`, `1136..1421` | `401..705`, `1164..1392` |
| `1280×800` | `0..800` | `494..571` | `595..624` | `656..704` | `800..1388` | `81..609`, `1003..1217` | `657..1185`, `912..1308` |

Notice two structural invariants across every viewport:
1. Because `#home` is `100svh` at `y = 0`, `#catch` begins at `y = 100svh`, so `scrollY = 0` corresponds directly to CSS `view-timeline` `entry 0%` of `#catch`, and full `#catch` entry (`entry 100%`) brings the entire Catch section and `.catch-image` cleanly into the viewport.
2. On mobile (`375×812` and `390×844`), a clear `144px` horizontal band exists between `.hero-actions` bottom (`748` / `780`) and `.catch-copy` top (`892` / `924`), while on tablet (`768×1024`) and desktop (`1280×800`), the right column above `.catch-image` is clear of all hero and Catch copy.

### Touched System Scope

- Normative design tokens & rationale: `DESIGN.md` (updated in this design stage).
- Stylesheets: `src/styles/tokens.css`, `src/styles/main.css`.
- Build-time HTML renderer: `src/render/page.ts`.
- Client behavioral modules: `src/client/motion.ts` (new), `src/client/reveal.ts`, `src/client/nav.ts`, `src/main.ts` (`src/client/reservation.ts` preserves its existing synchronous DOM/validation contract; visual animations attach via CSS).
- Test config and suites: `vitest.config.ts`, `tests/design.test.ts`, `tests/render.test.ts`, `tests/interaction.test.ts`, `tests/motion.test.ts` (new).
- Unchanged: `src/data/site.json`, `src/data/menu.json`, `src/services/booking.ts`, `src/render/seo.ts`, `package.json` (zero new runtime dependencies).

---

## Design

### Architecture Overview

WI-2 keeps the static-first build pipeline and adds a **token-driven, compositor-only motion layer** built strictly from CSS (`tokens.css` + `main.css`), lightweight inline SVGs, and native browser APIs (`view-timeline` / `animation-timeline`, `IntersectionObserver`, `matchMedia`, `requestAnimationFrame`).

```text
DESIGN.md (single source of truth for motion & color tokens)
   │
   ▼
src/styles/tokens.css (--motion-*, --color-shimmer-highlight, --color-wave-crest)
   │
   ├──▶ src/styles/main.css (hero entrance, view-timeline parallax/fish/wave,
   │                          staggered reveals, shimmer, drawer, form states,
   │                          compositor-only transitions, reduced-motion overrides)
   │
   └──▶ src/client/motion.ts (driver selection: css-timeline | raf | static;
                              off-screen/hidden-tab pause; live reduced-motion swap)
src/render/page.ts
   ├── .hero-coastal-layer > .hero-wave-band > inline wave SVG (aria-hidden="true")
   ├── #catch .catch-media
   │     ├── .catch-image-frame.reveal > img.catch-image + .catch-shimmer
   │     └── .story-fish-anchor > inline .story-fish + .story-fish-static
   ├── #about .about-frame.reveal > img.about-coast / img.about-dining
   ├── [data-reveal-group] + .reveal on section headers, categories, dish <li>s, pillars
   └── #reservations .field-control wrapping each input/select/textarea
```

### 1. Ordered Hero Entrance & Non-Blocking Photography (AC1, AC6, AC19, AC22)

- **Hero Image (`.hero-image`)**: Renders immediately at `opacity: 1` with `fetchpriority="high"` and zero entrance fade, ensuring LCP (`< 1,000ms`) is unaffected and never waits for JS.
- **Staggered Hero Copy**: Under `@media (prefers-reduced-motion: no-preference)`, `#main-content` (`h1`), `.hero-tagline`, and `.hero-actions` play a single CSS `@keyframes hero-enter` (`opacity: 0 -> 1`, `translateY(14px -> 0)`, duration `--motion-hero-entrance-duration: 460ms`, easing `--motion-ease-out`) with token delays:
  - `h1`: `0ms` (completes at `460ms`)
  - `.hero-tagline`: `--motion-hero-stagger-tagline: 90ms` (completes at `550ms`)
  - `.hero-actions`: `--motion-hero-stagger-actions: 180ms` (completes at `640ms <= 1,000ms` after `DOMContentLoaded`)
- **Slow/Failed Image Resilience (AC6)**: Because hero entrance runs purely via CSS on DOM render, copy completes within `640ms` even if the external Unsplash hero image is delayed or fails, remaining readable against `#home`'s `#0D2235` background and gradient scrims.
- **Immediate Keyboard Focus (AC22)**:
  `:is(#main-content, .hero-tagline, .hero-actions):is(:focus, :focus-visible, :focus-within)` forces `animation: none; opacity: 1; transform: none;`, guaranteeing that focusing `#main-content` (via skip link) or either hero CTA mid-entrance reveals the element and its `:focus-visible` ring without delay.

### 2. Three-Rate Hero Parallax & Clipped About Depth (AC2, AC3, AC4, AC5)

- **Timeline Setup**: `main` declares `timeline-scope: --hero-tl, --catch-tl;`. `#home` declares `view-timeline: --hero-tl block;`.
- **Three Distinct Hero Rates** (along `--hero-tl`, `animation-range: exit 0% exit 100%`, `animation-fill-mode: both`, linear easing):
  1. **Layer 1 — Sea/Background (`.hero-image`)**: `translate3d(0, 0, 0)` → `translate3d(0, var(--motion-parallax-sea-cap), 0)` (`+48px`). `.hero-image` uses `inset-block: calc(-1 * var(--motion-parallax-sea-bleed))` (`-48px`) and `block-size: calc(100% + 2 * var(--motion-parallax-sea-bleed))` inside `.hero { overflow: clip; }`, preventing any exposed blank edges while preserving `.hero`'s exact `100svh` layout dimensions.
  2. **Layer 2 — Middle Coastal/Wave Band (`.hero-coastal-layer`)**: Positioned in the open upper-horizon sea (`top: var(--motion-wave-band-top)` [`51svh`], `height: var(--motion-wave-band-height)` [`40px`], `z-index: 1`, `pointer-events: none`), translating `0` → `var(--motion-parallax-wave-cap)` (`+16px`).
  3. **Layer 3 — Foreground Hero Copy (`.hero-content`)**: Translates `0` → `var(--motion-parallax-copy-cap)` (`-24px`). Placing parallax on `.hero-content` while placing entrance animation on its children (`h1`, `.hero-tagline`, `.hero-actions`) keeps the two transforms decoupled without conflict.
- **About Image Depth (AC4)**:
  Each About image is wrapped in `<div class="about-frame about-frame-coast reveal">` / `<div class="about-frame about-frame-dining reveal">` (`position: relative; overflow: clip; aspect-ratio: var(--frame-ratio); border-radius: var(--radius-xs)`), preserving exact layout grid sizing and asymmetric `90%` offset on `.about-frame-dining` below `75rem`. Each inner `<img>` sits `position: absolute; inset-inline: 0; inset-block: calc(-1 * var(--motion-parallax-about-bleed)); block-size: calc(100% + 2 * var(--motion-parallax-about-bleed)); object-fit: cover;` (`±24px` bleed) and drives `animation-timeline: view(); animation-range: cover 0% cover 100%;` over:
  - `.about-coast`: `-16px` → `+16px` (`--motion-parallax-about-cap`)
  - `.about-dining`: `-22px` → `+22px` (`--motion-parallax-about-secondary-cap`)

### 3. "From the Sea to the Plate" Story & Supporting Wave Accent (AC7–AC15)

- **DOM Anchor Structure**:
  Inside `#catch`, `.catch-grid` contains `.catch-copy.reveal` and `.catch-media` (note: `.catch-media` itself does **not** carry `.reveal` or `opacity: 0`, so the fish remains visible in the hero sea at `scrollY = 0` before `#catch` is revealed!). Inside `.catch-media`:
  1. `.catch-image-frame.reveal` wraps `img.catch-image` and `<span class="catch-shimmer" aria-hidden="true"></span>`.
  2. `.story-fish-anchor` (`position: absolute; left: var(--motion-fish-plate-x)` [`50%`]; `top: var(--motion-fish-plate-y)` [`56%`]; `transform: translate(-50%, -50%); pointer-events: none; z-index: 3;`) holds:
     - `.story-fish` (inline SVG fish, `aria-hidden="true"`, `focusable="false"`): animated along `--catch-tl` (`animation-range: entry 0% entry 100%; animation-fill-mode: both;`) and settling at `translate3d(0, 0, 0) rotate(0deg)` directly on the ceramic plate for all `scrollY >= catchHeight`.
     - `.story-fish-static` (inline SVG fish-on-plate coastal motif, `aria-hidden="true"`, `focusable="false"`): hidden by default when a live scroll driver is active; shown immediately at the plate center whenever `prefers-reduced-motion: reduce` is active or when neither CSS scroll timelines nor JS `rAF` fallback is active.
- **Stacking Context**: `.hero` uses `z-index: 1`, `#catch` uses `position: relative; z-index: 2`, `.site-header` stays `z-index: 10`, and `.skip-link` stays `z-index: 20`. Thus `.story-fish` travels cleanly above `.hero`'s ocean background while never overlapping the sticky header.
- **Hero Text Box Tightening**: `.hero h1`, `.hero-tagline`, and `.hero-actions` use `inline-size: fit-content` (retaining `max-inline-size: var(--prose-measure)` on `.hero-tagline` and `100%` on mobile) so their DOM `getBoundingClientRect()` painted bounds match the actual rendered copy width rather than stretching invisibly across the empty right side of the hero.
- **Wide Route (`>= 48rem`, `@keyframes story-fish-wide`)**:
  Continuously visible (`opacity: 1`) along the unobstructed right-side coastal corridor:
  - **Desktop (`>= 75rem`, `84px` wide)**: `0% (-6vw, -102svh, -14deg)` → `25% (-2vw, -86svh, 10deg)` → `50% (2vw, -60svh, 22deg)` → `75% (2.5vw, -30svh, 14deg)` → `100% (0, 0, 0deg)`.
  - **Tablet (`48rem–74.99rem`, `68px` wide)**: `0% (0, -68svh, -14deg)` → `25% (5vw, -56svh, 10deg)` → `50% (11vw, -40svh, 20deg)` → `75% (5vw, -20svh, 12deg)` → `100% (0, 0, 0deg)`.
- **Compact Phone Route (`< 48rem` at `375px` & `390px`, `@keyframes story-fish-compact`)** (AC10):
  Uses smaller `--motion-fish-size: 52px` (`3.25rem`) and `--motion-fish-compact-scale: 0.9`, tracing a shorter sea-to-plate path that uses the clear `#home`/`#catch` seam and fades cleanly to `opacity: 0` *before* touching text boundaries:
  - `0%`: Hero Sea (`16vw, -108svh, opacity: 1`)
  - `25%`: Leap Crest (`22vw, -112svh, opacity: 1`)
  - `28% -> 31%..41% -> 44%`: Submerges (`opacity: 0`) across the `.hero-content` band (`-108svh` → `-60svh`)
  - `50% -> 75%`: Glides across the `#home`/`#catch` clear seam (`6vw, -60svh` → `-8vw, -59svh`, `opacity: 1`)
  - `78% -> 81%..91% -> 94%`: Dips (`opacity: 0`) across `.catch-copy` (`-58svh` → `-4svh`)
  - `100%`: Settles on the ceramic plate (`0px, 0px, scale 0.9, opacity: 1`).
- **Finite Leap Wave Accent (`.hero-wave-band`, AC12)**:
  Inside `.hero-coastal-layer`, `.hero-wave-band` renders an inline coastal swell `<svg>` (`fill="var(--color-wave-crest)"`) driven by `--catch-tl` (`entry 0%..entry 100%`, single non-looping progression):
  - `0%`: Resting state (`translateY(0)`, `scaleY(1)`, `opacity: var(--motion-wave-resting-opacity)` [`0.42`])
  - `10% -> 24% -> 38%`: Swells during the fish leap (`-8px` lift, `scaleY(1.06)`, `opacity: 0.82`)
  - `42%..56%`: Returns and rests (`opacity: 0.42`, `transform: none`)
  - `66%..100%`: Fades to `opacity: 0` cleanly before scrolling behind `#site-header`.

#### Collision Verification Summary (AC11)

All bounds verified against measured v1.0.0 element geometry (`header: 0..80px` viewport):

| Scroll % | `375×812` Fish & Wave Bounds | `390×844` Fish & Wave Bounds | `768×1024` Fish & Wave Bounds | `1280×800` Fish & Wave Bounds | Collision |
|---|---|---|---|---|---|
| `0%` | Fish `y≈427` (sea); Wave `414..454` (`h1` at `541`) | Fish `y≈431` (sea); Wave `430..470` (`h1` at `573`) | Fish `y≈596` (sea); Wave `522..562` (`h1` at `748`) | Fish `x≈844, y≈318`; Wave `408..448` (`h1` at `494`) | None |
| `25%` | Fish `y_vp≈233`; Wave `y_vp≈256..296` | Fish `y_vp≈233`; Wave `y_vp≈269..309` | Fish `x≈591, y_vp≈600`; Wave `407..447` | Fish `x≈895, y_vp≈298`; Wave `265..305` | None |
| `50%` | Fish `y_doc≈817` (seam `748..892`); Wave `y_vp≈98..138` | Fish `y_doc≈837` (seam `780..924`); Wave `y_vp≈108..148` | Fish `x≈637` (`>518` tagline); Wave `y_vp≈291..331` | Fish `x≈947` (`>721` tagline); Wave `y_vp≈122..162` | None |
| `75%` | Fish `y_doc≈825, y_vp≈339` (seam); Wave `opacity: 0` | Fish `y_doc≈845, y_vp≈350` (seam); Wave `opacity: 0` | Fish `x≈591` (`>353` catch-copy); Wave `opacity: 0` | Fish `x≈953` (`>609` catch-copy); Wave `opacity: 0` | None |
| `100%` | Fish on plate (`188, 1304`); Wave `opacity: 0` | Fish on plate (`195, 1343`); Wave `opacity: 0` | Fish on plate (`553, 1292`); Wave `opacity: 0` | Fish on plate (`921, 1134`); Wave `opacity: 0` | None |

### 4. Driver Selection, `rAF` Fallback, & Off-Screen Pause (`src/client/motion.ts`) (AC5, AC13, AC14, AC15)

`initCoastalMotion(doc = document, win = window): () => void` selects and exposes the active mode on `doc.documentElement` (`data-story-driver` & `data-parallax-driver` = `'css-timeline' | 'raf' | 'static'`):

1. **Reduced Motion (`matchMedia('(prefers-reduced-motion: reduce)').matches === true`)**: Sets `'static'`, cancels any pending `rAF`, detaches scroll listeners, clears inline transforms/opacities, and relies on CSS to show `.story-fish-static` and freeze parallax.
2. **CSS Native Driver (`CSS.supports('animation-timeline', 'view()') && CSS.supports('animation-range', 'entry 0% entry 100%') && CSS.supports('timeline-scope', '--hero-tl')`)**: Sets `'css-timeline'`. Attaches zero scroll or `rAF` loops; browser compositor handles everything and halts automatically when off-screen or `document.hidden`.
3. **Frame-Throttled `rAF` Fallback (`typeof win.requestAnimationFrame === 'function'`)**: Sets `'raf'`.
   - Tracks visibility of `#home`/`#catch` (`storyVisible`) and `#about` (`aboutVisible`) via `IntersectionObserver` (defaulting `true` only if `IntersectionObserver` is unavailable), plus `doc.hidden`.
   - Subscribes to passive `scroll`, `resize`, and `visibilitychange`. Schedules at most **one** `requestAnimationFrame` when an event fires while visible and `!doc.hidden`; **never** schedules recursive idle frames.
   - Inside the frame, computes normalized clamped progress `p ∈ [0, 1]` directly from element geometry (`heroProgress = clamp(scrollY / heroHeight, 0, 1)`, `catchProgress = clamp((innerHeight - catchRect.top) / catchRect.height, 0, 1)`, `aboutProgress = clamp((innerHeight - frameRect.top) / (innerHeight + frameRect.height), 0, 1)`) and applies the exact tokenized transforms/opacities from `tokens.css`.
   - On re-entry (`IntersectionObserver` or `!doc.hidden`), runs one sync frame so the artwork snaps straight to current scroll progress with no autonomous replay.
4. **Static Fallback (neither driver available, or init error)**: Sets `'static'`, keeps all content readable, shows `.story-fish-static`.
5. **Live `prefers-reduced-motion` Change Listener**: Switching to `reduce` mid-session stops `rAF` and switches immediately to `'static'`; switching back to `no-preference` activates `'css-timeline'` or `'raf'` cleanly without hiding any page content.

### 5. Ordered Scroll Reveals & Catch Shimmer (AC16–AC20, AC22)

- **`[data-reveal-group]` Grouping (`src/render/page.ts`)**:
  - `#catch .catch-grid`: `.catch-copy.reveal` (`0`) → `.catch-image-frame.reveal` (`1`)
  - `#menu .menu-header` (title + intro): `#menu-title.reveal` (`0`) → `.section-intro.reveal` (`1`)
  - Each `.menu-category`: `h3.reveal` (`0`) → `.dish-list > li.reveal` (`1, 2, 3...`)
  - `#about .about-header`: `#about-title.reveal` (`0`) → `.about-frame.reveal` (`1, 2`) inside `.about-visuals`, and `.about-pillar.reveal` (`0, 1, 2`) inside `.about-copy`
  - `#reservations .reservation-layout`: `.reservation-intro.reveal` (`0`) → `#reservation-form.reveal` (`1`)
  - `#visit .container`: `#visit-title.reveal` (`0`) → `.visit-details.reveal` (`1`) → `.map-placeholder.reveal` (`2`)
- **DOM-Order Stagger (`src/client/reveal.ts`)**:
  Before observing, `initReveal` assigns `--reveal-index` (`0, 1, 2...`, clamped to `--motion-stagger-max-steps: 5`) to `.reveal` elements within each `[data-reveal-group]` in DOM order (or `0` if standalone). CSS applies `transition-delay: calc(var(--reveal-index, 0) * var(--motion-stagger-step));`.
- **One-Shot Observer & Fallbacks**: Once an element intersects, `.is-revealed` is added and `observer.unobserve(target)` prevents replay. If `IntersectionObserver` is missing or `prefers-reduced-motion: reduce` is active (at load or on live `change` event), `revealAll()` marks every `.reveal` `.is-revealed` and removes `.reveal-ready`; toggling `prefers-reduced-motion` back to `no-preference` never strips `.is-revealed` (AC19).
- **Keyboard Focus Safety (AC22)**: `.reveal:is(:focus, :focus-visible, :focus-within)` forces `opacity: 1; transform: none; transition-delay: 0ms;` so Tab navigation into a target never waits on a reveal or stagger.
- **Catch Shimmer (AC20)**: `.catch-shimmer` inside `.catch-image-frame` (`aria-hidden="true"`, `pointer-events: none`) triggers `@keyframes catch-shimmer-sweep` (`animation-iteration-count: 1`, `--motion-shimmer-duration: 900ms`, `--motion-shimmer-delay: 160ms`, `translateX(-120% -> 120%)`, `opacity: 0 -> 1 -> 0`) only when `.catch-image-frame.is-revealed` is set under `no-preference`.

### 6. Micro-Interactions, Animated Mobile Drawer, & Form Feedback (AC21–AC28)

- **Compositor-Only Property Rule (AC28)**:
  Remove all existing `background-color`, `border-color`, and `color` transitions from `src/styles/main.css` (`.site-header`, `.nav-links a`, `.button`, `.contact-links a`, `.footer-list a`). Color and border changes occur instantaneously.
  - `.site-header::before` holds the solid `--color-primary-frosted` backdrop and fades `opacity: 0 -> 1` (`--motion-interaction-duration`) when `.site-header` has `.is-scrolled` or `.is-open`.
  - Under `@media (hover: hover) and (prefers-reduced-motion: no-preference)`: `.button:hover` lifts by `calc(-1 * var(--motion-lift-distance))` (`-2px`), while `.nav-links a::after`, `.contact-links a::after`, and `.footer-list a::after` scale a `1px` `currentColor` underline via `transform: scaleX(0 -> 1)` + `opacity: 0 -> 1` (`180ms`), and `.brand:hover` gently shifts `opacity: var(--motion-hover-opacity)`.
  - Under `@media (prefers-reduced-motion: no-preference)`: `:active` gives `.button` `scale(var(--motion-press-scale))` (`0.985`) and links `translateY(var(--motion-press-distance))` (`1px`).
  - Dish rows (`.dish-list > li`) remain completely non-interactive (`no cursor: pointer`, `no tabindex`, `no hover/press transform`).
- **Animated Mobile Drawer (`src/client/nav.ts`, AC23)**:
  - Open: `navigation.hidden = false`, `navigation.inert = false`, `navigation.removeAttribute('aria-hidden')`, `toggle.setAttribute('aria-expanded', 'true')`, `toggle.setAttribute('aria-label', 'Close navigation menu')`, add `.is-open` (playing `@keyframes drawer-in` over `220ms` using `transform: translateY(-8px -> 0)` and `opacity: 0 -> 1`).
  - Close (via toggle, link click, or `Escape`):
    - **Synchronously at activation**: `toggle` updates `aria-expanded="false"` and `aria-label="Open navigation menu"`; `Escape` calls `toggle.focus({ preventScroll: true })` immediately; `navigation.inert = true` and `navigation.setAttribute('aria-hidden', 'true')` immediately strip all drawer links from Tab order and the accessibility tree.
    - **Visual exit**: When `prefers-reduced-motion: no-preference` and on mobile (`< 48rem`), `.nav-links` adds `.is-closing` (`@keyframes drawer-out`, `220ms`, `opacity: 1 -> 0`, `translateY(0 -> -8px)`) and defers `navigation.hidden = true` until `animationend` (with a `260ms` fallback timer for non-animating DOMs like `jsdom`, cancelled cleanly if re-opened mid-exit). Under `prefers-reduced-motion: reduce` or desktop switch, `navigation.hidden = true` runs synchronously with zero timer.
- **Reservation Focus & Status Transitions (`src/render/page.ts`, `src/styles/main.css`, AC24–AC27)**:
  - Wrap each control in `<div class="field-control">`. `.field-control::after` renders a decorative `2px` Burnt Coral focus bar (`position: absolute; inset-inline: var(--space-xs); inset-block-end: 0; pointer-events: none; transform: scaleX(0); opacity: 0;`) that transitions to `scaleX(1); opacity: 1` on `:focus-within` without changing control height or delaying the immediate `:focus-visible` `2px` outline.
  - `.field-error:not([hidden])`, `.success-banner`, and `.error-banner` play `@keyframes status-enter` (`200ms`, `translateY(6px -> 0)` / `-6px` for errors, `opacity: 0 -> 1`) while `src/client/reservation.ts` continues updating `aria-invalid`, `aria-describedby`, `#reservation-status` text, and first-invalid-control focus synchronously.

### `DESIGN.md` Changes Summary

`DESIGN.md` has been updated at the repository root and verified with `npm run lint:design` (`0` errors, `0` warnings):
- Added decorative color tokens `shimmer-highlight` and `wave-crest` plus `mobile-drawer`, `hero-wave-band`, `catch-shimmer`, `story-fish`, and `field-focus-accent` component definitions.
- Expanded `motion` tokens to cover all durations, delays, easings (`ease-out`, `ease-in-out`, `linear`), travel distances, interaction scales/opacities, parallax caps/bleeds, wave resting/leap parameters, and desktop/tablet/compact-phone fish route waypoints.
- Added the fourth Inspo reference (**BIG**, `https://big.dk`) and updated the Motion & Micro-interaction, Components, and Do's and Don'ts sections.

### Files to Add / Update

| File | Action | Purpose |
|---|---|---|
| `DESIGN.md` | Updated (this stage) | Complete WI-2 motion tokens, decorative colors, components, and 4th Inspo reference |
| `vitest.config.ts` | Update | Add `include: ['tests/**/*.test.ts']` so `.factory/` skill scripts are excluded |
| `src/styles/tokens.css` | Update | Map all new `DESIGN.md` color & motion tokens (including `@media` fish route tokens) |
| `src/styles/main.css` | Update | Compositor-only transitions, hero entrance/parallax, About depth, fish/wave timelines, staggered reveals, shimmer, drawer animations, field focus & status banners, reduced-motion & `@supports` fallbacks |
| `src/render/page.ts` | Update | Add inline coastal wave & fish/static-plate SVGs, `.about-frame`, `.catch-image-frame` + `.catch-shimmer`, `[data-reveal-group]`, and `.field-control` wrappers |
| `src/client/motion.ts` | Add | Driver selection (`css-timeline` / `raf` / `static`), throttled `rAF` fallback, off-screen/hidden pause, live `prefers-reduced-motion` switching |
| `src/client/reveal.ts` | Update | Assign DOM-order `--reveal-index` within `[data-reveal-group]`, non-rehiding reduced-motion listener |
| `src/client/nav.ts` | Update | Synchronous `inert` / `aria-hidden` on close with animated exit & re-open race safety |
| `src/main.ts` | Update | Initialize `initCoastalMotion()` alongside `initNav()`, `initReveal()`, `initReservationForm()` |
| `tests/design.test.ts` | Update | Assert motion token parity (`tokens.css` vs `main.css`), compositor-only transitions (no `color`/`background-color`/`border-color` transitions), zero hardcoded motion values in `main.css` |
| `tests/render.test.ts` | Update | Assert decorative SVG accessibility (`aria-hidden="true"`, `focusable="false"`), reveal groups, wrapped image frames, no extra tab stops |
| `tests/interaction.test.ts` | Update | Assert `inert` / `aria-hidden` synchronous state during drawer exit, immediate `Escape` focus return, DOM-order stagger assignment, non-rehiding dynamic reduced motion, synchronous reservation states |
| `tests/motion.test.ts` | Add | Unit/DOM tests for driver selection (`css-timeline` / `raf` / `static`), three-rate parallax clamping, fish start/progress/plate clamping & reverse scroll, compact phone route, off-screen & `document.hidden` rAF pause, live reduced-motion swap |

---

## Decisions

### ADR-1: CSS Scroll-Driven Timelines (`view-timeline` + `timeline-scope`) with Event-Driven `rAF` Fallback
- **Decision**: Drive hero parallax, About depth, the fish sea-to-plate story, and the finite leap wave using declarative CSS `view-timeline` / `animation-timeline: view()` (`timeline-scope: --hero-tl, --catch-tl` on `main`), backed by an event-driven `requestAnimationFrame` fallback in `src/client/motion.ts` and a static fallback when neither is available.
- **Context**: AC2, AC4, AC5, AC8, AC13, AC15, and AC30 require native scroll-linked motion using `animation-timeline: scroll()` or `view()` where supported, an identical `rAF` fallback where unsupported, zero idle frame loops when off-screen or hidden, zero runtime dependencies, and a static fish-on-plate fallback when disabled.
- **Alternatives considered**:
  1. *JS scroll listener + `rAF` on all browsers*: Fails AC5/AC15 ("uses `animation-timeline: scroll()` or `view()`" when supported) and runs main-thread scroll math unnecessarily in modern Chromium.
  2. *`animation-timeline: scroll(root)` with fixed pixel `animation-range`*: Breaks responsive alignment across `375×812`, `390×844`, `768×1024`, and `1280×800` because `#home` (`100svh`) and `#catch` heights differ at every viewport size.
  3. *Third-party animation library (GSAP ScrollTrigger / Motion)*: Violates AC30 (zero new runtime dependencies) and bloats JS bundle size.
- **Consequences**: Compositor-thread scroll animations on Chromium with exact responsive synchronization (`#home` exit and `#catch` entry match `scrollY = 0` to full `#catch` view at every viewport), paired with a tiny (< 3 KB) `rAF` fallback sharing the same token coordinates. Requires testing both CSS-native and `rAF` paths in unit/QA verification.

### ADR-2: Anchor Fish SVG inside `.catch-media` (Outside `.reveal`) with Wide and Compact Keyframe Routes
- **Decision**: Render `.story-fish` and `.story-fish-static` inside `.story-fish-anchor` (`50%, 56%`) as siblings of `.catch-image-frame.reveal` inside `.catch-media`, using two responsive `@keyframes` (`story-fish-wide` `>= 48rem` and `story-fish-compact` `< 48rem`) mapped to `tokens.css` variables.
- **Context**: AC7, AC10, AC11, AC14, and AC17 require `.catch-copy` to reveal before `.catch-image`, the fish to start visible in the hero sea at `scrollY = 0`, land on the Catch plate across all widths, stay locked on the plate for all downward scrolling, switch to a compact route on phones, and never overlap text or controls at `0%, 25%, 50%, 75%, 100%`.
- **Alternatives considered**:
  1. *`position: fixed` viewport overlay for the fish*: Fails AC7 ("remains at that plate destination for all further downward scrolling") without complex sticky-handoff glitches across `#menu` and `#about`.
  2. *Placing the fish inside `.catch-grid.reveal` or `.catch-image-frame.reveal`*: At `scrollY = 0`, the unrevealed container has `opacity: 0`, hiding the fish in the hero sea.
  3. *One continuous vertical path down the center on `375px` mobile*: Inevitably collides with full-width `.hero-tagline`, `.hero-actions`, and `.catch-copy` text blocks on narrow screens.
- **Consequences**: At `100%` (and static fallback), the fish lands at `(0, 0)` relative to `.story-fish-anchor` (`50%, 56%` of `.catch-image`), guaranteeing exact plate placement at every resolution while never colliding with text at `0/25/50/75/100%` on `375, 390, 768, 1280`.

### ADR-3: Synchronous `inert` + `aria-hidden` with Deferred `hidden` for Animated Mobile Drawer Exit
- **Decision**: On mobile drawer close activation, immediately update `aria-expanded="false"`, `aria-label`, `navigation.inert = true`, and `navigation.setAttribute('aria-hidden', 'true')`, play the `220ms` `opacity` + `transform` exit animation, and defer `navigation.hidden = true` until exit completion (or synchronously when `prefers-reduced-motion: reduce` or desktop applies).
- **Context**: AC23 requires the drawer to visually fade/slide out while simultaneously removing drawer links from keyboard Tab order and the accessibility tree at activation (and returning focus on `Escape` immediately).
- **Alternatives considered**:
  1. *Setting `navigation.hidden = true` immediately on close*: Sets `display: none` immediately, preventing any visual exit animation.
  2. *Leaving `hidden = false` permanently and toggling only `visibility` / `pointer-events`*: Risks stale CSS states and diverges from the existing `[hidden]` semantics when JS is disabled or reduced motion is enabled.
- **Consequences**: Screen readers and keyboard Tab users lose access to closed links immediately at activation while sighted users see a smooth `220ms` exit. Existing `nav` unit tests in `tests/interaction.test.ts` that checked synchronous `navigation.hidden === true` after close will be updated to assert synchronous `inert === true`, `aria-hidden === 'true'`, `is-closing`, and post-exit `hidden === true`.

### ADR-4: Compositor-Only Transitions (`transform` + `opacity`) and Pseudo-Element Header Backdrop
- **Decision**: Restrict every CSS `transition` and `@keyframes` rule in `main.css` to `transform` and `opacity` only, replacing the existing `background-color`, `border-color`, and `color` transitions from WI-1 with instantaneous color/border changes and a `.site-header::before` opacity-fading backdrop layer.
- **Context**: AC28 explicitly mandates that every animated property is `transform` or `opacity` and that color and border changes are instantaneous.
- **Alternatives considered**:
  1. *Leaving WI-1's `background-color` / `color` transitions untouched*: Directly fails AC28 inspection.
  2. *Animating `.site-header` `backdrop-filter` or `background`*: Fails AC28 (`filter` / `background` forbidden).
- **Consequences**: 100% compositor-thread transitions across the entire stylesheet with zero paint/layout triggers on hover, focus, or scroll header state changes.

### ADR-5: Restrict `vitest.config.ts` `include` to `tests/**/*.test.ts`
- **Decision**: Add `include: ['tests/**/*.test.ts']` to `vitest.config.ts`.
- **Context**: During baseline verification, `npm test` failed because Vitest's default glob collected `.factory/skills/extract-design-md/tests/extract-live-url.test.mjs`, which imports `puppeteer` (not a dependency of this repo).
- **Alternatives considered**:
  1. *Installing `puppeteer` into `devDependencies`*: Unnecessary heavy browser download in `package.json` just to run an unrelated skill test.
  2. *Editing `.factory/`*: Prohibited by workspace rules.
- **Consequences**: `npm test` deterministically executes only the project's test suite (`tests/**/*.test.ts`) and exits 0 cleanly (AC34).

---

## UI

### References

| Site | Link | What we take from it | What we leave |
|---|---|---|---|
| **Mirazur** | https://mirazur.fr | Full-bleed coastal horizon hero framing, editorial serif display paired with clean sans, slate-blue and warm sand tonal balance, spacious vertical rhythm | Top-right stacked outlined button wall, centered icon emblem replacing wordmark, all-caps tracked body text |
| **Atomix** | https://atomixnyc.com | Understated fine-dining restraint, deep ink surfaces balanced by warm coral accents, uncluttered single-line navigation | Dark-mode-only textile canvas, centered floating nav without hero headline or primary CTA |
| **Blue Bottle Coffee** | https://bluebottlecoffee.com | Strict 4px/8px structural spacing rhythm, hairline editorial dividers instead of card borders, high-contrast typographic hierarchy | Multi-product e-commerce cards, rounded category pill filters |
| **BIG** | https://big.dk | Spatial depth between large-format photography and calm editorial typography, crisp `150ms–180ms` ease-out/ease-in-out motion pacing | All-caps navigation labels, square icon badges on project cards |

### Screens, Sections, and States

| Section / State | Behavior & Visual Design | `DESIGN.md` Tokens & Components |
|---|---|---|
| **Sticky Header & Mobile Drawer** | Transparent gradient bar over hero at `y = 0`; `.site-header::before` fades `opacity` (`180ms`) on `.is-scrolled` / `.is-open`. Desktop nav links show `1px` `scaleX` underline on hover/current. Mobile drawer fades/slides (`220ms`, `8px`) with synchronous `inert` & `aria-hidden` on close. | `components.site-header`, `components.mobile-drawer`, `motion.interaction-duration`, `motion.drawer-duration`, `motion.drawer-offset` |
| **Hero (`#home`)** | Hero `<img>` renders at `opacity: 1` (`48px` vertical bleed). `h1`, `.hero-tagline`, and `.hero-actions` enter sequentially (`0/90/180ms` delays, `460ms`, `14px` rise); focus cancels delay immediately. Three-rate parallax (`sea +48px`, `wave +16px`, `copy -24px`) across `#home` exit. | `typography.hero-display`, `components.hero-scrim`, `components.hero-wave-band`, `components.button-primary`, `components.button-secondary-hero`, `motion.parallax-*` |
| **Catch of the Day (`#catch`)** | `.catch-copy` reveals before `.catch-image-frame` (`70ms` stagger). One-shot `.catch-shimmer` (`900ms`, `160ms` delay) sweeps across photo. `.story-fish` travels from hero sea (`0%`) to plate (`50%, 56%`) and locks on plate; static `.story-fish-static` replaces it in reduced motion or static fallback. | `components.catch-highlight`, `components.catch-tag`, `components.catch-shimmer`, `components.story-fish`, `colors.shimmer-highlight`, `motion.shimmer-*`, `motion.fish-*` |
| **Menu (`#menu`)** | Heading & intro reveal (`0/70ms`); each `.menu-category` staggers its `h3` (`0`) then dish `<li>` rows (`70ms` steps, capped at `5`) in DOM order. Dish rows stay strictly non-interactive. | `typography.heading-section`, `typography.heading-category`, `motion.stagger-step`, `motion.stagger-max-steps`, `motion.reveal-duration` |
| **About (`#about`)** | Heading precedes clipped `.about-frame` image pair (differential inner `<img>` scroll depth `±16px` / `±22px` inside `±24px` bleed); three `.about-pillar` blocks stagger in DOM order. | `components.section-warm`, `motion.parallax-about-*`, `motion.stagger-step` |
| **Reservations (`#reservations`)** | Heading/intro precede form. Empty state shows crisp controls; focus reveals `.field-control::after` Burnt Coral bar (`scaleX`, `180ms`) without delaying `:focus-visible` ring. Invalid submit exposes synchronous `aria-invalid`, `aria-describedby`, focus on first error, and animated `.field-error` (`200ms`). Valid/failed hooks animate `.success-banner` / `.error-banner` (`200ms`) while updating `aria-live="polite"` synchronously. | `components.form-input`, `components.field-focus-accent`, `components.error-banner`, `components.success-banner`, `motion.message-duration`, `motion.message-offset` |
| **Visit Us (`#visit`) & Footer** | Heading precedes `.visit-details` (`1`) and `.map-placeholder` (`2`). Contact and footer social links use `1px` `scaleX` hover underline + press feedback (`transform`/`opacity` only). | `components.map-placeholder`, `motion.interaction-duration`, `motion.hover-opacity` |
| **Reduced-Motion / No-JS / No-Observer Fallback** | All `.reveal` and hero copy render immediately at `opacity: 1; transform: none`; hover/press/drawer/form/shimmer animations disabled; parallax stops; `.story-fish-static` renders on the Catch plate. | `@media (prefers-reduced-motion: reduce)`, `[data-story-driver="static"]` |

### Responsive Behaviour

- **`375px` & `390px` (Compact Phone)**: Single-column stack, `24px` gutter, animated mobile drawer, compact fish (`52px`, `0.9` scale) following the Hero Sea → `#home`/`#catch` seam → Catch Plate route with zero horizontal overflow (`scrollWidth === innerWidth`).
- **`768px` (Tablet)**: Single-line desktop nav, 2-column menu/About/Visit layouts, `68px` fish gliding along the open right corridor (`x >= 553px`) clear of `.hero-tagline` and `.catch-copy`.
- **`1280px` (Desktop)**: `1200px` centered container, `100svh` hero, `84px` fish arcing smoothly along the right coastal corridor (`x >= 844px`) onto the Catch plate.

### Accessibility Notes

- All decorative SVGs (`.hero-wave-svg`, `.story-fish`, `.story-fish-static`) and `.catch-shimmer` carry `aria-hidden="true"`, `focusable="false"`, and `pointer-events: none`, adding zero tab stops or screen-reader noise.
- Keyboard focus never waits on an animation or sits behind decorative artwork (`:focus` / `:focus-visible` / `:focus-within` cancels reveal/entrance delays immediately).
- Closing the mobile drawer applies `inert` and `aria-hidden="true"` at activation; `Escape` returns focus immediately to `#menu-toggle`.
- `prefers-reduced-motion: reduce` is respected at load and on dynamic OS/DevTools toggle without ever re-hiding revealed content.

---

## Testing Strategy

| Acceptance Criteria | Verification Method |
|---|---|
| **AC1, AC6, AC19, AC22** (Hero entrance, non-blocking photo, focus safety) | CSS rule assertions in `tests/design.test.ts` (durations sum `<= 1000ms`, `:focus-within` override, reduced-motion disablement) + Chrome QA trace with slow/blocked image & Tab traversal |
| **AC2, AC3, AC4, AC5** (Three-rate parallax, caps, About depth, fallback) | Unit tests in `tests/motion.test.ts` (driver detection `css-timeline` / `raf` / `static`, clamped transforms at `0, 0.5, 1, >1`, 3 distinct rates) + Chrome QA computed transform sampling |
| **AC7–AC15** (Sea-to-plate fish, compact route, collision-free, wave accent, pause, static reduced-motion) | `tests/motion.test.ts` (clamping, reverse scroll, compact viewport selection, off-screen/hidden-tab pause with zero idle `rAF` calls, live `prefers-reduced-motion` swap) + `tests/render.test.ts` (`aria-hidden`, `focusable="false"`) + Chrome QA `getBoundingClientRect()` collision matrix at `0%, 25%, 50%, 75%, 100%` across `375, 390, 768, 1280` in both scroll directions |
| **AC16–AC19** (One-shot reveal, DOM-order stagger, missing-observer fallback, non-rehiding reduced motion) | `tests/interaction.test.ts` (group `--reveal-index` assignment in DOM order, `unobserve` after entry, missing `IntersectionObserver` fallback, dynamic `prefers-reduced-motion` toggle off/on preserving `.is-revealed`) |
| **AC20–AC27** (Catch shimmer, control states, drawer, reservation focus & synchronous status) | `tests/interaction.test.ts` (drawer synchronous `inert`/`aria-hidden` on close, `Escape` focus return, post-exit `hidden`, validation & submission outcomes) + `tests/design.test.ts` (finite shimmer `iteration-count: 1`) + Chrome QA |
| **AC28, AC29, AC30** (Compositor-only, centralized tokens, zero deps) | `tests/design.test.ts` parses `tokens.css` & `main.css` verifying zero `color`/`background-color`/`border-color`/`width`/`height` transitions and zero hardcoded `ms`/`s`/motion values in `main.css`; `npm run lint:design` (`0` errors); `package.json` dependency check |
| **AC31–AC34** (CLS `0.00`, LCP `< 1000ms`, Lighthouse `100`, regression suite) | `npm test` + `npm run build` + Chrome DevTools cold-load performance trace (`390×844`) & Lighthouse mobile audit (`A11y/BP/SEO = 100`) + before/after screenshot evidence at `375, 390, 768, 1280` |

---

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Mobile fish path intersecting text if copy wraps taller than measured baseline | Fails AC11 on `375px` or `390px` | Compact path stays strictly in the upper Hero Sea (`0%–28%`) and middle `#home`/`#catch` `144px` seam (`44%–78%`), fading `opacity: 0` well before crossing `h1` or `.catch-copy`; QA verifies exact `getBoundingClientRect()` overlap = `0` at all 5 checkpoints |
| CSS `view-timeline` + `timeline-scope` unsupported in older browsers or differing scrollport calculation | Parallax or fish fails to animate or drifts | Feature-detect all three properties (`animation-timeline`, `animation-range`, `timeline-scope`) before choosing `'css-timeline'`, falling back seamlessly to `rAF` or static fish-on-plate |
| Hero copy entrance starting at `opacity: 0` hurting LCP or delaying keyboard focus | Fails AC22 or AC31 (`LCP < 1000ms`) | Keep `.hero-image` at `opacity: 1` immediately (LCP candidate), finish copy entrance within `640ms`, and cancel entrance immediately on `:focus` / `:focus-visible` / `:focus-within` |
| Rapid open/close of mobile drawer mid-exit leaving `hidden = true` or `inert = true` while open | Breaks AC23 navigation | Cancel any pending exit timer and clear `.is-closing` / `inert` / `aria-hidden` at the start of `openMenu()`, and test rapid toggle cycles in `tests/interaction.test.ts` |
| `vitest` picking up `.factory/` skill tests during `npm test` | Fails AC34 (`npm test` exit 1) | Explicitly scope `vitest.config.ts` with `include: ['tests/**/*.test.ts']` |
