# WI-5 Code Review: Cinematic Fish Motion — Rigged Swim, Scroll Choreography, Mirror Water & Underwater Finale

**Reviewer**: Alex (Tech Lead)  
**Branch**: `factory/wi-5-cinematic-fish-motion-rigged-swim-scroll` (vs `main`)  
**Review Round**: Round 3 (Post-QA rework verification: `3c66f0f..b2784f1`, QA rework commits `4617b60..b2784f1`)  
**Decision**: **Changes Requested** (`1` blocking cross-GPU GLSL ES 3.00 undefined-behavior finding across `src/client/scene/underwaterFinale.ts` and `src/client/scene/mirrorWater.ts`; both Round-2 QA defects themselves are cleanly resolved)

---

## Summary

The QA rework commits (`4617b60`, `b2784f1`) cleanly resolve both blocking defects reported in `docs/factory/WI-5/06-qa-report.md` without introducing layout, token, disposal, or budget regressions:
- **Mobile hero mirror water (`AC12`)**: `getHeroWaterPlacement(isWide)` in `src/client/scene/coastalScene.ts` (`{ y: -0.1, z: 0.9 }` mobile / `{ y: -0.36, z: 0 }` desktop), `PlaneGeometry(14, 10)` + `waterZ` forwarding in `src/client/scene/mirrorWater.ts`, lowered mobile hero `fishPosMobile.y` (`0.20 → 0.14`) in `src/client/scene/scrollTimeline.ts`, and tightened mobile `.hero::after` (`block-size: 50%`) place the reflected ray strictly inside the water plane above hero copy (`uvY ≈ 0.24` at `t = 0.0`, `uvY ≈ 0.27` at `t = 0.20`) while keeping desktop reflection crisp (`uvY ≈ 0.25`, `edgeY = 1.0`).
- **Foreground text contrast & open-water corridors (`AC14`, `AC26`)**: `.catch-copy::before` (`var(--color-primary-frosted)`, seamless over `#071724` in static fallback and `>= 14.4:1` / `>= 7.35:1` worst-case contrast over bright 3D fish), `<div class="footer-grid finale-surface">` in `src/render/page.ts` (`var(--color-finale-card-surface)`, `>= 7.85:1` muted / `>= 9.76:1` primary worst-case contrast even over pure white), extended `#visit` / `<footer>` `.coastal-finale-band::before` scrims (`28%→48%` and `55%→100%`), and updated `FINALE_KEYFRAMES` corridors in `scrollTimeline.ts` and `DESIGN.md` resolve every text-collision finding while preserving semantic landmarks, `0` horizontal overflow, and `DESIGN.md` token discipline (`npm run lint:design`: `0` errors, `0` warnings).

However, full-diff shader auditing of `src/client/scene/underwaterFinale.ts` and `src/client/scene/mirrorWater.ts` uncovered **1 blocking correctness issue**: custom GLSL ES 3.00 shaders invoke `pow(negative, 2.0)` on ~80% of screen pixels in `SUN_RAYS_FRAGMENT` (`underwaterFinale.ts:184`) and eight reversed `smoothstep(edge0, edge1, x)` calls with `edge0 > edge1` across `mirrorWater.ts` and `underwaterFinale.ts`. Both constructs are explicit **undefined behavior** in Khronos GLSL ES 3.00 (§8.2, §8.3) and Apple Metal (§6.10)—causing `NaN` corruption (and full-screen black bloom artifacts inside the desktop `HalfFloatType` `EffectComposer` chain) and broken mirror-water / finale fades on real iOS/macOS Metal and mobile Adreno/Mali GPUs even though Linux software SwiftShader masks them.

Every other area—rigging (`15` joints, `1.4 s` seamless `Swim` clip, `0` validation errors), legacy GPU swim shader & `ocean-surface.glb` removal, deterministic reverse scroll, `AC21` disposal, `AC19` payload budgets (`186.0 KB` rigged fish gz, `379.4 KB` combined GLBs gz, `3.2 KB` AVIF / `7.8 KB` WebP backdrop, `0 B` video, `+12.92 KB` gz deferred JS), **Modern Web Guidance** compliance, `DESIGN.md` token/reference parity, `npm test` (`96/96`), and `npm run build`—passes cleanly.

---

## QA Rework Resolution Audit (`4617b60..b2784f1`)

| QA Defect | Status | Verified Fix & Coverage |
|---|---|---|
| **QA Defect 1 (`AC12`)** — Missing mobile hero mirror water reflection (`390×844`) | **Resolved** *(subject to GLSL `smoothstep` fix below for non-SwiftShader mobile GPUs)* | `getHeroWaterPlacement(false)` -> `{ y: -0.1, z: 0.9 }`, `PlaneGeometry(14, 10)` + `waterZ` in `mirrorWater.ts`, mobile hero `fishPosMobile.y` `0.20 → 0.14`, mobile `.hero::after` `50%`, `DESIGN.md` table synced, and geometric ray-plane reflection regression test added in `tests/scene.test.ts` (`lines 1427–1475`). |
| **QA Defect 2 (`AC14`, `AC26`)** — Unscrimmed 3D fish behind mobile `#catch`, mobile `<footer>`, and desktop `#visit` heading | **Resolved** | Added `.catch-copy::before` (`--color-primary-frosted`, `inset: -16px` inside `24px` gutter -> `0` overflow), lowered mobile dive `fishPosMobile.y` (`0.04 → -0.14 → -0.26`), wrapped footer columns in `<div class="footer-grid finale-surface">` (`--color-finale-card-surface`), extended `.coastal-finale-band::before` (`28%→48%`) and `.site-footer.coastal-finale-band::before` (`55%→100%`) + `padding-block-start: var(--space-section-gap)`, and routed `FINALE_KEYFRAMES` into clear open-water corridors (`f = 0.45` desktop `(1.15, -0.24, 0.25)`; `f = 1.0` desktop `(0.42, -0.32, 0.55)` / mobile `(0.04, 0.54, 0.48)`). Covered by regression assertions in `tests/design.test.ts`, `tests/render.test.ts`, and `tests/scene.test.ts`. |

---

## Findings (Ordered by Severity)

### Blocking Findings

#### 1. Blocking — High: GLSL ES 3.00 undefined behavior (`pow()` on negative base and reversed `smoothstep(edge0 > edge1)`) breaks real Metal / mobile GPUs (`AC12`, `AC14`, `AC15`)

- **Files & Lines**:
  - `src/client/scene/underwaterFinale.ts`:
    - `line 184` (`SUN_RAYS_FRAGMENT`): `float beam = exp(-pow((diag - center) / width, 2.0));`
    - `line 158` (`SHIMMER_FRAGMENT`): `float edgeX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);`
    - `lines 189–190` (`SUN_RAYS_FRAGMENT`): `smoothstep(1.0, 0.68, vUv.y * 0.95)` and `smoothstep(1.0, 0.85, vUv.x)`
    - `line 212` (`PARTICLE_VERTEX`): `smoothstep(2.0, 1.3, pos.y)`
  - `src/client/scene/mirrorWater.ts`:
    - `line 145` (`MIRROR_WATER_FRAGMENT`): `float fresnel = pow(1.0 - max(dot(viewDir, worldNormal), 0.0), 3.0);`
    - `lines 151–152` (`MIRROR_WATER_FRAGMENT`): `smoothstep(1.0, 0.78, vPlaneUv.x)` and `smoothstep(1.0, 0.55, vPlaneUv.y)`
    - `lines 183–184` (`UNDERWATER_CEILING_FRAGMENT`): `smoothstep(1.0, 0.75, vPlaneUv.x)` and `smoothstep(1.0, 0.72, vPlaneUv.y)`
- **Problem**:
  1. Per Khronos GLSL ES 3.00 §8.2, `pow(x, y)` is **undefined when `x < 0`**. In `SUN_RAYS_FRAGMENT` (`underwaterFinale.ts:184`), `diag` spans `[-0.74, +0.71]` while `center` reaches `+0.44` (`i = 4`), so `(diag - center) / width` is strictly negative for at least one beam across ~80% of all screen pixels. On hardware GPUs that lower `pow(x, y)` to `exp2(y * log2(x))`—including Apple Metal (iOS/macOS Safari and ANGLE-Metal Chrome) and mobile Adreno/Mali GLES drivers—`pow(negative, 2.0)` produces **`NaN`**, poisoning `rays += beam * pulse`. On macOS desktop, writing `NaN` into `EffectComposer`'s `HalfFloatType` render target causes `UnrealBloomPass`'s 5-mip blur pyramid to spread black corruption squares across the entire `#visit` / `<footer>` finale (`AC14`, `AC15`). Similarly, `mirrorWater.ts:145` does not clamp the upper bound of `dot(viewDir, worldNormal)` to `1.0`, risking a `-epsilon` base into `pow(..., 3.0)` from floating-point rounding.
  2. Per Khronos GLSL ES 3.00 §8.3 (and Apple Metal Shading Language §6.10), `smoothstep(edge0, edge1, x)` is **undefined when `edge0 >= edge1`**. Eight calls across `mirrorWater.ts` (`lines 151, 152, 183, 184`) and `underwaterFinale.ts` (`lines 158, 189, 190, 212`) pass `edge0 > edge1` (for example `smoothstep(1.0, 0.55, vPlaneUv.y)`). Even though Linux SwiftShader tolerates inverted edges, Metal and mobile GLES drivers can return `0` or inverted/clipped masks—directly risking invisible hero mirror water on real iOS/Android devices (`AC12`) and broken finale shimmer, sun rays, and particle fades (`AC14`). Notably, `tests/scene.test.ts:1463` already had to rewrite the water formula as `1 - MathUtils.smoothstep(uvY, 0.55, 1)` for the same mathematical reason.
- **Requested Change**:
  1. In `src/client/scene/underwaterFinale.ts:184`, replace `pow(..., 2.0)` with squaring:
     ```glsl
     float offset = (diag - center) / width;
     float beam = exp(-(offset * offset));
     ```
  2. Replace all eight reversed `smoothstep(hi, lo, x)` expressions with `(1.0 - smoothstep(lo, hi, x))`:
     - `src/client/scene/mirrorWater.ts:151–152`:
       `smoothstep(0.0, 0.22, vPlaneUv.x) * (1.0 - smoothstep(0.78, 1.0, vPlaneUv.x))` and `smoothstep(0.0, 0.24, vPlaneUv.y) * (1.0 - smoothstep(0.55, 1.0, vPlaneUv.y))`.
     - `src/client/scene/mirrorWater.ts:183–184`:
       `smoothstep(0.0, 0.25, vPlaneUv.x) * (1.0 - smoothstep(0.75, 1.0, vPlaneUv.x))` and `smoothstep(0.0, 0.28, vPlaneUv.y) * (1.0 - smoothstep(0.72, 1.0, vPlaneUv.y))`.
     - `src/client/scene/underwaterFinale.ts:158`:
       `smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x))`.
     - `src/client/scene/underwaterFinale.ts:189–190`:
       `smoothstep(0.06, 0.45, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y * 0.95))` and `smoothstep(0.0, 0.15, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x))`.
     - `src/client/scene/underwaterFinale.ts:212`:
       `smoothstep(-2.0, -1.3, pos.y) * (1.0 - smoothstep(1.3, 2.0, pos.y))`.
  3. In `src/client/scene/mirrorWater.ts:145`, clamp the dot product upper and lower bounds:
     `float fresnel = pow(1.0 - clamp(dot(viewDir, worldNormal), 0.0, 1.0), 3.0);`.
  4. Add a regression test in `tests/scene.test.ts` validating all custom GLSL shaders on `mirrorWater` (`reflector.material`, `ceilingMesh.material`) and `underwaterFinale` (`shimmerMesh.material`, `sunRaysMesh.material`, `particles.material`, `edgeMasks`) so that every `smoothstep(a, b, ...)` with numeric literals satisfies `a < b` and `sunRaysMesh` does not pass signed expressions to `pow(..., 2.0)`.

---

### Non-blocking Findings

1. **Non-blocking — Low (`src/client/scene/coastalScene.ts:365–367, 950`)**: `getHeroWaterPlacement(isWide)` allocates a fresh `{ y, z }` object literal on each call inside `animate()`. Returning two pre-allocated `readonly` constants (`DESKTOP_WATER_PLACEMENT`, `MOBILE_WATER_PLACEMENT`) keeps `animate()` strictly zero-allocation per `threejs-performance`.
2. **Non-blocking — Low (`src/client/scene/mirrorWater.ts:242–259`, `src/client/scene/scrollTimeline.ts:162, 181`)**: `ceilingMesh` uses `side: BackSide` at `y = waterY - 0.02` (`-0.38` desktop, `-0.12` mobile), while `STORY_KEYFRAMES` dips `cameraPos.y` only to `-0.05` (`t = 0.42`). Because the camera remains above `ceilingMesh` on both viewports, its `BackSide` faces away from the camera and is back-face culled during the dive. `AC12` explicitly marks the downward-facing underwater surface optional, so this is non-blocking; if visible dive ceiling caustics are desired, either position the ceiling above `cameraPos.y` during the dive or use `DoubleSide`.
3. **Non-blocking — Low (`src/client/scene/coastalScene.ts:1193–1197`)**: Retained from Round 2 — `trackRejectAbort` calls `internalAbort?.abort()` on first asset rejection rather than `abortLoad()`, allowing a sibling `GLTFLoader` XHR to finish before `disposeUnattachedAssets()` immediately disposes it with zero leaks.
4. **Non-blocking — Low (`src/client/scene/postProcessing.ts:107`)**: Retained from Round 2 — `HalfFloatType` off-screen target uses `samples: 0`; acceptable for current performance headroom.

---

## Full Verification Audit

| Check | Result | Verified Details |
|---|---|---|
| **Rigging, Skinning & Baked Clip (`AC4`, `AC5`)** | **Pass** | Ran `node scripts/rig-fish.mjs --verify`, `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb`, and a live `three@0.187.0` `GLTFLoader` + `MeshoptDecoder` + `AnimationMixer` Node probe: `15` joints (`12` spine `Spine_00`..`Spine_11` + `3` fin flutter `Fin_Pectoral_L`/`Fin_Pectoral_R`/`Fin_Dorsal`), `3` `SkinnedMesh` primitives (`SeaBreamBody` `5,912` / `SeaBreamFins` `1,202` / `SeaBreamEyes` `86` = `7,200` tris) sharing `1` `Skeleton` and `768×768` WebP PBR textures, seamless `1.4 s` `Swim` clip (`15` tracks, `43` keys at `30 fps`, bind-pose restoration `[0, 0, 0, 1]` at `weight = 0`), `EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp`, **`0` validation errors**. |
| **Custom Shaders & GLSL ES 3.00 Safety (`AC12`, `AC14`, `AC15`)** | **Fail (Blocking #1)** | Found `pow((diag - center) / width, 2.0)` (negative base UB) in `src/client/scene/underwaterFinale.ts:184`, unclamped upper `dot` in `pow(1.0 - max(dot(...), 0.0), 3.0)` in `src/client/scene/mirrorWater.ts:145`, and 8 reversed `smoothstep(hi, lo, x)` calls (`edge0 > edge1` UB) across `mirrorWater.ts` (`lines 151, 152, 183, 184`) and `underwaterFinale.ts` (`lines 158, 189, 190, 212`). `CoastalGradeShader` in `postProcessing.ts` is clean and premultiplies film grain by `baseAlpha`. |
| **Legacy Swim Shader & `ocean-surface.glb` Removal (`AC6`, `AC12`)** | **Pass** | Grep across `src/` and `dist/` confirmed `0` runtime matches for `uSwimPhase`, `uSwimAmp`, `sea-bream-swim-v1`, or `ocean-surface.glb` (`mirrorWater.ts:195` doc comment and `dist/models/README.md` retirement note only). |
| **Technique-Only IP Provenance (`AC3`)** | **Pass** | Grep across `src/`, `public/`, and `dist/` confirmed `0` `peachweb.io` assets, shaders, code, or copy (`peachweb` appears solely in provenance negation notes in `public/models/README.md`). `finale-sea-backdrop.{avif,webp}` is generated 100% in-repo by `scripts/render-finale-backdrop.mjs`. |
| **AC19 Payload & JS Budgets** | **Pass** | Independently measured on `public/` and freshly built `dist/`: `sea-bream-rigged.glb` = `213,428 B` raw / **`190,474 B` (`186.0 KB`) gz** (`<= 300 KB`); `ceramic-plate.glb` = `214,568 B` raw / `198,057 B` (`193.4 KB`) gz; combined runtime GLBs = **`388,531 B` (`379.4 KB`) gz** (`<= 650 KB`); `finale-sea-backdrop.avif` = **`3,263 B`** / `.webp` = **`7,974 B`** (`<= 150 KB`); video = **`0 B`** (`<= 300 KB`); entry JS `dist/assets/index-BPgrgHts.js` = `17.01 kB` (`6.13 kB` Vite gz / `6,182 B` `gzip -9`, **`0` sync Three.js/decoder/Reflector/EffectComposer refs**); deferred scene chunk `dist/assets/coastalScene-Dly92lbW.js` = `734.72 kB` (**`188.68 kB` Vite gz / `187,310 B` `gzip -c` / `186,659 B` `gzip -9`**, i.e. **`+12.92 KB` gz** above v2.0.0's `175.76 KB` baseline, well within **`<= +40 KB`**). Runtime `dependencies` stays strictly `three`; `package.json` version remains `2.0.0` pending Stage 7 Release (`AC30`). |
| **Disposal Contract (`AC21`, `AC24`)** | **Pass** | Verified normal `destroy()`, `Promise.allSettled` partial load failure, post-load abort, and `compileAsync` failure paths: `disposeUnattachedAssets()`, `mixer.stopAllAction()` + `mixer.uncacheRoot()`, deduplicated `Skeleton.dispose()`, `mirrorWater.dispose()` (`reflector.dispose()`, procedural normal maps, ceiling geometry/material), `underwaterFinale.dispose()` (`ImageBitmap.close()`, backdrop texture, shaders, particles), `postProcessing.dispose()` (`renderPass`/`bloomPass`/`gradePass`/`outputPass` + `composer.dispose()`), `disposeSubtreeWithSkeletons(scene)`, `envRenderTarget.dispose()`, `timer.dispose()`, `renderer.dispose()`, `renderer.forceContextLoss()`, and listener/observer/canvas teardown all execute cleanly. |
| **Reverse Scroll, Timeline & Mouse Tilt (`AC7`–`AC9`, `AC13`)** | **Pass** | Verified 1:1 parity between `DESIGN.md` Choreography Table and `STORY_KEYFRAMES` / `FINALE_KEYFRAMES` in `src/client/scene/scrollTimeline.ts`, untilted camera projection order prior to mouse tilt (`<= 3°`, `0°` on `pointer: coarse`, `pointerType === 'touch'`, and reduced motion), deterministic forward/reverse scroll, and non-hijacked native scroll. |
| **Adaptive Resolution, 4-Gate Eligibility & Safety Net (`AC17`, `AC18`, `AC22`, ADR-6)** | **Pass** | Confirmed 4 initial gates (`reduced-motion`, `saveData`, `deviceMemory <= 2`, `no-webgl`; `hardwareConcurrency <= 4` allowed per Board Override), mobile `1.5` / desktop `2.0` caps stepping down `< 50 fps` to `0.75` floor, `< 30 fps` for `3 s` runtime fallback active by default on `/`, and single shared `<canvas>` paused via 3-target `IntersectionObserver` + `visibilitychange`. |
| **`DESIGN.md` Lint, Token Parity, Contrast & References (`AC7`, `AC14`, `AC26`)** | **Pass** | `npm run lint:design` exited `0` (`0` errors, `0` warnings; `46` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `37` components). Automated audit confirmed `0` value mismatches across all `46` colors and `72` motion tokens between `DESIGN.md` and `src/styles/tokens.css`, `53/53` `SceneTokens` consumed (`0` unused), `0` hardcoded colors in `src/styles/main.css` or `src/client/scene/` shader/material configs (`0x000000` clear color in `postProcessing.ts` only), worst-case contrast `>= 7.35:1` across `.catch-copy`, `#visit`, and `<footer>` scrims, and all 7 Inspo references + technique-only `peachweb.io` citation present. |
| **Modern Web Platform & v2.0.0 Preservation (`AC20`, `AC25`–`AC27`)** | **Pass** | Verified via **Modern Web Guidance**: top-level semantic `<header>`, `<main>`, `<footer>` landmarks preserved (with new `<div class="footer-grid finale-surface">` cleanly inside `<footer>`), non-tabbable `aria-hidden="true"` decorative canvas, compositor-only `transform`/`opacity` CSS animations, reduced-motion static states, `fetchpriority="high"` LCP image preservation, `0` diff on v2.0.0 untouched modules (`src/data/`, `src/services/`, `nav.ts`, `reveal.ts`, `reservation.ts`, `motion.ts`, `seo.ts`, `escape.ts`, `main.ts`). |
| **Tests, Build & Code Hygiene (`AC28`, DoD)** | **Pass** | `npm ci --include=dev && npm run lint:design && npm test && npm run build` exited `0` (`5` files, `96/96` tests passing, clean `tsc --noEmit && vite build`). `0` `console.*`, `debugger`, `@ts-ignore`, `@ts-expect-error`, `TODO`/`FIXME`, or secrets in `src/`. |

---

## Stage Tool & Skill Usage Log (Code Review — Alex)

- **Skills read**:
  - `.factory/skills/coding-standards/SKILL.md` — verified boundary validation, explicit error/abort handling, no dead/duplicate code, regression tests for QA fixes, and zero unnecessary runtime dependencies.
  - `.factory/skills/definition-of-done/SKILL.md` — verified acceptance criteria coverage (`AC1`–`AC28`), full test suite (`96/96`), production build, documentation parity (`README.md`, `CHANGELOG.md`, `public/models/README.md`, `04-implementation.md`), and clean commit history.
  - `.factory/skills/design-md/SKILL.md` — verified `DESIGN.md` token-only compliance across `tokens.css`, `main.css`, and `src/client/scene/`, reference citations, WCAG 2.1 AA contrast over `.catch-copy::before` and `.finale-surface`, and `npm run lint:design` (`0` errors, `0` warnings).
  - `.factory/skills/modern-web-guidance/SKILL.md` + `npx -y modern-web-guidance@latest search "scroll driven animations parallax"`, `search "reduced motion accessibility contrast"`, and `retrieve "motion,accessibility,color"` (read in full) — verified semantic landmarks, non-tabbable `aria-hidden` canvas, compositor-only animations and reduced-motion states, `:focus-visible` outlines, and WCAG 2.1 AA contrast standards.
  - **Environment gap (`AC1` / `AC2` transparency note)**: The seven `.factory/skills/threejs-*` directories and the `context7` MCP server were **not mounted** in this Code Review (`Alex`) stage container (matching WI-5 Rounds 1–2 Review). To audit every Three.js r187 and `@gltf-transform` API directly against authoritative references, we loaded all nine matching Three.js r186/r187 skills via the mounted `ui-skills` MCP server and inspected installed `three@0.187.0` addon sources (`Reflector.js`, `UnrealBloomPass.js`, `OutputPass.js`, `OutputShader.js`) plus live `MeshPhysicalMaterial` API behavior alongside upstream `context7` logs in `02-design.md` and `04-implementation.md`.
- **MCP tools called**:
  - `ui-skills:list_skills` (`query: "threejs"`) — returned `27` Three.js skills in the UI Skills registry.
  - `ui-skills:get_skill` (`×9`: `cloudai-x/threejs-fundamentals`, `cloudai-x/threejs-animation`, `cloudai-x/threejs-loaders`, `cloudai-x/threejs-asset-pipeline`, `cloudai-x/threejs-materials`, `cloudai-x/threejs-lighting`, `cloudai-x/threejs-performance`, `cloudai-x/threejs-shaders`, `cloudai-x/threejs-postprocessing`) — audited `SkinnedMesh` / `Skeleton.dispose()`, `AnimationMixer` (`stopAllAction` + `uncacheRoot`), `Timer` usage, `MeshPhysicalMaterial` (`iridescenceThicknessMinimum`/`Maximum`, desktop-only `transmission`), `SpotLight.target` parenting, zero-recompile finale `PointLight` intensity toggling, GLSL ES 3.00 `ShaderMaterial` portability/includes, `EffectComposer` pass ordering/disposal, and `@gltf-transform` pipeline rules.
- **Additional local verification**:
  - Executed `npm ci --include=dev && npm run lint:design && npm test && npm run build`.
  - Executed `node scripts/rig-fish.mjs --verify`, `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb`, live `three@0.187.0` `GLTFLoader` + `MeshoptDecoder` + `AnimationMixer` bind-pose restoration probe, `MeshPhysicalMaterial` `iridescenceThicknessMinimum`/`Maximum` r187 API check, exact `wc -c` / `gzip` asset & bundle measurements, automated `DESIGN.md` vs `tokens.css` & `SceneTokens` (`53/53`) parity/hardcoded-color audit, manual ray-plane reflection & WCAG contrast math audits, pre-fix QA screenshot review (`docs/factory/WI-5/qa/`), and `src/` / `public/` / `dist/` hygiene and IP provenance greps.
