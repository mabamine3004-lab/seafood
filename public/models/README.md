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
