# Salt & Tide seafood restaurant website

A fast, responsive, single-page restaurant website built with Vite, vanilla TypeScript and static HTML rendering. The restaurant name, contact details, photography, menu, prices and daily catch are editable without changing components.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. If your npm environment is configured to omit development dependencies, run `npm install --include=dev` instead.

## Test and build

```sh
npm test
npm run lint:design
npm run build
npm run preview
```

- `npm test` runs the Vitest unit and DOM interaction suite.
- `npm run lint:design` checks `DESIGN.md`, including token references and color contrast.
- `npm run build` typechecks the project and writes the deployable static site to `dist/`.
- `npm run preview` serves that production folder locally. Deploy the contents of `dist/` to any static host; no application server or paid service is required.
- `npm run rig:fish` deterministically rigs `public/models/sea-bream.glb` into `public/models/sea-bream-rigged.glb` (`scripts/rig-fish.mjs`) with a 12-bone spine chain, 3 fin flutter bones, and a baked `1.4 s` looping `Swim` clip.
- `npm run render:finale-backdrop` renders our pelagic underwater finale backdrop (`public/images/finale-sea-backdrop.avif` and `.webp`) via `scripts/render-finale-backdrop.mjs`.

## Edit restaurant details

Edit **`src/data/site.json`**. This is the only configuration file needed for:

- `restaurantName`: updates the header, footer, document title, Open Graph title and Restaurant JSON-LD.
- `tagline`, `seo`, `cuisine` and `priceRange`: updates visible copy and search/social metadata.
- `hero`, `about` and `diningRoomImage`: updates photography, alt text and intrinsic image dimensions.
- `reservations`: updates the introduction, offered `timeSlots` and maximum guest control.
- `visit`: updates the address, phone link, WhatsApp digits, opening hours and map placeholder labels.
- `social`: replaces the placeholder social destinations. Use complete `https://` URLs, never empty or `#` links.

Replace the example `siteUrl`, address, telephone and social URLs before a real launch. Keep `phoneHref` in `tel:` format and `whatsappDigits` as international digits only. Image URLs use Unsplash's resizing parameters; preserve meaningful `imageAlt`, `width` and `height` values when replacing them.

## Edit dishes, prices and the daily catch

Edit **`src/data/menu.json`**.

- `categories` contains the seven menu sections in display order. Each item needs `name`, `description` and `price`.
- Optional `tags` entries are `gluten-free`, `spicy` or `catch of the day`. They render as readable text.
- `catchOfTheDay` is the single entry used by the highlighted Catch of the Day block. Change its `name`, `description`, `price` or image fields, then rebuild; no component or stylesheet edits are needed.

## Connect a booking service

The form validates and normalizes the request in `src/client/reservation.ts`. Its valid-submission path calls only **`submitReservationRequest`** in **`src/services/booking.ts`**. Replace that clearly marked function with the booking provider integration. The current static implementation returns an accepted local request and deliberately tells guests that their booking is not confirmed.

## Visual system

`DESIGN.md` is the source of truth for the coastal editorial direction. `src/styles/tokens.css` maps its palette, typography, spacing, radii and motion values to CSS custom properties. Add or change tokens there rather than introducing one-off visual values.

### 3D sea-to-plate scene and motion tokens

All durations, delays, easing curves, parallax travel caps, stagger intervals, and Three.js scene parameters (`--motion-scene-*` camera, lighting, PBR material, and scroll-journey tokens) live in `DESIGN.md` and are exposed via custom properties in `src/styles/tokens.css`. CSS motion in `src/styles/main.css` animates only `transform` and `opacity`.

- **3D sea-to-plate & underwater finale scene (`src/client/sceneEligibility.ts`, `src/client/scene/coastalScene.ts`)**: `initCoastalScene` synchronously evaluates the 4 capability gates (`prefers-reduced-motion`, Save-Data, `deviceMemory <= 2`, and WebGL support, allowing 4-core mid-range phones to run with adaptive resolution). On eligible devices, it defers dynamic `import('./scene/coastalScene')` until both `window` `load` and hero entrance settlement complete (with a `1500ms` post-load fallback timeout) or first scroll so the hero poster remains the LCP element. One shared fixed WebGL `<canvas>` renders:
  - skeletal swimming (`AnimationMixer` playing `public/models/sea-bream-rigged.glb`) inside a `fishRig` parent group driven by a deterministic keyframed scroll timeline (`src/client/scene/scrollTimeline.ts`) and parented `SpotLight`,
  - planar hero mirror water (`src/client/scene/mirrorWater.ts` using Three.js `Reflector` + procedural flow-map normals),
  - an underwater finale behind `#visit` and `<footer>` (`src/client/scene/underwaterFinale.ts` with our rendered pelagic backdrop, GLSL shimmer/sun-ray shaders, cyan/violet rim lights, and drifting particles),
  - desktop-only alpha-preserving `EffectComposer` post-processing (`src/client/scene/postProcessing.ts`), bounded `<= 3°` desktop mouse camera tilt, and adaptive resolution (`src/client/scene/adaptiveResolution.ts`, `1.5` mobile / `2.0` desktop cap stepping down below `50 fps` to `0.75`, plus a `< 30 fps` for `3 s` runtime fallback safety net), pausing automatically behind opaque middle bands (`#menu`, `#about`, `#reservations`) or when `document.hidden` is true. (The `30 fps / 3 s` safety net is always active by default on `/`; `?sceneSafetyNet=off` is an opt-in diagnostic flag for inspecting multi-section captures under software WebGL rasterizers.)
- **Static fallback & reduced motion**: When capability checks fail, `prefers-reduced-motion: reduce` is active (at load or toggled dynamically), sustained FPS stays `< 30 fps` for `3 s` at the `0.75` floor, or asset loading / WebGL context fails, Three.js is skipped or disposed cleanly (including `Skeleton`, `AnimationMixer`, `Reflector`, and `EffectComposer`), all `.reveal` targets remain visible without re-hiding, Catch of the Day displays `public/images/plated-catch-fallback.avif`/`.webp`, and Visit us / Footer render in clean high-contrast static mode.
- **About scroll depth (`src/client/motion.ts`)**: `initCoastalMotion` manages permanent hero entrance settlement and clipped About photograph depth, selecting CSS Scroll-Driven Animations (`view()`) when supported and falling back to an `IntersectionObserver`-gated `requestAnimationFrame` loop or static mode.
