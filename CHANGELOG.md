# Changelog

All notable changes to this project are documented in this file. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

WI-5 cinematic fish motion update, targeting version `2.1.0` (see `docs/factory/WI-5/07-release-notes.md` and `docs/factory/WI-5/04-implementation.md`), upgrading the 3D European sea bream to skeletal bone-driven swimming, keyframed full-page scroll choreography, planar mirror hero water, an underwater finale behind Visit us and Footer, and adaptive resolution scaling.

### Added

- Build-time `@gltf-transform` rigging pipeline (`scripts/rig-fish.mjs`, `npm run rig:fish`) generating `public/models/sea-bream-rigged.glb` (`15` joints: `12` spine bones `Spine_00`..`Spine_11` + `3` fin flutter bones `Fin_Pectoral_L`, `Fin_Pectoral_R`, `Fin_Dorsal`; partitioned `SeaBreamBody`/`SeaBreamFins`/`SeaBreamEyes` primitives; baked seamless `1.4 s` looping `Swim` `AnimationClip`; `meshopt` + quantization + WebP, `190,474 B` / `186.0 KB` gzipped).
- Two-layer `fishRig` keyframed scroll choreography (`src/client/scene/scrollTimeline.ts`) covering hero scale-in, horizontal drift, restrained `-34°` dive roll with scale pulses and underwater `#8FD2EA` tint shift, Catch of the Day plate landing (tapering skeletal swim weight cleanly to `0`), and calm underwater finale entry/turn with deterministic reverse scrolling and non-hijacked native scroll.
- Parented `SpotLight` on `fishRig`, `MeshPhysicalMaterial` clearcoat + iridescence (plus desktop-only fin `transmission` and glossy `0.15`-roughness eyes), and `<= 3°` eased mouse camera tilt on fine-pointer desktop (`0°` on touch and reduced motion).
- Planar `Reflector` + `Water2`-style dual-normal flow-map hero mirror water (`src/client/scene/mirrorWater.ts`) plus subtle downward-facing dive water ceiling, replacing `public/models/ocean-surface.glb` at runtime.
- Underwater finale behind `#visit` and `<footer>` (`scripts/render-finale-backdrop.mjs`, `src/client/scene/underwaterFinale.ts`) featuring our own rendered pelagic backdrop (`public/images/finale-sea-backdrop.avif` `3.2 KB` / `.webp` `7.8 KB`), 4 `#040E17` abyssal edge-mask planes, analytic GLSL light-shimmer and 5-shaft sun-ray shaders (`0 KB` video), cyan/violet rim `PointLight`s, and `48`/`84` drifting particles behind high-contrast `finale-scrim` / `finale-card-surface` Visit us and Footer surfaces.
- Desktop-only alpha-preserving `EffectComposer` post-processing (`src/client/scene/postProcessing.ts`: `UnrealBloomPass`, `7%` film grain, `+8%` saturation, `OutputPass`).
- Adaptive resolution scaling (`src/client/scene/adaptiveResolution.ts`: `1.5` mobile / `2.0` desktop cap stepping down below `50 fps` to `0.75` floor) plus a `< 30 fps` for `3 s` runtime safety net switching cleanly to static fallback (`src/client/sceneEligibility.ts`).

### Changed

- Updated `DESIGN.md`, `src/styles/tokens.css`, `src/render/page.ts`, and `src/styles/main.css` to mount one fixed shared `.coastal-canvas-stage` behind `.coastal-story-band` and `.coastal-finale-band` while `#menu`, `#about`, and `#reservations` act as `z-index: 4` opaque curtains hiding camera and finale transitions (`IntersectionObserver` pauses `requestAnimationFrame` behind middle curtains).
- Removed the `navigator.hardwareConcurrency <= 4` initial static fallback block per Board Note (ADR-6), keeping the 4 initial gates (`prefers-reduced-motion`, Save-Data, `deviceMemory <= 2`, and missing WebGL) paired with adaptive resolution.

### Removed

- Completely removed the WI-4 GPU vertex swim shader (`onBeforeCompile`, `uSwimPhase`, `uSwimAmp`, `sea-bream-swim-v1`) and runtime fetches of `public/models/ocean-surface.glb`.

## [2.0.0] - WI-4 baseline

WI-4 immersive 3D coastal redesign (see `docs/factory/WI-4/07-release-notes.md` and `docs/factory/WI-4/04-implementation.md`), replacing the WI-2 inline-SVG sea-to-plate story with a real-time Three.js WebGL experience built from Meshy 3D assets and the v2.0.0 coastal design system (`DESIGN.md`).

### Added

- Real-time Three.js sea-to-plate 3D scene (`src/client/scene/coastalScene.ts`) rendered inside a single shared sticky WebGL `<canvas>` across `.coastal-story-band` (`#home` + `#catch`), projecting `.catch-stage` DOM bounds into world space with `ACESFilmicToneMapping`, `SRGBColorSpace`, `RoomEnvironment` PMREM + 3-light coastal rig, GPU spine-to-tail swim shader, and Fresnel/caustic ocean refraction.
- Three optimised Meshy-generated GLB models under `public/models/` (`sea-bream.glb`, `ceramic-plate.glb`, `ocean-surface.glb`) compressed with `@gltf-transform/cli` (`EXT_meshopt_compression` + `EXT_texture_webp`, `166,785 B` fish / `398,004 B` total gzipped) with full task provenance in `public/models/README.md`.
- Synchronous 3D capability gating, deterministic scroll-progress math, and post-load & hero-settlement (with `1500ms` post-load fallback) or first-scroll deferred dynamic loading (`src/client/sceneEligibility.ts`) excluding `three` and `MeshoptDecoder` from the initial entry JS bundle and gracefully handling `prefers-reduced-motion`, Save-Data, low memory/cores, missing WebGL, `20s` load abort, and `webglcontextlost`.
- Same-scene static plated-fish fallback imagery (`public/images/plated-catch-fallback.avif` and `.webp`, `1200×900`) rendered from the live 3D scene for fallback and reduced-motion visitors.
- v2.0.0 coastal editorial tokens (`--color-primary-deep`, `--color-accent-sea`, `--color-sea-*`, `--color-light-*`, `--motion-scene-*`, `84px` max hero scale) in `DESIGN.md` and `src/styles/tokens.css`, plus `tests/scene.test.ts` coverage.

### Changed

- Redesigned `src/render/page.ts` and `src/styles/main.css` around `.coastal-story-band`, directional hero scrims, and `.catch-stage` while preserving Menu, About, Reservations, Visit us, navigation, mobile drawer, SEO/JSON-LD, and one-shot scroll reveals.
- Refactored `src/client/motion.ts` to retain hero entrance settlement and clipped About scroll depth without SVG fish/wave drivers.

### Removed

- Deprecated WI-2 inline-SVG fish and wave story markup, CSS keyframes/timelines (`.story-fish`, `.story-fish-static`, `.hero-wave-svg`, `.hero-coastal-layer`, `.hero-wave-band`, `.catch-image-frame`), and SVG route/wave motion drivers.

## [1.1.0] - WI-2 baseline

WI-2 animation enhancements, targeting version `1.1.0` (see `docs/factory/WI-2/07-release-notes.md`). No new runtime dependencies; all motion is compositor-only and fully respects `prefers-reduced-motion`.

### Added

- Token-driven staggered hero entrance (heading, tagline, CTA group) completing within 640ms independently of hero image load, with immediate cancellation on keyboard focus.
- Three-rate coastal hero parallax (`hero-image`, middle `.hero-coastal-layer` wave band, and `.hero-content`) and clipped differential depth on the About photographs, driven by CSS Scroll-Driven Animations with an event-driven `requestAnimationFrame` and static fallback (`src/client/motion.ts`).
- "From the sea to the plate" decorative inline-SVG fish journey from the hero ocean to Catch of the Day (with a compact route below `48rem` and a static fish-on-plate fallback for reduced-motion or static mode) paired with a finite leap wave swell and one-shot Catch of the Day shimmer.
- DOM-order `--reveal-index` stagger across `[data-reveal-group]` sections and dish rows in `src/client/reveal.ts`, plus compositor-only micro-interactions, `.field-control` focus accents, and animated status/error transitions.
- Automated tests in `tests/motion.test.ts`, `tests/design.test.ts`, `tests/render.test.ts`, and `tests/interaction.test.ts` covering motion driver selection, parallax/fish clamping, off-screen/hidden-tab pausing, token parity, compositor-only rules, drawer `inert` transitions, and non-rehiding reduced motion.

### Changed

- Restricted all CSS transitions and keyframes in `src/styles/main.css` to `transform` and `opacity` only (moving `.site-header` backdrop transitions to `.site-header::before` opacity), consuming all motion values from `DESIGN.md` / `src/styles/tokens.css`.
- Updated `src/client/nav.ts` mobile drawer dismissal to fade/slide out smoothly while applying `inert`, `aria-hidden="true"`, and `Escape` focus restoration synchronously at activation.
- Scoped `vitest.config.ts` collection to `tests/**/*.test.ts`.

### Fixed

- Hero copy entrance no longer replays from `opacity: 0` after focus moves through the hero; once settled, `#home` keeps its content visible.
- `:active` press feedback now wins over `:hover` lift on buttons and links (natural LVHA ordering).
- Keyboard focus on a not-yet-revealed section now reveals it permanently instead of allowing it to re-hide on blur.
- Removed duplicate `::after` underlines on `.contact-links a` and `.footer-list a`.

## [1.0.0]

Initial public release (see `docs/factory/WI-1/07-release-notes.md`).

### Added

- Initial Salt & Tide coastal restaurant website with a full-bleed hero, sticky responsive navigation and anchored sections.
- Seven-category menu with dish descriptions, prices and readable dietary tags, driven by `src/data/menu.json`.
- Independently editable Catch of the Day feature and responsive, lazy-loaded Unsplash photography.
- Story, chef, local sourcing, visit information, map placeholder, contact links and configured footer content.
- Accessible reservation form with client-side validation, focus management, clear request feedback and a single booking-service hook.
- Static Vite build pipeline with SEO metadata, Open Graph tags and Restaurant JSON-LD generated from `src/data/site.json`.
- Coastal editorial design tokens, reduced-motion support, automated rendering/interaction tests and maintainer documentation.

### Changed

- Soft Coral focus rings now cover every dark surface, while Burnt Coral remains the light-surface focus color.
- Menu category headings increased to 24px Newsreader 600 for clearer scanning.
- Hero display type now scales fluidly from 44px to a 76px desktop maximum.

### Fixed

- Mobile navigation link clicks now close the drawer without pulling focus back to the menu toggle button, reserving toggle focus restoration for `Escape`.
- Skip-link focus ring now uses Soft Coral (`#F3A18B`) against the dark header surface for WCAG AA contrast.
- Static map placeholder now uses a semantic `<div>` container with `role="region"` instead of overriding `<figure>` with `<figcaption>`.
- Desktop navigation links render immediately before client JavaScript executes, and reservation validation now enforces the configured `reservations.maxGuests` limit, rejects multiple `@` signs in email addresses, and clears status banners on field `change` events.
