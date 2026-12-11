# WI-5 QA Report: Cinematic Fish Motion — Rigged Swim, Scroll Choreography, Mirror Water & Underwater Finale

**QA Engineer**: Quinn  
**Branch**: `factory/wi-5-cinematic-fish-motion-rigged-swim-scroll`  
**Base**: `main`  
**Reviewed Commit**: `364a72e`  
**Verdict**: **Changes Requested** (`2` blocking defects found in real-browser mobile/desktop inspection: `AC12` mobile hero mirror reflection off-plane, and `AC14`/`AC26` foreground copy contrast/overlap over bright unscrimmed 3D fish)

---

## 1. Install, Build, Lint & Test Suite Execution

| Command | Exit Code | Observed Result |
|---|---:|---|
| `npm ci --include=dev` | `0` | Installed `288` packages cleanly in `3s`. |
| `npm run lint:design` | `0` | `0` errors, `0` warnings (`46` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `37` components). |
| `npm test` | `0` | `5` test files passed, **`95/95` tests passed** (`tests/design.test.ts` `11`, `tests/motion.test.ts` `7`, `tests/render.test.ts` `19`, `tests/interaction.test.ts` `36`, `tests/scene.test.ts` `22`) in `3.03s`. |
| `npm run build` | `0` | `tsc --noEmit && vite build` succeeded in `1.64s`: `dist/index.html` `26.68 kB` (`5.92 kB` gz), `dist/assets/index-DuxcY3Kc.css` `29.61 kB` (`5.90 kB` gz), `dist/assets/index-CQvWNjO0.js` `17.01 kB` (`6.13 kB` gz), `dist/assets/coastalScene-CoGTpJcH.js` `734.61 kB` (`188.63 kB` Vite gz / `187,260 B` `gzip -c` / `186,610 B` `gzip -9`). |
| `node scripts/rig-fish.mjs --verify` | `0` | `jointCount: 15`, `totalTriangles: 7200`, `primitives: 3`, `clipName: 'Swim'`, `clipDuration: 1.4`, `channels: 15`. |
| `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb` | `0` | **`0` errors** (`3` non-blocking `MESH_PRIMITIVE_GENERATED_TANGENT_SPACE` info/warnings). |
| `npx @gltf-transform/cli inspect public/models/sea-bream-rigged.glb` | `0` | `SeaBreamBody`, `SeaBreamFins`, `SeaBreamEyes` primitives sharing `768x768` WebP PBR textures (`87.13 KB`, `9.58 KB`, `15.91 KB`), `Swim` clip `15` channels / `645` keyframes (`5.33 KB`), `EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp`. |

---

## 2. Browser, Performance Trace, Lighthouse & Payload Measurements

### Cold Mobile Performance Trace (`390×844`, `deviceScaleFactor: 2`, `mobile,touch`, cache disabled)
- **LCP Element**: `IMG.hero-image` (`https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&q=80&w=800`)
- **Cold Mobile LCP**: **`274 ms`** (`TTFB: 5 ms`, `Load delay: 22 ms`, `Load duration: 38 ms`, `Render delay: 209 ms`) — passes `< 1,000 ms` (`AC20`).
- **CLS**: **`0.00`** — passes `0.00` (`AC20`).
- **Console Errors**: **`0`** (`2` non-error headless Chromium SwiftShader / `KHR_parallel_shader_compile` warnings).
- **Network Errors**: **`0`** (`26/26` requests HTTP `200`, `0` requests for `ocean-surface.glb` or `sea-bream.glb`).

### Lighthouse Mobile Audit (`navigation` mode, `390×844`)
- **Accessibility**: **`100`**
- **Best Practices**: **`100`**
- **SEO**: **`100`**
- *(Note: `Agentic Browsing` scored `50` due to `llms-txt` and `ard-schema`, which are outside `AC26` requirements.)*

### Render Loop Activity (`on-screen` vs `off-screen`, measured via `WebGL2RenderingContext.prototype.clear` on `?sceneSafetyNet=off`)
- **Desktop (`1280×800`)**: `28` WebGL clears/s on-screen at `#catch` plate and `28` WebGL clears/s at `#visit`/`<footer>` finale; **`0` WebGL clears/s** off-screen behind solid `#about` (`scrollY = 2700`).
- **Mobile (`390×844`)**: `34` WebGL clears/s on-screen at `#catch` plate and `36` WebGL clears/s at `#visit`/`<footer>` finale; **`0` WebGL clears/s** off-screen behind solid `#menu`/`#about` (`scrollY = 4000`).
- **Default `/` Safety Net Verification (`ADR-6`)**: Under headless SwiftShader software WebGL (`< 30 fps`), loading `http://127.0.0.1:4173/` without `?sceneSafetyNet=off` triggered the runtime `30 fps / 3 s` safety net automatically, transitioning cleanly to `data-scene-state="fallback"`, removing `<canvas>` (`canvasCount: 0`), and preserving `CLS = 0.00` and `0` console errors.

### AC19 Payload & Bundle Budget Verification
| Asset / Chunk | Measured Size | Budget | Status |
|---|---|---|---|
| `public/models/sea-bream-rigged.glb` | `213,428 B` raw / **`190,474 B` (`186.0 KB`) gz** | `<= 300 KB` gz | Pass |
| `public/models/ceramic-plate.glb` | `214,568 B` raw / `198,057 B` (`193.4 KB`) gz | — | Pass |
| **Combined runtime `.glb`s** | `427,996 B` raw / **`388,531 B` (`379.4 KB`) gz** | **`<= 650 KB` gz** | Pass |
| `public/images/finale-sea-backdrop.avif` / `.webp` | **`3,263 B`** (`.avif`) / **`7,974 B`** (`.webp`) | **`<= 150 KB`** | Pass |
| Looping finale video layers | **`0 B`** (GLSL shimmer + sun-ray shaders) | **`<= 300 KB` total** | Pass |
| Entry JS (`dist/assets/index-CQvWNjO0.js`) | `17.01 kB` (`6.13 kB` gz; `0` sync Three.js/decoder/post refs) | Deferred (`AC20`) | Pass |
| Deferred scene chunk (`dist/assets/coastalScene-CoGTpJcH.js`) | `734.61 kB` (`188.63 kB` Vite gz / `186,610 B` `gzip -9`, **`+12.87 KB`** vs `175.76 KB` baseline) | **`<= +40 KB` gz** | Pass |

---

## 3. Side-by-Side Motion Feel Comparison vs. `https://peachweb.io` (`AC29`)

We inspected `https://peachweb.io` directly in headless Chromium (`1280×800`, `scrollHeight: 10066px`, single full-viewport `<canvas>`) at hero (`y = 0`), mid-scroll (`y = 4530`), and footer underwater finale (`y = 9266`), and compared its motion feel against Salt & Tide v2.1.0:

- **Skeletal swimming & material presence**: `peachweb.io` uses a dense rigged clownfish whose fins and spine articulate independently above vibrant pink/purple water with dramatic bloom (`intensity 0.2`) and strong iridescent/transmissive highlights. Salt & Tide v2.1.0 captures the same natural two-layer separation—continuous `1.4 s` baked spine + pectoral/dorsal fin flutter underneath `fishRig`—while keeping a restrained coastal palette (`#071724`, `#0E4A5C`, silver-blue Dorade Royale) appropriate for a fine seafood dining site rather than a tech demo.
- **Hero mirror water**: On desktop (`1280×800`), Salt & Tide's planar `Reflector` + procedural `Water2`-style flow ripples mirror the sea bream convincingly just beneath its belly (`docs/factory/WI-5/qa/desktop-hero-down.png`), achieving a calmer, editorial equivalent of `peachweb.io`'s mirror horizon without multi-megabyte assets. **However, on mobile (`390×844`, `docs/factory/WI-5/qa/mobile-hero-down.png`), the mirror water reflection is missing from view** (Defect #1 below).
- **Hidden transitions & pacing**: Both sites hide major scene-state transitions behind opaque mid-page sections (`peachweb.io` uses dark solid blocks; Salt & Tide uses `#menu`, `#about`, `#reservations` at `z-index: 4`) and pause GPU work when occluded. Salt & Tide's `MathUtils.damp` tracking reverses deterministically when scrolling back up without fighting native browser scroll or anchor navigation.
- **Underwater finale**: `peachweb.io`'s finale uses volumetric light shafts, cyan/violet rim lighting, and suspended particles behind sparse bottom-aligned footer links. Salt & Tide achieves a light-weight `0 KB`-video equivalent with GLSL sun rays, shimmer, rim `PointLight`s, and particles behind `#visit` and `<footer>` (`docs/factory/WI-5/qa/desktop-finale-down.png`), **except** un-scrimmed footer/heading/mobile-dive text currently crosses over the bright lit fish flank (Defect #2 below).

---

## 4. Acceptance Criteria Verification Table (`AC1`–`AC30`)

| Criterion | Result | Evidence |
|---|---|---|
| **AC1** Stage-by-stage use of required skills & MCP servers | **Pass** *(env gap noted)* | `02-design.md`, `03-plan.md`, `04-implementation.md`, and `05-review.md` record skill/MCP usage logs (`context7`, `inspo`, `chrome-devtools`, `ui-skills`). In this QA container, `.factory/skills/threejs-performance/SKILL.md` and `.factory/skills/modern-web-guidance/SKILL.md` (with `npx modern-web-guidance@latest search/retrieve`) were executed and `chrome-devtools` inspected both `peachweb.io` and `http://127.0.0.1:4173/`. (Other `.factory/skills/threejs-*` and `context7` are not mounted in the QA container.) |
| **AC2** Stop-and-report gate for tool failure or unclean rigging | **Pass** | `node scripts/rig-fish.mjs --verify` and Chromium inspection show clean skeletal deformation with zero mesh tearing or fallback to GPU shader/primitives. |
| **AC3** Technique-only IP rule & asset provenance logging | **Pass** | `rg -n "peachweb" src/ public/ dist/` matches only provenance negation notes in `public/models/README.md` (`dist/models/README.md`). All assets are Meshy (`sea-bream-rigged.glb`, `ceramic-plate.glb`) or in-repo generated (`finale-sea-backdrop.{avif,webp}` via `scripts/render-finale-backdrop.mjs`) with licences recorded in `public/models/README.md` and `04-implementation.md`. |
| **AC4** Reproducible build-time spine rigging script | **Pass** | `scripts/rig-fish.mjs` uses `@gltf-transform` without retrying Meshy rigging (`01a264c3-8196-72a9-9176-27abcd38c88c`), producing `12` spine bones (`Spine_00`..`Spine_11`) + `3` fin flutter bones (`15` joints total) with normalized `JOINTS_0`/`WEIGHTS_0`. |
| **AC5** Baked seamless looping swim clip & compressed rigged GLB | **Pass** | `npx @gltf-transform/cli validate` returns `0` errors; `Swim` clip is `1.4 s` (`43` keys at `30 fps`, `15` channels), `EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp`; exact stats recorded in `public/models/README.md` and `04-implementation.md`. |
| **AC6** Runtime `AnimationMixer` skin playback & legacy GPU swim shader removal | **Pass** | `coastalScene.ts` drives `SkinnedMesh` via `AnimationMixer`; `rg -n "uSwimPhase\|uSwimAmp\|sea-bream-swim-v1" src/ public/ dist/` returns `0` matches. |
| **AC7** Two-layer motion architecture & choreography in `DESIGN.md` | **Pass** | `fishRig` `THREE.Group` + typed `STORY_KEYFRAMES` / `FINALE_KEYFRAMES` in `src/client/scene/scrollTimeline.ts`, matching `DESIGN.md` choreography table and `tokens.css`; `npm run lint:design` exits `0` (`0` errors, `0` warnings). |
| **AC8** Choreographed full-page journey with restrained tone | **Pass** | Verified in `docs/factory/WI-5/qa/desktop-{hero,dive-mid,dive,plate,visit,finale}-down.png` and `tests/scene.test.ts`: hero scale-in/drift -> dive with underwater tint -> smooth plate landing with swim weight tapered to `0` -> calm finale swim. |
| **AC9** Deterministic reverse scrolling & non-hijacked native scroll | **Pass** | Verified in Chrome at `1280×800` and `390×844` scrolling down then back up (`desktop-{plate,dive,hero}-up.png`, `mobile-{plate,dive,hero}-up.png`) matching down-scroll poses identically, plus `tests/scene.test.ts` forward/reverse equality checks. Native `window.scrollTo` and browser scrolling work unblocked. |
| **AC10** `SpotLight` parented to `fishRig` | **Pass** | `src/client/scene/coastalScene.ts:667-680` parents `fishSpotLight` and `fishSpotTarget` to `fishRig`, keeping the fish evenly lit across hero, dive, plate, and finale. |
| **AC11** Physical fish materials & underwater tint shift | **Pass** | `upgradeFishMaterial()` (`coastalScene.ts:512-562`) uses `MeshPhysicalMaterial` (`SeaBreamBody` clearcoat/iridescence, `SeaBreamFins` desktop `transmission: 0.88` / mobile `opacity: 0.86` + iridescence `0.66`, `SeaBreamEyes` roughness `0.15`), and lerps body/fin tint toward `#8FD2EA` underwater (`desktop-dive-mid.png`, `desktop-visit-down.png`), restoring `#FFFFFF` on plate/hero. |
| **AC12** Mirror water in the hero | **Fail** | Desktop `1280×800` reflects the sea bream cleanly (`desktop-hero-down.png`) with `0` fetches of `ocean-surface.glb` (ADR-3 in `02-design.md`). **Blocking Defect #1**: On mobile `390×844` (`mobile-hero-down.png`, `mobile-hero-up.png`), **no mirror water reflection is visible** beneath the fish because `waterY = 0.08` vs `fishPosMobile.y = 0.52` and `cameraY = 0.15` projects the fish reflection to `z = +5.387`, outside `PlaneGeometry(14, 9)` (`z ∈ [-4.5, +4.5]`) and zeroed by `edgeY`. |
| **AC13** Camera dive tracking & bounded mouse tilt | **Pass** | `evaluateStoryCamera()` tracks dive depth cleanly; `computeBoundedMouseTilt()` clamps desktop fine-pointer tilt to `<= 3°` with `~0.3 s` damping (`damping = 10`) and returns `{ x: 0, y: 0 }` on `pointer: coarse`, `pointerType === 'touch'`, and reduced motion (`tests/scene.test.ts`). |
| **AC14** Underwater finale behind Visit us and Footer | **Fail** | Flat backdrop overscan + edge masks hide borders (`desktop-finale-down.png`, `mobile-visit-down.png`), GLSL shimmer/sun rays + cyan/violet rim lights + particles render cleanly, and `#visit` details/links sit on `.finale-surface`. **Blocking Defect #2**: On mobile `390×844` (`mobile-finale-down.png`), `<footer>` has no `.finale-surface` scrim behind `.footer-brand` (`"Salt & Tide"`) and `.footer-address` (`"14 Harbour Lane / Seabrook, Cornwall TR11 2QA"`), placing white/muted text directly over the bright lit fish flank (`< 2:1` local contrast). On desktop `1280×800` (`desktop-visit-down.png`), `#visit` `<h2>` (`"meets the"`) also crosses directly over the bright unscrimmed fish dorsal flank. |
| **AC15** Budget-gated post-processing | **Pass** | `postProcessing.ts` enables `EffectComposer` (`UnrealBloomPass` + `CoastalGradePass` `7%` film grain + `1.08` saturation + `OutputPass`) on desktop (`>= 768px && pointer: fine`) only; omitted on mobile with `0` console warnings. |
| **AC16** Large scene changes hidden behind solid sections | **Pass** | `#menu`, `.about-section`, and `.reservations-section` sit at `z-index: 4` opaque surfaces completely occluding the `z-index: 1` fixed canvas during story-to-finale transitions. |
| **AC17** Adaptive resolution scaling | **Pass** | `adaptiveResolution.ts` caps `min(dpr, 1.5)` mobile / `min(dpr, 2.0)` desktop and steps down below `50 fps` to `0.75` floor without exceeding the cap (`tests/scene.test.ts`). |
| **AC18** Single shared WebGL canvas & pause/resume lifecycle | **Pass** | Verified `canvasCount: 1` across the entire page; `IntersectionObserver` + `visibilitychange` paused WebGL completely behind `#menu`/`#about` (`0` clears/s off-screen vs `28`–`36` clears/s on-screen) and resumed smoothly at `#visit`/`<footer>`. |
| **AC19** Strict 3D, media & JS payload budgets | **Pass** | `sea-bream-rigged.glb` `186.0 KB` gz (`<= 300 KB`), combined GLBs `379.4 KB` gz (`<= 650 KB`), finale backdrop `3,263 B` AVIF / `7,974 B` WebP (`<= 150 KB`), video `0 B` (`<= 300 KB`), extra JS `+12.87 KB` gz (`<= +40 KB`). |
| **AC20** Preserved cold mobile hero LCP, CLS & deferred loading | **Pass** | Cold mobile `390×844` Chrome trace: `IMG.hero-image` LCP = **`274 ms`** (`< 1,000 ms`), **CLS = `0.00`**, `0` Three.js/decoder/post/Lenis refs in `index-CQvWNjO0.js`. |
| **AC21** Complete GPU, skeleton, mixer & listener disposal | **Pass** | Verified in `tests/scene.test.ts` (`mixer.stopAllAction`, `mixer.uncacheRoot`, `Skeleton.dispose`, `ImageBitmap.close`, `mirrorWater`, `underwaterFinale`, `postProcessing`, listeners) and live browser reduced-motion teardown (`canvasesBefore: 1` -> `canvasesAfter: 0`, `0` errors). |
| **AC22** Static fallback at page load for ineligible environments *(Board Override / ADR-6)* | **Pass** | `evaluate3DEligibility()` applies the 4 Board-approved gates (`reduced-motion`, `saveData`, `deviceMemory <= 2`, `no-webgl`, allowing 4-core devices) + runtime `< 30 fps / 3 s` safety net. Verified in Chrome (`prefers-reduced-motion: reduce` -> `0` scene/GLB requests, `mobile-fallback-hero.png`, `mobile-fallback-plate.png`, and default `/` software-WebGL safety net -> `fallback`, `CLS = 0.00`). |
| **AC23** Runtime `prefers-reduced-motion: reduce` switch | **Pass** | Toggled `prefersReducedMotion: 'reduce'` live on `390×844` active scene in Chrome: transitioned `data-scene-state` from `active` to `fallback`, removed `<canvas>`, kept `.catch-fallback-picture` visible with `0` console errors. |
| **AC24** Asset load failure, corrupt model, or WebGL context loss | **Pass** | `Promise.allSettled` + `disposeUnattachedAssets()` + `webglcontextlost` recovery verified in `tests/scene.test.ts` with `0` uncaught errors. |
| **AC25** JavaScript disabled or missing `IntersectionObserver` | **Pass** | Verified `.reveal` defaults to `opacity: 1` without `.reveal-ready` (`tests/render.test.ts`, `tests/interaction.test.ts`). |
| **AC26** Accessibility, non-overlap, responsive stability & Lighthouse 100s | **Fail** | Lighthouse Mobile = **100 / 100 / 100**; `0` horizontal overflow at `375`, `390`, `768`, and `1280` px; `<canvas>`/`stage` carry `aria-hidden="true"`, `pointer-events: none`, and are excluded from tab order. **Blocking Defect #2**: 3D fish passes directly behind unscrimmed white text in `#catch` description on mobile (`mobile-dive-down.png`, `mobile-dive-up.png`), `<footer>` on mobile (`mobile-finale-down.png`), and `#visit` `<h2>` on desktop (`desktop-visit-down.png`). |
| **AC27** Preservation of all v2.0.0 content, config & workflows | **Pass** | Verified in Chrome: empty reservation submit flags `6` `aria-invalid="true"` fields and focuses `#name`; valid submit renders `"This is not a confirmed booking..."`; mobile drawer sets `aria-expanded` & `inert` and restores focus on `Escape`; `tests/render.test.ts` (`19/19`) & `tests/interaction.test.ts` (`36/36`) pass. |
| **AC28** Automated tests, design lint & production build | **Pass** | `npm run lint:design`, `npm test` (`5` files, `95/95`), and `npm run build` all exited `0`. |
| **AC29** Real-browser QA evidence & `peachweb.io` comparison | **Pass** | Recorded in this report with `19` screenshots under `docs/factory/WI-5/qa/`, cold mobile trace, Lighthouse Mobile scores, on/off-screen render counts, AC19 payload sizes, and `peachweb.io` comparison. |
| **AC30** Release as `v2.1.0` | **Pending** | Stage 7 Release executes after QA approval (`package.json` remains `2.0.0`, `CHANGELOG.md` has `## [Unreleased]`). |

---

## 5. Defects (Blocking)

### Defect 1 — Missing Hero Mirror Water Reflection on Mobile (`390×844`) [`AC12`]
- **Severity**: Blocking
- **Affected Files**: `src/client/scene/coastalScene.ts` (`line 1061`), `src/client/scene/scrollTimeline.ts` (`lines 98, 117, 136`), `src/client/scene/mirrorWater.ts` (`lines 151, 201`)
- **Reproduction Steps**:
  1. Start production preview (`npm run build && npm run preview`) and open `http://127.0.0.1:4173/?sceneSafetyNet=off` in Chrome emulated at `390×844` (`mobile,touch`, `deviceScaleFactor: 2`).
  2. Wait until `document.documentElement.dataset.sceneState === 'active'` at `scrollY = 0` (`#home`).
  3. Inspect the area beneath the swimming sea bream (`docs/factory/WI-5/qa/mobile-hero-down.png` and `docs/factory/WI-5/qa/mobile-hero-up.png`).
- **Expected**: A flowing `Water2`-style planar mirror reflection of the swimming sea bream appears on the hero water surface directly beneath the fish, matching desktop behaviour (`docs/factory/WI-5/qa/desktop-hero-down.png`).
- **Actual**: Zero mirror reflection (and no visible water surface) appears beneath the fish on mobile. `coastalScene.ts:1061` places `mirrorWater` at `waterY = 0.08` on mobile while `fishPosMobile.y` is `0.52` (`0.42` at `t = 0.20`) and `camera.position.y` is `0.15`. The reflection ray from `(0, 0.15, 6.2)` to the mirror image `(0.05, -0.36, 0.28)` hits `y = 0.08` at `z = +5.387`, outside `PlaneGeometry(14, 9)` (`z ∈ [-4.5, +4.5]`) and zeroed by `edgeY`.
- **Requested Fix**: Align mobile `waterY`, mobile hero fish `y`, and/or mobile camera `y` / `lookAtY` (and water plane depth/fade) so the planar mirror reflection of the sea bream falls cleanly inside the visible water plane beneath the fish on `390×844` mobile without overlapping hero copy.

### Defect 2 — Unscrimmed 3D Fish Collides With White/Muted Text in Mobile Dive (`#catch`), Mobile `<footer>`, and Desktop `#visit` Heading [`AC14`, `AC26`]
- **Severity**: Blocking
- **Affected Files**: `src/styles/main.css` (`lines 424–481, 858–962`), `src/render/page.ts`, `src/client/scene/scrollTimeline.ts` (`lines 153–208, 272–330`)
- **Reproduction Steps**:
  1. Open `http://127.0.0.1:4173/?sceneSafetyNet=off` in Chrome at `390×844`.
  2. Scroll to `scrollY = 420` (dive transition into `#catch`, `docs/factory/WI-5/qa/mobile-dive-down.png` / `mobile-dive-up.png`): the bright white belly/flank of the sea bream passes directly behind `.catch-description` (`"Brown butter, sea vegetables and roasted lemon, with the day's first new potatoes."`), reducing contrast across the middle words to near-illegible levels.
  3. Scroll to the bottom (`scrollY = 8717`, `<footer>`, `docs/factory/WI-5/qa/mobile-finale-down.png`): `.site-footer` has no `.finale-surface` backing and `.site-footer.coastal-finale-band::before` fades to transparent above the bottom `36%`, placing `"Salt & Tide"` and `"14 Harbour Lane / Seabrook, Cornwall TR11 2QA"` (`#D4E1E8`) directly on top of the brightly illuminated fish flank (`< 2:1` local contrast).
  4. At `1280×800`, scroll to `scrollY = 5050` (`#visit`, `docs/factory/WI-5/qa/desktop-visit-down.png`): `"meets the"` in `<h2>Find us where the harbour meets the sea</h2>` overlaps the bright lit upper flank of the fish above the translucent scrim.
- **Expected**: Every text block in `#catch`, `#visit`, and `<footer>` stays visually unobstructed and maintains `>= 4.5:1` (`>= 3:1` large display) contrast throughout the scroll journey, either by routing/framing the fish in clear water corridors away from text or adding localized `.finale-surface` / `.catch-copy` scrim protection.
- **Actual**: Bright lit portions of the fish pass directly behind unscrimmed white/light-grey foreground text in those three states.
- **Requested Fix**:
  1. Protect `<footer>` columns/brand/address with a `.finale-surface` translucent card (or full-height `.site-footer.coastal-finale-band::before` scrim) and/or adjust `FINALE_KEYFRAMES` (`y` / `x`) so the fish swims cleanly in open water above/beside footer and `#visit` heading copy.
  2. Adjust mobile dive choreography (`fishPosMobile` during `t ∈ [0.31, 0.55]`) or localize `#catch` `.catch-copy` scrimming so the bright fish never passes directly behind `.catch-description` text on `390×844`.

---

## 6. Attached QA Screenshots (`docs/factory/WI-5/qa/`)

- **Desktop (`1280×800`) scrolling down & back up**:
  - `docs/factory/WI-5/qa/desktop-hero-down.png`, `docs/factory/WI-5/qa/desktop-dive-mid.png`, `docs/factory/WI-5/qa/desktop-dive-down.png`, `docs/factory/WI-5/qa/desktop-plate-down.png`, `docs/factory/WI-5/qa/desktop-visit-down.png`, `docs/factory/WI-5/qa/desktop-finale-down.png`
  - `docs/factory/WI-5/qa/desktop-plate-up.png`, `docs/factory/WI-5/qa/desktop-dive-up.png`, `docs/factory/WI-5/qa/desktop-hero-up.png`
- **Mobile (`390×844`) scrolling down, back up, & static reduced-motion fallback**:
  - `docs/factory/WI-5/qa/mobile-hero-down.png`, `docs/factory/WI-5/qa/mobile-dive-down.png`, `docs/factory/WI-5/qa/mobile-plate-down.png`, `docs/factory/WI-5/qa/mobile-visit-down.png`, `docs/factory/WI-5/qa/mobile-finale-down.png`
  - `docs/factory/WI-5/qa/mobile-plate-up.png`, `docs/factory/WI-5/qa/mobile-dive-up.png`, `docs/factory/WI-5/qa/mobile-hero-up.png`
  - `docs/factory/WI-5/qa/mobile-fallback-hero.png`, `docs/factory/WI-5/qa/mobile-fallback-plate.png`

---

## 7. Stage Tool & Skill Usage Log (QA — Quinn)

- **Skills read**:
  - `.factory/skills/threejs-performance/SKILL.md` — guided WebGL draw/clear measurement (`on-screen` vs `off-screen` pause verification), render pixel-ratio cap checks, and `compileAsync` / memory disposal verification.
  - `.factory/skills/modern-web-guidance/SKILL.md` + `npx -y modern-web-guidance@latest search "scroll driven animations parallax"` + `npx -y modern-web-guidance@latest retrieve "scrollytelling,parallax-scroll-effects"` — verified compositor-only scroll choreography, reduced-motion static states, `aria-hidden` decorative layer isolation, and WCAG 2.1 AA text contrast checks.
  - *(Environment transparency note: the other six `.factory/skills/threejs-*` directories and `context7` MCP server are not mounted in this QA container; their API checks were verified via the upstream stage logs and direct inspection of `src/` + `@gltf-transform/cli` + live Chromium behaviour.)*
- **MCP tools called (`chrome-devtools`)**:
  - `new_page`, `resize_page`, `emulate`, `navigate_page`, `evaluate_script`, `take_screenshot`, `list_console_messages`, `list_network_requests`, `performance_start_trace`, `performance_analyze_insight`, `lighthouse_audit`, `close_page`:
    - Audited `https://peachweb.io` (`1280×800`, single `<canvas>`, `scrollHeight: 10066`) for side-by-side motion feel comparison.
    - Ran cold mobile (`390×844`, cache disabled) trace (`IMG.hero-image` LCP `274 ms`, CLS `0.00`) and Lighthouse Mobile audit (`100` Accessibility, `100` Best Practices, `100` SEO).
    - Captured `19` screenshots across `1280×800` and `390×844` (hero, dive, plate, visit, finale scrolling down and back up, plus reduced-motion static fallback), measured `0` horizontal overflow at `375`/`390`/`768`/`1280` px, verified `0` WebGL clears/s behind `#menu`/`#about`, verified reservation validation/submission, mobile drawer `inert`/`Escape` focus return, live `prefers-reduced-motion` toggle, and default `/` `30 fps / 3 s` software-WebGL safety net fallback.
