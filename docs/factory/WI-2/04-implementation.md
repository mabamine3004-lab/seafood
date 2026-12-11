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
- **`npm test` (`vitest run`)**: **4 test files, 73/73 tests passed**:
  - `tests/design.test.ts`: 9 passed
  - `tests/render.test.ts`: 19 passed
  - `tests/motion.test.ts`: 9 passed
  - `tests/interaction.test.ts`: 36 passed
- **`npm run build` (`tsc --noEmit && vite build`)**: Exited `0` (`dist/index.html` 28.72 kB, CSS 34.82 kB, JS 17.49 kB).

### Real-Browser Verification (`dist/` via Chromium & Lighthouse)

- **Hero Blur & Settlement (`390×844` & `1280×800`)**:
  - After initial entrance (`750ms`), `#home` gained `.is-hero-settled`; focusing and blurring `.hero-actions a` and `#main-content` left both at `opacity: "1"`, `transform: "none"`, `animationName: "none"`.
  - Immediately after fresh reload (focusing mid-entrance before `animationend` and blurring), `#home` settled permanently (`is-hero-settled: true`) and `.hero-actions` stayed at `opacity: "1"`, `transform: "none"`, `animationName: "none"`.
- **Button `:hover` / `:active` Cascade (`1280×800`)**:
  - Local stylesheet CSSOM rules place `.button:active, .menu-toggle:active` (index `136`) after `@media (hover: hover) and (prefers-reduced-motion: no-preference)` `.button:hover, .menu-toggle:hover` (index `135`) and before `@media (prefers-reduced-motion: reduce)` (index `138`).
  - Pressing `.hero-actions .button-primary` while `:hover` and `:active` both matched resolved `transform` to `matrix(0.985, 0, 0, 0.985, 0, 0)`. (Note: headless Linux Chromium in this container reports `(hover: hover): false` because no physical pointing device is attached, so hover-only `:hover` lift was verified via CSSOM rule inspection and `tests/design.test.ts`.)
- **Contact/Footer Underlines & Focus Reveal Persistence**:
  - `getComputedStyle(el, '::after').content` returned `"none"` for `.contact-links a` and `.footer-list a`.
  - Focusing `#name` inside unrevealed `#reservation-form.reveal` added `.is-revealed` immediately and retained `.is-revealed` after blur.
  - Console errors / uncaught exceptions: `0` / `0`.
- **Earlier WI-2 Full-Page & Lighthouse Checks (`dist/` prior to rework edits)**:
  - Lighthouse Mobile (`100` Accessibility, `100` Best Practices, `100` SEO, `92` Performance, `0` CLS), cold-load LCP `396ms`, three-rate hero parallax & About depth, AC11 collision matrix (`0` collisions across `375×812`, `390×844`, `768×1024`, `1280×800`), mobile drawer, reservation validation, and reduced-motion static fish checks all passed.

## Review Feedback Addressed (Rework Round 1)

Addressed all 6 findings from Alex's review (`docs/factory/WI-2/05-review.md`):

1. **[Blocking] Hero entrance replaying from `opacity: 0` on blur (`src/styles/main.css`, `src/client/motion.ts`, `tests/design.test.ts`, `tests/motion.test.ts`)**: Added `.hero.is-hero-settled :is(#main-content, .hero-tagline, .hero-actions)` alongside the pre-JS `:focus/:focus-visible/:focus-within` rule, and updated `initCoastalMotion()` to permanently apply `.is-hero-settled` on `#home` via `focusin`, `.hero-actions` `animationend` (`hero-enter`), pre-existing focus, and reduced-motion activation.
2. **[Blocking] `:hover` overriding `:active` press feedback (`src/styles/main.css`, `tests/design.test.ts`)**: Moved `.button:active, .menu-toggle:active` and `.nav-links a:active, .contact-links a:active, .footer-list a:active` into a `@media (prefers-reduced-motion: no-preference)` block after the `@media (hover: hover)` `:hover` block (and before `@media (prefers-reduced-motion: reduce)`), matching natural-interactions LVHA ordering.
3. **[Non-blocking] Per-frame `getComputedStyle` lookups in `rAF` fallback (`src/client/motion.ts`, `tests/motion.test.ts`)**: Cached parsed motion config on `attachRafDriver()` and refreshed it on `window` `resize` instead of calling `readMotionConfig()` on every scroll frame.
4. **[Non-blocking] Keyboard focus re-hiding `.reveal` inside bottom `8%` `rootMargin` (`src/client/reveal.ts`, `tests/interaction.test.ts`)**: Added a `focusin` listener (and initial `activeElement` check) in `initReveal()` to add `.is-revealed` and call `observer.unobserve()` on the enclosing `.reveal` element.
5. **[Non-blocking] Double underline on `.contact-links a` and `.footer-list a` (`src/styles/main.css`, `DESIGN.md`, `tests/design.test.ts`)**: Removed `::after` pseudo-element underlines from `.contact-links a` and `.footer-list a` (keeping their native underline, instantaneous color hover, and `opacity: var(--motion-hover-opacity)` hover feedback), and updated `DESIGN.md` prose to match.
6. **[Non-blocking] `Escape` focus order and derived drawer close failsafe (`src/client/nav.ts`, `tests/interaction.test.ts`)**: Moved `toggle.focus({ preventScroll: true })` ahead of `setNavigationInert(true)` on `Escape`, and derived the close failsafe timeout from `--motion-drawer-duration` plus a `40ms` buffer (`260ms` fallback).

## Notes / Left Undone

- None in implementation scope. Note that the live v1.0.0 LAN preview (`http://192.168.100.90:8080`) was unreachable from this isolated sandbox container during verification; baseline viewport geometry from `docs/factory/WI-2/02-design.md` was used for comparison.
