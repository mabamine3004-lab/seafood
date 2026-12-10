# WI-2 Implementation Plan: Animation Enhancements

This plan breaks down the approved WI-2 design (`docs/factory/WI-2/02-design.md`) and requirements (`docs/factory/WI-2/01-requirements.md`) into small, ordered, verifiable tasks. No new runtime dependencies are introduced.

## Ordered Task Checklist

- [ ] **Task 1: Scope Vitest collection to project tests (`vitest.config.ts`)**
  - **What to change**:
    - Update `vitest.config.ts` to add `include: ['tests/**/*.test.ts']` under `test` so Vitest excludes `.factory/` skill scripts and runs only the repository test suite (ADR-5).
  - **Test that proves it works**:
    - Run `npm test` and confirm Vitest collects only `tests/design.test.ts`, `tests/render.test.ts`, and `tests/interaction.test.ts`, exiting `0`.
  - **Acceptance criteria**: AC34.

- [ ] **Task 2: Map all WI-2 color and motion tokens to CSS custom properties (`src/styles/tokens.css`)**
  - **What to change**:
    - Update `:root` in `src/styles/tokens.css` to add `--color-shimmer-highlight` and `--color-wave-crest`, plus every `motion` token from `DESIGN.md`:
      - Durations & delays: `--motion-reveal-duration`, `--motion-interaction-duration`, `--motion-drawer-duration`, `--motion-message-duration`, `--motion-hero-entrance-duration`, `--motion-hero-stagger-tagline`, `--motion-hero-stagger-actions`, `--motion-stagger-step`, `--motion-stagger-max-steps`, `--motion-shimmer-duration`, `--motion-shimmer-delay`.
      - Easings: `--motion-ease-out`, `--motion-ease-in-out`, `--motion-linear`.
      - Distances, scales, opacities: `--motion-reveal-distance`, `--motion-hero-entrance-distance`, `--motion-drawer-offset`, `--motion-message-offset`, `--motion-lift-distance`, `--motion-press-distance`, `--motion-press-scale`, `--motion-hover-opacity`.
      - Parallax & wave tokens: `--motion-parallax-sea-cap`, `--motion-parallax-sea-bleed`, `--motion-parallax-wave-cap`, `--motion-parallax-copy-cap`, `--motion-parallax-about-cap`, `--motion-parallax-about-secondary-cap`, `--motion-parallax-about-bleed`, `--motion-wave-band-top`, `--motion-wave-band-height`, `--motion-wave-resting-opacity`, `--motion-wave-leap-opacity`, `--motion-wave-leap-lift`, `--motion-wave-leap-scale`.
      - Fish plate anchor, sizes, compact scale, and route waypoint tokens (`--motion-fish-plate-x`, `--motion-fish-plate-y`, `--motion-fish-size-desktop`, `--motion-fish-size-tablet`, `--motion-fish-size-compact`, `--motion-fish-compact-scale`, `--motion-fish-wide-p{0,25,50,75}-{x,y}-{desktop,tablet}`, `--motion-fish-compact-p{0,25,28,31,41,44,50,75,78,81,91,94}-{x,y}`).
    - Define responsive active fish aliases on `:root` (`--motion-fish-size`, `--motion-fish-wide-p{0,25,50,75}-{x,y}`) defaulting to compact/tablet tokens and switching inside `@media (min-width: 48rem)` (tablet) and `@media (min-width: 75rem)` (desktop) so `src/styles/main.css` consumes only custom properties.
  - **Test that proves it works**:
    - Run `npm run lint:design` and confirm `0` errors and `0` warnings.
    - Add token-parity assertions in `tests/design.test.ts` verifying every `motion` token and new decorative color token in `DESIGN.md` has a matching custom property in `src/styles/tokens.css`.
  - **Acceptance criteria**: AC10, AC29.

- [ ] **Task 3: Add decorative SVG story artwork, reveal groups, image frames, and form focus wrappers (`src/render/page.ts`)**
  - **What to change**:
    - In `src/render/page.ts`, add small pure helper functions for decorative inline SVGs (`renderHeroWaveSvg()`, `renderStoryFishSvg()`, `renderStaticPlateFishSvg()`), each emitting lightweight inline `<svg>` markup with `aria-hidden="true"` and `focusable="false"` and zero external requests.
    - Inside `#home` (`renderPageHtml`), insert `<div class="hero-coastal-layer" aria-hidden="true"><div class="hero-wave-band">${renderHeroWaveSvg()}</div></div>` between `.hero-image` and `.hero-content`.
    - Inside `#catch` (`renderPageHtml`), keep `.catch-media` outside `.reveal` (ADR-2) and update `.catch-grid` to carry `data-reveal-group`:
      - Add `.reveal` to `.catch-copy`.
      - Wrap `renderImage(menu.catchOfTheDay, ...)` and `<span class="catch-shimmer" aria-hidden="true"></span>` inside `<div class="catch-image-frame reveal">`.
      - Add sibling `<div class="story-fish-anchor" aria-hidden="true">` containing `.story-fish` and `.story-fish-static`.
    - Inside `#menu` (`renderPageHtml`, `renderMenuItem`):
      - Wrap `#menu-title` and `.section-intro` in `<div class="menu-header" data-reveal-group>` with `.reveal` on both.
      - Add `data-reveal-group` to each `.menu-category`, remove `.reveal` from `.menu-category` itself, and place `.reveal` on `<h3>` and each dish `<li class="reveal">` (keeping dish rows strictly non-interactive with no `tabindex` or interactive wrapper).
    - Inside `#about` (`renderPageHtml`):
      - Add `data-reveal-group` to `#about .container` and `.reveal` to `#about-title`.
      - Replace bare images in `.about-visuals` with clipped frame wrappers `<div class="about-frame about-frame-coast reveal" style="--frame-ratio: ...">` and `<div class="about-frame about-frame-dining reveal" style="--frame-ratio: ...">` around `img.about-coast` and `img.about-dining` (moving `.reveal` from `.about-visuals` onto each `.about-frame`).
      - Add `data-reveal-group data-reveal-offset="1"` to `.about-copy` so `.about-pillar.reveal` elements stagger in DOM order after `#about-title` on both desktop and mobile.
    - Inside `#reservations` (`renderPageHtml`, `renderReservationForm`):
      - Add `data-reveal-group` to `.reservation-layout` and `.reveal` to `.reservation-intro` and `#reservation-form`.
      - Wrap each `<input>`, `<select>`, and `<textarea>` inside `<div class="field-control">` while preserving `<label for>`, `aria-invalid`, `data-error`, and `.field-error` siblings.
    - Inside `#visit` (`renderPageHtml`):
      - Add `data-reveal-group` to `#visit .container` and `.reveal` to `#visit-title`, `.visit-details`, and `.map-placeholder`.
  - **Test that proves it works**:
    - Update `tests/render.test.ts` to assert:
      - `.hero-wave-svg`, `.story-fish`, `.story-fish-static`, and `.catch-shimmer` exist with `aria-hidden="true"` and `focusable="false"` on all SVGs, creating zero extra tab stops or external image requests.
      - `.catch-media` and `.story-fish-anchor` are not inside `.reveal`, while `.catch-copy` and `.catch-image-frame` are `.reveal` siblings inside `[data-reveal-group]`.
      - `.about-frame-coast` and `.about-frame-dining` wrap the two About images with `--frame-ratio` and preserved alt/dimension/srcset attributes.
      - `[data-reveal-group]` and `.reveal` markers cover Menu, About, Reservations, and Visit headings/body groups, and dish `<li>` elements have no `tabindex`, `role="button"`, or interactive descendants.
      - Every reservation control (`name`, `phone`, `email`, `date`, `time`, `guests`, `notes`) is wrapped in `.field-control` with labels and error containers intact.
    - Run `npm test` and confirm all existing and new rendering tests pass.
  - **Acceptance criteria**: AC4, AC7, AC9, AC11, AC12, AC14, AC17, AC20, AC21, AC24, AC30.

- [ ] **Task 4: Implement compositor-only motion, scroll-driven effects, reveals, shimmer, drawer, and form styles (`src/styles/main.css`)**
  - **What to change**:
    - **Compositor-only baseline (ADR-4)**: Remove all existing `background-color`, `border-color`, and `color` transitions from `.site-header`, `.nav-links a`, `.button`, `.contact-links a`, and `.footer-list a`. Replace `.site-header`'s backdrop transition with an `isolation: isolate` `.site-header::before` pseudo-element (`background: var(--color-primary-frosted); backdrop-filter: blur(var(--header-blur)); opacity: 0; pointer-events: none; z-index: -1;`) that fades `opacity` (`--motion-interaction-duration`) when `.site-header:is(.is-scrolled, .is-open)`.
    - **Stacking & hero geometry**: Set `.hero { z-index: 1; overflow: clip; }`, `#catch { position: relative; z-index: 2; }` (without clipping `#catch` or `.catch-media` so the fish travels into `#home`), and `inline-size: fit-content` (retaining `max-inline-size`) on `.hero h1`, `.hero-tagline`, and `.hero-actions`. Configure `.hero-image` with `inset-block: calc(-1 * var(--motion-parallax-sea-bleed))` and `block-size: calc(100% + 2 * var(--motion-parallax-sea-bleed))` (`aspect-ratio: auto`) at immediate `opacity: 1`.
    - **Clipped About & Catch frames**: Style `.about-frame` (`position: relative; overflow: clip; aspect-ratio: var(--frame-ratio); border-radius: var(--radius-xs)`) with inner `img` positioned `absolute` with `±var(--motion-parallax-about-bleed)` vertical bleed and `aspect-ratio: auto`; move the asymmetric `max-inline-size: 90%; margin-inline-start: auto` rule (and `>= 75rem` reset) from `.about-dining` to `.about-frame-dining`. Style `.catch-media` (`position: relative`) and `.catch-image-frame` (`position: relative; overflow: clip; border-radius: var(--radius-xs)`).
    - **Story fish & wave layout**: Style `.hero-coastal-layer` (`top: var(--motion-wave-band-top)`, `height: var(--motion-wave-band-height)`, `z-index: 1`, `pointer-events: none`), `.hero-wave-band`, `.story-fish-anchor` (`left: var(--motion-fish-plate-x)`, `top: var(--motion-fish-plate-y)`, `transform: translate(-50%, -50%)`, `pointer-events: none`, `z-index: 3`), `.story-fish` (`inline-size: var(--motion-fish-size)`), and `.story-fish-static`. Default to showing `.story-fish-static` and hiding `.story-fish` when JS has not activated a live driver or when `[data-story-driver="static"]` or `@media (prefers-reduced-motion: reduce)` applies; show `.story-fish` and hide `.story-fish-static` only when `[data-story-driver="css-timeline"]` or `[data-story-driver="raf"]` is active under `no-preference`.
    - **Ordered hero entrance**: Under `@media (prefers-reduced-motion: no-preference)`, define `@keyframes hero-enter` (`opacity: 0 -> 1`, `translateY(var(--motion-hero-entrance-distance) -> 0)`) applied to `#main-content` (`0ms`), `.hero-tagline` (`--motion-hero-stagger-tagline`), and `.hero-actions` (`--motion-hero-stagger-actions`) with `--motion-hero-entrance-duration` and `--motion-ease-out`. Override `:is(#main-content, .hero-tagline, .hero-actions):is(:focus, :focus-visible, :focus-within)` to `animation: none; opacity: 1; transform: none;`.
    - **CSS Scroll-Driven Animations**: Inside `@media (prefers-reduced-motion: no-preference)` and `@supports ((animation-timeline: view()) and (animation-range: entry 0% entry 100%) and (timeline-scope: --hero-tl))` scoped to `[data-parallax-driver="css-timeline"]` / `[data-story-driver="css-timeline"]`, declare `main { timeline-scope: --hero-tl, --catch-tl; }`, `#home { view-timeline: --hero-tl block; }`, `#catch { view-timeline: --catch-tl block; }`, and attach `@keyframes` for:
      - Hero three-rate parallax (`hero-parallax-sea`, `hero-parallax-wave`, `hero-parallax-copy`) on `--hero-tl` (`exit 0% exit 100%`).
      - About image depth (`about-parallax-primary`, `about-parallax-secondary`) on `view()` (`cover 0% cover 100%`).
      - Fish sea-to-plate story (`story-fish-compact` below `48rem`, `story-fish-wide` at `>= 48rem`) and finite wave swell (`hero-wave-leap`) on `--catch-tl` (`entry 0% entry 100%`).
      - Always declare `animation-timeline` and `animation-range` *after* the `animation` shorthand so the shorthand does not reset them.
    - **Staggered reveals & Catch shimmer**: Add `transition-delay: calc(var(--reveal-index, 0) * var(--motion-stagger-step))` to `.reveal-ready .reveal` (with `0ms` when `.reveal:is(:focus, :focus-visible, :focus-within)` forces `opacity: 1; transform: none;`). Add one-shot `@keyframes catch-shimmer-sweep` (`animation-iteration-count: 1`, `--motion-shimmer-duration`, `--motion-shimmer-delay`) triggered on `.catch-image-frame.is-revealed .catch-shimmer` under `no-preference`.
    - **Micro-interactions, drawer, & form feedback**:
      - Under `@media (hover: hover) and (prefers-reduced-motion: no-preference)`: `.button:hover` `translateY(calc(-1 * var(--motion-lift-distance)))`; `::after` `scaleX(0 -> 1)` + `opacity` underline on `.nav-links a`, `.contact-links a`, and `.footer-list a`; `.brand:hover` `opacity: var(--motion-hover-opacity)`.
      - Under `@media (prefers-reduced-motion: no-preference)`: `:active` press feedback (`scale(var(--motion-press-scale))` on `.button`, `translateY(var(--motion-press-distance))` on links); mobile drawer `@keyframes drawer-in` (`.nav-links.is-open`) and `@keyframes drawer-out` (`.nav-links.is-closing`) over `--motion-drawer-duration` and `--motion-drawer-offset`; `.field-control::after` Burnt Coral focus bar (`scaleX` + `opacity` on `:focus-within`); `@keyframes status-enter` (`--motion-message-duration`, `--motion-message-offset`) on `.field-error:not([hidden])`, `.success-banner`, and `.error-banner`.
    - **Reduced motion**: In `@media (prefers-reduced-motion: reduce)`, disable all animations/transitions, restore `scroll-behavior: auto`, force all reveal/hero targets to `opacity: 1; transform: none`, hide `.story-fish`, and display `.story-fish-static`.
    - Ensure zero hardcoded motion durations, delays, easings, travel caps, or offsets appear in `src/styles/main.css`.
  - **Test that proves it works**:
    - Expand `tests/design.test.ts` to parse `src/styles/tokens.css` and `src/styles/main.css` and verify:
      - Every `transition` and `@keyframes` declaration animates only `transform` and/or `opacity` (no `color`, `background-color`, `border-color`, `width`, `height`, `box-shadow`, or `filter`).
      - Zero hardcoded `ms`/`s` durations, `cubic-bezier(...)` curves, or `transition: all` in `src/styles/main.css`.
      - Hero entrance token durations/delays sum to `<= 1000ms` (`460 + 180 = 640ms`).
      - Focus safety rules (`:focus-within` / `:focus-visible`) exist for hero entrance and `.reveal` targets.
      - `@supports` guards scroll-driven timelines and `animation-timeline` follows `animation` shorthand.
      - Catch shimmer runs once (`animation-iteration-count: 1` / `1`, never `infinite`) and wave accent has no `infinite` loop.
      - `@media (prefers-reduced-motion: reduce)` stops all motion and displays `.story-fish-static`.
    - Run `npm test` and `npm run lint:design`.
  - **Acceptance criteria**: AC1, AC2, AC3, AC4, AC5, AC6, AC7, AC8, AC10, AC11, AC12, AC14, AC15, AC16, AC17, AC18, AC19, AC20, AC21, AC22, AC23, AC24, AC25, AC26, AC27, AC28, AC29.

- [ ] **Task 5: Build coastal scroll-motion driver, `rAF` fallback, and off-screen pause (`src/client/motion.ts` and `src/main.ts`)**
  - **What to change**:
    - Create `src/client/motion.ts` exporting:
      - `MotionDriver` type (`'css-timeline' | 'raf' | 'static'`).
      - Pure, testable helpers: `selectMotionDriver(win, reducedMotion)`, `clampProgress(value)`, `computeHeroParallaxOffsets(progress, caps)`, `computeAboutParallaxOffset(progress, cap)`, `computeFishState(progress, viewportWidth, waypoints)`, and `computeWaveState(progress, params)`.
      - `initCoastalMotion(doc?: Document, win?: Window): () => void`:
        - Evaluates `prefers-reduced-motion: reduce`, `CSS.supports('animation-timeline', 'view()') && CSS.supports('animation-range', 'entry 0% entry 100%') && CSS.supports('timeline-scope', '--hero-tl')`, and `typeof win.requestAnimationFrame === 'function'` to pick `'static' | 'css-timeline' | 'raf'` (wrapping setup in `try/catch` to fall back cleanly to `'static'` on error).
        - Sets `data-story-driver` and `data-parallax-driver` on `doc.documentElement`.
        - In `'css-timeline'` mode: attaches zero scroll or `rAF` listeners.
        - In `'raf'` mode: reads motion token values from computed styles on `doc.documentElement`; observes `#home`/`#catch` (`storyVisible`) and `#about` (`aboutVisible`) with `IntersectionObserver` (defaulting `true` if unavailable); listens passively to `scroll`, `resize`, and `visibilitychange`; schedules at most one `requestAnimationFrame` per event only when visible and `!doc.hidden` (never scheduling recursive idle frames); cancels any pending `rAF` immediately when off-screen or hidden; triggers one sync frame on re-entry so artwork resumes directly from current scroll position; computes clamped transforms/opacities matching CSS `view-timeline` ranges and routes (wide desktop, wide tablet, compact phone `< 48rem`).
        - Subscribes to `matchMedia('(prefers-reduced-motion: reduce)')` `change` events: switching to `reduce` cancels `rAF`, detaches listeners, clears inline styles, and switches to `'static'`; switching back to `no-preference` activates `'css-timeline'` or `'raf'` cleanly without hiding content.
        - Returns a cleanup function detaching all listeners, disconnecting observers, cancelling pending `rAF`, and resetting inline transforms.
    - Update `src/main.ts` to import and call `initCoastalMotion()`.
  - **Test that proves it works**:
    - Create `tests/motion.test.ts` testing:
      - Driver selection for all four branches: reduced motion (`'static'`), full CSS scroll-timeline support (`'css-timeline'`, zero scroll/rAF listeners), partial/missing CSS support with `rAF` (`'raf'`), and neither driver available (`'static'` with no thrown error).
      - Three-rate hero parallax producing three distinct clamped displacements at `0`, `0.5`, `1`, and `> 1`, plus About primary/secondary depth clamping.
      - Fish start (`0%`), mid-scroll (`25%`, `50%`, `75%`), plate clamping (`100%` and `> 100%`), exact reverse-scroll determinism (revisiting an earlier scroll position restores the identical transform), and compact-phone (`375px`/`390px`) vs tablet (`768px`) vs desktop (`1280px`) route selection.
      - Finite wave leap response (resting at `0%`, swelling during leap segment, resting after leap, fading out toward `100%`).
      - Off-screen (`IntersectionObserver` `isIntersecting: false`) and `document.hidden = true` pausing: zero `requestAnimationFrame` callbacks scheduled while off-screen or hidden, followed by a single sync frame on re-entry.
      - Live `prefers-reduced-motion` toggle (`no-preference -> reduce -> no-preference`) stopping `rAF`, clearing inline styles, switching `data-story-driver` to `'static'`, and restoring cleanly without hiding content.
    - Run `npm test` and confirm all tests in `tests/motion.test.ts` pass.
  - **Acceptance criteria**: AC2, AC3, AC4, AC5, AC7, AC8, AC10, AC12, AC13, AC14, AC15, AC30, AC34.

- [ ] **Task 6: Upgrade scroll reveal staggering and non-rehiding reduced-motion handling (`src/client/reveal.ts`)**
  - **What to change**:
    - Update `initReveal(doc?: Document, win?: Window): () => void` in `src/client/reveal.ts`:
      - Before observing, walk `.reveal` elements in DOM order, group by `element.closest('[data-reveal-group]')`, read optional integer `data-reveal-offset` (default `0`), and set `--reveal-index` clamped to `5` (`maxSteps`, matching `--motion-stagger-max-steps`); assign `0` to standalone `.reveal` elements.
      - Keep one-shot `IntersectionObserver` behavior (`entry.target.classList.add('is-revealed'); observer.unobserve(entry.target);`).
      - Immediately call `revealAll()` when `prefers-reduced-motion: reduce` matches at load or `IntersectionObserver` is unavailable.
      - On `matchMedia('(prefers-reduced-motion: reduce)')` `change`, when `event.matches` is `true`, disconnect the observer and call `revealAll()`; when toggled back to `false`, never remove `.is-revealed` from revealed elements (AC19).
      - Return a cleanup function disconnecting the observer and removing the `change` listener.
  - **Test that proves it works**:
    - Expand `tests/interaction.test.ts` to verify:
      - Ordinary `IntersectionObserver` entry reveals intersecting targets and calls `unobserve` so scrolling out and back does not re-trigger.
      - `--reveal-index` is assigned in DOM order within Catch (`0, 1`), Menu header (`0, 1`), each Menu category (`h3` = `0`, dishes = `1..5` clamped at `5`), About (`#about-title` = `0`, frames = `1, 2`, pillars = `1, 2, 3`), Reservations (`0, 1`), and Visit (`0, 1, 2`).
      - Missing `IntersectionObserver` immediately reveals all `.reveal` elements.
      - Live `prefers-reduced-motion` toggling `no-preference -> reduce -> no-preference` reveals all targets and never re-hides them.
    - Run `npm test`.
  - **Acceptance criteria**: AC16, AC17, AC18, AC19, AC20, AC34.

- [ ] **Task 7: Upgrade mobile drawer exit transition and verify synchronous reservation states (`src/client/nav.ts`, `src/client/reservation.ts`)**
  - **What to change**:
    - Update `initNav(doc?: Document, win?: Window): () => void` in `src/client/nav.ts` (ADR-3):
      - Track reduced motion via `win.matchMedia('(prefers-reduced-motion: reduce)')` and a pending exit timer / `animationend` listener (`cancelPendingClose()`).
      - On open: call `cancelPendingClose()`, remove `.is-closing`, set `navigation.hidden = false`, `navigation.inert = false`, `navigation.removeAttribute('inert')`, `navigation.removeAttribute('aria-hidden')`, toggle `.is-open` on `navigation` and `header`, set `aria-expanded="true"` and `aria-label="Close navigation menu"`.
      - On close (toggle click, nav link click, or `Escape`):
        - Synchronously set `isOpen = false`, remove `.is-open` on `navigation` and `header`, update `aria-expanded="false"` and `aria-label="Open navigation menu"`, set `navigation.inert = true`, `navigation.setAttribute('inert', '')`, and `navigation.setAttribute('aria-hidden', 'true')`, and call `toggle.focus({ preventScroll: true })` immediately when `restoreFocus` is `true` (`Escape`).
        - If mobile and `!reducedMotion.matches`: add `.is-closing` and finish hiding (`navigation.hidden = true`, remove `.is-closing`) on `animationend` (matching drawer close) or a `260ms` failsafe timer (handling `jsdom` or cancelled animations).
        - If `reducedMotion.matches` or switching to desktop: finish synchronously with zero timer (clearing `hidden`, `inert`, `aria-hidden`, and `.is-closing` when entering desktop).
      - Cancel any pending exit timer/listener in the returned cleanup function.
    - Keep `src/client/reservation.ts` synchronous DOM, ARIA, focus, and booking-hook behavior unchanged (CSS animations attach to `.field-error:not([hidden])`, `.success-banner`, and `.error-banner`).
  - **Test that proves it works**:
    - Update and expand `tests/interaction.test.ts` to assert:
      - Mobile drawer close synchronously sets `aria-expanded="false"`, `aria-label="Open navigation menu"`, `navigation.inert === true`, `aria-hidden="true"`, and `.is-closing`, then sets `navigation.hidden = true` upon `animationend` or fallback timer completion.
      - `Escape` restores focus to `#menu-toggle` immediately at activation while the drawer is exiting.
      - Rapid close-then-reopen cancels the pending close timer so the drawer remains visible (`hidden === false`, `inert === false`, `aria-hidden === null`).
      - Under `prefers-reduced-motion: reduce`, mobile close sets `navigation.hidden = true` synchronously without `.is-closing` or timers.
      - Existing reservation tests plus an explicit thrown-booking-hook test confirm synchronous `aria-invalid`, `aria-describedby`, first-invalid focus, retained inputs, polite success text (`not a confirmed booking`), and error-banner failure state.
    - Run `npm test`.
  - **Acceptance criteria**: AC19, AC22, AC23, AC25, AC26, AC27, AC34.

- [ ] **Task 8: Document motion tokens, scroll-driven fallback, and changelog (`README.md`, `CHANGELOG.md`)**
  - **What to change**:
    - Update `README.md` under "Visual system" (or add a concise "Animations & motion tokens" subsection) explaining that all motion values live in `DESIGN.md` and `src/styles/tokens.css`, scroll-linked hero parallax and the sea-to-plate story use CSS Scroll-Driven Animations with an automatic `requestAnimationFrame` and static fallback (`src/client/motion.ts`), and `prefers-reduced-motion: reduce` switches cleanly to the static fish-on-plate illustration.
    - Update `CHANGELOG.md` under `## [Unreleased]` with the WI-2 animation enhancements (Added / Changed).
  - **Test that proves it works**:
    - Verify every documented path, token file, module symbol, and npm script in `README.md` and `CHANGELOG.md` matches the codebase.
  - **Acceptance criteria**: AC29, Definition of Done.

- [ ] **Task 9: Full build, dependency audit, and real-browser verification checklist**
  - **What to change**:
    - No feature code changes (fix defects only if verification reveals any).
  - **Test that proves it works**:
    - Verify `package.json` and `package-lock.json` have zero new runtime dependencies (AC30).
    - Run `npm run lint:design` (`0` errors), `npm test` (all suites pass), and `npm run build` (`tsc --noEmit && vite build` exits `0`).
    - Serve `dist/` with `npm run preview` and verify in a clean Chrome session:
      - Cold-load trace at `390×844` (cache disabled, no throttling): `CLS === 0.00` and `LCP < 1000ms` (AC31), plus slow/blocked hero image test confirming hero copy still completes within `1000ms` (AC6).
      - Lighthouse mobile preset audit: Accessibility `100`, Best Practices `100`, SEO `100` (AC32).
      - Responsive comparison against v1.0.0 at `375`, `390`, `768`, and `1280` CSS pixels covering hero entrance, 3-rate hero parallax, About-image depth, fish collision checks (`getBoundingClientRect()`) at `0%`, `25%`, `50%`, `75%`, `100%` in both scroll directions, compact phone route, finite wave accent, Catch shimmer, staggered menu/section reveals, mobile drawer, control hover/press, reservation invalid/success/error states, keyboard focus traversal, and `prefers-reduced-motion: reduce` static fish-on-plate evidence with zero horizontal overflow (AC11, AC22, AC33).
  - **Acceptance criteria**: AC6, AC11, AC22, AC29, AC30, AC31, AC32, AC33, AC34.

---

## Exact Commands

```sh
# 1. Install locked dependencies (no new runtime packages)
npm install

# 2. Lint DESIGN.md tokens, references, and contrast
npm run lint:design

# 3. Run the unit and DOM regression test suite
npm test

# 4. Typecheck and build the static production bundle (outputs to dist/)
npm run build

# 5. Serve the production build locally for Chrome DevTools and Lighthouse verification
npm run preview
```
