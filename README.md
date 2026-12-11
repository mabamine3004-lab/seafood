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

- **3D sea-to-plate scene (`src/client/sceneEligibility.ts`, `src/client/scene/coastalScene.ts`)**: `initCoastalScene` synchronously evaluates device capabilities (`prefers-reduced-motion`, Save-Data, `deviceMemory <= 2`, `hardwareConcurrency <= 4`, and WebGL support). On eligible devices, it defers dynamic `import('./scene/coastalScene')` until both `window` `load` and hero entrance settlement complete (with a `1500ms` post-load fallback timeout) or first scroll so the hero poster remains the LCP element, rendering one sticky shared WebGL `<canvas>` across `#home` and `#catch` with Meshy-sourced GLB models (`public/models/README.md`) and pausing rendering automatically off-screen or when `document.hidden` is true.
- **Static fallback & reduced motion**: When capability checks fail, `prefers-reduced-motion: reduce` is active (at load or toggled dynamically), or asset loading / WebGL context fails, Three.js is skipped or disposed cleanly, all `.reveal` targets remain visible without re-hiding, and Catch of the Day displays a same-scene static plated-fish render (`public/images/plated-catch-fallback.avif` and `.webp`).
- **About scroll depth (`src/client/motion.ts`)**: `initCoastalMotion` manages permanent hero entrance settlement and clipped About photograph depth, selecting CSS Scroll-Driven Animations (`view()`) when supported and falling back to an `IntersectionObserver`-gated `requestAnimationFrame` loop or static mode.
