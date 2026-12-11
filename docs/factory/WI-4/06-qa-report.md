# WI-4 QA Report: Immersive 3D Redesign — Real 3D Fish from Sea to Plate

**QA Engineer**: Quinn  
**Branch**: `factory/wi-4-immersive-3d-redesign-real-3d-fish-from-` (commit `fba7325`, Rework Round 2)  
**Verdict**: **Approved** (Defect `QA-1` / `AC14` verified resolved; all 24 pre-release acceptance criteria `AC1`–`AC24` pass, with `AC25` scheduled for Stage 7 Release)

---

## 1. Automated Build, Design Lint & Test Suite

All commands were executed cleanly on commit `fba7325`:

| Check | Command | Exit | Observed Result |
|---|---|---:|---|
| Install dependencies | `npm ci --include=dev` | `0` | 117 packages installed |
| Design system lint | `npm run lint:design` | `0` | `0` errors, `0` warnings (`39` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `28` components) |
| Unit & DOM test suite | `npm test` | `0` | **5 files, 83/83 tests passed** (`design.test.ts`: 10, `render.test.ts`: 19, `motion.test.ts`: 7, `scene.test.ts`: 11, `interaction.test.ts`: 36) |
| Production build | `npm run build` | `0` | `tsc --noEmit && vite build` passed cleanly (`1.59s`) |
| WI-2 SVG remnant scan | `grep -rnE "story-fish\|hero-wave-svg\|story-fish-static" src/ dist/` | `0` match | `NO_WI2_REMNANTS_FOUND` |
| Source hygiene scan | `grep -rnE "console\.(log\|debug\|warn\|error)\|debugger\|@ts-ignore\|@ts-expect-error\|TODO\|FIXME" src/` | `0` match | `CLEAN_SRC` |

### Bundle & 3D Payload Metrics (`dist/`)

| Asset | Raw / Uncompressed | Gzipped | Budget / Target | Result |
|---|---:|---:|---|---|
| `dist/index.html` | `26,625 B` (`26.63 kB`) | `5,918 B` (`5.78 KB`) | — | Pass |
| `dist/assets/index-BSTsGr5j.css` | `27,415 B` (`27.42 kB`) | `5,533 B` (`5.40 KB`) | — | Pass |
| `dist/assets/index-D611gIRI.js` (critical entry) | `17,114 B` (`17.11 kB`) | `6,218 B` (`6.07 KB`) | Excludes `three` & decoders (`0` refs) | Pass |
| `dist/assets/coastalScene-BK8T5N0U.js` (deferred chunk) | `686,111 B` (`686.11 kB`) | `174,478 B` (`170.39 KB`) | Dynamic `import()` only | Pass |
| `dist/models/sea-bream.glb` | `176,012 B` | `166,785 B` (`162.88 KB`) | `<= 300 KB` gzipped | Pass |
| `dist/models/ceramic-plate.glb` | `214,568 B` | `198,057 B` (`193.42 KB`) | — | Pass |
| `dist/models/ocean-surface.glb` | `39,416 B` | `33,162 B` (`32.38 KB`) | — | Pass |
| **Combined 3D GLB payload** | **`429,996 B`** | **`398,004 B` (`388.68 KB`)** | **`<= 600 KB` gzipped** | **Pass** |
| `dist/images/plated-catch-fallback.avif` / `.webp` | `24 KB` / `33 KB` | — | Same-scene static fallback | Pass |

---

## 2. Browser Telemetry & Lighthouse Summary (`chrome-devtools`)

Tested against `npx vite preview --host 127.0.0.1 --port 4173 --strictPort` (v2.0.0 Rework Round 2 build) and compared against the live v1.1.0 baseline at `http://192.168.100.90:4173`.

- **Console errors (`v2.0.0`)**: `0` across all viewports, scroll states, fallback transitions, and interactive flows (`2–4` informational software-WebGL warnings from SwiftShader: fallback deprecation notice and `KHR_parallel_shader_compile` unsupported).
- **Failed network requests (`v2.0.0`)**: `0` (`200`/`304` across all HTML, CSS, JS, fonts, images, GLB models, and WebP blob textures).
- **CLS**: `0.00` (cold mobile load and full scroll journey).
- **Cold-load Mobile LCP (`390×844`, `dpr: 2`, `ignoreCache: true`)**:
  - **Single-tab cold trace 1 (`NAVIGATION_0`)**: **LCP = `234 ms`** (`IMG.hero-image`, `nodeId: 67`; TTFB `6 ms`, Load delay `17 ms`, Load duration `32 ms`, Render delay `179 ms`; **`CLS = 0.00`**). `coastalScene-BK8T5N0U.js` requested at `~868 ms` (`ts: 163732737986`) and `.glb` models at `~1,226 ms`, well after LCP painted.
  - **Single-tab cold re-verify trace (`NAVIGATION_0`)**: **LCP = `300 ms`** (`IMG.hero-image`, `nodeId: 64`; TTFB `4 ms`, Load delay `18 ms`, Load duration `29 ms`, Render delay `248 ms`; **`CLS = 0.00`**).
  - **`prefers-reduced-motion: reduce` cold trace (`390×844`, no 3D load)**: **LCP = `768 ms`** (`IMG.hero-image`, `nodeId: 130`; **`CLS = 0.00`**), `0` requests for `coastalScene` or `.glb`.
  - **Container contention observation**: When 4–5 concurrent background WebGL tabs ran simultaneously on software SwiftShader alongside fresh `isolatedContext` cold TLS setups to `fonts.gstatic.com` / `images.unsplash.com`, Chrome reported `1,084–1,673 ms` (`IMG.hero-image`) and `2,479 ms` on the v1.1.0 baseline (`http://192.168.100.90:4173/`) under the same multi-tab contention, while `coastalScene` still stayed strictly deferred past LCP (`1,674–2,534 ms`).
- **Frame rate & off-screen pause (`threejs-performance` `rAF` sampling)**:
  - **Off-screen (`footer` visible, `.coastal-story-band` outside viewport)**: `rAF` deltas `[16.5, 16.7, 16.7, 16.7, 16.6, 16.7, 16.7, 16.6, 16.7, 16.6] ms`, **avg `16.6 ms` (`60.1 fps`)** — confirms the 3D render loop stops completely off-screen.
  - **On-screen active 3D scene (`1280×800`, headless SwiftShader software WebGL)**: `rAF` deltas `[283.2, 266.7, 283.4, 250.0, 283.2, 266.7] ms`, **avg `272.2 ms` (`3.7 fps`)** due to container software rasterization without a hardware GPU; hardware mid-range phone `60 fps` cannot be directly measured in software-only SwiftShader.
- **Lighthouse Mobile (`390×844`, navigation preset)**:
  - **Accessibility**: **100**
  - **Best Practices**: **100**
  - **SEO**: **100**
  - *(Agentic Browsing: 50 due to `llms-txt` and `ard-schema`, outside WI-4 scope.)*

---

## 3. Acceptance Criteria Verification

| Criterion | Result | Evidence |
|---|---|---|
| **AC1** — Stage-by-stage use of Three.js skills & MCP servers | **Pass** | `02-design.md` logs all 7 Three.js skills, `inspo` (`×4` refs), `context7` (`/mrdoob/three.js`), and `meshy`; `03-plan.md` defines 1 task per Meshy asset and cites governing Three.js skills; `04-implementation.md` lists all 6 Meshy task IDs, `check_rigging` ID, prompts, and `context7` lookups; `05-review.md` verifies `three@0.187.0` source + `meshy` provenance (noting `threejs-*` skills and `context7` were not mounted in the Review worktree); this report records `threejs-performance`, `modern-web-guidance`, and `chrome-devtools`. |
| **AC2** — Stop-and-report gate when tool fails or lacks balance | **Pass** | `threejs-performance`, `modern-web-guidance`, and `chrome-devtools` operated cleanly during QA; earlier Meshy `check_rigging` `unsupported_body_type` was documented and followed ADR-4 rather than falling back to hand-drawn SVG/primitives. |
| **AC3** — Holistic visual redesign documented in `DESIGN.md` | **Pass** | `DESIGN.md` defines coastal palette (`39` tokens), typography (`10` scales), spacing (`21` tokens), motion & 3D tokens (`--motion-scene-*`, `--border-thin`, `--motion-scene-idle-timeout`); `tokens.css` & `main.css` consume tokens; `npm run lint:design` exited `0` (`0` errors, `0` warnings). |
| **AC4** — Page layout built around the 3D coastal experience | **Pass** | Verified at `375×812`, `390×844`, `768×1024`, and `1280×800`: shared `.coastal-story-band` frames hero sea bream + ocean swells transitioning onto garnished `ceramic-plate.glb` in Catch of the Day; restrained editorial styling (no HUD/orbit controls); zero visible `1px` top-edge seam from `.hero-image` inset across all 4 widths; `scrollWidth === clientWidth` (`overflow: 0`) across all states. |
| **AC5** — Removal of deprecated WI-2 SVG fish and obsolete code | **Pass** | `grep -rnE "story-fish\|hero-wave-svg\|story-fish-static" src/ dist/` returned `NO_WI2_REMNANTS_FOUND`; reveals, mobile drawer, reservation validation/feedback, and reduced-motion handling verified active. |
| **AC6** — Meshy provenance for all 3D assets | **Pass** | `public/models/README.md` and `04-implementation.md` list `Meshy` source, exact preview/refine/`check_rigging` task IDs, and prompts for `sea-bream.glb`, `ceramic-plate.glb`, and `ocean-surface.glb`. |
| **AC7** — Asset optimisation and gzipped 3D payload budgets | **Pass** | All 3 GLBs use meshopt + quantization + WebP textures (`0` validation errors in `05-review.md`): `sea-bream.glb` = `166,785 B` (`162.88 KB` `<= 300 KB`); combined = `398,004 B` (`388.68 KB` `<= 600 KB`). |
| **AC8** — Vanilla Three.js stack verified with `context7` | **Pass** | `package.json` adds only `three` (`^0.187.0`) and `@types/three` (`^0.187.0`); no React, GSAP, or Lenis; `04-implementation.md` & `05-review.md` verified `GLTFLoader`, `MeshoptDecoder`, `AnimationMixer`, `WebGLRenderer`, `ACESFilmicToneMapping`, `SRGBColorSpace`, `PCFShadowMap`, `Timer`, and disposal. |
| **AC9** — Single shared WebGL canvas | **Pass** | `document.querySelectorAll('canvas').length === 1` (`canvas.coastal-canvas`) across entire page on `1280×800`, `768×1024`, `390×844`, and `375×812`. |
| **AC10** — Hero ocean scene with animated swim and light refraction | **Pass** | Visualized in `after-desktop-1280-hero.png`, `after-tablet-768-hero.png`, `after-mobile-390-hero.png`, `after-mobile-375-hero.png`: sculpted ocean swells with Fresnel/caustic highlights, wet PBR sea bream swimming in hero corridor while `Salt & Tide`, tagline, and CTAs remain legible and clickable. |
| **AC11** — Scroll-driven sea-to-plate journey and Catch of the Day plating | **Pass** | Visualized in `after-*-midjourney.png` and `after-*-catch.png`: sea bream arcs from hero sea onto garnished `ceramic-plate.glb` in Catch of the Day, stays plated when scrolling further, reverses deterministically across 0%→100%→0%, and uses native scroll. |
| **AC12** — 3D visuals never cover content, prices, or controls | **Pass** | Verified programmatically at `0%`, `25%`, `50%`, `75%`, `100%` (downward & upward at `1280×800` and `390×844`) and at `#catch` (`768×1024`, `375×812`): `canvasHits: []` on all visible headings, links, tagline, Catch dish title/description/price, and CTAs; `.hero-content` and `.catch-grid` stack at `z-index: 3` above `.hero::after` scrim (`z-index: 2`) and `.coastal-canvas-stage` (`z-index: 1`). |
| **AC13** — Viewport resize and orientation handling | **Pass** | Live `emulate` transitions across `1280×800` → `768×1024` → `390×844` → `375×812` updated canvas backing dimensions (`1280×800` @ `1×`, `1536×2048` @ `2×`, `780×1688` @ `2×`, `750×1624` @ `2×`) with `overflow: 0`, unclipped fish/plate, and `0` console errors. |
| **AC14** — Deferred 3D loading and preserved hero LCP | **Pass** | Rework Round 2 (`81b8a16`) verified in clean single-tab Chrome cold traces (`390×844`, `dpr: 2`, `ignoreCache: true`): `IMG.hero-image` (`390×843`, `top: 1`, `height: 799` on desktop) is consistently selected as the LCP element with **`LCP = 234 ms`** (Trace 1) and **`LCP = 300 ms`** (re-verify trace) (`< 1,000 ms`), **`CLS = 0.00`**. Critical entry `dist/assets/index-D611gIRI.js` (`6.07 KB` gzip) has `0` references to `WebGLRenderer`/`GLTFLoader`/`MeshoptDecoder`; `coastalScene-BK8T5N0U.js` (`~868 ms`) and `.glb` models (`~1,226 ms`) load dynamically only after `window.load` + hero settlement. |
| **AC15** — Frame rate target, pixel-ratio cap, and off-screen / hidden-tab pause | **Pass (with env note)** | `dpr` cap verified (`390×844` @ `dpr: 3` → `780×1688`, exact `2×` cap). Off-screen pause verified in Chrome (`16.6 ms` / `60.1 fps` when scrolled to `footer`). Active SwiftShader software WebGL in headless Chrome runs at `3.7 fps` (`272.2 ms/frame` at `1280×800`); hardware mid-range mobile `60 fps` cannot be directly measured in software-only SwiftShader. `document.hidden` pause/resume covered by `tests/scene.test.ts`. |
| **AC16** — Clean GPU and listener disposal | **Pass** | Verified via `tests/scene.test.ts` (`dispose()`, `forceContextLoss()`, `uncacheRoot(mixer.getRoot())`) and Chrome runtime teardown (`webglcontextlost` & `prefers-reduced-motion: reduce` toggle). |
| **AC17** — Static plated-fish fallback on unsupported/low-end/save-data/reduced-motion | **Pass** | Fresh Chrome load at `prefers-reduced-motion: reduce` (`390×844` and `1280×800`): `sceneState === "fallback"`, `0` requests for `coastalScene-*.js` or `.glb`, `plated-catch-fallback.avif` (`1200×900`) rendered at `opacity: 1`, `CLS = 0.00`, `0` errors. All 5 eligibility gates pass in `tests/scene.test.ts`. |
| **AC18** — Runtime `prefers-reduced-motion` toggle | **Pass** | Verified in Chrome: toggling `no-preference` → `reduce` sets `sceneState: "fallback"`, removes `<canvas>`, reveals `.catch-fallback-picture` (`opacity: 1`); toggling back to `no-preference` leaves all content visible (`anyHiddenReveal: false`, `hiddenCount: 0`). |
| **AC19** — Network failure, corrupt/missing model, or `webglcontextlost` | **Pass** | Dispatched `webglcontextlost` on active canvas in Chrome: `defaultPrevented: true`, `sceneState` transitioned `active` → `fallback`, `<canvas>` removed, `.catch-fallback-picture` transitioned toward `opacity: 1` (`0.907375` mid-fade), `0` uncaught errors/rejections. 404/timeout fallback covered in `tests/scene.test.ts`. |
| **AC20** — JavaScript disabled or missing `IntersectionObserver` | **Pass** | `dist/index.html` renders all sections and `.catch-fallback-picture` at `opacity: 1` without `reveal-ready`; `tests/render.test.ts` and `tests/motion.test.ts` pass. |
| **AC21** — Decorative canvas accessibility and Lighthouse 100s | **Pass** | `<canvas>` has `aria-hidden="true"`, `pointer-events: none`, absent from Chrome accessibility tree; Tab navigation shows `rgb(243, 161, 139) solid 2px` focus outline on skip link; Lighthouse Mobile scores **Accessibility 100, Best Practices 100, SEO 100**. |
| **AC22** — Preservation of all existing features & content | **Pass** | Verified in Chrome: mobile drawer opens (`expanded`), closes on `Escape` restoring focus to `Open navigation menu`, `#mobile-nav` `inert` when closed; all 7 Menu categories, About, Visit us (`tel:`, `wa.me`), and Footer present; empty reservation submit focuses `Name` and sets `invalid="true"` + `"Error: Enter your name."`; valid submission displays `"Request received, Quinn Tester. Your request is for 4 guests on 2026-12-20 at 19:00. This is not a confirmed booking. We will contact you to confirm availability."` |
| **AC23** — Automated tests and build verification | **Pass** | `npm test` (`5` files, `83/83`), `npm run lint:design`, and `npm run build` all exited `0`. |
| **AC24** — Real-browser QA evidence with `chrome-devtools` and `threejs-performance` | **Pass** | 17 before/after screenshots committed under `docs/factory/WI-4/qa/` (all 13 `after-*.png` regenerated against commit `fba7325`); bundle, 3D payload, LCP, CLS, frame-rate, Lighthouse, and AC12 checks recorded in this report. |
| **AC25** — Release as `v2.0.0` | **Pending** | Scheduled for Stage 7 Release (`package.json` currently `1.1.0`; see Alex's non-blocking notes in `05-review.md` to sync `README.md` / `CHANGELOG.md` idle wording during Release). |

---

## 4. Defects

**No blocking defects open.** Earlier Defect `QA-1` (`AC14`) from Round 1 is verified resolved on Rework Round 2 (`fba7325`).

---

## 5. Screenshots Inventory (`docs/factory/WI-4/qa/`)

- **Baseline v1.1.0 (`http://192.168.100.90:4173`)**:
  - `before-desktop-1280-hero.png`, `before-desktop-1280-catch.png`
  - `before-mobile-390-hero.png`, `before-mobile-390-catch.png`
- **v2.0.0 Active 3D (`http://127.0.0.1:4173`, Rework Round 2)**:
  - Desktop `1280×800`: `after-desktop-1280-hero.png`, `after-desktop-1280-midjourney.png`, `after-desktop-1280-catch.png`
  - Tablet `768×1024`: `after-tablet-768-hero.png`, `after-tablet-768-catch.png`
  - Mobile `390×844`: `after-mobile-390-hero.png`, `after-mobile-390-midjourney.png`, `after-mobile-390-catch.png`, `after-mobile-390-drawer.png`
  - Mobile `375×812`: `after-mobile-375-hero.png`, `after-mobile-375-catch.png`
- **v2.0.0 Static Fallback (`prefers-reduced-motion: reduce`, Rework Round 2)**:
  - `after-desktop-1280-fallback.png`, `after-mobile-390-fallback.png`

---

## 6. Stage Tool & Skill Usage Log (QA — Quinn)

- **Skills read**:
  - `.factory/skills/threejs-performance/SKILL.md` — applied `rAF` frame-interval averaging, off-screen loop pause verification (`60.1 fps` idle vs `3.7 fps` active software WebGL), `dpr <= 2` backing-buffer cap check (`780×1688` at `dpr: 3`), and main-thread LCP/render-delay profiling.
  - `.factory/skills/modern-web-guidance/SKILL.md` — cross-checked Core Web Vitals (`LCP < 1,000 ms`, `CLS = 0.00`), form validation/focus, and ARIA accessibility.
- **MCP tools called (`chrome-devtools`)**:
  - `list_pages` / `new_page` / `close_page` / `navigate_page` — audited `http://127.0.0.1:4173` (v2.0.0 Rework Round 2) and cross-checked `http://192.168.100.90:4173` (v1.1.0 baseline).
  - `emulate` — tested `1280×800`, `768×1024`, `390×844` (including `dpr: 3` cap check), `375×812`, and `prefers-reduced-motion: reduce` / `no-preference`.
  - `take_screenshot` — regenerated all 13 `after-*.png` screenshots under `docs/factory/WI-4/qa/`.
  - `evaluate_script` — verified AC12 non-overlap across `0%`/`25%`/`50%`/`75%`/`100%`, `hero-image` `top: 1` inset, `rAF` on-screen/off-screen intervals, `webglcontextlost` recovery, and `prefers-reduced-motion` runtime toggling.
  - `performance_start_trace` / `performance_analyze_insight` (`LCPBreakdown`, `NetworkDependencyTree`, `RenderBlocking`, `ImageDelivery`, `ThirdParties`) — verified cold mobile LCP (`234 ms` and `300 ms`, `IMG.hero-image`), `CLS = 0.00`, and post-`load`/settlement deferral of `coastalScene-BK8T5N0U.js` and `.glb` models.
  - `lighthouse_audit` (`device: "mobile"`, `mode: "navigation"`) — verified Accessibility `100`, Best Practices `100`, SEO `100`.
  - `take_snapshot`, `click`, `fill_form`, `press_key`, `list_console_messages`, `list_network_requests` — verified `<canvas>` exclusion from accessibility tree, mobile drawer open/`Escape` focus restoration, reservation validation + submission, `0` console errors, and `0` failed network requests.
