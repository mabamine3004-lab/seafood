# WI-4 Implementation: Immersive 3D Redesign — Real 3D Fish from Sea to Plate

## Overview of Changes

Replaced the WI-2 inline-SVG sea-to-plate fish and wave story with a cohesive v2.0.0 coastal editorial layout built around a real-time Three.js WebGL sea-to-plate centerpiece sourced from Meshy (`sea-bream.glb`, `ceramic-plate.glb`, `ocean-surface.glb`), while preserving all existing site content, navigation, mobile drawer, Menu, About, Reservations form, Visit us, SEO/JSON-LD, and one-shot scroll reveals.

### Key Files Added & Updated

- **`package.json`, `package-lock.json`**: Added `three` (`^0.187.0`) as the sole runtime 3D dependency and `@types/three` (`^0.187.0`) as a devDependency (no React, GSAP, or Lenis). Version stays `1.1.0` until Stage 7 Release (`AC25`).
- **`public/models/sea-bream.glb`, `public/models/ceramic-plate.glb`, `public/models/ocean-surface.glb`, `public/models/README.md`**: Generated all three models with Meshy (`meshy-7.1` geometry + `meshy-7` 2K PBR textures), verified riggability (`check_rigging`), optimised via `@gltf-transform/cli` (`EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp`), validated (`0` errors), and documented full task provenance.
- **`public/images/plated-catch-fallback.avif`, `public/images/plated-catch-fallback.webp`**: Captured `1200×900` static fallback imagery from the live plated Three.js scene (`sea-bream.glb` on `ceramic-plate.glb` under the identical lighting rig) and encoded via `sharp` into AVIF (`24 KB`) and WebP (`33 KB`).
- **`src/styles/tokens.css`, `src/styles/main.css`**: Synced all 39 color, typography (`5.25rem` / `2.875rem` hero scale), spacing (`--hero-copy-max`, `--catch-stage-min-height`), and 56 motion tokens (including all 29 `--motion-scene-*` tokens) from `DESIGN.md`; rebuilt layout around `.coastal-story-band`, single sticky `.coastal-canvas-stage` (`z-index: 1`), localized hero directional scrims (`z-index: 2`), foreground copy (`z-index: 3`), `.catch-stage`, and `.catch-fallback-picture`; removed all obsolete WI-2 SVG/wave/fish CSS rules.
- **`src/render/page.ts`**: Wrapped `#home` and `#catch` inside `.coastal-story-band` with one decorative `.coastal-canvas-stage` + `<canvas class="coastal-canvas" aria-hidden="true">`, replaced `.catch-image-frame` / `.story-fish-anchor` with `.catch-stage` + `<picture class="catch-fallback-picture">`, and deleted `renderHeroWaveSvg()`, `renderStoryFishSvg()`, and `renderStaticPlateFishSvg()`.
- **`src/client/motion.ts`**: Removed WI-2 SVG fish/wave/hero-parallax drivers while retaining permanent `.is-hero-settled` handling, clipped About scroll depth (`css-timeline` / `IntersectionObserver`-gated `rAF` with `document.hidden` pause and resize config cache), and live `prefers-reduced-motion` switching.
- **`src/client/sceneEligibility.ts`, `src/main.ts`**: Implemented synchronous 5-gate eligibility (`prefers-reduced-motion: reduce`, `saveData === true`, `deviceMemory <= 2`, `hardwareConcurrency <= 4`, WebGL2/WebGL probe with immediate `WEBGL_lose_context` cleanup), `parseCssDurationMs` (supporting Vite-minified `1.5s` / `20s` and `ms` tokens), deterministic `computeStoryScrollProgress`, and `scheduleDeferredSceneLoad` (idle `1500ms` timeout or first `scroll`, dynamically importing `./scene/coastalScene`).
- **`src/client/scene/coastalScene.ts`, `src/types/three-addons.d.ts`**: Implemented the dynamically loaded Three.js scene:
  - Single `WebGLRenderer` (`antialias: true`, `alpha: true`, `dpr <= 2`, `ACESFilmicToneMapping`, `exposure: 1.08`, `SRGBColorSpace`, `PCFShadowMap`).
  - Procedural `RoomEnvironment` PMREM (`scene.environmentIntensity = 0.72`, immediate `room`/`pmrem` disposal) + `HemisphereLight`, single shadow-casting warm key `DirectionalLight` (`1024×1024`, `±3.2` frustum), and coastal rim `DirectionalLight`.
  - Single `LoadingManager` (`20s` abort timeout) + `GLTFLoader` with `MeshoptDecoder` fetching all three GLBs in parallel, followed by `await renderer.compileAsync(scene, camera)` before revealing `data-scene-state="active"`.
  - `onBeforeCompile` spine-to-tail sinusoidal swim shader on `sea-bream.glb` (plus `AnimationMixer` support when clips exist, tapering smoothly to stillness at plate arrival) and single-pass `onBeforeCompile` swells, Fresnel reflection, organic caustics, and smooth 4-edge alpha feathering on `ocean-surface.glb` (zero `transmission > 0` second pass).
  - Live DOM-to-world `.catch-stage` projection (`projectStageCenterToWorld`) with pre-allocated scratch vectors, `ResizeObserver`, `Timer`, `IntersectionObserver` + `visibilitychange` loop pause/single-resume, `webglcontextlost` recovery, and complete GPU/listener disposal (`destroy()`).
- **`tests/` (`design.test.ts`, `render.test.ts`, `motion.test.ts`, `interaction.test.ts`, `scene.test.ts`)**: Updated design/render/motion/interaction regression suites and added `tests/scene.test.ts` covering all 5 fallback gates, deferred loading, minified CSS duration parsing, scroll math, DPR clamping, `compileAsync` ordering, off-screen/`document.hidden` loop pause & resume, resize projection across `375`/`390`/`768`/`1280` px, load/timeout/context-loss recovery, and complete GPU disposal.
- **`README.md`, `CHANGELOG.md`**: Documented the v2.0.0 3D architecture, fallback render, Meshy provenance, and `[Unreleased]` WI-4 changes.

---

## Mandatory Skills & MCP Server Log (AC1, AC6, AC8)

### Skills Read

- `.factory/skills/threejs-fundamentals/SKILL.md` — applied `WebGLRenderer` setup (`ACESFilmicToneMapping`, `SRGBColorSpace`, `PCFShadowMap`, `dpr <= 2`, `setSize(w, h, false)`), `Timer`, `LoadingManager`, `ResizeObserver`, and subtree disposal.
- `.factory/skills/threejs-animation/SKILL.md` — applied `Timer.connect(document)` + `timer.update()` ordering, `MathUtils.damp`, `AnimationMixer` (`LoopRepeat`, `stopAllAction`, `uncacheRoot`), and `frustumCulled = false` on vertex-displaced meshes.
- `.factory/skills/threejs-loaders/SKILL.md` — applied `LoadingManager` (`manager.abort()`), `GLTFLoader.setMeshoptDecoder(MeshoptDecoder)`, parallel `Promise.all` loading, and `RoomEnvironment` PMREM cleanup.
- `.factory/skills/threejs-asset-pipeline/SKILL.md` — applied `@gltf-transform/cli` `inspect`, `resize`, `webp`, `weld`, `simplify`, `dedup`, `prune`, `meshopt --level high`, and `validate --ignore ACCESSOR_WEIGHTS_NON_NORMALIZED`.
- `.factory/skills/threejs-materials/SKILL.md` — applied `MeshPhysicalMaterial` wet clearcoat (`0.55`) preserving Meshy PBR maps, `onBeforeCompile` shaders, and single-pass transparent ocean setup before `compileAsync`.
- `.factory/skills/threejs-lighting/SKILL.md` — applied procedural `RoomEnvironment` PMREM (`scene.environmentIntensity = 0.72`) and 3-light coastal rig with a single tight `1024×1024` shadow map (`normalBias: 0.02`, `bias: -0.0001`).
- `.factory/skills/threejs-performance/SKILL.md` — applied `renderer.compileAsync(scene, camera)`, `dpr <= 2`, zero per-frame `Vector3` allocations, avoiding `transmission > 0`, and `setAnimationLoop(null)` pausing off-screen and when `document.hidden`.
- `.factory/skills/modern-web-guidance/SKILL.md` + `npx -y modern-web-guidance@latest retrieve "optimize-image-priority,parallax-scroll-effects,motion,performance,accessibility"` — applied hero LCP `fetchpriority="high"`, below-fold `loading="lazy"` without `fetchpriority="low"`, CSS Scroll-Driven `view()` + `@supports` for About depth, compositor-only transitions, and non-tabbable `aria-hidden` canvas.
- `.factory/skills/gemini-frontend-design/SKILL.md` & `DESIGN.md` — synced all tokens 1:1 into `src/styles/tokens.css` and `src/styles/main.css`.

### Context7 Lookups (`/mrdoob/three.js`)

1. `context7:resolve-library-id` (`"three.js"`) -> selected `/mrdoob/three.js`.
2. `context7:query-docs` (`WebGLRenderer ACESFilmicToneMapping SRGBColorSpace PCFShadowMap compileAsync setAnimationLoop dispose forceContextLoss Timer`) — confirmed `PCFShadowMap` (`PCFSoftShadowMap` removed/deprecated), `ACESFilmicToneMapping`, `SRGBColorSpace`, `compileAsync(scene, camera)`, `setSize(w, h, false)`, `dispose()`, and `forceContextLoss()`.
3. `context7:query-docs` (`GLTFLoader setMeshoptDecoder MeshoptDecoder LoadingManager abort RoomEnvironment PMREMGenerator`) — confirmed `GLTFLoader.setMeshoptDecoder(MeshoptDecoder)`, `LoadingManager.abort()`, and `RoomEnvironment` + `PMREMGenerator` disposal.
4. `context7:query-docs` (`AnimationMixer clipAction setEffectiveWeight stopAllAction uncacheRoot MeshPhysicalMaterial clearcoat onBeforeCompile`) — confirmed `AnimationMixer.clipAction`, `stopAllAction`, `uncacheRoot`, and `setEffectiveWeight`.

### Meshy Assets & Optimisation Log

`meshy:get_balance` confirmed `1,100` credits on `plan: "pro"` with `downloads.unlimited: true`.

1. **Sea Bream (`public/models/sea-bream.glb`)**
   - `text_to_3d_preview` (`01a264c0-330f-753f-a4a6-232d5017ea01`, `ai_model: "meshy-7.1"`, `target_polycount: 10000`, `topology: "triangle"`, `auto_size: true`, `should_remesh: true`):
     - Prompt: `"Realistic European sea bream (Dorade Royale), whole fresh coastal fish in natural neutral horizontal swimming pose, straight spine along Z axis, symmetrical pectoral fins, delicate dorsal fin, forked tail fin, clean silhouette, no base, no stand, culinary seafood quality"`
   - `text_to_3d_refine` (`01a264c2-74db-744b-a465-7491b732213f`, `ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`):
     - Texture prompt: `"Photorealistic fresh sea bream scales with shimmering silver-blue iridescent flanks, subtle dark dorsal sheen, faint golden-coral gill flash, clear dark eye, natural wet marine moisture specular"`
   - `check_rigging` (`01a264c3-8196-72a9-9176-27abcd38c88c`):
     - Returned `riggable: false`, `animation_type: "other"`, `animatable: false`, reason `unsupported_body_type` (*"The character is neither a biped nor a quadruped (for example a bird, a snake or an octopus), the two body types rigging supports."*). Driven by the GPU spine-to-tail sinusoidal swim shader (`onBeforeCompile`) per ADR-4.
   - Optimisation: `10,000` -> `7,200` triangles (`5,280` vertices); `2048×2048` -> `768×768` WebP PBR textures; `10,565,412` B raw -> `176,012` B optimised (**`166,785` B / `162.9 KB` gzipped**, budget `<= 300 KB`); `validate`: `0` errors.

2. **Ceramic Plate with Garnish (`public/models/ceramic-plate.glb`)**
   - `text_to_3d_preview` (`01a264c0-3e44-72d2-902b-415131d25d11`, `ai_model: "meshy-7.1"`, `target_polycount: 8000`, `topology: "triangle"`, `auto_size: true`, `should_remesh: true`):
     - Prompt: `"Artisanal stoneware oval seafood dinner plate in matte deep slate-navy ceramic glaze, garnished neatly along the rim with roasted lemon half, sprigs of coastal samphire sea fennel, and delicate herb butter droplets, open center space ready for a whole fish, no fish on plate, clean tabletop bottom"`
   - `text_to_3d_refine` (`01a264c2-7d92-73c1-9bc4-45306309c339`, `ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`):
     - Texture prompt: `"Handmade dark coastal stoneware glaze with subtle mineral speckles, warm charred lemon caramelization, crisp fresh green sea fennel and parsley herbs, natural matte-satin PBR ceramic roughness"`
   - Optimisation: `8,000` -> `7,548` triangles (`11,251` vertices); `2048×2048` -> `768×768` WebP PBR textures; `10,658,504` B raw -> `214,568` B optimised (**`198,057` B / `193.4 KB` gzipped**); `validate`: `0` errors.

3. **Ocean Surface (`public/models/ocean-surface.glb`)**
   - `text_to_3d_preview` (`01a264c0-4795-7137-8426-b82083707021`, `ai_model: "meshy-7.1"`, `target_polycount: 6000`, `topology: "triangle"`, `auto_size: true`, `should_remesh: true`):
     - Prompt: `"Gentle sculpted Atlantic ocean water surface patch, organic rolling coastal swells and soft ripples, wide flat-ish rectangular sea plane with natural wave crests, clean edges, no foam props, no rocks, no boats"`
   - `text_to_3d_refine` (`01a264c2-46e1-727b-9e49-04ef6850770f`, `ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`):
     - Texture prompt: `"Deep Atlantic teal-navy ocean water surface with subtle sun-dappled wave ripples, organic caustic highlights, smooth wet specular water roughness"`
   - Optimisation: `6,000` -> `4,500` triangles (`2,685` vertices); `2048×2048` -> `512×512` WebP PBR textures; `3,301,544` B raw -> `39,416` B optimised (**`33,162` B / `32.4 KB` gzipped**); `validate`: `0` errors.

- **Combined 3D GLB payload**: **`398,004` bytes (`388.7 KB` gzipped)** vs `<= 600 KB` budget.

---

## How to Run & Verify

```sh
npm install --include=dev
npm run lint:design
npm test
npm run build
npm run preview
```

---

## Verification Results

- **`npm run lint:design`**: Exited `0` (`0` errors, `0` warnings; `39` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `28` components).
- **`npm test`**: Exited `0` — **5 test files, 81 tests passed**:
  - `tests/design.test.ts`: 10/10 passed
  - `tests/render.test.ts`: 19/19 passed
  - `tests/motion.test.ts`: 7/7 passed
  - `tests/scene.test.ts`: 9/9 passed
  - `tests/interaction.test.ts`: 36/36 passed
- **`npm run build` (`tsc --noEmit && vite build`)**: Exited `0`:
  - `dist/index.html`: `26.63 kB` (`5.89 kB` gzip) — `0` `.story-fish` / `.hero-wave-svg` remnants
  - `dist/assets/index-Ba-2qHT1.css`: `27.28 kB` (`5.49 kB` gzip)
  - `dist/assets/index-DKytjbuV.js`: `15.95 kB` (`5.90 kB` gzip) — `0` references to `WebGLRenderer` or `MeshoptDecoder`
  - `dist/assets/coastalScene-Cvokd_Gw.js`: `685.33 kB` (`175.51 kB` gzip) — exclusive dynamic chunk for Three.js + `MeshoptDecoder`
- **`chrome-devtools` Live Production Smoke Check (`http://127.0.0.1:4173/`)**:
  - Desktop (`1280×800`) and mobile (`390×844`): `sceneState === "active"`, `scrollWidth === clientWidth` (`1280 === 1280`, `390 === 390`), `0` console errors, all 23 requests returned HTTP `200` (including all 3 `.glb` models and 9 decoded WebP texture blobs).
  - Reduced motion (`prefers-reduced-motion: reduce`): `sceneState === "fallback"`, `coastalScene` JS chunk and `.glb` models not fetched, `plated-catch-fallback.avif` rendered at `1200×900` (`opacity: 1`), `0` console errors.
  - Full multi-viewport (`375`, `390`, `768`, `1280` px) screenshot, trace, and Lighthouse Mobile audit remain for Stage 6 QA (`AC24`), and `2.0.0` version bump remains for Stage 7 Release (`AC25`).
