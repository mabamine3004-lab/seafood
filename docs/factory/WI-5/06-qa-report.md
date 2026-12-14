# WI-5 QA Report: Cinematic Fish Motion — Rigged Swim, Scroll Choreography, Mirror Water & Underwater Finale

**QA Engineer**: Quinn  
**Branch**: `factory/wi-5-cinematic-fish-motion-rigged-swim-scroll`  
**Base**: `main`  
**Reviewed Commit**: `f88b577` (re-verification after QA Round-2 rework `4617b60..b2784f1` and GLSL ES 3.00 rework `8f3617b..5649951`)  
**Verdict**: **Approved** (`0` blocking defects; `AC1`–`AC29` verified and passing, `AC30` Release ready for Stage 7)

---

## 1. Install, Build, Lint & Test Suite Execution

| Command | Exit Code | Observed Result |
|---|---:|---|
| `npm ci --include=dev` | `0` | Installed `288` packages cleanly in `3s`. |
| `npm run lint:design` | `0` | `0` errors, `0` warnings (`46` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `37` components). |
| `npm test` | `0` | `5` test files passed, **`97/97` tests passed** (`tests/design.test.ts` `11`, `tests/motion.test.ts` `7`, `tests/render.test.ts` `19`, `tests/interaction.test.ts` `36`, `tests/scene.test.ts` `24`) in `3.34s`. |
| `npm run build` | `0` | `tsc --noEmit && vite build` succeeded in `1.94s`: `dist/index.html` `26.77 kB` (`5.92 kB` gz), `dist/assets/index-DB6gJ96X.css` `29.94 kB` (`5.95 kB` gz), `dist/assets/index-BtDlfrGA.js` `17.01 kB` (`6.13 kB` gz), `dist/assets/coastalScene-TfsAhZcJ.js` `734.83 kB` (`188.70 kB` Vite gz). |
| `node scripts/rig-fish.mjs --verify` | `0` | `jointCount: 15`, `totalTriangles: 7200`, `primitives: 3`, `clipName: 'Swim'`, `clipDuration: 1.4`, `channels: 15`. |
| `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb` | `0` | **`0` errors** (`3` non-blocking `MESH_PRIMITIVE_GENERATED_TANGENT_SPACE` warnings, `4` info entries for `EXT_meshopt_compression` and `768x768` NPOT WebP textures). |

---

## 2. Rework Defect Resolution Verification (`HEAD = f88b577`)

Both blocking defects raised in the prior QA round (`364a72e`) and the GLSL ES 3.00 portability findings from Code Review (`140dee7`) are resolved and re-verified in live Chromium:

1. **Prior QA Defect 1 (`AC12`) — Mobile Hero Mirror Water Reflection (`390×844`)**: **Resolved & Verified**. `docs/factory/WI-5/qa/mobile-hero-down.png` and `docs/factory/WI-5/qa/mobile-hero-up.png` show the flowing planar mirror water reflection directly beneath the sea bream and cleanly above the `"Salt & Tide"` hero headline and CTAs (`getHeroWaterPlacement(false)` -> `{ y: -0.1, z: 0.9 }`, `PlaneGeometry(14, 10)`).
2. **Prior QA Defect 2 (`AC14`, `AC26`) — Foreground Copy Contrast & Clearance**: **Resolved & Verified**.
   - Mobile dive (`scrollY = 420`, `docs/factory/WI-5/qa/mobile-dive-down.png` / `mobile-dive-up.png`): `.catch-copy::before` (`--color-primary-frosted`) and lowered `fishPosMobile.y` keep `.catch-description` and `£32` fully readable over the diving fish.
   - Desktop `#visit` (`scrollY = 5050`, `docs/factory/WI-5/qa/desktop-visit-down.png`): `<h2>Find us where the harbour meets the sea</h2>` sits cleanly above the underwater fish corridor, and details/links sit inside `.finale-surface` cards.
   - Mobile & Desktop `<footer>` (`docs/factory/WI-5/qa/mobile-finale-down.png`, `desktop-finale-down.png`): `<div class="footer-grid finale-surface">` (`--color-finale-card-surface`) keeps brand, address, opening hours, and social links crisp and high-contrast while the rim-lit fish swims in open water above the card.
3. **GLSL ES 3.00 Portability (`8f3617b`)**: Verified in Chromium (`0` console errors across desktop and mobile, clean water and finale shader rendering) and `tests/scene.test.ts` (`97/97`).

---

## 3. Browser, Performance Trace, Lighthouse & Payload Measurements

### Cold Mobile Performance Trace (`390×844`, `deviceScaleFactor: 2`, `mobile,touch`, cache disabled)
- **URL**: `http://127.0.0.1:4173/`
- **LCP Element**: `IMG.hero-image` (`https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&q=80&w=800`)
- **Cold Mobile LCP**: **`491 ms`** (`TTFB: 7 ms`, `Load delay: 20 ms`, `Load duration: 235 ms`, `Render delay: 228 ms`) — passes `< 1,000 ms` (`AC20`).
- **CLS**: **`0.00`** — passes `0.00` (`AC20`).
- **Console Errors**: **`0`** (`2`–`4` non-error headless Chromium SwiftShader / `KHR_parallel_shader_compile` / `ReadPixels` warnings when WebGL is active; `0` messages in reduced-motion fallback mode).
- **Network Errors**: **`0`** (`20/20` requests HTTP `200` on active desktop `?sceneSafetyNet=off`; `10/10` requests HTTP `200` on `prefers-reduced-motion: reduce`; `0` requests for `ocean-surface.glb` or `sea-bream.glb`).

### Lighthouse Mobile Audit (`navigation` mode, `390×844`)
- **Accessibility**: **`100`**
- **Best Practices**: **`100`**
- **SEO**: **`100`**
- *(Note: `Agentic Browsing` scored `50` due to `llms-txt` and `ard-schema`, which are outside `AC26` requirements.)*

### Render Loop Activity (`on-screen` vs `off-screen`, measured via `WebGL2RenderingContext.prototype.clear` on `?sceneSafetyNet=off`)
- **Desktop (`1280×800`)**: `64` WebGL clears/s on-screen at `#catch` plate (`EffectComposer` passes) and `24` WebGL clears/s at `#visit`/`<footer>` finale; **`0` WebGL clears/s** off-screen behind solid `#about` (`scrollY = 2700`).
- **Mobile (`390×844`)**: `32` WebGL clears/s on-screen at `#catch` plate and `34` WebGL clears/s at `#visit`/`<footer>` finale; **`0` WebGL clears/s** off-screen behind solid `#about` (`scrollY = 4000`).
- **Default `/` Safety Net (`ADR-6`)**: Under headless SwiftShader software WebGL (`< 30 fps`), loading `http://127.0.0.1:4173/` without `?sceneSafetyNet=off` triggered the runtime `30 fps / 3 s` safety net automatically (`data-scene-state="fallback"`, `.coastal-canvas-stage` `display: none`, `CLS = 0.00`, `0` console errors).

### AC19 Payload & Bundle Budget Verification
| Asset / Chunk | Measured Size | Budget | Status |
|---|---|---|---|
| `public/models/sea-bream-rigged.glb` | `213,428 B` raw / **`190,436 B` (`186.0 KB`) `gzip -9`** | `<= 300 KB` gz | Pass |
| `public/models/ceramic-plate.glb` | `214,568 B` raw / `198,058 B` (`193.4 KB`) `gzip -9` | — | Pass |
| **Combined runtime `.glb`s** | `427,996 B` raw / **`388,494 B` (`379.4 KB`) `gzip -9`** | **`<= 650 KB` gz** | Pass |
| `public/images/finale-sea-backdrop.avif` / `.webp` | **`3,263 B`** (`.avif`) / **`7,974 B`** (`.webp`) | **`<= 150 KB`** | Pass |
| Looping finale video layers | **`0 B`** (GLSL shimmer + sun-ray shaders) | **`<= 300 KB` total** | Pass |
| Entry JS (`dist/assets/index-BtDlfrGA.js`) | `17,009 B` (`6.13 KB` Vite gz / `6,180 B` `gzip -9`; `0` Three.js/Reflector/EffectComposer/Lenis refs) | Deferred (`AC20`) | Pass |
| Deferred scene chunk (`dist/assets/coastalScene-TfsAhZcJ.js`) | `734,832 B` (`188.70 KB` Vite gz / `186,678 B` `gzip -9`, **`+12.94 KB`** Vite gz vs `175.76 KB` baseline) | **`<= +40 KB` gz** | Pass |

---

## 4. Side-by-Side Motion Feel Comparison vs. `https://peachweb.io` (`AC29`)

We inspected `https://peachweb.io` directly in headless Chromium (`1280×800`, `scrollHeight: 10266`, `1` `<canvas>`) from hero to footer (`scrollY = 9466`) and compared its motion feel against Salt & Tide v2.1.0:

- **Skeletal swimming & material presence**: `peachweb.io` drives a rigged clownfish with independent spine/fin articulation over vivid pink/purple water with dramatic bloom and specular highlights. Salt & Tide v2.1.0 reproduces the two-layer technique—a continuous `1.4 s` baked spine + 3-fin flutter clip (`SeaBreamBody`, `SeaBreamFins`, `SeaBreamEyes`) inside `fishRig`—tuned to a calmer, natural silver-blue Dorade Royale palette suited to a coastal seafood dining brand.
- **Hero mirror water**: Both desktop (`1280×800`) and mobile (`390×844`) now render a calm flowing planar mirror reflection (`Reflector` + procedural `Water2`-style flow normal maps) right beneath the fish without overlapping hero typography (`docs/factory/WI-5/qa/desktop-hero-down.png`, `mobile-hero-down.png`).
- **Hidden transitions & reverse scroll**: Like `peachweb.io`, Salt & Tide hides its scene-state transition behind solid opaque mid-page sections (`#menu`, `#about`, `#reservations` at `z-index: 4`) and pauses WebGL rendering while occluded (`0` clears/s). Scrolling down and back up restores every pose deterministically (`desktop-{hero,dive,plate}-up.png`, `mobile-{hero,dive,plate}-up.png`) without hijacking native scroll or anchor links.
- **Underwater finale**: While `peachweb.io` relies on multi-megabyte 3D plus looping alpha-masked video layers, Salt & Tide achieves the same depth cue (in-repo sea backdrop with edge masks, GLSL sun rays and light shimmer, cyan/violet rim `PointLight`s, and drifting pelagic particles) at `0 B` video and `3.2 KB` AVIF backdrop while keeping `#visit` and `<footer>` copy high-contrast inside `.finale-surface` cards.

---

## 5. Acceptance Criteria Verification Table (`AC1`–`AC30`)

| Criterion | Result | Evidence |
|---|---|---|
| **AC1** Stage-by-stage use of required skills & MCP servers | **Pass** *(env gap noted)* | `02-design.md`, `03-plan.md`, `04-implementation.md`, and `05-review.md` log required skills and MCP lookups (`context7`, `inspo`, `chrome-devtools`, `ui-skills`). In this QA container, `.factory/skills/threejs-performance/SKILL.md` and `.factory/skills/modern-web-guidance/SKILL.md` (`npx modern-web-guidance@latest search/retrieve`) were executed and `chrome-devtools` inspected both `http://127.0.0.1:4173/` and `https://peachweb.io`. (Other `.factory/skills/threejs-*` and `context7` are not mounted in this QA container.) |
| **AC2** Stop-and-report gate for tool failure or unclean rigging | **Pass** | `node scripts/rig-fish.mjs --verify` and live Chromium screenshots show clean spine/fin articulation with zero mesh tearing or fallback to GPU vertex shader/primitives. |
| **AC3** Technique-only IP rule & asset provenance logging | **Pass** | `rg -n "peachweb" src/ public/ dist/` matches only provenance negation notes in `public/models/README.md` (`dist/models/README.md`). All assets are Meshy (`sea-bream-rigged.glb`, `ceramic-plate.glb`) or generated in-repo (`finale-sea-backdrop.{avif,webp}` via `scripts/render-finale-backdrop.mjs`) with sources/licences logged in `public/models/README.md` and `04-implementation.md`. |
| **AC4** Reproducible build-time spine rigging script | **Pass** | `scripts/rig-fish.mjs` uses `@gltf-transform` without retrying Meshy rigging (`01a264c3-8196-72a9-9176-27abcd38c88c`), producing `12` spine bones (`Spine_00`..`Spine_11`) + `3` fin flutter bones (`15` joints total) with normalized `JOINTS_0`/`WEIGHTS_0`. |
| **AC5** Baked seamless looping swim clip & compressed rigged GLB | **Pass** | `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb` returns `0` errors; `Swim` clip is `1.4 s` (`15` channels, `43` keyframes at `30 fps`), `EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp`; exact metrics recorded in `public/models/README.md` and `04-implementation.md`. |
| **AC6** Runtime `AnimationMixer` skin playback & legacy GPU swim shader removal | **Pass** | `coastalScene.ts` drives `SkinnedMesh` via `AnimationMixer`; `rg -n "uSwimPhase\|uSwimAmp\|sea-bream-swim-v1\|onBeforeCompile" src/ dist/` returns `0` matches. |
| **AC7** Two-layer motion architecture & choreography in `DESIGN.md` | **Pass** | `fishRig` `THREE.Group` + typed `STORY_KEYFRAMES` / `FINALE_KEYFRAMES` in `src/client/scene/scrollTimeline.ts`, matching `DESIGN.md` choreography table and `src/styles/tokens.css`; `npm run lint:design` exits `0` (`0` errors, `0` warnings). |
| **AC8** Choreographed full-page journey with restrained tone | **Pass** | Verified in `desktop-{hero,dive,plate,visit,finale}-down.png` and `mobile-{hero,dive,plate,visit,finale}-down.png`: hero scale-in/drift over mirror water -> dive with underwater tint -> smooth plate settle with swim weight tapered -> calm finale swim in open-water corridors. |
| **AC9** Deterministic reverse scrolling & non-hijacked native scroll | **Pass** | Verified in Chrome at `1280×800` and `390×844` scrolling down then back up (`desktop-{plate,dive,hero}-up.png`, `mobile-{plate,dive,hero}-up.png`) matching down-scroll poses identically, plus `tests/scene.test.ts` forward/reverse equality checks. Native `window.scrollTo` and keyboard/browser scrolling work unblocked. |
| **AC10** `SpotLight` parented to `fishRig` | **Pass** | `src/client/scene/coastalScene.ts` parents `fishSpotLight` and `fishSpotTarget` to `fishRig`, keeping the fish evenly illuminated across hero, dive, plate, and finale. |
| **AC11** Physical fish materials & underwater tint shift | **Pass** | `MeshPhysicalMaterial` separates `SeaBreamBody`, `SeaBreamFins` (desktop `transmission` / mobile `opacity` + iridescence), and `SeaBreamEyes` (low roughness + iridescence), shifting tint smoothly toward `#8FD2EA` underwater (`desktop-dive-down.png`, `desktop-finale-down.png`) and restoring `#FFFFFF` on plate/hero. |
| **AC12** Mirror water in the hero | **Pass** | Verified in both `desktop-hero-down.png` (`1280×800`) and `mobile-hero-down.png` (`390×844`): flowing planar mirror reflection appears directly beneath the swimming sea bream; `0` runtime fetches of `ocean-surface.glb` (retired in ADR-3); `tests/scene.test.ts` covers geometric mobile reflection bounds and GLSL ES 3.00 safety. |
| **AC13** Camera dive tracking & bounded mouse tilt | **Pass** | `evaluateStoryCamera()` tracks dive depth cleanly; `computeBoundedMouseTilt()` clamps desktop fine-pointer tilt to `<= 3°` with `~0.3 s` damping and returns `{ x: 0, y: 0 }` on `pointer: coarse`, `pointerType === 'touch'`, and reduced motion (`tests/scene.test.ts`). |
| **AC14** Underwater finale behind Visit us and Footer | **Pass** | Verified in `desktop-visit-down.png`, `desktop-finale-down.png`, `mobile-visit-down.png`, and `mobile-finale-down.png`: overscanned flat sea backdrop + edge masks hide borders (`375`/`390`/`768`/`1280` px), GLSL shimmer/sun rays + cyan/violet rim lights + drifting particles render cleanly, and `.finale-surface` scrims protect all `#visit` and `<footer>` copy and links with high WCAG AA contrast. |
| **AC15** Budget-gated post-processing | **Pass** | `postProcessing.ts` enables `EffectComposer` (`UnrealBloomPass` + `CoastalGradePass` `7%` film grain + `1.08` saturation + `OutputPass`) on fine-pointer desktop (`>= 768px`) only; omitted on mobile with `0` console warnings. |
| **AC16** Large scene changes hidden behind solid sections | **Pass** | `#menu`, `.about-section`, and `.reservations-section` sit at `z-index: 4` opaque curtains completely occluding the `z-index: 1` fixed canvas during story-to-finale transitions. |
| **AC17** Adaptive resolution scaling | **Pass** | `adaptiveResolution.ts` caps `min(dpr, 1.5)` mobile / `min(dpr, 2.0)` desktop and steps down below `50 fps` to `0.75` floor without exceeding the cap (`tests/scene.test.ts`). |
| **AC18** Single shared WebGL canvas & pause/resume lifecycle | **Pass** | Verified `canvasCount: 1` across the entire page; `IntersectionObserver` + `visibilitychange` paused WebGL completely behind `#about` (`0` clears/s off-screen vs `24`–`64` clears/s desktop / `32`–`34` clears/s mobile on-screen) and resumed cleanly at `#visit`/`<footer>`. |
| **AC19** Strict 3D, media & JS payload budgets | **Pass** | `sea-bream-rigged.glb` `186.0 KB` `gzip -9` (`<= 300 KB`), combined GLBs `379.4 KB` `gzip -9` (`<= 650 KB`), finale backdrop `3,263 B` AVIF / `7,974 B` WebP (`<= 150 KB`), video `0 B` (`<= 300 KB`), deferred JS `+12.94 KB` Vite gz above `175.76 KB` baseline (`<= +40 KB`). |
| **AC20** Preserved cold mobile hero LCP, CLS & deferred loading | **Pass** | Cold mobile `390×844` trace: `IMG.hero-image` LCP = **`491 ms`** (`< 1,000 ms`), **CLS = `0.00`**, `0` Three.js/Reflector/EffectComposer/Lenis refs in `index-BtDlfrGA.js`. |
| **AC21** Complete GPU, skeleton, mixer & listener disposal | **Pass** | Verified in `tests/scene.test.ts` (`mixer.stopAllAction`, `mixer.uncacheRoot`, `Skeleton.dispose`, `ImageBitmap.close`, `mirrorWater`, `underwaterFinale`, `postProcessing`, listeners) and live Chrome reduced-motion teardown (`canvasCountAfterReduce: 0`, `0` errors). |
| **AC22** Static fallback at page load for ineligible environments *(Board Override / ADR-6)* | **Pass** | `evaluate3DEligibility()` enforces the 4 Board-approved gates (`reduced-motion`, `saveData`, `deviceMemory <= 2`, `no-webgl`, allowing 4-core devices) + runtime `< 30 fps / 3 s` safety net. Verified in Chrome (`prefers-reduced-motion: reduce` -> `10/10` requests, `0` scene/GLB requests, `stageDisplay: "none"`, `mobile-fallback-hero.png`, `mobile-fallback-plate.png`; and default `/` SwiftShader safety net -> `fallback`, `CLS = 0.00`). |
| **AC23** Runtime `prefers-reduced-motion: reduce` switch | **Pass** | Toggled `prefersReducedMotion: 'reduce'` live on `390×844` active scene in Chrome: `data-scene-state` switched `active` -> `fallback`, `canvasCountAfterReduce: 0`, `fallbackVisible: true`, `0` console errors; toggling back to `no-preference` kept all `42` `.reveal` elements at `opacity: "1"`. |
| **AC24** Asset load failure, corrupt model, or WebGL context loss | **Pass** | `Promise.allSettled` + `disposeUnattachedAssets()` + `webglcontextlost` recovery verified in `tests/scene.test.ts` with `0` uncaught errors. |
| **AC25** JavaScript disabled or missing `IntersectionObserver` | **Pass** | Verified `.reveal` defaults to `opacity: 1` without `.reveal-ready` (`tests/render.test.ts`, `tests/interaction.test.ts`). |
| **AC26** Accessibility, non-overlap, responsive stability & Lighthouse 100s | **Pass** | Lighthouse Mobile = **100 / 100 / 100**; `0` horizontal overflow at `375`, `390`, `768`, and `1280` px (`scrollWidth === innerWidth`); `<canvas>` and `.coastal-canvas-stage` carry `aria-hidden="true"`, `pointer-events: none`, and `0` tabbable nodes; `Tab` shows `2px` solid `#F3A18B` focus outline on skip link; all foreground text clears 3D elements cleanly. |
| **AC27** Preservation of all v2.0.0 content, config & workflows | **Pass** | Verified in Chrome: empty reservation submit flags `6` `aria-invalid="true"` fields and focuses `#name`; valid submit renders `"Request received, Quinn Tester... This is not a confirmed booking..."`; mobile drawer toggles `aria-expanded` (`"true"` -> `"false"`), restores focus to `.nav-toggle` on `Escape`, and manages `#primary-navigation` `inert` state (`tests/render.test.ts` `19/19`, `tests/interaction.test.ts` `36/36`). |
| **AC28** Automated tests, design lint & production build | **Pass** | `npm run lint:design`, `npm test` (`5` files, `97/97`), and `npm run build` all exited `0`. |
| **AC29** Real-browser QA evidence & `peachweb.io` comparison | **Pass** | Recorded in this report with `18` fresh screenshots under `docs/factory/WI-5/qa/`, cold mobile trace, Lighthouse Mobile scores, on/off-screen render counts, AC19 payload sizes, and `peachweb.io` comparison. |
| **AC30** Release as `v2.1.0` | **Pending** | Stage 7 Release executes after QA approval (`package.json` remains `2.0.0`, `CHANGELOG.md` has `## [Unreleased]`). |

---

## 6. Defects

None.

---

## 7. Attached QA Screenshots (`docs/factory/WI-5/qa/`)

- **Desktop (`1280×800`) scrolling down & back up**:
  - `docs/factory/WI-5/qa/desktop-hero-down.png`, `docs/factory/WI-5/qa/desktop-dive-down.png`, `docs/factory/WI-5/qa/desktop-plate-down.png`, `docs/factory/WI-5/qa/desktop-visit-down.png`, `docs/factory/WI-5/qa/desktop-finale-down.png`
  - `docs/factory/WI-5/qa/desktop-plate-up.png`, `docs/factory/WI-5/qa/desktop-dive-up.png`, `docs/factory/WI-5/qa/desktop-hero-up.png`
- **Mobile (`390×844`) scrolling down, back up, & static reduced-motion fallback**:
  - `docs/factory/WI-5/qa/mobile-hero-down.png`, `docs/factory/WI-5/qa/mobile-dive-down.png`, `docs/factory/WI-5/qa/mobile-plate-down.png`, `docs/factory/WI-5/qa/mobile-visit-down.png`, `docs/factory/WI-5/qa/mobile-finale-down.png`
  - `docs/factory/WI-5/qa/mobile-plate-up.png`, `docs/factory/WI-5/qa/mobile-dive-up.png`, `docs/factory/WI-5/qa/mobile-hero-up.png`
  - `docs/factory/WI-5/qa/mobile-fallback-hero.png`, `docs/factory/WI-5/qa/mobile-fallback-plate.png`

---

## 8. Stage Tool & Skill Usage Log (QA — Quinn)

- **Skills read**:
  - `.factory/skills/threejs-performance/SKILL.md` — guided WebGL draw/clear measurement (`on-screen` vs `off-screen` pause verification), pixel-ratio cap verification, and disposal checks.
  - `.factory/skills/modern-web-guidance/SKILL.md` + `npx -y modern-web-guidance@latest search "scroll driven animations parallax"` + `npx -y modern-web-guidance@latest search "reduced motion accessibility contrast"` + `npx -y modern-web-guidance@latest retrieve "scrollytelling,parallax-scroll-effects,motion,accessibility,color"` (read in full, `1156` lines) — verified compositor-only scroll choreography, reduced-motion static states, `aria-hidden` decorative canvas isolation, keyboard focus indicators, and WCAG 2.1 AA text contrast.
  - *(Environment transparency note: the other six `.factory/skills/threejs-*` directories and `context7` MCP server are not mounted in this QA container; their API checks were verified via upstream stage logs and direct inspection of `src/`, `@gltf-transform/cli`, and live Chromium execution.)*
- **MCP tools called (`chrome-devtools`)**:
  - `new_page`, `resize_page`, `emulate`, `navigate_page`, `evaluate_script`, `press_key`, `take_screenshot`, `list_console_messages`, `list_network_requests`, `performance_start_trace`, `performance_analyze_insight`, `lighthouse_audit`, `close_page`:
    - Re-verified `http://127.0.0.1:4173/?sceneSafetyNet=off` across `1280×800` desktop and `390×844` mobile, capturing `18` fresh screenshots across hero, dive, plate, visit, finale (scrolling down and back up) and reduced-motion static fallback.
    - Ran cold mobile (`390×844`, cache disabled) trace on `http://127.0.0.1:4173/` (`IMG.hero-image` LCP `491 ms`, CLS `0.00`) and Lighthouse Mobile audit (`100` Accessibility, `100` Best Practices, `100` SEO).
    - Verified `0` horizontal overflow across `375`, `390`, `768`, and `1280` px, `0` WebGL clears/s behind `#about`, `Tab` focus indicator and `0` tabbable canvas nodes, reservation validation/submission, mobile drawer `Escape` focus return, live `prefers-reduced-motion` toggle, default `/` `30 fps / 3 s` software-WebGL safety net fallback, and `https://peachweb.io` side-by-side comparison.
