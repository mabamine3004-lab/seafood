# WI-4 Code Review: Immersive 3D Redesign — Real 3D Fish from Sea to Plate

**Reviewer**: Alex (Tech Lead)  
**Branch**: `factory/wi-4-immersive-3d-redesign-real-3d-fish-from-` (vs `main`)  
**Decision**: **Changes Requested**

---

## Summary

The redesign architecture, Meshy asset pipeline, design-system parity, static fallback, bundle splitting, and accessibility foundation are well executed:
- All three 3D models (`sea-bream.glb`, `ceramic-plate.glb`, `ocean-surface.glb`) are genuinely Meshy-sourced (verified directly via `meshy` MCP against all preview, refine, and `check_rigging` task IDs), optimised cleanly with `@gltf-transform/cli` (`EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp`, `0` validator errors), and well under budget (`166,785 B` / `162.9 KB` fish <= `300 KB`; `398,004 B` / `388.7 KB` combined <= `600 KB` gzipped).
- `DESIGN.md` names its 4 Inspo references (`Mirazur`, `Atomix`, `Belmond`, `Flos`) without copying logos, images, or copy, lints with `0` errors and `0` warnings (`npm run lint:design`), and maps 1:1 into `src/styles/tokens.css` (39 colors, 56 motion tokens including all 29 `--motion-scene-*` tokens) with compositor-only CSS motion and zero WI-2 SVG remnants.
- Initial JS bundle (`15.95 kB` / `5.90 kB` gzip) excludes `three` and `MeshoptDecoder` completely (`coastalScene-*.js` is dynamically imported only after eligibility gating + idle/scroll deferral), and the `1200×900` AVIF/WebP same-scene fallback renders cleanly.
- All 5 Vitest suites (`81/81` tests) and `npm run build` (`tsc --noEmit && vite build`) pass with zero debug output, secrets, or dead WI-2 SVG markup.

However, direct inspection of the committed GLB geometry spaces (loaded via Three.js `0.187.0` `GLTFLoader` + `MeshoptDecoder`) and `src/client/scene/coastalScene.ts` uncovered **4 blocking correctness bugs** in the Three.js shaders and resource disposal that must be fixed before QA:
1. `ocean-surface.glb`'s `KHR_mesh_quantization` coordinate-space mismatch clips **~99.96% of the 3D ocean surface to `alpha = 0`** and flattens vertex wave motion to sub-millimeter amplitude.
2. `sea-bream.glb`'s swim shader has the same quantization coordinate-space mismatch, clamping the entire rear 25% (caudal peduncle and forked tail fin) to a flat rigid `spineT = 1.0`.
3. The ocean fragment shader dots view-space `vNormal` with world-space `viewDirW` and injects linear Fresnel/caustic colors **after** `#include <tonemapping_fragment>` and `#include <colorspace_fragment>`.
4. `destroy()` calls `mixer.uncacheRoot(fishGroup)` instead of `mixer.uncacheRoot(mixer.getRoot())` (`normalizedFish.pivot`), making `AnimationMixer` uncaching a silent no-op.

---

## Findings (Ordered by Severity)

### 1. [BLOCKING — Critical] Ocean shader `uPatchMinXZ` / `uPatchSizeXZ` coordinate-space mismatch hides ~99.96% of `ocean-surface.glb` and flattens wave displacement (`AC10`)

- **File**: `src/client/scene/coastalScene.ts` (lines 417–424, 451–455, 907–927)
- **Problem**:
  - Because `public/models/ocean-surface.glb` was optimised with `KHR_mesh_quantization` (`SHORT` normalized `POSITION`), `GLTFLoader` decodes vertex positions in **geometry-local space** `[-0.99976, +0.99976]` (X), `[-0.0509, +0.0509]` (Y), `[-1.0, +1.0]` (Z), and stores `[0.01964, 0.01964, 0.01964]` as `mesh.scale` on the glTF node (verified directly by parsing `public/models/ocean-surface.glb` with Three.js `GLTFLoader` + `MeshoptDecoder`).
  - Lines 907–913 compute `rawOceanBox = new Box3().setFromObject(oceanGltf.scene)` (which multiplies by the `0.01964` node scale, yielding `min = (-0.01965, -0.01966)` and `size = (0.03928, 0.03929)`) and pass those scaled scene bounds into `oceanUniforms.uPatchMinXZ` / `uPatchSizeXZ`.
  - In Three.js's `#include <begin_vertex>` (`vec3 transformed = vec3( position );`), `transformed.xz` is in unscaled **geometry-local space** (`[-1, +1]`), `50.9×` larger than `uPatchSizeXZ`.
  - Consequently, `vOceanPatchUv = clamp((transformed.xz - uPatchMinXZ) / max(uPatchSizeXZ, vec2(0.0001)), 0.0, 1.0)` saturates to `0.0` or `1.0` everywhere outside `[-0.01965, +0.01963]`, causing `edgeFadeX * edgeFadeZ` to evaluate to **`0.0` across ~99.96% of the ocean surface area** (erasing virtually the entire Meshy ocean mesh except a tiny `0.039 × 0.039` pinhole at the center).
  - For the same reason, line 423 (`transformed.y += (swellA * 0.00045 + swellB * 0.00022)`) displaces `transformed.y` by at most `0.00067` in `[-1, +1]` geometry space (total vertical scale `0.01964 × 25.45 × 2.2 = 1.10`, yielding `~0.00074` world units — invisible wave animation).
- **Requested change**:
  1. Compute `uPatchMinXZ` and `uPatchSizeXZ` from the ocean mesh's **geometry-local bounding box** (`mesh.geometry.computeBoundingBox()`, reading `geometry.boundingBox.min.{x,z}` and `max - min`) inside the ocean mesh traversal rather than `Box3().setFromObject(oceanGltf.scene)`.
  2. Scale the vertex swell displacement in geometry-local space so visible coastal swells (~`0.02–0.04` world units) actually animate across the mesh, and set `mesh.frustumCulled = false` on the vertex-displaced ocean mesh.
  3. Add a regression test in `tests/scene.test.ts` using a child `Mesh` with quantized-like `scale.setScalar(0.02)` and `geometry` bounds `[-1, 1]` that invokes `material.onBeforeCompile` and verifies `uPatchMinXZ` / `uPatchSizeXZ` match `mesh.geometry.boundingBox` (not `Box3().setFromObject`).

---

### 2. [BLOCKING — High] Fish swim shader `uMinZ` / `uSpanZ` / `uSwimAmp` coordinate-space mismatch freezes the entire rear 25% (tail fin) as a rigid plank (`AC10`)

- **File**: `src/client/scene/coastalScene.ts` (lines 349–371, 736, 860–875)
- **Problem**:
  - Verified directly via Three.js `GLTFLoader` + `MeshoptDecoder`, `public/models/sea-bream.glb` has quantized geometry-local bounds `[-0.25407, -0.44548, -1.0]` to `[0.25407, 0.44548, +1.0]` (`spanZ = 2.0`) with glTF node scale `[0.22447, 0.22447, 0.22447]`.
  - Lines 860–862 assign `swimUniforms.uMinZ.value = normalizedFish.minZ` (`-0.5`) and `swimUniforms.uSpanZ.value = normalizedFish.maxZ - normalizedFish.minZ` (`1.0`) — post-normalization pivot bounds instead of geometry-local bounds.
  - Because `transformed.z` in `#include <begin_vertex>` spans `[-1.0, +1.0]`, `spineT = clamp((uMinZ + uSpanZ - transformed.z) / uSpanZ, 0.0, 1.0)` becomes `clamp(0.5 - transformed.z, 0.0, 1.0)`:
    - Front 25% (`z ∈ [+0.5, +1.0]`): clamped flat to `0.0`.
    - Entire rear 25% (`z ∈ [-1.0, -0.5]`, covering the caudal peduncle and forked tail fin): clamped flat to `1.0`, moving the entire tail rigidly as a single board with zero traveling wave phase across it.
  - Likewise, `uSwimAmp` (`tokens.swimAmplitude = 0.14`) is applied directly in `[-1, +1]` geometry space (where total scale to normalized `1.0` fish length is `0.5`), halving the intended normalized sway amplitude instead of scaling by geometry Z span (`geomSpanZ`).
- **Requested change**:
  1. Compute `uMinZ` and `uSpanZ` from `mesh.geometry.computeBoundingBox()` (`geometry.boundingBox.min.z` and `max.z - min.z`) inside the fish mesh traversal (`coastalScene.ts:863-874`) so `spineT` progresses smoothly from `0.0` at the nose (`+1.0`) to `1.0` at the tail tip (`-1.0`).
  2. Scale `uSwimAmp` by the geometry-to-normalized length factor (`geomSpanZ`, or `1 / (normScale * mesh.scale.x)`) when writing `swimUniforms.uSwimAmp.value` so `--motion-scene-swim-amplitude` produces consistent normalized body undulation regardless of glTF quantization scale.
  3. Add a regression test in `tests/scene.test.ts` with a scaled child fish mesh verifying `uMinZ` and `uSpanZ` match `mesh.geometry.boundingBox` rather than post-normalization pivot bounds.

---

### 3. [BLOCKING — High] Ocean fragment shader mixes view-space `vNormal` with world-space `viewDirW` and injects linear Fresnel/caustics after ACES tone mapping & sRGB conversion (`AC8`, `AC10`)

- **File**: `src/client/scene/coastalScene.ts` (lines 444–457)
- **Problem**:
  - In `enhanceOceanMaterial`:
    ```glsl
    vec3 viewDirW = normalize(cameraPosition - vOceanWorldPos);
    float fresnelTerm = pow(1.0 - max(dot(normalize(vNormal), viewDirW), 0.0), 3.0);
    ...
    gl_FragColor.rgb = mix(gl_FragColor.rgb, uFresnelColor, fresnelTerm * uFresnelStrength);
    gl_FragColor.rgb += uCausticColor * causticBand * uCausticStrength * 0.5;
    gl_FragColor.a *= uWaterOpacity * edgeFadeX * edgeFadeZ;
    ```
  - Verified directly against `node_modules/three/src/renderers/shaders/ShaderLib/meshphysical.glsl.js` and `ShaderChunk/{defaultnormal_vertex,normal_vertex,normal_fragment_begin}.glsl.js` (`three@0.187.0`):
    1. **Vector space mismatch**: `vNormal` is in **view space** (`normalMatrix * objectNormal`), whereas `viewDirW` is in **world space**. Additionally, `ocean-surface.glb` is `doubleSided: true`, so `normal` (post-`normal_fragment_begin` and `normal_fragment_maps`, which includes `faceDirection` and the ocean normal map) paired with `normalize(vViewPosition)` is the exact view-space pair in Three.js's standard fragment shader.
    2. **Color-space & pipeline ordering bug**: `#include <dithering_fragment>` runs **after** `#include <tonemapping_fragment>` and `#include <colorspace_fragment>` (`meshphysical.glsl.js:227-232`). `uFresnelColor` (`new Color(tokens.seaRefraction)`) and `uCausticColor` (`new Color(tokens.seaCaustic)`) are stored in **linear** color space by `THREE.Color`, yet are mixed/added directly onto already tone-mapped **sRGB-encoded** `gl_FragColor.rgb`, darkening `#2d8ea0` (linear `(0.026, 0.270, 0.352)` vs sRGB `(0.176, 0.557, 0.627)`) and bypassing `ACESFilmicToneMapping`.
- **Requested change**:
  1. Compute Fresnel in consistent view space using Three.js's built-in `normal` and `vViewPosition`:
     `float fresnelTerm = pow(1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0), 3.0);`
  2. Inject the Fresnel mix, caustic addition, and edge-faded alpha **before `#include <opaque_fragment>`** (updating linear `outgoingLight` and `diffuseColor.a`), so Fresnel reflection and caustics run in linear HDR space prior to `#include <tonemapping_fragment>` and `#include <colorspace_fragment>`.
  3. Update the `tests/scene.test.ts` shader inspection test to confirm `enhanceOceanMaterial` injects before `#include <opaque_fragment>` and uses `vViewPosition` rather than mixing `vNormal` with `cameraPosition - vOceanWorldPos`.

---

### 4. [BLOCKING — High] `mixer.uncacheRoot(fishGroup)` passes the wrong root, making `AnimationMixer` cleanup a silent no-op (`AC16`)

- **File**: `src/client/scene/coastalScene.ts` (lines 796–801, 877–881) and `tests/scene.test.ts` (lines 95–104, 621)
- **Problem**:
  - Line 878 constructs `mixer = new AnimationMixer(normalizedFish.pivot);`, indexing clip actions and property bindings under `normalizedFish.pivot.uuid`.
  - Line 798 calls `mixer.uncacheRoot(fishGroup);` (`fishGroup.uuid !== normalizedFish.pivot.uuid`).
  - Verified directly in `node_modules/three/src/animation/AnimationMixer.js`: `uncacheRoot(root)` looks up `actionByRoot[root.uuid]` and `_bindingsByRootAndName[root.uuid]`, so passing `fishGroup` does not uncache any actions or bindings.
  - `tests/scene.test.ts:621` only checked `expect(mocks.mixerUncacheRoot).toHaveBeenCalledTimes(1)` without checking the argument passed to `uncacheRoot`.
- **Requested change**:
  1. Call `mixer.uncacheRoot(mixer.getRoot())` (or retain `fishPivot` and pass `fishPivot`) in `destroy()`.
  2. Update `MockAnimationMixer` in `tests/scene.test.ts` to capture the constructor `root` argument, expose `getRoot()`, and assert `expect(mocks.mixerUncacheRoot).toHaveBeenCalledWith(expectedRoot)`.

---

### 5. [Non-blocking — Medium] Unused `tokens.arcPeak` token and ignored `rgba(...)` `--color-sea-caustic` CSS token (`AC3`, `DESIGN.md`)

- **File**: `src/client/scene/coastalScene.ts` (lines 140–149, 159, 192, 708, 715–727)
- **Problem**:
  1. `tokens.css:18` defines `--color-sea-caustic: rgba(182, 232, 240, 0.28);`, matching `DESIGN.md`. `readCssColor` (line 145) rejects any value starting with `rgba(`, silently ignoring the CSS custom property and falling back to hardcoded `'#b6e8f0'`.
  2. `tokens.arcPeak` (`--motion-scene-journey-arc-peak: 0.48`) is parsed at line 192 but never referenced; line 708 hardcodes `0.5`.
- **Requested change**:
  1. In `readCssColor`, convert `rgba(r, g, b, a)` to `rgb(r, g, b)` (accepted directly by `THREE.Color`) so edits to `--color-sea-caustic` take effect without editing TS fallbacks.
  2. Use `tokens.arcPeak` when computing `arcMidX` / trajectory peaking (removing the dead field).

---

### 6. [Non-blocking — Medium] Partial initialization teardown and in-flight `prefers-reduced-motion` abort (`AC16`, `AC18`, `AC19`)

- **File**: `src/client/scene/coastalScene.ts` (lines 490–552, 859–981) and `src/client/sceneEligibility.ts` (lines 238–264)
- **Problem**:
  1. In `coastalScene.ts`, `try/catch { destroy(); return null; }` wraps `Promise.all(loadAsync)` and `compileAsync`, but exceptions thrown during `PMREMGenerator`/`RoomEnvironment` creation (lines 506–512) or mesh normalization/setup (lines 860–927) would bypass `destroy()`, leaving `renderer` and `<canvas>` un-disposed. Also, `pmremGenerator.fromScene(room, 0.04)` returns a `WebGLRenderTarget` whose `.dispose()` frees its framebuffer/renderbuffer explicitly alongside `.texture`.
  2. In `initCoastalScene` (`sceneEligibility.ts:238-255`), toggling `prefers-reduced-motion: reduce` while `mountCoastalScene` is awaiting GLB downloads does not abort the in-flight `LoadingManager`; `mountCoastalScene` runs `compileAsync` and briefly sets `data-scene-state="active"` before `startMount` calls `mounted.destroy()`.
- **Requested change**:
  1. Wrap post-`WebGLRenderer` setup in `try/catch` calling `destroy()`, and retain `envRenderTarget = pmremGenerator.fromScene(room, 0.04)` so `destroy()` disposes `envRenderTarget.dispose()`.
  2. Optionally pass an `AbortSignal` into `mountCoastalScene` so `fallback()` aborts `manager.abort()` immediately mid-load.

---

### 7. [Non-blocking — Low] Mobile hero fish framing (`heroY`) and unused compact hero typography tokens

- **File**: `src/client/scene/coastalScene.ts` (line 705) and `src/styles/main.css` (lines 361–369)
- **Problem**:
  1. `DESIGN.md` (Layout) and `02-design.md` position the mobile (`< 768px`) swimming fish in the upper `42%` clear ocean corridor (`y = +0.18 * frustumHeight`) above `.hero::after`'s `62%` bottom scrim. Line 705 currently uses `heroY = 0.04 * frustumHeight` (`~48%` from top), placing the fish partly inside the bottom scrim gradient. Once Finding 1 makes `ocean-surface.glb` visible, verify compact hero framing (`375px`/`390px`) so the fish and ocean sit cleanly above the bottom scrim.
  2. `src/styles/tokens.css` defines `--leading-hero-compact: 1.02` and `--tracking-hero-compact: -0.025em` matching `DESIGN.md` (`hero-display-compact`), while `.hero h1` in `src/styles/main.css:367-368` applies `--leading-hero` and `--tracking-hero` at all widths. Applying compact tokens by default and desktop tokens inside `@media (min-width: 48rem)` keeps typography 100% consistent with `DESIGN.md`.

---

## Verification Audit

| Check | Result | Details |
|---|---|---|
| **Meshy Provenance (`AC6`)** | **Pass** | Independently verified all 6 preview/refine tasks (`01a264c0-330f-753f-a4a6-232d5017ea01`, `01a264c2-74db-744b-a465-7491b732213f`, `01a264c0-3e44-72d2-902b-415131d25d11`, `01a264c2-7d92-73c1-9bc4-45306309c339`, `01a264c0-4795-7137-8426-b82083707021`, `01a264c2-46e1-727b-9e49-04ef6850770f`) and `check_rigging` (`01a264c3-8196-72a9-9176-27abcd38c88c` -> `riggable: false`, `unsupported_body_type`) directly against `meshy` MCP. Prompts, `ai_model`, and physical dimensions match `02-design.md`, `04-implementation.md`, and `public/models/README.md`. |
| **3D Payload & Validation (`AC7`)** | **Pass** | `@gltf-transform/cli validate` reported `0` errors on all 3 GLBs (`EXT_meshopt_compression`, `KHR_mesh_quantization`, `EXT_texture_webp`). Gzipped sizes verified on `public/models/` and `dist/models/`: `sea-bream.glb` = `166,785 B` (`162.9 KB` <= `300 KB`), `ceramic-plate.glb` = `198,057 B` (`193.4 KB`), `ocean-surface.glb` = `33,162 B` (`32.4 KB`), total = `398,004 B` (`388.7 KB` <= `600 KB`). |
| **Same-Scene Static Fallback (`AC17`)** | **Pass** | Verified `public/images/plated-catch-fallback.avif` (`23,713 B`, `1200×900`) and `.webp` (`32,840 B`, `1200×900`) headers and visually inspected `.webp`: crisp render of `sea-bream.glb` plated on `ceramic-plate.glb` with garnish. |
| **`DESIGN.md` & References (`AC3`, `AC4`)** | **Pass** | `npm run lint:design` exited `0` (`0` errors, `0` warnings; 39 colors, 10 typography scales, 4 rounding levels, 21 spacing tokens, 28 components). Four Inspo references (`Mirazur`, `Atomix`, `Belmond`, `Flos`) named with zero copied branding/images/copy. |
| **Modern Web Platform (`AC5`, `AC14`, `AC21`)** | **Pass** | Verified against **Modern Web Guidance**: LCP `.hero-image` uses `fetchpriority="high"` without `loading="lazy"`; below-fold `<picture class="catch-fallback-picture">` uses AVIF + WebP with `loading="lazy"`, explicit `1200×900` dimensions, and no `fetchpriority="low"`; decorative `<canvas>` carries `aria-hidden="true"`, `pointer-events: none`, and no `tabindex`; About `view()` timelines use `@supports` and declare `animation-timeline`/`animation-range` after `animation:`; all CSS motion is compositor-only (`transform`/`opacity`). |
| **Dependencies & Bundle Split (`AC8`, `AC14`)** | **Pass** | `package.json` adds only `three` (`^0.187.0`) and `@types/three` (`^0.187.0`) — no React, GSAP, or Lenis. `dist/assets/index-*.js` (`15.95 kB` / `5.90 kB` gzip) has `0` references to `WebGLRenderer`, `GLTFLoader`, or `MeshoptDecoder`; `dist/index.html` has `0` `.story-fish` / `.hero-wave-svg` remnants. |
| **Three.js Runtime & Shaders (`AC8`, `AC10`, `AC16`)** | **Fail (4 blocking)** | Renderer config (`ACESFilmicToneMapping`, `SRGBColorSpace`, `PCFShadowMap`, `dpr <= 2`, `compileAsync`, `Timer`, `LoadingManager.abort()`, single shadow light, off-screen/`document.hidden` loop pause) matches `three@0.187.0` and `threejs-performance`, but Findings 1–4 break ocean visibility/waves, fish tail undulation, ocean Fresnel/color-space pipeline, and `AnimationMixer` uncaching. |
| **Tests & Build (`AC23`)** | **Pass** (with coverage gaps) | `npm ci --include=dev && npm run lint:design && npm test && npm run build` exited `0` (`5` files, `81/81` tests passed). Add regression tests requested in Findings 1–4 so quantized GLB shader bounds, shader chunk placement, and `uncacheRoot` argument identity are covered. |
| **Security & Hygiene (DoD)** | **Pass** | Zero secrets, `console.*`, `debugger`, `TODO`/`FIXME`, `@ts-ignore`, or unescaped HTML injections in diff; all dynamic strings in `src/render/page.ts` remain escaped via `escapeHtml`. |

---

## Stage Tool & Skill Usage Log (Code Review — Alex)

- **Skills read**:
  - `.factory/skills/coding-standards/SKILL.md` — audited error boundaries, dead code (`tokens.arcPeak`), minimal dependencies, and test-for-every-bug-fix coverage.
  - `.factory/skills/definition-of-done/SKILL.md` — verified tests, docs (`README.md`, `CHANGELOG.md`, `public/models/README.md`), hygiene, and acceptance criteria.
  - `.factory/skills/design-md/SKILL.md` — verified `DESIGN.md` references, token parity, and `npm run lint:design` (`0` errors, `0` warnings).
  - `.factory/skills/modern-web-guidance/SKILL.md` + `npx -y modern-web-guidance@latest retrieve "optimize-image-priority,parallax-scroll-effects,motion,performance,accessibility"` (read full retrieved guide) — audited LCP `fetchpriority="high"`, `<picture>` AVIF/WebP lazy loading, About scroll-driven `@supports`/declaration ordering, compositor-only motion, and decorative `aria-hidden` non-focusable `<canvas>`.
  - **Environment gap (`AC1` / `AC2` transparency note)**: The seven `.factory/skills/threejs-*` skill files (`threejs-fundamentals`, `threejs-animation`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-materials`, `threejs-lighting`, `threejs-performance`) and the `context7` MCP server were **not mounted** in this Code Review (`Alex`) stage worktree (matching the Planning stage worktree noted in `docs/factory/WI-4/03-plan.md`). To prevent unverified review assumptions, every Three.js API, shader chunk (`meshphysical.glsl.js`, `defaultnormal_vertex`, `normal_vertex`, `normal_fragment_begin`, `dithering_fragment`), `AnimationMixer.uncacheRoot`, `LoadingManager.abort`, `PMREMGenerator`, `WebGLRenderer`, and actual GLB mesh quantization behavior was verified directly against the installed `three@0.187.0` source in `node_modules/three` and cross-checked against the `threejs-*` rules and `context7` lookups recorded in `docs/factory/WI-4/02-design.md`, `03-plan.md`, and `04-implementation.md`.
- **MCP tools called**:
  - `meshy:list_tasks` (`page: 1, page_size: 20`) — confirmed all 6 WI-4 preview and refine tasks succeeded with exact prompts matching `02-design.md` and `public/models/README.md`.
  - `meshy:get_task` (`01a264c3-8196-72a9-9176-27abcd38c88c`) — confirmed `rig-check` returned `riggable: false`, `animation_type: "other"`, `animatable: false`, reason `unsupported_body_type`.
  - `meshy:get_task` (`01a264c2-74db-744b-a465-7491b732213f`, `01a264c2-7d92-73c1-9bc4-45306309c339`, `01a264c2-46e1-727b-9e49-04ef6850770f`) — confirmed `ai_model: "meshy-7"`, `texture_ai_model: "meshy-7"`, exact `texture_prompt` strings, and physical dimensions matching the committed GLBs.
- **Additional local verification**:
  - `npx -y @gltf-transform/cli validate` & `inspect` + `gzip -c | wc -c` on all 3 GLBs in `public/models/`.
  - Parsed all 3 GLBs with `three@0.187.0` `GLTFLoader` + `MeshoptDecoder` in Node to compare `mesh.geometry.boundingBox` against `Box3().setFromObject(...)`, exposing Findings 1 and 2.
  - `npm ci --include=dev && npm run lint:design && npm test && npm run build`.
