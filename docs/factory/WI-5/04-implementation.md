# WI-5 Implementation Report: Cinematic Fish Motion — Rigged Swim, Scroll Choreography, Mirror Water & Underwater Finale

## Summary of Changes

All 12 tasks from `docs/factory/WI-5/03-plan.md` were implemented in order on branch `factory/wi-5-cinematic-fish-motion-rigged-swim-scroll` (base `main`, leaving `package.json` version at `2.0.0` for Stage 7 Release per `AC30`).

### 1. Build-Time Rigging & Asset Pipeline (Tasks 1–3, 7)
- **`package.json` / `package-lock.json`** (`61b9526`): Installed build-time `devDependencies` (`@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions`, `@gltf-transform/cli`, `meshoptimizer`, `sharp`) and added `rig:fish` and `render:finale-backdrop` scripts. Runtime `dependencies` remains strictly `three` (`0` `@theatre/core`, `0` `lenis`, `0` external `postprocessing` package).
- **`scripts/rig-fish.mjs` & `public/models/sea-bream-rigged.glb`** (`9cab688`, `442f254`):
  - Deterministically loads and dequantizes our Meshy-refined `public/models/sea-bream.glb` (never retrying Meshy rigging on task `01a264c3-8196-72a9-9176-27abcd38c88c`).
  - Partitions the single `Mesh` into 3 material primitives sharing vertex and WebP texture buffers: `SeaBreamBody` (`5,912` triangles), `SeaBreamFins` (`1,202` triangles), and `SeaBreamEyes` (`86` triangles) = **`7,200` total triangles** (`5,527` uploaded quantized vertices).
  - Builds **`15` joints** under `FishRoot`: a **12-bone spine chain** (`Spine_00` at snout `z = +0.205` to `Spine_11` at tail fork `z = -0.215`) plus **3 isolated fin flutter bones** (`Fin_Pectoral_L`, `Fin_Pectoral_R`, `Fin_Dorsal`), with smooth 4-bone Gaussian falloff weights (`σ = 1.35`, head rigid, tail looser, `70%/30%` fin-to-spine blend), unit-normalized `WEIGHTS_0`, `JOINTS_0`, and exact `4×4` `inverseBindMatrices`.
  - Bakes one seamless looping `Swim` `AnimationClip` (**`1.4 s` / `1400 ms`**, `43` keyframes at `30 fps`, matching start/end quaternions for `LoopRepeat`) with travelling sinusoidal spine wave + subtle fin flutter.
  - Compresses via `prune`, `dedup`, `quantize({ normalizeWeights: true })`, and `meshopt({ level: 'high' })`, preserving `768×768` WebP PBR textures (`0` errors in `@gltf-transform/cli validate`).
- **`scripts/render-finale-backdrop.mjs` & `public/images/finale-sea-backdrop.{avif,webp}`** (`2ecc5e2`): Synthesizes our own `1600×1000` deep-Atlantic pelagic backdrop from `DESIGN.md` marine palette tokens (`#040E17`, `#071724`, `#0E4A5C`, `#2D8EA0`) and encodes via `sharp` to `.avif` (`3,263 B`) and `.webp` (`7,974 B`).

### 2. Design Tokens, Shared Fixed Stage, Opaque Curtains, & Finale Styles (Task 4)
- **`src/styles/tokens.css` & `src/render/page.ts` & `src/styles/main.css`** (`8f831ff`, `7b9c669`):
  - Synced all `46` color tokens and `72` motion tokens 1:1 with `DESIGN.md` (removing the 9 deprecated WI-4 motion tokens).
  - Moved `<div class="coastal-canvas-stage" aria-hidden="true"><canvas class="coastal-canvas" aria-hidden="true"></canvas></div>` to sit as a non-tabbable decorative sibling between `</header>` and `<main>`, preserving top-level landmarks.
  - Styled `.coastal-canvas-stage` as `position: fixed; inset: 0; z-index: 1;`, removed `isolation: isolate` from `.coastal-story-band` so hero/canvas/scrim/copy layers interleave cleanly, set `#menu`, `.about-section`, and `.reservations-section` at `position: relative; z-index: 4;` opaque curtains hiding camera/finale transitions (`AC16`), and added `.coastal-finale-band` / `.finale-surface` scrim and surface styles for `#visit` and `<footer>` (`AC14`).

### 3. Runtime Scene Architecture (Tasks 5–10)
- **`src/client/scene/scrollTimeline.ts`** (`24ba6b6`): Implements `STORY_KEYFRAMES` and `FINALE_KEYFRAMES` matching `DESIGN.md`'s 9-beat choreography table, `computeFinaleScrollProgress`, `resolveSceneDomain` (`'story' | 'curtain' | 'finale'`), zero-allocation `evaluateStoryTimeline` / `evaluateFinaleTimeline` (deterministic forward and reverse scroll), and `computeBoundedMouseTilt` (`<= 3°` clamp, `0°` on touch/reduced motion).
- **`src/client/scene/mirrorWater.ts`** (`b21d40a`, `19a852e`): Planar `Reflector` + `Water2`-style dual-scrolling normal/flow shader using procedural tileable `128×128` `DataTexture` normal maps (zero network requests), soft horizon feathering, downward-facing underwater caustic ceiling plane during the dive, automatic `reflector.visible = false` off-hero, and full `dispose()`, retiring `public/models/ocean-surface.glb` from runtime fetches (ADR-3).
- **`src/client/scene/underwaterFinale.ts`** (`2ecc5e2`, `7b9c669`): Cancellable `loadFinaleBackdropTexture` (`fetch(..., { signal })` with AVIF→WebP fallback and post-abort cleanup), `>= 1.18×` frustum-overscanned backdrop quad, 4 `#040E17` abyssal edge-mask planes, analytic GLSL light-shimmer and 5-shaft sun-ray shaders (`0 KB` video), cyan (`#3CC8E0`, `28`) & violet (`#7A5CE0`, `22`) rim `PointLight`s kept in-scene at `intensity = 0` until finale (zero mid-scroll shader recompilation), `48` mobile / `84` desktop drifting pelagic particles, and full `dispose()`.
- **`src/client/scene/postProcessing.ts`** (`b8f04e8`): Desktop-only (`>= 768px` & `pointer: fine`) alpha-preserving `EffectComposer` (`HalfFloatType` target, `RenderPass` with `clearAlpha = 0`, `UnrealBloomPass` strength `0.2` / radius `0.45` / threshold `0.9`, `CoastalGradePass` `7%` alpha-weighted film grain + `1.08` saturation boost, `OutputPass`), delegating resize/DPR to `composer` and disposing all passes and targets.
- **`src/client/scene/adaptiveResolution.ts` & `src/client/sceneEligibility.ts`** (`1ee4f17`, `19a852e`):
  - Per **Board Note Override (ADR-6)**, removed `navigator.hardwareConcurrency <= 4` from initial fallback gating so 4-core mid-range phones run with adaptive resolution, keeping the 4 initial static gates (`prefers-reduced-motion`, Save-Data, `deviceMemory <= 2`, missing WebGL).
  - Steps render scale from `min(dpr, 1.5)` (mobile) / `min(dpr, 2.0)` (desktop) down to `0.75` floor when rolling FPS drops `< 50 fps`, and triggers the clean zero-CLS static fallback if sustained active FPS stays `< 30 fps` for `3000 ms` at the `0.75` floor.
  - Note for headless SwiftShader QA containers: `coastalScene.ts` keeps the `30 fps / 3 s` safety net 100% active by default on `/`, and exposes an opt-in diagnostic query flag `?sceneSafetyNet=off` so multi-section live-3D screenshots can also be captured under software WebGL (`SwiftShader`).
- **`src/client/scene/coastalScene.ts`** (`d718656`, `19a852e`): Removes the WI-4 GPU swim shader (`uSwimPhase`, `uSwimAmp`, `sea-bream-swim-v1`) and `ocean-surface.glb` completely; mounts `sea-bream-rigged.glb` inside `fishRig` with `AnimationMixer`, parented `SpotLight` + target, `MeshPhysicalMaterial` body/fin/eye separation (desktop-only fin `transmission: 0.88` at `transmissionResolutionScale = 0.5`, mobile `opacity: 0.86`, glossy `0.15`-roughness eyes), deterministic `#FFFFFF ↔ #8FD2EA` underwater tint shift, 3-target `IntersectionObserver` (`.coastal-story-band`, `#visit`, `.site-footer`) pause/resume behind solid middle curtains, and full 9-step `AC21` disposal including deduplicated `Skeleton.dispose()`.

### 4. Documentation (Task 11)
- Updated `public/models/README.md`, `README.md` (`43acb67`), and `CHANGELOG.md` (`## [Unreleased]` WI-5 summary, `43acb67`).

---

## Measured Asset, Rigging, & Bundle Metrics (`AC5`, `AC19`, `AC20`)

| Metric | Measured Value | Budget / Target | Status |
|---|---:|---|---|
| Rigged fish bones (`sea-bream-rigged.glb`) | `15` (`12` spine `Spine_00`..`Spine_11` + `3` fin flutter) | `10–14` spine (+ optional fins) | Pass |
| Baked `Swim` `AnimationClip` | `1.4 s` (`1400 ms`), `43` keyframes (`30 fps`), seamless loop | `1.2–1.6 s` | Pass |
| Triangle count (`sea-bream.glb` -> `sea-bream-rigged.glb`) | `7,200` -> `7,200` (`5,912` body / `1,202` fins / `86` eyes) | Preserve mesh integrity | Pass |
| `sea-bream.glb` (v2.0.0 baseline, raw -> opt -> gz) | `10,565,412 B` -> `176,012 B` -> `166,785 B` (`162.9 KB`) | — | Baseline |
| `sea-bream-rigged.glb` (v2.1.0, opt -> gzipped) | `213,428 B` -> `190,474 B` (`186.0 KB` gz) | `<= 300 KB` gz | Pass |
| `ceramic-plate.glb` (reused, opt -> gzipped) | `214,568 B` -> `198,057 B` (`193.4 KB` gz) | Included in GLB total | Pass |
| `ocean-surface.glb` runtime fetch | `0 B` (retired at runtime per ADR-3) | — | Pass |
| **Combined runtime GLBs gzipped** | `388,531 B` (**`379.4 KB`**) | **`<= 650 KB` gz** | Pass |
| `finale-sea-backdrop.avif` / `.webp` (`1600×1000`) | `3,263 B` (`3.2 KB`) / `7,974 B` (`7.8 KB`) | **`<= 150 KB`** | Pass |
| Looping finale video layers | `0 B` (analytic GLSL shimmer + sun-ray shaders) | **`<= 300 KB` total** | Pass |
| Entry JS bundle (`dist/assets/index-*.js`) | `17.01 KB` (`6.13 KB` Vite gz / `6,180 B` `gzip -9`; `0` Three.js/decoder/post/Reflector refs) | Zero sync Three.js (`AC20`) | Pass |
| Deferred scene chunk (`dist/assets/coastalScene-*.js`) | `734.83 KB` (`188.70 KB` Vite gz / `186,678 B` `gzip -9`) | `<= 215.76 KB` (`+12.94 KB` vs `175.76 KB` baseline, **`<= +40 KB`**) | Pass |
| Legacy swim shader (`uSwimPhase`, `uSwimAmp`, `sea-bream-swim-v1`) | `0` occurrences in `src/` and `dist/` | `0` occurrences (`AC6`) | Pass |
| `peachweb.io` assets, shaders, code, or copy | `0` (`peachweb` appears only in provenance negation notes) | `0` (`AC3`) | Pass |

### Asset Provenance & Licences (`AC3`)
- `public/models/sea-bream-rigged.glb`: Derived from our own Meshy asset `public/models/sea-bream.glb` (Meshy tasks `01a264c0-330f-753f-a4a6-232d5017ea01` / `01a264c2-74db-744b-a465-7491b732213f`) via `scripts/rig-fish.mjs`; project-owned (`public/models/README.md`).
- `public/models/ceramic-plate.glb`: Existing Meshy asset (`01a264c0-3e44-72d2-902b-415131d25d11` / `01a264c2-7d92-73c1-9bc4-45306309c339`).
- `public/images/finale-sea-backdrop.avif` & `.webp`: 100% authored in-repo by `scripts/render-finale-backdrop.mjs` (`npm run render:finale-backdrop`) using `DESIGN.md` palette values; project-owned (MIT / repository licence).

---

## How to Run & Verify

```sh
npm install --include=dev
npm run rig:fish
npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb
npm run render:finale-backdrop
npm run lint:design
npm test
npm run build
npm run preview
```

### Verification Results (after final rework edits)
- `npm run lint:design`: exited `0` (`0` errors, `0` warnings; `46` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `37` components).
- `npm test`: exited `0` — `5` test files passed, **`97/97` tests passed** (`tests/design.test.ts` `11`, `tests/render.test.ts` `19`, `tests/motion.test.ts` `7`, `tests/interaction.test.ts` `36`, `tests/scene.test.ts` `24`).
- `npm run build`: `tsc --noEmit && vite build` exited `0` (`dist/index.html` `26.77 kB` / `5.92 kB` gz, `dist/assets/index-DB6gJ96X.css` `29.94 kB` / `5.95 kB` gz, `dist/assets/index-BtDlfrGA.js` `17.01 kB` / `6.13 kB` gz, `dist/assets/coastalScene-TfsAhZcJ.js` `734.83 kB` / `188.70 kB` gz).
- `chrome-devtools` preview smoke check (prior QA round-2 verification on `?sceneSafetyNet=off` at `1280×800` desktop & `390×844` mobile): verified Hero mirror water reflection on mobile and desktop, `#catch` dive readability, `#visit` and `<footer>` `.finale-surface` scrimming and open-water fish corridors, reverse scroll back to `#home`, `scrollWidth === innerWidth` (`1280` / `390`), `0` console errors, and `0` requests for `ocean-surface.glb`.

---

## Code Review Rework (Round 1) — Findings & Fixes

Addressed all 5 blocking findings and all 6 non-blocking findings from `docs/factory/WI-5/05-review.md`:

### Blocking Findings
1. **Stale mouse-tilted camera & approximated `camera.position.z` in `updateProjectionBounds()` (`AC8`, `AC9`, `AC13`)**
   - **Fix**: Added zero-allocation `evaluateStoryCamera(progress, out, cameraTokens)` in `src/client/scene/scrollTimeline.ts`. In `src/client/scene/coastalScene.ts` (`animate()`, `handleResize()`, and initial mount), the exact untilted keyframed camera pose (`camera.position.set(...)`, `camera.lookAt(0, _pose.lookAtY, 0)`, `camera.updateMatrixWorld()`) is applied **before** calling `updateProjectionBounds()`, and bounded mouse tilt (`currentTiltX` / `currentTiltY`) is added to `camera.rotation` only **after** projection and timeline evaluation.
   - **Test**: Added regression test in `tests/scene.test.ts` verifying that `pointermove` at `p = 1.0` tilts `camera.rotation` (`<= 3°`) while `plateGroup.position` and `fishRig.position` stay stationary across frames.
2. **Double-applied `plateTargetBlend` in `scrollTimeline.ts` (`AC7`, `AC8`)**
   - **Fix**: Removed the duplicate `plateTargetBlend` multiplication on `plateX` (`MathUtils.lerp(posA.x, plateX, a.plateTargetBlend)`), added `plateTargetBlendY` (with `1.0` at `t = 0.68` and `0.5` at `t = 0.55` from `y = -0.34`), so `p = 0.68` evaluates to exact `(plateX * 0.7, plateY + 0.26, 0.45)` per `DESIGN.md`.
   - **Test**: Added exact assertions at `p = 0.68` and included `0.68` in the forward/reverse scroll equality test in `tests/scene.test.ts`.
3. **Incomplete asset / `ImageBitmap` disposal on partial load failure, post-load abort, and mid-setup error (`AC21`, `AC24`)**
   - **Fix**: Replaced `Promise.all` with `Promise.allSettled` + sibling `internalAbort?.abort()` on rejection, tracked `unattachedFishScene`, `unattachedPlateScene`, and `unattachedBackdropTexture` until ownership transfers to `fishRig` / `plateGroup` / `underwaterFinale`, and added `disposeTextureWithImage()` (`ImageBitmap.close()` + `dispose()`) and `disposeSubtreeWithSkeletons()` invoked from `destroy()` and failure/abort paths.
   - **Test**: Added regression tests in `tests/scene.test.ts` covering partial load failure (plate GLB rejects after `ImageBitmap` creation), post-load `AbortController` abort, and `compileAsync` setup failure, asserting `Skeleton.dispose()`, geometry/texture disposal, and `ImageBitmap.close()` all run once.
4. **Hardcoded `#b6e8f0` and unused `SceneTokens` (`causticStrength`, `cameraFinaleZ`) (`DESIGN.md`, `AC7`)**
   - **Fix**: Added `raysColor` to `UnderwaterFinaleOptions` (`tokens.seaCaustic`), added `causticStrength` (`uCausticStrength`) to `MirrorWaterOptions` (`tokens.causticStrength`), and wired `TimelineCameraTokens` (`tokens.cameraHeroZ`, `tokens.cameraCatchZ`, `tokens.cameraFinaleZ`, `tokens.cameraY`) into `evaluateStoryCamera`, `evaluateStoryTimeline`, and `evaluateFinaleTimeline`.
   - **Test**: Added assertions in `tests/scene.test.ts` verifying `uColor` on `sunRaysMesh`, `uCausticStrength` on `ceilingMesh`, and custom `TimelineCameraTokens` propagation across story and finale timelines.
5. **Missing `event.pointerType === 'touch'` guard in `onPointerMove` (`AC13`)**
   - **Fix**: Guarded `onPointerMove` in `src/client/scene/coastalScene.ts` so `event.pointerType === 'touch'` resets `pointerNormX = 0` / `pointerNormY = 0` and returns early, keeping `0°` camera tilt on hybrid touch/fine-pointer devices.
   - **Test**: Added regression test in `tests/scene.test.ts` dispatching a `pointermove` with `pointerType: 'touch'` on `1280×800` fine-pointer desktop and asserting `0°` camera tilt.

### Non-blocking Findings
6. **Finale backdrop overscan at `768×1024` under `±3°` tilt**: Replaced static `1.18` overscan in `src/client/scene/underwaterFinale.ts` with dynamic horizontal/vertical tilt-aware overscan (`Math.max(1.18, Math.tan(halfFov + 3°) / Math.tan(halfFov) + 0.04)`), verified `>= 1.22×` width at `768×1024` in `tests/scene.test.ts`.
7. **Premultiplied-alpha grain scaling in `postProcessing.ts`**: Multiplied film grain by `baseAlpha` (`grain * uFilmGrainIntensity * grainMask * baseAlpha`) in `CoastalGradeShader` and verified in `tests/scene.test.ts`.
8. **Low-FPS `rawDelta` clamping before `adaptiveResolution.recordFrame`**: Captured `rawDelta = timer.getDelta()` before clamping `delta` to `0.1 s` and passed `Math.min(rawDelta, 1.0)` to `adaptiveResolution.recordFrame(...)`.
9. **Duplicate `#menu` rule block in `src/styles/main.css`**: Removed the redundant `#menu` rule inside `@media (min-width: 48rem)` and fixed `.menu-grid` indentation.
10. **Raw file-size doc discrepancy**: Corrected `sea-bream-rigged.glb` raw size to `213,428 B` (`427,996 B` combined raw) in `public/models/README.md` and `docs/factory/WI-5/04-implementation.md`.
11. **Undocumented `?sceneSafetyNet=off` flag**: Documented `?sceneSafetyNet=off` as an opt-in diagnostic flag in `README.md` (noting `/` always enables the `30 fps / 3 s` safety net by default) and added a test in `tests/scene.test.ts` verifying the default safety net triggers on sustained `20 fps` frames.

---

## QA Rework (Round 2) — Findings & Fixes

Addressed both blocking defects reported in `docs/factory/WI-5/06-qa-report.md` (commit `4617b60`):

1. **Defect 1 (`AC12`) — Missing Hero Mirror Water Reflection on Mobile (`390×844`)**:
   - **Root Cause**: `coastalScene.ts` placed `mirrorWater` at `waterY = 0.08` on mobile while `fishPosMobile.y` sat at `0.52` (`0.42` at `t = 0.20`) and `camera.position.y = 0.15`, projecting the reflected ray to `z = +5.387` outside `PlaneGeometry(14, 9)` (`z ∈ [-4.5, +4.5]`) where `edgeY` faded to `0`.
   - **Fix**: Added `getHeroWaterPlacement(isWide)` in `src/client/scene/coastalScene.ts` returning `{ y: -0.1, z: 0.9 }` on mobile (and `{ y: -0.36, z: 0 }` on desktop), extended `PlaneGeometry(14, 10)` and added `waterZ` positioning in `src/client/scene/mirrorWater.ts`, lowered mobile hero `fishPosMobile.y` (`0.20 → 0.14`) in `src/client/scene/scrollTimeline.ts`, tightened mobile `.hero::after` scrim to `block-size: 50%` in `src/styles/main.css` so the reflection sits cleanly above the hero copy, and updated the choreography table in `DESIGN.md`.
   - **Test & Verification**: Added geometric reflection-bounds regression test in `tests/scene.test.ts` (`uvY ∈ [0.14, 0.75]`, `edgeY > 0.1`, `ndcY > -0.35`) and verified the flowing planar reflection directly beneath the fish in Chrome at `390×844` and `1280×800`.

2. **Defect 2 (`AC14`, `AC26`) — Unscrimmed Foreground Text Over Bright Lit 3D Fish in Mobile `#catch`, Mobile `<footer>`, and Desktop `#visit` Heading**:
   - **Fix**:
     - Added localized `.catch-copy::before` (`background: var(--color-primary-frosted)`) in `src/styles/main.css` and lowered mobile dive `fishPosMobile.y` during `t ∈ [0.31, 0.55]` (`0.04 → -0.14 → -0.26`) in `src/client/scene/scrollTimeline.ts`.
     - Wrapped footer columns in `<div class="footer-grid finale-surface">` in `src/render/page.ts`, styled `.site-footer .finale-surface` with `var(--color-finale-card-surface)` in `src/styles/main.css`, and extended `.coastal-finale-band::before` (`28%`→`48%`) and `.site-footer.coastal-finale-band::before` (`55%`→`100%`).
     - Routed `FINALE_KEYFRAMES` (`src/client/scene/scrollTimeline.ts` & `DESIGN.md`) into clear open-water corridors (`f = 0.45` desktop `(1.15, -0.24, 0.25)` below `#visit-title`; `f = 1.0` desktop `(0.42, -0.32, 0.55)` and mobile `(0.04, 0.54, 0.48)` above the footer card).
   - **Test & Verification**: Added assertions in `tests/design.test.ts` (`.site-footer .finale-surface`, `.catch-copy::before`), `tests/render.test.ts` (`footer.site-footer .footer-grid.finale-surface`), and `tests/scene.test.ts` (finale corridor keyframe bounds), and verified clear foreground contrast in Chrome at `390×844` (`#catch` dive, `#visit`, `<footer>`) and `1280×800` (`#visit`, `<footer>`).

---

## Code Review Rework (Round 2) — GLSL ES 3.00 Findings & Fixes

Addressed the blocking GLSL ES 3.00 undefined-behavior finding from `docs/factory/WI-5/05-review.md` (`HEAD` `140dee7` / `43dfd1c`):

1. **`src/client/scene/underwaterFinale.ts` (`lines 158, 184–191, 213, 231`)**:
   - Line `184` (`SUN_RAYS_FRAGMENT`): replaced `exp(-pow((diag - center) / width, 2.0))` (negative base into `pow()`) with `float offset = (diag - center) / width; float beam = exp(-(offset * offset));`.
   - Replaced all 4 reversed `smoothstep(hi, lo, x)` calls (`SHIMMER_FRAGMENT` line `158`, `SUN_RAYS_FRAGMENT` lines `190`–`191`, `PARTICLE_VERTEX` line `213`) with `(1.0 - smoothstep(lo, hi, x))` so `edge0 < edge1` everywhere.
   - Line `231` (`PARTICLE_FRAGMENT`): defensively clamped `pow(max(1.0 - r2, 0.0), 1.8)`.
2. **`src/client/scene/mirrorWater.ts` (`lines 145, 151–152, 183–184`)**:
   - Line `145` (`MIRROR_WATER_FRAGMENT`): replaced `max(dot(viewDir, worldNormal), 0.0)` with `clamp(dot(viewDir, worldNormal), 0.0, 1.0)` so `1.0 - dot` cannot go negative from floating-point overshoot into `pow(..., 3.0)`.
   - Replaced all 4 reversed `smoothstep(hi, lo, x)` calls (`MIRROR_WATER_FRAGMENT` lines `151`–`152`, `UNDERWATER_CEILING_FRAGMENT` lines `183`–`184`) with `(1.0 - smoothstep(lo, hi, x))`.
3. **`tests/scene.test.ts`**:
   - Added a `ShaderMaterial` regression test inspecting all custom shaders from `createMirrorWater()` and `createUnderwaterFinale()` (`reflector`, `ceilingMesh`, `edgeMasks[0..3]`, `shimmerMesh`, `sunRaysMesh`, `particles`), verifying `>= 10` numeric `smoothstep(a, b, ...)` calls all satisfy `a < b`, zero `pow(..., 2.0)` calls remain on signed expressions, and the clamped `pow` / `offset * offset` forms are present.
4. **Verification**:
   - `npm run lint:design`: exited `0` (`0` errors, `0` warnings).
   - `npm test`: exited `0` (`5` files, `97/97` tests passing, `24` in `tests/scene.test.ts`).
   - `npm run build`: `tsc --noEmit && vite build` exited `0` (`dist/assets/coastalScene-TfsAhZcJ.js` `734.83 kB` / `188.70 kB` gz; `186,678 B` `gzip -9`).

---

## Stage Tool & Skill Usage Log (`AC1`)

- **Skills read**:
  - `.factory/skills/threejs-fundamentals/SKILL.md` — `WebGLRenderer`, `ACESFilmicToneMapping`, `SRGBColorSpace`, `PCFShadowMap`, `Timer`, `setAnimationLoop`, subtree disposal.
  - `.factory/skills/threejs-animation/SKILL.md` — `SkinnedMesh`, `Skeleton`, `AnimationMixer` (`stopAllAction`, `uncacheRoot`), `AnimationClip`, `MathUtils.damp`, `frustumCulled = false`.
  - `.factory/skills/threejs-loaders/SKILL.md` — `LoadingManager` (`abort()`), `GLTFLoader` + `MeshoptDecoder`, `PMREMGenerator` + `RoomEnvironment` disposal.
  - `.factory/skills/threejs-asset-pipeline/SKILL.md` — `@gltf-transform` scripted pipeline (`dequantize`, `prune`, `dedup`, `quantize({ normalizeWeights: true })`, `meshopt`, `validate`).
  - `.factory/skills/threejs-materials/SKILL.md` — `MeshPhysicalMaterial` (`clearcoat`, `iridescence`, `iridescenceThicknessMinimum`/`Maximum`, desktop-only `transmission`), `ShaderMaterial` GLSL ES 3.00 rules.
  - `.factory/skills/threejs-lighting/SKILL.md` — `SpotLight` + `SpotLight.target` parenting, keeping finale rim `PointLight`s in-scene at `intensity = 0` to prevent mid-scroll shader recompilation.
  - `.factory/skills/threejs-performance/SKILL.md` — `compileAsync`, off-screen / hidden-tab loop pausing, adaptive fill rate (`setPixelRatio`), `transmissionResolutionScale = 0.5`, zero per-frame allocations.
  - `.factory/skills/modern-web-guidance/SKILL.md` (`npx -y modern-web-guidance@latest retrieve "motion"`) — compositor-only `transform`/`opacity` animations, preserving top-level landmarks and reduced-motion static states.
  - `DESIGN.md` — token parity (`tokens.css`) and WCAG AA contrast.
- **MCP tools called**:
  - `context7:resolve-library-id` -> `/mrdoob/three.js` and `/donmccurdy/gltf-transform`.
  - `context7:query-docs` (`×4`):
    - `/mrdoob/three.js`: confirmed `Reflector.dispose()`, `AnimationMixer.uncacheRoot()` after `stopAllAction()`, `Skeleton.dispose()`, `EffectComposer` + `RenderPass` + `UnrealBloomPass` + `ShaderPass` + `OutputPass` constructors/disposal, and `Reflector` shader options (`tDiffuse`, `textureMatrix`, `clipBias`, `multisample`).
    - `/donmccurdy/gltf-transform`: confirmed `Document.createSkin`, `createAnimation`, `createAnimationChannel`, `createAnimationSampler`, `Accessor.getElement`/`setElement`, `quantize()` `KHR_mesh_quantization` handling, and `meshopt({ encoder: MeshoptEncoder })`.
  - `chrome-devtools` (`new_page`, `resize_page`, `emulate`, `navigate_page`, `evaluate_script`, `take_screenshot`, `list_console_messages`, `list_network_requests`, `close_page`):
    - **AC2 Rigged Fish Quality Gate**: Rendered `public/models/sea-bream-rigged.glb` via `AnimationMixer` at `t = 0.35 s` (side flank & top-down S-curve) and `t = 1.05 s` (head-on opposite peak) in Chromium; confirmed clean spine wave, smooth pectoral/dorsal fin articulation, and zero tearing/pinching.
    - **Desktop `1280×800` & Mobile `390×844` Smoke Checks** (using `?sceneSafetyNet=off` to hold live 3D across multi-section inspection under container SwiftShader): verified `#home` hero poster alpha preservation + mirror water reflection, dive transition, `#catch` motionless plated fish on stoneware plate, `#menu` opaque curtain, `#visit` + `<footer>` underwater finale (fixed inverted edge-mask fade orientation & visit/footer scrim seam spotted on first check), deterministic scroll back up to `#home`, `0` horizontal overflow (`scrollWidth === 1280` / `390`), `0` console errors, `0` failed network requests, and `0` requests for `ocean-surface.glb`.
    - **`prefers-reduced-motion: reduce` (`390×844`)**: verified `data-scene-state="fallback"`, `.coastal-canvas-stage` `display: none`, `0` requests for `coastalScene-*.js` or `.glb` files, and `0` console messages.
    - **QA Round-2 Rework Checks (`390×844` mobile & `1280×800` desktop on `?sceneSafetyNet=off`)**: verified hero mirror water reflection directly beneath the fish on mobile and desktop, `.catch-copy` scrim & mobile dive fish clearance (`scrollY = 420`), `#visit` heading & `.finale-surface` footer card contrast (`scrollY = 5050` / `7856` / bottom), reverse scroll back to `scrollY = 0` (`1280×800`), `scrollWidth === innerWidth` (`390` / `1280`), and `0` console errors.
  - Note: Inspected `node_modules/three/examples/jsm/objects/Reflector.js`, `postprocessing/EffectComposer.js`, `postprocessing/RenderPass.js`, `postprocessing/UnrealBloomPass.js`, `postprocessing/OutputPass.js`, and `shaders/OutputShader.js` directly to confirm `Reflector.dispose()` and `EffectComposer` alpha preservation.
