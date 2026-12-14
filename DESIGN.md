---
version: alpha
name: Salt & Tide Coastal Editorial
description: v2.1.0 design system for an immersive 3D coastal seafood restaurant website, pairing Abyssal Midnight, Deep Sea Ink, Limestone Chalk, Warm Shell Sand, and Burnt Coral with Newsreader serif headings, DM Sans body typography, skeletal rigged fish motion, mirror hero water, and an abyssal underwater finale.
colors:
  primary-deep: "#071724"
  primary: "#0D2235"
  primary-container: "#143047"
  primary-frosted: "rgba(7, 23, 36, 0.94)"
  primary-scrim: "rgba(7, 23, 36, 0.88)"
  primary-transparent: "rgba(7, 23, 36, 0)"
  on-primary: "#F6F7F5"
  secondary: "#465A69"
  on-secondary: "#FFFFFF"
  tertiary: "#B83E25"
  tertiary-hover: "#9C321C"
  on-tertiary: "#FFFFFF"
  tertiary-light: "#F3A18B"
  accent-sea: "#0E6E6C"
  sea-surface: "#0E4A5C"
  sea-refraction: "#2D8EA0"
  sea-caustic: "rgba(182, 232, 240, 0.28)"
  light-key-warm: "#FFF1DC"
  light-sky-fill: "#8BB8D4"
  light-sea-bounce: "#0B1F30"
  light-rim-coastal: "#52A6B8"
  stage-seam: "rgba(227, 235, 239, 0.14)"
  shimmer-highlight: "rgba(246, 247, 245, 0.16)"
  surface: "#F6F7F5"
  surface-warm: "#EFE9DF"
  surface-mist: "#E2EBEF"
  surface-card: "#FFFFFF"
  on-surface: "#0D2235"
  on-surface-variant: "#465A69"
  outline: "#637786"
  outline-variant: "#C9D4DC"
  error: "#B3261E"
  on-error: "#FFFFFF"
  error-container: "#FDECEC"
  on-error-container: "#8C1D18"
  success: "#146C43"
  on-success: "#FFFFFF"
  success-container: "#ECF6F0"
  on-success-container: "#0B462B"
  fish-underwater-tint: "#8FD2EA"
  light-finale-cyan: "#3CC8E0"
  light-finale-violet: "#7A5CE0"
  finale-scrim: "rgba(7, 23, 36, 0.84)"
  finale-card-surface: "rgba(7, 23, 36, 0.82)"
  on-finale-muted: "#D4E1E8"
  finale-edge-mask: "#040E17"
typography:
  hero-display:
    fontFamily: Newsreader
    fontSize: 5.25rem
    fontWeight: 500
    lineHeight: 0.98
    letterSpacing: -0.03em
  hero-display-compact:
    fontFamily: Newsreader
    fontSize: 2.875rem
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: -0.025em
  brand-wordmark:
    fontFamily: Newsreader
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.01em
  heading-section:
    fontFamily: Newsreader
    fontSize: 36px
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: -0.02em
  heading-category:
    fontFamily: Newsreader
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.01em
  heading-sub:
    fontFamily: Newsreader
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.01em
  body-base:
    fontFamily: DM Sans
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0px
  body-strong:
    fontFamily: DM Sans
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: 0px
  meta-sm:
    fontFamily: DM Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: 0px
  label-sm:
    fontFamily: DM Sans
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0.01em
rounded:
  none: 0px
  xs: 2px
  sm: 4px
  md: 8px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  section-gap: 96px
  container-gutter: 24px
  container-max: 1200px
  header-height: 80px
  control-min: 48px
  control-padding: 14px
  input-padding: 12px
  prose-measure: 640px
  hero-copy-max: 544px
  catch-stage-min-height: 260px
  border-thin: 1px
  focus-ring: 2px
  focus-offset: 2px
  header-blur: 8px
motion:
  reveal-duration: 420ms
  interaction-duration: 180ms
  drawer-duration: 220ms
  message-duration: 200ms
  hero-entrance-duration: 460ms
  hero-stagger-tagline: 90ms
  hero-stagger-actions: 180ms
  stagger-step: 70ms
  stagger-max-steps: 5
  shimmer-duration: 900ms
  shimmer-delay: 160ms
  shimmer-start: -120%
  shimmer-end: 120%
  reveal-distance: 16px
  hero-entrance-distance: 14px
  drawer-offset: 8px
  message-offset: 6px
  lift-distance: 2px
  press-distance: 1px
  press-scale: 0.985
  hover-opacity: 0.86
  parallax-about-cap: 16px
  parallax-about-secondary-cap: 22px
  parallax-about-bleed: 24px
  scene-fade-in-duration: 520ms
  scene-idle-timeout: 1500ms
  scene-load-timeout: 20000ms
  scene-dpr-mobile-max: 1.5
  scene-dpr-desktop-max: 2
  scene-dpr-floor: 0.75
  scene-fps-step-threshold: 50
  scene-fps-fallback-threshold: 30
  scene-fps-fallback-duration: 3000ms
  scene-camera-fov: 38
  scene-camera-near: 0.1
  scene-camera-far: 45
  scene-camera-hero-z: 6.2
  scene-camera-catch-z: 5.0
  scene-camera-finale-z: 5.8
  scene-camera-y: 0.15
  scene-camera-tilt-max-deg: 3
  scene-camera-tilt-damping: 10
  scene-exposure: 1.08
  scene-env-intensity: 1.45
  scene-key-intensity: 2.6
  scene-hemi-intensity: 0.9
  scene-rim-intensity: 1.4
  scene-shadow-intensity: 0.65
  scene-fish-roughness: 0.34
  scene-fish-clearcoat: 0.55
  scene-fish-iridescence: 0.42
  scene-fish-fin-iridescence: 0.66
  scene-fish-eye-roughness: 0.15
  scene-fish-spot-intensity: 20
  scene-plate-roughness: 0.32
  scene-water-reflectivity: 0.58
  scene-water-flow-speed: 0.018
  scene-caustic-strength: 0.28
  scene-scroll-damping: 6.5
  scene-swim-clip-duration: 1400ms
  scene-bloom-strength: 0.2
  scene-bloom-threshold: 0.9
  scene-bloom-radius: 0.45
  scene-film-grain-intensity: 0.07
  scene-saturation-boost: 1.08
  scene-finale-shimmer-opacity: 0.42
  scene-finale-rays-opacity: 0.36
  scene-finale-cyan-intensity: 28
  scene-finale-violet-intensity: 22
  ease-out: "cubic-bezier(0.22, 1, 0.36, 1)"
  ease-in-out: "cubic-bezier(0.4, 0, 0.2, 1)"
  linear: "linear"
components:
  site-header:
    backgroundColor: "{colors.primary-frosted}"
    textColor: "{colors.on-primary}"
  mobile-drawer:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-sm}"
    padding: 16px
  coastal-story-band:
    backgroundColor: "{colors.primary-deep}"
    textColor: "{colors.on-primary}"
  coastal-canvas-stage:
    backgroundColor: "{colors.primary-transparent}"
  coastal-seam-divider:
    backgroundColor: "{colors.stage-seam}"
  coastal-sea-accent:
    backgroundColor: "{colors.accent-sea}"
  scene-ocean-material:
    backgroundColor: "{colors.sea-surface}"
  scene-ocean-refraction:
    backgroundColor: "{colors.sea-refraction}"
  scene-caustic-shimmer:
    backgroundColor: "{colors.sea-caustic}"
  scene-key-light:
    backgroundColor: "{colors.light-key-warm}"
  scene-sky-light:
    backgroundColor: "{colors.light-sky-fill}"
  scene-sea-bounce:
    backgroundColor: "{colors.light-sea-bounce}"
  scene-rim-light:
    backgroundColor: "{colors.light-rim-coastal}"
  hero-scrim:
    backgroundColor: "{colors.primary-scrim}"
  hero-scrim-clear:
    backgroundColor: "{colors.primary-transparent}"
  button-primary:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-tertiary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.sm}"
    padding: 14px
  button-primary-hover:
    backgroundColor: "{colors.tertiary-hover}"
    textColor: "{colors.on-tertiary}"
  button-secondary-hero:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.sm}"
    padding: 14px
  catch-highlight:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: 32px
  catch-stage:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.xs}"
    padding: 0px
  catch-shimmer:
    backgroundColor: "{colors.shimmer-highlight}"
  catch-tag:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.tertiary-light}"
    typography: "{typography.label-sm}"
    padding: 4px
  section-warm:
    backgroundColor: "{colors.surface-warm}"
    textColor: "{colors.on-surface}"
    padding: 64px
  map-placeholder:
    backgroundColor: "{colors.surface-mist}"
    textColor: "{colors.on-surface}"
    typography: "{typography.meta-sm}"
    rounded: "{rounded.sm}"
    padding: 24px
  map-placeholder-finale:
    backgroundColor: "{colors.finale-card-surface}"
    textColor: "{colors.on-primary}"
    typography: "{typography.meta-sm}"
    rounded: "{rounded.sm}"
    padding: 24px
  coastal-finale-band:
    backgroundColor: "{colors.primary-deep}"
    textColor: "{colors.on-primary}"
  finale-scrim:
    backgroundColor: "{colors.finale-scrim}"
  finale-surface:
    backgroundColor: "{colors.finale-card-surface}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: 24px
  finale-meta:
    backgroundColor: "{colors.primary-deep}"
    textColor: "{colors.on-finale-muted}"
    typography: "{typography.meta-sm}"
  scene-finale-cyan-light:
    backgroundColor: "{colors.light-finale-cyan}"
  scene-finale-violet-light:
    backgroundColor: "{colors.light-finale-violet}"
  scene-fish-underwater:
    backgroundColor: "{colors.fish-underwater-tint}"
  scene-finale-edge-mask:
    backgroundColor: "{colors.finale-edge-mask}"
  form-input:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-base}"
    rounded: "{rounded.sm}"
    padding: 12px
  field-focus-accent:
    backgroundColor: "{colors.tertiary}"
  success-banner:
    backgroundColor: "{colors.success-container}"
    textColor: "{colors.on-success-container}"
    typography: "{typography.body-base}"
    rounded: "{rounded.sm}"
    padding: 24px
  error-banner:
    backgroundColor: "{colors.error-container}"
    textColor: "{colors.on-error-container}"
    typography: "{typography.meta-sm}"
    rounded: "{rounded.sm}"
    padding: 12px
---

# Salt & Tide Coastal Editorial Design System

## Overview

Salt & Tide v2.1.0 extends our editorial coastal hospitality design system with living skeletal fish choreography, planar mirror hero water, and a bookended underwater finale behind Visit Us and the Footer. Rather than flat decorative icons or rigid shader-bent geometry, a rigged Three.js European sea bream swims with independent spine, tail, and fin articulation over reflective Atlantic water, dives cleanly onto a garnished stoneware plate in Catch of the Day, and returns in a deep pelagic finale below the editorial bands—all inside calm, restrained architectural typography and generous coastal spacing.

The chosen macrostructure remains **Marquee Hero + Continuous Spatial Stage**, extended in v2.1.0 with an **Abyssal Underwater Finale** bookend behind `#visit` and `<footer>` while solid middle bands (`#menu`, `#about`, `#reservations`) cover the shared viewport canvas during major scene transitions. This direction synthesizes patterns from our four foundational Inspo references plus three WI-5 atmospheric references (and studies `https://peachweb.io` strictly for 3D motion technique, with zero assets, shaders, code, or copy reused):

1. **Mirazur (`https://mirazur.fr`)** — Transitional serif display typography with high optical contrast, serene slate-coastal negative space, and unhurried culinary composure.
2. **Atomix (`https://atomixnyc.com`)** — Deep fine-dining atmospheric grounds balanced by understated coral accents and uncluttered single-line navigation.
3. **Belmond (`https://belmond.com`)** — Deep marine teal and navy horizon layering (`#0E6E6C` / `#0D2235`) paired with calm, generous section pacing.
4. **Flos (`https://flos.com`)** — Sculptural hero lighting on dark ground where the physical subject commands open negative space opposite crisp, concise left-aligned copy.
5. **Climeworks (`https://climeworks.com`)** — Deep abyssal blue-charcoal framing (`#04141C`), cyan atmospheric depth cues, and crisp spatial pacing.
6. **Criterion (`https://criterion.com`)** — Contemplative dark cinema framing with high-contrast foreground typography held effortlessly above deep atmospheric imagery.
7. **Watershed (`https://watershed.com`)** — Luminous pelagic blues, disciplined negative space, and clean typographic hierarchy across alternating light and deep grounds.

## Colors

Every foreground and UI color role meets WCAG 2.1 AA contrast (`>= 4.5:1` for normal text, `>= 3:1` for large text, focus rings, and control boundaries).

- **Abyssal Midnight (`#071724` / `primary-deep`)**: Deep coastal ground for `.coastal-story-band` (`#home` + `#catch`) and the `.coastal-finale-band` (`#visit` + `<footer>`), giving the 3D water surface, ceramic plate, and underwater finale crisp figure-ground depth.
- **Deep Sea Ink (`#0D2235` / `primary`)**: Primary dark ink on light grounds, footer fallback surface, Catch of the Day container tone, Visit Us map figure ground, and secondary hero button ground (`14.6:1` with `#F6F7F5`).
- **Pelagic Slate (`#143047` / `primary-container`)**: Elevated dark surface for hover states and subtle tonal separation inside dark coastal bands.
- **Limestone Chalk (`#F6F7F5` / `surface` & `on-primary`)**: Luminous coastal off-white for the Menu ground and primary ink across all dark marine surfaces (`16.7:1` on `#071724`, `14.6:1` on `#0D2235`, `>= 10:1` over `finale-card-surface`).
- **Warm Shell Sand (`#EFE9DF` / `surface-warm`)**: Alternating warm neutral band for About and Reservations, establishing clear vertical cadence and opaque occlusion over the shared 3D canvas.
- **Sea Mist (`#E2EBEF` / `surface-mist`)**: Light architectural fill retained for static muted accents.
- **Coastal Slate (`#465A69` / `secondary`)**: Secondary dish descriptions and metadata on light grounds (`6.6:1` on `#F6F7F5`, `5.9:1` on `#EFE9DF`).
- **Burnt Coral (`#B83E25` / `tertiary`)**: Deliberate primary CTA accent (`"Book a table"`, `"Request reservation"`), dietary callouts on light surfaces, reservation focus accent bar, and focus rings on light grounds (`5.6:1` with `#FFFFFF`, `5.2:1` on `#F6F7F5`, `4.67:1` on `#EFE9DF`). Never used for focus rings on dark ink, where contrast drops to `2.9:1`.
- **Soft Coral (`#F3A18B` / `tertiary-light`)**: Dark-surface `"Catch of the day"` marker, interactive link hover accent, and every `:focus-visible` ring across dark surfaces (skip link, header, drawer, hero, Catch of the Day, Visit Us finale, and footer, achieving `7.9:1` on `#0D2235` and `9.1:1` on `#071724`).
- **Marine, Iridescent & Finale Palette (`accent-sea`, `sea-*`, `light-*`, `fish-underwater-tint`, `finale-*`)**: Tidal Teal (`#0E6E6C`), Ocean Surface (`#0E4A5C`), Refraction Highlight (`#2D8EA0`), and Caustic Shimmer (`rgba(182, 232, 240, 0.28)`) govern the hero mirror water; Warm Coastal Key (`#FFF1DC`), Sky Fill (`#8BB8D4`), Sea Bounce (`#0B1F30`), and Coastal Rim (`#52A6B8`) drive the main three-point PBR rig; Pelagic Tint (`#8FD2EA`) cools the fish material during underwater beats; Cyan Rim (`#3CC8E0`), Violet Rim (`#7A5CE0`), Abyssal Edge Mask (`#040E17`), Finale Scrim (`rgba(7, 23, 36, 0.84)`), Finale Card Surface (`rgba(7, 23, 36, 0.82)`), and Finale Muted Ink (`#D4E1E8`, `12.6:1` on `#071724`) frame the underwater finale behind Visit Us and Footer while keeping every address, opening hour, and link cleanly legible.
- **Architectural & Semantic Neutrals**: Harbor Slate (`#637786` / `outline`), Hairline Mist (`#C9D4DC` / `outline-variant`), Stage Seam (`rgba(227, 235, 239, 0.14)`), Shimmer Highlight (`rgba(246, 247, 245, 0.16)`), Signal Crimson (`#B3261E` / `#FDECEC`), and Kelp Green (`#146C43` / `#ECF6F0`).

## Typography

Typography enforces a strict **2-family** pairing and **3-size body discipline** below the hero:

- **Headings (`Newsreader`)**: High-craft editorial serif with variable optical sizing (`6..72`). Hero `<h1>` scales smoothly via `clamp(var(--text-hero-compact), 6vw, var(--text-hero))` (`46px` to `84px` max, `-0.03em` tracking, `0.98` line-height) for commanding opening presence without overflowing the left clearing. Below the hero: navbar wordmark (`22px`, weight `600`), section `<h2>` headings (`36px`, weight `500`), menu category `<h3>` headings (`24px`, weight `600`), and About/Visit pillar `<h3>` headings (`18px`, weight `600`). The `22px` wordmark and `24px` menu category headings are the explicit exceptions to the 3-size body rule; dish names remain `18px` DM Sans so categories read as clear editorial anchors.
- **Body & UI (`DM Sans`)**: Clean humanist sans in two body sizes below the hero: `18px` (`body-base` / `body-strong`) for prose (`<= 65ch`), dish names, descriptions, nav links, and form inputs, and `14px` (`meta-sm` / `label-sm`) for prices (`font-variant-numeric: tabular-nums`), dietary labels, opening hours, and form validation feedback.
- **Sentence case**: All headings, navigation links, buttons, and dish categories use sentence case. Zero `ALL CAPS` micro-labels and zero `< 13px` text anywhere.

## Layout

- **Single Shared Fixed WebGL Stage Across Story & Finale Bands**:
  - One shared `<div class="coastal-canvas-stage" aria-hidden="true">` (`position: fixed; inset: 0; z-index: 1; pointer-events: none; overflow: hidden;`) backs both `.coastal-story-band` (`#home` + `#catch`) at the top of the page and `.coastal-finale-band` (`#visit` + `<footer>`) at the bottom, while keeping `<header>`, `<main>`, and `<footer>` valid top-level landmarks.
  - Solid opaque middle editorial bands (`#menu` `#F6F7F5`, `#about` `#EFE9DF`, `#reservations` `#EFE9DF`) sit at `position: relative; z-index: 4` with opaque backgrounds, completely covering the fixed canvas during mid-page reading so major scene switches (camera depth jump, hiding the ceramic plate, activating the underwater finale backdrop and cyan/violet rim lights) execute invisibly behind solid page sections.
  - **Desktop (`>= 1200px`) & Tablet (`>= 768px`)**: Hero copy (`<h1>`, one-line tagline, primary/secondary CTAs) anchors into the lower-left clearing (`max-width: 544px`), keeping the upper and right coastal ocean (`~52%` viewport width) unobstructed for the swimming 3D fish and its water reflection. In `#catch`, `.catch-copy` stays in the left column while `.catch-stage` occupies the right column, projecting its live DOM bounding rect into Three.js world space. In `#visit` and `<footer>`, readable translucent scrims (`finale-card-surface`) hold the address, hours, phone/WhatsApp links, and map region cleanly above the underwater finale stage.
  - **Mobile (`375px` & `390px`)**: Hero copy anchors cleanly in the lower half with a localized bottom scrim while the upper `42%` ocean stage frames the swimming fish and its planar water reflection; `#catch` stacks `.catch-copy` (protected by a localized `primary-frosted` scrim) above a `>= 260px`-tall `.catch-stage` container so the 3D fish and plate never reduce text, price, or button contrast; `#visit` and `<footer>` keep all contact links, brand, address, and hours on dark frosted plates (`finale-surface`, `>= 10:1` contrast) while the fish swims softly in open water corridors.
- **Container & Vertical Rhythm**: Centered `1200px` (`75rem`) column with `24px` horizontal gutter on mobile and `48px` from `768px`, paired with `64px` / `96px` section vertical padding declared separately from container `padding-inline`.
- **Below-the-Fold Editorial Grids**: 2-column Menu grid from `768px`, 2-column asymmetric About & Visit grids from `768px`, and 2-column Reservations layout from `1200px`. Zero horizontal overflow (`scrollWidth <= clientWidth`) at `375`, `390`, `768`, and `1280` px.

## Elevation & Depth

- **Spatial Layering Across the Viewport**:
  - `z-index: 0`: Static hero coastal poster `<img>` (`fetchpriority="high"`, `opacity: 1` at initial paint for sub-second mobile LCP) inside `#home`.
  - `z-index: 1`: Single fixed viewport WebGL `<canvas>` inside `.coastal-canvas-stage` (`aria-hidden="true"`, `pointer-events: none`), fading in cleanly via `opacity` (`520ms`) only after models decode and `compileAsync` completes.
  - `z-index: 2`: Localized directional edge scrims (`primary-scrim` to `primary-transparent` on `#home`; `finale-scrim` on `#visit` + `<footer>`) ensuring WCAG AA contrast behind foreground copy without darkening open water corridors.
  - `z-index: 3`: Foreground hero typography, CTAs, `#catch` copy and static fallback visual inside `.catch-stage`, `#visit` details/map card, and `<footer>` links.
  - `z-index: 4`: Solid opaque middle editorial bands (`#menu` on `#F6F7F5`, `#about` and `#reservations` on `#EFE9DF`), `1px` `#C9D4DC` hairlines, and clipped scroll depth in About frames—completely occluding the `z-index: 1` WebGL canvas whenever scrolled between `#catch` and `#visit`.
  - `z-index: 10`: Sticky `.site-header` (`rgba(7, 23, 36, 0.94)` frosted backdrop on scroll).
  - `z-index: 20`: `.skip-link` on keyboard focus.

## Shapes

Restrained **architectural crispness**:
- Buttons, inputs, reservation form surface, map container, and status banners use `4px` (`rounded.sm`).
- Photographs and `.catch-stage` use `0px` (`rounded.none`) or `2px` (`rounded.xs`).
- Zero floating pill chips, zero HUD badges, zero orbit-control toolbars, and zero arcade overlays over the 3D scene.

## Motion & Micro-interaction

Every CSS transition and keyframe uses **compositor-safe `transform` and `opacity` only**. Every timing, camera, lighting, material, post-processing, adaptive-resolution, and trajectory parameter is tokenized in `motion` and mirrored to CSS custom properties in `src/styles/tokens.css`.

- **Deferred 3D Loading & Preserved LCP**: Static hero poster renders immediately at `opacity: 1` (with a `1px` top inset so the poster remains eligible for browser LCP selection behind the header scrim), and hero typography enters via compositor-only `transform` without starting at `opacity: 0`. Dynamic `import()` for Three.js, `sea-bream-rigged.glb`, `ceramic-plate.glb`, and the finale backdrop awaits both `window` `load` and hero entrance settlement (with a `1500ms` post-load fallback timeout) or first scroll, and aborts cleanly after `20000ms` if stalled.
- **Two-Layer Skeletal Swim & `fishRig` Architecture**:
  - `public/models/sea-bream-rigged.glb` embeds a 12-bone spine chain (`Spine_00`..`Spine_11` from head to tail fork, plus optional pectoral/dorsal fin flutter bones) and a seamless `1.4 s` (`1400ms`) looping `Swim` `AnimationClip` driven continuously by Three.js `AnimationMixer`. The WI-4 GPU vertex swim shader (`onBeforeCompile`) is completely removed.
  - A parent `fishRig` `THREE.Group` carries the skinned fish along the keyframed scroll timeline, smoothed with frame-rate-independent exponential damping (`scroll-damping: 6.5`) over native browser scrolling (zero scroll-jacking). Every keyframe reverses deterministically when scrolling back up.
- **Camera, Lighting, Physical Materials, & Mirror Water**:
  - Perspective camera (`fov: 38°`, `near: 0.1`, `far: 45`, `y: 0.15`, dolly `z: 6.2 → 5.0 → 5.8` across hero, plate, and finale), `ACESFilmicToneMapping` (`exposure: 1.08`), `SRGBColorSpace`. Desktop fine-pointer viewports (`prefers-reduced-motion: no-preference`) add bounded camera mouse tilt (`<= 3°` pitch/yaw, damped at `lambda = 10`, ~`0.3 s` settle); touch devices (`pointer: coarse` / touch) and reduced-motion keep `0°` offset.
  - Procedural `RoomEnvironment` PMREM (`scene.environmentIntensity: 1.45`), coastal three-point rig (`HemisphereLight` `0.9`, warm key `DirectionalLight` `2.6` with `1024×1024` `PCFShadowMap` at `0.65`, coastal rim `1.4`), plus a `SpotLight` (`intensity: 20`) parented to `fishRig` so the fish remains sculpted throughout every dive and turn.
  - Fish materials (`MeshPhysicalMaterial`): body `roughness: 0.34`, `clearcoat: 0.55`, `iridescence: 0.42`, tinted smoothly toward `#8FD2EA` (`fish-underwater-tint`) while submerged; fins `iridescence: 0.66` with desktop-only optical `transmission`; eyes glossy `roughness: 0.15` and iridescent.
  - Hero mirror water uses a planar `Reflector` + `Water2`-style dual-normal flow-map shader (`reflectivity: 0.58`, `flowSpeed: 0.018`) reflecting the swimming fish in `#home`, replacing `ocean-surface.glb` (plus a subtle inverted surface sheen from below during the early dive).
- **Underwater Finale & Desktop-Only Post-Processing**:
  - Behind `#visit` and `<footer>`, a flat unlit rendered sea backdrop (`1.18×` viewport overscan framed by `#040E17` abyssal edge masks so borders never show) layers lightweight GLSL light-shimmer (`0.42`) and diagonal sun-ray (`0.36`) quads, cyan (`#3CC8E0`, `28`) and violet (`#7A5CE0`, `22`) rim `PointLight`s, and sparse drifting particles (`48` mobile / `84` desktop) while the fish swims calmly in.
  - On desktop viewports (`>= 768px` and `pointer: fine`), `EffectComposer` applies subtle bloom (`strength: 0.2`, `threshold: 0.9`, `radius: 0.45`), `7%` film grain (`0.07`), `+8%` saturation boost (`1.08`), and `OutputPass`; mobile renders directly to the framebuffer to preserve `60 fps`.
- **Scroll Choreography Keyframe Table** (story local `p ∈ [0, 1]` over `#home`→`#catch`, global `g ∈ [0, 1]`, finale local `f ∈ [0, 1]` over `#visit`→`<footer>`):

| Global % | Domain & Local Progress | Fish Position `(x, y, z)` Desktop / Mobile | Fish Rotation `(pitch, yaw, roll)` deg | Fish Scale Mult | Camera `(x, y, z)` & LookAt Y | Underwater Tint | Swim Weight | Water / Finale Opacity | Easing & Beat |
|---|---|---|---|---:|---|---:|---:|---|---|
| `0%` | Story `p = 0.00` | `(+1.55, -0.05, 0.28)` / `(+0.04, +0.20, 0.28)` | `(0°, +94°, 0°)` | `1.32 → 1.00` (first `1%` settle) | `(0, 0.15, 6.20)` → `y = 0.00` | `0.00` | `1.00` | Water `1.00` / Finale `0.00` | Ease-out entrance over mirror water |
| `2%–8%` | Story `p = 0.02 → 0.20` | Drift `(+1.55 → +0.92, -0.05 → -0.02, 0.28 → 0.44)` / `(+0.04 → 0.00, +0.20 → +0.14, 0.28 → 0.40)` | `(2°, +94° → +84°, -4°)` | `1.00` | `(0, 0.15, 6.20)` → `y = 0.00` | `0.00` | `1.00` | Water `1.00 → 0.86` / Finale `0.00` | Calm horizontal drift with crisp reflection |
| `8%–16%` | Story `p = 0.20 → 0.42` | Dive `(+0.92 → +0.42, -0.02 → -0.34, 0.44 → 0.78)` / `(0.00 → +0.18, +0.14 → -0.14, 0.40 → 0.72)` | `(+18°, +84° → +62°, -34°)` | `1.24 → 1.04` (Pulse 1) | `(0, 0.15 → -0.05, 6.20 → 5.65)` → `y = -0.10` | `0.00 → 0.65` | `1.00` | Water `0.86 → 0.20` / Finale `0.00` | Smooth dive, restrained roll, underwater tint in |
| `16%–26%` | Story `p = 0.42 → 0.68` | Arc to `.catch-stage` (`+0.42 → plateX * 0.7`, `-0.34 → plateY + 0.26`, `0.78 → 0.45`) | `(+10° → -6°, +62° → +88°, -34° → -12°)` | `1.18 → 1.00` (Pulse 2) | `(0, -0.05 → 0.15, 5.65 → 5.20)` → `y = 0.00` | `0.65 → 0.00` | `1.00 → 0.85` | Water `0.20 → 0.00` / Finale `0.00` | Rise out of water, plate emerges, tint clears |
| `26%–34%` | Story `p = 0.68 → 0.88` | Glide to `(plateX, plateY + 0.06, 0.08)` | `(-6° → +22°, +88° → +90°, -12° → -78°)` | `1.00` (mapped to `plateScale * 0.72`) | `(0, 0.15, 5.20 → 5.00)` → `y = 0.00` | `0.00` | `0.85 → 0.00` | Water `0.00` / Finale `0.00` | Controlled glide & bank onto stoneware plate |
| `34%–38%` | Story `p = 0.88 → 1.00` | Settled `(plateX, plateRestY, 0.04)` | `(+25°, +90°, -81°)` | `1.00` (plated fit) | `(0, 0.15, 5.00)` → `y = 0.00` | `0.00` | `0.00` | Water `0.00` / Finale `0.00` | Resting on garnished plate in Catch of the Day |
| `38%–78%` | Occluded Curtain | Hidden behind `#menu`, `#about`, `#reservations` (`z-index: 4`) | — | — | Switches cleanly while occluded | `0.00 → 0.80` | `0.00` (paused) | Water `0.00` / Finale `0.00 → 1.00` | Solid sections cover canvas; rAF loop pauses |
| `78%–88%` | Finale `f = 0.00 → 0.45` | Entry `(-1.55 → +1.15, -0.42 → -0.24, -0.45 → 0.25)` / `(-0.95 → +0.16, +0.22 → +0.34, -0.25 → 0.25)` | `(+4°, -95°, +5°)` | `0.94 → 1.08` | `(0, 0.05, 5.80)` → `y = 0.00` | `0.80` | `0.85` | Water `0.00` / Finale `1.00` | Calm pelagic swim entry behind Visit Us |
| `88%–100%` | Finale `f = 0.45 → 1.00` | Turn `(+1.15 → +0.42, -0.24 → -0.32, 0.25 → 0.55)` / `(+0.16 → +0.04, +0.34 → +0.54, 0.25 → 0.48)` | `(-3°, -95° → -32°, 0°)` | `1.08 → 1.15` | `(0, 0.05 → 0.00, 5.80 → 5.60)` → `y = 0.00` | `0.85` | `0.80` | Water `0.00` / Finale `1.00` | Final slow turn toward viewer above Footer links |

- **Adaptive Resolution, Eligibility & Runtime Safety Net**:
  - Render scale starts at `Math.min(devicePixelRatio, 1.5)` on mobile and `Math.min(devicePixelRatio, 2)` on desktop, stepping down smoothly when rolling average FPS drops below `50` down to a `0.75` floor (never exceeding the active cap).
  - Initial static fallback applies when WebGL is unavailable, `navigator.deviceMemory <= 2`, `navigator.connection?.saveData === true`, or `prefers-reduced-motion: reduce` is active (never rejecting `hardwareConcurrency <= 4` phones at load). If sustained FPS stays below `30 fps` for `3000ms` even at the `0.75` render-scale floor, the runtime cleanly disposes WebGL and activates the static fallback with `0.00` CLS.
  - Rendering pauses immediately whenever `.coastal-story-band`, `#visit`, and `<footer>` are all off-screen / occluded by middle sections (`IntersectionObserver`) or when `document.hidden === true`.
- **Preserved v1.1.0 UI Motion**: Ordered hero entrance (`0ms`/`90ms`/`180ms` stagger, `460ms`, cancelled on focus), one-shot `.reveal` staggers (`420ms`, `70ms` step capped at `5`), one-shot `.catch-shimmer` (`900ms`, `160ms` delay), clipped About image depth (`±16px` / `±22px`), `220ms` mobile drawer transition with synchronous `inert` / `aria-hidden`, and `180ms`/`200ms` form focus bar and status feedback.

## Voice & Content Strategy

- **Natural, Appetising, Direct**: Provenance-first coastal descriptions (day-boat hake, cold-water oysters, sea herbs). Zero filler (*"elevate"*, *"seamless"*, *"reimagined"*), zero em-dashes in generated UI copy, and zero lorem ipsum.
- **No Pre-Heading Eyebrows or Fake Telemetry**: Every section opens directly with `<h1>` or `<h2>`. Zero `.eyebrow` kickers, zero `01`/`02` numbering prefixes, and zero `"SCROLL"` / `"3D LIVE"` overlays.

## Components

- **Sticky Header & Mobile Drawer**: Single-line top bar floating cleanly over `#home` (`y = 0`), fading in its `rgba(7, 23, 36, 0.94)` blurred backdrop on scroll. Collapses `< 768px` into an accessible toggle with synchronous `aria-expanded`, `inert`, `aria-hidden`, `Escape` dismissal, and focus restoration.
- **Continuous Coastal 3D Band (`#home` + `#catch`)**: Shared dark marine band pairing the immediate LCP hero poster, decorative sticky WebGL `<canvas>` (`aria-hidden="true"`, `pointer-events: none`), localized copy scrims (including `.catch-copy` `primary-frosted` backing during mobile dive), `<h1>` + tagline + primary/secondary CTAs, and the Catch of the Day split grid (`.catch-copy` + `.catch-stage` framing the 3D ceramic plate or its static WebP/AVIF plated fallback).
- **Menu Grid**: Seven category groups from `src/data/menu.json` with `24px` Newsreader `600` headings, `1px` `#C9D4DC` rules, and non-interactive dish rows (`18px` DM Sans names, `tabular-nums` prices, readable dietary markers).
- **About Editorial Band**: Warm Shell Sand (`#EFE9DF`) band with two clipped `.about-frame` photographic containers (`±16px` / `±22px` depth) and three staggered `.about-pillar` stories.
- **Reservation Form & States**: Native `<form novalidate>` preserving every field, validation rule, `aria-invalid`/`aria-describedby` synchronous feedback, `submitReservationRequest`, and accessible status banners.
- **Visit Us & Footer (`#visit` + `<footer>`)**: Address, opening hours, `tel:` and `https://wa.me/` links, and coastal map region sit over `.coastal-finale-band` (`#071724`) on translucent dark scrim/card surfaces (`finale-surface` on `#visit` and `<footer>` + extended `finale-scrim` behind headings) above the shared WebGL underwater finale (flat rendered sea backdrop, shimmer/sun-ray shaders, cyan & violet rim lights, drifting particles, and swimming sea bream), maintaining `>= 10:1` WCAG AA text contrast and full link/button accessibility.

## Do's and Don'ts

- **Do** take every color, typography, spacing, radius, motion, and 3D scene parameter from `DESIGN.md` via `src/styles/tokens.css`.
- **Do** rig `sea-bream.glb` deterministically via a committed build-time `@gltf-transform` script (`scripts/rig-fish.mjs`) and bake a seamless `1.2–1.6 s` `AnimationClip` rather than bending vertices in a GPU swim shader.
- **Do** keep the WebGL `<canvas>` strictly decorative (`aria-hidden="true"`, `pointer-events: none`), pause rendering behind opaque middle bands (`#menu`, `#about`, `#reservations`) or when `document.hidden`, and dispose all GPU, skeleton, mixer, mirror-water, and post-processing resources cleanly on teardown or context loss.
- **Do** serve static fallbacks (hero poster, `plated-catch-fallback.{avif,webp}`, clean high-contrast static `#visit` / `<footer>`) whenever WebGL, `deviceMemory <= 2`, `saveData`, `prefers-reduced-motion: reduce`, or sustained `< 30 fps` at `0.75` render scale precludes live 3D.
- **Don't** copy, download, hotlink, or reuse any 3D models, textures, HDRs, videos, images, shaders, code, or copy from `peachweb.io` (technique only).
- **Don't** fall back to hand-drawn SVG fish icons, primitive Three.js placeholder meshes, per-section WebGL canvases, orbit controls, scroll-jacking, or game-like HUD chrome.
- **Don't** let the 3D scene cover text, prices, buttons, contact links, or `:focus-visible` outlines, or drop below WCAG AA contrast at any scroll depth or viewport width.
- **Don't** hardcode restaurant details, menu items, or Catch of the Day copy outside `src/data/site.json` and `src/data/menu.json`.
