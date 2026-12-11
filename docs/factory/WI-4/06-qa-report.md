# WI-4 QA Report: Immersive 3D Redesign — Real 3D Fish from Sea to Plate

**QA Engineer**: Quinn  
**Branch**: `factory/wi-4-immersive-3d-redesign-real-3d-fish-from-` (commit `1bf6f10`)  
**Verdict**: **Changes Requested** (1 blocking defect on `AC14` cold-load mobile LCP)

---

## 1. Automated Build, Design Lint & Test Suite

All commands were executed cleanly on commit `1bf6f10`:

| Check | Command | Exit | Observed Result |
|---|---|---:|---|
| Install dependencies | `npm ci --include=dev` | `0` | 117 packages installed |
| Design system lint | `npm run lint:design` | `0` | `0` errors, `0` warnings (`39` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `28` components) |
| Unit & DOM test suite | `npm test` | `0` | **5 files, 83/83 tests passed** (`design.test.ts`: 10, `render.test.ts`: 19, `motion.test.ts`: 7, `scene.test.ts`: 11, `interaction.test.ts`: 36) |
| Production build | `npm run build` | `0` | `tsc --noEmit && vite build` passed cleanly |

### Bundle & 3D Payload Metrics (`dist/`)

| Asset | Raw / Uncompressed | Gzipped | Budget / Target | Result |
|---|---:|---:|---|---|
| `dist/index.html` | `26.63 kB` | `5,920 B` (`5.78 KB`) | — | Pass |
| `dist/assets/index-CMpNrydX.css` | `27,371 B` (`27.37 kB`) | `5,515 B` (`5.39 KB`) | — | Pass |
| `dist/assets/index-Dy8D_qKN.js` (critical entry) | `16,034 B` (`16.03 kB`) | `5,995 B` (`5.85 KB`) | Excludes `three` & decoders | Pass |
| `dist/assets/coastalScene-BAl2Uan5.js` (deferred chunk) | `686,111 B` (`686.11 kB`) | `174,479 B` (`170.39 KB`) | Dynamic `import()` only | Pass |
| `dist/models/sea-bream.glb` | `176,012 B` | `166,785 B` (`162.88 KB`) | `<= 300 KB` gzipped | Pass |
| `dist/models/ceramic-plate.glb` | `214,568 B` | `198,057 B` (`193.42 KB`) | — | Pass |
| `dist/models/ocean-surface.glb` | `39,416 B` | `33,162 B` (`32.38 KB`) | — | Pass |
| **Combined 3D GLB payload** | **`429,996 B`** | **`398,004 B` (`388.68 KB`)** | **`<= 600 KB` gzipped** | **Pass** |
| `dist/images/plated-catch-fallback.avif` / `.webp` | `23,713 B` / `32,840 B` | — | Same-scene static fallback | Pass |

---

## 2. Browser Telemetry & Lighthouse Summary (`chrome-devtools`)

Tested against `npx vite preview --host 127.0.0.1 --port 4173 --strictPort` (v2.0.0 build) and compared against the live v1.1.0 baseline at `http://192.168.100.90:4173`.

- **Console errors (`v2.0.0`)**: `0` across all viewports and interactive tests (`4` informational/driver warnings on SwiftShader software WebGL: SwiftShader fallback deprecation, `KHR_parallel_shader_compile` unsupported, `ReadPixels` GPU stall).
- **Failed network requests (`v2.0.0`)**: `0` (`200`/`304` across all HTML, CSS, JS, fonts, images, GLB models, and WebP blob textures).
- **CLS**: `0.00` (cold mobile load and full scroll journey).
- **Cold-load Mobile LCP (`390×844`, `ignoreCache: true`)**:
  - **Trace 1 (`performance_start_trace`, `autoStop: true`, `reload: true`, `ignoreCache: true`)**: **LCP = `6,162 ms`** (TTFB `9 ms`, Render delay `6,153 ms`, LCP element: `P.hero-tagline`, `nodeId: 11`).
  - **Trace 2 (`PerformanceObserver` on `navigate_page` with `ignoreCache: true`)**: **LCP = `4,112 ms`** (`A.brand` at `560 ms`, `P.hero-tagline` at `4,112 ms`; `coastalScene` requested at `549 ms`, GLBs at `851–859 ms`).
  - **Trace 3 (`qa-cold-trace.json`, `requestIdleCallback` fired after `P.hero-tagline` painted)**: **LCP = `750 ms`** (`A.brand` at `505.7 ms`, `P.hero-tagline` at `750.3 ms`), followed by main-thread `RunTask` stalls of `482.9 ms` (at `716.7 ms`), **`4,492.8 ms`** (at `1,437.1 ms`), and **`4,243.3 ms`** (at `1,675.7 ms`).
  - **`prefers-reduced-motion: reduce` control run (`390×844`, no 3D load)**: **LCP = `564 ms`** (`P.hero-tagline`).
  - **v1.1.0 baseline (`http://192.168.100.90:4173`, `390×844`, `ignoreCache: true`)**: **LCP = `1,138 ms`** (TTFB `13 ms`, Render delay `1,125 ms`, `P.hero-tagline`, `CLS = 0.00`).
- **Frame rate & off-screen pause (`threejs-performance` `rAF` sampling)**:
  - **Off-screen (`footer` visible, `.coastal-story-band` outside viewport)**: `rAF` deltas `[16.3, 17.3, 16.1, 16.7, 18.9, 16.6, 14.3, 16.3] ms`, **avg `16.6 ms` (`60.2 fps`)** — confirms 3D render loop stops completely off-screen.
  - **On-screen active 3D scene (headless SwiftShader `WebKit WebGL`, no hardware GPU)**: `1280×800` (`dpr: 1`) averaged **`496.8 ms/frame` (`2.0 fps`)** (`[446..559.6] ms`); `390×844` (`dpr: 2`) ran at **`~1.0–2.0 fps`** under software WebGL (hardware mid-range phone `60 fps` cannot be measured in this software-WebGL container).
- **Lighthouse Mobile (`390×844`, navigation preset)**:
  - **Accessibility**: **100**
  - **Best Practices**: **100**
  - **SEO**: **100**
  - *(Agentic Browsing: 50 due to `llms-txt` and `ard-schema`, outside WI-4 scope.)*

---

## 3. Acceptance Criteria Verification

| Criterion | Result | Evidence |
|---|---|---|
| **AC1** — Stage-by-stage use of Three.js skills & MCP servers | **Pass** | `02-design.md` logs all 7 Three.js skills, `inspo` (`×4` refs), `context7` (`/mrdoob/three.js`), and `meshy`; `03-plan.md` defines 1 task per Meshy asset and cites governing Three.js skills; `04-implementation.md` lists all 6 Meshy task IDs, `check_rigging` ID, prompts, `context7` lookups, and `chrome-devtools` smoke checks; `05-review.md` verifies `three@0.187.0` source + `meshy` provenance (noting `threejs-*` skills and `context7` were not mounted in the Review worktree); this report records `threejs-performance`, `modern-web-guidance`, and `chrome-devtools`. |
| **AC2** — Stop-and-report gate when tool fails or lacks balance | **Pass** | `threejs-performance`, `modern-web-guidance`, and `chrome-devtools` operated cleanly during QA; earlier Meshy `check_rigging` `unsupported_body_type` was documented and followed ADR-4 rather than falling back to hand-drawn SVG/primitives. |
| **AC3** — Holistic visual redesign documented in `DESIGN.md` | **Pass** | `DESIGN.md` defines coastal palette (`39` tokens), typography (`10` scales), spacing (`21` tokens), motion & 3D tokens (`--motion-scene-*`); `tokens.css` & `main.css` consume tokens; `npm run lint:design` exited `0` (`0` errors, `0` warnings). |
| **AC4** — Page layout built around the 3D coastal experience | **Pass** | Verified at `375×812`, `390×844`, `768×1024`, and `1280×800`: shared `.coastal-story-band` frames hero sea bream + ocean swells transitioning onto garnished `ceramic-plate.glb` in Catch of the Day; restrained editorial styling (no HUD/orbit controls); `scrollWidth === clientWidth` (`375`, `390`, `768`, `1280`) across all states. |
| **AC5** — Removal of deprecated WI-2 SVG fish and obsolete code | **Pass** | `grep -rnE "story-fish\|hero-wave-svg\|story-fish-static" src/ dist/` returned `NO_WI2_REMNANTS_FOUND`; reveals, mobile drawer, reservation validation/feedback, and reduced-motion handling verified active. |
| **AC6** — Meshy provenance for all 3D assets | **Pass** | `public/models/README.md` and `04-implementation.md` list `Meshy` source, exact preview/refine/`check_rigging` task IDs, and prompts for `sea-bream.glb`, `ceramic-plate.glb`, and `ocean-surface.glb`. |
| **AC7** — Asset optimisation and gzipped 3D payload budgets | **Pass** | All 3 GLBs use meshopt + quantization + WebP textures (`0` validation errors in `05-review.md`): `sea-bream.glb` = `166,785 B` (`162.9 KB` `<= 300 KB`); combined = `398,004 B` (`388.7 KB` `<= 600 KB`). |
| **AC8** — Vanilla Three.js stack verified with `context7` | **Pass** | `package.json` adds only `three` (`^0.187.0`) and `@types/three` (`^0.187.0`); no React, GSAP, or Lenis; `04-implementation.md` & `05-review.md` verified `GLTFLoader`, `MeshoptDecoder`, `AnimationMixer`, `WebGLRenderer`, `ACESFilmicToneMapping`, `SRGBColorSpace`, `PCFShadowMap`, `Timer`, and disposal. |
| **AC9** — Single shared WebGL canvas | **Pass** | `document.querySelectorAll('canvas').length === 1` (`canvas.coastal-canvas`) across entire page on `1280×800`, `768×1024`, `390×844`, and `375×812`. |
| **AC10** — Hero ocean scene with animated swim and light refraction | **Pass** | Visualized in `after-desktop-1280-hero.png`, `after-tablet-768-hero.png`, `after-mobile-390-hero.png`, `after-mobile-375-hero.png`: sculpted ocean swells with Fresnel/caustic highlights, wet PBR sea bream swimming in hero corridor while `Salt & Tide`, tagline, and CTAs remain legible and clickable. |
| **AC11** — Scroll-driven sea-to-plate journey & Catch of the Day plating | **Pass** | Visualized in `after-*-midjourney.png` and `after-*-catch.png`: sea bream arcs from hero sea onto garnished `ceramic-plate.glb` in Catch of the Day, stays plated when scrolling further, reverses deterministically across 0%→100%→0%, and uses native scroll. |
| **AC12** — 3D visuals never cover content, prices, or controls | **Pass** | Verified programmatically at `0%`, `25%`, `50%`, `75%`, `100%` (downward & upward) at `375×812`, `390×844`, `768×1024`, `1280×800`: `.hero-content` and `.catch-grid` stack at `z-index: 3` above `.hero::after` scrim (`z-index: 2`) and `.coastal-canvas-stage` (`z-index: 1`); `hitCanvas === false` on all visible text/CTA targets; WCAG AA contrast verified (`#F6F7F5` on `#071724` = `16.89:1`, on worst-case 88% scrim = `12.05:1`; `#F3A18B` on `#071724` = `8.89:1`; `#FFFFFF` on `#B83E25` = `5.59:1`; `#F6F7F5` on `#0D2235` = `15.06:1`). |
| **AC13** — Viewport resize and orientation handling | **Pass** | Live `emulate` transitions across `1280×800` → `390×844` → `768×1024` → `375×812` → `1280×800` updated canvas dimensions (`780×1688` at `390×844×2`, `1536×2048` at `768×1024×2`, `1280×800` at `1280×800×1`) with zero horizontal overflow, zero clipping (768px fish `maxX = 1.451 < 1.537` half-frustum), and `0` console errors. |
| **AC14** — Deferred 3D loading and preserved hero LCP | **FAIL** | **Blocking defect**: Cold-load mobile LCP at `390×844` measured **`6,162 ms`** (trace 1) and **`4,112 ms`** (trace 2) vs **`< 1,000 ms`**, and `img.hero-image` is never selected as LCP (`P.hero-tagline` is LCP). See Defect `QA-1` below. (`CLS = 0.00` and exclusion of `three`/GLBs from initial bundle pass.) |
| **AC15** — Frame rate target, pixel-ratio cap, and off-screen / hidden-tab pause | **Pass (with env note)** | `dpr` cap verified (`390×844` @ `dpr=3` -> `780×1688`, exact `2×` cap). Off-screen pause verified in Chrome (`16.6 ms` / `60.2 fps` when scrolled to `footer`). Active SwiftShader software WebGL in headless Chrome runs at `1–2 fps` (`496.8 ms/frame` at `1280×800`); hardware mid-range mobile `60 fps` cannot be directly measured in software-only SwiftShader. `document.hidden` pause/resume covered by `tests/scene.test.ts`. |
| **AC16** — Clean GPU and listener disposal | **Pass** | Verified via `tests/scene.test.ts` (`dispose()`, `forceContextLoss()`, `uncacheRoot(mixer.getRoot())`) and Chrome runtime teardown (`webglcontextlost` & `prefers-reduced-motion: reduce` toggle). |
| **AC17** — Static plated-fish fallback on unsupported/low-end/save-data/reduced-motion | **Pass** | Fresh Chrome load at `prefers-reduced-motion: reduce` (`1280×800` and `390×844`): `sceneState === "fallback"`, `0` requests for `coastalScene-*.js` or `.glb`, `plated-catch-fallback.avif` (`1200×900`) rendered at `opacity: 1`, `CLS = 0.00`, `0` errors. All 5 eligibility gates pass in `tests/scene.test.ts`. |
| **AC18** — Runtime `prefers-reduced-motion` toggle | **Pass** | Verified in Chrome: toggling `no-preference` → `reduce` sets `sceneState: "fallback"`, removes `<canvas>`, reveals `.catch-fallback-picture` (`opacity: 1`); toggling back to `no-preference` leaves all content visible (`anyHiddenReveal: false`). |
| **AC19** — Network failure, corrupt/missing model, or `webglcontextlost` | **Pass** | Dispatched `webglcontextlost` on active canvas in Chrome: `defaultPrevented: true`, `sceneState` transitioned `active` → `fallback`, `<canvas>` removed, `.catch-fallback-picture` faded to visible, `0` uncaught errors/rejections. 404/timeout fallback covered in `tests/scene.test.ts`. |
| **AC20** — JavaScript disabled or missing `IntersectionObserver` | **Pass** | `dist/index.html` renders all sections and `.catch-fallback-picture` at `opacity: 1` without `reveal-ready`; `tests/render.test.ts` and `tests/motion.test.ts` pass. |
| **AC21** — Decorative canvas accessibility and Lighthouse 100s | **Pass** | `<canvas>` has `aria-hidden="true"`, `pointer-events: none`, absent from Chrome accessibility tree; Tab navigation shows `2px solid #F3A18B` focus outline on skip link & hero CTAs; Lighthouse Mobile scores **Accessibility 100, Best Practices 100, SEO 100**. |
| **AC22** — Preservation of all existing features & content | **Pass** | Verified in Chrome: mobile drawer opens (`aria-expanded="true"`), closes on `Escape` restoring focus to `#menu-toggle`, `#mobile-nav` `inert` when closed; all 7 Menu categories, About, Visit us (`tel:`, `wa.me`), and Footer present; empty reservation form focuses `#name` and sets `aria-invalid="true"`; valid submission displays `"This is not a confirmed booking."`. |
| **AC23** — Automated tests and build verification | **Pass** | `npm test` (`83/83`), `npm run lint:design`, and `npm run build` all exited `0`. |
| **AC24** — Real-browser QA evidence with `chrome-devtools` and `threejs-performance` | **Pass** | 17 before/after screenshots committed under `docs/factory/WI-4/qa/`; bundle, 3D payload, LCP, CLS, frame-rate, Lighthouse, and AC12 checks recorded in this report. |
| **AC25** — Release as `v2.0.0` | **Pending** | Deferred to Stage 7 Release after `AC14` defect fix (`package.json` currently `1.1.0`). |

---

## 4. Defects

### Defect QA-1 (BLOCKING) — Cold-load mobile LCP exceeds `1,000 ms` (`4,112–6,162 ms`) and hero image is not the LCP element (`AC14`)

- **Severity**: Blocking (`AC14`)
- **Files**:
  - `src/client/sceneEligibility.ts` (`scheduleDeferredSceneLoad`, lines 130–178)
  - `src/client/scene/coastalScene.ts` (`PMREMGenerator` / `compileAsync` main-thread stall on software WebGL)
  - `src/styles/main.css` (`.hero-image` covering 100% of viewport area; `.hero-tagline` `hero-enter` starting at `opacity: 0`)
- **Expected (`AC14`)**:
  - The static hero photograph/poster remains the LCP element with cold-load mobile **LCP < 1,000 ms** and **CLS = 0.00**.
  - `three` and `.glb` models load only **after** the page is interactive and hero LCP has settled (not racing initial hero paint).
- **Actual**:
  1. In a clean Chrome DevTools mobile session (`390×844`, `ignoreCache: true`), `performance_start_trace` recorded **LCP = `6,162 ms`** (TTFB `9 ms`, Render delay `6,153 ms`, element `P.hero-tagline`, `nodeId: 11`), and a second `PerformanceObserver` cold navigation recorded **LCP = `4,112 ms`** (`P.hero-tagline`).
  2. `scheduleDeferredSceneLoad` calls `requestIdleCallback(trigger, { timeout: 1500 })` immediately during bootstrap; Chrome fires the idle callback at `~549–641 ms` — **before** `.hero-tagline` (`hero-enter` animation starting at `opacity: 0` with `90 ms` delay + `460 ms` duration) completes its LCP paint. `PMREMGenerator.fromScene(new RoomEnvironment())` + `compileAsync` (on SwiftShader without `KHR_parallel_shader_compile`) then blocks the main thread (`RunTask: 4,492.8 ms` / `4,243.3 ms`), delaying the final hero LCP paint to `4,112–6,162 ms` (whereas with `prefers-reduced-motion: reduce`, `.hero-tagline` LCP is `564 ms`).
  3. Chrome's `largestContentfulPaint::Candidate` stream records `A.brand` and `P.hero-tagline`, never `img.hero-image`, because `.hero-image` covers 100% of the mobile viewport (`390×844 = 329,160 px²`), triggering Chrome's full-viewport background-image LCP exclusion.
- **Exact Reproduction Steps**:
  1. Run `npm run build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort`.
  2. Open Chrome DevTools with mobile viewport emulation (`390×844`, `dpr: 2`, mobile, touch).
  3. Run a cold performance trace (`performance_start_trace` with `reload: true, autoStop: true, ignoreCache: true`) on `http://127.0.0.1:4173/`.
  4. Observe `LCPBreakdown`: `LCP` is `6,162 ms` on `P.hero-tagline` (or `4,112 ms` via `PerformanceObserver` when `coastalScene` loads at `549 ms`) and `img.hero-image` is absent from LCP candidates.
- **Suggested Fix**:
  1. Ensure `.hero-image` qualifies as the LCP element (or verify how hero photo framing / non-100%-area or non-`opacity: 0` hero entrance interacts with Chrome LCP) and avoid starting `.hero-tagline` at `opacity: 0` if text fallback is measured, so initial LCP settles well under `1,000 ms` regardless of WebGL load timing.
  2. Defer `scheduleDeferredSceneLoad` until after `load` + hero entrance settlement (e.g., `load` event / `is-hero-settled` or minimum delay past initial LCP paint) or scroll, so `coastalScene` (`PMREMGenerator` / shader compile) never races with initial hero LCP.

---

## 5. Screenshots Inventory (`docs/factory/WI-4/qa/`)

- **Baseline v1.1.0 (`http://192.168.100.90:4173`)**:
  - `before-desktop-1280-hero.png`, `before-desktop-1280-catch.png`
  - `before-mobile-390-hero.png`, `before-mobile-390-catch.png`
- **v2.0.0 Active 3D (`http://127.0.0.1:4173`)**:
  - Desktop `1280×800`: `after-desktop-1280-hero.png`, `after-desktop-1280-midjourney.png`, `after-desktop-1280-catch.png`
  - Tablet `768×1024`: `after-tablet-768-hero.png`, `after-tablet-768-catch.png`
  - Mobile `390×844`: `after-mobile-390-hero.png`, `after-mobile-390-midjourney.png`, `after-mobile-390-catch.png`, `after-mobile-390-drawer.png`
  - Mobile `375×812`: `after-mobile-375-hero.png`, `after-mobile-375-catch.png`
- **v2.0.0 Static Fallback (`prefers-reduced-motion: reduce`)**:
  - `after-desktop-1280-fallback.png`, `after-mobile-390-fallback.png`

---

## 6. Stage Tool & Skill Usage Log (QA — Quinn)

- **Skills read**:
  - `.factory/skills/threejs-performance/SKILL.md` — applied `rAF` frame-interval averaging, off-screen loop pause verification, `dpr <= 2` buffer check, and main-thread shader-compile stall analysis.
  - `.factory/skills/modern-web-guidance/SKILL.md` + `npx -y modern-web-guidance@latest search "performance accessibility forms"` — cross-checked Core Web Vitals (LCP, CLS), form validation/focus, and ARIA accessibility.
- **MCP tools called (`chrome-devtools`)**:
  - `navigate_page` / `new_page` / `select_page` / `close_page` — audited both `http://192.168.100.90:4173` (v1.1.0 baseline) and `http://127.0.0.1:4173` (v2.0.0).
  - `emulate` — tested `375×812`, `390×844` (including `dpr: 3` cap check), `768×1024`, `1280×800`, and `prefers-reduced-motion: reduce` / `no-preference`.
  - `take_screenshot` — captured all 17 before/after screenshots under `docs/factory/WI-4/qa/`.
  - `evaluate_script` — verified AC12 non-overlap across `0%`/`25%`/`50%`/`75%`/`100%`, contrast tokens, `rAF` intervals, `WEBGL_lose_context` recovery, and `PerformanceObserver` LCP/CLS timelines.
  - `performance_start_trace` / `performance_stop_trace` / `performance_analyze_insight` (`LCPBreakdown`, `RenderBlocking`) — measured cold mobile LCP (`6,162 ms` v2.0.0 vs `1,138 ms` v1.1.0), `CLS = 0.00`, and `4,492.8 ms` `RunTask` init stall.
  - `lighthouse_audit` (`device: "mobile"`, `mode: "navigation"`) — verified Accessibility `100`, Best Practices `100`, SEO `100`.
  - `take_snapshot`, `click`, `fill_form`, `press_key`, `list_console_messages`, `list_network_requests` — verified decorative `<canvas>` exclusion from accessibility tree, mobile drawer open/Escape focus restoration, reservation validation + submission, `0` console errors, and `0` failed network requests.
