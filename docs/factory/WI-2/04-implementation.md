# WI-2 Implementation Report: Animation Enhancements

## Summary of Changes

Implemented the WI-2 coastal animation enhancements for Salt & Tide following `docs/factory/WI-2/01-requirements.md`, `docs/factory/WI-2/02-design.md`, `docs/factory/WI-2/03-plan.md`, and `DESIGN.md`, with zero new runtime dependencies. Motion patterns (compositor-only `transform`/`opacity` animations, `@supports`-gated CSS Scroll-Driven Animations with `animation-timeline`/`animation-range` declared after `animation`, opt-in `prefers-reduced-motion: no-preference`, and `rAF` fallback) were shaped by **Modern Web Guidance**.

### Files Changed / Added

- **`vitest.config.ts`**: Added `include: ['tests/**/*.test.ts']` so Vitest excludes `.factory/` skill tests.
- **`DESIGN.md` & `src/styles/tokens.css`**: Added shimmer start/end (`--motion-shimmer-start`, `--motion-shimmer-end`) and fish rotation tokens (`--motion-fish-wide-p*-rot-{desktop,tablet}`) to `DESIGN.md`, and mapped all decorative colors (`--color-shimmer-highlight`, `--color-wave-crest`) and `--motion-*` tokens plus responsive `@media` fish aliases into `src/styles/tokens.css`.
- **`src/render/page.ts`**:
  - Added pure inline SVG helpers `renderHeroWaveSvg()`, `renderStoryFishSvg()`, and `renderStaticPlateFishSvg()` with `aria-hidden="true"` and `focusable="false"`.
  - Inserted `.hero-coastal-layer` / `.hero-wave-band` in `#home`.
  - Placed `.catch-media` outside `.reveal` in `#catch`, wrapped the Catch photo and `.catch-shimmer` in `.catch-image-frame.reveal`, and anchored `.story-fish` / `.story-fish-static` inside `.story-fish-anchor`.
  - Grouped `#menu`, `#about`, `#reservations`, and `#visit` with `[data-reveal-group]` and `.reveal` while keeping menu dish `<li>` rows strictly non-interactive.
  - Wrapped About photographs in clipped `.about-frame-coast` / `.about-frame-dining` containers and wrapped all 7 reservation controls in `.field-control`.
- **`src/styles/main.css`**:
  - Removed all `color`, `background-color`, and `border-color` transitions so every transition and `@keyframes` animates only `transform` and `opacity`; moved `.site-header` backdrop fading to `.site-header::before` `opacity`.
  - Added hero copy staggered entrance (`hero-enter`, completing at `640ms <= 1,000ms`) with immediate cancellation on `:focus` / `:focus-visible` / `:focus-within`.
  - Added `@supports ((animation-timeline: view()) and (animation-range: entry 0% entry 100%) and (timeline-scope: --hero-tl))` scroll-driven rules for three-rate hero parallax (`hero-image`, `hero-coastal-layer`, `hero-content`), About image depth, finite leap wave accent (`hero-wave-leap`), and compact/wide sea-to-plate fish paths (`story-fish-compact`, `story-fish-wide`).
  - Added DOM-order stagger delay (`calc(var(--reveal-index, 0) * var(--motion-stagger-step))`), focus delay cancellation, one-shot `catch-shimmer-sweep`, drawer open/close animations (`drawer-in` / `drawer-out`), `.field-control::after` focus bar, `status-enter` / `error-enter` banners, and hover/press micro-interactions.
  - Configured `@media (prefers-reduced-motion: reduce)` and `[data-story-driver="static"]` to stop decorative motion, keep content visible, and render `.story-fish-static`.
- **`src/client/motion.ts` & `src/main.ts`**: Added `initCoastalMotion()` plus pure helpers (`clampProgress`, `selectMotionDriver`, `computeHeroParallaxOffsets`, `computeAboutParallaxOffset`, `computeFishState`, `computeWaveState`) supporting `css-timeline`, event-driven `raf` fallback (pausing with zero idle frames when off-screen via `IntersectionObserver` or when `document.hidden` is true), and `static` fallback with live `prefers-reduced-motion` switching.
- **`src/client/reveal.ts`**: Assigned DOM-order `--reveal-index` within `[data-reveal-group]` containers (clamped to `--motion-stagger-max-steps: 5`), kept one-shot `IntersectionObserver` unobserve behavior, and ensured dynamic `prefers-reduced-motion` changes never re-hide revealed targets.
- **`src/client/nav.ts`**: Updated `initNav()` so mobile drawer close synchronously updates `aria-expanded`, `aria-label`, `inert`, `aria-hidden="true"`, and `Escape` focus restoration while deferring `hidden = true` until `animationend` (with a `260ms` failsafe timer, cancelled if re-opened mid-exit, and synchronous under reduced motion or desktop).
- **`tests/design.test.ts`, `tests/render.test.ts`, `tests/interaction.test.ts`, `tests/motion.test.ts`**: Expanded existing suites and added `tests/motion.test.ts` covering all WI-2 requirements.
- **`README.md` & `CHANGELOG.md`**: Documented motion tokens, scroll-driven fallbacks, reduced-motion handling, and `[Unreleased]` WI-2 changes.

## How to Run, Lint, Test, and Build

```sh
npm install
npm run lint:design
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

## Verification Results

### Automated Checks (Observed After Final Code Edits)

- **Dependency audit (`git diff main -- package.json package-lock.json`)**: Empty diff (zero new runtime or dev dependencies).
- **`npm run lint:design`**: Passed with `0` errors, `0` warnings (`30 colors, 10 typography scales, 4 rounding levels, 19 spacing tokens, 18 components`).
- **`npm test` (`vitest run`)**: **4 test files, 68/68 tests passed**:
  - `tests/design.test.ts`: 8 passed
  - `tests/render.test.ts`: 19 passed
  - `tests/motion.test.ts`: 7 passed
  - `tests/interaction.test.ts`: 34 passed
- **`npm run build` (`tsc --noEmit && vite build`)**: Exited `0` (`dist/index.html` 28.72 kB, CSS 35.27 kB, JS 16.22 kB).

### Real-Browser Verification (`dist/` via Chromium 156.0.8078.129 & Lighthouse 13.8.0)

- **Lighthouse Mobile Audit** (`http://127.0.0.1:4173/`):
  - **Accessibility**: `100`
  - **Best Practices**: `100`
  - **SEO**: `100`
  - **Performance**: `92` (`CLS`: `0`)
- **Cold-Load Mobile Trace (`390×844`, cache disabled, no throttling)**:
  - **CLS**: `0`
  - **LCP**: `396ms` (`< 1,000ms`)
  - **Active Drivers**: `data-story-driver="css-timeline"`, `data-parallax-driver="css-timeline"`
  - **Blocked Hero Image Check (AC6)**: With `images.unsplash.com` aborted, `#main-content`, `.hero-tagline`, and `.hero-actions` still settled at `opacity: "1"` within `750ms`.
- **Three-Rate Hero Parallax & About Depth (`1280×800`)**:
  - At `scrollY = 400`: `.hero-image` `translateY(24px)`, `.hero-coastal-layer` `translateY(8px)`, `.hero-content` `translateY(-12px)` (three distinct displacements); About images showed differential transforms (`2.44808px` vs `3.20193px`).
- **AC11 Collision & Overflow Matrix (`0%, 25%, 50%, 75%, 100%` downward & upward)**:
  - `375×812`, `390×844`, `768×1024`, `1280×800`: **0 painted-bound collisions** (`hits: []`) between `.story-fish` / `.hero-wave-band` and visible text/navigation/controls across all 9 checkpoints at every viewport, with **0 horizontal overflow** (`scrollWidth <= innerWidth`).
- **Mobile Drawer, Form, Reduced Motion & Console**:
  - `390×844` drawer open/Escape close: synchronous `aria-expanded="false"`, `inert: true`, `aria-hidden="true"`, `.is-closing`, immediate focus return to `#menu-toggle`, and `hidden: true` after exit completion.
  - Reservation invalid submit: `aria-invalid="true"`, visible `#name-error`, focus on `#name`; valid submit rendered `.success-banner` with `"not a confirmed booking"`.
  - Emulated `prefers-reduced-motion: reduce`: `data-story-driver="static"`, `.story-fish` `display: none`, `.story-fish-static` `display: block`, `0` hidden `.reveal` elements.
  - Console errors / uncaught exceptions: `0` / `0`.

## Notes / Left Undone

- None in implementation scope. Note that the live v1.0.0 LAN preview (`http://192.168.100.90:8080`) was unreachable from this isolated sandbox container during verification; baseline viewport geometry from `docs/factory/WI-2/02-design.md` was used for comparison.
