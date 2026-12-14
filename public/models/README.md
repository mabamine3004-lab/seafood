# 3D Models & Scene Media — Provenance & Optimisation Log

All 3D models in `public/models/` were generated with **Meshy** (`meshy-7.1` geometry + `meshy-7` 2K PBR texturing) and optimised for web delivery using `@gltf-transform` (`EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp`). Zero assets, textures, HDRs, videos, shaders, code, or copy from `peachweb.io` are used anywhere in this repository.

## Assets

### 1. `sea-bream-rigged.glb` — Rigged European Sea Bream (Dorade Royale, v2.1.0 runtime fish)

- **Source & Provenance**: Derived deterministically from our Meshy-refined `public/models/sea-bream.glb` (preview task `01a264c0-330f-753f-a4a6-232d5017ea01`, refine task `01a264c2-74db-744b-a465-7491b732213f`) via `scripts/rig-fish.mjs` (`npm run rig:fish`) using `@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions`, and `meshoptimizer`. Meshy `check_rigging` (`01a264c3-8196-72a9-9176-27abcd38c88c`) returned `unsupported_body_type` for fish and was **not** retried.
- **Skeleton & Rigging**:
  - **Total joints**: `15` (`12` spine bones `Spine_00`..`Spine_11` from snout `z = +0.205` to tail fork `z = -0.215` under `FishRoot`, plus `3` isolated fin flutter bones `Fin_Pectoral_L`, `Fin_Pectoral_R`, and `Fin_Dorsal`).
  - **Skinning**: Smooth 4-bone Gaussian spine falloff (`σ = 1.35` bone spacings; head bones nearly rigid, tail progressively looser, `70%/30%` fin-to-spine blend on isolated fins), unit-normalized `WEIGHTS_0` + `JOINTS_0`, exact `4×4` `inverseBindMatrices`.
  - **Material separation (shared vertex & WebP texture buffers)**: `SeaBreamBody` (`5,912` triangles), `SeaBreamFins` (`1,202` triangles), `SeaBreamEyes` (`86` triangles).
- **Baked AnimationClip**:
  - **Clip**: `Swim` (`1.4 s` / `1400 ms`, `43` keyframes at `30 fps`, `15` channels, `645` total keyframe samples, matching start/end quaternions for seamless `LoopRepeat`).
- **Optimisation**: `dequantize` -> triangle partitioning & spine rigging -> `prune` -> `dedup` -> `quantize({ normalizeWeights: true })` -> `meshopt({ level: 'high' })`, preserving `768×768` WebP PBR textures (`baseColorTexture`, `metallicRoughnessTexture`, `normalTexture`).
- **Validation**: `npx @gltf-transform/cli validate public/models/sea-bream-rigged.glb` -> `0` errors.
- **Before vs. After Rigging Stats**:
  - **Triangles**: `7,200` (`sea-bream.glb`) -> `7,200` (`sea-bream-rigged.glb`)
  - **Vertices**: `5,280` (`sea-bream.glb`) -> `5,527` (`sea-bream-rigged.glb`, quantized shared accessors)
  - **File size**: `10,565,412 B` raw Meshy export -> `176,012 B` (`166,785 B` / `162.9 KB` gzipped) unrigged `sea-bream.glb` -> `213,428 B` (`190,474 B` / `186.0 KB` gzipped) rigged `sea-bream-rigged.glb` (budget `<= 300 KB` gzipped).

### 2. `sea-bream.glb` — Unrigged European Sea Bream (Source Model)

- **Source**: Meshy
- **Preview task ID**: `01a264c0-330f-753f-a4a6-232d5017ea01` (`text_to_3d_preview`, `ai_model: "meshy-7.1"`, `target_polycount: 10000`, `topology: "triangle"`, `auto_size: true`)
  - **Prompt**: `"Realistic European sea bream (Dorade Royale), whole fresh coastal fish in natural neutral horizontal swimming pose, straight spine along Z axis, symmetrical pectoral fins, delicate dorsal fin, forked tail fin, clean silhouette, no base, no stand, culinary seafood quality"`
- **Refine task ID**: `01a264c2-74db-744b-a465-7491b732213f` (`text_to_3d_refine`, `ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`)
  - **Texture prompt**: `"Photorealistic fresh sea bream scales with shimmering silver-blue iridescent flanks, subtle dark dorsal sheen, faint golden-coral gill flash, clear dark eye, natural wet marine moisture specular"`
- **Rigging check task ID**: `01a264c3-8196-72a9-9176-27abcd38c88c` (`check_rigging`, `unsupported_body_type`)
- **Role in v2.1.0**: Build-time input to `scripts/rig-fish.mjs` (not fetched by the browser at runtime).
- **Size**: `10,565,412 B` raw Meshy export -> `176,012 B` optimised (`166,785 B` / `162.9 KB` gzipped).

### 3. `ceramic-plate.glb` — Artisanal Stoneware Plate with Coastal Garnish

- **Source**: Meshy
- **Preview task ID**: `01a264c0-3e44-72d2-902b-415131d25d11` (`text_to_3d_preview`, `ai_model: "meshy-7.1"`, `target_polycount: 8000`, `topology: "triangle"`, `auto_size: true`)
  - **Prompt**: `"Artisanal stoneware oval seafood dinner plate in matte deep slate-navy ceramic glaze, garnished neatly along the rim with roasted lemon half, sprigs of coastal samphire sea fennel, and delicate herb butter droplets, open center space ready for a whole fish, no fish on plate, clean tabletop bottom"`
- **Refine task ID**: `01a264c2-7d92-73c1-9bc4-45306309c339` (`text_to_3d_refine`, `ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`)
  - **Texture prompt**: `"Handmade dark coastal stoneware glaze with subtle mineral speckles, warm charred lemon caramelization, crisp fresh green sea fennel and parsley herbs, natural matte-satin PBR ceramic roughness"`
- **Optimisation**: `resize` (`768x768`) -> `webp` (`--quality 75 --effort 60`) -> `weld` -> `simplify` (`--ratio 0.72 --error 0.002`) -> `dedup` -> `prune` -> `meshopt --level high`
- **Stats**:
  - **Triangles**: `8,000` -> `7,548` (`11,251` vertices)
  - **Textures**: `768x768` WebP (`baseColorTexture`, `metallicRoughnessTexture`, `normalTexture`)
  - **Size**: `10,658,504 B` raw Meshy export -> `214,568 B` optimised (`198,057 B` / `193.4 KB` gzipped)

### 4. `ocean-surface.glb` — Retired from Runtime Fetches (v2.0.0 Archive)

- **Source**: Meshy (tasks `01a264c0-4795-7137-8426-b82083707021` / `01a264c2-46e1-727b-9e49-04ef6850770f`).
- **Role in v2.1.0**: **Retired from runtime fetches** per WI-5 ADR-3 (`docs/factory/WI-5/02-design.md`). Replaced in the hero by planar `Reflector` + procedural `Water2`-style flow-map mirror water (`src/client/scene/mirrorWater.ts`), eliminating `33,162 B` (`32.4 KB` gzipped) from runtime downloads. Kept on disk only as a historical v2.0.0 archive.

## Combined Runtime 3D Payload Summary (v2.1.0)

| Runtime Asset | Triangles | Bones / Clip | Optimised GLB | Gzipped GLB | Budget |
|---|---:|---|---:|---:|---|
| `sea-bream-rigged.glb` | `7,200` | `15` bones (`12` spine + `3` fin) / `1.4 s` `Swim` | `213,428 B` | `190,474 B` (`186.0 KB`) | `<= 300 KB` |
| `ceramic-plate.glb` | `7,548` | Static | `214,568 B` | `198,057 B` (`193.4 KB`) | — |
| **Total fetched GLBs** | **`14,748`** | — | **`427,996 B`** | **`388,531 B` (`379.4 KB`)** | **`<= 650 KB`** |

## Underwater Finale Backdrop (`public/images/`)

### `finale-sea-backdrop.avif` & `finale-sea-backdrop.webp`

- **Source & Licence**: 100% authored in-repo by `scripts/render-finale-backdrop.mjs` (`npm run render:finale-backdrop`) using our own `DESIGN.md` marine palette (`#040E17`, `#071724`, `#0E4A5C`, `#2D8EA0`) and `sharp`. Project-owned asset (MIT / repository licence). Zero external or `peachweb.io` imagery.
- **Dimensions**: `1600×1000`
- **File sizes**:
  - `public/images/finale-sea-backdrop.avif`: `3,263 B` (`3.2 KB`, budget `<= 150 KB`)
  - `public/images/finale-sea-backdrop.webp`: `7,974 B` (`7.8 KB`, budget `<= 150 KB`)
- **Video layers**: `0 B` (light shimmer and diagonal sun rays are analytic GLSL shader layers in `src/client/scene/underwaterFinale.ts`; budget `<= 300 KB`).
