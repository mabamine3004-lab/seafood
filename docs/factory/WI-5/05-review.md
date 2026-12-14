# WI-5 Code Review: Cinematic Fish Motion — Rigged Swim, Scroll Choreography, Mirror Water & Underwater Finale

**Reviewer**: Alex (Tech Lead)  
**Branch**: `factory/wi-5-cinematic-fish-motion-rigged-swim-scroll` (vs `main`)  
**Reviewed Commit**: `5649951` (verifying GLSL ES 3.00 rework commits `8f3617b` and `5649951`, QA Round-2 rework `4617b60..b2784f1`, and the full diff against `main`)  
**Decision**: **Approved** (`0` blocking findings; ready for QA re-verification)

---

## Summary

All four scoped rework items requested in the previous review (`140dee7` / `43dfd1c`) have been applied cleanly in commits `8f3617b` and `5649951` without unintended edits to layout, timeline, assets, or unrelated modules (`git diff 140dee7..HEAD --name-only` touches only `src/client/scene/mirrorWater.ts`, `src/client/scene/underwaterFinale.ts`, `tests/scene.test.ts`, and `docs/factory/WI-5/04-implementation.md`, plus the prior `05-review.md`). Every GLSL ES 3.00 shader across `mirrorWater.ts`, `underwaterFinale.ts`, and `postProcessing.ts` is now free of negative/unclamped `pow()` bases and reversed `smoothstep(edge0 >= edge1)` arguments, and `tests/scene.test.ts` adds a dedicated custom `ShaderMaterial` regression test that fails prior to `8f3617b` and passes at `HEAD`.

Full branch audit against `main` confirms that WI-5 satisfies `AC1`–`AC28` (with `AC29` QA re-verification and `AC30` `v2.1.0` release pending Stages 6–7): deterministic build-time rigging (`15` joints, `1.4 s` seamless `Swim` clip, `0` validation errors), complete removal of the legacy GPU swim shader and runtime `ocean-surface.glb` fetches, deterministic forward/reverse scroll choreography synced 1:1 with `DESIGN.md`, complete `AC21` GPU/skeleton/mixer/listener disposal, 4-gate initial eligibility + `30 fps / 3 s` runtime safety net per the Board Note (`ADR-6`), strict adherence to all `AC19` payload and JS budgets, WCAG 2.1 AA token discipline (`npm run lint:design`: `0` errors, `0` warnings), **Modern Web Guidance** compliance for semantic landmarks, compositor-only CSS motion, reduced-motion handling, and accessible contrast, `97/97` passing tests (`npm test`), and a clean production TypeScript + Vite build (`npm run build`).

---

## Rework Resolution Audit

### Round-2 Code Review Rework (`8f3617b`, `5649951`) — GLSL ES 3.00 Safety

| Requested Item | Status | Verified Fix |
|---|---|---|
| **1. `src/client/scene/underwaterFinale.ts`** (`lines 158, 184–191, 213, 231`) | **Resolved** | `SUN_RAYS_FRAGMENT` (`lines 184–185`) replaces `exp(-pow((diag - center) / width, 2.0))` with `float offset = (diag - center) / width; float beam = exp(-(offset * offset));` (where `width ∈ [0.030, 0.054] > 0`). All four reversed `smoothstep(hi, lo, x)` calls (`SHIMMER_FRAGMENT:158`, `SUN_RAYS_FRAGMENT:190–191`, `PARTICLE_VERTEX:213`) now use mathematically equivalent `(1.0 - smoothstep(lo, hi, x))` with `lo < hi`. `PARTICLE_FRAGMENT:231` clamps `pow(max(1.0 - r2, 0.0), 1.8)`. |
| **2. `src/client/scene/mirrorWater.ts`** (`lines 145, 151–152, 183–184`) | **Resolved** | `MIRROR_WATER_FRAGMENT:145` uses `pow(1.0 - clamp(dot(viewDir, worldNormal), 0.0, 1.0), 3.0)` (base guaranteed in `[0, 1]`, exponent `3.0 > 0`). All four reversed `smoothstep(hi, lo, x)` calls (`MIRROR_WATER_FRAGMENT:151–152`, `UNDERWATER_CEILING_FRAGMENT:183–184`) now use `(1.0 - smoothstep(lo, hi, x))` with `lo < hi`. |
| **3. `tests/scene.test.ts`** (`lines 1604–1676`) | **Resolved** | Added regression test inspecting all `9` custom `ShaderMaterial`s from `createMirrorWater()` and `createUnderwaterFinale()` (`reflector`, `ceilingMesh`, `edgeMasks[0..3]`, `shimmerMesh`, `sunRaysMesh`, `particles`), asserting every numeric `smoothstep(a, b, ...)` satisfies `a < b`, zero signed `pow(..., 2.0)` patterns exist, exact clamped `pow` / `offset * offset` forms are present, and `water.dispose()` / `finale.dispose()` run in `finally`. |
| **4. `docs/factory/WI-5/04-implementation.md`** (`lines 53–54, 80–82, 135–152`) | **Resolved** | Updated with exact GLSL rework details, `97/97` test counts, and post-rework build/gzip sizes (`dist/assets/coastalScene-TfsAhZcJ.js` `734.83 kB` / `188.70 kB` Vite gz / `186,678 B` `gzip -9`). |

### Prior QA Round-2 Rework (`4617b60`, `b2784f1`) — Confirmed Intact

| QA Defect | Status | Verified Implementation & Coverage |
|---|---|---|
| **QA Defect 1 (`AC12`)** — Missing mobile hero mirror water reflection (`390×844`) | **Resolved** | `getHeroWaterPlacement(false)` -> `{ y: -0.1, z: 0.9 }`, `PlaneGeometry(14, 10)` + `waterZ` in `src/client/scene/mirrorWater.ts`, mobile hero `fishPosMobile.y` `0.20 → 0.14`, mobile `.hero::after` `block-size: 50%`, `DESIGN.md` table synced, and geometric ray-plane reflection regression test in `tests/scene.test.ts` (`lines 1427–1475`). Now portable across Apple Metal / mobile GLES thanks to the `smoothstep` fix above. |
| **QA Defect 2 (`AC14`, `AC26`)** — Unscrimmed 3D fish behind mobile `#catch`, mobile `<footer>`, and desktop `#visit` heading | **Resolved** | `.catch-copy::before` (`--color-primary-frosted`), lowered mobile dive `fishPosMobile.y` (`0.04 → -0.14 → -0.26`), `<div class="footer-grid finale-surface">` in `src/render/page.ts` (`--color-finale-card-surface`), extended `.coastal-finale-band::before` (`28%→48%`) and `.site-footer.coastal-finale-band::before` (`55%→100%`), open-water `FINALE_KEYFRAMES` corridors synced in `src/client/scene/scrollTimeline.ts` and `DESIGN.md`, and regression assertions in `tests/design.test.ts`, `tests/render.test.ts`, and `tests/scene.test.ts`. |

---

## Findings (Ordered by Severity)

### Blocking Findings

None.

### Non-blocking Findings *(informational follow-up candidates; do not block approval)*

1. **Non-blocking — Low (`src/client/scene/coastalScene.ts:365–367, 950`)**: `getHeroWaterPlacement(isWide)` allocates a small `{ y, z }` object literal on each `animate()` frame. Returning pre-allocated `readonly` module constants (`HERO_WATER_DESKTOP` / `HERO_WATER_MOBILE`) would keep `animate()` strictly zero-allocation.
2. **Non-blocking — Low (`src/client/scene/mirrorWater.ts:242–259`, `src/client/scene/scrollTimeline.ts:162, 181`)**: `ceilingMesh` uses `side: BackSide` at `y = waterY - 0.02` (`-0.38` desktop, `-0.12` mobile) while `cameraPos.y` dips only to `-0.05` (`t = 0.42`), so the optional dive ceiling remains back-face culled (`AC12` explicitly marks the downward-facing underwater surface optional).
3. **Non-blocking — Low (`src/client/scene/coastalScene.ts:1193–1197`)**: `trackRejectAbort` calls `internalAbort?.abort()` on first asset rejection rather than `abortLoad()`, allowing a sibling `GLTFLoader` XHR to settle before `disposeUnattachedAssets()` immediately disposes it cleanly with zero leaks.
4. **Non-blocking — Low (`src/client/scene/postProcessing.ts:107`)**: The desktop `HalfFloatType` off-screen render target uses `samples: 0`; acceptable for current performance headroom and subtle bloom/grain output.

---

## Full Verification Audit (`HEAD = 5649951`)

| Check | Result | Verified Details |
|---|---|---|
| **Rigging, Skinning & Baked Clip (`AC4`, `AC5`, `AC6`)** | **Pass** | Ran `node scripts/rig-fish.mjs --verify` (`jointCount: 15`, `totalTriangles: 7200`, `primitives: 3`, `clipName: 'Swim'`, `clipDuration: 1.4`, `channels: 15`) and `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb` (**`0` errors**). Confirmed `SkinnedMesh` + `AnimationMixer` (`LoopRepeat`, `frustumCulled = false`, smooth `swimWeight` taper onto plate) in `src/client/scene/coastalScene.ts`. |
| **Custom Shaders & GLSL ES 3.00 Safety (`AC12`, `AC14`, `AC15`)** | **Pass** | Scanned every GLSL math call (`pow`, `smoothstep`, `log`, `log2`, `sqrt`, `inversesqrt`, `asin`, `acos`, `normalize`, `mod`, `exp`, `exp2`) across `src/client/scene/`. All `smoothstep(edge0, edge1, x)` calls satisfy `edge0 < edge1`, `SUN_RAYS_FRAGMENT` uses `exp(-(offset * offset))`, `MIRROR_WATER_FRAGMENT` clamps `dot` to `[0, 1]`, `PARTICLE_FRAGMENT` clamps `max(1.0 - r2, 0.0)`, and `CoastalGradeShader` in `postProcessing.ts` is alpha-preserving and portable. |
| **Legacy Swim Shader & `ocean-surface.glb` Removal (`AC6`, `AC12`)** | **Pass** | Grep across `src/` and `dist/` confirmed `0` runtime references to `uSwimPhase`, `uSwimAmp`, `sea-bream-swim-v1`, `onBeforeCompile`, or `ocean-surface.glb` (`mirrorWater.ts:195` JSDoc comment and `dist/models/README.md` retirement note only). |
| **Technique-Only IP Provenance (`AC3`)** | **Pass** | Grep across `src/`, `public/`, and `dist/` confirmed `0` `peachweb.io` assets, shaders, code, or copy (`peachweb` appears solely in provenance negation notes in `public/models/README.md`). All assets are Meshy-derived or authored in-repo (`scripts/rig-fish.mjs`, `scripts/render-finale-backdrop.mjs`) with sources and licences logged in `public/models/README.md` and `docs/factory/WI-5/04-implementation.md`. |
| **Two-Layer Motion, Reverse Scroll & `DESIGN.md` Sync (`AC7`–`AC13`, `AC16`)** | **Pass** | Verified `fishRig` + `fishSpotLight`/`fishSpotTarget`, `MeshPhysicalMaterial` body/fin/eye separation + `#FFFFFF ↔ #8FD2EA` underwater tint shift, exact 1:1 parity between `STORY_KEYFRAMES`/`FINALE_KEYFRAMES` in `src/client/scene/scrollTimeline.ts` and the 9-beat Choreography Table in `DESIGN.md`, deterministic forward/reverse evaluation, non-hijacked native scroll, untilted camera projection order, `<= 3°` desktop mouse tilt (`0°` on touch/coarse/reduced motion), and `z-index: 4` opaque middle curtains (`#menu`, `#about`, `#reservations`). |
| **Disposal, Adaptive Resolution & 4-Gate Eligibility (`AC17`, `AC18`, `AC21`–`AC24`, Board Note)** | **Pass** | Verified 9-step `destroy()` in `src/client/scene/coastalScene.ts` (`abort`, `stopLoop`, observer/listener removal, `disposeUnattachedAssets` + `ImageBitmap.close()`, `mixer.stopAllAction()` + `mixer.uncacheRoot()`, `mirrorWater.dispose()`, `underwaterFinale.dispose()`, `postProcessing.dispose()`, deduplicated `Skeleton.dispose()`, `envRenderTarget`, `timer`, `renderer.dispose()`, `forceContextLoss()`). Verified 4-gate `evaluate3DEligibility()` (allowing 4-core phones per Board Note / `ADR-6`), mobile `1.5` / desktop `2.0` DPR caps stepping down `< 50 fps` to `0.75` floor, `< 30 fps` for `3 s` runtime fallback, and 3-target `IntersectionObserver` + `visibilitychange` pause/resume on a single `<canvas>`. |
| **AC19 Payload & Bundle Budgets (`AC19`, `AC20`)** | **Pass** | Measured directly on `public/` and freshly built `dist/`: `sea-bream-rigged.glb` = `213,428 B` raw / **`190,436 B` (`186.0 KB`) `gzip -9`** (`<= 300 KB`); `ceramic-plate.glb` = `214,568 B` raw / `198,058 B` (`193.4 KB`) `gzip -9`; combined runtime GLBs = **`388,494 B` (`379.4 KB`) `gzip -9`** (`<= 650 KB`); `finale-sea-backdrop.avif` = **`3,263 B`** / `.webp` = **`7,974 B`** (`<= 150 KB`); video = **`0 B`** (`<= 300 KB`); entry JS `dist/assets/index-BtDlfrGA.js` = `17.01 kB` (`6.13 kB` Vite gz / `6,180 B` `gzip -9`, **`0`** Three.js/decoder/Reflector/EffectComposer refs); deferred scene chunk `dist/assets/coastalScene-TfsAhZcJ.js` = `734.83 kB` (`188.70 kB` Vite gz / `186,678 B` `gzip -9`, **`+12.94 KB`** Vite gz above v2.0.0's `175.76 KB` baseline, **`<= +40 KB`**). |
| **UI, `DESIGN.md`, Modern Web Platform & Code Hygiene (`AC25`–`AC28`, DoD)** | **Pass** | `npm run lint:design` exited `0` (`0` errors, `0` warnings; `46` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `37` components); `DESIGN.md` names its 7 `inspo` references + technique-only `peachweb.io` note; CSS uses only tokenized values and `transform`/`opacity` animations; top-level landmarks (`<header>`, `<main>`, `<footer>`) remain intact with `.coastal-canvas-stage` `aria-hidden="true"` and `pointer-events: none`; `0` `console.*`, `debugger`, `@ts-ignore`, `@ts-expect-error`, `TODO`, or `FIXME` in `src/`; `npm ci --include=dev && npm run lint:design && npm test && npm run build` exited `0` (`5` test files, **`97/97`** tests passing, clean `tsc --noEmit && vite build`); docs (`README.md`, `public/models/README.md`, `CHANGELOG.md`) are up to date (version `2.0.0` preserved for Stage 7 Release per `AC30`). |

---

## Stage Tool & Skill Usage Log (Code Review — Alex)

- **Skills read**:
  - `.factory/skills/coding-standards/SKILL.md` — verified boundary validation, explicit error handling, zero dead code, and regression test coverage that fails prior to `8f3617b` and passes after.
  - `.factory/skills/definition-of-done/SKILL.md` — verified acceptance criteria (`AC1`–`AC28`), full `97/97` test pass, documentation/changelog updates, and clean branch commits.
  - `.factory/skills/design-md/SKILL.md` — verified `DESIGN.md` references, token discipline, and `npm run lint:design` (`0` errors, `0` warnings).
  - `.factory/skills/modern-web-guidance/SKILL.md` + `npx -y modern-web-guidance@latest search "scroll driven animations parallax"`, `search "reduced motion accessibility contrast"`, and `retrieve "motion,accessibility,color"` (read in full, `733` lines) — verified semantic landmarks, compositor-only CSS motion, reduced-motion static states, focus indicators, and WCAG 2.1 AA contrast.
  - **Environment gap (`AC1` / `AC2` transparency note)**: The seven `.factory/skills/threejs-*` directories and the `context7` MCP server are not mounted in this Code Review container. All equivalent Three.js r186/r187 guidance was loaded via the mounted `ui-skills` MCP server alongside upstream `context7` lookup logs recorded in `02-design.md` and `04-implementation.md`.
- **MCP tools called**:
  - `ui-skills:list_skills` (`query: "threejs"`) — returned the Three.js skill catalog (`27` entries).
  - `ui-skills:get_skill` (`×9`: `cloudai-x/threejs-shaders`, `cloudai-x/threejs-animation`, `cloudai-x/threejs-materials`, `cloudai-x/threejs-performance`, `cloudai-x/threejs-fundamentals`, `cloudai-x/threejs-loaders`, `cloudai-x/threejs-asset-pipeline`, `cloudai-x/threejs-lighting`, `cloudai-x/threejs-postprocessing`) — verified GLSL ES 3.00 `ShaderMaterial` rules (`#version 300 es`, tone mapping/colorspace chunks, `smoothstep`/`pow` safety), `SkinnedMesh` / `AnimationMixer` / `Skeleton.dispose()`, `MeshPhysicalMaterial` (`transmission` desktop-only), `PointLight`/`SpotLight` lighting, `EffectComposer` pass order & disposal, and render-loop performance.
- **Additional local verification**:
  - Inspected `git status`, `git log --oneline main..HEAD`, `git diff main...HEAD --stat`, `git diff 140dee7..HEAD --name-only`, `git show 8f3617b`, and `git show 5649951`.
  - Read `src/client/scene/mirrorWater.ts`, `src/client/scene/underwaterFinale.ts`, `src/client/scene/postProcessing.ts`, `src/client/scene/scrollTimeline.ts`, `src/client/scene/adaptiveResolution.ts`, `src/client/sceneEligibility.ts`, `src/client/scene/coastalScene.ts`, `src/render/page.ts`, `scripts/rig-fish.mjs`, `scripts/render-finale-backdrop.mjs`, `DESIGN.md`, `tests/design.test.ts`, `tests/scene.test.ts` (`lines 1400–1700`), `public/models/README.md`, `CHANGELOG.md`, and `docs/factory/WI-5/{01-requirements,02-design,04-implementation,05-review,06-qa-report}.md`.
  - Executed `npm ci --include=dev && npm run lint:design && npm test && npm run build`, `node scripts/rig-fish.mjs --verify`, `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb`, exact raw/`gzip -9` byte measurements, GLSL math scans, entry-bundle leak checks, and legacy/IP/hygiene greps across `src/`, `public/`, and `dist/`.
