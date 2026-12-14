# WI-5 Implementation Plan: Cinematic Fish Motion — Rigged Swim, Scroll Choreography, Mirror Water & Underwater Finale

This plan breaks the approved WI-5 architecture (`docs/factory/WI-5/02-design.md`), v2.1.0 design system (`DESIGN.md`), acceptance criteria (`docs/factory/WI-5/01-requirements.md`), and the board's Requirements override (loosened 4-gate eligibility + `30 fps / 3 s` runtime safety net) into small, ordered, verifiable implementation tasks.

- **Dependencies (ADR-1, ADR-2, ADR-5)**:
  - **Runtime `dependencies`**: unchanged (`three` only). Zero `@theatre/core`, zero `lenis`, zero external `postprocessing` library, keeping extra deferred JS well under the `+40 KB` gzipped budget (`AC19`).
  - **Build-time `devDependencies`**: add `@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions`, `@gltf-transform/cli`, `meshoptimizer`, and `sharp` so `scripts/rig-fish.mjs` and `scripts/render-finale-backdrop.mjs` are reproducible on any clean checkout without adding a single byte to the browser bundle.
- **Stop-and-report gate (`AC2`)**: If any required MCP server (`context7`, `chrome-devtools`) is missing or fails during Implementation, or if build-time `@gltf-transform` spine rigging produces mesh tearing, pinching, detached fins, or broken skin deformation that cannot be resolved cleanly, stop immediately and report the exact error (with screenshots for visual rigging failures) in `docs/factory/WI-5/04-implementation.md` rather than falling back to primitive geometry or retaining the WI-4 GPU swim shader.
- **Technique-only IP rule (`AC3`)**: Use zero models, textures, HDRs, videos, images, shaders, code snippets, or copy from `peachweb.io`. Never retry Meshy `check_rigging` / `rig_model` (`01a264c3-8196-72a9-9176-27abcd38c88c`) and generate no new Meshy assets (ADR-4).
- **Board override on `AC22` (ADR-6)**: Remove `navigator.hardwareConcurrency <= 4` from initial static fallback gating in `src/client/sceneEligibility.ts` so mid-range 4-core phones receive the 3D scene with adaptive resolution (`AC17`). Retain the 4 static fallback gates (no WebGL, `deviceMemory <= 2`, `saveData === true`, `prefers-reduced-motion: reduce`) and add a runtime safety net that cleanly destroys WebGL and switches to static fallback (`0.00` CLS) if rolling FPS stays `< 30 fps` for `3000ms` at the `0.75` render-scale floor.
- **Stage boundary note**: Version bump to `2.1.0` in `package.json`, finalizing the dated `2.1.0` `CHANGELOG.md` entry, and authoring `docs/factory/WI-5/07-release-notes.md` occur in Stage 7 Release (`AC30`); the full multi-viewport forward/reverse screenshot matrix, cold mobile LCP trace, Lighthouse 100/100/100 audit, and `peachweb.io` motion feel comparison occur in Stage 6 QA (`AC29`).

---

## Ordered Task Checklist

- [ ] **Task 1: Install build-time rigging/imaging devDependencies and verify Three.js & `@gltf-transform` APIs via `context7` (`package.json`, `package-lock.json`, `src/types/three-addons.d.ts`)**
  - **Skills & MCP servers followed**: `threejs-asset-pipeline`, `threejs-fundamentals`, `threejs-loaders`, `coding-standards`; `context7` (`/mrdoob/three.js`, `/donmccurdy/gltf-transform`).
  - **What to change**:
    - Install build-time devDependencies only: `npm install -D @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions @gltf-transform/cli meshoptimizer sharp`.
    - Add convenience scripts to `package.json`: `"rig:fish": "node scripts/rig-fish.mjs"` and `"render:finale-backdrop": "node scripts/render-finale-backdrop.mjs"`. Confirm `dependencies` remains strictly `three` only (no `@theatre/core`, `lenis`, or `postprocessing` package).
    - Verify via `context7` before writing any rigging or Three.js code (stop & report per `AC2` if `context7` is unavailable):
      - `/donmccurdy/gltf-transform`: `NodeIO`, `ALL_EXTENSIONS`, `Document.createSkin`, `Skin.addJoint`, `Skin.setInverseBindMatrices`, `createAnimation`, `createAnimationChannel`, `createAnimationSampler`, `dequantize`, `quantize({ normalizeWeights: true })`, and `meshopt`.
      - `/mrdoob/three.js`: `SkinnedMesh`, `Skeleton.dispose`, `AnimationMixer` (`stopAllAction`, `uncacheRoot`), `Reflector` (`three/addons/objects/Reflector.js`), `SpotLight`, `PointLight`, `MeshPhysicalMaterial` (`clearcoat`, `iridescence`, `transmission`), `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `ShaderPass`, and `OutputPass`.
    - Check whether `@types/three` covers all `three/addons/objects/Reflector.js` and `three/addons/postprocessing/*` imports; add minimal module declarations to `src/types/three-addons.d.ts` only if `tsc --noEmit` requires them.
  - **Test that proves it works**:
    - Run `npm run build` (`tsc --noEmit && vite build`) and `npm test` — both exit `0`.
    - Run `node -e "Promise.all([import('@gltf-transform/core'), import('@gltf-transform/extensions'), import('@gltf-transform/functions'), import('meshoptimizer'), import('sharp')]).then(() => console.log('deps ok'))"` and verify clean resolution.
    - Verify `package.json` `dependencies` has only `"three"`.
  - **Acceptance criteria**: AC1, AC2, AC3, AC4, AC19.

- [ ] **Task 2: Build the reproducible spine-rigging and material-partitioning script and generate the skinned GLB skeleton (`scripts/rig-fish.mjs`, `public/models/sea-bream-rigged.glb`)**
  - **Skills & MCP servers followed**: `threejs-asset-pipeline`, `threejs-animation`, `threejs-materials`, `coding-standards`; `context7` (`/donmccurdy/gltf-transform`).
  - **What to change**:
    - Create `scripts/rig-fish.mjs` (ESM Node script) reading our existing Meshy asset `public/models/sea-bream.glb` via `NodeIO` with `ALL_EXTENSIONS` and `MeshoptDecoder` (never retry Meshy rigging).
    - Implement clean, small helpers inside `scripts/rig-fish.mjs`:
      - `loadAndDequantizeFish(inputPath)`: decodes meshopt, calls `dequantize()`, and bakes any root node scale/translation into `POSITION` and `NORMAL` so vertices are exact model-space meters (`X ∈ [-0.057, +0.057]`, `Y ∈ [0, 0.200]`, `Z ∈ [-0.225, +0.224]`, snout `+Z`, tail fork `-Z`).
      - `partitionFishMaterials(doc, mesh)`: splits triangle indices into three primitives on the single `Mesh` sharing vertex buffers and WebP textures (`dedup()` keeps textures stored once):
        - `SeaBreamEyes` (`z >= +0.135`, `y >= 0.115`, `|x| >= 0.022`),
        - `SeaBreamFins` (dorsal crest, pectoral side flares, ventral/anal fins, and forked tail `z <= -0.155` outside the elliptical torso hull; if flank seams misclassify, fall back cleanly to `SeaBreamBody` + `SeaBreamEyes` with zero gaps or tears),
        - `SeaBreamBody` (remaining torso triangles).
      - `buildSpineRig(doc, mesh)`: creates `FishRoot` → a **12-bone spine chain** (`Spine_00` at snout `z = +0.205` through `Spine_11` at tail fork `z = -0.215`, strictly within 10–14 bones) positioned along `(0, spineCenterY(z), z)` in parent-child order; optionally parents `Fin_Pectoral_L`, `Fin_Pectoral_R`, and `Fin_Dorsal` flutter bones to `Spine_03`/`Spine_05` only if fin vertex masks isolate cleanly (`> 95%` coherence).
      - `assignSkinWeights(doc, mesh, joints)`: maps each vertex's `z` coordinate to normalized spine position `s ∈ [0, 1]` (head `0` → tail `1`), computes up to 4 nearest bone influences with a smooth Gaussian/cubic-bspline kernel (`σ = 1.35` bone spacings; head rigid, tail progressively looser; smooth `70%` fin / `30%` spine blend when fin bones are active), writes `JOINTS_0` (`Uint16Array` or `Uint8Array` VEC4) and unit-normalized `WEIGHTS_0` (`Float32Array` VEC4 with $\sum w_i = 1.0$), computes exact column-major `4×4` `inverseBindMatrices` (`makeTranslation(jointWorldPos).invert()`), and binds the `Skin` to the mesh node.
    - Compress via `prune()`, `dedup()`, `quantize({ normalizeWeights: true })`, and `meshopt({ encoder: MeshoptEncoder, level: 'high' })`, preserving `EXT_texture_webp`, and write `public/models/sea-bream-rigged.glb`.
  - **Test that proves it works**:
    - Run `npm run rig:fish` (`node scripts/rig-fish.mjs`) and confirm exit `0`.
    - Run `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb` -> **`0` errors**.
    - Run `npx @gltf-transform/cli inspect public/models/sea-bream-rigged.glb` -> confirms 1 `Skin`, 12 spine bones (12–15 total joints), `JOINTS_0`/`WEIGHTS_0` on every primitive, `SeaBreamBody`/`SeaBreamFins`/`SeaBreamEyes` materials, `EXT_meshopt_compression`, `KHR_mesh_quantization`, and `EXT_texture_webp`.
    - Run a deterministic verification check (either inside `scripts/rig-fish.mjs --verify` or a Node test) asserting every vertex's 4 weights sum to `1.0 ± 1e-3`, all joint indices are in `[0, jointCount - 1]`, and `inverseBindMatrices` has exact `jointCount * 16` finite floats.
  - **Acceptance criteria**: AC1, AC2, AC3, AC4, AC11.

- [ ] **Task 3: Bake the seamless looping `Swim` `AnimationClip` into `scripts/rig-fish.mjs`, run visual quality gate, and log GLB stats (`scripts/rig-fish.mjs`, `public/models/sea-bream-rigged.glb`, `public/models/README.md`)**
  - **Skills & MCP servers followed**: `threejs-animation`, `threejs-asset-pipeline`, `threejs-performance`, `coding-standards`; `context7` (`/donmccurdy/gltf-transform`, `/mrdoob/three.js`), `chrome-devtools` (AC2 visual deformation check).
  - **What to change**:
    - Extend `scripts/rig-fish.mjs` with `bakeSwimClip(doc, joints, durationSec = 1.4, fps = 30)`:
      - Samples `43` keyframes (`i = 0..42`, `t = i / 30` covering `0.0` to `1.4` s, inside the `1.2–1.6 s` requirement), duplicating frame `0` quaternions verbatim at frame `42` (`t = 1.4 s`) for seamless `LoopRepeat`.
      - Drives each spine joint `k ∈ [0, 11]` with travelling wave $\phi_k(t) = 2\pi(t / 1.4) - k \cdot 0.42$ and amplitude envelope $A(k) = \text{mix}(0.012, 0.24, (k / 11)^{1.65})$ rad (`±0.7°` stable head yaw growing smoothly to `±13.7°` tail-fin flick), plus subtle phase-offset fin flutter (`±5°` pectorals, `±3.5°` dorsal) if fin bones are present.
      - Encodes unit quaternions (`[qx, qy, qz, qw]`) into `LINEAR` `AnimationSampler`s targeting each joint's `rotation` channel inside a single `Animation` named `Swim`.
    - Re-run `scripts/rig-fish.mjs` and preserve `EXT_meshopt_compression`, `KHR_mesh_quantization`, and `EXT_texture_webp` (capping normal/metallicRoughness WebP textures at `512×512` only if needed to hold well below `300 KB` gzipped).
    - **AC2 Visual Quality Gate**: Load `public/models/sea-bream-rigged.glb` in Chromium via Three.js `AnimationMixer` and inspect head-on, side flank, and peak tail-bend frames. If any mesh tearing, pinching, or detached geometry remains after weight tuning, stop immediately and report with screenshots in `docs/factory/WI-5/04-implementation.md`.
    - Update `public/models/README.md` with `sea-bream-rigged.glb` provenance (derived from our Meshy `sea-bream.glb` via `scripts/rig-fish.mjs`), exact bone count, fin-bone details, `Swim` clip length (`1.4 s`), triangle/vertex counts, raw vs optimised vs gzipped file sizes before and after rigging, and note that `ocean-surface.glb` is retired from runtime fetches (ADR-3).
  - **Test that proves it works**:
    - Run `npm run rig:fish` and `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb` -> `0` errors.
    - Run `npx @gltf-transform/cli inspect public/models/sea-bream-rigged.glb` -> confirms 1 `Swim` animation clip (`1.4 s`, `43` keyframes per joint, matching start/end quaternions).
    - Run `gzip -c public/models/sea-bream-rigged.glb | wc -c` -> strictly **<= 307,200 bytes (`<= 300 KB`)**, and `gzip -c public/models/sea-bream-rigged.glb public/models/ceramic-plate.glb | wc -c` (sum of individual gzipped sizes) -> strictly **<= 665,600 bytes (`<= 650 KB`)**.
  - **Acceptance criteria**: AC1, AC2, AC3, AC5, AC19.

- [ ] **Task 4: Sync v2.1.0 tokens (`src/styles/tokens.css`), update shared fixed-canvas & finale markup (`src/render/page.ts`), and implement opaque-curtain & finale CSS (`src/styles/main.css`, `tests/design.test.ts`, `tests/render.test.ts`)**
  - **Skills & MCP servers followed**: `DESIGN.md`, `modern-web-guidance` (`motion`, `performance`, `accessibility`), `ui-skills` (`ibelick/fixing-motion-performance`), `coding-standards`.
  - **What to change**:
    - **`src/styles/tokens.css`**:
      - Add the 7 new `DESIGN.md` colors (`--color-fish-underwater-tint`, `--color-light-finale-cyan`, `--color-light-finale-violet`, `--color-finale-scrim`, `--color-finale-card-surface`, `--color-on-finale-muted`, `--color-finale-edge-mask` -> `46` color tokens total).
      - Update `--motion-scene-env-intensity: 1.45` and `--motion-scene-scroll-damping: 6.5`; remove the 9 deprecated WI-4 motion tokens (`--motion-scene-dpr-max`, `--motion-scene-water-roughness`, `--motion-scene-water-fresnel`, `--motion-scene-swim-frequency`, `--motion-scene-swim-amplitude`, `--motion-scene-journey-water-exit-start`, `--motion-scene-journey-water-exit-end`, `--motion-scene-journey-arc-peak`, `--motion-scene-journey-plate-settle`); add all 25 new WI-5 `--motion-scene-*` tokens (`72` motion tokens total, 1:1 with `DESIGN.md`).
    - **`src/render/page.ts`**:
      - Move the single `<div class="coastal-canvas-stage" aria-hidden="true"><canvas class="coastal-canvas" aria-hidden="true"></canvas></div>` out of `.coastal-story-band` to sit as a top-level decorative sibling immediately between `</header>` and `<main>` (omit `tabindex` completely; zero focusable descendants; `<header>`, `<main>`, and `<footer>` stay valid top-level landmarks).
      - Add `.coastal-finale-band` hook classes to `<section id="visit" class="section coastal-finale-band visit-section" ...>` and `<footer class="site-footer coastal-finale-band">`, and add `.finale-surface` styling hook on `.visit-details` while preserving all existing IDs, copy, links (`tel:`, `wa.me`, social), hours, `role="region"` map container, `IMG.hero-image` (`fetchpriority="high"`), `.catch-stage`, `#menu`, `#about`, and `#reservations` untouched.
    - **`src/styles/main.css`**:
      - Switch `.coastal-canvas-stage` to `position: fixed; inset: 0; z-index: 1; inline-size: 100%; block-size: 100vh; block-size: 100svh; overflow: hidden; pointer-events: none;` (removing negative `margin-block-end`).
      - **Critical Stacking Context Fix**: Remove `isolation: isolate` from `.coastal-story-band` so its `z-index: 0` `.hero-image`, `z-index: 2` `.hero::before`/`.hero::after` scrims, and `z-index: 3` `.hero-content`/`.catch-grid` interleave cleanly around the `z-index: 1` fixed `.coastal-canvas-stage` while `.coastal-story-band`'s `background: var(--color-primary-deep)` paints underneath `z-index: 1`. Preserve `.hero-image` `inset-block-start: var(--border-thin); block-size: calc(100% - var(--border-thin));` and non-`opacity: 0` `@keyframes hero-enter` (`AC20` cold mobile LCP).
      - Style `#menu`, `#about`, and `#reservations` as solid opaque curtains (`position: relative; z-index: 4;`) with `background: var(--color-surface)` (`#menu`) and `background: var(--color-surface-warm)` (`#about`, `#reservations`) so they completely occlude the `z-index: 1` canvas during mid-page transitions (`AC16`).
      - Style `.coastal-finale-band` (`#visit` + `.site-footer`) at `position: relative` (no `isolation: isolate`, no integer `z-index`) over `background: var(--color-primary-deep)`, `color: var(--color-on-primary)`, `--focus-ring-color: var(--color-tertiary-light)`, localized `::before` scrim (`z-index: 2`, `background: var(--color-finale-scrim)`, `pointer-events: none`), `.container` at `position: relative; z-index: 3`, `.finale-surface` and `.visit-section .map-placeholder` with `background: var(--color-finale-card-surface)` + `color: var(--color-on-primary)` (`>= 10:1` WCAG AA contrast), `.visit-section .map-coordinates` / muted finale metadata using `var(--color-on-finale-muted)` (`12.6:1`), `.visit-section .hours-row` border using `var(--color-stage-seam)`, and `.visit-section .contact-links a:hover` using `var(--color-tertiary-light)`. Ensure static fallback / `prefers-reduced-motion: reduce` keeps `.coastal-canvas-stage { display: none; }` and crisp `#071724`/`#0D2235` static `#visit` and `<footer>` rendering with `0.00` CLS.
      - Include `.coastal-finale-band` in the dark-surface `--focus-ring-color: var(--color-tertiary-light)` rule. Maintain compositor-only (`transform`, `opacity`) transitions/keyframes and zero hardcoded durations/curves.
    - Update `tests/design.test.ts` (assert `46` colors, `72` motion tokens, removal of the 9 deprecated WI-4 tokens, fixed `.coastal-canvas-stage`, no `isolation: isolate` on `.coastal-story-band`, `z-index: 4` opaque curtain rules on `#menu`/`#about`/`#reservations`, `.coastal-finale-band` / `finale-card-surface` / Soft Coral focus rings) and `tests/render.test.ts` (top-level `.coastal-canvas-stage` sibling + single `<canvas aria-hidden="true">`, valid top-level `<header>`/`<main>`/`<footer>` landmarks, `.coastal-finale-band` hooks on `#visit` and `<footer>`, preserved Visit Us/Footer content & links).
  - **Test that proves it works**:
    - Run `npm run lint:design` (`0` errors, `0` warnings) and `npx vitest run tests/design.test.ts tests/render.test.ts tests/interaction.test.ts` — all pass.
  - **Acceptance criteria**: AC7, AC14, AC16, AC18, AC20, AC22, AC25, AC26, AC27, AC28.

- [ ] **Task 5: Implement the keyframed scroll choreography timeline and bounded mouse-tilt math (`src/client/scene/scrollTimeline.ts`, `tests/scene.test.ts`)**
  - **Skills & MCP servers followed**: `threejs-animation`, `threejs-fundamentals`, `threejs-performance`, `coding-standards`; `context7` (`/mrdoob/three.js`).
  - **What to change**:
    - Create `src/client/scene/scrollTimeline.ts` implementing the 9-beat choreography table in `DESIGN.md` with zero external libraries (ADR-2) and zero per-frame allocations:
      - Export `TimelineDomain = 'story' | 'curtain' | 'finale'`, `TimelineKeyframe`, and `EvaluatedTimelinePose` (`fishX/Y/Z`, `pitch/yaw/roll`, `scale`, `cameraX/Y/Z`, `lookAtY`, `underwaterTint`, `swimWeight`, `waterOpacity`, `underwaterCeilingOpacity`, `finaleOpacity`, `plateAppear`).
      - Export `STORY_KEYFRAMES` covering: `0.00` hero entrance (`1.32 → 1.00` scale-in in first `1%`), `0.02–0.20` slow horizontal drift across hero mirror water, `0.20–0.42` dive with restrained `-34°` roll, Pulse 1 (`1.24 → 1.04`) and underwater tint ramp (`0 → 0.65`), `0.42–0.68` rise/arc toward `.catch-stage` with Pulse 2 (`1.18 → 1.00`), plate emergence, and tint clear, `0.68–0.88` controlled glide & bank onto stoneware plate tapering `swimWeight` `0.85 → 0`, and `0.88–1.00` resting motionless on the plate.
      - Export `FINALE_KEYFRAMES` covering: `0.00 → 0.45` calm swim entry behind `#visit` (`tint: 0.80`, `swimWeight: 0.85`, `scale: 0.94 → 1.08`), and `0.45 → 1.00` slow turn toward the viewer (`-95° → -32°`, `tint: 0.85`, `swimWeight: 0.80`, `scale: 1.08 → 1.15`) above `<footer>` links.
      - Export `computeFinaleScrollProgress(viewportHeight, visitTop, visitHeight, footerHeight): number` (`clamp((viewportHeight - visitTop) / (visitHeight + footerHeight), 0, 1)` with finite/zero guards).
      - Export `resolveSceneDomain(catchBottom, visitTop, viewportHeight): TimelineDomain` returning `'story'` while `catchBottom > 0`, `'finale'` while `visitTop < viewportHeight`, and `'curtain'` while occluded behind `#menu`/`#about`/`#reservations`.
      - Export `evaluateStoryTimeline(p, isWide, platePos, plateRestY, plateScale, heroFishScale, out)` and `evaluateFinaleTimeline(f, isWide, heroFishScale, out)` writing piecewise `smoothstep`-eased poses directly into `out`.
      - Export `computeBoundedMouseTilt(normX, normY, maxDeg, currentX, currentY, damping, delta, enabled): { x: number; y: number }` strictly clamping pitch/yaw to `±MathUtils.degToRad(maxDeg)` (`<= 3°`), damping via `MathUtils.damp(..., damping, delta)` (~`0.3 s` settle), and returning `{ x: 0, y: 0 }` when `!enabled` (touch / `pointer: coarse` / reduced motion).
  - **Test that proves it works**:
    - Add unit tests in `tests/scene.test.ts` verifying:
      - Keyframe endpoints, clamping (`< 0` / `> 1`), hero scale-in, dive roll & scale pulses, underwater tint rise/restore, `swimWeight === 0` when plated, and finale turn.
      - **Deterministic reverse scrolling (`AC9`)**: evaluating ascending and descending `p` and `f` sequences produces exact identical outputs for every revisited scroll value.
      - `resolveSceneDomain` transitions `'story' <-> 'curtain' <-> 'finale'` cleanly.
      - `computeBoundedMouseTilt` clamps extreme inputs (`±5`) to `<= 3°` (`0.05236 rad`), damps smoothly, and outputs exact `0` when disabled.
  - **Acceptance criteria**: AC7, AC8, AC9, AC11, AC13, AC16, AC28.

- [ ] **Task 6: Implement hero planar mirror water replacing `ocean-surface.glb` (`src/client/scene/mirrorWater.ts`, `tests/scene.test.ts`)**
  - **Skills & MCP servers followed**: `threejs-materials`, `threejs-performance`, `threejs-fundamentals`, `coding-standards`, `ui-skills` (`cloudai-x/threejs-shaders`); `context7` (`/mrdoob/three.js` `Reflector` / `Water2`).
  - **What to change**:
    - Create `src/client/scene/mirrorWater.ts` implementing planar mirror hero water over `Reflector` (`three/addons/objects/Reflector.js`) + `Water2`-style dual-scrolling normal/flow shader (ADR-3; avoids stock `Water2.js`'s redundant `Refractor` pass, default `Water_1_M_Normal.jpg` 404s, and missing `dispose()`):
      - `createProceduralWaveNormalMap(size = 128, phaseOffset = 0): DataTexture`: generates two seamless tileable wave normal maps (`RepeatWrapping`, linear `NoColorSpace`, zero network fetches).
      - Planar `Reflector` (`PlaneGeometry(14, 9)`, `textureWidth/Height = isMobile ? 256 : 512`, `multisample: 0`, `clipBias: 0.003`) with custom flow-map `ShaderMaterial` sampling `tDiffuse` perturbed by dual-scrolling `tNormalMap0` / `tNormalMap1` (`flowDirection: (0.7, 0.35)`, `flowSpeed: tokens.waterFlowSpeed`), blending reflection at `tokens.waterReflectivity` (`0.58`) with `tokens.seaSurface` (`#0E4A5C`) + `tokens.seaRefraction` (`#2D8EA0`) Fresnel highlight + soft radial/edge alpha feathering via explicit `uOpacity` uniform (never `material.opacity` on `ShaderMaterial`), ending with `#include <tonemapping_fragment>` and `#include <colorspace_fragment>`.
      - Subtle downward-facing underwater surface plane (`PlaneGeometry(14, 9)`, `BackSide` at `y - 0.02`, lightweight translucent caustic-ceiling `ShaderMaterial` with `uTime`, `uOpacity`, `uCausticColor`) enabled only during the dive window (`underwaterCeilingOpacity > 0.005`) so `Reflector` never reflects it in `#home`.
      - Export `createMirrorWater(options)` returning `{ group, reflector, update(elapsed, waterOpacity, underwaterCeilingOpacity, waterY), dispose() }` where `update` sets `group.visible = waterOpacity > 0.005 || underwaterCeilingOpacity > 0.005` and `reflector.visible = waterOpacity > 0.005` so zero reflection passes run off the hero!
      - `dispose()` explicitly calls `reflector.dispose()`, disposes both procedural `DataTexture`s, both geometries, and both `ShaderMaterial`s.
  - **Test that proves it works**:
    - Add unit tests in `tests/scene.test.ts` verifying `createMirrorWater` creates procedural normal `DataTexture`s (zero URL requests), toggles `reflector.visible = false` when `waterOpacity === 0`, updates `uTime`/`uOpacity` uniforms, emits GLSL with `uOpacity` + `#include <tonemapping_fragment>` + `#include <colorspace_fragment>`, and disposes `reflector`, geometries, materials, and both normal maps in `dispose()`.
  - **Acceptance criteria**: AC12, AC19, AC21, AC28.

- [ ] **Task 7: Render our own pelagic sea backdrop (`scripts/render-finale-backdrop.mjs`) and implement the underwater finale module (`src/client/scene/underwaterFinale.ts`, `tests/scene.test.ts`)**
  - **Skills & MCP servers followed**: `threejs-materials`, `threejs-lighting`, `threejs-loaders`, `threejs-performance`, `modern-web-guidance` (`performance`, `accessibility`), `coding-standards`, `ui-skills` (`cloudai-x/threejs-shaders`); `context7` (`/mrdoob/three.js`).
  - **What to change**:
    - **Author `scripts/render-finale-backdrop.mjs` (ADR-4, AC3)**:
      - Renders our own calm deep-Atlantic pelagic backdrop image (`1600×1000`, graduated `#040E17` → `#071724` → `#0E4A5C` depths with soft overhead marine glow — 100% authored in-repo, zero `peachweb.io` assets) and encodes via `sharp` into `public/images/finale-sea-backdrop.avif` and `public/images/finale-sea-backdrop.webp`, strictly **<= 150 KB** each. Log exact source, script command, dimensions, byte sizes, and author-owned licence in `public/models/README.md`.
    - **Create `src/client/scene/underwaterFinale.ts`**:
      - Export `loadFinaleBackdropTexture(signal?: AbortSignal)`: fetches `/images/finale-sea-backdrop.avif` (falling back to `.webp` if AVIF decode fails) using `fetch(..., { signal })` so `AbortController` and the `20s` timeout cancel cleanly (`AC24`), decodes via `createImageBitmap` (with `HTMLImageElement` fallback), configures `Texture` with `colorSpace = SRGBColorSpace`, and disposes immediately if aborted after decode (`AC21`).
      - Export `createUnderwaterFinale(options)` building `finaleGroup` (`visible = false` initially):
        - Flat unlit backdrop quad (`PlaneGeometry`, `MeshBasicMaterial({ map, toneMapped: false, depthWrite: false, transparent: true })`) placed at `z = -4.5` and sized dynamically via `resize(camera)` to **`1.18×` frustum width and height** so edges never show at `375`, `390`, `768`, or `1280` px even under `±3°` mouse tilt (`AC14`).
        - 4 `#040E17` (`tokens.finaleEdgeMask`) soft-gradient abyssal edge-mask planes around the perimeter (`ShaderMaterial` with `uEdgeColor` + `uOpacity` uniform) guaranteeing zero visible backdrop borders.
        - **Light shimmer shader layer**: transparent `ShaderMaterial` quad (`AdditiveBlending`, `depthWrite: false`, `uTime`, `uOpacity` up to `tokens.finaleShimmerOpacity = 0.42`) rendering drifting caustic interference waves.
        - **Diagonal sun-rays shader layer**: transparent `ShaderMaterial` quad (`AdditiveBlending`, `depthWrite: false`, `uTime`, `uOpacity` up to `tokens.finaleRaysOpacity = 0.36`) rendering 5 gentle swaying volumetric light shafts (`0 KB` video!).
        - **Cyan & violet rim `PointLight`s**: creates `cyanRimLight` (`#3CC8E0`, distance `14`, decay `1.6`) and `violetRimLight` (`#7A5CE0`, distance `14`, decay `1.6`) exposed so `coastalScene.ts` adds them to `scene` **at init with `intensity = 0`** (zero mid-scroll shader recompilation per `threejs-lighting`) and fades them to `tokens.finaleCyanIntensity` (`28`) / `tokens.finaleVioletIntensity` (`22`) when `finaleOpacity > 0`.
        - **Drifting pelagic particles**: `THREE.Points` with `48` (mobile) or `84` (desktop) soft circular shader-rendered bubbles/motes drifting gently upward inside a wrapped volume (`uTime`, `uOpacity`).
        - `update(elapsed, finaleOpacity)` toggles `finaleGroup.visible = finaleOpacity > 0.005`, updates shader uniforms & rim light intensities; `dispose()` frees backdrop texture, geometries, shader materials, and particle buffers.
  - **Test that proves it works**:
    - Run `npm run render:finale-backdrop` and verify `public/images/finale-sea-backdrop.avif` and `.webp` each exist and measure strictly **<= 153,600 bytes (`<= 150 KB`)**.
    - Add unit tests in `tests/scene.test.ts` verifying: backdrop `>= 1.18×` frustum overscan across `375`/`390`/`768`/`1280` px, 4 edge-mask planes, shimmer + sun-ray `uOpacity` uniforms, cyan/violet `PointLight`s at `0` intensity during Story and `28`/`22` during Finale, `48` mobile / `84` desktop particle counts, AVIF→WebP fallback + abort cleanup, and complete `dispose()`.
  - **Acceptance criteria**: AC3, AC14, AC19, AC21, AC24, AC28.

- [ ] **Task 8: Implement desktop-only `EffectComposer` post-processing (`src/client/scene/postProcessing.ts`, `tests/scene.test.ts`)**
  - **Skills & MCP servers followed**: `threejs-performance`, `threejs-materials`, `threejs-fundamentals`, `coding-standards`, `ui-skills` (`cloudai-x/threejs-postprocessing`, `cloudai-x/threejs-shaders`); `context7` (`/mrdoob/three.js` `EffectComposer`, `UnrealBloomPass`, `ShaderPass`, `OutputPass`).
  - **What to change**:
    - Create `src/client/scene/postProcessing.ts` (tree-shaken built-in `three/addons/postprocessing/*`, ADR-5):
      - Export `isDesktopPostProcessingEligible(win): boolean` returning `true` only when `(win.innerWidth || 0) >= 768 && typeof win.matchMedia === 'function' && win.matchMedia('(pointer: fine)').matches`. Mobile renders directly via `renderer.render(scene, camera)` with zero extra render-target passes.
      - Export `createPostProcessing(renderer, scene, camera, width, height, tokens)` constructing:
        - `new WebGLRenderTarget(width, height, { type: HalfFloatType })` passed to `new EffectComposer(renderer, target)` (after `renderer.setPixelRatio(...)`),
        - `RenderPass(scene, camera)` preserving transparent clear alpha (`0`),
        - `UnrealBloomPass(new Vector2(width, height), tokens.bloomStrength [0.2], tokens.bloomRadius [0.45], tokens.bloomThreshold [0.9])`,
        - Alpha-preserving `CoastalGradePass` (`ShaderPass`) that preserves the transparent hero canvas alpha (`IMG.hero-image` at `z: 0` stays crisp behind transparent pixels rather than turning opaque black under `UnrealBloomPass`) by capturing/carrying scene alpha (`baseAlpha`) before bloom and writing `gl_FragColor.a = clamp(baseAlpha + bloomLuminance * 0.35, 0.0, 1.0)`, while applying `tokens.filmGrainIntensity` (`0.07` / `7%` subtle animated grain scaled by pixel alpha) and `tokens.saturationBoost` (`1.08`),
        - `OutputPass()` as the final pass so `ACESFilmicToneMapping` (`exposure: 1.08`) and `SRGBColorSpace` apply once.
      - Expose `{ render(elapsed), setSize(w, h), setPixelRatio(scale), dispose() }`, delegating resize/DPR strictly to `composer.setSize(w, h)` and `composer.setPixelRatio(scale)` (never manually resizing `UnrealBloomPass`), and disposing every pass, auxiliary target, and `composer` in `dispose()`.
  - **Test that proves it works**:
    - Add unit tests in `tests/scene.test.ts` verifying:
      - `isDesktopPostProcessingEligible` returns `true` on desktop (`1280px`, `pointer: fine`) and `false` on mobile (`390px`) or coarse-pointer touch screens.
      - Pass ordering (`RenderPass` → bloom → `CoastalGradePass` → `OutputPass`), alpha-preserving fragment logic, `setSize`/`setPixelRatio` delegation to `EffectComposer`, and complete disposal of all passes and render targets in `dispose()`.
  - **Acceptance criteria**: AC15, AC19, AC21, AC28.

- [ ] **Task 9: Implement adaptive resolution scaling, loosened 4-gate eligibility, and the 30 fps / 3 s safety net (`src/client/scene/adaptiveResolution.ts`, `src/client/sceneEligibility.ts`, `tests/scene.test.ts`)**
  - **Skills & MCP servers followed**: `threejs-performance`, `modern-web-guidance` (`performance`), `coding-standards`.
  - **What to change**:
    - **Update `src/client/sceneEligibility.ts` (Board Note override on `AC22`, ADR-6)**:
      - Remove `'low-cores'` from `FallbackReason` and delete the `navigator.hardwareConcurrency <= 4` check from `evaluate3DEligibility()` so 4-core mid-range phones run the 3D scene with adaptive resolution.
      - Retain the exact 4 initial static fallback gates: `prefers-reduced-motion: reduce`, `navigator.connection?.saveData === true`, `typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2`, and WebGL2/WebGL probe failure (retaining immediate `WEBGL_lose_context` cleanup).
      - Preserve `scheduleDeferredSceneLoad()` untouched (`window.load` + hero settlement with `1500ms` post-load fallback, or first `scroll`; never `requestIdleCallback`, `AC20`).
      - Extend `CoastalSceneModule.mountCoastalScene` to accept an optional `onPerformanceFallback?: () => void` callback wired to `fallback()` in `initCoastalScene()` so a runtime performance fallback executes the exact same zero-CLS disposal and `data-scene-state="fallback"` path as `AC24`.
    - **Create `src/client/scene/adaptiveResolution.ts`**:
      - Export `computeMaxRenderScale(rawDpr, viewportWidth, mobileCap = 1.5, desktopCap = 2.0): number` returning `Math.min(Math.max(1, rawDpr || 1), viewportWidth < 768 ? mobileCap : desktopCap)`.
      - Export `buildRenderScaleLadder(maxScale, floor = 0.75): number[]` returning deduplicated descending steps from `[maxScale, 1.5, 1.25, 1.0, 0.85, 0.75]` bounded to `[floor, maxScale]`.
      - Export `createAdaptiveResolutionController(options)`:
        - Ignores the initial shader warm-up frame and resets sampling windows on `resetWindow()` (called on pause/resume so off-screen or hidden-tab gaps never trigger false step-downs).
        - Evaluates rolling average FPS over active `1.0 s` windows: when `avgFps < stepThreshold` (`50 fps`) and cooldown (`1.5 s`) has elapsed, steps down one rung toward `0.75` floor and invokes `onScaleChange(nextScale)` (never exceeding the active viewport's cap).
        - Once at the `0.75` floor, accumulates sustained active duration while `avgFps < fallbackThreshold` (`30 fps`), resetting if any window recovers to `>= 30 fps`; once sustained duration reaches `fallbackDurationMs` (`3000ms`), invokes `onPerformanceFallback()` once.
        - `updateViewport(rawDpr, viewportWidth)` updates `maxScale` and rebuilds the ladder on resize/orientation change, clamping active scale so it never exceeds the active cap.
  - **Test that proves it works**:
    - Update and expand `tests/scene.test.ts`:
      - Assert `hardwareConcurrency: 4` (and `2`) with WebGL2 + `deviceMemory: 4` + no reduced motion/Save-Data returns `{ eligible: true }` (Board Note override).
      - Assert all 4 static fallback gates (`reduced-motion`, `save-data`, `deviceMemory <= 2`, `no-webgl`) return ineligible and make zero `loadScene` calls.
      - Assert mobile DPR cap (`1.5` on `390px` with `dpr = 3`), desktop DPR cap (`2.0` on `1280px` with `dpr = 3`), progressive step-down below `50 fps` down to `0.75` floor, cap enforcement on resize, and `resetWindow()` pause protection.
      - Assert holding `< 30 fps` at `0.75` floor for `3000ms` calls `onPerformanceFallback()` once and transitions `initCoastalScene` cleanly to `data-scene-state="fallback"`, whereas recovering to `>= 30 fps` before `3000ms` does not fall back.
  - **Acceptance criteria**: AC17, AC22 (Board Override), AC24, AC28.

- [ ] **Task 10: Assemble the v2.1.0 scene runtime in `src/client/scene/coastalScene.ts` (skinned `AnimationMixer`, `fishRig` + `SpotLight`, physical materials & tint, mirror water, finale, mouse tilt, desktop post, 3-target pause/resume, full AC21 disposal)**
  - **Skills & MCP servers followed**: `threejs-fundamentals`, `threejs-animation`, `threejs-loaders`, `threejs-materials`, `threejs-lighting`, `threejs-performance`, `coding-standards`, `ui-skills` (`cloudai-x/threejs-postprocessing`); `context7` (`/mrdoob/three.js`).
  - **What to change**:
    - **Sync `SceneTokens` & `readSceneTokens`**: read all new v2.1.0 `--color-*` and `--motion-scene-*` CSS custom properties (`envIntensity: 1.45`, `scrollDamping: 6.5`, adaptive DPR/FPS thresholds, camera Z/tilt, fish iridescence/eye roughness/spotlight, mirror water reflectivity/flow, post bloom/grain/saturation, finale colors/intensities) and delete obsolete WI-4 token fields.
    - **Remove legacy WI-4 GPU swim shader and `ocean-surface.glb` completely (`AC6`, `AC12`)**: delete `createFishMaterialFromStandard`, `swimUniforms` (`uSwimPhase`, `uSwimAmp`, `uMinZ`, `uSpanZ`), `sea-bream-swim-v1`, `enhanceOceanMaterial`, `oceanUniforms`, `oceanGroup`, and `/models/ocean-surface.glb` fetch.
    - **Parallel asset load (`AC5`, `AC14`, `AC24`)**: load `/models/sea-bream-rigged.glb`, `/models/ceramic-plate.glb` (via shared `LoadingManager` + `GLTFLoader.setMeshoptDecoder(MeshoptDecoder)` with `20s` abort timeout), and `/images/finale-sea-backdrop.{avif,webp}` (via `loadFinaleBackdropTexture` sharing the same `AbortController`) with `Promise.all`.
    - **Two-layer `fishRig`, `AnimationMixer`, & parented `SpotLight` (`AC6`, `AC7`, `AC10`)**:
      - Call `fishGltf.scene.updateMatrixWorld(true)` before `normalizeModelBounds(fishGltf.scene, 1.0, true)` so skinned bind bounds are exact.
      - Create `fishRig = new Group()` containing `normalizedFish.pivot`, `fishSpotLight = new SpotLight(tokens.lightKeyWarm, tokens.fishSpotIntensity, 6.5, 0.55, 0.72, 1.5)` at local `(0.35, 1.35, 0.95)` (`castShadow = false`), and `fishSpotTarget = new Object3D()` at local `(0, 0, 0)` (`fishSpotLight.target = fishSpotTarget`, both added to `fishRig`).
      - Drive `fishGltf.animations[0]` (`Swim`) via `AnimationMixer(normalizedFish.pivot)` with `LoopRepeat`, setting `frustumCulled = false` on every `SkinnedMesh` child and updating `swimAction.setEffectiveWeight(pose.swimWeight)` + `mixer.update(delta)` per frame.
    - **Physical fish materials & underwater tint (`AC11`, ADR-7)**:
      - Upgrade `SeaBreamBody` -> `MeshPhysicalMaterial` (`roughness: 0.34`, `clearcoat: 0.55`, `clearcoatRoughness: 0.18`, `iridescence: 0.42`, `iridescenceIOR: 1.33`, `iridescenceThicknessRange: [120, 420]`), `SeaBreamFins` -> `MeshPhysicalMaterial` (`iridescence: 0.66`, `iridescenceIOR: 1.35`, `roughness: 0.22`, desktop-only `transmission: isDesktop ? 0.88 : 0`, `transparent: true`, `opacity: isDesktop ? 1 : 0.86`), and `SeaBreamEyes` -> `MeshPhysicalMaterial` (`roughness: 0.15`, `clearcoat: 0.9`, `iridescence: 0.48`), disposing replaced source `MeshStandardMaterial`s without disposing shared textures.
      - Lerp pre-allocated `_workTint` between `#FFFFFF` and `tokens.fishUnderwaterTint` (`#8FD2EA`) by `pose.underwaterTint`, applying to body materials (and subtle `0.25` factor to fin materials) for deterministic forward/reverse tint shifts.
    - **Integrate subsystems & lifecycle (`AC8`–`AC18`, `AC21`)**:
      - Mount `createMirrorWater`, `createUnderwaterFinale` (adding `cyanRimLight` and `violetRimLight` permanently to `scene` at `intensity = 0` prior to `compileAsync`), `createAdaptiveResolutionController` (wiring `onScaleChange` to `renderer.setPixelRatio` + `post?.setPixelRatio` and `onPerformanceFallback` to `destroy()` + callback), and desktop-only `createPostProcessing`.
      - Attach `{ passive: true }` `pointermove` listener only when `win.matchMedia('(pointer: fine)').matches` and not reduced-motion, applying `computeBoundedMouseTilt` (`<= 3°`, `~0.3 s` damping) to camera pitch/yaw around the active timeline lookAt; detach in `destroy()`.
      - Observe **three targets** with `IntersectionObserver({ threshold: 0 })`: `.coastal-story-band`, `#visit`, and `.site-footer`. Pause via `renderer.setAnimationLoop(null)` when none of the three is intersecting (visitor is reading opaque `#menu`/`#about`/`#reservations`) or when `doc.hidden === true`; resume via guarded `startLoop()` + `adaptiveResolution.resetWindow()`, snapping damped progress when crossing domains behind the opaque curtain so rapid scrolls or anchor jumps never show stale cross-curtain interpolation.
      - Call `await renderer.compileAsync(scene, camera)` before setting `doc.documentElement.dataset.sceneState = 'active'`.
      - Implement the complete 9-step `destroy()` contract (`02-design.md` Section 6): abort loaders/timers, stop loop, disconnect observers, remove `resize`/`visibilitychange`/`pointermove`/`webglcontextlost` listeners, `mixer.stopAllAction()` + `mixer.uncacheRoot(mixer.getRoot())`, deduplicated `Skeleton.dispose()` across all `SkinnedMesh`es (`Set<Skeleton>`), `mirrorWater.dispose()`, `underwaterFinale.dispose()`, `postProcessing?.dispose()`, `disposeObjectSubtree(scene)`, `envRenderTarget.dispose()`, `timer.dispose()`, `renderer.dispose()`, `renderer.forceContextLoss()`, remove `<canvas>`, and set `doc.documentElement.dataset.sceneState = 'fallback'`.
  - **Test that proves it works**:
    - Update and expand `tests/scene.test.ts` (replacing obsolete WI-4 GPU swim shader & `ocean-surface.glb` assertions) to verify:
      - Loads `/models/sea-bream-rigged.glb` and `/models/ceramic-plate.glb` and **never** fetches `/models/ocean-surface.glb`.
      - Zero occurrences of `uSwimPhase`, `uSwimAmp`, or `sea-bream-swim-v1` in `src/`.
      - `SkinnedMesh` + `AnimationMixer` (`frustumCulled = false`, `swimAction.play()`, weight taper at plate & restore in finale).
      - `SpotLight` and `SpotLight.target` parented to `fishRig`.
      - `MeshPhysicalMaterial` body/fin/eye properties (desktop-only fin `transmission`) + underwater `#8FD2EA` tint shift and deterministic scroll-up reversal.
      - Desktop `pointermove` camera tilt bounded `<= 3°`; coarse-pointer/touch never attaches tilt (`0°`).
      - 3-target `IntersectionObserver` pauses behind opaque `#menu`/`#about`/`#reservations` curtain, resumes on `#visit`/`.site-footer` entry and tab return without duplicate loops.
      - Complete `destroy()` asserts `mixer.stopAllAction`, `mixer.uncacheRoot(lastMixerRoot)`, `skeleton.dispose()`, `mirrorWater.dispose()`, `underwaterFinale.dispose()`, `postProcessing.dispose()`, `envRenderTarget.dispose()`, `timer.dispose()`, `renderer.dispose()`, `renderer.forceContextLoss()`, listener removal, `<canvas>` removal, and `data-scene-state="fallback"`.
      - GLB/backdrop 404, 20s timeout abort, partial init error, and `webglcontextlost` all clean up with zero uncaught rejections.
    - Run `npx vitest run tests/scene.test.ts` and `npm run build` — both exit `0`.
  - **Acceptance criteria**: AC6, AC7, AC8, AC9, AC10, AC11, AC12, AC13, AC14, AC15, AC16, AC17, AC18, AC20, AC21, AC23, AC24, AC28.

- [ ] **Task 11: Update project documentation and author the Implementation artifact (`README.md`, `CHANGELOG.md`, `public/models/README.md`, `docs/factory/WI-5/04-implementation.md`)**
  - **Skills & MCP servers followed**: `definition-of-done`, `threejs-asset-pipeline`, `DESIGN.md`.
  - **What to change**:
    - Update `README.md` to document the v2.1.0 rigged skeletal swim (`scripts/rig-fish.mjs`, `public/models/sea-bream-rigged.glb`), two-layer `fishRig` keyframed scroll timeline (`src/client/scene/scrollTimeline.ts`), planar mirror hero water (`src/client/scene/mirrorWater.ts`), underwater finale (`scripts/render-finale-backdrop.mjs`, `src/client/scene/underwaterFinale.ts`), desktop-only post-processing (`src/client/scene/postProcessing.ts`), and adaptive resolution + 4-gate eligibility & `30 fps / 3 s` runtime safety net (`src/client/scene/adaptiveResolution.ts`, `src/client/sceneEligibility.ts`).
    - Add a `## [Unreleased]` entry in `CHANGELOG.md` summarizing WI-5 user-facing changes (leaving `package.json` `2.1.0` bump, dated `2.1.0` header, and `07-release-notes.md` to Stage 7 Release per `AC30`).
    - Verify `public/models/README.md` logs exact bone count, `Swim` clip length, triangle counts, raw vs optimised vs gzipped byte sizes before and after rigging, `ocean-surface.glb` runtime retirement, and the exact source & licence of `public/images/finale-sea-backdrop.{avif,webp}` (`AC3`, `AC5`).
    - Author `docs/factory/WI-5/04-implementation.md` recording:
      - All 7 Three.js skills read (`threejs-fundamentals`, `threejs-animation`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-materials`, `threejs-lighting`, `threejs-performance`), `modern-web-guidance`, and `DESIGN.md`;
      - Every `context7` lookup made prior to API use and what it returned;
      - Exact bone count, swim clip duration, before/after GLB & backdrop byte sizes, deferred JS delta vs v2.0.0 baseline (`175.76 KB` gz), source & licence of every new/modified asset, and verification output.
  - **Test that proves it works**:
    - Verify every file path, script, bone count, clip duration, and gzipped byte size documented across `README.md`, `CHANGELOG.md`, `public/models/README.md`, and `04-implementation.md` matches the actual repository and `dist/` output, with zero references to `peachweb.io` assets or code (`AC3`).
  - **Acceptance criteria**: AC1, AC3, AC5, AC27, AC30 (prep), Definition of Done.

- [ ] **Task 12: Run full build, payload/JS budget audit, legacy-shader grep, and real-browser smoke check for Code Review & QA handoff**
  - **Skills & MCP servers followed**: `threejs-performance`, `modern-web-guidance` (`performance`, `accessibility`), `definition-of-done`; `chrome-devtools` (short smoke checks; full Stage 6 QA follows).
  - **What to change**:
    - No new feature changes (fix defects only if verification reveals any).
  - **Test that proves it works**:
    - Run `npm run lint:design` (`0` errors, `0` warnings), `npm test` (full Vitest suite exits `0`), and `npm run build` (`tsc --noEmit && vite build` exits `0`).
    - Audit `src/` and `dist/`:
      - `uSwimPhase` / `uSwimAmp` / `sea-bream-swim-v1`: `0` occurrences (`AC6`).
      - `peachweb`: `0` asset, URL, shader, code, or copy occurrences in `src/`, `public/`, `dist/` (`AC3`).
      - `dist/assets/index-*.js`: `0` occurrences of `WebGLRenderer`, `MeshoptDecoder`, `EffectComposer`, or `Reflector` (deferred dynamic import preserved, `AC20`).
      - `dist/assets/coastalScene-*.js` (and any async scene chunks): total gzipped size **<= 215.76 KB** (extra JS **<= +40 KB** gzipped above v2.0.0's `175.76 KB` baseline, `AC19`).
      - `gzip -c dist/models/sea-bream-rigged.glb | wc -c` **<= 307,200 B (`<= 300 KB`)**, combined runtime GLBs (`sea-bream-rigged.glb` + `ceramic-plate.glb`) gzipped **<= 665,600 B (`<= 650 KB`)**, and zero runtime fetches of `ocean-surface.glb` (`AC12`, `AC19`).
      - `dist/images/finale-sea-backdrop.avif` & `.webp` each **<= 153,600 B (`<= 150 KB`)**; looping video total = `0 B` (`<= 300 KB`, `AC19`).
    - Serve `dist/` via `npm run preview` and run short `chrome-devtools` smoke checks at `1280×800` and `390×844` verifying hero mirror reflection + rigged swim, dive roll & blue tint, motionless plated fish in `#catch`, opaque `#menu`/`#about`/`#reservations` curtain pausing `rAF`, underwater finale behind readable `#visit` & `<footer>` scrolling down and back up, reduced-motion static fallback, `0` console/network errors, and `0` horizontal overflow (`scrollWidth <= clientWidth`); hand off to Stage 5 Code Review and Stage 6 QA (`AC29`).
  - **Acceptance criteria**: AC1, AC3, AC6, AC8, AC9, AC12, AC14, AC15, AC16, AC18, AC19, AC20, AC22, AC23, AC24, AC25, AC26, AC27, AC28, AC29 (handoff).

---

## Acceptance Criteria Traceability

| AC | Summary | Covered By |
|---|---|---|
| **AC1** | Stage-by-stage use of required skills & MCP servers | Tasks 1–12 + Stage Log below |
| **AC2** | Stop-and-report gate for tool failure or unclean rigging | Tasks 1, 2, 3, 10 |
| **AC3** | Technique-only IP rule (zero `peachweb.io` assets/code) & provenance logs | Tasks 1, 2, 3, 7, 11, 12 |
| **AC4** | Reproducible build-time spine rigging script (`10–14` bones, `JOINTS_0`/`WEIGHTS_0`) | Tasks 1, 2 |
| **AC5** | Baked seamless `1.2–1.6 s` looping `Swim` clip, meshopt + WebP, `0` validate errors | Tasks 3, 11 |
| **AC6** | Runtime `AnimationMixer` playback & complete removal of WI-4 GPU swim shader | Tasks 10, 12 |
| **AC7** | Two-layer `fishRig` architecture, `DESIGN.md` choreography & `tokens.css` parity | Tasks 4, 5, 10, 12 |
| **AC8** | 5-beat restrained full-page choreography (entrance, drift, dive, plate, finale) | Tasks 5, 10, 12 |
| **AC9** | Deterministic reverse scrolling & non-hijacked native scroll | Tasks 5, 10, 12 |
| **AC10** | `SpotLight` (and aim target) parented to `fishRig` | Task 10 |
| **AC11** | Physical body/fin/eye materials & deterministic underwater blue tint shift | Tasks 2, 10 |
| **AC12** | Hero planar mirror water (`Reflector` + flow maps) replacing `ocean-surface.glb` | Tasks 3, 6, 10, 12 |
| **AC13** | Camera dive tracking & bounded desktop mouse tilt (`<= 3°`, `~0.3 s`; off on touch/reduced motion) | Tasks 5, 10 |
| **AC14** | Underwater finale behind `#visit` & `<footer>` (own backdrop, edge masks, shaders, rim lights, particles, WCAG AA) | Tasks 4, 7, 10, 12 |
| **AC15** | Budget-gated desktop-only `EffectComposer` post-processing (bloom, 7% grain, saturation, alpha preservation) | Tasks 8, 10, 12 |
| **AC16** | Large scene jumps hidden behind opaque `#menu`, `#about`, `#reservations` curtains | Tasks 4, 5, 10, 12 |
| **AC17** | Adaptive resolution (`1.5` mobile / `2.0` desktop cap, `< 50 fps` step-down to `0.75` floor) | Tasks 9, 10 |
| **AC18** | Single shared `<canvas>` & 3-target `IntersectionObserver` / `document.hidden` pause/resume | Tasks 4, 10, 12 |
| **AC19** | Strict budgets (`fish <= 300 KB` gz, `GLBs <= 650 KB` gz, `backdrop <= 150 KB`, `video <= 300 KB`, `extra JS <= +40 KB` gz) | Tasks 1, 3, 6, 7, 8, 12 |
| **AC20** | Cold mobile hero LCP `< 1,000 ms` (`IMG.hero-image`), `CLS = 0.00`, deferred loading | Tasks 4, 9, 10, 12 |
| **AC21** | Complete GPU, `Skeleton`, `AnimationMixer`, water, finale, post & listener disposal | Tasks 6, 7, 8, 10 |
| **AC22** | *(Board Override)* 4 static fallback gates (no `hardwareConcurrency <= 4` block) + `< 30 fps / 3 s` runtime safety net | Tasks 4, 9, 10, 12 |
| **AC23** | Live `prefers-reduced-motion: reduce` toggle disposes cleanly & preserves visible content | Tasks 4, 9, 10, 12 |
| **AC24** | Asset 404/timeout/corrupt payload & `webglcontextlost` zero-error fallback recovery | Tasks 7, 9, 10, 12 |
| **AC25** | JS disabled / missing `IntersectionObserver` renders all sections visibly at `opacity: 1` | Tasks 4, 12 |
| **AC26** | Decorative `aria-hidden` non-tabbable canvas, `0` overflow (`375/390/768/1280`), Lighthouse 100/100/100 | Tasks 4, 12 |
| **AC27** | Preservation of all v2.0.0 nav, drawer, menu, `site.json`/`menu.json`, About, reservations, Visit us, Footer, SEO | Tasks 4, 11, 12 |
| **AC28** | `npm test`, `npm run lint:design`, `npm run build` exit `0` + full Vitest coverage | Tasks 4–10, 12 |
| **AC29** | Real-browser QA screenshots (down & up), cold mobile trace, FPS, `peachweb.io` feel comparison | Task 12 (handoff to Stage 6 QA) |
| **AC30** | Release as `v2.1.0` (`package.json`, `CHANGELOG.md`, `07-release-notes.md`) | Task 11 (`[Unreleased]` prep; Stage 7 Release) |

---

## Exact Commands

```sh
# 1. Install existing dependencies plus WI-5 build-time rigging & image-encoding devDependencies
npm install --include=dev
npm install -D @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions @gltf-transform/cli meshoptimizer sharp

# 2. Rig the Meshy sea bream, bake the 1.4 s Swim clip, validate (0 errors), inspect, and check gzipped budgets
npm run rig:fish
npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb
npx @gltf-transform/cli inspect public/models/sea-bream-rigged.glb
gzip -c public/models/sea-bream-rigged.glb | wc -c
gzip -c public/models/ceramic-plate.glb | wc -c

# 3. Render our own pelagic underwater finale backdrop (AVIF & WebP, each <= 150 KB)
npm run render:finale-backdrop
wc -c public/images/finale-sea-backdrop.avif public/images/finale-sea-backdrop.webp

# 4. Lint DESIGN.md tokens, references, and WCAG contrast (must report 0 errors)
npm run lint:design

# 5. Run the full Vitest unit and DOM regression test suite
npm test

# 6. Typecheck and build the static production bundle (outputs to dist/)
npm run build

# 7. Audit deferred JS chunk size, absence of legacy swim shader, and zero peachweb.io references
gzip -c dist/assets/coastalScene-*.js | wc -c
grep -Rn "uSwimPhase\|uSwimAmp\|sea-bream-swim-v1" src/ dist/ || true
grep -Rin "peachweb" src/ public/ dist/ || true

# 8. Serve the production build locally for Chrome DevTools and Lighthouse verification
npm run preview
```

---

## Stage Tool & Skill Usage Log (Planning — Alex)

- **Skills read**:
  - `.factory/skills/coding-standards/SKILL.md` — enforced repo conventions, small cohesive modules/functions, explicit boundary validation, and zero new runtime dependencies.
  - `.factory/skills/definition-of-done/SKILL.md` — structured task verification tests, documentation updates (`README.md`, `CHANGELOG.md`, `public/models/README.md`), and clean branch delivery.
  - `.factory/skills/design-md/SKILL.md` — verified v2.1.0 `DESIGN.md` token-to-`tokens.css` delta (`46` colors, `72` motion keys, `21` spacing keys, `37` components) and ran `npm run lint:design` (`0` errors, `0` warnings).
  - `.factory/skills/modern-web-guidance/SKILL.md` + `npx -y modern-web-guidance@latest` searches (`"scroll driven animations parallax"`, `"web performance reduced motion accessibility"`) and retrieved guides (`motion`, `performance`, `accessibility`) — applied to preserving top-level `<header>`/`<main>`/`<footer>` landmarks, omitting `tabindex` on `aria-hidden="true"` decorative canvas containers, keeping compositor-only CSS transitions, preserving `fetchpriority="high"` LCP hero delivery, and ensuring reduced-motion static states leave all content visible.
  - Note on `.factory/skills/threejs-*` (`threejs-fundamentals`, `threejs-animation`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-materials`, `threejs-lighting`, `threejs-performance`): these seven skill directories are not mounted under `.factory/skills/` in the Planning worktree (they were read in Architecture & Design per `02-design.md` lines 417–423 and are provisioned to Implementation, Code Review, and QA). To ground this plan in current Three.js r186/r187 rules, we read the matching Three.js skills via `ui-skills` MCP below, and every dedicated task cites its governing Three.js skills per `AC1`.
- **MCP tools called**:
  - `ui-skills:list_skills` — queried the UI skills registry (`887` skills), locating Three.js r186/r187 and motion-performance skills.
  - `ui-skills:get_skill` (`cloudai-x/threejs-fundamentals`, `cloudai-x/threejs-animation`, `cloudai-x/threejs-loaders`, `cloudai-x/threejs-materials`, `cloudai-x/threejs-lighting`, `cloudai-x/threejs-shaders`, `cloudai-x/threejs-postprocessing`, `ibelick/fixing-motion-performance`) — verified and encoded into the task plan: `Timer` + `setAnimationLoop`, `SkinnedMesh.frustumCulled = false`, `AnimationMixer.stopAllAction()` + `uncacheRoot()`, deduplicated `Skeleton.dispose()`, parenting both `SpotLight` and `SpotLight.target` to `fishRig`, keeping finale `PointLight`s at `intensity = 0` to prevent mid-scroll shader recompilation, `ShaderMaterial` `uOpacity` uniform + `#include <tonemapping_fragment>` / `#include <colorspace_fragment>`, `EffectComposer` pass ordering (`RenderPass` → `UnrealBloomPass` → `ShaderPass` → `OutputPass`) with alpha preservation and composer-level `setSize`/`setPixelRatio`, and `fetch` + `AbortSignal` for cancellable backdrop texture loading.
  - Note on `context7`, `chrome-devtools`, `inspo`, and `meshy`: these MCP servers are not mounted in the Planning stage toolset (`inspo` and `context7` were called in Architecture & Design and recorded in `02-design.md`; `context7` is mandated for Task 1 and Implementation/Code Review; `chrome-devtools` is mandated for Task 3/12 smoke checks and Stage 6 QA; `meshy` is not needed in WI-5 per ADR-1 & ADR-4 and Meshy fish rigging is never retried).
