# WI-2 Code Review: Animation Enhancements

## Verdict

**Changes requested** — two blocking CSS/interaction defects were found during review and Chromium verification: blurring hero elements replays the initial `hero-enter` animation from `opacity: 0`, and `.button:hover` / `.menu-toggle:hover` overrides `:active` press feedback on hover-capable devices.

## Summary

Reviewed `git log main..HEAD` and `git diff main...HEAD` against `docs/factory/WI-2/01-requirements.md`, `docs/factory/WI-2/02-design.md`, `docs/factory/WI-2/03-plan.md`, `docs/factory/WI-2/04-implementation.md`, `DESIGN.md`, and **Modern Web Guidance** best practices.

Overall, the architecture is clean, native, and well-structured:

- **Verification executed**:
  - `npm test`: **4/4 test files, 68/68 tests passed**.
  - `npm run build`: `tsc --noEmit && vite build` exited `0`.
  - `npx -y @google/design.md lint DESIGN.md`: **0 errors, 0 warnings** (`30 colors, 10 typography scales, 4 rounding levels, 19 spacing tokens, 18 components`).
  - `git diff main -- package.json package-lock.json`: empty (zero new dependencies, AC30 satisfied).
- **UI, token, and platform compliance**:
  - `DESIGN.md` and `02-design.md` name all four references (Mirazur, Atomix, Blue Bottle Coffee, BIG) without copying logos, images, or copy.
  - Every WI-2 motion parameter is centralized in `DESIGN.md` and `src/styles/tokens.css`, with zero hardcoded durations, curves, or offsets in `src/styles/main.css` (AC29).
  - All CSS transitions, `@keyframes`, and `rAF` updates animate only `transform` and `opacity` (AC28).
  - Scroll-driven animations follow modern web platform practice: gated by `@supports ((animation-timeline: view()) and (animation-range: entry 0% entry 100%) and (timeline-scope: --hero-tl))`, declaring `animation-timeline` and `animation-range` after the `animation` shorthand, opting into motion via `@media (prefers-reduced-motion: no-preference)`, and falling back cleanly to event-driven `rAF` and static fish-on-plate states.
  - Decorative SVGs (`.hero-wave-svg`, `.story-fish`, `.story-fish-static`) carry `aria-hidden="true"`, `focusable="false"`, and `pointer-events: none` with no extra tab stops or external requests.
  - Mobile drawer dismissal updates `aria-expanded`, `aria-label`, `inert`, `aria-hidden="true"`, and `Escape` focus synchronously while animating visual exit safely with re-open race cancellation.
  - Documentation in `README.md` and `CHANGELOG.md` matches the implementation.

Two blocking defects must be resolved (with regression tests) before approval, alongside four non-blocking improvements.

---

## Findings

### Blocking

#### 1. [High] Hero entrance replays from `opacity: 0` whenever focus leaves `#main-content` or `.hero-actions`

- **File**: `src/styles/main.css` (lines 1016–1034); client settlement needed in `src/client/motion.ts` or `src/client/reveal.ts`; regression test in `tests/interaction.test.ts` / `tests/design.test.ts`.
- **Problem**:
  To reveal focused hero elements immediately during entrance, `src/styles/main.css` applies:
  ```css
  :is(#main-content, .hero-tagline, .hero-actions):is(:focus, :focus-visible, :focus-within) {
    animation: none;
    opacity: 1;
    transform: none;
  }
  ```
  Per CSS Animations Level 1, switching `animation-name` from `hero-enter` to `none` on focus cancels the finished animation; when focus leaves (`blur`), the base rule re-applies `animation: hero-enter ... both`, restarting the entrance from `0%` (`opacity: 0; translate3d(0, 14px, 0)`) — including the `180ms` delay on `.hero-actions`.
  Verified in headless Chromium (`390×844`): 50ms after blurring `"Book a table"` (`.hero-actions a`) on a fully settled page, `.hero-actions` had `opacity: "0"`, `transform: "matrix(1, 0, 0, 1, 0, 14)"`, and `animationName: "hero-enter"`. Blurring `#main-content` (`<h1>`) after skip-link focus similarly dropped `<h1>` mid-replay (`opacity: "0.429775"`, `transform: "matrix(1, 0, 0, 1, 0, 7.98315)"`). This violates AC1 (finite initial entrance), AC22 (keyboard navigation must not hide or disrupt hero elements), and AC33 (unreadable intermediate state).
- **Requested change**:
  Ensure focusing `#main-content`, `.hero-tagline`, or `.hero-actions` reveals them immediately without causing `blur` to restart `hero-enter`. For example, permanently settle the hero entrance by adding a class (such as `.is-hero-settled` on `#home`) on `focusin` within `#home` and on `.hero-actions` `animationend` (with a matching CSS rule `.hero.is-hero-settled :is(#main-content, .hero-tagline, .hero-actions) { animation: none; opacity: 1; transform: none; }`), while retaining the `:focus/:focus-visible/:focus-within` rule for pre-JS focus safety. Add a regression test verifying that focusing and blurring hero elements settles the hero permanently without re-triggering the entrance.

#### 2. [High] `.button:hover` and `.menu-toggle:hover` override `:active` press feedback on hover-capable devices

- **File**: `src/styles/main.css` (lines 1097–1100 and 1129–1133); regression test in `tests/design.test.ts`.
- **Problem**:
  `.button:active, .menu-toggle:active` (`transform: scale(var(--motion-press-scale))`, specificity `(0, 2, 0)`) is declared at lines 1097–1100 *before* `@media (hover: hover) and (prefers-reduced-motion: no-preference) { .button:hover, .menu-toggle:hover { transform: translate3d(0, calc(-1 * var(--motion-lift-distance)), 0); } }` (same specificity `(0, 2, 0)`) at lines 1129–1133. Because `@media` rules add no specificity, pressing a button or menu toggle on a hover-capable device matches both `:hover` and `:active`, so the later `:hover` rule always overrides `:active` and press feedback never appears. This violates AC21 (*"Given a hover-capable device with reduced motion not requested, when a visitor hovers over or presses an existing button ... then the control shows a token-driven visual response"*).
- **Requested change**:
  Place the `:active` rules for `.button` and `.menu-toggle` after the `@media (hover: hover)` `:hover` block (standard LVHA order) — or raise selector specificity for pressed states — so `:active` overrides `:hover` on hover-capable devices while continuing to work on touch devices. Add a regression test in `tests/design.test.ts` ensuring `:active` rules for `.button` and `.menu-toggle` follow (or outrank) their `:hover` rules.

---

### Non-Blocking

#### 3. [Minor] `readMotionConfig()` queries `getComputedStyle` ~50 times per scroll frame in `raf` fallback

- **File**: `src/client/motion.ts` (lines 270–329, 392).
- **Problem**: `applyRafFrame()` invokes `readMotionConfig(doc, win)` on every animation frame, performing ~50 `getComputedStyle(doc.documentElement).getPropertyValue(...)` lookups before `getBoundingClientRect()` on every scroll event in browsers using the `rAF` fallback.
- **Requested change**: Cache the parsed config in `initCoastalMotion()` on `attachRafDriver()` and refresh it on `resize` rather than on every scroll frame.

#### 4. [Minor] Keyboard focus on an unrevealed `.reveal` block inside the bottom `8%` `rootMargin` can re-hide on blur

- **File**: `src/client/reveal.ts` (lines 51–65); `src/styles/main.css` (lines 1058–1062).
- **Problem**: Because `IntersectionObserver` uses `rootMargin: '0px 0px -8% 0px'`, tabbing to a control inside an unrevealed `.reveal` container that scrolls barely into the bottom `8%` of the viewport shows it via `:focus-within`, but blurring before scrolling further fades it back to `opacity: 0` if the observer has not yet intersected.
- **Requested change**: Add a `focusin` listener in `initReveal()` that marks `target.closest('.reveal')` with `.is-revealed` and calls `observer.unobserve(revealTarget)` so focus-revealed blocks stay permanently visible.

#### 5. [Minor] Double underline on hover for `.contact-links a` and `.footer-list a`

- **File**: `src/styles/main.css` (lines 51–55, 806–829, 902–924).
- **Problem**: Unlike `.nav-links a` (`text-decoration: none`), `.contact-links a` and `.footer-list a` inherit the default browser underline while also animating a `::after` `1px` line at `inset-block-end: var(--space-sm)`, producing two parallel underlines on hover.
- **Requested change**: Avoid rendering both a native underline and a `::after` underline simultaneously (for example, keep the native underline and omit `::after` on those two link lists, or remove `text-decoration` only if a clear resting underline affordance is preserved).

#### 6. [Nit] Move `Escape` focus restoration ahead of `setNavigationInert(true)` and derive failsafe timeout from `--motion-drawer-duration`

- **File**: `src/client/nav.ts` (lines 3, 103–106).
- **Problem**: `closeMenu()` calls `setNavigationInert(true)` (which sets `aria-hidden="true"`) immediately before `toggle.focus({ preventScroll: true })`, relying on `navigation.inert = true` blurring the active descendant first. Additionally, `drawerCloseFailsafeMs = 260` is hardcoded rather than derived from `--motion-drawer-duration` plus a safety buffer, so increasing the token later could hide the drawer mid-animation.
- **Requested change**: Move `if (restoreFocus) { toggle.focus({ preventScroll: true }); }` above `setNavigationInert(true)`, and read `--motion-drawer-duration` from computed styles (with a `+ 40ms` buffer and `260ms` fallback) for the failsafe timeout.
