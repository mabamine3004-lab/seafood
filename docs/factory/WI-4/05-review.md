# WI-4 Code Review: Immersive 3D Redesign — Real 3D Fish from Sea to Plate

**Reviewer**: Alex (Tech Lead)  
**Branch**: `factory/wi-4-immersive-3d-redesign-real-3d-fish-from-` (vs `main`)  
**Review Round**: Rework Round 2 (re-review of commits `81b8a16` and `03f2c80` addressing QA Defect `QA-1` / `AC14`, plus full-branch integrity check against `main`)  
**Decision**: **Approved**

---

## Summary

Commit `81b8a16` (documented in `03f2c80`) cleanly resolves blocking QA defect **QA-1 (`AC14`)** without regressing any Round 1 3D correctness fix, design token, accessibility guarantee, or test suite:

- **LCP image eligibility & visible first-paint hero (`src/styles/main.css`, `DESIGN.md`)**: `.hero-image` now applies `inset-block-start: var(--border-thin);` and `block-size: calc(100% - var(--border-thin));` (`1px` inset over `#071724`, visually masked behind `.site-header` `94%` and `.hero::before` `88%` top gradients) so its painted bounding rect stays strictly below 100% of the viewport area across mobile and desktop—avoiding Chromium's full-viewport background-image LCP exclusion without introducing hard-coded magic numbers or layout shift. `@keyframes hero-enter` removes `opacity: 0` / `opacity: 1` and animates strictly compositor-only `transform`, keeping `#main-content`, `.hero-tagline`, and `.hero-actions` visible from first paint.
- **Deterministic post-`load` + post-settlement 3D gating (`src/client/motion.ts`, `src/client/sceneEligibility.ts`)**: `settleHeroEntrance()` now dispatches `coastal:hero-settled` on `#home`, and `scheduleDeferredSceneLoad()` removes `requestIdleCallback` entirely so Three.js and the Meshy GLBs load only after **both** `window` `load` (`doc.readyState === 'complete'`) and hero entrance settlement complete (yielding one committed paint cycle via `requestAnimationFrame` + `setTimeout(..., 0)`), after a `1500ms` post-load fallback timeout if `animationend` does not fire, or immediately on the visitor's first passive `scroll` event. Listener attachment, idempotency, cancellation, and cleanup paths have no leaks or race conditions.
- **Full-branch verification**: Independently re-verified `meshy` asset provenance (`list_tasks` + `get_task` on `check_rigging`), `@gltf-transform/cli validate` (`0` errors on all 3 GLBs), gzipped 3D payload budgets (`166,785 B` / `162.9 KB` fish `<= 300 KB`; `398,004 B` / `388.7 KB` combined `<= 600 KB`), `DESIGN.md` lint (`0` errors, `0` warnings; 4 Inspo references named without copying), **Modern Web Guidance** compliance (`optimize-image-priority`, `performance`, `motion`, `accessibility`), Vite chunk splitting (`dist/assets/index-D611gIRI.js` `17.11 kB` / `6.16 kB` gzip with `0` Three.js/decoder references), `npm test` (`5` files, `83/83` passing including new QA-1 regression assertions), and `npm run build`.

---

## Findings (Ordered by Severity)

**No blocking findings.** Defect `QA-1` (`AC14`) and all earlier Round 1 findings are verified resolved.

### Non-blocking Findings

1. **Non-blocking — Low: Minor documentation / JSDoc wording drift on deferred load trigger**
   - **Files**:
     - `README.md` (line 63)
     - `CHANGELOG.md` (line 13)
     - `src/client/sceneEligibility.ts` (lines 270–271, `initCoastalScene` JSDoc)
   - **Problem**: `DESIGN.md` (line 356) and `scheduleDeferredSceneLoad` JSDoc (`src/client/sceneEligibility.ts:119–121`) were updated to reflect the new `window` `load` + hero settlement (with `1500ms` post-load fallback) or first-scroll gate, whereas `README.md:63` (`"until browser idle (1500ms timeout) or first scroll"`), `CHANGELOG.md:13` (`"idle/scroll deferred dynamic loading"`), and `initCoastalScene`'s JSDoc (`"until the page is idle or the visitor starts scrolling"`) still use the earlier "browser idle" wording.
   - **Requested change**: Update those three descriptions (e.g., during Stage 7 Release when finalizing `CHANGELOG.md` and release docs, or in a follow-up touch-up) so they match `DESIGN.md:356` and `scheduleDeferredSceneLoad`.

2. **Non-blocking — Low: Redundant `requestIdleCallback` cleanup lines in older tests**
   - **File**: `tests/scene.test.ts` (lines 613, 645, 1002)
   - **Problem**: Three tests still call `Reflect.deleteProperty(window, 'requestIdleCallback')`, which is now a harmless no-op since `requestIdleCallback` was removed from `scheduleDeferredSceneLoad`. (Line 484's `idleSpy` assertion and `afterEach` restoration remain useful regression checks.)
   - **Requested change**: Optionally drop those three redundant lines if `tests/scene.test.ts` is touched again.

---

## Rework Round 2 (`QA-1` / `AC14`) & Round 1 Resolution Audit

| # | Source / Severity | Finding | Resolution Verified |
|---|---|---|---|
| QA-1 | **QA Blocking (`AC14`)** | Cold-load mobile LCP measured `4,112–6,162 ms` (`P.hero-tagline` instead of `IMG.hero-image`) because `.hero-image` covered 100% of the viewport, `@keyframes hero-enter` started at `opacity: 0`, and `requestIdleCallback` triggered `coastalScene` before initial hero LCP settled | **Resolved** (`src/styles/main.css:340–349, 900–908`; `src/client/motion.ts:114–122`; `src/client/sceneEligibility.ts:123–257, 351–359`; `DESIGN.md:356`; `tests/design.test.ts:66–73`; `tests/motion.test.ts:287–293`; `tests/scene.test.ts:479–582`). `.hero-image` uses `var(--border-thin)` top inset (`block-size: calc(100% - var(--border-thin))`), `@keyframes hero-enter` animates `transform` only, `settleHeroEntrance()` dispatches `coastal:hero-settled`, and `scheduleDeferredSceneLoad()` gates on `load` + settlement (+ 1 paint frame `rAF` + `setTimeout 0`), `1500ms` post-load fallback, or first `scroll` with zero `requestIdleCallback` usage and full cleanup on `cancel()`. |
| R1-1 | **Round 1 Blocking — Critical** | Ocean shader `uPatchMinXZ` / `uPatchSizeXZ` used scaled `Box3().setFromObject` instead of quantized geometry-local bounds (`AC10`) | **Remains resolved** (`src/client/scene/coastalScene.ts:427–431, 965–985`; `tests/scene.test.ts:863–971`). Unchanged in Round 2. |
| R1-2 | **Round 1 Blocking — High** | Fish swim shader `uMinZ` / `uSpanZ` / `uSwimAmp` used post-normalization bounds instead of quantized geometry-local bounds (`AC10`) | **Remains resolved** (`src/client/scene/coastalScene.ts:716–718, 910–930`; `tests/scene.test.ts:863–920`). Unchanged in Round 2. |
| R1-3 | **Round 1 Blocking — High** | Ocean fragment shader mixed view/world spaces and injected linear Fresnel/caustics after tone-mapping/sRGB chunks (`AC8`, `AC10`) | **Remains resolved** (`src/client/scene/coastalScene.ts:452–466`; `tests/scene.test.ts:921–969`). Unchanged in Round 2. |
| R1-4 | **Round 1 Blocking — High** | `mixer.uncacheRoot(fishGroup)` passed wrong root (`AC16`) | **Remains resolved** (`src/client/scene/coastalScene.ts:781–786`; `tests/scene.test.ts:694–697`). Unchanged in Round 2. |
| R1-5..7 | **Round 1 Non-blocking** | `rgba()` CSS color parsing, `tokens.arcPeak`, partial-init & `envRenderTarget` disposal, mid-load abort, mobile hero framing & compact typography | **Remain resolved** (`src/client/scene/coastalScene.ts`, `src/client/sceneEligibility.ts`, `src/styles/main.css`, `tests/scene.test.ts:973–1025`). |

### Handoff Note for Stage 6 QA Re-verification

- Re-run the cold-load mobile (`390×844`, `dpr: 2`, `ignoreCache: true`) Chrome DevTools performance trace on the rebuilt production bundle (`dist/`) to independently verify `IMG.hero-image` is selected as the LCP element with **LCP < 1,000 ms**, **CLS = 0.00**, deferred `coastalScene-*.js` and `.glb` requests beginning after `load` + hero settlement, no visible `1px` top-edge seam across `375`/`390`/`768`/`1280` px, and unchanged Lighthouse Mobile `100` scores for Accessibility, Best Practices, and SEO.

---

## Verification Audit

| Check | Result | Details |
|---|---|---|
| **Meshy Provenance (`AC6`)** | **Pass** | Independently verified all 6 preview/refine tasks (`01a264c0-330f-753f-a4a6-232d5017ea01`, `01a264c2-74db-744b-a465-7491b732213f`, `01a264c0-3e44-72d2-902b-415131d25d11`, `01a264c2-7d92-73c1-9bc4-45306309c339`, `01a264c0-4795-7137-8426-b82083707021`, `01a264c2-46e1-727b-9e49-04ef6850770f`) via `meshy:list_tasks` and `check_rigging` (`01a264c3-8196-72a9-9176-27abcd38c88c` -> `riggable: false`, `unsupported_body_type`) via `meshy:get_task`. Prompts match `public/models/README.md` and `04-implementation.md`. |
| **3D Payload & Validation (`AC7`)** | **Pass** | `npx -y @gltf-transform/cli validate <file> --ignore ACCESSOR_WEIGHTS_NON_NORMALIZED` reported `No errors found` on all 3 GLBs. Gzipped sizes verified on `dist/models/`: `sea-bream.glb` = `166,785 B` (`162.9 KB` `<= 300 KB`), `ceramic-plate.glb` = `198,057 B` (`193.4 KB`), `ocean-surface.glb` = `33,162 B` (`32.4 KB`), combined = `398,004 B` (`388.7 KB` `<= 600 KB`). |
| **Deferred Loading & LCP Fix (`AC14`)** | **Pass** | Verified `scheduleDeferredSceneLoad()` gating (`load` + hero settlement -> `rAF` + `setTimeout 0`; `1500ms` post-load fallback; first `scroll`; zero `requestIdleCallback`), minified CSS rules (`.hero-image{position:absolute;inset:0;inset-block-start:var(--border-thin);...;block-size:calc(100% - var(--border-thin))}`, `@keyframes hero-enter{0%{transform:...}to{transform:none}}`, `--border-thin:1px`, `--motion-scene-idle-timeout:1.5s`), and built HTML (`<img class="hero-image" ... fetchpriority="high" decoding="async" />` without `loading="lazy"`). |
| **Dependencies & Bundle Split (`AC8`, `AC14`)** | **Pass** | `package.json` adds only `three` (`^0.187.0`) and `@types/three` (`^0.187.0`), keeping version `1.1.0` until Stage 7 Release (`AC25`). `dist/assets/index-D611gIRI.js` (`17.11 kB` / `6.16 kB` gzip) contains `0` references to `WebGLRenderer`, `GLTFLoader`, or `MeshoptDecoder`; `dist/assets/coastalScene-BK8T5N0U.js` (`686.11 kB` / `175.76 kB` gzip) loads exclusively via dynamic `import()`. |
| **`DESIGN.md` & References (`AC3`, `AC4`)** | **Pass** | `npm run lint:design` exited `0` (`0` errors, `0` warnings; `39` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `28` components). Four Inspo references (`Mirazur`, `Atomix`, `Belmond`, `Flos`) named with zero copied branding/images/copy; prose synced to Rework Round 2. |
| **Modern Web Platform (`AC5`, `AC14`, `AC21`)** | **Pass** | Audited against **Modern Web Guidance**: LCP `<img>` declared in static HTML with `fetchpriority="high"` and explicit dimensions; below-fold `<picture>` uses AVIF + WebP with `loading="lazy"` (no `fetchpriority="low"`); `<canvas class="coastal-canvas" aria-hidden="true">` has `pointer-events: none` and no `tabindex`; all CSS motion uses compositor-only `transform`/`opacity` inside `@media (prefers-reduced-motion: no-preference)`; `0` WI-2 SVG remnants across `src/` and `dist/`. |
| **Three.js Runtime & Lifecycle (`AC8`, `AC15`, `AC16`)** | **Pass** | Verified `src/client/scene/coastalScene.ts` unchanged since Round 1 approval: `ACESFilmicToneMapping`, `SRGBColorSpace`, `PCFShadowMap`, `dpr <= 2`, `compileAsync`, `Timer`, `LoadingManager.abort()` + `AbortSignal`, single `1024×1024` shadow map, `PMREMGenerator`/`RoomEnvironment`/`envRenderTarget` disposal, `AnimationMixer.uncacheRoot(mixer.getRoot())`, off-screen/`document.hidden` loop pause & single resume, and `webglcontextlost` recovery. |
| **Tests, Build & Hygiene (`AC23`, DoD)** | **Pass** | `npm ci --include=dev && npm run lint:design && npm test && npm run build` exited `0` (`5` files, `83/83` tests passed). Zero `console.*`, `debugger`, `@ts-ignore`, `@ts-expect-error`, `TODO`/`FIXME`, or secrets in `src/`; untouched `nav.ts`, `reveal.ts`, `reservation.ts`, `services/`, and `data/`. |

---

## Stage Tool & Skill Usage Log (Code Review — Alex)

- **Skills read**:
  - `.factory/skills/coding-standards/SKILL.md` — verified boundary validation, explicit error handling, zero dead code, minimal dependencies, and regression test coverage for QA-1.
  - `.factory/skills/definition-of-done/SKILL.md` — verified acceptance criteria, full test suite, build, documentation, and branch hygiene.
  - `.factory/skills/design-md/SKILL.md` — verified `DESIGN.md` references, token usage (`--border-thin`, `--motion-scene-idle-timeout`), prose alignment, and `npm run lint:design` (`0` errors, `0` warnings).
  - `.factory/skills/modern-web-guidance/SKILL.md` + `npx -y modern-web-guidance@latest search "optimize image LCP priority"`, `search "hero entrance animation performance"`, and `retrieve "optimize-image-priority,performance,motion,accessibility"` (read in full) — verified static-HTML LCP `<img>` prioritization, below-fold AVIF/WebP lazy loading, dynamic code splitting, compositor-only animations under `prefers-reduced-motion`, and decorative `aria-hidden` `<canvas>` accessibility.
  - **Environment gap (`AC1` / `AC2` transparency note)**: The seven `.factory/skills/threejs-*` skill files (`threejs-fundamentals`, `threejs-animation`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-materials`, `threejs-lighting`, `threejs-performance`) and the `context7` MCP server were **not mounted** in this Code Review (`Alex`) stage worktree (matching Review Round 1). `src/client/scene/coastalScene.ts` was untouched in Rework Round 2 and was verified against `three@0.187.0` directly in Round 1 and cross-checked against the `threejs-*` / `context7` records in `docs/factory/WI-4/02-design.md`, `03-plan.md`, and `04-implementation.md`.
- **MCP tools called**:
  - `meshy:list_tasks` (`page: 1, page_size: 20`) — confirmed all 6 WI-4 preview/refine tasks (`SUCCEEDED`) and exact prompts matching `public/models/README.md` and `04-implementation.md`.
  - `meshy:get_task` (`01a264c3-8196-72a9-9176-27abcd38c88c`) — confirmed `rig-check` returned `riggable: false`, `animation_type: "other"`, `animatable: false`, reason `unsupported_body_type`.
- **Additional local verification**:
  - Executed `npm ci --include=dev && npm run lint:design && npm test && npm run build` (`83/83` tests, `0` design errors/warnings, clean build).
  - Executed `npx -y @gltf-transform/cli validate` and `gzip -c | wc -c` on all 3 GLBs, and audited minified CSS/JS/HTML output in `dist/`.
