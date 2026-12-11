# WI-4 Architecture & Design: Immersive 3D Redesign — Real 3D Fish from Sea to Plate

## Context

The v1.1.0 baseline (`src/render/page.ts`, `src/client/motion.ts`, `src/styles/main.css`, `src/styles/tokens.css`, `DESIGN.md`) is a static-first Vite + Vanilla TypeScript + modular CSS application whose HTML and Schema.org JSON-LD are injected at build time from `src/data/site.json` and `src/data/menu.json` via `vite.config.ts`.

Direct inspection of the v1.1.0 QA screenshots (`docs/factory/WI-2/qa/after-desktop-1280-hero.png`, `after-desktop-1280-catch.png`, `after-mobile-390-hero.png`, and `after-mobile-390-catch.png`) confirms the core visual problem:
1. On `#home`, a tiny 4-path white inline SVG fish (`renderStoryFishSvg()`, ~40–84 px wide) floats like flat clip-art over a static ocean photograph and a 2-path translucent SVG wave band (`renderHeroWaveSvg()`).
2. On `#catch`, the same flat SVG fish lands on top of a generic Unsplash stock salmon dish photograph (`menu.catchOfTheDay.imageUrl`) like a sticker, disconnected from the dish copy (`Charred Cornish hake`) and lacking real coastal depth.

### Key External Verification Findings Before Design

1. **Meshy Account & Rigging Capabilities (`meshy` MCP)**:
   - `meshy:get_balance` returned `balance: 1100` credits on `plan: "pro"` with `downloads.unlimited: true` (`text_to_3d_preview`: 20, `text_to_3d_refine`: 10, `remesh_model`: 5, `check_rigging`: 1, `rig_model`: 5, `animate_model`: 3).
   - `meshy:rig_model` schema and `meshy:list_animations` (`search: "swim"` returned 12 actions, all `biped` or `quadruped`—e.g. `Swim Idle`, `Swim Forward`, `Sea Turtle-Swim01`) show that Meshy's auto-rigger currently targets humanoid (`biped`) and four-legged (`quadruped`) skeletons rather than limbless fish. Therefore, our architecture verifies fish riggability explicitly with `meshy:check_rigging` during Implementation and pairs any Meshy skeletal `AnimationMixer` clip with a GPU vertex-undulation shader (`onBeforeCompile` on the Meshy `MeshStandardMaterial`) so the fish swims fluidly even if `check_rigging` declines auto-rigging.
2. **Three.js r186 APIs (`context7` MCP `/mrdoob/three.js`)**:
   - `WebGLRenderer`: `toneMapping` defaults to `NoToneMapping` (`ACESFilmicToneMapping` + `toneMappingExposure = 1.08` recommended), `outputColorSpace` defaults to `SRGBColorSpace`, `setPixelRatio(Math.min(window.devicePixelRatio, 2))`, `PCFShadowMap` (`PCFSoftShadowMap` is deprecated), `compileAsync(scene, camera)` for non-blocking shader precompilation, `setAnimationLoop(fn | null)`, `dispose()`, and `forceContextLoss()`.
   - `Timer` (`src/core/Timer.js`): replaces deprecated `Clock`; `timer.connect(document)` zeroes deltas when `document.hidden` is true, and `timer.update()` precedes `getDelta()` / `getElapsed()`.
   - `GLTFLoader` + `MeshoptDecoder` (`three/addons/libs/meshopt_decoder.module.js`) + `AnimationMixer` (`clipAction`, `update`, `stopAllAction`, `uncacheRoot`).

### Touched System Scope

- **Updated in this Design stage**:
  - `DESIGN.md` — v2.0.0 design system, tokens, 3D scene tokens, and rationale (linted cleanly with `@google/design.md`).
  - `docs/factory/WI-4/02-design.md` — this architecture & design document.
- **Added / Modified in Implementation (`WI-4`)**:
  - `package.json` & `package-lock.json` — add `three` (runtime) and `@types/three` (dev); release bump to `2.0.0` at Release stage.
  - `public/models/` — Meshy `.glb` assets (`sea-bream.glb`, `ceramic-plate.glb`, `ocean-surface.glb`) and `public/models/README.md` provenance log.
  - `public/images/` — `plated-catch-fallback.avif` and `plated-catch-fallback.webp` (static high-resolution render captured from the exact same 3D scene for fallback states).
  - `src/styles/tokens.css`, `src/styles/main.css` — updated tokens, unified `.coastal-story-band` layout, scrims, `.catch-stage`, and removal of deprecated WI-2 SVG story rules.
  - `src/render/page.ts` — wrap `#home` + `#catch` in `.coastal-story-band` with a single sticky `.coastal-canvas-stage`, replace `.catch-image-frame` / `.story-fish-anchor` with `.catch-stage` + static WebP/AVIF fallback `<picture>`, and remove SVG fish/wave markup.
  - `src/client/sceneEligibility.ts` (new) — synchronous capability/preference gating, deferred idle/scroll trigger, and deterministic scroll-progress math.
  - `src/client/scene/coastalScene.ts` (new, dynamically imported) — Three.js scene, renderer, lighting, `GLTFLoader` + `MeshoptDecoder`, water refraction/caustics shader, fish swim + scroll-to-plate choreography, resize/projection, pause/resume, and full GPU disposal.
  - `src/client/motion.ts` — remove deprecated SVG fish/wave drivers (`computeFishState`, `computeWaveState`, `storyFish`, `heroWaveBand`), retain hero focus settlement, clipped About scroll depth, and live `prefers-reduced-motion` handling.
  - `src/main.ts` — wire `initCoastalMotion()`, `initNav()`, `initReveal()`, `initReservationForm()`, and `initCoastalScene()` (eligibility check + deferred load).
  - `tests/` — update `tests/design.test.ts`, `tests/motion.test.ts`, `tests/render.test.ts`, and add `tests/scene.test.ts`.
- **Unchanged**:
  - `src/data/site.json`, `src/data/menu.json`, `src/types/restaurant.ts`, `src/render/seo.ts`, `src/render/escape.ts`, `src/services/booking.ts`, `src/client/nav.ts`, `src/client/reveal.ts`, `src/client/reservation.ts`.

---

## Design

### Architecture Overview

```text
DESIGN.md (v2.0.0 single source of truth)
   │
   ▼
src/styles/tokens.css + src/styles/main.css
   │
   ├──▶ Build-time HTML (vite.config.ts -> src/render/page.ts)
   │      ├── .coastal-story-band
   │      │     ├── .coastal-canvas-stage (sticky 100svh, aria-hidden="true", pointer-events: none)
   │      │     │     └── <canvas class="coastal-canvas"> (mounted inactive until 3D ready)
   │      │     ├── section#home.hero
   │      │     │     ├── img.hero-image (LCP element, opacity: 1 immediately, fetchpriority="high")
   │      │     │     └── .hero-content (left-clearing h1, tagline, primary/secondary CTAs)
   │      │     └── section#catch.catch-section
   │      │           ├── .catch-copy (name, "Catch of the day", description, tabular-nums price)
   │      │           └── .catch-stage (DOM projection target for 3D ceramic plate)
   │      │                 └── <picture class="catch-fallback-picture"> (AVIF + WebP static 3D render)
   │      └── #menu, #about, #reservations, #visit, footer (preserved editorial sections)
   │
   └──▶ Client Entry (src/main.ts — zero synchronous `three` import)
          ├── initNav() / initReveal() / initReservationForm() / initCoastalMotion() (About depth)
          └── initCoastalScene() [src/client/sceneEligibility.ts]
                ├── Gate fail (no WebGL | deviceMemory<=2 | cores<=4 | saveData | reduced-motion)
                │     └── Do NOT import `three` or fetch `.glb`; keep static hero + plated-fish WebP/AVIF
                └── Gate pass
                      └── Wait for requestIdleCallback (1500ms timeout) OR first scroll event
                            └── import('./scene/coastalScene')  [separate Vite chunk]
                                  ├── GLTFLoader + MeshoptDecoder -> sea-bream.glb, ceramic-plate.glb, ocean-surface.glb
                                  ├── compileAsync(scene, camera) -> fade canvas opacity 0 -> 1 (520ms)
                                  └── Failure / webglcontextlost -> dispose + revert cleanly to static fallback
```

### 1. Single Shared Sticky WebGL Stage & Layering Contract (`AC4`, `AC9`, `AC12`, `AC14`, `AC21`)

Instead of a fixed viewport-wide overlay over the entire document or separate per-section canvases, `#home` and `#catch` share one parent container: `<div class="coastal-story-band">`.

- **Sticky Stage Geometry**:
  `.coastal-canvas-stage` sits as the first child inside `.coastal-story-band`:
  - `position: sticky; top: 0; height: 100vh; height: 100svh; width: 100%; margin-bottom: -100svh;` (negative block margin prevents any layout height shift while `#home` and `#catch` scroll naturally across the sticky viewport).
  - `z-index: 1; pointer-events: none; overflow: hidden;`
  - Contains `<canvas class="coastal-canvas" aria-hidden="true" tabindex="-1"></canvas>` (`opacity: 0` initially, transitioning to `opacity: 1` over `--motion-scene-fade-in-duration: 520ms` once `compileAsync` finishes).
- **Exact `z-index` Stack Inside `.coastal-story-band`**:
  - `z-index: 0`: Static `.hero-image` (`fetchpriority="high"`, `opacity: 1` at initial paint, covered below `#home` by `#catch`'s `#071724` ground). Wait—important detail: for the sticky canvas at `z-index: 1` to remain visible *over* the hero poster while `#home` is visible, `.hero-image` sits at `z-index: 0` inside `#home` (`background: transparent` on `#home` when 3D is active, or `.hero-image` is darkened/replaced softly behind the water) OR `.coastal-canvas-stage` sits at `z-index: 1` above `.hero-image` (`z-index: 0`) and `#catch` background is transparent inside `.coastal-story-band` (`background: var(--color-primary-deep)`). Let's make that crystal clear:
    - `.coastal-story-band` carries `background: var(--color-primary-deep)` (`#071724`) and `isolation: isolate`.
    - `#home` and `#catch` both have transparent backgrounds (`z-index: auto`), so the single sticky `.coastal-canvas-stage` (`z-index: 1`) renders seamlessly behind **both** `#home` and `#catch`!
    - Inside `#home`, `img.hero-image` sits at `z-index: 0` (`position: absolute; inset: 0`), visible immediately as the LCP element on initial paint (`CLS = 0.00`). Once the 3D scene finishes compiling, the transparent-cleared WebGL canvas (`alpha: true`, `setClearColor(0x000000, 0)`) draws the sunlit 3D ocean surface and swimming fish over the lower/right ocean horizon while the sky/sea poster photo remains visible behind and above it, blending naturally into `#071724` via `.hero::after` and `.hero::before` gradient scrims (`z-index: 2`, `pointer-events: none`).
    - `.hero-content` and `.catch-grid` carry `position: relative; z-index: 3`, ensuring **every heading, price, link, button, and `:focus-visible` ring always sits strictly above the 3D canvas**.
    - `.catch-stage` sits inside `.catch-grid`'s right column (`z-index: 3`). When `data-scene-state="active"` is set on `<html>`, `.catch-fallback-picture` fades/hides cleanly (`opacity: 0; pointer-events: none`) revealing the live 3D ceramic plate and fish rendered at `.catch-stage`'s exact projected coordinates on the `z-index: 1` sticky canvas behind it. When `data-scene-state` is `fallback` or `loading` or `error`, `.catch-fallback-picture` stays at `opacity: 1`, showing the static WebP/AVIF render of the exact same 3D plated fish.
    - `.site-header` remains `z-index: 10`, and `.skip-link` remains `z-index: 20`.

### 2. DOM-Projected Plate Alignment & Deterministic Scroll Journey (`AC10`–`AC13`)

Every frame while the scene is active, scroll position and layout bounds map deterministically to world coordinates with zero scroll-jacking:

1. **Normalized Scroll Progress (`computeStoryScrollProgress`)**:
   - Let `band` = `.coastal-story-band`, `home` = `#home`, `catchSection` = `#catch`.
   - `heroHeight = home.getBoundingClientRect().height || viewportHeight`
   - `catchTop = catchSection.getBoundingClientRect().top`
   - At top of page (`scrollY = 0`), `catchTop == heroHeight`, so `progress = 0`.
   - When `#catch` is centered/fully framed in the viewport (`catchTop <= 0`, or aligned to `headerHeight` settle point `settleTop = Math.min(headerHeight, Math.max(0, (viewportHeight - catchHeight) * 0.5))`), `progress = 1`.
   - Formula:
     $$\text{progress} = \text{clamp}\left(\frac{\text{heroHeight} - \text{catchTop}}{\text{heroHeight} - \text{settleTop}}, 0, 1\right)$$
   - For all downward scroll past the settle point (`catchTop < settleTop`), `progress` clamps cleanly to `1`, keeping the fish resting on the plate as `#catch` scrolls out of view. Reverse scrolling recomputes `progress` identically (`AC11`).

2. **Live DOM-to-World Projection (`projectStageCenterToWorld`)**:
   - Reads `stageRect = catchStageEl.getBoundingClientRect()` and `canvasRect = canvasEl.getBoundingClientRect()`.
   - Converts `(stageCenterX, stageCenterY)` to Normalized Device Coordinates `(ndcX, ndcY)`:
     $$\text{ndcX} = \frac{\text{stageCenterX} - \text{canvasRect.left}}{\text{canvasRect.width}} \times 2 - 1, \quad \text{ndcY} = -\left(\frac{\text{stageCenterY} - \text{canvasRect.top}}{\text{canvasRect.height}} \times 2 - 1\right)$$
   - Unprojects `(ndcX, ndcY, 0.5)` via a pre-allocated `THREE.Vector3` (`rayDir.unproject(camera).sub(camera.position).normalize()`) onto the `z = 0` plane (`t = -camera.position.z / rayDir.z`, `plateWorldPos = camera.position + rayDir * t`).
   - Scales the plate proportionally to `(stageRect.width / canvasRect.width)` and visible frustum width at `z = 0` so the plate always fits comfortably inside `.catch-stage` at `375px`, `390px`, `768px`, and `1280px` without clipping or spilling into `.catch-copy`.

3. **Non-Overlapping Sea-to-Plate Choreography**:
   - **Smoothed progress**: `currentProgress = THREE.MathUtils.damp(currentProgress, targetProgress, SCENE_SCROLL_DAMPING, delta)` (`lambda = 7.5`).
   - **Camera framing**: `camera.fov = 38`, `camera.position.y = 0.15`, `camera.position.z = THREE.MathUtils.lerp(6.2, 5.0, smoothStep(0.35, 1.0, p))`.
   - **Hero open-water fish anchor (`p = 0`)**:
     - Wide (`>= 768px`): right coastal corridor (`x = +0.22 * frustumWidthAtZ0`, `y = +0.06 * frustumHeightAtZ0`, `z = 0.2`), cleanly clear of the `max-width: 544px` left-aligned hero typography and CTAs.
     - Compact (`< 768px`, `375px` & `390px`): upper-center coastal water (`x = 0`, `y = +0.18 * frustumHeightAtZ0`, `z = 0.2`), cleanly above `.hero-content` in the lower half.
   - **Ocean surface (`p = 0..0.58`)**: Positioned at `y = -0.05 * frustumHeightAtZ0`, gently translating downward and fading/receding cleanly across `p ∈ [0.22, 0.58]` (`--motion-scene-journey-water-exit-start` to `end`) so `#catch` frames the ceramic plate on clean Abyssal Midnight rather than underwater clutter.
   - **Ceramic plate (`p = 0.25..1.0`)**: Positioned at `plateWorldPos` (always pinned to `.catch-stage`'s projected world coordinates), hidden/off-screen until `p > 0.22` and rising smoothly into its resting angle (`tiltX = 0.34 rad`) by `p = 0.72` so the plate awaits the fish cleanly in `.catch-stage`.
   - **Fish trajectory (`p = 0..1`)**:
     - Quadratic/cubic Bezier interpolation from `heroAnchor` → `midArc` (peaking toward the unobstructed right/center corridor at `p = 0.48`, `z = +0.55` forward arc) → `plateWorldPos + (0, plateLandingOffsetY, 0.04)`.
     - Orientation aligns gently along the tangent during the leap (`p < 0.88`) and rotates smoothly to its plated presentation angle (`0.22 rad` 3/4 culinary profile facing camera) across `p ∈ [0.88, 1.0]`.
     - Swim frequency (`3.4 Hz`) and amplitude (`0.14`) multiply by `1 - smoothstep(0.72, 0.94, p)`, bringing the fish naturally to stillness as it lands on the plate garnish.

### 3. Three.js Runtime Module (`src/client/scene/coastalScene.ts`)

Every Three.js API below follows `context7` (`/mrdoob/three.js`) and the seven `.factory/skills/threejs-*` guides:

- **Tree-shaken imports**:
  - `import { ACESFilmicToneMapping, Color, DirectionalLight, Group, HemisphereLight, LoadingManager, MathUtils, Mesh, PCFShadowMap, PerspectiveCamera, PMREMGenerator, SRGBColorSpace, Scene, Timer, Vector3, WebGLRenderer, AnimationMixer, LoopRepeat } from 'three';` (or `import * as THREE from 'three'` only where Vite tree-shakes ES module exports cleanly; explicit named imports guarantee dead-code elimination of unused controls/helpers/geometries).
  - `import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';`
  - `import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';`
  - `import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';`
- **Renderer & Color Management (`threejs-fundamentals`)**:
  ```ts
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  ```
- **IBL & Coastal Lighting Rig (`threejs-lighting`)**:
  - Procedural `PMREMGenerator` from `RoomEnvironment` (`0.04` blur), disposing `room` and `pmremGenerator` immediately after extracting `.texture`; `scene.environmentIntensity = 0.72` (never using `material.envMapIntensity` since `scene.environment` is used).
  - `HemisphereLight(0x8bb8d4, 0x0b1f30, 0.9)` for natural sky-to-deep-water gradient fill.
  - Key `DirectionalLight(0xfff1dc, 2.6)` at `(3.5, 5.5, 4.5)` with `castShadow = true`, `shadow.mapSize.set(1024, 1024)`, tight frustum (`±3.2`), `shadow.normalBias = 0.02`, `shadow.bias = -0.0001`, `shadow.intensity = 0.65`.
  - Rim `DirectionalLight(0x52a6b8, 1.4)` at `(-4.0, 2.5, -3.5)` (`castShadow = false`) for crisp wet scale silhouettes.
  - Note: Zero `AmbientLight` needed, zero `PointLight`/`SpotLight` shadow cube passes (`<= 1` shadow pass total).
- **Loaders, Timeout & Pre-compilation (`threejs-loaders`, `threejs-performance`)**:
  - Single `LoadingManager` with `20000ms` abort timer (`manager.abort()`).
  - Single `GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder)` loading `sea-bream.glb`, `ceramic-plate.glb`, and `ocean-surface.glb` in parallel via `Promise.all(...)`.
  - Apply `SRGBColorSpace` verification on any manually configured texture; `GLTFLoader` sets color spaces on embedded WebP textures automatically.
  - Call `await renderer.compileAsync(scene, camera)` before revealing the canvas so the first rendered frame never stalls on shader compilation.
- **Materials, Fish Swim & Water Refraction (`threejs-materials`, `threejs-animation`)**:
  - **Fish (`sea-bream.glb`)**: Enhances the Meshy PBR `MeshStandardMaterial` (or upgrades to `MeshPhysicalMaterial` retaining Meshy maps: `map`, `normalMap`, `roughnessMap`, `metalnessMap`) with `clearcoat = 0.55`, `clearcoatRoughness = 0.22`, `roughness = 0.34` for realistic wet coastal scales. If `gltf.animations.length > 0`, drives skeletal clip with `AnimationMixer` (`LoopRepeat`, `Infinity`) while blending `action.setEffectiveWeight(1 - smoothstep(0.72, 0.94, p))` and calling `skinnedMesh.frustumCulled = false` (or `computeBoundingSphere()`) as required by `threejs-animation`. Always attaches `onBeforeCompile` spine-to-tail sinusoidal swim shader (`uSwimPhase`, `uSwimAmp`) driven by `Timer` (`uSwimAmp` smoothly drops to `0` at the plate, and is zeroed if `gltf.animations.length > 0` already provides full skeletal undulation).
  - **Ocean (`ocean-surface.glb`)**: Enhances the Meshy water mesh material via `onBeforeCompile` to animate dual-octave surface wave displacement (`uTime`, `uScrollProgress`), Schlick Fresnel sky/teal reflection (`#2D8EA0`, `fresnel: 0.45`), and submerged caustic light bands (`#B6E8F0`, `causticStrength: 0.28`) across the fish's swimming corridor. **Does not** use `MeshPhysicalMaterial.transmission > 0` to avoid the expensive second full-scene render pass (`threejs-performance`).
  - **Ceramic Plate (`ceramic-plate.glb`)**: `receiveShadow = true`, `castShadow = false` (or subtle contact shadow), `roughness: 0.32`.
- **Render Loop, Pause/Resume & Zero Per-Frame Allocations (`threejs-performance`)**:
  - Uses `const timer = new THREE.Timer(); timer.connect(document);`.
  - Pre-allocates all scratch `Vector3` and `Matrix4` objects outside `animate()`.
  - `IntersectionObserver` on `.coastal-story-band` (`threshold: 0`) + `document.addEventListener('visibilitychange', ...)`:
    - When off-screen OR `document.hidden === true`, calls `renderer.setAnimationLoop(null)` so zero `requestAnimationFrame` callbacks execute.
    - When visible again, resets `timer` via `update()` and calls `renderer.setAnimationLoop(animate)` once (never spawning duplicate loops).
- **Complete Disposal & Context-Loss Recovery (`AC16`, `AC19`)**:
  - Listens to `canvas.addEventListener('webglcontextlost', onContextLost)` (`event.preventDefault()`, triggers fallback + teardown).
  - `destroy()` disconnects `IntersectionObserver`, `ResizeObserver`, `visibilitychange`, `scroll`, and `webglcontextlost` listeners; stops `renderer.setAnimationLoop(null)`; calls `mixer?.stopAllAction()`, `mixer?.uncacheRoot(fishRoot)`, `timer.dispose()`; traverses `scene` calling `child.geometry?.dispose()`, disposing every texture on every material (`for (const val of Object.values(mat)) if (val?.isTexture) val.dispose()`), `mat.dispose()`, and `child.dispose()`; disposes `scene.environment?.dispose()`; calls `renderer.dispose()` and `renderer.forceContextLoss()` when permanently tearing down; removes the `<canvas>` node and switches `<html data-scene-state="fallback">`.

### 4. Meshy 3D Asset Specifications & Optimisation Pipeline (`AC6`, `AC7`)

All three 3D assets must originate from `meshy` (`meshy-7.1` geometry + `meshy-7` PBR textures) with **zero** hand-drawn SVG or code-built placeholder meshes.

| Asset & Path | Meshy Pipeline & Parameters | Exact Meshy Prompts | Target Tris (Pre → Post) | Texture Cap (Post) | Budget (Gzipped) |
|---|---|---|---|---|---|
| **Fish** (`public/models/sea-bream.glb`) | `text_to_3d_preview` (`ai_model: "meshy-7.1"`, `target_polycount: 10000`, `topology: "triangle"`, `auto_size: true`) → `text_to_3d_refine` (`ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`) → `check_rigging` (if riggable: `rig_model` + `animate_model`; otherwise retain unrigged clean mesh for GPU swim shader) | **Preview**: `"Realistic European sea bream (Dorade Royale), whole fresh coastal fish in natural neutral horizontal swimming pose, straight spine along Z axis, symmetrical pectoral fins, delicate dorsal fin, forked tail fin, clean silhouette, no base, no stand, culinary seafood quality"`<br>**Refine**: `"Photorealistic fresh sea bream scales with shimmering silver-blue iridescent flanks, subtle dark dorsal sheen, faint golden-coral gill flash, clear dark eye, natural wet marine moisture specular"` | `~10,000` → `~6,500–8,000` | Albedo `1024px` WebP, Normal & ORM `512px` WebP | **<= 300 KB** (Target: `180–240 KB`) |
| **Ceramic Plate with Garnish** (`public/models/ceramic-plate.glb`) | `text_to_3d_preview` (`ai_model: "meshy-7.1"`, `target_polycount: 8000`, `topology: "triangle"`, `auto_size: true`) → `text_to_3d_refine` (`ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`) | **Preview**: `"Artisanal stoneware oval seafood dinner plate in matte deep slate-navy ceramic glaze, garnished neatly along the rim with roasted lemon half, sprigs of coastal samphire sea fennel, and delicate herb butter droplets, open center space ready for a whole fish, no fish on plate, clean tabletop bottom"`<br>**Refine**: `"Handmade dark coastal stoneware glaze with subtle mineral speckles, warm charred lemon caramelization, crisp fresh green sea fennel and parsley herbs, natural matte-satin PBR ceramic roughness"` | `~8,000` → `~5,000–6,800` | Albedo `1024px` WebP, Normal & ORM `512px` WebP | Target: `140–190 KB` |
| **Ocean Surface** (`public/models/ocean-surface.glb`) | `text_to_3d_preview` (`ai_model: "meshy-7.1"`, `target_polycount: 6000`, `topology: "triangle"`, `auto_size: true`) → `text_to_3d_refine` (`ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`) | **Preview**: `"Gentle sculpted Atlantic ocean water surface patch, organic rolling coastal swells and soft ripples, wide flat-ish rectangular sea plane with natural wave crests, clean edges, no foam props, no rocks, no boats"`<br>**Refine**: `"Deep Atlantic teal-navy ocean water surface with subtle sun-dappled wave ripples, organic caustic highlights, smooth wet specular water roughness"` | `~6,000` → `~3,000–4,500` | Albedo/Normal `512px` WebP | Target: `60–100 KB` |

- **Total estimated Meshy credit spend**: `~90–99` credits out of `1,100` available (`3 × (20 + 10)` = `90` base + `1` `check_rigging` + up to `8` if riggable), leaving `> 1,000` credits headroom.
- **Asset Optimisation Commands (`threejs-asset-pipeline`)**:
  ```bash
  npx @gltf-transform/cli inspect public/models/raw/<asset>.glb
  npx @gltf-transform/cli optimize public/models/raw/<asset>.glb public/models/<asset>.glb \
    --compress meshopt \
    --meshopt-level high \
    --texture-compress webp \
    --texture-size 1024 \
    --simplify true \
    --simplify-ratio 0.75 \
    --simplify-error 0.002 \
    --weld true
  # For ocean-surface.glb and secondary maps, cap at --texture-size 512 if needed to meet budgets
  npx @gltf-transform/cli validate public/models/<asset>.glb --ignore ACCESSOR_WEIGHTS_NON_NORMALIZED
  npx @gltf-transform/cli inspect public/models/<asset>.glb
  gzip -c public/models/<asset>.glb | wc -c
  ```
- **Combined 3D Payload Budget (`AC7`)**:
  - Fish (`sea-bream.glb`): **<= 300 KB gzipped** (`307,200` bytes).
  - Combined 3D payload (all `.glb` models + `MeshoptDecoder` share if measured separately): **<= 600 KB gzipped** (`614,400` bytes).
- **Same-Scene Static Fallback Render (`AC17`)**:
  - During Implementation, capture a high-resolution (`1200×900`) transparent or `#0D2235`-matched render of the exact `sea-bream.glb` plated onto `ceramic-plate.glb` under the identical Three.js lighting rig, and encode it as `public/images/plated-catch-fallback.avif` and `public/images/plated-catch-fallback.webp` (`<img src="/images/plated-catch-fallback.webp" ...>` inside `<picture>`).
- **Provenance Documentation (`AC6`)**:
  - Commit `public/models/README.md` listing each file, Meshy source, exact `preview` / `refine` / `check_rigging` task IDs, exact prompts, pre/post triangle counts, texture resolutions, and raw/gzipped byte sizes.

### 5. Capability Gating, Deferred Loading & Failure Recovery (`AC14`, `AC17`–`AC20`)

`src/client/sceneEligibility.ts` provides a pure, unit-testable module with zero dependency on `three`:

```ts
export type FallbackReason =
  | 'reduced-motion'
  | 'save-data'
  | 'low-memory'
  | 'low-cores'
  | 'no-webgl';

export interface SceneEligibilityResult {
  eligible: boolean;
  reason?: FallbackReason;
}

export function evaluate3DEligibility(win: Window, nav: Navigator, doc: Document): SceneEligibilityResult;
export function computeStoryScrollProgress(heroHeight: number, catchTop: number, settleTop: number): number;
export function scheduleDeferredSceneLoad(
  win: Window,
  onTrigger: () => void,
  idleTimeoutMs?: number,
): () => void;
```

- **Eligibility Check Order**:
  1. `win.matchMedia('(prefers-reduced-motion: reduce)').matches` → `'reduced-motion'`
  2. `(nav as { connection?: { saveData?: boolean } }).connection?.saveData === true` → `'save-data'`
  3. `typeof (nav as { deviceMemory?: number }).deviceMemory === 'number' && nav.deviceMemory <= 2` → `'low-memory'`
  4. `typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4` → `'low-cores'`
  5. Probe an offscreen `<canvas>` with `getContext('webgl2') ?? getContext('webgl')`; if `null` or throws → `'no-webgl'`
- **Deferred Trigger (`AC14`)**:
  - Only when `eligible === true` does `scheduleDeferredSceneLoad` register:
    - `requestIdleCallback(trigger, { timeout: 1500 })` (with `setTimeout(trigger, 1500)` fallback if `requestIdleCallback` is absent), AND
    - one-time `{ passive: true, once: true }` `scroll` listener on `win` so immediate user scrolling starts loading right away.
  - Whichever fires first cancels the other and dynamically executes `import('./scene/coastalScene')`.
- **Unhappy Paths**:
  - **Runtime `prefers-reduced-motion: reduce` toggle (`AC18`)**: `matchMedia` `change` listener immediately sets `html[data-scene-state="fallback"]`, disposes the Three.js controller, removes the `<canvas>`, reveals `.catch-fallback-picture`, and keeps all `.reveal` elements visible (`initReveal()` already guarantees this).
  - **GLB 404 / network error / `20s` timeout / `webglcontextlost` (`AC19`)**: Caught inside `coastalScene.ts`, triggers `destroy()`, logs zero uncaught rejections, sets `data-scene-state="fallback"`, and leaves `.hero-image` and `.catch-fallback-picture` cleanly displayed.
  - **JS Disabled / Missing `IntersectionObserver` (`AC20`)**: Static HTML sets no `data-scene-state="active"` attribute; `.hero-image` and `.catch-fallback-picture` are visible by default, and `.reveal` defaults to `opacity: 1; transform: none`.

### 6. Removal of WI-2 SVG Artifacts & Preservation of v1.1.0 Features (`AC5`, `AC22`)

- **Removed**:
  - `renderHeroWaveSvg()`, `renderStoryFishSvg()`, `renderStaticPlateFishSvg()` in `src/render/page.ts`.
  - `.hero-coastal-layer`, `.hero-wave-band`, `.hero-wave-svg`, `.story-fish-anchor`, `.story-fish`, `.story-fish-static`, `.catch-image-frame`, `.catch-image`, `.catch-shimmer`? Note: keep `.catch-shimmer` or apply it cleanly to `.catch-stage` for the one-shot Catch reveal shimmer, while removing `.story-fish`, `.story-fish-static`, `.hero-wave-svg`, `.hero-coastal-layer`, `.hero-wave-band`, and the stock salmon `catch-image` overlay.
  - `computeHeroParallaxOffsets`, `computeWaveState`, `computeFishState`, `MotionDriver` story fish/wave CSS timeline logic in `src/client/motion.ts` and `@keyframes story-fish-compact`, `story-fish-wide`, `hero-wave-leap`, `hero-parallax-*` in `src/styles/main.css`.
- **Preserved**:
  - Clipped About scroll depth (`.about-frame` / `.about-coast` / `.about-dining`, `computeAboutParallaxOffset`) in `src/client/motion.ts` and `src/styles/main.css`.
  - Sticky header & mobile drawer (`src/client/nav.ts`), one-shot scroll reveals (`src/client/reveal.ts`), reservation form & `submitReservationRequest` (`src/client/reservation.ts`, `src/services/booking.ts`), SEO/JSON-LD (`src/render/seo.ts`), and 100% data-driven copy (`src/data/site.json`, `src/data/menu.json`).

---

## Decisions (Architecture Decision Records)

### ADR-1: Vanilla Three.js (`WebGLRenderer`, r186) with Dynamic Import, Zero Extra Animation Libraries
- **Decision**: Use `three` (tree-shaken ES modules with `WebGLRenderer`) loaded solely via `import('./scene/coastalScene')` after idle or first scroll, with no React, GSAP, or Lenis.
- **Context**: The site is static-first Vanilla TypeScript (`vite` build, `2.0.0` redesign) requiring sub-1 s mobile LCP, `0.00` CLS, single-canvas rendering, and strict control over GPU memory and disposal.
- **Alternatives considered**:
  1. *React Three Fiber (`@react-three/fiber`)* — rejected: adds React + reconciliation runtime overhead and violates the vanilla no-React constraint.
  2. *`WebGPURenderer` (`three/webgpu`)* — rejected: larger bundle footprint (`three.webgpu.js` + `three.tsl.js`), uneven mobile Safari/Linux headless WebGL fallback behavior in QA, and no TSL compute particle workload required here.
  3. *GSAP ScrollTrigger / Lenis* — rejected: adds bundle weight and risks native scroll hijacking (`AC11`); `THREE.MathUtils.damp` + native scroll geometry already delivers deterministic 60 fps interpolation.
- **Consequences**: Initial JS bundle stays virtually identical to v1.1.0; `three` downloads asynchronously only on capable devices; zero external scroll-hijacking risks.

### ADR-2: `EXT_meshopt_compression` + Embedded WebP Textures via `gltf-transform`
- **Decision**: Optimize all Meshy `.glb` models with `@gltf-transform/cli optimize --compress meshopt --meshopt-level high --texture-compress webp` (`1024px` max albedo, `512px` normal/ORM/water) and wire `GLTFLoader.setMeshoptDecoder(MeshoptDecoder)` at runtime.
- **Context**: `AC7` caps the fish model at `<= 300 KB` gzipped and total 3D payload at `<= 600 KB` gzipped.
- **Alternatives considered**:
  1. *Draco + KTX2 (`DRACOLoader` + `KTX2Loader`)* — rejected: requires both Draco WASM and Basis Universal transcoder files (`ktx` CLI toolchain dependency not guaranteed in workspace and adds decoder initialization weight), whereas `MeshoptDecoder` is a compact single-file module (`meshopt_decoder.module.js`) that compresses geometry, normals, UVs, and any animation tracks cleanly while pairing directly with HTTP gzip.
  2. *Uncompressed `.glb` with PNG/JPEG textures* — rejected: raw Meshy 2k PBR exports routinely exceed `3–10 MB`, failing `AC7`.
- **Consequences**: Minimal decoder overhead, fast CPU decode on mobile, `5–10×` smaller wire transfer well inside `300 KB` / `600 KB` gzipped budgets, and only one decoder (`MeshoptDecoder`) required on `GLTFLoader`.

### ADR-3: Single Sticky WebGL Canvas with Live DOM-Projected Plate Alignment
- **Decision**: Render the hero ocean, swimming fish, and ceramic plate inside one `position: sticky; height: 100svh` `<canvas>` inside `.coastal-story-band`, projecting `.catch-stage`'s live `getBoundingClientRect()` into Three.js world space rather than using CSS viewport offsets or separate canvases.
- **Context**: `AC9` mandates a single `<canvas>` and `WebGLRenderer`; `AC4`, `AC12`, and `AC13` require exact alignment with `.catch-stage` across `375`, `390`, `768`, and `1280` px even if `menu.json` Catch copy length changes.
- **Alternatives considered**:
  1. *Two separate canvases (`#home` and `#catch`)* — rejected: violates `AC9` and cannot render continuous 3D travel between sections.
  2. *Hardcoded per-breakpoint world coordinates (like WI-2's token waypoints)* — rejected: brittle against dynamic `menu.json` copy heights and aspect-ratio changes.
- **Consequences**: Plate placement adapts automatically to every viewport width, orientation change, and Catch copy length with zero layout shift and guaranteed text non-overlap.

### ADR-4: Meshy Rig Verification Gate + GPU Sinusoidal Swim Shader & Single-Pass Water Shader
- **Decision**: Run `meshy:check_rigging` on `sea-bream.glb` (applying `rig_model` + `animate_model` if supported), and always pair the Meshy fish material with a custom `onBeforeCompile` spine-to-tail swim wave shader (`uSwimPhase`, `uSwimAmp`) that smoothly tapers to `0` at plate arrival; enhance Meshy's `ocean-surface.glb` via `onBeforeCompile` Fresnel refraction and caustic shimmer rather than `MeshPhysicalMaterial` transmission.
- **Context**: `meshy:list_animations` and `meshy:rig_model` show Meshy auto-rigging supports `biped`/`quadruped` skeletons only. Meanwhile, `threejs-performance` warns that `transmission > 0` triggers a full second opaque scene render pass every frame, halving mobile fill-rate headroom.
- **Alternatives considered**:
  1. *Assume `rig_model` succeeds for a fish without fallback* — rejected: high likelihood `check_rigging` rejects non-biped/quadruped fish topology.
  2. *Hand-code fish or water geometry in Three.js* — rejected: explicitly prohibited by `AC6`.
  3. *`MeshPhysicalMaterial({ transmission: 1 })` on ocean mesh* — rejected: doubles draw calls and fill-rate cost on mid-range mobile GPUs.
- **Consequences**: Preserves 100% Meshy-authored geometry and PBR textures while guaranteeing smooth, lifelike swimming motion and single-pass 60 fps ocean refraction/caustics.

### ADR-5: Procedural `RoomEnvironment` PMREM + 3-Light Coastal Rig (Single Shadow Map)
- **Decision**: Light the scene using `PMREMGenerator` + `RoomEnvironment` (`environmentIntensity = 0.72`) plus a `HemisphereLight`, one shadow-casting warm key `DirectionalLight` (`1024×1024` `PCFShadowMap`), and one unshadowed coastal rim `DirectionalLight`.
- **Context**: `threejs-loaders` notes glTF PBR materials render black without lights/environment, while `threejs-performance` cautions against large external HDR downloads and multi-light shadow passes.
- **Alternatives considered**:
  1. *External `.hdr` / `.exr` environment map* — rejected: adds network latency and `200–800 KB` payload competing with the 3D asset budget.
  2. *Shadows on multiple lights* — rejected: extra depth passes per frame on mobile.
- **Consequences**: Zero external environment network fetch, crisp specular highlights on wet scales and ceramic glaze, and `<= 1` shadow depth pass per frame.

### ADR-6: Synchronous Capability Gate + Idle/Scroll Deferral + Same-Scene Static Plated Fallback
- **Decision**: Gate Three.js initialization synchronously via `evaluate3DEligibility()` before any dynamic import, trigger loading only on idle (`1500ms`) or scroll, and render `plated-catch-fallback.avif` / `.webp` (captured from the same 3D fish + plate scene) whenever 3D is ineligible, fails, loses context, or reduced motion is toggled.
- **Context**: `AC14` requires cold mobile `LCP < 1,000 ms` and `CLS = 0.00` with `three` excluded from the critical bundle; `AC17`–`AC19` require seamless static fallback without falling back to the old stock salmon photo or SVG icon.
- **Alternatives considered**:
  1. *Eager Three.js import at startup* — rejected: bloats critical bundle and delays mobile LCP.
  2. *Keep v1.1.0 Unsplash salmon photo as fallback* — rejected: salmon photo mismatches `Charred Cornish hake` and violates the "rendered from the same 3D scene" requirement in `AC17`.
- **Consequences**: Critical path remains light HTML + CSS + tiny JS; low-end and Save-Data devices download `0` bytes of `three` or `.glb`; every user sees the exact same culinary design language.

---

## UI

### Inspo Visual References

| Site | Link | What we take | What we leave |
|---|---|---|---|
| **Mirazur** | `https://mirazur.fr` | High-contrast transitional serif (`Newsreader`) display presence, coastal slate-blue and stone breathing room, unhurried fine-dining pacing | Centered multi-button stack over hero, all-caps micro-navigation, decorative flower emblems |
| **Atomix** | `https://atomixnyc.com` | Deep atmospheric dark canvas balanced by understated coral accents, restrained single-line top navigation | Centered floating navigation without hero headline/CTA, zero visible body hierarchy above the fold |
| **Belmond** | `https://belmond.com` | Deep ocean teal-navy horizon palette (`#0E6E6C` / `#0D2235`) and calm hospitality transitions between hero and editorial bands | `10px` body font scale, `50px` pill CTAs, logo cloud strips |
| **Flos** | `https://flos.com` | Sculptural subject lit against a deep dark field occupying open right-side space opposite crisp, concise left-aligned copy | `0px` sharp button corners, uppercase button labels, e-commerce search/cart chrome |

### Screens & States

1. **Initial Paint / LCP State (`0 ms – < 1,000 ms`)**:
   - `.hero-image` renders immediately (`opacity: 1`, `fetchpriority="high"`) behind localized scrims; `<h1>`, `.hero-tagline`, and `.hero-actions` enter over `460ms` (`0ms` / `90ms` / `180ms` stagger, cancelled on focus). Zero WebGL `<canvas>` overhead blocks LCP (`CLS = 0.00`).
2. **3D Loading & Shader Compilation**:
   - Canvas stays `opacity: 0` while `sea-bream.glb`, `ceramic-plate.glb`, and `ocean-surface.glb` download in parallel and `compileAsync` runs. Hero poster and `.catch-fallback-picture` stay cleanly visible with zero empty rectangles or loading spinners.
3. **Active 3D Sea-to-Plate Journey (`0% / 25% / 50% / 75% / 100%` scroll)**:
   - `0%` (`#home`): Sea bream swims smoothly in sunlit refracting coastal swells across the right/upper ocean clearing; left-aligned `<h1>` and CTAs remain `>= 4.5:1` / `>= 3:1` legible and clickable.
   - `25%–75%` (transition): Water surface recedes cleanly; fish arcs forward and downward along the clear corridor without crossing hero copy, Catch copy, or navigation links.
   - `100%` (`#catch`): Fish rests garnished on the dark stoneware ceramic plate aligned directly inside `.catch-stage`, opposite `.catch-copy` (`Charred Cornish hake`, `Catch of the day`, description, `£32`).
4. **Static Fallback State (`no-webgl`, `deviceMemory <= 2`, `hardwareConcurrency <= 4`, `saveData: true`, `prefers-reduced-motion: reduce`)**:
   - `three` and `.glb` models are never requested. Hero renders the coastal poster; `.catch-stage` renders `plated-catch-fallback.avif` / `.webp` at `opacity: 1`.
5. **Error / Context-Loss State (`HTTP 404/500`, `20s` abort, `webglcontextlost`)**:
   - Canvas is disposed and removed; `<html data-scene-state="fallback">` reveals the static plated-fish WebP/AVIF render with zero black boxes and zero uncaught errors.
6. **JS Disabled / Missing `IntersectionObserver`**:
   - Static hero poster, static plated-fish fallback, all `.reveal` sections, menu categories, About copy, Visit details, and reservation form render at `opacity: 1`.
7. **Mobile Drawer & Reservation Form States**:
   - Mobile drawer (`< 768px`) toggles `inert`, `aria-hidden`, `aria-expanded`, `Escape` focus restore, and `220ms` slide/fade; reservation form preserves empty, client-validation error (`aria-invalid="true"`, first-invalid focus), submitting, `"not a confirmed booking"` success banner, and failure banner states.

### Responsive Behaviour (`375px`, `390px`, `768px`, `1280px`)

- **`375×812` & `390×844` (Mobile)**: Single-column stack, hamburger drawer, `46px` hero `<h1>` anchored in the lower half with `42%` upper ocean clearing for the swimming fish; `#catch` stacks `.catch-copy` above a `260px`-min-height `.catch-stage` framing the 3D plate cleanly below all copy. Zero horizontal overflow.
- **`768×1024` (Tablet)**: Single-line top navigation (`Home`, `Menu`, `About`, `Reservations`, `Visit us`), lower-left hero copy (`max-width: 544px`) opposite right coastal ocean corridor, 2-column `.catch-grid` (`.catch-copy` left, `.catch-stage` right), 2-column Menu, About, and Visit grids.
- **`1280×800` (Desktop)**: `84px` hero `<h1>` (`-0.03em` tracking) in the lower-left clearing, wide right-hand 3D ocean stage, 2-column `.catch-grid` (`48px` gutter), 2-column Reservations and Menu grids.

### Accessibility Notes

- Canvas and `.coastal-canvas-stage` carry `aria-hidden="true"`, `tabindex="-1"`, and `pointer-events: none`.
- Focus rings use Soft Coral (`#F3A18B`, `9.1:1` on `#071724`, `7.9:1` on `#0D2235`) across all dark surfaces and Burnt Coral (`#B83E25`, `5.2:1` on `#F6F7F5`, `4.67:1` on `#EFE9DF`) across light surfaces.
- Localized scrims (`rgba(7, 23, 36, 0.88)`) behind hero copy ensure `>= 4.5:1` / `>= 3:1` contrast regardless of ocean highlights.
- Live `prefers-reduced-motion: reduce` toggle immediately stops `requestAnimationFrame`, disposes WebGL, restores `.catch-fallback-picture`, and keeps all revealed sections permanently visible (`opacity: 1`).

### DESIGN.md Token & Component Usage Map

| Page Area / Screen | `DESIGN.md` Tokens & Components Used |
|---|---|
| **Sticky Header & Drawer** | `site-header`, `mobile-drawer`, `colors.primary-frosted`, `colors.primary`, `colors.on-primary`, `colors.tertiary-light`, `typography.brand-wordmark`, `typography.label-sm`, `motion.drawer-duration` |
| **Continuous Coastal 3D Band (`#home` + `#catch`)** | `coastal-story-band`, `coastal-canvas-stage`, `hero-scrim`, `hero-scrim-clear`, `button-primary`, `button-secondary-hero`, `catch-highlight`, `catch-stage`, `catch-shimmer`, `catch-tag`, `scene-ocean-material`, `scene-ocean-refraction`, `scene-caustic-shimmer`, `scene-key-light`, `scene-sky-light`, `scene-sea-bounce`, `scene-rim-light`, `colors.primary-deep`, `colors.primary`, `colors.on-primary`, `colors.tertiary-light`, `typography.hero-display`, `typography.hero-display-compact`, `spacing.hero-copy-max`, `spacing.catch-stage-min-height`, `motion.scene-*` |
| **Menu Grid** | `colors.surface`, `colors.on-surface`, `colors.on-surface-variant`, `colors.outline-variant`, `colors.tertiary`, `typography.heading-section`, `typography.heading-category`, `typography.body-strong`, `typography.meta-sm` |
| **About Band** | `section-warm`, `colors.surface-warm`, `colors.outline-variant`, `typography.heading-section`, `typography.heading-sub`, `typography.body-base`, `motion.parallax-about-*` |
| **Reservations** | `section-warm`, `form-input`, `field-focus-accent`, `button-primary`, `success-banner`, `error-banner`, `colors.surface-card`, `colors.outline`, `colors.error*`, `colors.success*`, `motion.message-duration` |
| **Visit Us & Footer** | `map-placeholder`, `colors.surface`, `colors.surface-mist`, `colors.primary`, `colors.on-primary`, `colors.tertiary-light`, `typography.meta-sm` |

**Summary of `DESIGN.md` Changes vs. v1.1.0**:
- Added `primary-deep` (`#071724`), `accent-sea` (`#0E6E6C`), `stage-seam`, and marine/3D lighting & refraction color tokens (`sea-surface`, `sea-refraction`, `sea-caustic`, `light-key-warm`, `light-sky-fill`, `light-sea-bounce`, `light-rim-coastal`); shifted light ground `surface` / `on-primary` to `#F6F7F5` (Limestone Chalk); removed deprecated `wave-crest`.
- Updated hero display scale (`5.25rem` / `2.875rem`), added `hero-copy-max` (`544px`) and `catch-stage-min-height` (`260px`), removed all WI-2 SVG fish/wave/hero-parallax motion tokens, and added 26 `scene-*` tokens (camera, exposure, IBL, 3-point lighting, material roughness/clearcoat/Fresnel, damping, swim, and journey waypoints).
- Replaced `hero-wave-band` and `story-fish` components with `coastal-story-band`, `coastal-canvas-stage`, `catch-stage`, `coastal-seam-divider`, `coastal-sea-accent`, and `scene-*` material/light component bindings; validated cleanly with `npx -y @google/design.md lint DESIGN.md` (`0` errors, `0` warnings).

---

## Testing Strategy

| AC | Verification Method | Target Tool / File |
|---|---|---|
| **AC1, AC2** | Stage tool & skill usage logs + stop-on-failure check | `02-design.md`..`06-qa-report.md` |
| **AC3** | `npm run lint:design` (`0` errors) + `DESIGN.md` vs `tokens.css` & `main.css` token-parity assertions | `tests/design.test.ts` |
| **AC4, AC12, AC13** | Real-browser screenshots & bounding-box non-overlap + zero-overflow checks at `375`, `390`, `768`, `1280` px (`0%`, `25%`, `50%`, `75%`, `100%` scroll, forward & reverse) + resize | `chrome-devtools` QA (`docs/factory/WI-4/qa/`) |
| **AC5, AC22** | DOM render assertions verifying removal of `.story-fish*` / `.hero-wave-svg` and preservation of nav, drawer, menu, `site.json`/`menu.json` editing, SEO/JSON-LD, reveals, and booking hook | `tests/render.test.ts`, `tests/interaction.test.ts` |
| **AC6, AC7** | `@gltf-transform/cli validate` + `inspect` + `gzip -c` byte counts (`fish <= 300 KB`, `total <= 600 KB`) + `public/models/README.md` task ID audit | Build / CLI + `chrome-devtools` network panel |
| **AC8** | Dependency & import audit (`package.json`, `vite build` chunks) against `context7` docs | `package.json`, `vite build`, Code Review |
| **AC9–AC11, AC15, AC16** | Unit tests for `evaluate3DEligibility`, `computeStoryScrollProgress` (`[0, 1]` clamp, reverse determinism), `scheduleDeferredSceneLoad`, off-screen/`document.hidden` pause/resume, `dpr <= 2`, and `destroy()` GPU/listener cleanup (mocked WebGL in Vitest + real Chromium verification) | `tests/scene.test.ts`, `tests/motion.test.ts`, `chrome-devtools` trace (`fps`, `threejs-performance`) |
| **AC14, AC21** | Cold mobile `390×844` Lighthouse & Performance trace (`LCP < 1,000 ms`, `CLS = 0.00`, Accessibility/Best Practices/SEO = `100`, initial bundle free of `three`) | `chrome-devtools` + Lighthouse Mobile |
| **AC17–AC20** | Vitest tests for all 5 fallback gates, runtime `prefers-reduced-motion` toggle, GLB load rejection / `webglcontextlost`, JS-disabled / missing `IntersectionObserver`, plus browser fallback screenshot | `tests/scene.test.ts`, `tests/interaction.test.ts`, `chrome-devtools` QA |
| **AC23–AC25** | `npm test`, `npm run lint:design`, `npm run build` exit `0`; `06-qa-report.md` & `07-release-notes.md` (`v2.0.0`) | CI commands + Release artifacts |

---

## Risks

| Risk | Likelihood / Impact | Mitigation |
|---|---|---|
| Meshy `rig_model` rejects fish (`biped`/`quadruped` only) | High / Medium | Run `check_rigging` explicitly during asset creation; always ship our GPU sinusoidal spine-to-tail `onBeforeCompile` shader on the Meshy fish mesh so swimming animation works smoothly with or without skeletal bones. |
| Optimized Meshy GLBs exceed `300 KB` (fish) or `600 KB` (total) gzipped | Medium / High | Generate at `target_polycount` (`10k`/`8k`/`6k`), run `gltf-transform optimize` with `meshopt --level high` + `simplify` + `512px`/`1024px` WebP textures, and verify exact `gzip -c` byte sizes before committing. |
| Mobile FPS drops below 60 fps or first-frame shader compile jank | Medium / High | Cap `dpr <= 2`, avoid `MeshPhysicalMaterial` transmission double-pass, limit to 1 shadow-casting light (`1024×1024`), call `await renderer.compileAsync(scene, camera)` before showing canvas, and exclude low-end (`<= 2 GB` / `<= 4` cores) devices via eligibility gating. |
| 3D plate drifts from `.catch-stage` across viewports or edited `menu.json` copy | Low / High | Project `.catch-stage.getBoundingClientRect()` dynamically into camera world coordinates on resize and scroll rather than hardcoding pixel coordinates. |
| 3D scene obscures hero/Catch copy or fails WCAG AA contrast | Low / High | Enforce strict `z-index` hierarchy (`canvas: 1` < `scrims: 2` < `copy: 3`), left-clearing hero framing (`max-width: 544px`), and QA bounding-box overlap + contrast checks at `0/25/50/75/100%` scroll across all 4 widths. |
| Model CDN/asset fetch fails or `webglcontextlost` occurs | Low / Medium | `LoadingManager` `20s` abort timeout, promise catch + `webglcontextlost` listener calling `destroy()` and switching `data-scene-state="fallback"` cleanly to the static plated-fish WebP/AVIF render. |
| `DESIGN.md` vs `tokens.css` drift during Implementation | Low / Medium | Update `tests/design.test.ts` to assert 1:1 parity for all new color, spacing, and `scene-*` motion tokens. |

---

## Stage Tool & Skill Usage Log (Architecture & Design — Sam)

- **Skills read**:
  - `DESIGN.md` skill & `.factory/skills/gemini-frontend-design/SKILL.md` — structured `DESIGN.md` tokens/prose, strict 2-family / 3-size body discipline, sentence case, localized scrims, and Marquee Hero + Continuous Spatial Stage direction.
  - `.factory/skills/threejs-fundamentals/SKILL.md` — `WebGLRenderer`, `ACESFilmicToneMapping`, `SRGBColorSpace`, `dpr <= 2`, `PCFShadowMap`, `Timer`, `setAnimationLoop`, subtree disposal.
  - `.factory/skills/threejs-animation/SKILL.md` — `AnimationMixer`, `clipAction`, `uncacheRoot`, `MathUtils.damp`, `SkinnedMesh` bounding sphere handling.
  - `.factory/skills/threejs-loaders/SKILL.md` — `LoadingManager` (`abort()`), `GLTFLoader` + `MeshoptDecoder`, `PMREMGenerator` + `RoomEnvironment` disposal, `Promise.all` parallel loading.
  - `.factory/skills/threejs-asset-pipeline/SKILL.md` — `@gltf-transform/cli` `inspect` / `optimize` (`--compress meshopt --meshopt-level high --texture-compress webp`) / `validate` pipeline.
  - `.factory/skills/threejs-materials/SKILL.md` — `MeshStandardMaterial` / `MeshPhysicalMaterial` (`clearcoat`), `onBeforeCompile` shader hooks, avoiding `transmission > 0` double-pass cost.
  - `.factory/skills/threejs-lighting/SKILL.md` — `HemisphereLight`, directional key + rim rig, tight shadow frustum, `scene.environmentIntensity`.
  - `.factory/skills/threejs-performance/SKILL.md` — `compileAsync`, off-screen / hidden-tab loop cancellation, zero per-frame vector/matrix allocations, `renderer.info` draw-call budgeting.
- **MCP tools called**:
  - `inspo:recommend` — returned `marquee-hero` macrostructure recommendation, palette anchors, hero/spacing guidance, and exemplars (`standardvision-com`, `useorigin-com`, `belmond-com`, `epicgames-com`).
  - `inspo:search_screens` (×2: `food-beverage` coastal fine dining + `dark` immersive 3D editorial) — returned `mirazur-fr`, `atomixnyc-com`, `dinnerbyheston-com`, `flos-com`, `loewe-com`, `bbcearth-com--nature`, `belmond-com`.
  - `inspo:get_design_system` (×4: `mirazur-fr`, `atomixnyc-com`, `belmond-com`, `flos-com`) — retrieved exact type ramps, palettes, spacing scales, and CSS variables for our 4 cited references.
  - `context7:resolve-library-id` — resolved Three.js to `/mrdoob/three.js`.
  - `context7:query-docs` (×3 on `/mrdoob/three.js`) — verified `GLTFLoader` (`setDRACOLoader`, `setMeshoptDecoder`, `setKTX2Loader`), `AnimationMixer` (`clipAction`, `update`, `uncacheRoot`), `Timer` (`connect`, `update`, `getDelta`, `getElapsed`, `dispose`), and `WebGLRenderer` (`toneMapping`, `outputColorSpace`, `setPixelRatio`, `setSize`, `compileAsync`, `dispose`, `forceContextLoss`).
  - `meshy:get_balance` — confirmed `1100` credits on `plan: "pro"`, `downloads.unlimited: true`, and per-tool credit pricing (`text_to_3d_preview`: 20, `text_to_3d_refine`: 10, `check_rigging`: 1, `rig_model`: 5, `animate_model`: 3).
  - `meshy:list_animations` (`search: "swim"`) — returned 12 animations (`biped` and `quadruped` only; 0 fish actions), surfacing the rigging constraint mitigated in ADR-4.
- **Note**: `chrome-devtools` is provisioned for QA (`AC24`); v1.1.0 baseline visual issues were inspected directly from `docs/factory/WI-2/qa/after-desktop-1280-hero.png`, `after-desktop-1280-catch.png`, `after-mobile-390-hero.png`, and `after-mobile-390-catch.png`.
