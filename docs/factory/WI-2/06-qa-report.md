# WI-2 QA & Testing Report: Animation Enhancements

## Verdict

**Approved** — all 34 acceptance criteria (AC1–AC34) pass with zero blocking defects, `npm run lint:design`, `npm test` (73/73), and `npm run build` pass cleanly, Lighthouse Mobile scores 100/100/100 (Accessibility / Best Practices / SEO), cold-load mobile LCP is 538 ms (< 1,000 ms), and CLS is 0.00 across cold load, full-page scroll, and real-input interaction traces.

## Commands & Verification Summary

| Check | Command | Outcome | Notes |
|---|---|---|---|
| Dependency audit | `git diff main -- package.json package-lock.json` | Pass | Empty diff; zero new runtime or dev dependencies (AC30) |
| Design token lint | `npm run lint:design` | Pass | `0` errors, `0` warnings (`30 colors, 10 typography scales, 4 rounding levels, 19 spacing tokens, 18 components`) |
| Automated test suite | `npm test` (`vitest run`) | Pass | `4` test files, `73/73` tests passed (`design.test.ts` 9, `render.test.ts` 19, `motion.test.ts` 9, `interaction.test.ts` 36) |
| Production build | `npm run build` (`tsc --noEmit && vite build`) | Pass | Exited `0`; `dist/index.html` 28.72 kB, CSS 34.82 kB, JS 17.49 kB |
| Real-browser preview | `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort` vs `http://192.168.100.90:8080/` | Pass | `0` console errors, `0` failed network requests; verified across `375×812`, `390×844`, `768×1024`, `1280×800` |
| Performance trace (clean `390×844`, cache disabled) | Chrome DevTools `performance_start_trace` | Pass | Cold-load **LCP: 538 ms**, **CLS: 0.00**; full-page scroll **CLS: 0.00**; scroll + real CDP click interactions **CLS: 0.00**, **INP: 42 ms** |
| Lighthouse audit (clean mobile navigation) | Chrome DevTools `lighthouse_audit` | Pass | **Accessibility: 100**, **Best Practices: 100**, **SEO: 100** (59 passed; 2 unrelated `Agentic Browsing` audits `llms-txt` & `ard-schema` outside AC32 scope) |

---

## Acceptance Criteria Results

| Criterion | Result | Evidence |
|---|---|---|
| **AC1 — Ordered hero entrance** | Pass | `src/styles/main.css` animates `#main-content` (`0ms`), `.hero-tagline` (`90ms`), and `.hero-actions` (`180ms`) over `460ms` (`640ms <= 1,000ms` verified in `tests/design.test.ts`). Verified in Chrome (`1280×800` & `390×844`): within `800ms` `#home` carries `.is-hero-settled` and all three elements are `opacity: 1`. |
| **AC2 — Three-rate hero parallax** | Pass | Chrome `1280×800` at `scrollY = 400` (`data-parallax-driver="css-timeline"`): `.hero-image` `24px`, `.hero-coastal-layer` `8px`, `.hero-content` `-12px`. Chrome `390×844` `rAF` mode at `scrollY = 300`: `17.06px`, `5.69px`, `-8.53px`. |
| **AC3 — Capped and contained parallax travel** | Pass | Chrome `1280×800` at `scrollY = 800` & `1400`: transforms clamp at `48px`, `16px`, `-24px`; `#home` layout height remains `800px`; `.hero` uses `overflow: clip` with `48px` vertical image bleed (`0` exposed edges). |
| **AC4 — Subtle About-image depth** | Pass | Chrome `1280×800`: `.about-frame-coast` stays fixed at `256×192` before/after scroll while inner `.about-coast` and `.about-dining` shift by `-16px`/`-22px` -> `+5.46px`/`+7.38px` (`tests/motion.test.ts` also asserts clamping at `±16`/`±22`). |
| **AC5 — Parallax capability fallback** | Pass | Chrome runs `css-timeline` natively; overriding `CSS.supports('timeline-scope', ...)` to `false` activates `raf` (`data-parallax-driver="raf"`) with identical clamped rates; `tests/motion.test.ts` covers `static` fallback when both are unavailable. |
| **AC6 — Hero copy does not wait for photography** | Pass | Chrome `390×844` with `initScript` breaking `.hero-image` (`naturalWidth: 0`): after `850ms`, `#home.is-hero-settled` is true, `h1`/`.hero-tagline`/`.hero-actions` all report `opacity: 1` against `rgb(13, 34, 53)` background + scrim. |
| **AC7 — Fish journey endpoints** | Pass | Chrome `1280×800`: at `scrollY = 0`, `.story-fish` starts in hero sea (`translate(-76.8px, -816px)`); at `scrollY = 588` (`100%` `#catch` entry) and `scrollY = 1400`, `.story-fish` rests at `matrix(1, 0, 0, 1, 0, 0)` on the Catch plate (`50%, 56%`). |
| **AC8 — Scroll-determined fish travel** | Pass | Chrome downward & upward checkpoints (`0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0`) at all 4 widths return identical transforms at matching scroll positions; `tests/design.test.ts` verifies zero `infinite` rules. |
| **AC9 — Lightweight decorative artwork** | Pass | `src/render/page.ts` + `tests/render.test.ts` + Chrome inspection: `.hero-wave-svg`, `.story-fish`, `.story-fish-static` are inline `<svg>` with `aria-hidden="true"`, `focusable="false"`, `pointer-events: none`; accessibility snapshot excludes all decorative art; `0` external animation assets requested. |
| **AC10 — Compact phone story** | Pass | Chrome `375×812` & `390×844`: `.story-fish` renders at `scale(0.9)` (`47px` width from `52px` token) along the compact route from hero sea (`-876.96px` / `-911.52px`) through the `#home`/`#catch` seam to `(0, 0)` on the plate. |
| **AC11 — Story never covers content or controls** | Pass | Chrome `getBoundingClientRect()` collision checks across `375×812`, `390×844`, `768×1024`, `1280×800` at `0%, 25%, 50%, 75%, 100%` in both scroll directions returned `0` collisions (`collisions: []` in all 36 samples). |
| **AC12 — Finite supporting wave accent** | Pass | Chrome `1280×800`: `.hero-wave-band` rests at `opacity: 0.42` (`0%`), swells to `opacity: 0.79`, `translateY(-7.43px)`, `scaleY(1.05571)` at `25%`, returns to `opacity: 0.42`, `transform: none` at `50%`, and fades to `0` at `75%`/`100%` with no looping. |
| **AC13 — Off-screen and hidden-tab pause** | Pass | `tests/motion.test.ts` verifies `IntersectionObserver` off-screen pause, `document.hidden = true` `cancelAnimationFrame`, zero idle loop frames, and single sync frame on re-entry; native `css-timeline` runs compositor-bound without JS listeners. |
| **AC14 — Reduced-motion static destination** | Pass | Chrome `emulate prefersReducedMotion: 'reduce'` at `1280×800` & `390×844`: `data-story-driver="static"`, `.story-fish` `display: none`, `.story-fish-static` `display: block` on plate, `.hero-image` `transform: none`, all `.reveal` elements `opacity: 1`; toggling back to `no-preference` leaves content visible. |
| **AC15 — Fish-story driver and static fallback** | Pass | Verified `css-timeline` in native Chrome, `raf` in Chrome when `timeline-scope` is unsupported, and `static` in `tests/motion.test.ts` when neither driver is available. |
| **AC16 — Reveal once on viewport entry** | Pass | `tests/interaction.test.ts` verifies `.is-revealed` and `observer.unobserve(target)` on intersection; Chrome full-page scroll reveals all blocks once without replay on reverse scroll. |
| **AC17 — Ordered content and dish stagger** | Pass | `tests/interaction.test.ts` & `tests/render.test.ts` verify `[data-reveal-group]` DOM-order `--reveal-index` assignment across `#catch`, `#menu`, `.menu-category`, `#about`, `#reservations`, and `#visit`, capped at `5`. |
| **AC18 — Reveal fallback** | Pass | Chrome `390×844` with `delete window.IntersectionObserver`: `.reveal-ready` is omitted and every `.reveal` element renders at `opacity: 1`; also covered in `tests/interaction.test.ts`. |
| **AC19 — Reduced motion for all other enhancements** | Pass | `src/styles/main.css` disables `scroll-behavior: smooth`, transitions, entrance, shimmer, drawer, message, and hover/press transforms under `@media (prefers-reduced-motion: reduce)`; `tests/interaction.test.ts` & `tests/motion.test.ts` verify live toggle never re-hides content. |
| **AC20 — Catch of the Day shimmer** | Pass | Chrome `1280×800`: `.catch-shimmer` on `.catch-image-frame.is-revealed` runs `catch-shimmer-sweep` with `animationIterationCount: "1"`, `aria-hidden="true"`, `pointer-events: none`, keeping Catch copy/plate legible. |
| **AC21 — Existing-control micro-interactions** | Pass | `tests/design.test.ts` verifies `:active` rules sit after `@media (hover: hover)` `:hover` rules and before reduced-motion overrides; Chrome & `tests/render.test.ts` confirm `.dish-list > li` have zero `tabindex`, `role`, or interactive controls. |
| **AC22 — Immediate keyboard focus** | Pass | Chrome `1280×800` `Tab` traversal: `.skip-link` and `.button-primary` (`Book a table`) receive immediate `opacity: 1` and `2px solid rgb(243, 161, 139)` focus ring; `tests/interaction.test.ts` & `tests/motion.test.ts` verify focus persistence on `.reveal` and `#home`. |
| **AC23 — Animated mobile drawer** | Pass | Chrome `390×844`: toggle opens drawer (`aria-expanded="true"`, `aria-label="Close navigation menu"`, `.is-open`, `opacity: 1`); `Escape` synchronously focuses `#menu-toggle`, sets `aria-expanded="false"`, `inert: true`, `aria-hidden="true"`, `.is-closing`, then sets `hidden: true` post-exit (`tests/interaction.test.ts` covers link click & rapid reopen). |
| **AC24 — Reservation field focus** | Pass | Chrome `1280×800`: focusing `#name` shows immediate `outlineStyle: "solid"` and animates `.field-control::after` to `opacity: 1`, `matrix(1, 0, 0, 1, 0, 0)` after `250ms` with zero geometry shift. |
| **AC25 — Validation-message entrance** | Pass | Chrome `1280×800`: submitting empty/invalid form sets `aria-invalid="true"` and `aria-describedby` on all 6 required fields synchronously, reveals `.field-error`, retains invalid input (`bad-email`), keeps status empty, and focuses `#name`. |
| **AC26 — Successful-request transition** | Pass | Chrome `1280×800`: valid submission renders `.success-banner` inside `#reservation-status[aria-live="polite"]` with `"Request received, Quinn Tester."` and `"This is not a confirmed booking."`. |
| **AC27 — Failed-request transition** | Pass | `tests/interaction.test.ts` verifies both `{ accepted: false }` and throwing booking hooks synchronously populate `#reservation-status[aria-live="polite"]` with `.error-banner` and failure guidance without showing success. |
| **AC28 — Compositor-safe animated properties** | Pass | `tests/design.test.ts` & inspection of `src/styles/main.css`: every `transition` and `@keyframes` animates only `transform` and `opacity`; zero `color`, `background-color`, `border-color`, layout, `box-shadow`, or `filter` animations. |
| **AC29 — Central motion tokens** | Pass | `DESIGN.md`, `src/styles/tokens.css`, and `src/styles/main.css` define and consume all motion tokens via custom properties (`0` hardcoded durations/`cubic-bezier` in `main.css`); `npm run lint:design` passes with `0` errors. |
| **AC30 — Native implementation** | Pass | `git diff main -- package.json package-lock.json` is empty; implementation uses inline SVG, CSS scroll timelines, `IntersectionObserver`, `matchMedia`, and `requestAnimationFrame`. |
| **AC31 — Layout and loading performance** | Pass | Clean isolated Chrome `390×844` (`ignoreCache: true`, no throttling): cold-load **LCP = 538 ms**, **CLS = 0.00**; full-page scroll **CLS = 0.00**; scroll + real CDP click interactions **CLS = 0.00** (`INP = 42 ms`). *(Note: synthetic JS `.click()` in `evaluate_script` bypassed `hadRecentInput` and triggered a `0.20` shift score when form errors expanded; real user clicks with CDP `click` scored `0.00`.)* |
| **AC32 — Automated browser quality** | Pass | Lighthouse Mobile navigation preset (`http://127.0.0.1:4173/`): **Accessibility = 100**, **Best Practices = 100**, **SEO = 100**. |
| **AC33 — Real-browser responsive evidence** | Pass | Compared live v1.0.0 (`http://192.168.100.90:8080/`) against WI-2 `dist/` at `375`, `390`, `768`, and `1280` CSS pixels (see Before/After matrix, AC11 collision summary, and screenshots in `docs/factory/WI-2/qa/`). |
| **AC34 — Automated regression verification** | Pass | `npm test` (73/73) and `npm run build` exit `0`, covering observer entry/unobserve, DOM stagger, missing observer, 3-rate parallax + caps, driver selection, fish clamping/reverse/compact route, decorative SVG semantics, off-screen/hidden pause, live reduced-motion + static fish-on-plate, drawer/reservation accessibility, and validation outcomes. |

---

## Before vs. After Responsive Matrix (AC33)

Live baseline (`v1.0.0`, `http://192.168.100.90:8080/`) vs. WI-2 production build (`http://127.0.0.1:4173/`):

| Width | v1.0.0 Baseline (`before`) | WI-2 Build (`after`) | Overflow / Issues |
|---|---|---|---|
| **375×812** | Static hero (`opacity: 1`, `animation: none`); 13 uniform `.reveal` blocks; instantaneous mobile drawer; no coastal wave or fish story (`scrollWidth: 375`). | Hero copy staggered entrance (`<= 640ms`); compact `52px` fish at `0.9` scale (`47px`) via hero-sea -> `#home`/`#catch` seam -> plate; animated drawer; `0` AC11 collisions down/up (`scrollWidth: 375`). | None |
| **390×844** | Static hero; 13 uniform `.reveal` blocks; instantaneous mobile drawer; no fish/wave/shimmer (`scrollWidth: 390`). | Staggered hero entrance + 3-rate parallax (`rAF` verified `17.06 / 5.69 / -8.53px` at `y = 300`); compact fish `0.9` scale; animated drawer (`inert` + `aria-hidden` synchronous, `Escape` focus return); static fish-on-plate in reduced motion; `0` AC11 collisions (`scrollWidth: 390`). | None |
| **768×1024** | Single-line desktop nav (`menu-toggle` hidden); static hero; 2-col Catch/Menu/About/Visit (`scrollWidth: 768`). | Desktop single-line nav; `68px` tablet fish along unobstructed right corridor (`0` collisions at `0/25/50/75/100%` down/up); staggered menu/About/Visit reveals (`scrollWidth: 768`). | None |
| **1280×800** | Static hero; uniform reveals; no parallax/wave/fish/shimmer; `color`/`background-color` transitions (`scrollWidth: 1280`). | Staggered hero (`#home.is-hero-settled`); 3-rate parallax (`24 / 8 / -12px` at `y = 400`, clamped `48 / 16 / -24px`); `84px` fish along right coastal corridor -> Catch plate (`0` collisions); About clipped depth (`256×192` fixed frame); one-shot shimmer; compositor-only transitions; static fish-on-plate in reduced motion (`scrollWidth: 1280`). | None |

### Screenshots (`docs/factory/WI-2/qa/`)

- **Before (`v1.0.0`)**:
  - [before-desktop-1280.png](file:///app/workspaces/seafood-restaurant-website/.sandcastle/worktrees/factory-wi-2-animation-enhancements-for-the-seafood-w/docs/factory/WI-2/qa/before-desktop-1280.png)
  - [before-mobile-390.png](file:///app/workspaces/seafood-restaurant-website/.sandcastle/worktrees/factory-wi-2-animation-enhancements-for-the-seafood-w/docs/factory/WI-2/qa/before-mobile-390.png)
- **After (`WI-2`)**:
  - [after-desktop-1280-hero.png](file:///app/workspaces/seafood-restaurant-website/.sandcastle/worktrees/factory-wi-2-animation-enhancements-for-the-seafood-w/docs/factory/WI-2/qa/after-desktop-1280-hero.png)
  - [after-desktop-1280-catch.png](file:///app/workspaces/seafood-restaurant-website/.sandcastle/worktrees/factory-wi-2-animation-enhancements-for-the-seafood-w/docs/factory/WI-2/qa/after-desktop-1280-catch.png)
  - [after-desktop-1280-reduced-motion-plate.png](file:///app/workspaces/seafood-restaurant-website/.sandcastle/worktrees/factory-wi-2-animation-enhancements-for-the-seafood-w/docs/factory/WI-2/qa/after-desktop-1280-reduced-motion-plate.png)
  - [after-mobile-390-hero.png](file:///app/workspaces/seafood-restaurant-website/.sandcastle/worktrees/factory-wi-2-animation-enhancements-for-the-seafood-w/docs/factory/WI-2/qa/after-mobile-390-hero.png)
  - [after-mobile-390-drawer.png](file:///app/workspaces/seafood-restaurant-website/.sandcastle/worktrees/factory-wi-2-animation-enhancements-for-the-seafood-w/docs/factory/WI-2/qa/after-mobile-390-drawer.png)
  - [after-mobile-390-catch.png](file:///app/workspaces/seafood-restaurant-website/.sandcastle/worktrees/factory-wi-2-animation-enhancements-for-the-seafood-w/docs/factory/WI-2/qa/after-mobile-390-catch.png)
  - [after-mobile-390-reduced-motion-plate.png](file:///app/workspaces/seafood-restaurant-website/.sandcastle/worktrees/factory-wi-2-animation-enhancements-for-the-seafood-w/docs/factory/WI-2/qa/after-mobile-390-reduced-motion-plate.png)

---

## Defects

None.
