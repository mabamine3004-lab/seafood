# WI-4 Implementation Plan: Immersive 3D Redesign — Real 3D Fish from Sea to Plate

This plan breaks down the approved WI-4 architecture (`docs/factory/WI-4/02-design.md`), v2.0.0 design system (`DESIGN.md`), and acceptance criteria (`docs/factory/WI-4/01-requirements.md`) into small, ordered, verifiable implementation tasks.

- **Dependencies**: Adds `three` (tree-shaken ES modules, dynamically imported only on eligible devices) and `@types/three` (devDependency). No React, GSAP, Lenis, or other animation libraries (ADR-1).
- **Stop-and-report gate (`AC2`)**: If any required MCP server (`meshy`, `context7`, `chrome-devtools`) or Three.js skill fails, is unreachable, or reports insufficient Meshy credits, stop immediately and report the exact error in `docs/factory/WI-4/04-implementation.md` rather than falling back to hand-drawn SVG art, primitive code-built geometry, or unverified Three.js APIs.
- **Release scope note**: Version bump to `2.0.0` in `package.json`, finalizing `CHANGELOG.md`, and writing `docs/factory/WI-4/07-release-notes.md` belong to Stage 7 (Release, `AC25`); full multi-viewport browser QA screenshots and traces belong to Stage 6 (QA, `AC24`).

---

## Ordered Task Checklist

- [ ] **Task 1: Install Three.js dependency and verify current APIs via `context7` (`package.json`, `package-lock.json`)**
  - **Skills & MCP servers followed**: `threejs-fundamentals`, `coding-standards`; `context7` (`/mrdoob/three.js`).
  - **What to change**:
    - Install `three` as the sole new runtime dependency and `@types/three` as a devDependency (`npm install three && npm install -D @types/three`), committing updated `package.json` and `package-lock.json`.
    - Before writing any Three.js source code, confirm the installed `three` version's exact APIs via `context7` (`resolve-library-id` + `query-docs` on `/mrdoob/three.js`): `WebGLRenderer` (`ACESFilmicToneMapping`, `SRGBColorSpace`, `PCFShadowMap`, `setPixelRatio`, `setSize`, `compileAsync`, `setAnimationLoop`, `dispose`, `forceContextLoss`), `Timer` (`connect`, `update`, `getDelta`, `getElapsed`, `dispose`), `LoadingManager` (`abort`), `GLTFLoader` (`setMeshoptDecoder`), `MeshoptDecoder`, `RoomEnvironment`, `PMREMGenerator`, and `AnimationMixer` (`clipAction`, `update`, `stopAllAction`, `uncacheRoot`). Record exact `context7` lookups for `docs/factory/WI-4/04-implementation.md`.
    - Confirm `package.json` contains no React, GSAP, Lenis, or unapproved animation libraries.
  - **Test that proves it works**:
    - Run `npm run build` (`tsc --noEmit && vite build`) and confirm TypeScript resolves `three`, `three/addons/loaders/GLTFLoader.js`, `three/addons/libs/meshopt_decoder.module.js`, and `three/addons/environments/RoomEnvironment.js` cleanly, and `npm test` passes.
  - **Acceptance criteria**: AC1, AC2, AC8.

- [ ] **Task 2: Generate, optimise, and commit Meshy asset #1 — Sea bream fish (`public/models/sea-bream.glb`, `public/models/README.md`)**
  - **Skills & MCP servers followed**: `threejs-asset-pipeline`, `threejs-performance`, `threejs-animation`, `threejs-materials`; `meshy`.
  - **What to change**:
    - Call `meshy:get_balance` first to verify sufficient credits (`AC2` stop-and-report gate if unavailable or insufficient).
    - Generate the fish via `meshy:text_to_3d_preview` (`ai_model: "meshy-7.1"`, `target_polycount: 10000`, `topology: "triangle"`, `auto_size: true`) with exact prompt from `02-design.md`:
      `"Realistic European sea bream (Dorade Royale), whole fresh coastal fish in natural neutral horizontal swimming pose, straight spine along Z axis, symmetrical pectoral fins, delicate dorsal fin, forked tail fin, clean silhouette, no base, no stand, culinary seafood quality"`.
    - Refine via `meshy:text_to_3d_refine` (`ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`) with exact prompt:
      `"Photorealistic fresh sea bream scales with shimmering silver-blue iridescent flanks, subtle dark dorsal sheen, faint golden-coral gill flash, clear dark eye, natural wet marine moisture specular"`.
    - Run `meshy:check_rigging` on the refined task (ADR-4):
      - If riggable, run `meshy:rig_model` and `meshy:animate_model` (swim clip) and download the animated GLB.
      - If `check_rigging` declines auto-rigging (limbless fish vs `biped`/`quadruped` constraint), record the exact `check_rigging` response and download the refined mesh GLB for the GPU spine-to-tail swim shader (`onBeforeCompile`).
    - Download the raw GLB to a temporary scratch path outside `public/` (do not commit raw multi-MB exports).
    - Optimise with `npx -y @gltf-transform/cli` (`--compress meshopt --meshopt-level high --texture-compress webp --texture-size 1024 --simplify true --simplify-ratio 0.75 --simplify-error 0.002 --weld true`; reduce normal/ORM texture cap to `512` if needed to hit target `180–240 KB` gzipped) and output to `public/models/sea-bream.glb`.
    - Create `public/models/README.md` logging `sea-bream.glb`: source (`Meshy`), preview/refine/check_rigging (and rig/animate if applicable) task IDs, exact prompts, pre/post triangle counts, texture resolutions, and raw/gzipped byte sizes. Delete temporary raw file before commit.
  - **Test that proves it works**:
    - Run `npx -y @gltf-transform/cli validate public/models/sea-bream.glb --ignore ACCESSOR_WEIGHTS_NON_NORMALIZED` (`0` errors).
    - Run `npx -y @gltf-transform/cli inspect public/models/sea-bream.glb` and verify `EXT_meshopt_compression` + `EXT_texture_webp`, `~6,500–8,000` triangles, and texture dimensions `<= 1024px`.
    - Run `gzip -c public/models/sea-bream.glb | wc -c` and confirm strictly **<= 307,200 bytes (`<= 300 KB`)**.
  - **Acceptance criteria**: AC1, AC2, AC6, AC7.

- [ ] **Task 3: Generate, optimise, and commit Meshy asset #2 — Ceramic plate with garnish (`public/models/ceramic-plate.glb`, `public/models/README.md`)**
  - **Skills & MCP servers followed**: `threejs-asset-pipeline`, `threejs-performance`, `threejs-materials`; `meshy`.
  - **What to change**:
    - Generate via `meshy:text_to_3d_preview` (`ai_model: "meshy-7.1"`, `target_polycount: 8000`, `topology: "triangle"`, `auto_size: true`) with exact prompt from `02-design.md`:
      `"Artisanal stoneware oval seafood dinner plate in matte deep slate-navy ceramic glaze, garnished neatly along the rim with roasted lemon half, sprigs of coastal samphire sea fennel, and delicate herb butter droplets, open center space ready for a whole fish, no fish on plate, clean tabletop bottom"`.
    - Refine via `meshy:text_to_3d_refine` (`ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`) with exact prompt:
      `"Handmade dark coastal stoneware glaze with subtle mineral speckles, warm charred lemon caramelization, crisp fresh green sea fennel and parsley herbs, natural matte-satin PBR ceramic roughness"`.
    - Download raw GLB to a temporary scratch path, optimise via `@gltf-transform/cli optimize` (`--compress meshopt --meshopt-level high --texture-compress webp --texture-size 1024 --simplify true --simplify-ratio 0.75 --simplify-error 0.002 --weld true`; cap normal/ORM at `512` if needed for target `140–190 KB` gzipped), and write to `public/models/ceramic-plate.glb`.
    - Append full provenance (source `Meshy`, preview & refine task IDs, exact prompts, pre/post triangle counts, texture resolutions, raw/gzipped bytes) to `public/models/README.md`, and remove temporary raw file.
  - **Test that proves it works**:
    - Run `npx -y @gltf-transform/cli validate public/models/ceramic-plate.glb --ignore ACCESSOR_WEIGHTS_NON_NORMALIZED` (`0` errors).
    - Run `npx -y @gltf-transform/cli inspect public/models/ceramic-plate.glb` confirming `EXT_meshopt_compression`, `EXT_texture_webp`, `~5,000–6,800` triangles, and texture caps `<= 1024px`.
    - Run `gzip -c public/models/ceramic-plate.glb | wc -c` and confirm size leaves comfortable headroom inside the `600 KB` combined budget (`sea-bream.glb` + `ceramic-plate.glb` + planned `ocean-surface.glb`).
  - **Acceptance criteria**: AC1, AC2, AC6, AC7.

- [ ] **Task 4: Generate, optimise, and commit Meshy asset #3 — Ocean surface (`public/models/ocean-surface.glb`, `public/models/README.md`)**
  - **Skills & MCP servers followed**: `threejs-asset-pipeline`, `threejs-performance`, `threejs-materials`; `meshy`.
  - **What to change**:
    - Generate via `meshy:text_to_3d_preview` (`ai_model: "meshy-7.1"`, `target_polycount: 6000`, `topology: "triangle"`, `auto_size: true`) with exact prompt from `02-design.md`:
      `"Gentle sculpted Atlantic ocean water surface patch, organic rolling coastal swells and soft ripples, wide flat-ish rectangular sea plane with natural wave crests, clean edges, no foam props, no rocks, no boats"`.
    - Refine via `meshy:text_to_3d_refine` (`ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`) with exact prompt:
      `"Deep Atlantic teal-navy ocean water surface with subtle sun-dappled wave ripples, organic caustic highlights, smooth wet specular water roughness"`.
    - Download raw GLB to a temporary scratch path, optimise via `@gltf-transform/cli optimize` (`--compress meshopt --meshopt-level high --texture-compress webp --texture-size 512 --simplify true --simplify-ratio 0.75 --simplify-error 0.002 --weld true`; target `60–100 KB` gzipped), and write to `public/models/ocean-surface.glb`.
    - Append ocean provenance and a **Combined 3D Payload Summary** table to `public/models/README.md`, and delete temporary raw files.
  - **Test that proves it works**:
    - Run `npx -y @gltf-transform/cli validate public/models/ocean-surface.glb --ignore ACCESSOR_WEIGHTS_NON_NORMALIZED` (`0` errors).
    - Run `npx -y @gltf-transform/cli inspect public/models/ocean-surface.glb` confirming `EXT_meshopt_compression`, `EXT_texture_webp`, `~3,000–4,500` triangles, and texture dimensions `<= 512px`.
    - Measure combined gzipped 3D payload (`sea-bream.glb` + `ceramic-plate.glb` + `ocean-surface.glb`) and verify fish **<= 307,200 bytes (`<= 300 KB`)** and total **<= 614,400 bytes (`<= 600 KB`)**.
  - **Acceptance criteria**: AC1, AC2, AC6, AC7.

- [ ] **Task 5: Sync v2.0.0 palette, typography, spacing, and 3D scene tokens (`src/styles/tokens.css`, `tests/design.test.ts`)**
  - **Skills & MCP servers followed**: `DESIGN.md`, `coding-standards`.
  - **What to change**:
    - Update `:root` in `src/styles/tokens.css` so every token in v2.0.0 `DESIGN.md` has a 1:1 CSS custom property:
      - **Colors**: add `--color-primary-deep: #071724`, `--color-accent-sea: #0e6e6c`, `--color-sea-surface: #0e4a5c`, `--color-sea-refraction: #2d8ea0`, `--color-sea-caustic: rgba(182, 232, 240, 0.28)`, `--color-light-key-warm: #fff1dc`, `--color-light-sky-fill: #8bb8d4`, `--color-light-sea-bounce: #0b1f30`, `--color-light-rim-coastal: #52a6b8`, `--color-stage-seam: rgba(227, 235, 239, 0.14)`. Update `--color-primary-container` (`#143047`), `--color-primary-frosted` (`rgba(7, 23, 36, 0.94)`), `--color-primary-scrim` (`rgba(7, 23, 36, 0.88)`), `--color-primary-transparent` (`rgba(7, 23, 36, 0)`), `--color-on-primary` (`#f6f7f5`), `--color-shimmer-highlight` (`rgba(246, 247, 245, 0.16)`), `--color-surface` (`#f6f7f5`), and `--color-surface-mist` (`#e2ebef`). Remove deprecated `--color-wave-crest`.
      - **Typography**: update `--text-hero: 5.25rem`, `--text-hero-compact: 2.875rem`, `--leading-hero: 0.98`, `--leading-hero-compact: 1.02`, `--tracking-hero: -0.03em`, `--tracking-hero-compact: -0.025em`.
      - **Spacing**: add `--hero-copy-max: 34rem` (`544px`) and `--catch-stage-min-height: 16.25rem` (`260px`).
      - **Motion & 3D tokens**: remove all deprecated WI-2 hero-parallax (`--motion-parallax-sea-*`, `--motion-parallax-wave-cap`, `--motion-parallax-copy-cap`), wave (`--motion-wave-*`), and SVG fish (`--motion-fish-*` plus the responsive `@media (min-width: 48rem)` and `@media (min-width: 75rem)` fish alias blocks). Add all 29 `--motion-scene-*` tokens (`scene-fade-in-duration` through `scene-journey-plate-settle`) matching `DESIGN.md` verbatim. Retain reveal, interaction, drawer, message, hero-entrance, stagger, shimmer, lift/press, hover-opacity, `parallax-about-*`, and easing tokens.
    - Update `tests/design.test.ts` token-parity tests to verify every `colors`, `motion` (all 56 keys, including all 29 `scene-*` tokens), and new spacing token in `DESIGN.md` maps into `src/styles/tokens.css`, `--text-hero: 5.25rem` / `--text-hero-compact: 2.875rem`, and zero deprecated `--color-wave-crest`, `--motion-wave-*`, or `--motion-fish-*` tokens remain.
  - **Test that proves it works**:
    - Run `npm run lint:design` (`0` errors, `0` warnings) and `npx vitest run tests/design.test.ts` (token assertions pass; layout/CSS rule assertions finalize in Task 7).
  - **Acceptance criteria**: AC3, AC5, AC23.

- [ ] **Task 6: Redesign page HTML around `.coastal-story-band` and remove WI-2 SVG story (`src/render/page.ts`, `tests/render.test.ts`, `tests/interaction.test.ts`)**
  - **Skills & MCP servers followed**: `modern-web-guidance` (`optimize-image-priority`, `performance`, `accessibility`), `DESIGN.md`, `coding-standards`.
  - **What to change**:
    - In `src/render/page.ts`:
      - Delete `renderHeroWaveSvg()`, `renderStoryFishSvg()`, and `renderStaticPlateFishSvg()`.
      - Inside `<main>`, wrap `<section id="home" ...>` and `<section id="catch" ...>` in `<div class="coastal-story-band">`.
      - As the first child inside `.coastal-story-band`, render the single shared decorative WebGL stage:
        `<div class="coastal-canvas-stage" aria-hidden="true"><canvas class="coastal-canvas" aria-hidden="true"></canvas></div>` (omit `tabindex` completely so `<canvas>` is neither in tab order nor focusable, satisfying `AC21` and `modern-web-guidance/accessibility`).
      - Inside `#home`, keep `renderImage(site.hero, 'hero-image', '100vw', true)` (`fetchpriority="high"`, no `loading="lazy"`, explicit `width`/`height` for sub-1s LCP and `0.00` CLS) and `.hero-content` (`h1#main-content`, `.hero-tagline`, `.hero-actions`), removing `.hero-coastal-layer` and `.hero-wave-band`.
      - Inside `#catch`, replace `.catch-media`, `.catch-image-frame`, `.catch-image`, and `.story-fish-anchor` with `<div class="catch-stage reveal">` containing:
        - `<picture class="catch-fallback-picture"><source srcset="/images/plated-catch-fallback.avif" type="image/avif" /><img class="catch-fallback-image" src="/images/plated-catch-fallback.webp" width="1200" height="900" style="--image-ratio: 1200 / 900" alt="${escapeHtml(menu.catchOfTheDay.imageAlt)}" loading="lazy" decoding="async" /></picture>` (do not set `fetchpriority="low"` on standard below-the-fold lazy images per `modern-web-guidance/optimize-image-priority`), and
        - `<span class="catch-shimmer" aria-hidden="true"></span>`.
      - Leave `#menu`, `#about`, `#reservations`, `#visit`, `<header>`, `<footer>`, `src/render/seo.ts`, `src/data/site.json`, and `src/data/menu.json` unchanged.
    - Update `tests/render.test.ts`:
      - Assert `.story-fish`, `.story-fish-static`, `.hero-wave-svg`, `.hero-coastal-layer`, `.hero-wave-band`, `.story-fish-anchor`, `.catch-image-frame`, and `.catch-image` do not exist in rendered HTML.
      - Assert `.coastal-story-band` wraps `#home` and `#catch` and contains exactly one `<canvas class="coastal-canvas">` inside `.coastal-canvas-stage`, both with `aria-hidden="true"`, no `tabindex`, and zero focusable descendants.
      - Assert `.catch-stage.reveal` lives inside `#catch [data-reveal-group]`, contains `<picture class="catch-fallback-picture">` with AVIF `<source>` + WebP `<img class="catch-fallback-image" loading="lazy" width="1200" height="900" alt="...">`, and preserves `.catch-shimmer` (`aria-hidden="true"`).
      - Update the image-priority test so Unsplash below-fold images (`.about-coast`, `.about-dining`) check `srcset` (`800w`) while `.catch-fallback-image` checks `loading="lazy"`, non-empty `alt`, explicit dimensions, and AVIF `<source>`.
    - Update `tests/interaction.test.ts` reveal-stagger selector from `.catch-image-frame.reveal` to `.catch-stage.reveal`.
  - **Test that proves it works**:
    - Run `npx vitest run tests/render.test.ts tests/interaction.test.ts` and confirm all render, SEO/JSON-LD, drawer, reveal, and reservation form tests pass.
  - **Acceptance criteria**: AC4, AC5, AC9, AC14, AC17, AC20, AC21, AC22, AC23.

- [ ] **Task 7: Redesign layout, 3D canvas layering, scrims, and motion rules (`src/styles/main.css`, `tests/design.test.ts`)**
  - **Skills & MCP servers followed**: `modern-web-guidance` (`parallax-scroll-effects`, `motion`, `accessibility`, `performance`), `DESIGN.md`, `coding-standards`.
  - **What to change**:
    - **Continuous 3D story band & exact stacking context (`AC4`, `AC9`, `AC12`)**:
      - Style `.coastal-story-band` with `position: relative; isolation: isolate; background: var(--color-primary-deep); color: var(--color-on-primary); --focus-ring-color: var(--color-tertiary-light);` (do **not** set `overflow: hidden` on `.coastal-story-band` or `main` so `position: sticky` works reliably; keep `main { overflow-x: clip; }`).
      - Style `.coastal-canvas-stage` with `position: sticky; inset-block-start: 0; inline-size: 100%; block-size: 100vh; block-size: 100svh; margin-block-end: -100vh; margin-block-end: -100svh; z-index: 1; pointer-events: none; overflow: hidden;`, and `.coastal-canvas` with `display: block; inline-size: 100%; block-size: 100%; opacity: 0; pointer-events: none;`, transitioning `opacity var(--motion-scene-fade-in-duration) var(--motion-ease-out)` under `@media (prefers-reduced-motion: no-preference)` to `opacity: 1` when `:root[data-scene-state="active"] .coastal-canvas`.
      - **Critical stacking invariant**: Remove `isolation: isolate` and `z-index: 1` from `.hero` and remove `z-index: 2` / opaque `background` from `.catch-section` so both sections remain transparent inside `.coastal-story-band`'s single stacking context (`z-index: auto`):
        - `z-index: 0`: `.hero-image` (`position: absolute; inset: 0; inline-size: 100%; block-size: 100%; aspect-ratio: auto; object-fit: cover;` — no parallax bleed offsets).
        - `z-index: 1`: sticky `.coastal-canvas-stage` (renders over `.hero-image` and across `#catch`).
        - `z-index: 2`: `.hero::before` / `.hero::after` localized directional scrims (`primary-scrim` to `primary-transparent`, `pointer-events: none`) preserving WCAG AA contrast behind hero copy without obscuring the right/upper ocean swimming corridor.
        - `z-index: 3`: `.hero-content` (left-clearing `max-inline-size: var(--hero-copy-max)` at `>= 48rem`, lower-half framing with upper `42%` ocean clearance on mobile `375px`/`390px`) and `.catch-grid` (subtle top border using `var(--color-stage-seam)`).
      - Style `.catch-stage` (`position: relative; min-block-size: var(--catch-stage-min-height); aspect-ratio: 4 / 3; overflow: clip; border-radius: var(--radius-xs); background: transparent;`), with `.catch-fallback-picture` (`position: absolute; inset: 0; display: block; background: var(--color-primary); opacity: 1;`) and `.catch-fallback-image` (`inline-size: 100%; block-size: 100%; object-fit: cover;`). When `:root[data-scene-state="active"]`, fade `.catch-fallback-picture` to `opacity: 0; pointer-events: none;` over `var(--motion-scene-fade-in-duration)` so the live 3D ceramic plate behind `.catch-stage` shines through with `0.00` CLS.
      - Update shimmer selector to `.catch-stage.is-revealed .catch-shimmer`.
      - Update dark-surface focus ring selector to include `.coastal-story-band` alongside `.skip-link`, `.site-header`, `.hero`, `.catch-section`, `.site-footer`.
    - **Remove obsolete WI-2 CSS (`AC5`)**: Remove `.hero-coastal-layer`, `.hero-wave-band`, `.hero-wave-svg`, `.story-fish-anchor`, `.story-fish`, `.story-fish-static`, `.catch-media`, `.catch-image-frame`, `.catch-image`, `@keyframes hero-parallax-*`, `@keyframes hero-wave-leap`, `@keyframes story-fish-compact`, `@keyframes story-fish-wide`, `timeline-scope`, `view-timeline` on `#home`/`#catch`, and all `[data-story-driver=...]` rules.
    - **Retain working v1.1.0 motion & reduced-motion (`AC5`, `AC18`, `AC20`)**:
      - Keep About clipped depth (`@keyframes about-parallax-primary`, `@keyframes about-parallax-secondary`) inside `@media (prefers-reduced-motion: no-preference)` and `@supports ((animation-timeline: view()) and (animation-range: cover 0% cover 100%))` on `:root[data-parallax-driver="css-timeline"]`, with `animation-timeline` and `animation-range` declared after `animation:`.
      - Keep hero entrance + `.is-hero-settled`, `.reveal-ready .reveal` + `:focus-within`, drawer animations, form focus/status animations, and hover/press micro-interactions.
      - In `@media (prefers-reduced-motion: reduce)`, disable transitions/animations, hide `.coastal-canvas-stage` (`display: none`), keep `.catch-fallback-picture` at `opacity: 1`, and keep all `.reveal` targets visible.
      - Keep zero hardcoded durations, curves, `infinite`, or non-compositor transitions in `src/styles/main.css`.
    - Update `tests/design.test.ts` CSS rule checks to assert the new `.coastal-story-band` / `.coastal-canvas-stage` / `.catch-stage` rules, removal of `.story-fish*` and `.hero-wave-svg`, compositor-only transitions/keyframes, zero hardcoded durations/curves, `@supports` + `animation-timeline` ordering for the 2 About depth rules, `.catch-stage.is-revealed .catch-shimmer`, and reduced-motion static fallback rules.
  - **Test that proves it works**:
    - Run `npm run lint:design` (`0` errors) and `npx vitest run tests/design.test.ts` (all tests pass).
  - **Acceptance criteria**: AC3, AC4, AC5, AC9, AC12, AC14, AC17, AC18, AC20, AC21, AC23.

- [ ] **Task 8: Refactor `src/client/motion.ts` to remove WI-2 SVG drivers while keeping hero settlement and About depth (`src/client/motion.ts`, `tests/motion.test.ts`)**
  - **Skills & MCP servers followed**: `modern-web-guidance` (`parallax-scroll-effects`, `motion`), `coding-standards`.
  - **What to change**:
    - In `src/client/motion.ts`:
      - Remove deleted WI-2 types, defaults, and functions (`FishRouteVariant`, `WaveParams`, `FishWaypoint`, `FishRouteTokens`, `FishState`, `WaveState`, `computeHeroParallaxOffsets`, `computeWaveState`, `computeFishState`, `resolveCssLength`), DOM references to `.hero-image`, `.hero-coastal-layer`, `.hero-wave-band`, `.hero-content`, `#catch`, `.story-fish`, and `root.dataset.storyDriver`.
      - Retain `MotionDriver`, `clampProgress`, `computeAboutParallaxOffset`, `selectMotionDriver(win, reducedMotion)` (checking `CSS.supports('animation-timeline', 'view()') && CSS.supports('animation-range', 'cover 0% cover 100%')`), and `initCoastalMotion(doc, win)`:
        - Permanent hero entrance settlement (`.is-hero-settled` on `focusin`, `animationend` for `hero-enter`, pre-existing focus, or reduced motion).
        - Clipped About scroll depth (`root.dataset.parallaxDriver`, zero listeners in `'css-timeline'` mode, `IntersectionObserver`-gated `rAF` fallback observing `#about` that pauses off-screen or when `document.hidden`, cached computed-style caps refreshed on `resize`).
        - Live `prefers-reduced-motion: reduce` `change` listener clearing inline About transforms and switching to `'static'`.
    - Update `tests/motion.test.ts` to remove SVG fish/wave/hero-parallax test cases and maintain complete coverage of `selectMotionDriver`, `clampProgress`, `computeAboutParallaxOffset`, About `rAF` off-screen / `document.hidden` pausing and single-frame resume, live reduced-motion switching, hero settlement, and computed-style caching.
  - **Test that proves it works**:
    - Run `npx vitest run tests/motion.test.ts` and confirm all tests pass with zero references to deleted SVG selectors or exports.
  - **Acceptance criteria**: AC5, AC18, AC22, AC23.

- [ ] **Task 9: Implement synchronous 3D eligibility gate, deterministic scroll math, and deferred loader (`src/client/sceneEligibility.ts`, `src/main.ts`, `tests/scene.test.ts`)**
  - **Skills & MCP servers followed**: `threejs-performance`, `modern-web-guidance` (`performance`, `accessibility`), `coding-standards`.
  - **What to change**:
    - Create `src/client/sceneEligibility.ts` (**zero imports from `three`** so the initial bundle remains free of `three` and decoders):
      - Export `FallbackReason` (`'reduced-motion' | 'save-data' | 'low-memory' | 'low-cores' | 'no-webgl'`), `SceneEligibilityResult`, and `CoastalSceneController` (`{ destroy(): void }`).
      - Export `evaluate3DEligibility(win, nav, doc): SceneEligibilityResult` evaluating all 5 gates in order (`prefers-reduced-motion: reduce`, `nav.connection?.saveData === true`, `nav.deviceMemory <= 2`, `nav.hardwareConcurrency <= 4`, and offscreen `<canvas>` WebGL2/WebGL probe inside `try/catch`, calling `WEBGL_lose_context?.loseContext()` on the temporary probe canvas so no probe context lingers).
      - Export `computeStoryScrollProgress(heroHeight, catchTop, settleTop): number` computing `clamp((heroHeight - catchTop) / (heroHeight - settleTop), 0, 1)` with finite/zero-denominator guards, clamping cleanly to `0` above `#home` and `1` at and past `#catch` settle for deterministic forward and reverse scroll mapping (`AC11`).
      - Export `scheduleDeferredSceneLoad(win, onTrigger, idleTimeoutMs = 1500): () => void` registering `requestIdleCallback(trigger, { timeout })` (falling back to `setTimeout(trigger, timeout)`) and a `{ passive: true, once: true }` `scroll` listener; firing whichever triggers first, cancelling the sibling immediately, and returning a cleanup cancel function.
      - Export `initCoastalScene(doc = document, win = window, loadScene = () => import('./scene/coastalScene')): () => void`:
        - Runs `evaluate3DEligibility` synchronously; if ineligible, sets `doc.documentElement.dataset.sceneState = 'fallback'` and never calls `loadScene`.
        - If eligible, sets `doc.documentElement.dataset.sceneState = 'loading'`, reads `--motion-scene-idle-timeout` (default `1500`), schedules deferred dynamic import via `scheduleDeferredSceneLoad`, and subscribes to `matchMedia('(prefers-reduced-motion: reduce)')` `change` events (immediately cancelling any pending load or calling `controller.destroy()`, setting `data-scene-state="fallback"`, and leaving all `.reveal` elements untouched).
        - Wraps `loadScene()` and `mountCoastalScene(...)` in `try/catch` so any network, decode, timeout, or runtime error sets `data-scene-state="fallback"` cleanly with zero uncaught promise rejections.
    - Update `src/main.ts` to import and call `initCoastalScene()` alongside `initCoastalMotion()`, `initNav()`, `initReveal()`, and `initReservationForm()`.
    - Create `tests/scene.test.ts` covering:
      - All 5 fallback gates (`reduced-motion`, `save-data`, `deviceMemory: 2` / `1`, `hardwareConcurrency: 4` / `2`, WebGL `null` or throwing) plus capable boundary (`deviceMemory: 4`, `hardwareConcurrency: 6`, `saveData: false`, WebGL2 present), verifying zero `loadScene` calls on every fallback path.
      - Deferred load behavior: zero synchronous `loadScene` calls at init; triggers once on `requestIdleCallback`, `setTimeout` fallback, or first `scroll` event (never twice).
      - `computeStoryScrollProgress`: `0`, mid-journey, `1`, clamped `> 1` / `< 0`, invalid inputs, and identical reverse-scroll values.
      - Runtime `prefers-reduced-motion: reduce` toggle before load (cancels deferred load) and after mount (calls `destroy()`, sets `data-scene-state="fallback"`).
      - Load/mount failure caught cleanly with zero unhandled rejections and `data-scene-state="fallback"`.
  - **Test that proves it works**:
    - Run `npx vitest run tests/scene.test.ts` and confirm all eligibility, deferred-loading, scroll-math, reduced-motion, and failure-boundary tests pass.
  - **Acceptance criteria**: AC8, AC11, AC14, AC17, AC18, AC19, AC20, AC23.

- [ ] **Task 10: Build the Three.js sea-to-plate 3D scene module (`src/client/scene/coastalScene.ts`, `tests/scene.test.ts`)**
  - **Skills & MCP servers followed**: `threejs-fundamentals`, `threejs-animation`, `threejs-loaders`, `threejs-materials`, `threejs-lighting`, `threejs-performance`, `coding-standards`; `context7` (`/mrdoob/three.js`).
  - **What to change**:
    - Create `src/client/scene/coastalScene.ts` (loaded exclusively through dynamic `import()`):
      - **Tree-shaken ES imports**: explicit named imports from `three`, plus `GLTFLoader` (`three/addons/loaders/GLTFLoader.js`), `MeshoptDecoder` (`three/addons/libs/meshopt_decoder.module.js`), and `RoomEnvironment` (`three/addons/environments/RoomEnvironment.js`).
      - **Token reader**: read `--color-*` and `--motion-scene-*` values from `getComputedStyle(doc.documentElement)` at init and resize (with exact `DESIGN.md` defaults) so zero magic lighting/camera/material/timing numbers diverge from `DESIGN.md`.
      - **Single WebGLRenderer (`threejs-fundamentals`, `AC9`, `AC15`)**: bind to existing `.coastal-canvas` inside `.coastal-canvas-stage`; configure `antialias: true`, `alpha: true`, `powerPreference: 'high-performance'`, `setPixelRatio(Math.min(win.devicePixelRatio || 1, dprMax))`, `setSize(w, h, false)`, `setClearColor(0x000000, 0)`, `ACESFilmicToneMapping`, `toneMappingExposure = 1.08`, `SRGBColorSpace`, `shadowMap.enabled = true`, `shadowMap.type = PCFShadowMap`.
      - **IBL & 3-light coastal rig (`threejs-lighting`, ADR-5)**: generate `PMREMGenerator` environment from `RoomEnvironment` (`0.04` blur), immediately dispose `room` and `pmremGenerator`, set `scene.environmentIntensity = 0.72`; add `HemisphereLight(0x8bb8d4, 0x0b1f30, 0.9)`, shadow-casting warm key `DirectionalLight(0xfff1dc, 2.6)` at `(3.5, 5.5, 4.5)` (`1024×1024`, tight `±3.2` shadow frustum, `normalBias: 0.02`, `bias: -0.0001`, `shadow.intensity: 0.65`), and unshadowed coastal rim `DirectionalLight(0x52a6b8, 1.4)` at `(-4.0, 2.5, -3.5)`.
      - **Parallel GLB load, `20s` abort & `compileAsync` (`threejs-loaders`, `threejs-performance`)**: create one `LoadingManager` with `20000ms` abort timeout (`manager.abort()`) and one `GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder)` fetching `/models/sea-bream.glb`, `/models/ceramic-plate.glb`, and `/models/ocean-surface.glb` via `Promise.all(...)`. Call `await renderer.compileAsync(scene, camera)` before flipping `doc.documentElement.dataset.sceneState = 'active'`.
      - **Materials, fish swim & single-pass ocean shader (`threejs-materials`, `threejs-animation`, ADR-4)**:
        - **Fish**: keep all Meshy PBR maps, apply wet coastal clearcoat (`clearcoat: 0.55`, `clearcoatRoughness: 0.22`, `roughness: 0.34`), `castShadow = true`; if `gltf.animations.length > 0`, drive skeletal clip with `AnimationMixer` (`LoopRepeat`, `Infinity`, `skinnedMesh.frustumCulled = false`), tapering weight across `p ∈ [0.72, 0.94]`; always wire `onBeforeCompile` spine-to-tail sinusoidal swim undulation (`uSwimPhase`, `uSwimAmp`) driven by `Timer` (tapering smoothly to `0` at plate arrival, or zeroed if skeletal swim clip is active).
        - **Ocean**: enhance Meshy `ocean-surface.glb` material via `onBeforeCompile` with dual-octave surface waves (`uTime`, `uScrollProgress`), Schlick Fresnel sky/teal reflection (`#2D8EA0`, `0.45`), and submerged caustic bands (`#B6E8F0`, `0.28`). Do **not** set `transmission > 0`.
        - **Plate**: `receiveShadow = true`, `roughness: 0.32`, hidden until `p > 0.22` and rising smoothly into its `0.34 rad` presentation tilt by `p = 0.72`.
      - **DOM-projected plate alignment & non-overlapping path (`threejs-animation`, `threejs-performance`, ADR-3)**:
        - Export pure helper `projectStageCenterToWorld(stageRect, canvasRect, camera, outPos)` and scale helper using pre-allocated `Vector3` scratch objects (zero per-frame heap allocations).
        - Drive smoothed scroll progress via `MathUtils.damp(current, target, 7.5, delta)` from `computeStoryScrollProgress`, routing fish from open hero ocean (`+0.22 * frustumW` right corridor at `>= 768px`, upper-center `+0.18 * frustumH` at `< 768px`) → unobstructed mid-arc (`p = 0.48`, `z = +0.55`) → `plateWorldPos` (`p = 1.0`, `0.22 rad` 3/4 culinary profile), receding ocean over `p ∈ [0.22, 0.58]`, and dollying camera `z: 6.2 -> 5.0`.
      - **Resize, off-screen / hidden-tab loop pause, context loss & full disposal (`threejs-performance`, `threejs-fundamentals`, `AC13`, `AC15`, `AC16`, `AC19`)**:
        - `ResizeObserver` on `.coastal-canvas-stage` (with `win.resize` fallback) updating `camera.aspect`, `camera.updateProjectionMatrix()`, `setPixelRatio(Math.min(dpr, dprMax))`, `setSize(w, h, false)`, and plate projection without aspect distortion or CLS.
        - `Timer` (`timer.connect(doc)`) + `IntersectionObserver` on `.coastal-story-band` (`threshold: 0`) + `visibilitychange`: stop loop via `renderer.setAnimationLoop(null)` when off-screen or `doc.hidden === true`; resume via single guarded `startLoop()` (`if (!running)`) preventing duplicate loops.
        - `webglcontextlost` listener (`event.preventDefault()`, calls `destroy()` and fallback callback).
        - `destroy()` disconnects observers/listeners, cancels timeout, stops `setAnimationLoop(null)`, stops/uncaches `AnimationMixer`, disposes `Timer`, traverses `scene` disposing every geometry, material texture property, material, and `scene.environment`, calls `renderer.dispose()` and `renderer.forceContextLoss()`, removes `<canvas>`, and sets `data-scene-state="fallback"`.
    - Expand `tests/scene.test.ts` (using mocked `WebGLRenderer`, `GLTFLoader`, `PMREMGenerator`, `RoomEnvironment`) to verify:
      - `setPixelRatio` clamps `devicePixelRatio = 3` to `2`; `ACESFilmicToneMapping`, `SRGBColorSpace`, `PCFShadowMap`, and `compileAsync` run before `data-scene-state="active"`.
      - `IntersectionObserver` off-screen and `document.hidden = true` call `setAnimationLoop(null)`, and visibility restoration resumes once without duplicate animation loops.
      - `ResizeObserver` / `resize` recalculates aspect ratio, renderer size, and `projectStageCenterToWorld` accurately across `375`, `390`, `768`, and `1280` px viewports.
      - Rejected `GLTFLoader` load, `20s` load timeout, and `webglcontextlost` each trigger clean disposal, remove `<canvas>`, set `data-scene-state="fallback"`, and emit zero uncaught errors.
      - `destroy()` disposes geometries, textures, materials, `scene.environment`, `AnimationMixer`, `Timer`, observers, event listeners, and `WebGLRenderer`.
  - **Test that proves it works**:
    - Run `npx vitest run tests/scene.test.ts` and `npm run build` (`tsc --noEmit && vite build`), confirming all tests pass and TypeScript reports zero errors.
  - **Acceptance criteria**: AC1, AC2, AC8, AC9, AC10, AC11, AC12, AC13, AC15, AC16, AC19, AC23.

- [ ] **Task 11: Render and commit same-scene static plated-fish fallback images (`public/images/plated-catch-fallback.avif`, `public/images/plated-catch-fallback.webp`)**
  - **Skills & MCP servers followed**: `threejs-lighting`, `threejs-materials`, `modern-web-guidance` (`performance`, `optimize-image-priority`).
  - **What to change**:
    - Launch the built or dev site locally at `scrollProgress = 1` (Catch of the Day plated state) and capture a clean, high-resolution (`1200×900`, `#0D2235`-backed or cleanly framed) render of the exact `sea-bream.glb` plated on `ceramic-plate.glb` under the identical Three.js lighting rig (`RoomEnvironment` PMREM + key/hemi/rim lights, `ACESFilmicToneMapping`) so fallback users see the exact same culinary composition as WebGL users (`AC17`).
    - Encode the capture into `public/images/plated-catch-fallback.avif` and `public/images/plated-catch-fallback.webp` (lean editorial compression, preserving crisp garnish and ceramic detail without bloat; keep any capture helper script out of `src/` and uncommitted).
  - **Test that proves it works**:
    - Verify both `public/images/plated-catch-fallback.avif` and `public/images/plated-catch-fallback.webp` exist, have non-zero size and `1200×900` dimensions, copy into `dist/images/` on `npm run build`, and load with HTTP `200` and zero CLS when `prefers-reduced-motion: reduce` or WebGL fallback is active.
  - **Acceptance criteria**: AC4, AC17, AC18, AC19, AC20.

- [ ] **Task 12: Update documentation and write Implementation artifact (`README.md`, `CHANGELOG.md`, `public/models/README.md`, `docs/factory/WI-4/04-implementation.md`)**
  - **Skills & MCP servers followed**: `definition-of-done`, `threejs-asset-pipeline`, `DESIGN.md`.
  - **What to change**:
    - Update `README.md` to document the v2.0.0 Three.js sea-to-plate 3D scene (`src/client/sceneEligibility.ts`, `src/client/scene/coastalScene.ts`), deferred dynamic loading, capability/reduced-motion static WebP/AVIF fallback (`public/images/plated-catch-fallback.{avif,webp}`), Meshy asset provenance (`public/models/README.md`), and updated About-depth motion (`src/client/motion.ts`), removing outdated v1.1.0 inline-SVG fish descriptions.
    - Update `CHANGELOG.md` under `## [Unreleased]` summarizing WI-4 additions (Meshy 3D assets, Three.js single-canvas sea-to-plate experience, v2.0.0 coastal design tokens, same-scene static fallback) and removals (WI-2 SVG fish/wave story). (Final `2.0.0` version bump and `07-release-notes.md` occur in Stage 7 Release per `AC25`.)
    - Verify `public/models/README.md` is complete and matches every committed `.glb` file's actual `gzip -c` byte count.
    - Write `docs/factory/WI-4/04-implementation.md` recording:
      - All 7 Three.js skills read (`threejs-fundamentals`, `threejs-animation`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-materials`, `threejs-lighting`, `threejs-performance`), plus `modern-web-guidance` and `DESIGN.md`,
      - Every `meshy` task ID, exact prompt, `check_rigging` outcome, pre/post triangle count, texture resolution, and raw/gzipped byte size,
      - Every `context7` lookup made for Three.js APIs, and
      - Test, lint, and build verification results.
  - **Test that proves it works**:
    - Verify every file path, script, module symbol, Meshy task ID, and byte count cited in `README.md`, `CHANGELOG.md`, `public/models/README.md`, and `docs/factory/WI-4/04-implementation.md` matches the repository and build output.
  - **Acceptance criteria**: AC1, AC6, AC7, AC22, AC25 (prep), Definition of Done.

- [ ] **Task 13: Run full build, bundle-split & payload audit, and real-browser verification handoff**
  - **Skills & MCP servers followed**: `threejs-performance`, `modern-web-guidance` (`performance`, `accessibility`), `definition-of-done`; `chrome-devtools` (smoke check & Stage 6 QA handoff).
  - **What to change**:
    - No feature code changes (fix defects only if verification surfaces any).
  - **Test that proves it works**:
    - Run `npm run lint:design` (`0` errors, `0` warnings), `npm test` (entire Vitest suite exits `0`), and `npm run build` (`tsc --noEmit && vite build` exits `0`).
    - Inspect `dist/`:
      - Confirm `three` and `MeshoptDecoder` reside exclusively in the async dynamically imported chunk (`coastalScene-*.js`) and are absent from the initial entry JS bundle (`AC8`, `AC14`).
      - Confirm `gzip -c dist/models/sea-bream.glb | wc -c <= 307200` (`<= 300 KB`) and combined gzipped `.glb` payload `<= 614400` (`<= 600 KB`) (`AC7`).
      - Confirm `dist/images/plated-catch-fallback.avif` and `.webp` exist and `dist/index.html` contains zero `.story-fish`, `.story-fish-static`, or `.hero-wave-svg` remnants (`AC5`, `AC17`).
    - Serve `dist/` via `npm run preview` and smoke-verify live rendering, scroll transition, static fallback, and `0` console/network errors; hand off full multi-viewport (`375`, `390`, `768`, `1280` px) screenshot, non-overlap, cold mobile LCP (`< 1,000 ms`), `CLS = 0.00`, 60 fps trace, and Lighthouse 100/100/100 audit to QA Stage 6 (`AC24`).
  - **Acceptance criteria**: AC4, AC5, AC7, AC8, AC12, AC13, AC14, AC15, AC21, AC22, AC23, AC24.

---

## Acceptance Criteria Traceability

| AC | Covered By |
|---|---|
| **AC1** (Stage skills & MCP logs) | Tasks 1–4, 10, 12 + this artifact's log |
| **AC2** (Stop-and-report gate) | Tasks 1–4, 10 |
| **AC3** (`DESIGN.md` / `tokens.css` / `main.css` / lint) | Tasks 5, 7, 13 |
| **AC4** (Redesigned layout, zero HUD, zero overflow) | Tasks 6, 7, 11, 13 |
| **AC5** (Remove WI-2 SVG story, keep v1.1.0 features) | Tasks 5, 6, 7, 8, 13 |
| **AC6** (Meshy provenance & README/log) | Tasks 2, 3, 4, 12 |
| **AC7** (`gltf-transform` optimisation, `<= 300 KB` fish, `<= 600 KB` total gzipped) | Tasks 2, 3, 4, 12, 13 |
| **AC8** (Vanilla `three`, tree-shaken, `context7` verified) | Tasks 1, 9, 10, 13 |
| **AC9** (Single shared WebGL `<canvas>` & renderer) | Tasks 6, 7, 10 |
| **AC10** (Hero ocean swim, PBR, lighting, refraction) | Task 10 |
| **AC11** (Scroll-driven sea-to-plate, clamp, reverse determinism, no hijack) | Tasks 9, 10 |
| **AC12** (Never covers text/prices/controls, WCAG AA contrast) | Tasks 7, 10, 13 |
| **AC13** (Resize & orientation across 375/390/768/1280 px) | Tasks 10, 13 |
| **AC14** (Deferred dynamic import, hero poster LCP `< 1 s`, `CLS = 0.00`) | Tasks 6, 7, 9, 13 |
| **AC15** (`dpr <= 2`, 60 fps target, off-screen & `document.hidden` pause/resume) | Tasks 10, 13 |
| **AC16** (Complete GPU & listener disposal) | Task 10 |
| **AC17** (5 capability/preference fallback gates + same-scene WebP/AVIF render) | Tasks 6, 7, 9, 11 |
| **AC18** (Runtime `prefers-reduced-motion: reduce` toggle) | Tasks 7, 8, 9, 11 |
| **AC19** (Network/model failure & `webglcontextlost` recovery) | Tasks 9, 10, 11 |
| **AC20** (JS disabled / missing `IntersectionObserver`) | Tasks 6, 7, 9, 11 |
| **AC21** (Decorative canvas `aria-hidden`, non-tabbable, Lighthouse 100s) | Tasks 6, 7, 13 |
| **AC22** (Preserve nav, drawer, menu, `site.json`/`menu.json`, form, SEO, reveals) | Tasks 6, 8, 12, 13 |
| **AC23** (`npm test`, `npm run lint:design`, `npm run build` pass + full Vitest coverage) | Tasks 5–10, 13 |
| **AC24** (Real-browser QA with `chrome-devtools` & `threejs-performance`, screenshots in `docs/factory/WI-4/qa/`) | Task 13 (handoff to Stage 6 QA) |
| **AC25** (Release v2.0.0: `package.json`, `CHANGELOG.md`, `07-release-notes.md`) | Task 12 (`[Unreleased]` prep; finalized in Stage 7 Release) |

---

## Exact Commands

```sh
# 1. Install Three.js runtime dependency and TypeScript types (or `npm install` on a clean checkout)
npm install three
npm install -D @types/three

# 2. Optimise, validate, inspect, and check gzipped size of each downloaded Meshy GLB
#    (repeat for sea-bream, ceramic-plate, and ocean-surface; use --texture-size 512 for ocean-surface)
npx -y @gltf-transform/cli optimize /tmp/meshy-raw/sea-bream.glb public/models/sea-bream.glb \
  --compress meshopt \
  --meshopt-level high \
  --texture-compress webp \
  --texture-size 1024 \
  --simplify true \
  --simplify-ratio 0.75 \
  --simplify-error 0.002 \
  --weld true
npx -y @gltf-transform/cli validate public/models/sea-bream.glb --ignore ACCESSOR_WEIGHTS_NON_NORMALIZED
npx -y @gltf-transform/cli inspect public/models/sea-bream.glb
gzip -c public/models/sea-bream.glb | wc -c
gzip -c public/models/ceramic-plate.glb | wc -c
gzip -c public/models/ocean-surface.glb | wc -c

# 3. Lint DESIGN.md tokens, references, and WCAG contrast
npm run lint:design

# 4. Run the full Vitest unit and DOM regression suite
npm test

# 5. Typecheck and build the static production site (outputs to dist/)
npm run build

# 6. Serve the production build locally for Chrome DevTools and Lighthouse verification
npm run preview
```

---

## Stage Tool & Skill Usage Log (Planning — Alex)

- **Skills read**:
  - `.factory/skills/coding-standards/SKILL.md` — enforced repo conventions, small pure helpers, explicit boundary validation/error handling, and minimal dependencies (`three` only).
  - `.factory/skills/definition-of-done/SKILL.md` — aligned task tests, documentation updates (`README.md`, `CHANGELOG.md`, `public/models/README.md`), and clean branch verification.
  - `.factory/skills/design-md/SKILL.md` — verified v2.0.0 `DESIGN.md` token-to-`tokens.css` parity plan and ran `npm run lint:design` (`0` errors, `0` warnings).
  - `.factory/skills/modern-web-guidance/SKILL.md` + `npx -y modern-web-guidance@latest` retrieved guides (`optimize-image-priority`, `parallax-scroll-effects`, `motion`, `performance`, `accessibility`) — applied to hero LCP `fetchpriority="high"`, below-fold `<picture>` AVIF/WebP lazy loading without `fetchpriority="low"`, `@supports` + declaration ordering for About CSS `view()` timelines, compositor-only reduced-motion rules, dynamic `import()` code-splitting, and omitting `tabindex` on `<canvas aria-hidden="true">`.
  - Note on the seven Three.js skills (`threejs-fundamentals`, `threejs-animation`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-materials`, `threejs-lighting`, `threejs-performance`): these are provisioned to Architecture & Design (documented in `docs/factory/WI-4/02-design.md` lines 421–427), Implementation, Code Review, and QA stages (not mounted under `.factory/skills/` in this Planning worktree). Every 3D asset, runtime, and verification task above explicitly cites the governing Three.js skill(s) per `AC1`.
- **MCP tools called**:
  - `meshy:get_balance` — returned `balance: 1100` credits on `plan: "pro"` with `downloads.unlimited: true` (`text_to_3d_preview: 20`, `text_to_3d_refine: 10`, `remesh_model: 5`, `check_rigging: 1`, `rig_model: 5`, `animate_model: 3`, `text_to_motion: 3–10`). Confirms Meshy is operational with ample headroom for the `~90–99` estimated credits across Tasks 2–4 (`AC2`).
  - Note: `inspo`, `context7`, and `chrome-devtools` are not mounted in the Planning stage toolset (`inspo` and `context7` were called in Architecture & Design and recorded in `02-design.md`; `context7` is mandated for Tasks 1 and 10 during Implementation and for Code Review; `chrome-devtools` is mandated for Stage 6 QA).
