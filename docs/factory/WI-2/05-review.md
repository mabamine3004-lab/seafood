# WI-2 Code Review: Animation Enhancements (Rework Round 1)

## Verdict

**Approved** — all blocking and non-blocking findings from the initial review have been resolved cleanly, regression tests cover every fix, and automated plus real-browser verification passed with zero blocking issues.

## Summary

Re-reviewed `git log main..HEAD`, the rework diff (`d63b9da..HEAD`), and the full branch diff (`git diff main...HEAD`) against `docs/factory/WI-2/01-requirements.md`, `docs/factory/WI-2/02-design.md`, `docs/factory/WI-2/03-plan.md`, `docs/factory/WI-2/04-implementation.md`, `DESIGN.md`, and **Modern Web Guidance** best practices.

### Verification Executed

- **Dependency audit (`git diff main -- package.json package-lock.json`)**: Empty diff (zero new runtime or dev dependencies).
- **`npx -y @google/design.md lint DESIGN.md`**: **0 errors, 0 warnings** (`30 colors, 10 typography scales, 4 rounding levels, 19 spacing tokens, 18 components`).
- **`npm test` (`vitest run`)**: **4/4 test files, 73/73 tests passed** (`tests/design.test.ts` 9, `tests/render.test.ts` 19, `tests/motion.test.ts` 9, `tests/interaction.test.ts` 36).
- **`npm run build` (`tsc --noEmit && vite build`)**: Exited `0` (`dist/index.html` 28.72 kB, CSS 34.82 kB, JS 17.49 kB).
- **Headless Chromium verification (`dist/` on `vite preview`)**:
  - **Hero settlement & blur (`390×844`)**: After initial entrance (`800ms`), `#home` gained `.is-hero-settled`; focusing and blurring `.hero-actions a` and `#main-content` kept both at `opacity: "1"`, `transform: "none"`, `animationName: "none"`. Focusing and blurring `.hero-actions a` mid-entrance (`20ms` after `DOMContentLoaded`) immediately settled `#home` (`is-hero-settled: true`) and kept `.hero-actions` at `opacity: "1"`, `transform: "none"`, `animationName: "none"` after blur.
  - **Button `:hover` / `:active` cascade (`1280×800`)**: Forcing both `:hover` and `:active` on `.hero-actions .button-primary` via CDP resolved `transform` to `matrix(0.985, 0, 0, 0.985, 0, 0)`, confirming `--motion-press-scale` wins over hover lift.
  - **Contact/footer underlines & focus reveal persistence (`1280×800`)**: `.contact-links a::after` and `.footer-list a::after` both returned `content: "none"`. Focusing `#name` inside unrevealed `#reservation-form.reveal` added `.is-revealed` immediately and preserved it after blur.
  - **Mobile drawer `Escape` dismissal (`390×844`)**: Synchronously restored focus to `#menu-toggle`, set `aria-expanded="false"`, `inert: true`, `aria-hidden="true"`, and `.is-closing`, then set `hidden: true` and cleared `.is-closing` after exit completion.
  - **Console / uncaught exceptions**: `0` / `0`.

### UI, Token, and Platform Compliance

- **Design direction & attribution**: `DESIGN.md` and `02-design.md` name all four references (Mirazur, Atomix, Blue Bottle Coffee, BIG) and synthesize the direction without copying logos, images, or copy.
- **Tokens & compositor-only motion**: All WI-2 durations, delays, curves, travel caps, wave parameters, and fish waypoints live in `DESIGN.md` and `src/styles/tokens.css`, with zero hardcoded values in `src/styles/main.css`. Every transition, `@keyframes`, and `rAF` update animates `transform` and `opacity` only.
- **Web platform best practices**: Scroll-driven animations follow modern web platform conventions (`@supports ((animation-timeline: view()) and (animation-range: entry 0% entry 100%) and (timeline-scope: --hero-tl))`, `animation-timeline`/`animation-range` declared after `animation`, opt-in `@media (prefers-reduced-motion: no-preference)`, and event-driven `rAF` + static fallbacks). Decorative inline SVGs use `aria-hidden="true"`, `focusable="false"`, and `pointer-events: none`.
- **Documentation**: `README.md`, `CHANGELOG.md`, and `DESIGN.md` are accurate and aligned with the implementation.

### Resolution of Prior Review Findings

All 6 findings from the initial review are verified resolved:

1. **[Resolved — Blocking] Hero entrance replay on blur** (`src/styles/main.css`, `src/client/motion.ts`, `tests/design.test.ts`, `tests/motion.test.ts`): `#home` permanently receives `.is-hero-settled` on `focusin`, `.hero-actions` `animationend` (`hero-enter`), pre-existing focus, and reduced motion; CSS retains `:focus/:focus-visible/:focus-within` for pre-JS safety and locks `.hero.is-hero-settled :is(#main-content, .hero-tagline, .hero-actions)` to `animation: none; opacity: 1; transform: none;`.
2. **[Resolved — Blocking] `:hover` overriding `:active` press feedback** (`src/styles/main.css`, `tests/design.test.ts`): `:active` rules for `.button`, `.menu-toggle`, and links now sit in a `@media (prefers-reduced-motion: no-preference)` block after the `@media (hover: hover)` `:hover` block and before `@media (prefers-reduced-motion: reduce)`.
3. **[Resolved — Minor] Per-frame `getComputedStyle` lookups in `rAF` fallback** (`src/client/motion.ts`, `tests/motion.test.ts`): `readMotionConfig()` is now cached in `attachRafDriver()`, reused across scroll frames, and refreshed on `window` `resize`.
4. **[Resolved — Minor] Unrevealed `.reveal` block re-hiding on blur** (`src/client/reveal.ts`, `tests/interaction.test.ts`): `initReveal()` permanently marks and unobserves `target.closest('.reveal')` on `focusin` (and checks initial `doc.activeElement`).
5. **[Resolved — Minor] Double underline on `.contact-links a` and `.footer-list a`** (`src/styles/main.css`, `DESIGN.md`, `tests/design.test.ts`): Removed `::after` underlines from contact and footer links, retaining their native underline plus instantaneous color and `opacity: var(--motion-hover-opacity)` hover feedback, and synced `DESIGN.md`.
6. **[Resolved — Nit] `Escape` focus order and derived drawer failsafe timeout** (`src/client/nav.ts`, `tests/interaction.test.ts`): `toggle.focus({ preventScroll: true })` now runs before `setNavigationInert(true)`, and the close failsafe timeout is computed from `--motion-drawer-duration` + `40ms` buffer (`260ms` fallback).

---

## Findings

### Blocking

None.

### Non-Blocking

None.
