# WI-5 Code Review: Cinematic Fish Motion — Rigged Swim, Scroll Choreography, Mirror Water & Underwater Finale

**Reviewer**: Alex (Tech Lead)  
**Branch**: `factory/wi-5-cinematic-fish-motion-rigged-swim-scroll` (vs `main`)  
**Review Round**: Round 1 (`3c66f0f..d878d47`)  
**Decision**: **Changes Requested**

---

## Summary

The WI-5 implementation delivers a strong structural foundation for Salt & Tide v2.1.0: `scripts/rig-fish.mjs` deterministically rigs our Meshy `sea-bream.glb` into `public/models/sea-bream-rigged.glb` (`15` joints: `12` spine bones `Spine_00`..`Spine_11` + `3` fin flutter bones, `7,200` triangles partitioned across `SeaBreamBody`/`SeaBreamFins`/`SeaBreamEyes`, baked seamless `1.4 s` `Swim` clip, `0` errors in `@gltf-transform/cli validate`), completely removes the legacy WI-4 GPU swim shader and runtime `ocean-surface.glb` fetches, introduces planar `Reflector` mirror water, an authored pelagic underwater finale, desktop-only alpha-preserving `EffectComposer` post-processing, and adaptive resolution with the board-mandated 4-gate eligibility plus `30 fps / 3 s` safety net. Every AC19 payload budget passes with wide margin (`190,474 B` / `186.0 KB` rigged fish gz `<= 300 KB`; `388,531 B` / `379.4 KB` combined GLBs gz `<= 650 KB`; `3.2 KB` AVIF / `7.8 KB` WebP backdrop `<= 150 KB`; `0 B` video `<= 300 KB`; `+12.19 KB` deferred scene JS gz `<= +40 KB`), `DESIGN.md` lints cleanly (`0` errors, `0` warnings; all 7 Inspo references + technique-only `peachweb.io` note documented with zero copied assets/copy), `npm test` (`5` files, `92/92`) and `npm run build` pass, and all v2.0.0 nav/drawer/menu/reservations/SEO/data files remain untouched.

However, detailed review against Three.js r187 internals, `DESIGN.md` governance, and the WI-5 acceptance criteria identified **5 blocking defects** that must be fixed before approval:

1. Stale mouse-tilted `camera.rotation` (and approximated `camera.position.z`) leaks into `updateProjectionBounds()` (`projectStageCenterToWorld`), causing desktop mouse movement to shift the stoneware plate and plated fish by up to `0.34` world units instead of tilting the camera over a stationary plate (`AC8`, `AC9`, `AC13`).
2. `evaluateKeyframesInto()` double-applies `plateTargetBlend` to `plateX` (and attenuates `plateY + 0.26` at `p = 0.68`), causing the arc-to-plate fish coordinates to diverge from `DESIGN.md`'s choreography table (`AC7`, `AC8`).
3. Partial load failures, post-load aborts, and mid-setup errors can leak already-resolved GLTF scenes/skeletons or `ImageBitmap`-backed finale backdrop textures (`AC21`, `AC24`).
4. `underwaterFinale.ts` hardcodes `#b6e8f0` bypassing `--color-sea-caustic`, while `tokens.causticStrength` and `tokens.cameraFinaleZ` are parsed into `SceneTokens` and never consumed (`DESIGN.md` token rule, `AC7`).
5. `onPointerMove` does not filter `event.pointerType === 'touch'`, allowing touch input on hybrid touch/fine-pointer devices to tilt the camera (`AC13`).

Six low/medium non-blocking polish items (finale overscan at `768×1024` under `±3°` tilt, premultiplied grain scaling, low-FPS delta clamp on the `3 s` safety net, a duplicate `#menu` CSS block, a `928 B` raw-size doc typo, and the undocumented `?sceneSafetyNet=off` flag) are also documented below.

---

## Findings (Ordered by Severity)

### Blocking Findings

#### 1. Blocking — High: Stale mouse-tilted camera & approximated `camera.position.z` used in DOM-to-world plate projection (`AC8`, `AC9`, `AC13`)
- **File**: `src/client/scene/coastalScene.ts` (lines `900–944`)
- **Problem**:
  - At the end of frame $N$, lines `939–943` apply bounded mouse tilt directly to `camera.rotation` (`camera.rotation.x += currentTiltX; camera.rotation.y += currentTiltY;`).
  - On frame $N+1$ in `domain === 'story'`, line `901` sets `camera.position.set(0, tokens.cameraY, MathUtils.lerp(tokens.cameraHeroZ, tokens.cameraCatchZ, currentStoryP))` **without resetting `camera.rotation` via `camera.lookAt(...)`**, and line `902` immediately runs `updateProjectionBounds()` (`projectStageCenterToWorld` → `_scratchNdc.unproject(camera)`).
  - Verified directly against `three@0.187.0` `PerspectiveCamera`: at Catch of the Day (`p = 1.0`, `1280×800`), a `3°` yaw / `2.25°` pitch mouse tilt shifts `_scratchPlatePos` from `(1.2660, 0, 0)` to `(0.9903, 0.1964, 0)` — a **`0.3385` world-unit (`~27%` of `plateX`) drift**. Because `plateGroup` and the plated `fishRig` both target `_scratchPlatePos`, moving the mouse on desktop physically drags the ceramic plate and plated fish through world space with a 1-frame lag (cancelling out 3D parallax and shifting light/shadow alignment) instead of smoothly tilting the camera around a stationary dish.
  - In addition, `MathUtils.lerp(tokens.cameraHeroZ, tokens.cameraCatchZ, currentStoryP)` disagrees with the keyframed `_pose.cameraZ` / `_pose.cameraY` / `_pose.lookAtY` during the dive and plate approach (e.g., at `p = 0.78`, `lerp` gives `5.264` vs `_pose.cameraZ = 5.10`; at `p = 0.88`, `5.144` vs `5.00`), and returning to `'story'` from `'finale'` projects frame 1 with the finale camera rotation still active.
- **Requested change**:
  - Evaluate the active keyframed camera pose (`cameraX`, `cameraY`, `cameraZ`, `lookAtY`) first (e.g., add a lightweight zero-allocation `evaluateStoryCamera(progress, out)` helper in `src/client/scene/scrollTimeline.ts`, or evaluate the timeline camera fields before projection).
  - Set the **untilted** base camera transform (`camera.position.set(_pose.cameraX, _pose.cameraY, _pose.cameraZ); camera.lookAt(0, _pose.lookAtY, 0); camera.updateMatrixWorld();`) **before** calling `updateProjectionBounds()`.
  - Then evaluate `fishRig` from the accurate `_scratchPlatePos`, and **only afterwards** apply `currentTiltX` / `currentTiltY` to `camera.rotation` and call `camera.updateMatrixWorld()`.
  - Add a regression test in `tests/scene.test.ts` that moves the pointer (`pointermove`) while resting at Catch of the Day (`p = 1.0`) and asserts that `plateGroup.position` and `fishRig.position` remain unchanged in world space across frames while `camera.rotation` tilts within `<= 3°`.

#### 2. Blocking — High: `plateTargetBlend` is applied twice to `plateX` (and scales `plateY + 0.26` at `p = 0.68`), diverging from `DESIGN.md`'s choreography table (`AC7`, `AC8`)
- **File**: `src/client/scene/scrollTimeline.ts` (lines `398–414`)
- **Problem**:
  - Lines `398–403` compute:
    ```ts
    const baseAx = a.plateTargetBlend > 0
      ? MathUtils.lerp(posA.x, plateX * (a.t >= 0.85 ? 1 : a.plateTargetBlend), a.plateTargetBlend)
      : posA.x;
    ```
  - At `t = 0.68`, `STORY_KEYFRAMES` defines `posA = { x: 0, y: 0, z: 0.45 }`, `plateTargetBlend = 0.7`, `plateTargetOffsetY = 0.26`, matching `DESIGN.md:431` (`+0.42 → plateX * 0.7, -0.34 → plateY + 0.26, 0.78 → 0.45`).
  - Because `plateX` is multiplied by `a.plateTargetBlend` inside `lerp(0, plateX * 0.7, 0.7)`, the evaluator actually produces **`plateX * 0.49`** (off by `30%`, ~`0.27` world units at desktop `plateX = 1.27`), and `baseAy` produces `0.7 * (plateY + 0.26)` instead of `plateY + 0.26`. At `t = 0.55` (`posA.x = 0.42`, `plateTargetBlend = 0.35`), `lerp(0.42, plateX * 0.35, 0.35)` similarly under-targets `plateX` (`0.273 + plateX * 0.1225`).
- **Requested change**:
  - Remove the duplicate multiplication in `src/client/scene/scrollTimeline.ts:398–403` (`MathUtils.lerp(posA.x, plateX, a.plateTargetBlend)` directly yields `plateX * 0.7` at `t = 0.68` where `posA.x = 0`, and smoothly interpolates from `0.42` toward `plateX` at `t = 0.55`).
  - Fix the `Y` target blending at `t = 0.68` (e.g., separate `plateBlendX` / `plateBlendY` or set `plateBlendY = 1.0` at `t = 0.68` so `p = 0.68` evaluates to exact `plateY + 0.26` per `DESIGN.md:431` while `p = 0.55` blends smoothly from `-0.34` toward `plateY + 0.22`).
  - Add explicit unit assertions in `tests/scene.test.ts` verifying `pose.fishX` (`platePos.x * 0.7`) and `pose.fishY` (`platePos.y + 0.26`) at `p = 0.68` (and deterministic reverse equality).

#### 3. Blocking — Medium: Incomplete resource / `ImageBitmap` disposal on partial load failure, post-load abort, and mid-setup error (`AC21`, `AC24`)
- **File**: `src/client/scene/coastalScene.ts` (lines `1107–1236`)
- **Problem**:
  - In `Promise.all([fishGltf, plateGltf, backdropTexture])` (`1108–1115`), if one asset rejects after another already resolved (for example, `backdropTexture` succeeds and allocates an `ImageBitmap`, while a `.glb` 404s), the `catch` block calls `destroy()` without closing/disposing the already-resolved `ImageBitmap`/texture or GLTF scene.
  - On post-load abort (`1123–1129`), line `1126` calls `backdropTexture.dispose()` without closing `(backdropTexture.image as { close?: () => void })?.close?.()`, leaking the decoded `ImageBitmap`.
  - Inside the setup `try` block (`1131–1236`), if any step throws before `fishRig.add` (`1162`), `plateGroup.add` (`1184`), or `underwaterFinale = createUnderwaterFinale({ backdropTexture })` (`1197`), those not-yet-attached assets are not yet reachable from `scene` or `underwaterFinale`, so `destroy()` inside `catch` never disposes them or their `Skeleton`s / `ImageBitmap`.
- **Requested change**:
  - Use `Promise.allSettled` (or track pending ownership in `let unattachedFishScene`, `let unattachedPlateScene`, `let unattachedBackdropTexture` and null each out as ownership transfers to `scene` / `underwaterFinale`), and add a shared `disposeTextureWithImage(tex)` + `disposeSubtreeWithSkeletons(root)` helper invoked by `destroy()` so **every** resolved asset is deterministically disposed and closed across partial load failures, aborts, and mid-setup exceptions.
  - Add a regression test in `tests/scene.test.ts` verifying that when a GLB load fails after `loadFinaleBackdropTexture` resolves (and when post-load abort fires), both `ImageBitmap.close()` and texture/geometry/material disposal run cleanly with zero uncaught rejections.

#### 4. Blocking — Medium: Hardcoded `#b6e8f0` color bypasses `DESIGN.md` tokens, and `tokens.causticStrength` / `tokens.cameraFinaleZ` are unused (`DESIGN.md` rule, `AC7`)
- **Files**:
  - `src/client/scene/underwaterFinale.ts` (line `305`)
  - `src/client/scene/mirrorWater.ts` (lines `19–26, 170–187, 240–251`)
  - `src/client/scene/coastalScene.ts` (lines `89, 108, 281, 324, 1187–1207`)
  - `src/client/scene/scrollTimeline.ts` (lines `247–302, 475–492`)
- **Problem**:
  - `underwaterFinale.ts:305` hardcodes `uColor: { value: new Color('#b6e8f0') }` instead of consuming `DESIGN.md`'s `colors.sea-caustic` token (`tokens.seaCaustic`), violating the `DESIGN.md` token-only rule.
  - `coastalScene.ts` parses `--motion-scene-caustic-strength` (`tokens.causticStrength`) and `--motion-scene-camera-finale-z` (`tokens.cameraFinaleZ`) into `SceneTokens`, but never passes either token to `createMirrorWater` or `evaluateFinaleTimeline` (leaving `0.14 + 0.34 * caustic` hardcoded in `mirrorWater.ts:182` and `5.8` hardcoded in `FINALE_KEYFRAMES`).
- **Requested change**:
  - Add `raysColor: string` to `UnderwaterFinaleOptions` in `src/client/scene/underwaterFinale.ts`, pass `raysColor: tokens.seaCaustic` from `coastalScene.ts:1197`, and replace `new Color('#b6e8f0')` with `new Color(options.raysColor)`.
  - Add `causticStrength: number` to `MirrorWaterOptions` in `src/client/scene/mirrorWater.ts`, pass `causticStrength: tokens.causticStrength` from `coastalScene.ts:1187`, and drive `uCausticStrength` in `UNDERWATER_CEILING_FRAGMENT`.
  - Wire `tokens.cameraHeroZ`, `tokens.cameraCatchZ`, and `tokens.cameraFinaleZ` into the timeline camera Z evaluation (or derive base camera Z offsets from those tokens) so changing the `DESIGN.md` / `tokens.css` camera tokens has real runtime effect, with zero unused fields in `SceneTokens`.

#### 5. Blocking — Medium: `onPointerMove` does not ignore touch input on hybrid fine-pointer/touchscreen devices (`AC13`)
- **File**: `src/client/scene/coastalScene.ts` (lines `802–807`)
- **Problem**:
  - `AC13` requires: *"on touch / coarse-pointer devices (`pointer: coarse` or touch input) and whenever `prefers-reduced-motion: reduce` is active, camera mouse tilt is disabled (`0°` offset)."*
  - Currently `coastalScene.ts:621–622` checks `matchMedia('(pointer: fine)').matches` once at mount, and `onPointerMove` updates `pointerNormX`/`pointerNormY` unconditionally. On hybrid devices (touchscreen laptops, Surface devices, or tablets with trackpads where primary `pointer` is `fine`), touching the screen fires `pointermove` with `event.pointerType === 'touch'` and tilts the camera.
- **Requested change**:
  - In `src/client/scene/coastalScene.ts:802–807`, guard `if (event.pointerType === 'touch') { pointerNormX = 0; pointerNormY = 0; return; }` (leaving `event.pointerType === 'mouse'`, `'pen'`, or `undefined` from synthetic `MouseEvent` unaffected).
  - Add a unit test in `tests/scene.test.ts` dispatching a `pointermove` event with `pointerType: 'touch'` on a fine-pointer desktop viewport and asserting camera tilt stays `0°`.

---

### Non-blocking Findings

#### 6. Non-blocking — Medium: Finale backdrop `OVERSCAN = 1.18` is slightly narrower than the `±3°` tilted horizontal frustum on narrow fine-pointer viewports (`768×1024`)
- **File**: `src/client/scene/underwaterFinale.ts` (lines `47, 379–411`)
- **Problem**: With `fov = 38°` at `768×1024` (`aspect = 0.75`), horizontal half-FOV is `14.48°`. Under `±3°` desktop mouse yaw tilt, the edge ray spans `tan(17.48°) / tan(14.48°) = 1.2195×` of the untilted frustum width (`> 1.18×`). (`1280×800` needs `1.128×`, and mobile `375`/`390` has `0°` tilt, so those three viewports are covered.)
- **Requested change**: Raise `OVERSCAN` to `1.26` (or compute `Math.max(1.18, Math.tan(halfHFov + maxTiltRad) / Math.tan(halfHFov) + 0.04)`) so backdrop edges remain strictly outside the frustum at every aspect ratio under maximum tilt.

#### 7. Non-blocking — Low: Premultiplied-alpha grain scaling and MSAA on `EffectComposer`
- **File**: `src/client/scene/postProcessing.ts` (lines `72–73, 107`)
- **Problem**: `CoastalGradeShader` adds `grain * uFilmGrainIntensity * grainMask` without multiplying by `baseAlpha` (`grainMask` reaches `1.0` at `baseAlpha = 0.25`), which can push linear RGB slightly above alpha on low-alpha feathered water pixels over the premultiplied hero canvas. Also, `new WebGLRenderTarget(safeW, safeH, { type: HalfFloatType })` leaves `samples: 0`, disabling MSAA on desktop (`antialias: true` on `WebGLRenderer` does not apply to off-screen composer targets).
- **Requested change**: Scale film grain by `baseAlpha` (`grain * uFilmGrainIntensity * grainMask * baseAlpha`), and optionally test `samples: 4` on WebGL2 desktop if frame-rate headroom allows.

#### 8. Non-blocking — Low: `delta` clamped to `0.1 s` before `adaptiveResolution.recordFrame(delta)` stretches the `3000 ms` safety-net window on sub-10 fps GPUs
- **File**: `src/client/scene/coastalScene.ts` (lines `858–862`)
- **Problem**: `const delta = Math.min(timer.getDelta(), 0.1)` is passed into `adaptiveResolution.recordFrame(delta)`. At `5 fps` (`rawDelta = 0.2 s`), the controller counts `0.1 s` per frame instead of `0.2 s`, doubling wall-clock time to `~6 s` before triggering the `30 fps / 3 s` safety net.
- **Requested change**: Capture `const rawDelta = timer.getDelta();` and pass `Math.min(rawDelta, 1.0)` to `adaptiveResolution.recordFrame(...)` while keeping `const delta = Math.min(rawDelta, 0.1)` for `mixer.update` and `MathUtils.damp`.

#### 9. Non-blocking — Low: Duplicate misaligned `#menu` rule block inside `@media (min-width: 48rem)`
- **File**: `src/styles/main.css` (lines `1370–1379`)
- **Problem**: Lines `1370–1374` duplicate the `#menu { position: relative; z-index: 4; background: var(--color-surface); }` rule already declared at lines `511–515`, with broken indentation on both `#menu` and `.menu-grid`.
- **Requested change**: Delete lines `1370–1374` and restore 2-space indentation on `.menu-grid`.

#### 10. Non-blocking — Low: Minor raw file-size discrepancy in documentation for `sea-bream-rigged.glb`
- **Files**: `public/models/README.md` (lines `21, 56, 58`), `docs/factory/WI-5/04-implementation.md` (line `47`)
- **Problem**: Both documents record `sea-bream-rigged.glb` as `214,356 B` on disk (`428,924 B` combined raw), whereas the committed file measures **`213,428 B`** (`427,996 B` combined raw). Gzipped figures (`190,474 B` / `186.0 KB` rigged fish; `388,531 B` / `379.4 KB` combined) match to the exact byte.
- **Requested change**: Update `214,356 B` → `213,428 B` and `428,924 B` → `427,996 B` in `public/models/README.md` and `docs/factory/WI-5/04-implementation.md`.

#### 11. Non-blocking — Low: Undocumented `?sceneSafetyNet=off` query parameter in production code
- **File**: `src/client/scene/coastalScene.ts` (lines `999–1000`)
- **Problem**: `new URLSearchParams(win.location?.search ?? '').get('sceneSafetyNet') === 'off'` disables the `30 fps / 3 s` runtime safety net via URL query parameter. While `/` defaults to active (`false`) and no access control is bypassed, the flag is neither documented in `README.md` nor exercised by tests.
- **Requested change**: Either document `?sceneSafetyNet=off` briefly in `README.md` as a QA software-rasterizer diagnostic flag (with a unit test verifying the safety net stays active by default on `/`), or remove it once QA confirms how SwiftShader capture will run.

---

## Verification Audit

| Check | Result | Verified Details |
|---|---|---|
| **Rigging, Skinning & Baked Clip (`AC4`, `AC5`)** | **Pass** | Ran `node scripts/rig-fish.mjs --verify`, `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb`, `npx @gltf-transform/cli inspect`, and direct Three.js `GLTFLoader` + `AnimationMixer` verification: `15` joints (`12` spine `Spine_00`..`Spine_11` + `3` fin flutter bones), `7,200` triangles (`5,912` body / `1,202` fins / `86` eyes), normalized `JOINTS_0`/`WEIGHTS_0`, valid quantized `inverseBindMatrices`, exact skinned `Box3` bounds (`[0.114, 0.200, 0.449]` -> normalized `[0.254, 0.445, 1.000]`), seamless `1.4 s` `Swim` clip (`43` keys × `15` channels, `0.90°` head to `10.27°` tail local joint sweep, bind pose restores cleanly at `weight = 0`), `EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp`, **`0` validation errors**. |
| **Legacy Swim Shader & `ocean-surface.glb` Removal (`AC6`, `AC12`)** | **Pass** | Grep across `src/` and `dist/` confirmed `0` matches for `uSwimPhase`, `uSwimAmp`, `sea-bream-swim-v1`, and `0` runtime references to `ocean-surface.glb`. |
| **Technique-Only IP Provenance (`AC3`)** | **Pass** | Grep across `src/`, `public/`, and `dist/` confirmed `0` `peachweb.io` assets, shaders, code, or copy (`peachweb` appears only in provenance negation notes in `public/models/README.md`). `finale-sea-backdrop.{avif,webp}` is generated 100% in-repo by `scripts/render-finale-backdrop.mjs`. |
| **AC19 Payload & JS Budgets** | **Pass** | Independently measured on `dist/`: `sea-bream-rigged.glb` = `213,428 B` raw / **`190,474 B` (`186.0 KB`) gz** (`<= 300 KB`); `ceramic-plate.glb` = `214,568 B` raw / `198,057 B` (`193.4 KB`) gz; combined runtime GLBs = **`388,531 B` (`379.4 KB`) gz** (`<= 650 KB`); `finale-sea-backdrop.avif` = **`3,263 B`** / `.webp` = **`7,974 B`** (`<= 150 KB`); video = **`0 B`** (`<= 300 KB`); `dist/assets/index-uR_jontN.js` = `17.01 kB` (`6.14 kB` / `6,188 B` gz, **`0` sync Three.js/decoder/Reflector/EffectComposer refs**); `dist/assets/coastalScene-CVSkj8f5.js` = `732.33 kB` (**`187.95 kB` Vite gz / `186,618 B` `gzip -c`**, i.e. **`+12.19 KB` gz** above v2.0.0's `175.76 KB` baseline, well within **`<= +40 KB`**). `package.json` `dependencies` remains strictly `three` only (version stays `2.0.0` until Stage 7 Release per `AC30`). |
| **Disposal Contract (`AC21`)** | **Partial (Blocking #3)** | Normal `destroy()` cleanly executes `mixer.stopAllAction()`, `mixer.uncacheRoot(mixer.getRoot())`, deduplicated `Skeleton.dispose()`, `mirrorWater.dispose()` (`reflector.dispose()`, procedural `normalMap0`/`normalMap1`, geometries/materials), `underwaterFinale.dispose()` (`ImageBitmap.close()`, texture, shaders, particles), `postProcessing.dispose()` (all passes + `composer.dispose()`), `disposeObjectSubtree(scene)`, `envRenderTarget.dispose()`, `timer.dispose()`, `renderer.dispose()`, `renderer.forceContextLoss()`, and removes all listeners/observers/`<canvas>`. Partial load failure, post-load abort, and mid-setup error paths still have unattached-asset leaks (Finding #3). |
| **Reverse Scroll, Timeline & Mouse Tilt (`AC7`, `AC8`, `AC9`, `AC13`)** | **Partial (Blocking #1, #2, #5)** | Pure keyframe evaluation is deterministic in forward and reverse scroll without hijacking native scroll; however, stale tilted camera projection (`Finding #1`), double-applied `plateTargetBlend` (`Finding #2`), and missing `event.pointerType === 'touch'` guard (`Finding #5`) require fixes. |
| **`DESIGN.md` Lint, Tokens & References (`AC7`, `AC26`)** | **Partial (Blocking #4)** | `npm run lint:design` exited `0` (`0` errors, `0` warnings; `46` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `37` components). All 7 Inspo references + technique-only `peachweb.io` note are properly cited with zero copied brand assets/copy. Finale scrim/card contrast meets WCAG 2.1 AA (`>= 4.5:1` across normal and muted ink, `9.1:1` Soft Coral focus rings). One hardcoded `#b6e8f0` in `underwaterFinale.ts` and two unused `SceneTokens` (`causticStrength`, `cameraFinaleZ`) are flagged in Finding #4. |
| **Modern Web Platform & v2.0.0 Preservation (`AC20`, `AC25`–`AC27`)** | **Pass** | Audited against **Modern Web Guidance** (`motion`, `performance`, `accessibility`): semantic `<header>`/`<main>`/`<footer>` landmarks intact, non-tabbable `aria-hidden="true"` `.coastal-canvas-stage` sibling with `pointer-events: none`, CSS stacking order verified (fixed `z: 1` canvas cleanly interleaves behind `z: 2` scrims, `z: 3` content, and `z: 4` opaque `#menu`/`#about`/`#reservations` curtains), `IMG.hero-image` keeps `fetchpriority="high"` + `var(--border-thin)` top inset + non-`opacity: 0` `@keyframes hero-enter`, compositor-only transitions/keyframes, and zero diff on `nav.ts`, `reveal.ts`, `reservation.ts`, `motion.ts`, `services/`, `data/`, `seo.ts`, `escape.ts`, and `main.ts`. |
| **Tests, Build & Code Hygiene (`AC28`, DoD)** | **Pass** | `npm ci --include=dev && npm run lint:design && npm test && npm run build` exited `0` (`5` files, `92/92` tests passing, clean `tsc --noEmit && vite build`). `0` `console.*`, `debugger`, `@ts-ignore`, `@ts-expect-error`, `TODO`/`FIXME`, or secrets in `src/`. |

---

## Stage Tool & Skill Usage Log (Code Review — Alex)

- **Skills read**:
  - `.factory/skills/coding-standards/SKILL.md` — audited boundary validation, error handling, dead/duplicate code, and minimal runtime dependencies.
  - `.factory/skills/definition-of-done/SKILL.md` — audited acceptance criteria coverage, tests, build, documentation accuracy, and branch hygiene.
  - `.factory/skills/design-md/SKILL.md` — audited `DESIGN.md` references, token adherence (catching hardcoded `#b6e8f0` and unused tokens), WCAG AA contrast, and `npm run lint:design` (`0` errors, `0` warnings).
  - `.factory/skills/modern-web-guidance/SKILL.md` + `npx -y modern-web-guidance@latest search "scroll driven animations parallax"`, `search "web performance reduced motion accessibility"`, and `retrieve "motion,performance,accessibility"` (read in full) — verified semantic landmarks, decorative `aria-hidden` non-tabbable canvas, compositor-only animations under `prefers-reduced-motion`, LCP image priority, and WCAG AA focus/contrast rules.
  - **Environment gap (`AC1` / `AC2` transparency note)**: The seven `.factory/skills/threejs-*` directories and the `context7` MCP server were **not mounted** in this Code Review (`Alex`) stage container (matching WI-4 Code Review and WI-5 Planning). To verify every Three.js and `@gltf-transform` detail rigorously rather than guessing, we retrieved and read all seven matching Three.js r186/r187 skills via the mounted `ui-skills` MCP server (below) and directly inspected the installed `three@0.187.0` addon/core sources (`Reflector.js`, `EffectComposer.js`, `RenderPass.js`, `UnrealBloomPass.js`, `ShaderPass.js`, `OutputPass.js`, `OutputShader.js`, `LuminosityHighPassShader.js`, and `renderTransmissionPass`) alongside the `context7` records in `docs/factory/WI-5/02-design.md` and `04-implementation.md`.
- **MCP tools called**:
  - `ui-skills:list_skills` (`query: "threejs"` and full catalog) — located all Three.js r186/r187 skills in the registry (`27` Three.js entries).
  - `ui-skills:get_skill` (`×9`: `cloudai-x/threejs-fundamentals`, `cloudai-x/threejs-animation`, `cloudai-x/threejs-loaders`, `cloudai-x/threejs-asset-pipeline`, `cloudai-x/threejs-materials`, `cloudai-x/threejs-lighting`, `cloudai-x/threejs-performance`, `cloudai-x/threejs-shaders`, `cloudai-x/threejs-postprocessing`) — cross-checked skinning, `AnimationMixer` (`stopAllAction` + `uncacheRoot`), `Skeleton.dispose()`, `Timer`, `MeshPhysicalMaterial` (`transmission` / `DoubleSide` / `iridescence` / `clearcoat`), `SpotLight.target` parenting, keeping finale `PointLight`s in-scene at `intensity = 0`, `ShaderMaterial` GLSL ES 3.00 includes (`#include <tonemapping_fragment>` / `#include <colorspace_fragment>`), `EffectComposer` pass ordering/sizing/disposal, and `@gltf-transform` `quantize`/`meshopt` pipelines.
- **Additional local verification**:
  - Executed `npm ci --include=dev`, `npm run lint:design`, `npm test`, and `npm run build`.
  - Executed `node scripts/rig-fish.mjs --verify`, `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb`, `npx @gltf-transform/cli inspect public/models/sea-bream-rigged.glb`, exact `wc -c` / `gzip -c` payload measurements, `src/` / `dist/` legacy-shader and IP provenance greps, and read-only Node probes against `three@0.187.0` verifying `GLTFLoader` skinned bounds, `AnimationMixer` weight-0 bind restoration, and `PerspectiveCamera` mouse-tilt projection drift (`0.3385` world units).
