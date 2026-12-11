# Release Notes: WI-4 — Immersive 3D Redesign (Real 3D Fish from Sea to Plate)

- **Work item:** WI-4 (high priority)
- **Branch:** `factory/wi-4-immersive-3d-redesign-real-3d-fish-from-` (base `main`)
- **Version:** `2.0.0` (visual redesign)
- **Status:** Ready for board approval → merge into `main`
- **Artifacts:** [01-requirements.md](01-requirements.md) · [02-design.md](02-design.md) · [03-plan.md](03-plan.md) · [04-implementation.md](04-implementation.md) · [05-review.md](05-review.md) · [06-qa-report.md](06-qa-report.md)

WI-4 replaces the v1.1.0 inline-SVG sea-to-plate icon and wave band with a cohesive **v2.0.0 coastal visual redesign** built around a real-time Three.js WebGL sea-to-plate centerpiece sourced from **Meshy** (`sea-bream.glb`, `ceramic-plate.glb`, `ocean-surface.glb`), while preserving all existing restaurant sections, menu configurability, mobile drawer behaviour, and reservation workflows.

---

## Release Summary & Verified Metrics

### Build, Lint & Test Verification (on `v2.0.0`)

| Check | Command | Result |
|---|---|---|
| Design system lint | `npm run lint:design` | Exit `0` — `0` errors, `0` warnings (`39` colors, `10` typography scales, `4` rounding levels, `21` spacing tokens, `28` components) |
| Automated test suite | `npm test` | Exit `0` — **5 files, 83/83 tests passed** (`design.test.ts` 10, `render.test.ts` 19, `motion.test.ts` 7, `scene.test.ts` 11, `interaction.test.ts` 36) |
| Production build | `npm run build` (`tsc --noEmit && vite build`) | Exit `0` (`1.57s`) |
| WI-2 SVG remnant scan | `grep -rnE "story-fish\|hero-wave-svg\|story-fish-static" src/ dist/` | `0` matches |
| Entry-bundle isolation | `grep -rnE "WebGLRenderer\|GLTFLoader\|MeshoptDecoder" dist/assets/index-*.js` | `0` matches |
| Source hygiene scan | `grep -rnE "console\.(log\|debug\|warn\|error)\|debugger\|@ts-ignore\|@ts-expect-error\|TODO\|FIXME" src/` | `0` matches |

### Bundle & 3D Payload Sizes (`dist/`)

| Asset | Uncompressed | Gzipped | Budget / Role |
|---|---:|---:|---|
| `dist/index.html` | `26.63 kB` | `5.89 kB` | Static semantic HTML + SEO/JSON-LD |
| `dist/assets/index-BSTsGr5j.css` | `27.42 kB` | `5.51 kB` | Coastal editorial design tokens & layout |
| `dist/assets/index-D611gIRI.js` | `17.11 kB` | `6.16 kB` | Critical JS entry (zero Three.js/decoder imports) |
| `dist/assets/coastalScene-BK8T5N0U.js` | `686.11 kB` | `175.76 kB` | Deferred dynamic `import()` Three.js + `MeshoptDecoder` chunk |
| `dist/models/sea-bream.glb` | `176,012 B` | `166,785 B` (`162.9 KB`) | `<= 300 KB` gzipped budget |
| `dist/models/ceramic-plate.glb` | `214,568 B` | `198,057 B` (`193.4 KB`) | Catch of the Day garnished stoneware plate |
| `dist/models/ocean-surface.glb` | `39,416 B` | `33,162 B` (`32.4 KB`) | Hero Atlantic swell mesh |
| **Combined 3D GLB payload** | **`429,996 B`** | **`398,004 B` (`388.7 KB`)** | **`<= 600 KB` gzipped budget** |
| `dist/images/plated-catch-fallback.avif` / `.webp` | `24 KB` / `33 KB` | — | Same-scene `1200×900` static plated-fish fallback |

### Browser Performance & Accessibility Metrics (Verified in QA — [06-qa-report.md](06-qa-report.md))

- **Cold-load Mobile LCP (`390×844`, `dpr: 2`, cache disabled)**: `234 ms` (Trace 1) and `300 ms` (re-verify trace) on `IMG.hero-image` (target `< 1,000 ms`); `coastalScene-*.js` and `.glb` assets load dynamically after `window.load` + hero settlement.
- **CLS**: `0.00` across cold mobile load and full sea-to-plate scroll.
- **Lighthouse Mobile (`390×844`, navigation preset)**: **Accessibility 100 · Best Practices 100 · SEO 100**.
- **Frame-rate & pause behaviour (`threejs-performance`)**: `dpr` capped at `2` (`780×1688` backing buffer at `dpr: 3`); off-screen render loop stops completely (`16.6 ms` / `60.1 fps` idle cadence when scrolled past `.coastal-story-band`). *(Note: active 3D rasterization in headless SwiftShader ran at `3.7 fps` due to software-only container rendering without hardware GPU; mid-range mobile `60 fps` cannot be directly measured in software SwiftShader.)*
- **Console & network errors**: `0` console errors, `0` failed network requests across `375`, `390`, `768`, and `1280` CSS pixels, runtime `prefers-reduced-motion` toggles, and `webglcontextlost` recovery.

---

## Meshy 3D Asset Inventory & Provenance

All 3D models under `public/models/` were generated with **Meshy** (`meshy-7.1` geometry + `meshy-7` 2K PBR textures), optimised with `@gltf-transform/cli` (`EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp`), and validated with `0` errors (`--ignore ACCESSOR_WEIGHTS_NON_NORMALIZED`). Full prompts and pipeline commands are recorded in [public/models/README.md](../../../public/models/README.md).

| Asset | Preview Task ID (`meshy-7.1`) | Refine Task ID (`meshy-7`) | Rigging Check | Triangles (Pre → Post) | WebP Texture Size | Gzipped Size |
|---|---|---|---|---:|---|---:|
| `public/models/sea-bream.glb` | `01a264c0-330f-753f-a4a6-232d5017ea01` | `01a264c2-74db-744b-a465-7491b732213f` | `01a264c3-8196-72a9-9176-27abcd38c88c` (`riggable: false`, `unsupported_body_type`; driven by GPU spine-to-tail swim shader per ADR-4) | `10,000 → 7,200` | `768×768` | `166,785 B` (`162.9 KB`) |
| `public/models/ceramic-plate.glb` | `01a264c0-3e44-72d2-902b-415131d25d11` | `01a264c2-7d92-73c1-9bc4-45306309c339` | N/A | `8,000 → 7,548` | `768×768` | `198,057 B` (`193.4 KB`) |
| `public/models/ocean-surface.glb` | `01a264c0-4795-7137-8426-b82083707021` | `01a264c2-46e1-727b-9e49-04ef6850770f` | N/A | `6,000 → 4,500` | `512×512` | `33,162 B` (`32.4 KB`) |

---

## What Changed for Users

- **Immersive 3D hero sea & swimming sea bream (`#home`)**: On eligible WebGL devices, a realistic Meshy-generated European sea bream swims with a smooth spine-to-tail shader motion over a sculpted Atlantic ocean swell surface featuring Fresnel reflections and caustic light refraction, while the coastal hero photograph paints immediately as the LCP element.
- **Scroll-driven sea-to-plate journey (`#home` → `#catch`)**: One shared sticky WebGL canvas spans `.coastal-story-band`. As visitors scroll down toward **Catch of the Day**, the ocean recedes and the sea bream glides deterministically onto a garnished dark stoneware 3D plate (`ceramic-plate.glb`) projected cleanly into `.catch-stage`. Scrolling back up reverses the journey cleanly; native scrolling is never hijacked.
- **Editorial v2.0.0 visual redesign (`DESIGN.md`)**: Updated coastal palette, typography scale (up to `84px` desktop hero display), localized directional edge scrims behind copy for WCAG AA contrast, and clean separation between the 3D stage and text/prices/buttons across `375px`, `390px`, `768px`, and `1280px` viewports.
- **Fast initial load & graceful fallbacks**: Three.js and `.glb` models never block initial page load; they load dynamically only after both `window` `load` and hero entrance settlement complete (or on first scroll, with a `1500ms` post-load fallback). When WebGL is unavailable, `deviceMemory <= 2`, `hardwareConcurrency <= 4`, `saveData` is enabled, `prefers-reduced-motion: reduce` is active (at load or toggled live), or a model load / WebGL context fails, the site displays a high-resolution static plated-fish render (`plated-catch-fallback.avif` / `.webp`) captured from the exact same 3D scene.
- **Removal of v1.1.0 SVG clip-art story**: Removed the WI-2 `.story-fish`, `.story-fish-static`, and `.hero-wave-svg` markup, styles, and motion drivers while keeping sticky navigation, mobile drawer (`inert`, `Escape` focus restoration), seven-category Menu, About clipped depth, Visit us details, SEO/JSON-LD, reservation validation/feedback, and one-shot scroll reveals.

---

## Upgrade Notes

- **Static deployment unchanged:** `npm run build` continues to emit a self-contained static site in `dist/` (including `dist/models/*.glb` and `dist/images/plated-catch-fallback.{avif,webp}`). Deploy `dist/` to any static host or CDN—no backend server, database, or API key is needed at runtime.
- **MIME types & gzip/brotli compression:** Ensure your static host serves `.glb` files with `model/gltf-binary` (or `application/octet-stream`) and enables gzip or brotli compression so the 3D payload transfers at `~398 KB` (`388.7 KB`).
- **New runtime dependency:** `three` (`^0.187.0`, plus `@types/three` devDependency) is added and tree-shaken into the deferred dynamic `coastalScene-*.js` chunk; no React, GSAP, or Lenis is used.
- **Build environment:** Requires Node.js 22.12+ and `npm ci --include=dev`.
- **Content & config compatibility:** `src/data/site.json`, `src/data/menu.json`, `src/services/booking.ts` (`submitReservationRequest`), and reservation validation rules remain unchanged and backward-compatible. Note that in Catch of the Day, the 3D stage / `plated-catch-fallback` render replaces the stock dish photograph container (`.catch-image-frame`) while dish name, description, and price remain driven by `menu.json`'s `catchOfTheDay`.
- **Removed CSS/DOM hooks:** Any external automation or custom overrides referencing WI-2 `.story-fish`, `.story-fish-static`, `.hero-wave-svg`, `.hero-coastal-layer`, `.hero-wave-band`, or `.catch-image-frame` must update to `.coastal-story-band`, `.coastal-canvas-stage`, `.catch-stage`, and `.catch-fallback-picture`.

---

## How to Verify After Deploying

1. **Build & test gate locally**:
   ```sh
   npm ci --include=dev
   npm run lint:design   # 0 errors, 0 warnings
   npm test              # 5 files, 83/83 tests passed
   npm run build         # emits dist/
   npm run preview       # verify locally before/after upload
   ```
2. **Hero LCP & deferred loading**: Open the deployed URL in Chrome DevTools (`390×844`, cache disabled) and record a cold load. Confirm `IMG.hero-image` is the LCP element (**LCP < 1,000 ms**, **CLS = 0.00**), and `coastalScene-*.js` + `.glb` models only appear in the Network panel after `load` + hero settlement (or first scroll).
3. **3D sea-to-plate & non-overlap**: Check `375px`, `390px`, `768px`, and `1280px` widths at hero (`0%`), mid-scroll (`~50%`), and Catch of the Day (`100%`). Verify only **1 `<canvas>`** (`aria-hidden="true"`, `pointer-events: none`) exists, the fish transitions onto the ceramic plate cleanly, scrolling back up reverses deterministically, horizontal overflow is `0`, and no text, prices, or CTAs are obscured.
4. **Off-screen pause**: Scroll down to the footer (`#visit` / `<footer>`) and verify `requestAnimationFrame` work pauses while `.coastal-story-band` is out of view, resuming smoothly when scrolling back up.
5. **Fallbacks & reduced motion**: Enable `prefers-reduced-motion: reduce` (or test with Save-Data / WebGL disabled). Reload and verify `coastalScene-*.js` and `.glb` files are **not** requested, `.catch-fallback-picture` renders `plated-catch-fallback.avif`/`.webp`, and all sections stay visible.
6. **Preserved features & Lighthouse**: Verify the mobile drawer opens and closes on `Escape` (restoring focus), reservation validation and `"not a confirmed booking"` submission feedback work, console/network errors are `0`, and Lighthouse Mobile reports **100** for Accessibility, Best Practices, and SEO.

---

## How to Roll Back

- **Static host / CDN rollback (fastest):** Re-deploy the previous `v1.1.0` `dist/` artifact to the static host or CDN. No database schema, server state, or runtime credentials need reverting.
- **Repository rollback:** Once merged to `main`, revert the WI-4 merge commit on `main`:
  ```sh
  git revert -m 1 <wi4-merge-commit>
  npm ci --include=dev && npm test && npm run build
  ```
  Then redeploy `dist/`.
- **Emergency static-only mitigation (disable 3D without reverting layout):** If an urgent host/CDN issue affects `.glb` delivery while keeping v2.0.0 styling, updating `evaluate3DEligibility` in `src/client/sceneEligibility.ts` to return `{ eligible: false, reason: 'disabled' }` forces all visitors onto the static `plated-catch-fallback` path (`0` Three.js / `.glb` network requests) after rebuild.
- **No persistent side effects:** No database migrations, background jobs, or external runtime services exist to roll back.

---

## Git Remote & Deployment Status

- **Pushed / triggered:** None — per factory release procedure, this branch (`factory/wi-4-immersive-3d-redesign-real-3d-fish-from-`) is committed locally and awaits board approval for the factory to merge and push `main` to `origin` (`https://github.com/mabamine3004-lab/seafood`).
- **Pull requests / GitHub Actions:** None opened or triggered (`.github/workflows/` has no CI/deploy workflows configured in this repository).
