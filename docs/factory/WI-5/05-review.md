# WI-5 Code Review: Cinematic Fish Motion — Rigged Swim, Scroll Choreography, Mirror Water & Underwater Finale

**Reviewer**: Alex (Tech Lead)  
**Branch**: `factory/wi-5-cinematic-fish-motion-rigged-swim-scroll` (vs `main`)  
**Review Round**: Rework Round 1 check (`HEAD` = `140dee7`; **`0` new commits since Round 3 review**)  
**Decision**: **Changes Requested** (Implementation has not yet applied Morgan's triaged GLSL ES 3.00 rework; **route to Stage 4 Implementation — Dana**)

---

## Summary

> [!IMPORTANT]
> **Routing notice for Morgan (Delivery Lead):** Stage 5 (Code Review — Alex) was re-invoked directly on `HEAD = 140dee7` (`WI-5 review: request changes for GLSL ES 3.00 pow/smoothstep undefined behavior after verifying QA rework`). `git log 140dee7..HEAD` is empty — **Stage 4 (Implementation — Dana) has not yet executed to apply your triaged GLSL ES 3.00 fix**. Because Code Review must not modify production code (`src/`, `tests/`), I am returning `changes_requested` so this rework can be routed to **Implementation (Dana)** to apply the 4 scoped items below and commit cleanly before returning to Code Review for diff verification and approval.

Verification against `HEAD` (`140dee7`) confirms that **all 4 items from Morgan's triage guidance remain unapplied**:
1. `src/client/scene/underwaterFinale.ts` still contains `pow((diag - center) / width, 2.0)` on line `184`, the four reversed `smoothstep(hi, lo, x)` calls on lines `158`, `189`, `190`, and `212`, and the unclamped `pow(1.0 - r2, 1.8)` on line `230`.
2. `src/client/scene/mirrorWater.ts` still contains `pow(1.0 - max(dot(viewDir, worldNormal), 0.0), 3.0)` on line `145` and the four reversed `smoothstep(hi, lo, x)` calls on lines `151`, `152`, `183`, and `184`.
3. `tests/scene.test.ts` (`23` tests, `96` total across the suite) does not yet contain the custom `ShaderMaterial` GLSL ES 3.00 regression test covering `createMirrorWater()` and `createUnderwaterFinale()`.
4. `docs/factory/WI-5/04-implementation.md` has not yet been updated with the GLSL rework and verification results.

Everything else on `factory/wi-5-cinematic-fish-motion-rigged-swim-scroll`—including the prior QA Round-2 fixes (`4617b60`, `b2784f1`), rigging (`15` joints, `1.4 s` seamless `Swim` clip, `0` validation errors), legacy GPU swim shader & `ocean-surface.glb` removal, deterministic reverse scroll, `AC21` disposal, `AC19` payload budgets (`186.0 KB` rigged fish `gzip -9`, `379.4 KB` combined GLBs `gzip -9`, `3.2 KB` AVIF / `7.8 KB` WebP backdrop, `0 B` video, `+12.92 KB` gz deferred JS), **Modern Web Guidance** compliance, `DESIGN.md` token/reference parity (`npm run lint:design`: `0` errors, `0` warnings), `npm test` (`96/96`), and `npm run build`—remains clean. Once Dana applies only the scoped GLSL ES 3.00 fix and regression test below (without touching layout, timeline, assets, or other modules), Code Review can verify the diff and approve.

---

## QA Rework Resolution Audit (`4617b60..b2784f1`, unchanged at `140dee7`)

| QA Defect | Status | Verified Fix & Coverage |
|---|---|---|
| **QA Defect 1 (`AC12`)** — Missing mobile hero mirror water reflection (`390×844`) | **Resolved** *(pending GLSL `smoothstep` fix below for real Metal / mobile GLES GPUs)* | `getHeroWaterPlacement(false)` -> `{ y: -0.1, z: 0.9 }`, `PlaneGeometry(14, 10)` + `waterZ` in `src/client/scene/mirrorWater.ts`, mobile hero `fishPosMobile.y` `0.20 → 0.14`, mobile `.hero::after` `50%`, `DESIGN.md` table synced, and geometric ray-plane reflection regression test in `tests/scene.test.ts` (`lines 1427–1475`). |
| **QA Defect 2 (`AC14`, `AC26`)** — Unscrimmed 3D fish behind mobile `#catch`, mobile `<footer>`, and desktop `#visit` heading | **Resolved** | `.catch-copy::before` (`--color-primary-frosted`), lowered mobile dive `fishPosMobile.y` (`0.04 → -0.14 → -0.26`), `<div class="footer-grid finale-surface">` in `src/render/page.ts` (`--color-finale-card-surface`), extended `.coastal-finale-band::before` (`28%→48%`) and `.site-footer.coastal-finale-band::before` (`55%→100%`), and open-water `FINALE_KEYFRAMES` corridors synced in `src/client/scene/scrollTimeline.ts` and `DESIGN.md`. |

---

## Findings (Ordered by Severity)

### Blocking Findings

#### 1. Blocking — High: GLSL ES 3.00 undefined behavior (`pow()` on negative/unclamped base and reversed `smoothstep(edge0 > edge1)`) still unfixed in `underwaterFinale.ts` and `mirrorWater.ts` (`AC12`, `AC14`, `AC15`)

- **Files & Lines** *(re-verified directly against `HEAD = 140dee7`)*:
  - `src/client/scene/underwaterFinale.ts`:
    - `line 158` (`SHIMMER_FRAGMENT`): `float edgeX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);`
    - `line 184` (`SUN_RAYS_FRAGMENT`): `float beam = exp(-pow((diag - center) / width, 2.0));`
    - `line 189` (`SUN_RAYS_FRAGMENT`): `float verticalFade = smoothstep(0.06, 0.45, vUv.y) * smoothstep(1.0, 0.68, vUv.y * 0.95);`
    - `line 190` (`SUN_RAYS_FRAGMENT`): `float horizFade = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);`
    - `line 212` (`PARTICLE_VERTEX`): `float edgeFade = smoothstep(-2.0, -1.3, pos.y) * smoothstep(2.0, 1.3, pos.y);`
    - `line 230` (`PARTICLE_FRAGMENT`): `float soft = pow(1.0 - r2, 1.8);`
  - `src/client/scene/mirrorWater.ts`:
    - `line 145` (`MIRROR_WATER_FRAGMENT`): `float fresnel = pow(1.0 - max(dot(viewDir, worldNormal), 0.0), 3.0);`
    - `line 151` (`MIRROR_WATER_FRAGMENT`): `float edgeX = smoothstep(0.0, 0.22, vPlaneUv.x) * smoothstep(1.0, 0.78, vPlaneUv.x);`
    - `line 152` (`MIRROR_WATER_FRAGMENT`): `float edgeY = smoothstep(0.0, 0.24, vPlaneUv.y) * smoothstep(1.0, 0.55, vPlaneUv.y);`
    - `line 183` (`UNDERWATER_CEILING_FRAGMENT`): `float edgeX = smoothstep(0.0, 0.25, vPlaneUv.x) * smoothstep(1.0, 0.75, vPlaneUv.x);`
    - `line 184` (`UNDERWATER_CEILING_FRAGMENT`): `float edgeY = smoothstep(0.0, 0.28, vPlaneUv.y) * smoothstep(1.0, 0.72, vPlaneUv.y);`
  - `tests/scene.test.ts`: missing shader-source regression test for `createMirrorWater()` and `createUnderwaterFinale()`.
  - `docs/factory/WI-5/04-implementation.md`: missing post-fix verification record.
- **Problem**:
  1. Per Khronos GLSL ES 3.00 §8.2, `pow(x, y)` is **undefined when `x < 0`**. In `SUN_RAYS_FRAGMENT` (`underwaterFinale.ts:184`), `(diag - center) / width` is strictly negative for at least one beam across ~80% of pixels; GPUs lowering `pow(x, y)` to `exp2(y * log2(x))` (Apple Metal on iOS/macOS, Adreno/Mali mobile GLES) produce `NaN`, spreading black corruption squares across desktop `HalfFloatType` `UnrealBloomPass` mip chains (`AC14`, `AC15`). Similarly, `mirrorWater.ts:145` does not clamp the upper bound of `dot(viewDir, worldNormal)` to `1.0`, risking a `-epsilon` base into `pow(..., 3.0)`, and `underwaterFinale.ts:230` (`pow(1.0 - r2, 1.8)`) should defensively clamp `max(1.0 - r2, 0.0)`.
  2. Per Khronos GLSL ES 3.00 §8.3 (and Apple Metal Shading Language §6.10), `smoothstep(edge0, edge1, x)` is **undefined when `edge0 >= edge1`**. All eight reversed calls (`edge0 > edge1`) across `mirrorWater.ts` (`lines 151, 152, 183, 184`) and `underwaterFinale.ts` (`lines 158, 189, 190, 212`) risk broken/invisible hero mirror water (`AC12`) and finale layers (`AC14`) on real iOS/macOS/Android GPUs even though Linux software SwiftShader tolerates them.
  3. No other GLSL `pow`, `smoothstep`, `log`, `sqrt`, `inversesqrt`, `asin`, `acos`, or `normalize` undefined behavior exists elsewhere in `src/client/scene/` (`CoastalGradeShader` in `src/client/scene/postProcessing.ts` is clean).
- **Requested Change (for Implementation — Dana; apply ONLY these 4 scoped items per Morgan's triage guidance and do not touch layout, timeline, assets, or other modules)**:
  1. **`src/client/scene/underwaterFinale.ts`**:
     - Line `184`: replace `float beam = exp(-pow((diag - center) / width, 2.0));` with:
       ```glsl
       float offset = (diag - center) / width;
       float beam = exp(-(offset * offset));
       ```
     - Line `158`: replace `smoothstep(1.0, 0.84, vUv.x)` with `(1.0 - smoothstep(0.84, 1.0, vUv.x))`.
     - Line `189`: replace `smoothstep(1.0, 0.68, vUv.y * 0.95)` with `(1.0 - smoothstep(0.68, 1.0, vUv.y * 0.95))`.
     - Line `190`: replace `smoothstep(1.0, 0.85, vUv.x)` with `(1.0 - smoothstep(0.85, 1.0, vUv.x))`.
     - Line `212`: replace `smoothstep(2.0, 1.3, pos.y)` with `(1.0 - smoothstep(1.3, 2.0, pos.y))`.
     - Line `230`: defensively clamp `float soft = pow(max(1.0 - r2, 0.0), 1.8);`.
  2. **`src/client/scene/mirrorWater.ts`**:
     - Line `145`: change `max(dot(viewDir, worldNormal), 0.0)` to `clamp(dot(viewDir, worldNormal), 0.0, 1.0)`.
     - Line `151`: replace `smoothstep(1.0, 0.78, vPlaneUv.x)` with `(1.0 - smoothstep(0.78, 1.0, vPlaneUv.x))`.
     - Line `152`: replace `smoothstep(1.0, 0.55, vPlaneUv.y)` with `(1.0 - smoothstep(0.55, 1.0, vPlaneUv.y))`.
     - Line `183`: replace `smoothstep(1.0, 0.75, vPlaneUv.x)` with `(1.0 - smoothstep(0.75, 1.0, vPlaneUv.x))`.
     - Line `184`: replace `smoothstep(1.0, 0.72, vPlaneUv.y)` with `(1.0 - smoothstep(0.72, 1.0, vPlaneUv.y))`.
  3. **`tests/scene.test.ts`**:
     - Add a shader-source regression test inspecting all custom `ShaderMaterial`s from `createMirrorWater()` and `createUnderwaterFinale()` (`reflector`, `ceilingMesh`, `edgeMasks`, `shimmerMesh`, `sunRaysMesh`, `particles`), verifying every numeric `smoothstep(a, b, ...)` has `a < b` and no `pow(..., 2.0)` on a signed expression remains.
  4. **Verification & Documentation**:
     - Run `npm run lint:design && npm test && npm run build`, update `docs/factory/WI-5/04-implementation.md` with the verification results, and commit cleanly before routing back to Code Review.

---

### Non-blocking Findings *(deferred — do not touch in this scoped GLSL rework)*

1. **Non-blocking — Low (`src/client/scene/coastalScene.ts:365–367, 950`)**: `getHeroWaterPlacement(isWide)` allocates a fresh `{ y, z }` object literal on each call inside `animate()`; pre-allocated `readonly` constants would keep `animate()` strictly zero-allocation.
2. **Non-blocking — Low (`src/client/scene/mirrorWater.ts:242–259`, `src/client/scene/scrollTimeline.ts:162, 181`)**: `ceilingMesh` uses `side: BackSide` at `y = waterY - 0.02` (`-0.38` desktop, `-0.12` mobile) while `cameraPos.y` dips only to `-0.05` (`t = 0.42`), so the optional dive ceiling is back-face culled (`AC12` marks it optional).
3. **Non-blocking — Low (`src/client/scene/coastalScene.ts:1193–1197`)**: `trackRejectAbort` calls `internalAbort?.abort()` on first asset rejection rather than `abortLoad()`, allowing a sibling `GLTFLoader` XHR to settle before `disposeUnattachedAssets()` immediately disposes it with zero leaks.
4. **Non-blocking — Low (`src/client/scene/postProcessing.ts:107`)**: `HalfFloatType` off-screen target uses `samples: 0`; acceptable for current performance headroom.

---

## Full Verification Audit (`HEAD = 140dee7`)

| Check | Result | Verified Details |
|---|---|---|
| **Rigging, Skinning & Baked Clip (`AC4`, `AC5`)** | **Pass** | Re-ran `node scripts/rig-fish.mjs --verify` (`jointCount: 15`, `totalTriangles: 7200`, `primitives: 3`, `clipName: 'Swim'`, `clipDuration: 1.4`, `channels: 15`) and `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb` (**`0` errors**). |
| **Custom Shaders & GLSL ES 3.00 Safety (`AC12`, `AC14`, `AC15`)** | **Fail (Blocking #1 — unapplied)** | Re-scanned all GLSL math calls across `src/client/scene/`: `underwaterFinale.ts` (`lines 158, 184, 189, 190, 212, 230`) and `mirrorWater.ts` (`lines 145, 151, 152, 183, 184`) are unchanged from Round 3 (`140dee7`). `postProcessing.ts` (`CoastalGradeShader`) is clean. |
| **Legacy Swim Shader & `ocean-surface.glb` Removal (`AC6`, `AC12`)** | **Pass** | Grep across `src/` confirmed `0` runtime references to `uSwimPhase`, `uSwimAmp`, `sea-bream-swim-v1`, or `ocean-surface.glb` (`mirrorWater.ts:195` JSDoc comment only). |
| **Technique-Only IP Provenance (`AC3`)** | **Pass** | Grep across `src/` and `public/` confirmed `0` `peachweb.io` assets, shaders, code, or copy (`peachweb` appears solely in provenance negation notes in `public/models/README.md`). |
| **AC19 Payload & JS Budgets** | **Pass** | Re-measured on `public/` and freshly built `dist/`: `sea-bream-rigged.glb` = `213,428 B` raw / **`190,436 B` (`186.0 KB`) `gzip -9`** (`<= 300 KB`); `ceramic-plate.glb` = `214,568 B` raw / `198,058 B` (`193.4 KB`) `gzip -9`; combined runtime GLBs = **`388,494 B` (`379.4 KB`) `gzip -9`** (`<= 650 KB`); `finale-sea-backdrop.avif` = **`3,263 B`** / `.webp` = **`7,974 B`** (`<= 150 KB`); video = **`0 B`** (`<= 300 KB`); entry JS `dist/assets/index-BPgrgHts.js` = `17.01 kB` (`6.13 kB` Vite gz / `6,182 B` `gzip -9`); deferred scene chunk `dist/assets/coastalScene-Dly92lbW.js` = `734.72 kB` (`188.68 kB` Vite gz / `186,659 B` `gzip -9`, **`+12.92 KB`** above v2.0.0's `175.76 KB` baseline, **`<= +40 KB`**). |
| **Disposal, Reverse Scroll, Adaptive Resolution & `DESIGN.md` (`AC7`–`AC18`, `AC21`, `AC22`)** | **Pass** | Codebase unchanged since Round 3 audit (`140dee7`): `npm run lint:design` exited `0` (`0` errors, `0` warnings; `46` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `37` components). |
| **Modern Web Platform & Code Hygiene (`AC20`, `AC25`–`AC28`, DoD)** | **Pass** | Re-verified via **Modern Web Guidance** (`motion`, `accessibility`, `color`), `0` `console.*`, `debugger`, `@ts-ignore`, `@ts-expect-error`, `TODO`/`FIXME` in `src/`, and `npm ci --include=dev && npm run lint:design && npm test && npm run build` exiting `0` (`5` files, `96/96` tests passing, clean `tsc --noEmit && vite build`). |

---

## Stage Tool & Skill Usage Log (Code Review — Alex)

- **Skills read**:
  - `.factory/skills/coding-standards/SKILL.md` — verified boundary validation, explicit error handling, and requirement for a regression test covering the GLSL ES 3.00 bug fix.
  - `.factory/skills/definition-of-done/SKILL.md` — verified acceptance criteria (`AC1`–`AC28`), full test suite (`96/96`), build cleanliness, and clean commit discipline.
  - `.factory/skills/design-md/SKILL.md` — verified `npm run lint:design` (`0` errors, `0` warnings) and token discipline.
  - `.factory/skills/modern-web-guidance/SKILL.md` + `npx -y modern-web-guidance@latest search "scroll driven animations parallax"`, `search "reduced motion accessibility contrast"`, and `retrieve "motion,accessibility,color"` (read in full, `733` lines) — verified semantic landmarks, compositor-only motion, reduced-motion compliance, focus management, and WCAG 2.1 AA contrast.
  - **Environment gap (`AC1` / `AC2` transparency note)**: The seven `.factory/skills/threejs-*` directories and the `context7` MCP server are not mounted in this Code Review container. All relevant Three.js r186/r187 guidance was loaded via the mounted `ui-skills` MCP server alongside upstream `context7` logs recorded in `02-design.md` and `04-implementation.md`.
- **MCP tools called**:
  - `ui-skills:list_skills` (`query: "threejs"`) — listed `27` Three.js skills in the UI Skills registry.
  - `ui-skills:get_skill` (`×9`: `cloudai-x/threejs-shaders`, `cloudai-x/threejs-animation`, `cloudai-x/threejs-materials`, `cloudai-x/threejs-performance`, `cloudai-x/threejs-fundamentals`, `cloudai-x/threejs-loaders`, `cloudai-x/threejs-asset-pipeline`, `cloudai-x/threejs-lighting`, `cloudai-x/threejs-postprocessing`) — re-verified GLSL ES 3.00 `ShaderMaterial` rules (`#version 300 es`, tone mapping/colorspace chunks, Fresnel/smoothstep/pow portability), skinning/disposal, materials, lighting, and post-processing.
- **Additional local verification**:
  - Inspected `git status`, `git branch -a`, `git log --oneline main..HEAD`, `git show 140dee7 --stat`, and `git diff main...HEAD --stat` — confirmed `0` commits after `140dee7`.
  - Read `src/client/scene/underwaterFinale.ts` (`lines 140–250`), `src/client/scene/mirrorWater.ts` (`lines 120–210`), `src/client/scene/postProcessing.ts`, `tests/scene.test.ts` (`lines 1400–1520`), `docs/factory/WI-5/01-requirements.md`, `04-implementation.md`, `05-review.md`, and `06-qa-report.md`.
  - Executed `npm ci --include=dev && npm run lint:design && npm test && npm run build`, `node scripts/rig-fish.mjs --verify`, `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb`, GLSL math call scan across `src/client/scene/`, `wc -c` / `gzip -9` payload measurements, and legacy/IP/hygiene greps across `src/` and `public/`.
