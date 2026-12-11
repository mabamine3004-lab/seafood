---
version: alpha
name: Salt & Tide Coastal Editorial
description: v2.0.0 design system for an immersive 3D coastal seafood restaurant website, pairing Abyssal Midnight, Deep Sea Ink, Limestone Chalk, Warm Shell Sand, and Burnt Coral with Newsreader serif headings, DM Sans body typography, and Three.js sea-to-plate 3D scene tokens.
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
  scene-dpr-max: 2
  scene-camera-fov: 38
  scene-camera-near: 0.1
  scene-camera-far: 45
  scene-camera-hero-z: 6.2
  scene-camera-catch-z: 5.0
  scene-camera-y: 0.15
  scene-exposure: 1.08
  scene-env-intensity: 0.72
  scene-key-intensity: 2.6
  scene-hemi-intensity: 0.9
  scene-rim-intensity: 1.4
  scene-shadow-intensity: 0.65
  scene-fish-roughness: 0.34
  scene-fish-clearcoat: 0.55
  scene-plate-roughness: 0.32
  scene-water-roughness: 0.12
  scene-water-fresnel: 0.45
  scene-caustic-strength: 0.28
  scene-scroll-damping: 7.5
  scene-swim-frequency: 3.4
  scene-swim-amplitude: 0.14
  scene-journey-water-exit-start: 0.22
  scene-journey-water-exit-end: 0.58
  scene-journey-arc-peak: 0.48
  scene-journey-plate-settle: 0.88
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

Salt & Tide v2.0.0 is an editorial coastal hospitality design system built around a continuous, real-time 3D sea-to-plate centerpiece rather than flat decorative icons or disconnected dish photography. It frames a realistic Three.js coastal scene—a wild fish swimming through sunlit Atlantic swells before arriving onto a garnished ceramic plate in Catch of the Day—inside calm, restrained architectural typography and generous coastal spacing.

The chosen macrostructure is **Marquee Hero + Continuous Spatial Stage**: a full-bleed dark coastal viewport opens directly into live ocean atmosphere with left-weighted editorial typography and an unobstructed spatial corridor on the right, transitioning seamlessly into Catch of the Day within one shared WebGL stage before giving way to luminous Limestone Chalk and Warm Shell Sand editorial bands below. This direction synthesizes patterns from four curated Inspo references:

1. **Mirazur (`https://mirazur.fr`)** — Transitional serif display typography with high optical contrast, serene slate-coastal negative space, and unhurried culinary composure.
2. **Atomix (`https://atomixnyc.com`)** — Deep fine-dining atmospheric grounds balanced by understated coral accents and uncluttered single-line navigation.
3. **Belmond (`https://belmond.com`)** — Deep marine teal and navy horizon layering (`#0E6E6C` / `#0D2235`) paired with calm, generous section pacing.
4. **Flos (`https://flos.com`)** — Sculptural hero lighting on dark ground where the physical subject commands open negative space opposite crisp, concise left-aligned copy.

## Colors

Every foreground and UI color role meets WCAG 2.1 AA contrast (`>= 4.5:1` for normal text, `>= 3:1` for large text, focus rings, and control boundaries).

- **Abyssal Midnight (`#071724` / `primary-deep`)**: Deep coastal ground for the unified `.coastal-story-band` (`#home` + `#catch`), giving the 3D ocean surface, specular highlights, and ceramic plate crisp figure-ground depth.
- **Deep Sea Ink (`#0D2235` / `primary`)**: Primary dark ink on light grounds, footer surface, Catch of the Day container tone, and secondary hero button ground (`14.6:1` with `#F6F7F5`).
- **Pelagic Slate (`#143047` / `primary-container`)**: Elevated dark surface for hover states and subtle tonal separation inside dark coastal bands.
- **Limestone Chalk (`#F6F7F5` / `surface` & `on-primary`)**: Luminous coastal off-white for the Menu and Visit Us grounds and primary ink across dark marine surfaces (`16.7:1` on `#071724`, `14.6:1` on `#0D2235`).
- **Warm Shell Sand (`#EFE9DF` / `surface-warm`)**: Alternating warm neutral band for About and Reservations, establishing clear vertical cadence without heavy card frames.
- **Sea Mist (`#E2EBEF` / `surface-mist`)**: Architectural fill for the coastal map figure and secondary muted blocks.
- **Coastal Slate (`#465A69` / `secondary`)**: Secondary dish descriptions, metadata, and opening hours (`6.6:1` on `#F6F7F5`, `5.9:1` on `#EFE9DF`).
- **Burnt Coral (`#B83E25` / `tertiary`)**: Deliberate primary CTA accent (`"Book a table"`, `"Request reservation"`), dietary callouts on light surfaces, reservation focus accent bar, and focus rings on light grounds (`5.6:1` with `#FFFFFF`, `5.2:1` on `#F6F7F5`, `4.67:1` on `#EFE9DF`). Never used for focus rings on dark ink, where contrast drops to `2.9:1`.
- **Soft Coral (`#F3A18B` / `tertiary-light`)**: Dark-surface `"Catch of the day"` marker and every `:focus-visible` ring across dark surfaces (skip link, header, drawer, hero, Catch of the Day, and footer, achieving `7.9:1` on `#0D2235` and `9.1:1` on `#071724`).
- **Marine & 3D Lighting Palette (`accent-sea`, `sea-*`, `light-*`)**: Tidal Teal (`#0E6E6C`), Ocean Surface (`#0E4A5C`), Refraction Highlight (`#2D8EA0`), and Caustic Shimmer (`rgba(182, 232, 240, 0.28)`) govern the 3D ocean material and Fresnel refraction; Warm Coastal Key (`#FFF1DC`), Sky Fill (`#8BB8D4`), Sea Bounce (`#0B1F30`), and Coastal Rim (`#52A6B8`) drive the three-point PBR lighting rig.
- **Architectural & Semantic Neutrals**: Harbor Slate (`#637786` / `outline`), Hairline Mist (`#C9D4DC` / `outline-variant`), Stage Seam (`rgba(227, 235, 239, 0.14)`), Shimmer Highlight (`rgba(246, 247, 245, 0.16)`), Signal Crimson (`#B3261E` / `#FDECEC`), and Kelp Green (`#146C43` / `#ECF6F0`).

## Typography

Typography enforces a strict **2-family** pairing and **3-size body discipline** below the hero:

- **Headings (`Newsreader`)**: High-craft editorial serif with variable optical sizing (`6..72`). Hero `<h1>` scales smoothly via `clamp(var(--text-hero-compact), 6vw, var(--text-hero))` (`46px` to `84px` max, `-0.03em` tracking, `0.98` line-height) for commanding opening presence without overflowing the left clearing. Below the hero: navbar wordmark (`22px`, weight `600`), section `<h2>` headings (`36px`, weight `500`), menu category `<h3>` headings (`24px`, weight `600`), and About/Visit pillar `<h3>` headings (`18px`, weight `600`). The `22px` wordmark and `24px` menu category headings are the explicit exceptions to the 3-size body rule; dish names remain `18px` DM Sans so categories read as clear editorial anchors.
- **Body & UI (`DM Sans`)**: Clean humanist sans in two body sizes below the hero: `18px` (`body-base` / `body-strong`) for prose (`<= 65ch`), dish names, descriptions, nav links, and form inputs, and `14px` (`meta-sm` / `label-sm`) for prices (`font-variant-numeric: tabular-nums`), dietary labels, opening hours, and form validation feedback.
- **Sentence case**: All headings, navigation links, buttons, and dish categories use sentence case. Zero `ALL CAPS` micro-labels and zero `< 13px` text anywhere.

## Layout

- **Continuous Coastal 3D Band (`.coastal-story-band`)**: `#home` and `#catch` share one dark marine wrapper containing a single sticky `100svh` WebGL stage (`z-index: 1`) behind localized readability scrims (`z-index: 2`) and foreground copy (`z-index: 3`).
  - **Desktop (`>= 1200px`) & Tablet (`>= 768px`)**: Hero copy (`<h1>`, one-line tagline, primary/secondary CTAs) anchors into the lower-left clearing (`max-width: 544px`), keeping the upper and right coastal ocean (`~52%` viewport width) unobstructed for the swimming 3D fish. In `#catch`, `.catch-copy` stays in the left column while `.catch-stage` occupies the right column, projecting its live DOM bounding rect into Three.js world space so the 3D ceramic plate and landed fish sit cleanly inside `.catch-stage`.
  - **Mobile (`375px` & `390px`)**: Hero copy anchors cleanly in the lower half with a localized bottom scrim while the upper `42%` ocean stage frames the swimming fish; `#catch` stacks `.catch-copy` above a `>= 260px`-tall `.catch-stage` container so the 3D plate never touches text, prices, or buttons.
- **Container & Vertical Rhythm**: Centered `1200px` (`75rem`) column with `24px` horizontal gutter on mobile and `48px` from `768px`, paired with `64px` / `96px` section vertical padding declared separately from container `padding-inline`.
- **Below-the-Fold Editorial Grids**: 2-column Menu grid from `768px`, 2-column asymmetric About & Visit grids from `768px`, and 2-column Reservations layout from `1200px`. Zero horizontal overflow (`scrollWidth <= clientWidth`) at `375`, `390`, `768`, and `1280` px.

## Elevation & Depth

- **Spatial Layering inside `.coastal-story-band`**:
  - `z-index: 0`: Static hero coastal poster `<img>` (`fetchpriority="high"`, `opacity: 1` at initial paint for sub-second mobile LCP).
  - `z-index: 1`: Single sticky WebGL `<canvas>` (`aria-hidden="true"`, `pointer-events: none`), fading in cleanly via `opacity` (`520ms`) only after models decode and `compileAsync` completes.
  - `z-index: 2`: Localized directional edge scrims (`primary-scrim` to `primary-transparent`) ensuring WCAG AA contrast behind hero copy without darkening the open 3D water corridor.
  - `z-index: 3`: Foreground hero typography, CTAs, `#catch` copy, and static fallback visual inside `.catch-stage`.
  - `z-index: 10`: Sticky `.site-header` (`rgba(7, 23, 36, 0.94)` frosted backdrop on scroll).
  - `z-index: 20`: `.skip-link` on keyboard focus.
- **Below the Fold**: Depth relies on crisp tonal alternation (`#071724` → `#F6F7F5` → `#EFE9DF` → `#F6F7F5` → `#0D2235`), `1px` `#C9D4DC` hairlines, and clipped scroll depth in About frames rather than heavy drop shadows.

## Shapes

Restrained **architectural crispness**:
- Buttons, inputs, reservation form surface, map container, and status banners use `4px` (`rounded.sm`).
- Photographs and `.catch-stage` use `0px` (`rounded.none`) or `2px` (`rounded.xs`).
- Zero floating pill chips, zero HUD badges, zero orbit-control toolbars, and zero arcade overlays over the 3D scene.

## Motion & Micro-interaction

Every CSS transition and keyframe uses **compositor-safe `transform` and `opacity` only**. Every timing, camera, lighting, material, and trajectory parameter is tokenized in `motion` and mirrored to CSS custom properties in `src/styles/tokens.css`.

- **Deferred 3D Loading & Preserved LCP**: Static hero poster renders immediately at `opacity: 1` (with a `1px` top inset so the poster remains eligible for browser LCP selection behind the header scrim), and hero typography enters via compositor-only `transform` without starting at `opacity: 0`. Dynamic `import()` for Three.js and Meshy GLB models waits until both `window` `load` and hero entrance settlement complete (with a `1500ms` post-load fallback timeout) or the visitor begins scrolling, and aborts cleanly after `20000ms` if stalled.
- **3D Camera, Lighting, & Material Rig**:
  - Perspective camera (`fov: 38°`, `near: 0.1`, `far: 45`, `y: 0.15`, dolly `z: 6.2 → 5.0` from hero ocean to plated closeup), `ACESFilmicToneMapping` (`exposure: 1.08`), `SRGBColorSpace`, `dpr` capped at `2`.
  - Procedural `RoomEnvironment` PMREM (`scene.environmentIntensity: 0.72`) plus 3-light coastal rig: `HemisphereLight` (`#8BB8D4` / `#0B1F30`, `0.9`), warm key `DirectionalLight` (`#FFF1DC`, `2.6`, single `1024×1024` `PCFShadowMap` at `0.65` shadow intensity), and coastal rim `DirectionalLight` (`#52A6B8`, `1.4`).
  - Material targets: fish `roughness: 0.34` with subtle wet clearcoat (`0.55`); ceramic plate matte-satin glaze `roughness: 0.32`; ocean surface `roughness: 0.12`, Fresnel specular refraction (`0.45`), and caustic shimmer (`0.28`).
- **Scroll-Driven Sea-to-Plate Journey (`scrollProgress` 0 → 1)**:
  - `0.00`: Fish swims in the open hero sea (`swim-frequency: 3.4`, `swim-amplitude: 0.14`) above sunlit, refracting water.
  - `0.22–0.58`: Ocean surface recedes smoothly (`water-exit-start` → `water-exit-end`) while the fish arcs (`arc-peak: 0.48`) along the right/center corridor toward Catch of the Day without covering copy or controls.
  - `0.88–1.00`: Swim undulation tapers smoothly to zero as the fish settles squarely onto the DOM-projected center of the 3D ceramic plate inside `.catch-stage`, remaining plated for all downward scroll (`>= 1`).
  - Damped interpolation (`scroll-damping: 7.5`) tracks native browser scroll deterministically forward and backward without scroll-jacking, and pauses `requestAnimationFrame` immediately when `.coastal-story-band` leaves the viewport (`IntersectionObserver`) or `document.hidden` becomes `true`.
- **Capability & Reduced-Motion Fallbacks**: If WebGL is unavailable, `navigator.deviceMemory <= 2`, `navigator.hardwareConcurrency <= 4`, `navigator.connection?.saveData === true`, `prefers-reduced-motion: reduce`, or a model load / `webglcontextlost` failure occurs, Three.js never loads (or disposes cleanly) and `.catch-stage` displays a static high-resolution WebP/AVIF render generated from the exact same 3D plated-fish scene.
- **Preserved v1.1.0 UI Motion**: Ordered hero entrance (`0ms`/`90ms`/`180ms` stagger, `460ms`, cancelled on focus), one-shot `.reveal` staggers (`420ms`, `70ms` step capped at `5`), one-shot `.catch-shimmer` (`900ms`, `160ms` delay), clipped About image depth (`±16px` / `±22px`), `220ms` mobile drawer transition with synchronous `inert` / `aria-hidden`, and `180ms`/`200ms` form focus bar and status feedback.

## Voice & Content Strategy

- **Natural, Appetising, Direct**: Provenance-first coastal descriptions (day-boat hake, cold-water oysters, sea herbs). Zero filler (*"elevate"*, *"seamless"*, *"reimagined"*), zero em-dashes in generated UI copy, and zero lorem ipsum.
- **No Pre-Heading Eyebrows or Fake Telemetry**: Every section opens directly with `<h1>` or `<h2>`. Zero `.eyebrow` kickers, zero `01`/`02` numbering prefixes, and zero `"SCROLL"` / `"3D LIVE"` overlays.

## Components

- **Sticky Header & Mobile Drawer**: Single-line top bar floating cleanly over `#home` (`y = 0`), fading in its `rgba(7, 23, 36, 0.94)` blurred backdrop on scroll. Collapses `< 768px` into an accessible toggle with synchronous `aria-expanded`, `inert`, `aria-hidden`, `Escape` dismissal, and focus restoration.
- **Continuous Coastal 3D Band (`#home` + `#catch`)**: Shared dark marine band pairing the immediate LCP hero poster, decorative sticky WebGL `<canvas>` (`aria-hidden="true"`, `pointer-events: none`), localized copy scrims, `<h1>` + tagline + primary/secondary CTAs, and the Catch of the Day split grid (`.catch-copy` + `.catch-stage` framing the 3D ceramic plate or its static WebP/AVIF plated fallback).
- **Menu Grid**: Seven category groups from `src/data/menu.json` with `24px` Newsreader `600` headings, `1px` `#C9D4DC` rules, and non-interactive dish rows (`18px` DM Sans names, `tabular-nums` prices, readable dietary markers).
- **About Editorial Band**: Warm Shell Sand (`#EFE9DF`) band with two clipped `.about-frame` photographic containers (`±16px` / `±22px` depth) and three staggered `.about-pillar` stories.
- **Reservation Form & States**: Native `<form novalidate>` preserving every field, validation rule, `aria-invalid`/`aria-describedby` synchronous feedback, `submitReservationRequest`, and accessible status banners.
- **Visit Us & Footer**: Address, opening hours, `tel:` and `https://wa.me/` links, clearly labelled Sea Mist coastal map figure, and Deep Sea Ink footer.

## Do's and Don'ts

- **Do** take every color, typography, spacing, radius, motion, and 3D scene parameter from `DESIGN.md` via `src/styles/tokens.css`.
- **Do** source every 3D mesh asset (fish, ceramic plate with garnish, ocean surface) from Meshy, compress them via `gltf-transform`, and verify Three.js APIs against `context7`.
- **Do** keep the WebGL `<canvas>` strictly decorative (`aria-hidden="true"`, `pointer-events: none`), pause rendering off-screen or when `document.hidden`, and dispose all GPU resources cleanly on teardown or context loss.
- **Do** serve a static plated-fish WebP/AVIF render from the same 3D scene whenever WebGL, hardware capability, Data Saver, or `prefers-reduced-motion: reduce` precludes live 3D.
- **Don't** fall back to hand-drawn SVG fish icons, primitive Three.js placeholder meshes, per-section WebGL canvases, orbit controls, or game-like HUD chrome.
- **Don't** let the 3D scene cover text, prices, buttons, or `:focus-visible` outlines, or drop below WCAG AA contrast at any scroll depth or viewport width.
- **Don't** hardcode restaurant details, menu items, or Catch of the Day copy outside `src/data/site.json` and `src/data/menu.json`.
