# Release Notes: WI-5 — Cinematic Fish Motion (Rigged Swim, Scroll Choreography, Mirror Water & Underwater Finale)

- **Work item:** WI-5 (high priority)
- **Branch:** `factory/wi-5-cinematic-fish-motion-rigged-swim-scroll` (base `main`, merged `main` — already up to date)
- **Version:** `2.1.0` (minor release from `2.0.0`)
- **Status:** Ready for board approval → merge into `main`
- **Artifacts:** [01-requirements.md](01-requirements.md) · [02-design.md](02-design.md) · [03-plan.md](03-plan.md) · [04-implementation.md](04-implementation.md) · [05-review.md](05-review.md) · [06-qa-report.md](06-qa-report.md)

WI-5 upgrades the v2.0.0 3D European sea bream from a single-mesh vertex wave shader to a **15-joint skeletal rig with a baked looping swim clip**, adds a **two-layer `fishRig` keyframed scroll choreography** across the whole page, replaces the static Meshy ocean mesh at runtime with **planar mirror hero water**, introduces a **pelagic underwater finale** behind Visit us and the footer, and adds **adaptive resolution scaling** with a runtime performance safety net—while keeping initial cold mobile LCP well under `1,000 ms`, `CLS = 0.00`, and Lighthouse Accessibility/Best Practices/SEO at `100`.

---

## Release Summary & Verified Metrics

### Build, Lint & Test Verification (on `v2.1.0`)

| Check | Command | Observed Result |
|---|---|---|
| Design system lint | `npm run lint:design` | Exit `0` — `0` errors, `0` warnings (`46` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `37` components) |
| Automated test suite | `npm test` | Exit `0` — **5 files, 97/97 tests passed** (`tests/design.test.ts` 11, `tests/motion.test.ts` 7, `tests/render.test.ts` 19, `tests/interaction.test.ts` 36, `tests/scene.test.ts` 24) |
| Production build | `npm run build` (`tsc --noEmit && vite build`) | Exit `0` (`1.77s`) |
| Rigged GLB verification | `node scripts/rig-fish.mjs --verify` | Exit `0` — `jointCount: 15`, `totalTriangles: 7200`, `primitives: 3`, `clipName: 'Swim'`, `clipDuration: 1.4`, `channels: 15` |
| glTF validation | `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb` | Exit `0` — **`0` errors** (`3` non-blocking `MESH_PRIMITIVE_GENERATED_TANGENT_SPACE` warnings) |
| Legacy swim shader scan | `grep -rnE "uSwimPhase\|uSwimAmp\|sea-bream-swim-v1\|onBeforeCompile" src/` & `dist/` | `0` matches in `src/`; `0` `uSwimPhase`/`uSwimAmp`/`sea-bream-swim-v1` matches in `dist/` |
| Retired ocean GLB scan | `grep -rn "ocean-surface\.glb" src/` | `0` runtime fetches (comment in `src/client/scene/mirrorWater.ts` only) |
| Entry-bundle 3D isolation | `grep -rnE "WebGLRenderer\|GLTFLoader\|MeshoptDecoder\|Reflector\|EffectComposer" dist/assets/index-*.js` | `0` matches |
| Source hygiene scan | `grep -rnE "console\.(log\|debug\|warn\|error)\|debugger\|@ts-ignore\|@ts-expect-error\|TODO\|FIXME" src/` | `0` matches |
| Technique-only IP scan | `grep -rn "peachweb" src/ public/ dist/` | `0` assets/code/copy (`public/models/README.md` and `dist/models/README.md` provenance negation notes only) |

### Bundle & 3D Payload Sizes (`dist/` & `public/`)

| Asset | Uncompressed | Gzipped | Budget / Role |
|---|---:|---:|---|
| `dist/index.html` | `26.77 kB` | `5.92 kB` (Vite) | Static semantic HTML + SEO/JSON-LD |
| `dist/assets/index-DB6gJ96X.css` | `29.94 kB` | `5.95 kB` (Vite) | Coastal editorial tokens, curtains & finale scrims |
| `dist/assets/index-BtDlfrGA.js` | `17.01 kB` | `6.13 kB` (Vite) / `6,180 B` (`gzip -9`) | Critical JS entry (zero Three.js/Reflector/EffectComposer/MeshoptDecoder refs) |
| `dist/assets/coastalScene-TfsAhZcJ.js` | `734.83 kB` | `188.70 kB` (Vite) / `186,678 B` (`gzip -9`) | Deferred dynamic `import()` 3D scene chunk (`+12.94 KB` Vite gz vs v2.0.0 `175.76 KB`, budget `<= +40 KB`) |
| `public/models/sea-bream-rigged.glb` | `213,428 B` | `190,436 B` (`186.0 KB` `gzip -9`) / `190,474 B` (`gzip`) | Rigged sea bream (`<= 300 KB` gz budget) |
| `public/models/ceramic-plate.glb` | `214,568 B` | `198,058 B` (`193.4 KB` `gzip -9`) / `198,057 B` (`gzip`) | Catch of the Day garnished stoneware plate |
| **Combined runtime GLBs** | **`427,996 B`** | **`388,494 B` (`379.4 KB` `gzip -9`)** | **`<= 650 KB` gz budget** |
| `public/images/finale-sea-backdrop.avif` / `.webp` | `3,263 B` / `7,974 B` | — | Self-rendered `1600×1000` pelagic finale backdrop (`<= 150 KB` budget) |
| Looping finale video layers | `0 B` | — | Replaced by analytic GLSL shimmer + sun-ray shaders (`<= 300 KB` budget) |
| `public/images/plated-catch-fallback.avif` / `.webp` | `24 KB` / `33 KB` | — | Same-scene `1200×900` static plated-fish fallback |

### Browser Performance & Accessibility Metrics (Verified in QA — [06-qa-report.md](06-qa-report.md))

- **Cold-load Mobile LCP (`390×844`, `deviceScaleFactor: 2`, cache disabled)**: **`491 ms`** on `IMG.hero-image` (target `< 1,000 ms`).
- **CLS**: **`0.00`** across cold mobile load, scroll choreography, and runtime safety-net fallback.
- **Lighthouse Mobile (`390×844`, navigation preset)**: **Accessibility `100` · Best Practices `100` · SEO `100`**.
- **On-screen vs. off-screen render cadence (`?sceneSafetyNet=off` in headless Chromium)**:
  - Desktop (`1280×800`): `64` WebGL clears/s at `#catch` plate (`EffectComposer`) and `24` clears/s at `#visit`/`<footer>` finale; **`0` WebGL clears/s** while occluded behind `#about`.
  - Mobile (`390×844`): `32` WebGL clears/s at `#catch` plate and `34` clears/s at `#visit`/`<footer>` finale; **`0` WebGL clears/s** while occluded behind `#about`.
- **Runtime safety net (`ADR-6`)**: On default `/` under sustained `< 30 fps` software WebGL rendering (`3 s` window at `0.75` scale floor), the scene transitions cleanly to static fallback (`data-scene-state="fallback"`, `.coastal-canvas-stage` `display: none`, `CLS = 0.00`).
- **Console & network errors**: `0` console errors and `0` failed network requests (`20/20` HTTP `200` on active desktop; `10/10` HTTP `200` on `prefers-reduced-motion: reduce`; `0` requests for `ocean-surface.glb` or unrigged `sea-bream.glb`).

---

## Asset Provenance & Licence Inventory (`AC3`, `AC5`, `AC30`)

Zero models, textures, HDRs, videos, shaders, code, or text from `peachweb.io` are included anywhere in this release. Full generation prompts, pipeline flags, and validation logs are recorded in [public/models/README.md](../../../public/models/README.md) and [04-implementation.md](04-implementation.md).

| Asset | Source & Provenance | Licence / Ownership | Technical Details & Size |
|---|---|---|---|
| `public/models/sea-bream-rigged.glb` | Derived deterministically from our Meshy-refined `sea-bream.glb` via `scripts/rig-fish.mjs` (`npm run rig:fish`, `@gltf-transform` + `meshoptimizer`). Meshy `check_rigging` (`01a264c3-8196-72a9-9176-27abcd38c88c`) returned `unsupported_body_type` and was not retried. | Project-owned (derived from Meshy tasks `01a264c0-330f-753f-a4a6-232d5017ea01` / `01a264c2-74db-744b-a465-7491b732213f`) | `15` joints (`Spine_00`..`Spine_11` + `Fin_Pectoral_L`, `Fin_Pectoral_R`, `Fin_Dorsal`); `7,200` triangles across `SeaBreamBody` (`5,912`), `SeaBreamFins` (`1,202`), `SeaBreamEyes` (`86`); `1.4 s` looping `Swim` clip (`43` keyframes, `30 fps`, `15` channels); `768×768` WebP PBR textures; `213,428 B` raw / `190,436 B` (`186.0 KB`) `gzip -9` |
| `public/models/sea-bream.glb` | Meshy (`meshy-7.1` preview `01a264c0-330f-753f-a4a6-232d5017ea01`, `meshy-7` refine `01a264c2-74db-744b-a465-7491b732213f`); build-time input only in v2.1.0 (not fetched at runtime) | Project-owned Meshy output | `7,200` triangles (`5,280` vertices); `10,565,412 B` raw → `176,012 B` optimised (`166,785 B` `gzip`) |
| `public/models/ceramic-plate.glb` | Meshy (`meshy-7.1` preview `01a264c0-3e44-72d2-902b-415131d25d11`, `meshy-7` refine `01a264c2-7d92-73c1-9bc4-45306309c339`) | Project-owned Meshy output | `7,548` triangles (`11,251` vertices); `768×768` WebP PBR textures; `214,568 B` raw / `198,058 B` (`193.4 KB`) `gzip -9` |
| `public/models/ocean-surface.glb` | Meshy (`01a264c0-4795-7137-8426-b82083707021` / `01a264c2-46e1-727b-9e49-04ef6850770f`) | Project-owned Meshy output (retired from runtime fetches per ADR-3; kept only as v2.0.0 archive) | `0 B` runtime transfer (`33,162 B` saved vs v2.0.0) |
| `public/images/finale-sea-backdrop.avif` & `.webp` | Authored 100% in-repo by `scripts/render-finale-backdrop.mjs` (`npm run render:finale-backdrop`) using `DESIGN.md` palette tokens and `sharp` | Project-owned (MIT / repository licence) | `1600×1000` pelagic gradient; `3,263 B` (`.avif`), `7,974 B` (`.webp`) |
| `public/images/plated-catch-fallback.avif` & `.webp` | Same-scene render from our v2.0.0 3D scene | Project-owned (MIT / repository licence) | `1200×900`; `24 KB` (`.avif`), `33 KB` (`.webp`) |

---

## What Changed for Users

- **Lifelike skeletal swimming**: Replaced the v2.0.0 single-wave vertex shader (`uSwimPhase`, `uSwimAmp`, `sea-bream-swim-v1`, `onBeforeCompile`) with `AnimationMixer` driving a 15-bone rigged European sea bream (`sea-bream-rigged.glb`: 12 spine joints + 3 fin flutter joints, `1.4 s` seamless `Swim` loop), keeping independent spine, tail-fork, and pectoral/dorsal fin motion.
- **Two-layer full-page scroll choreography (`src/client/scene/scrollTimeline.ts`)**: `fishRig` carries the swimming fish through a gentle hero entrance scale-in, horizontal drift over hero water, a restrained `-34°` dive roll with scale pulses and `#FFFFFF → #8FD2EA` underwater tint shift, a smooth landing onto the Catch of the Day stoneware plate (tapering skeletal swim weight to `0`), and a calm return into the underwater finale—with exact reverse scrolling when scrolling back up and zero scroll hijacking.
- **Hero mirror water (`src/client/scene/mirrorWater.ts`)**: Replaced `ocean-surface.glb` with a planar `Reflector` and dual-scrolling procedural flow-map normal shader that reflects the sea bream directly beneath it on both desktop (`1280px`) and mobile (`390px`) without obscuring hero typography, plus an optional downward-facing dive water ceiling.
- **Physical materials, fish spotlight & bounded camera tilt**: Separated `SeaBreamBody` (clearcoat + iridescence), `SeaBreamFins` (desktop `transmission: 0.88` / mobile alpha + iridescence), and `SeaBreamEyes` (`0.15` roughness + iridescence); attached a `SpotLight` + target to `fishRig`; and added `<= 3°` eased mouse camera tilt on fine-pointer desktop (`0°` on touch and reduced motion).
- **Underwater finale behind Visit us & Footer (`src/client/scene/underwaterFinale.ts`)**: Added our self-rendered pelagic backdrop with four `#040E17` abyssal edge-mask planes, analytic GLSL light shimmer and 5-shaft sun rays (`0 B` video), cyan (`#3CC8E0`) and violet (`#7A5CE0`) rim `PointLight`s, and drifting pelagic particles (`48` mobile / `84` desktop) behind high-contrast `.finale-surface` cards so all headings, addresses, opening hours, and links remain crisp and readable.
- **Hidden transitions & desktop post-processing (`src/client/scene/postProcessing.ts`)**: Moved the shared `.coastal-canvas-stage` to `position: fixed; z-index: 1` behind `#menu`, `#about`, and `#reservations` (`z-index: 4` opaque curtains) so camera/scene switches happen invisibly and rendering pauses off-screen. Enabled alpha-preserving `EffectComposer` (`UnrealBloomPass` + `7%` film grain + `1.08` saturation + `OutputPass`) on fine-pointer desktop (`>= 768px`) only.
- **Broader mobile eligibility & adaptive resolution (`src/client/scene/adaptiveResolution.ts`, `src/client/sceneEligibility.ts`)**: Removed the `hardwareConcurrency <= 4` block per Board Note (`ADR-6`) while retaining the 4 initial fallback gates (`prefers-reduced-motion`, Save-Data, `deviceMemory <= 2`, missing WebGL). Render scale starts at `min(dpr, 1.5)` on mobile and `min(dpr, 2.0)` on desktop, steps down below `50 fps` to a `0.75` floor, and switches cleanly to the static fallback if sustained FPS remains `< 30 fps` for `3 s`.

---

## Upgrade Notes

- **Static deployment unchanged:** `npm run build` emits a self-contained static site in `dist/` (including `dist/models/sea-bream-rigged.glb`, `dist/models/ceramic-plate.glb`, `dist/images/finale-sea-backdrop.{avif,webp}`, and `dist/images/plated-catch-fallback.{avif,webp}`). No backend server, database, or API keys are required.
- **MIME types & compression:** Ensure your static host or CDN serves `.glb` files with `model/gltf-binary` (or `application/octet-stream`), `.avif` with `image/avif`, and enables gzip or brotli compression so the combined runtime GLBs transfer at `~379.4 KB` (`388.5 KB` default gzip).
- **Runtime vs. build dependencies:** Runtime `dependencies` remains strictly `three` (`^0.187.0`); no `@theatre/core`, `lenis`, or external `postprocessing` runtime library was added. Build-time asset regeneration (`npm run rig:fish`, `npm run render:finale-backdrop`) uses `@gltf-transform/*`, `meshoptimizer`, and `sharp` in `devDependencies` (Node.js `22.12+` recommended).
- **Content & config compatibility:** `src/data/site.json`, `src/data/menu.json`, `src/services/booking.ts` (`submitReservationRequest`), navigation, mobile drawer, and reservation validation remain 100% backward-compatible.
- **CSS / DOM structure note:** `.coastal-canvas-stage` is now a fixed sibling between `</header>` and `<main>`, `#menu` / `.about-section` / `.reservations-section` act as `z-index: 4` opaque curtains, and `#visit` and `<footer>` (`.coastal-finale-band`) wrap foreground content in `.finale-surface` containers for WCAG AA contrast over the finale scene.
- **Diagnostic flag:** The `< 30 fps / 3 s` safety net is active by default on `/`; `?sceneSafetyNet=off` is an opt-in query parameter intended only for inspecting multi-section 3D frames under software WebGL rasterizers such as headless SwiftShader.

---

## How to Verify After Deploying

1. **Pre-deploy / local gate**:
   ```sh
   npm ci --include=dev
   npm run lint:design   # 0 errors, 0 warnings
   npm test              # 5 files, 97/97 tests passed
   npm run build         # emits dist/
   npm run preview       # verify locally before/after upload
   ```
2. **Hero LCP & deferred loading**: Open the deployed URL in Chrome DevTools (`390×844`, cache disabled) and record a cold load. Confirm `IMG.hero-image` is the LCP element (**LCP < 1,000 ms**, **CLS = 0.00**), and `coastalScene-*.js`, `sea-bream-rigged.glb`, `ceramic-plate.glb`, and `finale-sea-backdrop.*` load only after `window.load` + hero settlement (or first scroll), with **`0` requests** for `ocean-surface.glb` or `sea-bream.glb`.
3. **Full scroll choreography, mirror water & reverse scroll**: Inspect `375px`, `390px`, `768px`, and `1280px` viewports at `#home` (`0%`), dive (`~35–45%`), `#catch` plate (`100%`), `#visit`, and `<footer>`, then scroll back up to `#home`. Confirm only **1 `<canvas>`** (`aria-hidden="true"`, `pointer-events: none`) exists, hero mirror water reflects directly beneath the fish, the fish settles smoothly onto the ceramic plate, scrolling up reverses every pose cleanly, horizontal overflow is `0`, and all text/prices/links remain crisp and legible.
4. **Off-screen pause & hidden transitions**: Scroll onto `#menu` / `#about` / `#reservations` and confirm WebGL rendering pauses behind the opaque curtain sections, resuming smoothly on `#catch` or `#visit` / `<footer>`.
5. **Fallbacks & reduced motion**: Test with `prefers-reduced-motion: reduce` (at load and toggled live in DevTools Rendering) or Save-Data enabled. Verify `coastalScene-*.js` and `.glb` files are not requested (or are cleanly disposed on live toggle), `.catch-fallback-picture` shows `plated-catch-fallback.avif`/`.webp`, and all `.reveal` sections stay visible.
6. **Preserved workflows & Lighthouse**: Verify mobile drawer open/close (`Escape` focus return), reservation empty validation & valid submission feedback (`"This is not a confirmed booking"`), `0` console/network errors, and Lighthouse Mobile **100** across Accessibility, Best Practices, and SEO.

---

## How to Roll Back

- **Static host / CDN rollback (fastest):** Re-deploy the previous `v2.0.0` `dist/` build artifact to the static host or CDN. No database schema, server state, or runtime credentials need reverting.
- **Repository rollback:** Once merged to `main`, revert the WI-5 merge commit on `main` and rebuild:
  ```sh
  git revert -m 1 <wi5-merge-commit>
  npm ci --include=dev && npm test && npm run build
  ```
  Then redeploy `dist/`.
- **Emergency static-only mitigation (disable 3D without reverting layout):** Updating `evaluate3DEligibility` in `src/client/sceneEligibility.ts` to return `{ eligible: false, reason: 'disabled' }` forces all visitors onto the static fallback path (`0` Three.js, `.glb`, or finale backdrop network requests, `CLS = 0.00`) after rebuilding and redeploying `dist/`.
- **No persistent side effects:** No database migrations, background jobs, or external runtime services exist to roll back.

---

## Git Remote & Deployment Status

- **Pushed / triggered:** None — per factory release procedure, this branch (`factory/wi-5-cinematic-fish-motion-rigged-swim-scroll`) is committed locally after integrating `main` (`Already up to date`) and awaits board approval for the factory to merge and push `main` to `origin` (`https://github.com/mabamine3004-lab/seafood`).
- **Pull requests / GitHub Actions:** None opened or triggered (`.github/workflows/` is not present in this repository).
