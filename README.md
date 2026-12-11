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

### Animations and motion tokens

All durations, delays, easing curves, parallax travel caps, stagger intervals, wave parameters and sea-to-plate waypoints live in `DESIGN.md` and are exposed via `--motion-*` custom properties in `src/styles/tokens.css`. Motion in `src/styles/main.css` animates only `transform` and `opacity`.

- **Scroll-driven coastal motion (`src/client/motion.ts`)**: `initCoastalMotion` selects CSS Scroll-Driven Animations (`view-timeline` / `animation-timeline` / `timeline-scope`) when supported, falls back to an event-driven `requestAnimationFrame` driver that pauses automatically when off-screen or when `document.hidden` is true, and falls back to a static state if neither driver is available.
- **Reduced motion**: When `prefers-reduced-motion: reduce` is active at load or toggled dynamically, non-essential motion is disabled, all reveal targets remain visible without re-hiding, and the travelling sea-to-plate fish is replaced by a static inline-SVG fish-on-plate illustration on Catch of the Day.
