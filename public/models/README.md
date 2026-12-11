# 3D Models — Provenance & Optimisation Log

All 3D models in `public/models/` were generated with **Meshy** (`meshy-7.1` geometry + `meshy-7` 2K PBR texturing) and optimised for web delivery using `@gltf-transform/cli` (`EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp`).

## Assets

### 1. `sea-bream.glb` — European Sea Bream (Dorade Royale)

- **Source**: Meshy
- **Preview task ID**: `01a264c0-330f-753f-a4a6-232d5017ea01` (`text_to_3d_preview`, `ai_model: "meshy-7.1"`, `target_polycount: 10000`, `topology: "triangle"`, `auto_size: true`)
  - **Prompt**: `"Realistic European sea bream (Dorade Royale), whole fresh coastal fish in natural neutral horizontal swimming pose, straight spine along Z axis, symmetrical pectoral fins, delicate dorsal fin, forked tail fin, clean silhouette, no base, no stand, culinary seafood quality"`
- **Refine task ID**: `01a264c2-74db-744b-a465-7491b732213f` (`text_to_3d_refine`, `ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`)
  - **Texture prompt**: `"Photorealistic fresh sea bream scales with shimmering silver-blue iridescent flanks, subtle dark dorsal sheen, faint golden-coral gill flash, clear dark eye, natural wet marine moisture specular"`
- **Rigging check task ID**: `01a264c3-8196-72a9-9176-27abcd38c88c` (`check_rigging`)
  - **Outcome**: `riggable: false`, `animation_type: "other"`, `animatable: false`, reason `unsupported_body_type`: *"The character is neither a biped nor a quadruped (for example a bird, a snake or an octopus), the two body types rigging supports."* Per ADR-4, the refined Meshy mesh is driven by a GPU spine-to-tail sinusoidal swim shader (`onBeforeCompile`) in `src/client/scene/coastalScene.ts`.
- **Optimisation**: `resize` (`768x768`) -> `webp` (`--quality 75 --effort 60`) -> `weld` -> `simplify` (`--ratio 0.72 --error 0.002`) -> `dedup` -> `prune` -> `meshopt --level high`
- **Stats**:
  - **Triangles**: `10,000` -> `7,200` (`5,280` vertices)
  - **Textures**: `2048x2048` (JPEG/PNG) -> `768x768` WebP (`baseColorTexture`, `metallicRoughnessTexture`, `normalTexture`)
  - **Size**: `10,565,412` bytes raw Meshy export -> `176,012` bytes optimised (`166,785` bytes / `162.9 KB` gzipped; limit `<= 300 KB`)

### 2. `ceramic-plate.glb` — Artisanal Stoneware Plate with Coastal Garnish

- **Source**: Meshy
- **Preview task ID**: `01a264c0-3e44-72d2-902b-415131d25d11` (`text_to_3d_preview`, `ai_model: "meshy-7.1"`, `target_polycount: 8000`, `topology: "triangle"`, `auto_size: true`)
  - **Prompt**: `"Artisanal stoneware oval seafood dinner plate in matte deep slate-navy ceramic glaze, garnished neatly along the rim with roasted lemon half, sprigs of coastal samphire sea fennel, and delicate herb butter droplets, open center space ready for a whole fish, no fish on plate, clean tabletop bottom"`
- **Refine task ID**: `01a264c2-7d92-73c1-9bc4-45306309c339` (`text_to_3d_refine`, `ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`)
  - **Texture prompt**: `"Handmade dark coastal stoneware glaze with subtle mineral speckles, warm charred lemon caramelization, crisp fresh green sea fennel and parsley herbs, natural matte-satin PBR ceramic roughness"`
- **Optimisation**: `resize` (`768x768`) -> `webp` (`--quality 75 --effort 60`) -> `weld` -> `simplify` (`--ratio 0.72 --error 0.002`) -> `dedup` -> `prune` -> `meshopt --level high`
- **Stats**:
  - **Triangles**: `8,000` -> `7,548` (`11,251` vertices)
  - **Textures**: `2048x2048` (JPEG/PNG) -> `768x768` WebP (`baseColorTexture`, `metallicRoughnessTexture`, `normalTexture`)
  - **Size**: `10,658,504` bytes raw Meshy export -> `214,568` bytes optimised (`198,057` bytes / `193.4 KB` gzipped)

### 3. `ocean-surface.glb` — Atlantic Ocean Swell Surface

- **Source**: Meshy
- **Preview task ID**: `01a264c0-4795-7137-8426-b82083707021` (`text_to_3d_preview`, `ai_model: "meshy-7.1"`, `target_polycount: 6000`, `topology: "triangle"`, `auto_size: true`)
  - **Prompt**: `"Gentle sculpted Atlantic ocean water surface patch, organic rolling coastal swells and soft ripples, wide flat-ish rectangular sea plane with natural wave crests, clean edges, no foam props, no rocks, no boats"`
- **Refine task ID**: `01a264c2-46e1-727b-9e49-04ef6850770f` (`text_to_3d_refine`, `ai_model: "meshy-7"`, `enable_pbr: true`, `texture_resolution: "2k"`)
  - **Texture prompt**: `"Deep Atlantic teal-navy ocean water surface with subtle sun-dappled wave ripples, organic caustic highlights, smooth wet specular water roughness"`
- **Optimisation**: `optimize --compress meshopt --meshopt-level high --texture-compress webp --texture-size 512 --simplify true --simplify-ratio 0.75 --simplify-error 0.002 --weld true`
- **Stats**:
  - **Triangles**: `6,000` -> `4,500` (`2,685` vertices)
  - **Textures**: `2048x2048` (JPEG/PNG) -> `512x512` WebP (`baseColorTexture`, `metallicRoughnessTexture`, `normalTexture`)
  - **Size**: `3,301,544` bytes raw Meshy export -> `39,416` bytes optimised (`33,162` bytes / `32.4 KB` gzipped)

## Combined 3D Payload Summary

| Asset | Triangles (Pre -> Post) | Max Texture | Raw Export | Optimised GLB | Gzipped GLB | Budget |
|---|---:|---|---:|---:|---:|---|
| `sea-bream.glb` | 10,000 -> 7,200 | 768x768 WebP | 10,565,412 B | 176,012 B | 166,785 B (162.9 KB) | `<= 300 KB` |
| `ceramic-plate.glb` | 8,000 -> 7,548 | 768x768 WebP | 10,658,504 B | 214,568 B | 198,057 B (193.4 KB) | — |
| `ocean-surface.glb` | 6,000 -> 4,500 | 512x512 WebP | 3,301,544 B | 39,416 B | 33,162 B (32.4 KB) | — |
| **Total** | **24,000 -> 19,248** | — | **24,525,460 B** | **429,996 B** | **398,004 B (388.7 KB)** | **`<= 600 KB`** |

Validation (`npx -y @gltf-transform/cli validate <file> --ignore ACCESSOR_WEIGHTS_NON_NORMALIZED`) reported `0` errors across all three assets.
