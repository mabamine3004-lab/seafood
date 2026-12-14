# WI-5 Architecture & Design: Cinematic Fish Motion — Rigged Swim, Scroll Choreography, Mirror Water & Underwater Finale

## Context

The v2.0.0 baseline (`src/client/scene/coastalScene.ts`, `src/client/sceneEligibility.ts`, `src/render/page.ts`, `src/styles/main.css`, `src/styles/tokens.css`, `public/models/`) already delivers a deferred single-canvas Three.js sea-to-plate centerpiece using three Meshy GLBs (`sea-bream.glb`, `ceramic-plate.glb`, `ocean-surface.glb`), while preserving cold mobile hero LCP (`< 1,000 ms`, `IMG.hero-image`), `0.00` CLS, WCAG 2.1 AA contrast, Lighthouse 100/100/100, and static fallbacks.

However, inspection of `src/client/scene/coastalScene.ts` and `public/models/README.md` confirms three structural limitations in v2.0.0:
1. **Stiff GPU-bent swimming**: Because Meshy `check_rigging` (`01a264c3-8196-72a9-9176-27abcd38c88c`) returned `unsupported_body_type` for fish, `sea-bream.glb` has zero bones (`ANIMATIONS: No animations found`) and is deformed by a single-wave `onBeforeCompile` vertex hook (`uSwimPhase`, `uSwimAmp`, `sea-bream-swim-v1`). The whole body bends as one sheet without independent spine propagation, head yaw, tail flick, or fin flutter.
2. **Simple path & abrupt end**: `fishGroup` follows a single quadratic Bézier from hero sea to `.catch-stage`, then the 3D scene stops after `#catch`, leaving `#visit` and `<footer>` without a closing coastal atmosphere.
3. **Opaque static water & fixed DPR**: `ocean-surface.glb` is a semi-transparent vertex-displaced patch without true planar reflection of the swimming fish, and `renderer.setPixelRatio(Math.min(dpr, 2))` lacks adaptive resolution stepping on mid-range mobile GPUs.

### Reference Study: `https://peachweb.io` (Technique Only — AC1, AC3)

We opened `https://peachweb.io` in headless Chromium (`1280×800`) and captured scroll states from `0%` through `15%`, `35%`, `55%`, `80%`, and `100%` (total `scrollHeight: 10066px`, single `1280×800` `<canvas>`). Directly observed motion and composition techniques:

1. **Hero (`0%` scroll)**: A single full-viewport `<canvas>` renders a multi-material rigged fish swimming continuously in place above a planar reflective water surface (`Reflector` / `Water2`-style) that casts a crisp, softly rippled inverted reflection directly beneath the fish. Copy anchors in the lower-left clearing while the fish commands open center-right space.
2. **Opaque mid-page sections (`15%–80%` scroll)**: Solid dark DOM sections (`0%` transparency) scroll smoothly over the underlying WebGL canvas, hiding large camera drops and scene-state switches so the visitor never sees raw camera jumps or empty flashes.
3. **Underwater finale (`100%` scroll)**: Behind the footer, a flat unlit deep-sea backdrop fills the frame without visible edges, layered with diagonal volumetric sun rays, subtle water-surface shimmer, cyan and violet rim lights sculpting the fish silhouette, and sparse suspended particles, while footer columns sit cleanly below/around the fish with unobstructed readability.

**How Salt & Tide v2.1.0 adapts these techniques (without copying assets, shaders, code, or copy)**:
- Replace `peachweb.io`'s heavy neon/purple aesthetic and ~3 MB multi-video payload with our restrained coastal editorial palette (`#071724`, `#0D2235`, `#F6F7F5`, `#B83E25`, `#F3A18B`), calm restaurant pacing, and strict `<= 650 KB` GLB / `<= 150 KB` backdrop / `0 KB` video budgets.
- Keep `IMG.hero-image` as the immediate `opacity: 1` LCP element (`< 1,000 ms`) and preserve deferred Three.js loading (`AC20`).
- Use zero models, textures, HDRs, videos, shaders, code, or text from `peachweb.io`.

### Existing `sea-bream.glb` Geometry Inspection

Inspecting `public/models/sea-bream.glb` via `@gltf-transform/cli` and `@gltf-transform/core`:
- **Geometry**: `7,200` triangles, `5,280` vertices (`u16` indices), `1` mesh, `1` primitive, `1` opaque double-sided material (`baseColorTexture`, `normalTexture`, `metallicRoughnessTexture` at `768×768` WebP: `87.13 KB`, `15.91 KB`, `9.58 KB`).
- **Bounds & orientation**: Axis-aligned along `Z` (`X ∈ [-0.05716, +0.05690]`, `Y ∈ [0, 0.200]`, `Z ∈ [-0.22466, +0.22429]`). Snout/head faces `+Z`; forked tail faces `-Z`.
- **Compression**: `EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp`; `176,012 B` on disk (`166,785 B` / `162.9 KB` gzipped).

### Verified External APIs (`context7`)

- **Three.js (`/mrdoob/three.js`, matching `three@^0.187.0` in `package.json`)**:
  - **Skinning & `AnimationMixer`**: `SkinnedMesh.skeleton.dispose()` frees the internal bone texture; `mixer.stopAllAction()` must precede `mixer.uncacheRoot(root)`. Set `skinnedMesh.frustumCulled = false` so skeletal tail deformation never triggers edge culling.
  - **`Water2` (`three/addons/objects/Water2.js`) & `Reflector`**: `Water` (in `Water2.js`) wraps `Reflector` + `Refractor` (`WebGLRenderTarget`s) and dual normal maps (`tNormalMap0`, `tNormalMap1`). Critical pitfall verified in `three@0.187.0/examples/jsm/objects/Water2.js`: `Water2` defaults to fetching `textures/water/Water_1_M_Normal.jpg` and `Water_2_M_Normal.jpg` (which would 404 unless supplied!) and defines **no `dispose()` method** on `Water` itself. Therefore, we will supply procedural `DataTexture` normal maps and explicitly expose/call disposal of the internal `Reflector` (`reflector.dispose()`) and `ShaderMaterial` + normal maps. Even better, for hero mirror water over `#071724` dark marine space (where the fish swims *above* the water and no submerged 3D seabed exists below it), using `Reflector` + a `Water2`-style dual-scrolling normal/flow shader avoids the redundant `Refractor` render pass (cutting mirror-water render-target cost in half while delivering the exact `Water2` flowing planar mirror reflection of the fish!).
  - **`MeshPhysicalMaterial`**: Supports `clearcoat`, `iridescence`, `iridescenceIOR`, `iridescenceThicknessRange`, and `transmission`. Per `threejs-performance`, `transmission > 0` triggers an extra opaque scene render pass, so fin `transmission` is enabled on desktop only (`0` on mobile) and kept off on the body.
  - **Post-processing**: `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `OutputPass`, and `ShaderPass` from `three/addons/postprocessing/`.
- **`@gltf-transform` (`/donmccurdy/gltf-transform`)**:
  - `Document` provides `createSkin()`, `skin.addJoint(node)`, `skin.setInverseBindMatrices(accessor)`, `node.setSkin(skin)`, `primitive.setAttribute('JOINTS_0', ...)` (`Uint16Array` or `Uint8Array` VEC4), `primitive.setAttribute('WEIGHTS_0', ...)` (`Float32Array` VEC4), `createAnimation()`, `createAnimationChannel()`, and `createAnimationSampler()`.
  - `quantize({ normalizeWeights: true })` (from `@gltf-transform/functions`) normalizes `WEIGHTS_0` cleanly so `validate` passes with `0` errors.
- **`Lenis` (`/darkroomengineering/lenis`)**:
  - Verified `LenisOptions` (`autoRaf`, `lerp`, `respectReducedMotion`), `lenis.raf(time)`, and `lenis.destroy()`. Evaluated in **ADR-2** below.

### Touched System Scope

- **Updated in this Design stage**:
  - `DESIGN.md` — v2.1.0 design system, 7 new underwater/finale/scrim tokens, updated `scene-*` tokens, `map-placeholder-finale` / `coastal-finale-band` / `finale-*` components, and full Keyframe Choreography Table (linted with `npx -y @google/design.md lint DESIGN.md`: `0` errors, `0` warnings).
  - `docs/factory/WI-5/02-design.md` — this architecture & design document.
- **Added / Modified in Implementation (`WI-5`)**:
  - `scripts/rig-fish.mjs` (new) — reproducible build-time Node rigging script (`@gltf-transform`) that rigs `public/models/sea-bream.glb`, partitions body/fin/eye materials, bakes the looping `1.4 s` swim clip, compresses with `quantize` + `meshopt` + WebP, and validates `0` errors.
  - `scripts/render-finale-backdrop.mjs` (new, dev-only build/asset helper) — renders our own calm deep-ocean backdrop (`public/images/finale-sea-backdrop.avif` and `.webp`) from our own Three.js underwater light-field scene (zero external/peachweb assets).
  - `public/models/sea-bream-rigged.glb` (new) & `public/models/README.md` (updated with bone count, clip duration, triangle count, raw vs optimised/gzipped sizes, and backdrop provenance/licence).
  - `public/images/finale-sea-backdrop.avif` & `public/images/finale-sea-backdrop.webp` (new, `<= 150 KB`).
  - `src/styles/tokens.css`, `src/styles/main.css` — mirror all new `DESIGN.md` tokens; convert `.coastal-canvas-stage` to a fixed viewport backdrop behind story and finale bands (`z-index: 1`), set `#menu`, `#about`, `#reservations` as opaque curtains (`z-index: 4`), and style `.coastal-finale-band` (`#visit` + `<footer>`) with translucent scrims (`finale-card-surface`) and WCAG AA contrast.
  - `src/render/page.ts` — keep semantic `<header>`, `<main>`, and `<footer>` landmarks intact; move `.coastal-canvas-stage` out as a shared decorative sibling inside `<main>` (or top-level decorative wrapper before `.coastal-story-band`), wrap `#visit` and `<footer>` styling hooks in `.coastal-finale-band` / `.finale-surface` containers without altering any copy, links, or IDs.
  - `src/client/sceneEligibility.ts` — update `evaluate3DEligibility` per **Board Note** (remove `hardwareConcurrency <= 4` rejection, keeping WebGL, `deviceMemory <= 2`, `saveData`, and `prefers-reduced-motion: reduce`), add `computeGlobalScrollRegions()` helpers, and pass runtime fallback hook for the `30 fps / 3 s` safety net.
  - `src/client/scene/scrollTimeline.ts` (new) — typed keyframe choreography table (`STORY_KEYFRAMES`, `FINALE_KEYFRAMES`), deterministic forward/reverse evaluator, and eased interpolation.
  - `src/client/scene/mirrorWater.ts` (new) — planar `Reflector` + `Water2`-style dual-normal flow-map shader + subtle inverted underwater view surface + full disposal.
  - `src/client/scene/underwaterFinale.ts` (new) — flat overscanned sea backdrop quad, `#040E17` abyssal edge-mask planes, GLSL shimmer & diagonal sun-ray layers, cyan/violet rim `PointLight`s, and sparse drifting particles + full disposal.
  - `src/client/scene/postProcessing.ts` (new) — desktop-only `EffectComposer` (`RenderPass`, alpha-preserving `UnrealBloomPass`, `CoastalGradePass` film grain + saturation, `OutputPass`) + full disposal.
  - `src/client/scene/adaptiveResolution.ts` (new) — rolling FPS monitor, `min(dpr, 1.5)` mobile / `min(dpr, 2)` desktop caps, progressive step-down below `50 fps` to `0.75` floor, and `30 fps` for `3 s` runtime fallback trigger.
  - `src/client/scene/coastalScene.ts` — remove legacy WI-4 GPU swim shader (`onBeforeCompile` `uSwimPhase`/`uSwimAmp`/`sea-bream-swim-v1`) and `ocean-surface.glb` load; mount `sea-bream-rigged.glb` inside `fishRig` with `AnimationMixer`, parented `SpotLight`, physical body/fin/eye materials + underwater tint uniform/color lerp, bounded `<= 3°` mouse tilt (`~0.3 s` damping, off on touch/reduced motion), 3-target `IntersectionObserver` pause/resume, and full AC21 disposal.
  - `tests/design.test.ts`, `tests/scene.test.ts`, `tests/render.test.ts` — verify new tokens, 4-gate eligibility + `30 fps / 3 s` fallback, rigged `SkinnedMesh` + absence of legacy swim shader, reverse-scroll keyframe determinism, adaptive resolution bounds, mouse tilt clamping, and complete disposal.
- **Unchanged**:
  - `src/data/site.json`, `src/data/menu.json`, `src/types/restaurant.ts`, `src/render/seo.ts`, `src/render/escape.ts`, `src/services/booking.ts`, `src/client/nav.ts`, `src/client/reveal.ts`, `src/client/reservation.ts`, `src/client/motion.ts`.

---

## Design

### Architecture Overview

```text
DESIGN.md (v2.1.0 single source of truth)
   │
   ├──▶ Build-time Asset Pipeline (Node scripts, committed)
   │      ├── scripts/rig-fish.mjs (@gltf-transform)
   │      │     └── sea-bream.glb ──▶ sea-bream-rigged.glb (12 spine + 3 fin bones, 1.4s Swim clip)
   │      └── scripts/render-finale-backdrop.mjs (Three.js headless render)
   │            └── finale-sea-backdrop.{avif,webp} (flat pelagic backdrop, <= 150 KB)
   │
   ├──▶ Static HTML & CSS (vite.config.ts -> src/render/page.ts + tokens.css + main.css)
   │      ├── <header id="site-header"> (z: 10)
   │      ├── <div class="coastal-canvas-stage" aria-hidden="true"> (position: fixed; z: 1)
   │      │     └── <canvas class="coastal-canvas"> (1 shared WebGLRenderer, alpha: true)
   │      └── <main>
   │            ├── .coastal-story-band
   │            │     ├── #home (z: 0 img.hero-image LCP -> z: 2 scrims -> z: 3 hero copy)
   │            │     └── #catch (z: 3 .catch-copy + .catch-stage / static plated fallback)
   │            ├── #menu (#F6F7F5), #about (#EFE9DF), #reservations (#EFE9DF) [z: 4 opaque curtain]
   │            └── .coastal-finale-band (#071724)
   │                  ├── #visit (z: 2 finale-scrim -> z: 3 details & finale-surface map card)
   │                  └── <footer> (z: 2 finale-scrim -> z: 3 brand, hours, social links)
   │
   └──▶ Deferred Client Runtime (src/main.ts — zero synchronous `three` import)
          └── initCoastalScene() [src/client/sceneEligibility.ts]
                ├── 4-Gate Check (no WebGL | deviceMemory<=2 | saveData | reduced-motion)
                │     └── Fail: zero Three.js/GLB requests; static hero, plate & finale
                └── Pass -> After load + hero settlement (1500ms fallback) OR first scroll:
                      └── import('./scene/coastalScene')
                            ├── scrollTimeline.ts (fishRig + camera keyframe interpolation)
                            ├── mirrorWater.ts (hero Reflector + Water2 flow-map surface)
                            ├── underwaterFinale.ts (backdrop + GLSL rays/shimmer + cyan/violet rims + particles)
                            ├── postProcessing.ts (desktop-only EffectComposer: bloom + 7% grain)
                            └── adaptiveResolution.ts (1.5/2.0 cap -> 0.75 floor; <30fps/3s -> clean fallback)
```

### 1. Build-Time Spine Rigging & Baked Swim Clip (`scripts/rig-fish.mjs` — `AC4`, `AC5`)

Because `sea-bream.glb` is already compressed with `KHR_mesh_quantization` and `EXT_meshopt_compression`, `scripts/rig-fish.mjs` executes an exact deterministic `@gltf-transform` pipeline:

1. **Decode & Dequantize**: Read `public/models/sea-bream.glb` via `NodeIO` with `ALL_EXTENSIONS` and `MeshoptDecoder`. Run `dequantize()` before reading vertex coordinates so `POSITION` values are exact floating-point model-space meters (`Z ∈ [-0.22466, +0.22429]`, snout at `+Z`, tail fork at `-Z`), and bake any root node scale/translation into vertices.
2. **Material Separation (Body, Fins, Eyes — `AC11`)**: Partition triangles into 3 primitives on the single `Mesh` sharing the exact same `POSITION`/`NORMAL`/`TEXCOORD_0` accessors (or clean sub-index buffers) and shared WebP textures (`dedup` keeps textures stored once!):
   - **`SeaBreamEyes`**: vertices with `z >= +0.135`, `y >= 0.115`, `|x| >= 0.022` (compact spherical eye regions near the head).
   - **`SeaBreamFins`**: vertices outside the elliptical torso hull along the dorsal crest (`y > bodyTop(z) * 0.90` for `z ∈ [-0.14, +0.06]`), pectoral side flares (`|x| > bodyHalfWidth(z) * 1.15` for `z ∈ [+0.01, +0.10]`), ventral/anal fins (`y < bodyBottom(z) * 1.05` for `z ∈ [-0.14, +0.08]`), and forked tail fin (`z <= -0.155`).
   - **`SeaBreamBody`**: all remaining triangles.
   *(Implementation verifies triangle assignment masks cleanly with zero gaps or misclassified flank faces; if any fin seam looks jagged, `SeaBreamFins` falls back gracefully to dorsal/pectoral vertex masks or `SeaBreamBody` + `SeaBreamEyes` without tearing.)*
3. **Spine Bone Chain (`12` Spine Bones + `3` Optional Fin Flutter Bones)**:
   - Place `12` spine joints evenly from snout (`z = +0.205`) to tail fork (`z = -0.215`) along centerline `(x = 0, y = spineCenterY(z))` as a parent-to-child hierarchy: `FishRoot` → `Spine_00` (head) → `Spine_01` → ... → `Spine_11` (tail fork).
   - Optionally parent `Fin_Pectoral_L` (`+X` side at `z = +0.065`), `Fin_Pectoral_R` (`-X` side at `z = +0.065`), and `Fin_Dorsal` (`+Y` crest at `z = -0.02`) to `Spine_03` / `Spine_05` if fin vertex masks isolate cleanly (> 95% fin-only weight coherence).
4. **Smooth Skin Weights (`JOINTS_0`, `WEIGHTS_0`)**:
   - For each vertex $v$, compute normalized spine parameter $s \in [0, 1]$ from head (`0`) to tail (`1`).
   - Assign up to 4 nearest spine bones using a Gaussian / cubic-bspline falloff kernel ($\sigma = 1.35$ bone spacings) so neighbouring bones blend smoothly without rigid kinks.
   - Blend fin-isolated vertices smoothly (`70%` fin bone + `30%` nearest spine bone) when fin bones are enabled.
   - Normalize every 4-weight tuple so $\sum w_i = 1.0$ exactly (`Float32Array` before `quantize({ normalizeWeights: true })`).
   - Compute exact column-major `4×4` `inverseBindMatrices` (`Float32Array` of `16 * jointCount` floats) from each joint's world bind matrix (`makeTranslation(jointWorldPos).invert()`).
5. **Baked Seamless `1.4 s` Swim `AnimationClip` (`Swim`)**:
   - Sample `42` keyframes at `30 fps` (`t ∈ [0, 1.4]`, where `t = 1.4` duplicates `t = 0.0` exactly for seamless `LoopRepeat`).
   - Travelling sinusoidal wave along spine index $k \in [0, 11]$:
     - Phase: $\phi_k(t) = 2\pi \cdot \frac{t}{1.4} - k \cdot 0.42$
     - Amplitude envelope: $A(k) = \text{mix}(0.012, 0.24, (k / 11)^{1.65})$ radians (head bone `Spine_00` yaw constrained to `±0.7°` / `0.012 rad` for stability; tail-fin joint `Spine_11` peaks at `±13.7°` / `0.24 rad` flick).
     - Optional fin flutter: `Fin_Pectoral_L`/`R` gentle `±5°` phase-offset feathering (`sin(2π t / 1.4 + 0.8)`), `Fin_Dorsal` `±3.5°` counter-roll.
     - Encode each joint's Euler `rotation.y` (or `z` roll for pectorals) as unit quaternions (`[qx, qy, qz, qw]`) in `LINEAR` interpolation `AnimationSampler`s (42 dense samples/sec gives smooth spline playback after `meshopt` quantization).
6. **Compress & Validate**:
   - Transform with `prune()`, `dedup()`, `quantize({ normalizeWeights: true })`, and `meshopt({ encoder: MeshoptEncoder, level: 'high' })`, preserving `EXT_texture_webp` `768×768` textures (or `512×512` normal/roughness if needed to stay well below `300 KB` gzipped).
   - Run `@gltf-transform/cli validate public/models/sea-bream-rigged.glb` -> must exit `0` with `0` errors.
   - **AC2 Quality Gate**: Implementation inspects the rendered rigged swim pose in Chromium (head-on, side, and tail-peak) before moving on; if any mesh tearing or detached fins appear, stop and report with screenshots.

### 2. Two-Layer Motion & Keyframed Scroll Timeline (`src/client/scene/scrollTimeline.ts` — `AC6`–`AC9`)

- **Two-Layer Hierarchy**:
  ```text
  scene
   └── fishRig (THREE.Group — driven by scrollTimeline.ts)
         ├── fishModelPivot (normalized SkinnedMesh + Skeleton; driven by AnimationMixer)
         ├── fishSpotLight (THREE.SpotLight, intensity: 20, penumbra: 0.72, angle: 0.55)
         └── fishSpotTarget (THREE.Object3D at local (0, 0, 0), assigned to fishSpotLight.target)
  ```
- **Removal of WI-4 GPU Swim Shader (`AC6`)**:
  - Delete `createFishMaterialFromStandard`, `swimUniforms` (`uSwimPhase`, `uSwimAmp`, `uMinZ`, `uSpanZ`), and `sea-bream-swim-v1` completely.
  - `AnimationMixer` plays `fishGltf.animations[0]` (`Swim`, `LoopRepeat`) continuously. During the Catch of the Day landing (`p ∈ [0.68, 0.88]`), `swimAction.setEffectiveWeight(swimWeight)` smoothly tapers skeletal swimming down to `0` (`0` = resting motionless on the garnished ceramic plate), then ramps smoothly back up to `0.85` behind the opaque curtain before entering `#visit` (`finale`).
- **Scroll Domain Mapping & Smooth Tracking (`AC9`)**:
  - Native browser scrolling stays 100% intact (no wheel interception, no `overflow: hidden` traps).
  - Each frame reads DOM layout bounds via two independent normalized cursors:
    1. **Story progress (`p ∈ [0, 1]`)**: Existing `computeStoryScrollProgress(heroHeight, catchRect.top, settleTop)` mapping `#home` (`0`) to `#catch` plated settle (`1`).
    2. **Finale progress (`f ∈ [0, 1]`)**:
       $$f = \text{clamp}\left(\frac{\text{viewportHeight} - \text{visitRect.top}}{\text{visitRect.height} + \text{footerRect.height}}, 0, 1\right)$$
       At `#visit` entry (`visitRect.top >= viewportHeight`), `f = 0`; as `#visit` and `<footer>` scroll into view down to the page bottom, `f` advances smoothly to `1`.
    3. **Region state (`'story' | 'curtain' | 'finale'`)**:
       - While `storyVisible` (`catchRect.bottom > 0`), active domain is `'story'`.
       - While both `#catch` is above the viewport (`catchRect.bottom <= 0`) AND `#visit` is below the viewport (`visitRect.top >= viewportHeight`), active domain is `'curtain'` (opaque `#menu` / `#about` / `#reservations` cover the canvas and the render loop pauses).
       - Once `#visit` reaches the viewport (`visitRect.top < viewportHeight`), active domain is `'finale'`.
  - Both `currentStoryP` and `currentFinaleF` are damped toward `targetStoryP` / `targetFinaleF` via `MathUtils.damp(..., tokens.scrollDamping, delta)` (`lambda = 6.5`), and snapped cleanly when entering a newly visible domain from behind the opaque curtain so rapid scrollbar drags or anchor clicks (`#visit`, `#home`) never show stale interpolation across the curtain!
- **Typed Keyframe Evaluator**:
  - `STORY_KEYFRAMES` and `FINALE_KEYFRAMES` are sorted `readonly Keyframe[]` tables matching the Choreography Table in `DESIGN.md`.
  - `evaluateTimeline(keyframes, progress, isWide, plateTargetPos, plateScale)` performs pure piecewise `smoothstep` / cubic ease-in-out interpolation (with quaternion SLERP / continuous angle lerp) with **zero per-frame object allocations**, guaranteeing exact deterministic output for any `progress` reached forward or backward.

### 3. Single Shared Fixed Stage & Hidden Scene Transitions (`AC16`, `AC18`, `AC20`)

To render one shared `<canvas>` across both the top story (`#home`, `#catch`) and the bottom finale (`#visit`, `<footer>`) without ever creating a second `<canvas>` or wrapping `<header>`/`<main>`/`<footer>` awkwardly:

- **DOM & CSS Structure**:
  - `.coastal-canvas-stage` (`aria-hidden="true"`, `pointer-events: none`) uses `position: fixed; inset: 0; inline-size: 100%; block-size: 100vh; block-size: 100svh; z-index: 1; overflow: hidden;` (still `0.00` CLS and `display: none` under `@media (prefers-reduced-motion: reduce)` or `data-scene-state="fallback"`).
  - `#home` (`z-index: auto`) keeps `img.hero-image` at `z-index: 0`, hero scrims at `z-index: 2`, and `.hero-content` at `z-index: 3`, over `.coastal-story-band` (`background: transparent` once active, or `var(--color-primary-deep)` base behind `.hero-image`). Wait: for `#home` (`img.hero-image` at `z: 0`) to sit *behind* the fixed canvas (`z: 1`), `.coastal-story-band` must NOT paint an opaque background over `z: 1`! Putting the `#071724` base background on `body` / `.coastal-story-band::before` at `z-index: 0` (or keeping `#catch` transparent over `#071724` while `#menu`/`#about`/`#reservations` carry `position: relative; z-index: 4` with their own opaque `background: var(--color-surface)` / `var(--color-surface-warm)`) ensures:
    - At `#home` (`z: 0` hero image, `z: 1` fixed canvas, `z: 2` hero scrims, `z: 3` hero copy): exact same visual stack as v2.0.0!
    - At `#catch` (`z: 1` fixed canvas over `#071724` deep ground, `z: 3` `.catch-grid`): exact same visual stack as v2.0.0!
    - At `#menu`, `#about`, `#reservations` (`position: relative; z-index: 4; background: ...`): **100% opaque solid curtain** completely hiding the `z: 1` fixed canvas!
    - At `.coastal-finale-band` (`#visit` + `<footer>`, `position: relative` with `z-index: 2` `.finale-scrim` and `z: 3` content containers over transparent section ground): when `data-scene-state="active"`, the `z: 1` fixed canvas shows the underwater finale seamlessly behind `#visit` and `<footer>`! When `data-scene-state` is `'loading'` or `'fallback'`, `.coastal-finale-band` renders clean opaque `#071724` / `#0D2235` static backgrounds so fallback visitors see crisp, high-contrast Visit Us and Footer bands with zero layout shift.
- **Pause/Resume Lifecycle (`AC18`)**:
  - `IntersectionObserver` observes three targets: `.coastal-story-band`, `#visit`, and `.site-footer` (`threshold: 0`).
  - `anySceneRegionInView = storyInView || visitInView || footerInView`.
  - Whenever `!anySceneRegionInView` (visitor is reading `#menu`, `#about`, or `#reservations`) or `doc.hidden === true`, `stopLoop()` calls `renderer.setAnimationLoop(null)` so `0` GPU frames run while occluded or hidden.

### 4. Lighting, Materials, Mirror Water, Camera Tilt, Underwater Finale, & Post-Processing (`AC10`–`AC15`)

- **Parented `SpotLight` (`AC10`)**:
  - `fishSpotLight = new SpotLight(tokens.lightKeyWarm, tokens.fishSpotIntensity, 6.5, 0.55, 0.72, 1.5)` added to `fishRig` at local `(0.35, 1.35, 0.95)`, targeting `fishSpotTarget` at `(0, 0, 0)` (also a child of `fishRig`). `castShadow = false` (key `DirectionalLight` keeps the single `1024×1024` shadow map for the plate).
- **Physical Fish Materials & Underwater Tint (`AC11`)**:
  - Upgrade `SeaBreamBody` to `MeshPhysicalMaterial`: `roughness: 0.34`, `clearcoat: 0.55`, `clearcoatRoughness: 0.18`, `iridescence: 0.42`, `iridescenceIOR: 1.33`, `iridescenceThicknessRange: [120, 420]`, preserving `map`, `normalMap`, `roughnessMap`, `metalnessMap`.
  - `SeaBreamFins`: `MeshPhysicalMaterial` with `iridescence: 0.66`, `iridescenceIOR: 1.35`, `roughness: 0.22`, and `transmission: isDesktop ? 0.88 : 0` (plus `transparent: true, opacity: isDesktop ? 1 : 0.86` so mobile skips the costly transmission double-pass while still showing translucent iridescent fins!).
  - `SeaBreamEyes`: `MeshPhysicalMaterial` with `roughness: 0.15`, `clearcoat: 0.9`, `iridescence: 0.48`.
  - **Underwater tint shift**: A pre-allocated `Color` (`_workTint`) lerps smoothly from `#FFFFFF` (above water / plated) to `tokens.fishUnderwaterTint` (`#8FD2EA`) by `underwaterTint ∈ [0, 1]` and applies to `bodyMaterial.color` (and subtle `0.25` multiplier on `finMaterial.color`), reversing deterministically on scroll up.
- **Hero Mirror Water (`src/client/scene/mirrorWater.ts` — `AC12`)**:
  - Create a wide horizontal `PlaneGeometry(14, 9)` positioned just beneath the hero fish (`y = -0.36` desktop, `y = +0.08` mobile, or dynamically aligned below hero fish `y - 0.31`), using `Reflector` (`textureWidth: isMobile ? 256 : 512`, `textureHeight: isMobile ? 256 : 512`, `multisample: 0`, `clipBias: 0.003`) paired with a `Water2`-style dual-scrolling normal shader (`flowDirection: (0.7, 0.35)`, `flowSpeed: 0.018`, `reflectivity: 0.58`, deep Atlantic tint `#0E4A5C` + refraction highlight `#2D8EA0`, plus smooth radial/edge alpha fade into `#071724` so the water plane never shows hard borders!).
  - Normal maps (`normalMap0`, `normalMap1`) are generated procedurally once at scene init as seamless `128×128` tileable `DataTexture` wave-normal maps (zero network requests, zero `Water2` default-path 404s, fully disposed in `destroy()`).
  - Include a subtle downward-facing caustic shimmer plane (`y = -0.37`, `BackSide` / upward-angled view during dive `p ∈ [0.22, 0.55]`) so the dive transition passes visibly through a shimmering water ceiling before reaching the plate.
- **Camera Dive & Bounded Mouse Tilt (`AC13`)**:
  - Base camera `(x, y, z)` and `lookAtY` interpolate smoothly along the active keyframe timeline (`z: 6.2 → 5.0 → 5.8`, dipping `y` slightly during the dive).
  - On fine-pointer desktop (`win.matchMedia('(pointer: fine)').matches && !reducedMotion`), `pointermove` updates `targetTiltX` / `targetTiltY` normalized from `[-1, 1]` viewport coordinates, clamped strictly to `±3°` (`MathUtils.degToRad(3) = 0.05236 rad`) and damped via `MathUtils.damp(..., 10, delta)` (~`0.3 s` exponential settle). Touch/coarse-pointer devices and reduced-motion never attach `pointermove` and keep tilt at `0°`.
- **Underwater Finale (`src/client/scene/underwaterFinale.ts` — `AC14`)**:
  - `finaleGroup` (`visible = false` during Story / Curtain, toggled cleanly behind opaque middle sections):
    - **Flat Backdrop Quad**: `PlaneGeometry` scaled to `1.18×` frustum width/height (`z = -4.5`), `MeshBasicMaterial` (`toneMapped: false`, `depthWrite: false`) displaying `public/images/finale-sea-backdrop.avif`/`.webp` (our own rendered pelagic sea image, `<= 150 KB`).
    - **Abyssal Edge-Mask Planes**: 4 soft gradient edge planes (`#040E17` → transparent) around the viewport perimeter so backdrop borders can never show at `375`, `390`, `768`, or `1280` px even under `±3°` camera tilt.
    - **Light Shimmer & Sun Rays Shader Layers**: 2 lightweight transparent `ShaderMaterial` quads (`depthWrite: false`, `AdditiveBlending` with soft alpha):
      - `shimmerLayer` (`opacity: 0.42`): animated multi-octave caustic interference waves drifting near the top third.
      - `sunRaysLayer` (`opacity: 0.36`): 5 soft diagonal volumetric light shafts descending from top-left to bottom-right with gentle sway (`0 KB` extra media!).
    - **Cyan & Violet Rim Point Lights**: 2 `PointLight`s (`#3CC8E0` intensity `28` left-above, `#7A5CE0` intensity `22` right-below) kept permanently in `scene` with `intensity = 0` during Story and faded cleanly up to `28`/`22` during Finale (preventing shader recompilation mid-scroll per `threejs-lighting`!).
    - **Drifting Pelagic Particles**: `Points` with `48` (mobile) or `84` (desktop) soft circular sprite particles drifting upward in a deterministic GPU/CPU wrap volume.
- **Desktop-Only Post-Processing (`src/client/scene/postProcessing.ts` — `AC15`)**:
  - Enabled **only** on desktop (`win.innerWidth >= 768 && win.matchMedia('(pointer: fine)').matches`), omitted on mobile (`renderer.render(scene, camera)` directly).
  - Pipeline: `EffectComposer` (with `HalfFloatType` `WebGLRenderTarget`) → `RenderPass(scene, camera)` → `UnrealBloomPass(res, 0.2, 0.45, 0.9)` → `ShaderPass(CoastalGradeShader)` (adds `7%` temporal/screen film grain + `1.08` saturation boost, **preserving scene alpha** so `img.hero-image` shows cleanly behind transparent hero pixels!) → `OutputPass()`.
  - Note: During `#home` (`p < 0.25`), hero poster `img.hero-image` sits at `z: 0` behind the `alpha: true` canvas. Standard `EffectComposer` + `UnrealBloomPass` sets alpha to `1.0` unless the render target preserves alpha and `CoastalGradeShader` writes `gl_FragColor.a = texel.a;` (or `EffectComposer` activates cleanly with `scene.background` / alpha-preserving pass). We explicitly design `CoastalGradeShader` + `UnrealBloomPass` composition to preserve source alpha (`alpha = clamp(baseAlpha + bloomLuminance * 0.35, 0.0, 1.0)`) and verify in QA that `#home` poster + `#catch` + `#visit` render identically with and without post-processing.

### 5. Adaptive Resolution, Eligibility & 30 fps Safety Net (`src/client/scene/adaptiveResolution.ts` — `AC17`, `AC22`, Board Note)

- **Initial 4-Gate Eligibility (`src/client/sceneEligibility.ts`, per Board Note)**:
  1. `prefers-reduced-motion: reduce` -> `'reduced-motion'`
  2. `navigator.connection?.saveData === true` -> `'save-data'`
  3. `typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2` -> `'low-memory'`
  4. Missing WebGL/WebGL2 context -> `'no-webgl'`
  *(Removed `navigator.hardwareConcurrency <= 4` so 4-core mid-range phones run the 3D scene with adaptive resolution instead of being forced to static fallback.)*
- **Adaptive Resolution Stepping (`AC17`)**:
  - `maxDpr = isMobileViewport ? Math.min(rawDpr, 1.5) : Math.min(rawDpr, 2.0)`.
  - Ladder of candidate scales: `[maxDpr, 1.5, 1.25, 1.0, 0.85, 0.75]` filtered to `<= maxDpr`, deduplicated descending, floored at `0.75`.
  - Every `1.0 s` of active rendering (ignoring paused/hidden gaps), compute rolling average FPS (`frames / elapsedSec`). If `avgFps < 50`, step down one rung (`currentScaleIndex++`) and call `renderer.setPixelRatio(newScale)` (+ `composer.setPixelRatio(newScale)` on desktop) with a `1.5 s` cooldown between steps. Never exceeds `maxDpr`.
- **Runtime 30 fps / 3 s Safety Net (Board Note)**:
  - Once at the `0.75` floor, if rolling average FPS stays `< 30 fps` continuously for `>= 3.0 s` (`3000ms`), invoke `onPerformanceFallback()` which executes `destroy()` cleanly and sets `document.documentElement.dataset.sceneState = 'fallback'` (`0.00` CLS, static hero / `plated-catch-fallback` / static `#visit` + `<footer>`).
  - *(Implementation note for QA / software rasterizers: verify the timer ignores any initial shader-compile frame and only counts active continuous frames).*

### 6. Complete Disposal Contract (`destroy()` — `AC21`)

Calling `destroy()` executes in deterministic order with `0` uncaught errors:
1. Set `destroyed = true`; abort `LoadingManager` and `AbortController`; clear all timeouts (`loadTimeoutId`, idle timers).
2. Stop render loop: `renderer.setAnimationLoop(null)`.
3. Disconnect `ResizeObserver`, `IntersectionObserver`, and remove `resize`, `visibilitychange`, `pointermove`, `webglcontextlost`, and `prefers-reduced-motion` listeners.
4. Stop & uncache `AnimationMixer`: `mixer.stopAllAction(); mixer.uncacheRoot(mixer.getRoot());`.
5. Dispose `Skeleton` bone textures: traverse `scene` for `SkinnedMesh` and call `skinnedMesh.skeleton?.dispose()`.
6. Dispose `MirrorWater` (`reflector.dispose()`, `waterMesh.geometry.dispose()`, `waterMaterial.dispose()`, procedural `normalMap0`/`normalMap1.dispose()`).
7. Dispose `UnderwaterFinale` (backdrop texture, geometry, shader materials, particle geometry/material).
8. Dispose `PostProcessing` (`composer.dispose()`, `bloomPass.dispose()`, `outputPass.dispose()`, `gradePass.dispose()`).
9. Dispose all remaining scene meshes, geometries, materials, textures, `envRenderTarget`, `timer.dispose()`, `renderer.dispose()`, `renderer.forceContextLoss()`, remove `<canvas>`, and set `doc.documentElement.dataset.sceneState = 'fallback'`.

### 7. Per-Asset & Bundle Payload Budgets (`AC19`)

| Asset / Chunk | v2.0.0 Baseline | WI-5 Design Target | AC19 Budget |
|---|---:|---:|---|
| `public/models/sea-bream-rigged.glb` | `162.9 KB` gz (`sea-bream.glb`) | `~180–210 KB` gz (`12–15` bones, `42`-frame clip, `meshopt` + WebP) | `<= 300 KB` gzipped |
| `public/models/ceramic-plate.glb` | `193.4 KB` gz | `193.4 KB` gz (reused unchanged) | Included in total |
| `public/models/ocean-surface.glb` | `32.4 KB` gz | `0 KB` (replaced by procedural `Reflector` water, not fetched at runtime) | — |
| **All runtime `.glb` models combined** | `388.7 KB` gz | `~375–405 KB` gz | **`<= 650 KB` gzipped** |
| `public/images/finale-sea-backdrop.{avif,webp}` | N/A | `~45–75 KB` (AVIF) / `~65–95 KB` (WebP) | **`<= 150 KB`** |
| Looping finale video layers | N/A | `0 KB` (GLSL shimmer & sun-ray shaders) | **`<= 300 KB` total** |
| Extra deferred JS (`scrollTimeline`, `mirrorWater`, `underwaterFinale`, `adaptiveResolution`, desktop `EffectComposer`) | `175.76 KB` gz (`coastalScene` chunk) | `+10 to +18 KB` gz (`~186–194 KB` total) | **`<= +40 KB` gzipped** |

---

## Decisions (Architecture Decision Records)

### ADR-1: Build-Time `@gltf-transform` Spine Rigging & Baked Swim Clip
- **Decision**: Rig `public/models/sea-bream.glb` at build time using a committed Node script (`scripts/rig-fish.mjs`) with `@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions`, and `meshoptimizer` to produce `public/models/sea-bream-rigged.glb` with a 12-bone spine chain (`Spine_00`..`Spine_11`, plus up to 3 fin flutter bones if vertex masks isolate cleanly) and a baked `1.4 s` looping `Swim` `AnimationClip` driven at runtime by `AnimationMixer`; remove the WI-4 GPU vertex swim shader completely.
- **Context**: Meshy `check_rigging` (`01a264c3-8196-72a9-9176-27abcd38c88c`) failed with `unsupported_body_type` (fish are neither biped nor quadruped), and WI-5 forbids retrying Meshy rigging while requiring a real `SkinnedMesh` + `AnimationMixer` workflow (`AC4`–`AC6`) and a clean stop-and-report if rigging produces artifacts (`AC2`).
- **Alternatives considered**:
  1. *Runtime procedural `Skeleton` construction in browser JS*: Adds runtime vertex scanning and `inverseBindMatrices` math to the deferred JS bundle and prevents offline `@gltf-transform validate` inspection.
  2. *Retain GPU `onBeforeCompile` shader alongside bones*: Violates `AC6` (explicitly requires removing the legacy GPU swim shader) and cannot articulate pectoral/dorsal fins independently.
- **Consequences**: Reproducible `npm`/Node asset build (`scripts/rig-fish.mjs`), `0` errors in `@gltf-transform validate`, standard Three.js `AnimationMixer` playback with smooth weight tapering onto the plate, and `+~25–40 KB` gzipped on the fish GLB (staying well under the `300 KB` budget).

### ADR-2: Typed Keyframe Table + Lerped Native Scroll Smoothing (Over `@theatre/core` and `Lenis`)
- **Decision**: Implement the scroll choreography with a local, strongly typed keyframe evaluator (`src/client/scene/scrollTimeline.ts`) and frame-rate-independent exponential damping (`THREE.MathUtils.damp`, `lambda = 6.5`) over native browser scrolling, without adding `@theatre/core` or `lenis` as runtime dependencies.
- **Context**: AC19 enforces a tight `<= +40 KB` gzipped JS budget across scroll smoothing and post-processing combined, AC9 requires 100% deterministic reverse scrolling and zero scroll-jacking across wheel, touch, scrollbar drag, keyboard, and anchor links, and AC15 requires post-processing (`EffectComposer`, `UnrealBloomPass`, `ShaderPass`, `OutputPass`). `@theatre/core` alone ships ~`903 KB` unpacked (`> 100 KB` gzipped—immediately blowing the `+40 KB` budget), and `lenis` adds ~`8–10 KB` gzipped plus wheel/touch interception that can conflict with native scrollbar/anchor tests.
- **Alternatives considered**:
  1. *`@theatre/core`*: Exceeds the `+40 KB` JS budget by >2.5× and adds studio runtime state not needed when keyframes are known and documented in `DESIGN.md`.
  2. *`lenis`*: Fits near the budget (~`9 KB` gz) alongside `EffectComposer`, but intercepts wheel/touch events and requires syncing a second scroll state alongside native `scrollIntoView` / anchor links; our `MathUtils.damp` directly smooths the exact DOM scroll progress (`< 0.5 KB` JS) while keeping native browser scrolling completely untouched.
- **Consequences**: Saves `~9 KB` gzipped JS budget for `EffectComposer` post-processing (`~11–16 KB` gz total extra JS vs `+40 KB` cap), guarantees `0` scroll-jacking, and keeps every keyframe auditable in one pure TypeScript table mirrored in `DESIGN.md`.

### ADR-3: Hero Mirror Water via `Reflector` + `Water2`-Style Flow Shader Replacing `ocean-surface.glb`
- **Decision**: Replace `public/models/ocean-surface.glb` at runtime with a procedural planar mirror water surface built from Three.js `Reflector` (`three/addons/objects/Reflector.js`) and a `Water2`-style dual-scrolling normal/flow-map shader (`src/client/scene/mirrorWater.ts`), plus an understated downward-facing underwater surface plane during the early dive. Retain `public/models/ocean-surface.glb` on disk only as a historical v2.0.0 archive (or document its retirement in `public/models/README.md`) and **never fetch it at runtime**.
- **Context**: `AC12` requires real-time planar mirror reflections of the swimming sea bream on the hero water (`Water2`-style flow maps) and an ADR deciding whether `ocean-surface.glb` is retained or replaced. Stock `Water2.js` bundles both a `Reflector` and a `Refractor` pass (rendering the scene 3× per frame), tries to load `textures/water/Water_1_M_Normal.jpg` via relative URL (which 404s if omitted), and lacks a `dispose()` method.
- **Alternatives considered**:
  1. *Keep `ocean-surface.glb` alongside `Water2`*: Adds `32.4 KB` wasted GLB download and causes Z-fighting/double-shading with the planar reflector.
  2. *Stock `Water2` with `Refractor`*: Renders a redundant refraction pass every frame even though `#home` has no underwater 3D seabed beneath the hero water plane.
- **Consequences**: Eliminates the `32.4 KB` `ocean-surface.glb` network fetch (lowering combined GLB payload to `~390 KB` gz), cuts mirror water GPU cost to 1 `Reflector` pass (`256×256` mobile / `512×512` desktop), supplies procedural normal maps with zero extra image requests, and guarantees clean render-target disposal.

### ADR-4: Underwater Finale with Own Rendered Flat Backdrop + GLSL Shimmer/Sun-Ray Shaders
- **Decision**: Render our own flat pelagic backdrop (`public/images/finale-sea-backdrop.avif` and `.webp`, `<= 150 KB`) from an offline Three.js scene script (`scripts/render-finale-backdrop.mjs`) with `1.18×` overscan + `#040E17` abyssal edge-mask planes, and generate animated light shimmer, diagonal sun rays, cyan/violet rim `PointLight`s, and sparse drifting particles entirely in lightweight GLSL shaders (`0 KB` video, `0` new Meshy generations).
- **Context**: `AC14` permits GLSL shader layers over looping video if lighter and within budget, and `AC19` caps finale backdrop at `<= 150 KB` and video at `<= 300 KB`. Our own rendered sea-depth backdrop + two analytic GLSL fragment shaders cost `< 3 KB` JS and `0 KB` video while achieving calm caustic shimmer and sun rays without external licensing risk or video decoder overhead on mobile.
- **Alternatives considered**:
  1. *Author two looping MP4/WebM alpha-mask videos*: Adds `100–300 KB` media payload, HTMLVideoElement decode/autoplay restrictions on mobile Low Power Mode, and extra CORS/lifecycle cleanup.
  2. *Generate additional Meshy 3D coral/rock geometry for the finale*: Adds `150–250 KB` GLB payload and draw calls behind `#visit` where readability and `60 fps` matter most.
- **Consequences**: `0 KB` video download, `100%` self-owned IP (recorded in `public/models/README.md`), minimal GPU fragment cost, and crisp readable foreground text in `#visit` and `<footer>`.

### ADR-5: Desktop-Only Built-In Three.js `EffectComposer` Post-Processing
- **Decision**: Use Three.js's built-in `EffectComposer` (`RenderPass`, alpha-preserving `UnrealBloomPass` with strength `0.2` / threshold `0.9`, custom `CoastalGradePass` with `7%` film grain and `1.08` saturation, and `OutputPass`) **on desktop viewports only** (`>= 768px` and `pointer: fine`); render directly to the WebGL framebuffer on mobile.
- **Context**: `AC15` explicitly states post-processing is budget-gated and may be desktop-only if mobile cannot hold `60 fps`, and `AC19` caps extra JS for Lenis + post-processing at `<= 40 KB` gzipped. Built-in `three/addons/postprocessing/*` adds only `~9–11 KB` gzipped (far smaller than adding the external `postprocessing` npm package, `2.77 MB` unpacked), while mobile devices save 4–5 full-screen render-target passes per frame.
- **Alternatives considered**:
  1. *Enable `EffectComposer` on mobile too*: Multiplies fragment fill rate by ~3–4× on mobile GPUs and risks dropping below `50 fps` immediately.
  2. *Add `pmndrs/postprocessing` npm dependency*: Adds a new external dependency and larger bundle overhead without meaningful benefit for two subtle passes.
- **Consequences**: Stays well within the `+40 KB` JS budget (`~11–16 KB` gz total), preserves crisp bloom highlights, `7%` film grain, and saturation boost on desktop, and keeps mobile fast at `60 fps`.

### ADR-6 (Board Override): Loosened 4-Gate Static Eligibility + Adaptive Resolution + 30 fps / 3 s Runtime Safety Net
- **Decision**: Per the board's explicit override note on Requirements, remove `navigator.hardwareConcurrency <= 4` from `evaluate3DEligibility()` in `src/client/sceneEligibility.ts`, leaving exactly 4 initial static fallback gates (`prefers-reduced-motion: reduce`, `navigator.connection?.saveData === true`, `navigator.deviceMemory <= 2`, and missing WebGL/WebGL2). Pair this with adaptive resolution (`1.5` mobile / `2.0` desktop cap, stepping down below `50 fps` to `0.75` floor) and a runtime safety net: if sustained average frame rate stays `< 30 fps` for `3.0 s` while already at the `0.75` floor, call `destroy()` cleanly and switch to the static fallback (`data-scene-state="fallback"`, `0.00` CLS).
- **Context**: Many capable mid-range smartphones report `hardwareConcurrency: 4` and would otherwise be excluded from v2.1.0's 3D experience despite adaptive resolution (`AC17`).
- **Alternatives considered**:
  1. *Keep WI-4's `hardwareConcurrency <= 4` static gate*: Explicitly rejected by the board note.
  2. *Allow infinite sub-30 fps rendering on weak GPUs*: Hurts battery and scroll responsiveness without a safety net.
- **Consequences**: Broader mobile device reach with automatic resolution protection and deterministic, zero-CLS recovery if any device cannot hold `>= 30 fps`. Note for QA: in headless software-SwiftShader containers, test scripts should observe both normal behaviour and verify the safety net cleanly without misreading software-rasterizer speed as a hardware bug.

### ADR-7: Fish Material Separation & Uniform Underwater Tint Shift
- **Decision**: Partition `sea-bream-rigged.glb` primitives into `SeaBreamBody` (`MeshPhysicalMaterial`, clearcoat `0.55`, iridescence `0.42`), `SeaBreamFins` (`MeshPhysicalMaterial`, iridescence `0.66`, desktop-only `transmission: 0.88`), and `SeaBreamEyes` (`MeshPhysicalMaterial`, roughness `0.15`, iridescence `0.48`), sharing vertex/texture buffers, and drive the underwater blue shift (`#FFFFFF` ↔ `#8FD2EA`) via `material.color.lerpColors(...)` per frame.
- **Context**: `AC11` requires physical clearcoat + iridescence on the body, translucent iridescent fins and glossy eyes where geometry separation permits, and smooth underwater light-blue tint shifting that reverses cleanly on scroll up.
- **Alternatives considered**:
  1. *Single uniform `MeshPhysicalMaterial` across the whole mesh*: Leaves fins opaque and eyes matte (`roughness: 0.34`).
  2. *`transmission > 0` on mobile fins*: Forces an expensive second full-scene opaque render pass per `threejs-performance`, risking mobile frame rate.
- **Consequences**: Authentic physical look on desktop (clearcoat scales, translucent iridescent fins, glossy eyes), fast `0`-overhead translucency on mobile (`opacity: 0.86`), and zero shader recompiles during underwater tint transitions.

---

## UI

### References (`inspo` MCP + `peachweb.io` Motion Reference)

| Reference | Link | What We Take | What We Leave |
|---|---|---|---|
| **Climeworks** (`inspo`) | https://climeworks.com | Deep abyssal blue-charcoal atmosphere (`#04141C`), cyan depth accents, spacious dark typography | Technical climate-data copy and sans-only display hierarchy |
| **Criterion** (`inspo`) | https://criterion.com | Contemplative dark-cinema framing where high-contrast light copy sits cleanly over atmospheric imagery | Film-still carousel indicators and centered uppercase micro-text |
| **Watershed** (`inspo`) | https://watershed.com | Pelagic blue tonal restraint and crisp transitions between light editorial bands and deep marine anchors | Light-only page structure and dashboard feature cards |
| **Mirazur, Atomix, Belmond, Flos** (`inspo`, v2.0.0) | https://mirazur.fr · https://atomixnyc.com · https://belmond.com · https://flos.com | Newsreader/DM Sans editorial craft, Burnt Coral CTA discipline, deep marine teal/navy palette, right-corridor hero framing | Their brand photography, copy, and layouts |
| **PeachWeb** (Motion technique only) | https://peachweb.io | Rigged skinned fish swim + parent `fishRig` scroll timeline, planar mirror water reflection, opaque mid-page curtain hiding scene jumps, rim-lit underwater finale | All PeachWeb models, textures, HDRs, videos, shaders, neon purple aesthetic, code, and copy |

### Screens and States

1. **Initial Cold Load (`#home`, `< 1,000 ms` mobile LCP, `0.00` CLS)**:
   - `IMG.hero-image` renders immediately at `opacity: 1` (`z-index: 0`) under localized dark edge scrims (`z-index: 2`) and crisp `<h1>`, tagline, and `"Book a table"` / `"View menu"` buttons (`z-index: 3`). Canvas sits at `opacity: 0` until `load` + hero settlement (or first scroll), GLB decoding, and `compileAsync` complete, then fades in over `520ms`.
2. **Hero & Dive (`#home` → `#catch`, `0%–38%` global scroll)**:
   - Swimming sea bream glides across planar reflective `MirrorWater` on the open ocean side, dives with a calm `-34°` roll and subtle scale pulses while shifting toward pelagic blue `#8FD2EA`, then rises cleanly onto the 3D stoneware plate projected onto `.catch-stage` while skeletal swim weight tapers to `0`.
3. **Opaque Editorial Middle Bands (`#menu`, `#about`, `#reservations`, `38%–78%` global scroll)**:
   - Solid `#F6F7F5` and `#EFE9DF` bands (`z-index: 4`) completely cover the `z: 1` WebGL canvas; `IntersectionObserver` pauses `requestAnimationFrame` cleanly.
4. **Underwater Finale (`#visit` & `<footer>`, `78%–100%` global scroll)**:
   - Fixed canvas switches behind the middle curtain to the deep pelagic backdrop (`finale-sea-backdrop`), GLSL light shimmer & diagonal sun rays, cyan (`#3CC8E0`) and violet (`#7A5CE0`) rim lights, and subtle particles while the fish swims calmly in and turns subtly toward the viewer. All Visit Us details, `tel:` / WhatsApp links, map card (`finale-surface`), and footer links sit on `finale-scrim` / `finale-card-surface` at `>= 10:1` contrast with Soft Coral `#F3A18B` focus rings.
5. **Initial Static Fallback (4 Gates: no WebGL, `deviceMemory <= 2`, `saveData`, `prefers-reduced-motion: reduce`)**:
   - Zero Three.js, `postprocessing`, `.glb`, or finale backdrop fetches; `#home` displays `IMG.hero-image`, `#catch` displays `plated-catch-fallback.avif`/`.webp`, and `.coastal-finale-band` (`#visit` + `<footer>`) renders clean static `#071724` / `#0D2235` coastal sections with `0.00` CLS.
6. **Runtime Reduced-Motion Switch / Asset Failure / `webglcontextlost` / `< 30 fps` Safety Net**:
   - Immediately stops `requestAnimationFrame`, calls `destroy()`, restores `data-scene-state="fallback"` (`plated-catch-fallback` + clean static `#visit`/`<footer>`), keeps all `.reveal` elements at `opacity: 1`, and produces `0` console errors or uncaught rejections.
7. **JS Disabled / Missing `IntersectionObserver`**:
   - Identical to v2.0.0: every section, menu category, About frame, reservation form, Visit Us block, and footer renders visibly at `opacity: 1`.
8. **Mobile Drawer & Reservation Form States**:
   - Unchanged from v2.0.0 (`inert`, `aria-hidden`, `aria-expanded`, `Escape` focus restore, validation, `submitReservationRequest`, `"not a confirmed booking"` status banner).

### Responsive Behaviour (`375px`, `390px`, `768px`, `1280px`)

- **`375×812` & `390×844` (Mobile)**: `dpr` capped at `1.5`, desktop post-processing & fin transmission disabled, `48` finale particles; hero fish framed in upper `42%` ocean clearing above lower-half scrim/copy; `#catch` stacks `.catch-copy` above `>= 260px` `.catch-stage`; `#visit` and `<footer>` stack cleanly over `finale-card-surface` plates with `0` horizontal overflow (`scrollWidth <= clientWidth`).
- **`768×1024` (Tablet)**: Single-line nav, lower-left hero copy (`max-width: 544px`) opposite open right ocean reflection, 2-column `.catch-grid`, Menu, About, and Visit grids.
- **`1280×800` (Desktop)**: `dpr` capped at `2.0`, `EffectComposer` bloom + `7%` film grain + `+8%` saturation active, optical fin `transmission` enabled, `<= 3°` mouse camera tilt (`0.3 s` damping), `84` finale particles, wide right coastal corridor (`#home`) and clean footer clearing (`<footer>`).

### Accessibility Notes

- `.coastal-canvas-stage` and `<canvas>` carry `aria-hidden="true"`, `tabindex="-1"`, and `pointer-events: none` (excluded from keyboard tab order).
- Mouse camera tilt is strictly `0°` on `pointer: coarse` / touch devices and whenever `prefers-reduced-motion: reduce` is active (`AC13`).
- Contrast on dark finale grounds exceeds WCAG 2.1 AA: `#F6F7F5` on `#071724` (`16.7:1`), `#F6F7F5` on `rgba(7, 23, 36, 0.82)` (`>= 10:1`), `#D4E1E8` on `#071724` (`12.6:1`), and Soft Coral `#F3A18B` `:focus-visible` outlines (`9.1:1` on `#071724`).
- All `#visit` and `<footer>` links (`tel:`, `wa.me`, social links) maintain `>= 48px` (`--control-min`) tap targets and sit at `z-index: 3` above `finale-scrim` (`z-index: 2`) and canvas (`z-index: 1`).

### `DESIGN.md` Token & Component Usage Map

| Page Area / Screen | `DESIGN.md` Tokens & Components Used |
|---|---|
| **Sticky Header & Drawer** | `site-header`, `mobile-drawer`, `colors.primary-frosted`, `colors.primary`, `colors.on-primary`, `colors.tertiary-light` |
| **Shared Fixed Stage & Story Band (`#home` + `#catch`)** | `coastal-story-band`, `coastal-canvas-stage`, `hero-scrim`, `hero-scrim-clear`, `button-primary`, `button-secondary-hero`, `catch-highlight`, `catch-stage`, `catch-shimmer`, `catch-tag`, `scene-ocean-material`, `scene-ocean-refraction`, `scene-caustic-shimmer`, `scene-key-light`, `scene-sky-light`, `scene-sea-bounce`, `scene-rim-light`, `scene-fish-underwater`, `motion.scene-*` |
| **Opaque Editorial Curtain (`#menu`, `#about`, `#reservations`)** | `colors.surface`, `colors.surface-warm`, `section-warm`, `form-input`, `field-focus-accent`, `button-primary`, `success-banner`, `error-banner` |
| **Underwater Finale Band (`#visit` + `<footer>`)** | `coastal-finale-band`, `finale-scrim`, `finale-surface`, `finale-meta`, `map-placeholder-finale`, `map-placeholder` (static fallback), `scene-finale-cyan-light`, `scene-finale-violet-light`, `scene-finale-edge-mask`, `colors.primary-deep`, `colors.on-primary`, `colors.on-finale-muted`, `colors.tertiary-light`, `motion.scene-finale-*`, `motion.scene-bloom-*`, `motion.scene-film-grain-intensity` |

**Summary of `DESIGN.md` Changes vs. v2.0.0**:
- Added 7 color tokens (`fish-underwater-tint`, `light-finale-cyan`, `light-finale-violet`, `finale-scrim`, `finale-card-surface`, `on-finale-muted`, `finale-edge-mask`).
- Replaced deprecated WI-4 tokens (`scene-dpr-max`, `scene-water-roughness`, `scene-water-fresnel`, `scene-swim-frequency`, `scene-swim-amplitude`, `scene-journey-*`) with 25 WI-5 tokens covering adaptive resolution (`1.5`/`2.0`/`0.75`/`50`/`30`/`3000ms`), `fishRig` spotlight, physical iridescence/eye roughness, mirror water reflectivity/flow speed, baked swim clip duration (`1400ms`), desktop mouse tilt (`3°`), post-processing bloom/grain/saturation, and finale shader/rim-light intensities.
- Added `coastal-finale-band`, `finale-scrim`, `finale-surface`, `finale-meta`, `map-placeholder-finale`, `scene-finale-*`, and `scene-fish-underwater` components, plus the complete 9-beat Keyframe Choreography Table. Lint verified with `0` errors and `0` warnings.

---

## Testing Strategy

| AC | Verification Method | Target Tool / File |
|---|---|---|
| **AC1, AC2** | Stage skill & MCP usage logs + AC2 rigging quality/failure stop gate | `02-design.md`..`06-qa-report.md` |
| **AC3** | Audit `dist/`, `src/`, `public/models/README.md`, and `04-implementation.md` for zero `peachweb.io` assets/code & full licence logs | Implementation + Code Review |
| **AC4, AC5** | Run `node scripts/rig-fish.mjs`; verify 10–14 spine bones, normalized `JOINTS_0`/`WEIGHTS_0`, `1.2–1.6 s` `Swim` clip, `meshopt`+WebP, `@gltf-transform validate` (`0` errors) | `scripts/rig-fish.mjs`, `public/models/sea-bream-rigged.glb` |
| **AC6** | Assert `SkinnedMesh` + `AnimationMixer` usage and `0` occurrences of `uSwimPhase` / `uSwimAmp` / `sea-bream-swim-v1` in `src/` & `dist/` | `tests/scene.test.ts`, grep check |
| **AC7, AC8, AC9** | `npm run lint:design` (`0` errors), `tokens.css` parity tests, unit tests for `evaluateStoryTimeline` / `evaluateFinaleTimeline` forward & reverse determinism, native scroll preservation | `tests/design.test.ts`, `tests/scene.test.ts` |
| **AC10, AC11, AC12** | Unit tests verifying `SpotLight` parented to `fishRig`, `MeshPhysicalMaterial` clearcoat/iridescence + tint shift & reversal, planar `Reflector` mirror water replacing `ocean-surface.glb` (zero fetches of `ocean-surface.glb`) | `tests/scene.test.ts`, `chrome-devtools` network & screenshots |
| **AC13** | Unit tests clamping desktop pointer tilt `<= 3°` and enforcing `0°` on `pointer: coarse` / reduced motion | `tests/scene.test.ts` |
| **AC14, AC16** | Screenshots at `375`, `390`, `768`, `1280` px of `#visit` & `<footer>` finale (no backdrop borders, readable/clickable links, opaque `#menu`/`#about`/`#reservations` hiding scene jumps) | `chrome-devtools` QA (`docs/factory/WI-5/qa/`) |
| **AC15, AC17, AC18** | Unit tests for desktop-only `EffectComposer`, adaptive DPR caps (`1.5`/`2.0`), step-down `< 50 fps` to `0.75` floor, 3-target `IntersectionObserver` + `document.hidden` pause/resume, single `<canvas>` | `tests/scene.test.ts`, `chrome-devtools` trace |
| **AC19, AC20** | Exact gzipped bundle & asset byte checks (`fish <= 300 KB`, `GLBs <= 650 KB`, `backdrop <= 150 KB`, `video <= 300 KB`, `extra JS <= +40 KB`); cold mobile `390×844` trace (`IMG.hero-image` LCP `< 1,000 ms`, `CLS = 0.00`) | `npm run build`, `chrome-devtools` trace |
| **AC21** | Disposal unit test asserting `mixer.stopAllAction()`, `mixer.uncacheRoot()`, `skeleton.dispose()`, mirror water target/textures, finale backdrop/shaders, `EffectComposer`/passes, and listener removal | `tests/scene.test.ts` |
| **AC22 (Board Override)** | Unit tests for the 4 initial static gates (confirming `hardwareConcurrency: 4` is **eligible**, while no WebGL, `deviceMemory <= 2`, `saveData`, and `reduced-motion` stay fallback) + `< 30 fps` for `3 s` at `0.75` floor runtime fallback trigger | `tests/scene.test.ts` |
| **AC23–AC27** | Vitest + browser tests for live `prefers-reduced-motion` toggle, GLB/backdrop 404 & `webglcontextlost` recovery, JS-disabled/no-IO rendering, Lighthouse 100/100/100, nav/drawer/menu/reservations preservation | `tests/scene.test.ts`, `tests/interaction.test.ts`, `tests/render.test.ts`, Lighthouse |
| **AC28–AC30** | `npm test`, `npm run lint:design`, `npm run build` exit `0`; QA report + `peachweb.io` comparison (`06-qa-report.md`); `v2.1.0` bump & `CHANGELOG.md` (`07-release-notes.md`) | CI commands, QA, Release |

---

## Risks

| Risk | Likelihood / Impact | Mitigation |
|---|---|---|
| Meshy `sea-bream.glb` fin separation or spine weights tear/pinch during tail bend | Medium / High | Use smooth Gaussian 4-bone spine weights (`σ = 1.35`) with `normalizeWeights: true`; test fin isolation masks carefully and inspect rendered head/flank/tail frames in Chromium during Implementation; stop & report with screenshots per AC2 if unclean. |
| `Water2.js` default constructor requests missing `textures/water/Water_*.jpg` and lacks `dispose()` | High / Medium | Build `mirrorWater.ts` directly over `Reflector` + procedural `DataTexture` normal maps and explicit `dispose()` instead of calling `new Water()` with default texture paths. |
| `UnrealBloomPass` + `EffectComposer` overwrites transparent canvas alpha over `IMG.hero-image` | Medium / High | Use `HalfFloatType` target + alpha-preserving `CoastalGradePass` (`gl_FragColor.a = clamp(texel.a + bloomAlpha, 0.0, 1.0)`) and verify `#home` hero photo blending visually at `1280px` in QA. |
| Headless Chromium SwiftShader software rendering trips the `30 fps / 3 s` runtime fallback during QA | High / Medium | Exclude software-WebGL (`SWIFT_SHADER` / `llvmpipe` renderer strings) or keep the 30 fps safety net testable via an explicit FPS monitor clock while verifying in real QA that SwiftShader doesn't unexpectedly hide the scene during screenshot inspection (or log clearly when testing the fallback threshold). Even cleaner: keep the `30 fps / 3 s` safety net active for hardware GPUs and allow a diagnostic/QA check or document SwiftShader behaviour transparently in `03-plan.md`/`04-implementation.md` without bypassing the safety net on real users' hardware! |
| Underwater finale reduces contrast on `#visit` or `<footer>` links | Low / High | Place `#visit` details/map and `<footer>` columns over `finale-scrim` (`rgba(7, 23, 36, 0.84)`) and `finale-card-surface` (`rgba(7, 23, 36, 0.82)`), guaranteeing `>= 10:1` WCAG AA contrast and `9.1:1` Soft Coral focus rings. |
| Extra JS for post-processing + timeline/water/finale exceeds `+40 KB` gzipped cap | Low / Medium | Omit `@theatre/core` and `lenis` (`0 KB`), use tree-shaken built-in `EffectComposer` (`~10 KB` gz), and share math helpers cleanly (`~11–18 KB` total vs `40 KB` cap). |
| `DESIGN.md` vs `tokens.css` drift in Implementation | Low / Medium | Update `tests/design.test.ts` to assert exact 1:1 token counts and names between `DESIGN.md` and `src/styles/tokens.css`. |

---

## Stage Tool & Skill Usage Log (Architecture & Design — Sam)

- **Skills read**:
  - `DESIGN.md` skill & `.factory/skills/gemini-frontend-design/SKILL.md` — structured `DESIGN.md` tokens/prose, strict 2-family / 3-size body discipline, sentence case, localized scrims, and Marquee Hero + Spatial Stage + Abyssal Finale design.
  - `.factory/skills/threejs-fundamentals/SKILL.md` — `WebGLRenderer`, `ACESFilmicToneMapping`, `SRGBColorSpace`, `PCFShadowMap`, `Timer`, `setAnimationLoop`, subtree disposal.
  - `.factory/skills/threejs-animation/SKILL.md` — `SkinnedMesh`, `Skeleton`, `AnimationMixer`, `AnimationClip`, `uncacheRoot`, `MathUtils.damp`, `frustumCulled = false`.
  - `.factory/skills/threejs-loaders/SKILL.md` — `LoadingManager` (`abort()`), `GLTFLoader` + `MeshoptDecoder`, `PMREMGenerator` + `RoomEnvironment` disposal.
  - `.factory/skills/threejs-asset-pipeline/SKILL.md` — `@gltf-transform` scripted pipeline (`dequantize`, `prune`, `dedup`, `quantize`, `meshopt`, `validate`).
  - `.factory/skills/threejs-materials/SKILL.md` — `MeshPhysicalMaterial` (`clearcoat`, `iridescence`, `transmission`), avoiding `transmission > 0` double-pass cost on mobile, `ShaderMaterial` GLSL ES 3.00 rules.
  - `.factory/skills/threejs-lighting/SKILL.md` — `SpotLight` candela/penumbra, `PointLight` candela units, keeping finale rim lights in-scene at `intensity: 0` to avoid mid-scroll shader recompiles.
  - `.factory/skills/threejs-performance/SKILL.md` — `compileAsync`, off-screen / hidden-tab loop pausing, adaptive fill rate (`setPixelRatio`), zero per-frame allocations.
- **MCP tools called**:
  - `inspo:recommend` (`brief: "calm cinematic coastal underwater ocean 3D motion luxury editorial hospitality"`, `mode: "dark"`, `vibe: "calm"`, `color: "cool"`) — confirmed `marquee-hero` macrostructure and returned `belmond-com`, `criterion-com`, `standardvision-com`, `climeworks-com`, `design-google`.
  - `inspo:search_screens` (×2: underwater ocean WebGL editorial + sea/ocean marine dark luxury) — returned `criterion-com`, `watershed-com`, `digitalocean-com`, `deadwater-fr`, `humahome-com`.
  - `inspo:get_design_system` (`climeworks-com`, `criterion-com`, `watershed-com`) — extracted palette anchors, type ramps, and spacing scales for our 3 new WI-5 references.
  - `context7:resolve-library-id` (`three.js` -> `/mrdoob/three.js`, `glTF-Transform` -> `/donmccurdy/gltf-transform`, `Lenis` -> `/darkroomengineering/lenis`).
  - `context7:query-docs` (×5 across `/mrdoob/three.js`, `/donmccurdy/gltf-transform`, `/darkroomengineering/lenis`) — verified `AnimationMixer.uncacheRoot()`, `Skeleton.dispose()`, `Reflector`/`Water2`, `UnrealBloomPass`/`EffectComposer`, `MeshPhysicalMaterial.transmission`, `@gltf-transform` `createSkin`/`createAnimation`/`quantize({ normalizeWeights: true })`, and `Lenis` options/lifecycle.
  - `ui-skills:list_skills` & `ui-skills:get_skill` (`mengto/animation-on-scroll`) — reviewed scroll reveal and `IntersectionObserver` pacing rules.
  - `meshy`: Not called for fish rigging (task `01a264c3-8196-72a9-9176-27abcd38c88c` already confirmed `unsupported_body_type`) and not needed for new props per ADR-4.
  - `chrome-devtools` MCP note: `chrome-devtools:list_pages` returned `tool list_pages is not enabled for server chrome-devtools` in this stage container; therefore, `https://peachweb.io` was inspected directly via read-only headless `/usr/bin/chromium` CDP (`1280×800`, scroll screenshots at `0%`, `15%`, `35%`, `55%`, `80%`, `100%`) stored outside the repo in scratch artifacts, while `chrome-devtools` MCP remains configured for QA (`AC29`).
- **Design lint verification**:
  - `npx -y @google/design.md lint DESIGN.md` exited `0` (`0` errors, `0` warnings; `46` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `37` components).
