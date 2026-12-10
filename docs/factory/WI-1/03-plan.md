# WI-1 Implementation Plan: Seafood Restaurant Website

## Ordered Task Checklist

- [ ] **Task 1: Project scaffolding, TypeScript config, and Vite static HTML pipeline**
  - **What to change**:
    - Create `package.json` with scripts `dev` (`vite`), `build` (`tsc --noEmit && vite build`), `preview` (`vite preview`), `test` (`vitest run`), `test:watch` (`vitest`), and `lint:design` (`npx -y @google/design.md lint DESIGN.md`), plus dev dependencies (`vite`, `typescript`, `vitest`, `jsdom`, `@testing-library/dom`, `@types/node`).
    - Create `tsconfig.json` with strict mode (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `ES2022`, `DOM`, `Bundler` module resolution).
    - Create `.gitignore` excluding `node_modules/` and `dist/`.
    - Create `index.html` with Google Fonts `<link rel="preconnect">` (`fonts.googleapis.com`, `fonts.gstatic.com`), `Newsreader` + `DM Sans` (`display=swap`), `<!--HEAD_SEO-->`, `<div id="app"><!--APP_HTML--></div>`, and `<script type="module" src="/src/main.ts"></script>`.
    - Create `vite.config.ts` implementing a `transformIndexHtml` plugin (`injectRestaurantSite`) that reads fresh `src/data/site.json` and `src/data/menu.json` on dev/build and replaces `<!--HEAD_SEO-->` and `<!--APP_HTML-->` using `renderHeadSeo` and `renderPageHtml`.
  - **Test that proves it works**: Run `npm install` and verify `npx tsc --noEmit` and `npm run build` exit 0, emitting `dist/index.html` with injected markup and assets (verified once Tasks 2 and 4 are in place).
  - **Acceptance criteria**: AC38.

- [ ] **Task 2: Domain contracts and configurable data files (`site.json` and `menu.json`)**
  - **What to change**:
    - Create `src/types/restaurant.ts` defining `SiteConfig`, `SeoConfig`, `HeroConfig`, `AboutConfig`, `ImageAsset`, `ReservationsConfig`, `VisitConfig`, `OpeningHourSpec`, `SocialLink`, `MenuData`, `MenuCategory`, `MenuItem`, `MenuTag`, `CatchOfTheDay`, `ReservationPayload`, `ValidationErrors`, and `ReservationValidationResult`.
    - Create `src/data/site.json` with placeholder identity (`restaurantName: "Salt & Tide"`), one-line hero promise (`<= 15` words), `siteUrl`, `seo`, `cuisine`, `priceRange`, verified royalty-free Unsplash URLs with explicit `width`/`height` and concise alt text covering hero/coastal horizon, fresh catch, and dining room, natural copy for Story, Chef, and Local Fishermen & Sustainability (no lorem ipsum), `reservations` (`timeSlots`, `maxGuests: 12`), `visit` (`address`, `phoneDisplay`, `phoneHref`, `whatsappDigits`, `hours`, `mapLabel`, `mapCoordinatesLabel`), and valid non-`#` `social` links.
    - Create `src/data/menu.json` with `catchOfTheDay` (name, description, price, image asset) and all 7 required categories in order (`"Raw bar & oysters"`, `"Starters"`, `"Grilled fish"`, `"Shellfish platters"`, `"Sides"`, `"Desserts"`, `"Drinks"`), each containing `>= 1` dish with name, short description, price, and `"gluten-free"`, `"spicy"`, or `"catch of the day"` tags where applicable.
  - **Test that proves it works**:
    - Add data validation checks in `tests/render.test.ts` verifying `site.json` and `menu.json` satisfy `SiteConfig`/`MenuData` constraints (all 7 category titles present, `>= 1` item per category, non-empty image `alt`/`width`/`height`, valid `tel:` and digits-only `whatsappDigits`, non-`#` social URLs, no lorem ipsum).
    - Verify external image URLs return HTTP `200` with `image/*` content type.
  - **Acceptance criteria**: AC1, AC7, AC8, AC10, AC11, AC12, AC13, AC14, AC15, AC16, AC28, AC34.

- [ ] **Task 3: Design tokens and mobile-first responsive stylesheet**
  - **What to change**:
    - Create `src/styles/tokens.css` mapping every color, typography, radius, spacing, and motion token from `DESIGN.md` 1:1 to CSS custom properties (`--color-*`, `--font-display`, `--font-body`, `--text-*`, `--radius-*`, `--space-*`, `--motion-*`).
    - Create `src/styles/main.css` implementing:
      - Sticky header (`#site-header`) transparent with dark top scrim at `y = 0`, transitioning to `#0D2235` solid/frosted on `.is-scrolled` or open drawer; mobile drawer (`#mobile-nav`) below `768px` and single-line desktop nav at `>= 768px`.
      - Full-bleed `min-height: 100svh` hero (`#home`) with lower-third scrim (`rgba(13, 34, 53, 0.88)`), primary/secondary CTAs, and `scroll-margin-top` on anchored sections.
      - Deep Sea Ink (`#0D2235`) Catch of the Day block (`#catch`) with Soft Coral (`#F3A18B`) `"Catch of the day"` text tag and `tabular-nums` price.
      - Responsive Menu grid (`#menu`): single-column readable layout at `375px`, 2-column grid at `>= 768px`, `1px` `outline-variant` rules, inline text dietary tags (no color-only encoding or pill badges over photos).
      - Warm Sand (`#EFE9DF`) About section (`#about`) and Reservations section (`#reservations`) with styled inputs, `2px solid` `:focus-visible` outlines (`>= 3:1` contrast on light and dark backgrounds), `.field-error`, and `.success-banner`.
      - Visit us (`#visit`) with Sea Mist (`#E3EBEF`) static map placeholder and Deep Sea Ink `<footer>`.
      - Subtle scroll reveal classes (`.reveal`, `.is-revealed`) and `@media (prefers-reduced-motion: reduce)` resetting transforms/transitions so all content stays visible immediately.
  - **Test that proves it works**:
    - `npx -y @google/design.md lint DESIGN.md` exits with 0 errors.
    - Browser layout verification at `375px`, `768px`, and `1280px` confirms `document.documentElement.scrollWidth <= window.innerWidth`, computed token values match `DESIGN.md`, and `prefers-reduced-motion: reduce` disables reveal transitions.
  - **Acceptance criteria**: AC4, AC9, AC25, AC26, AC27, AC29, AC30, AC32, AC33.

- [ ] **Task 4: Pure HTML, SEO metadata, and Restaurant JSON-LD renderers**
  - **What to change**:
    - Create `src/render/escape.ts` exporting `escapeHtml(value: string): string` for safe attribute/text interpolation.
    - Create `src/render/seo.ts` exporting `renderHeadSeo(site: SiteConfig, menu: MenuData): string` generating `<title>`, `<meta name="description">`, `<link rel="canonical">`, Open Graph metadata (`og:title`, `og:description`, `og:type`, `og:url`, `og:image`), and `<script type="application/ld+json">` for schema.org `Restaurant` (`name`, `url`, `image`, `telephone`, `servesCuisine`, `priceRange`, `address`, `openingHoursSpecification`, and `hasMenu` with Catch of the Day and all 7 categories).
    - Create `src/render/page.ts` exporting `renderPageHtml(site: SiteConfig, menu: MenuData): string` rendering:
      - Skip link, `<header id="site-header">` with `<nav aria-label="Primary">`, brand `<a href="#home">`, desktop nav links (`Home`, `Menu`, `About`, `Reservations`, `Visit us`), mobile toggle `<button>` (`aria-expanded="false"`, `aria-controls="mobile-nav"`, `aria-label="Open navigation menu"`), and `#mobile-nav`.
      - `<main>` with `#home` hero (`<h1>` `site.restaurantName`, promise line, `fetchpriority="high"` image with `srcset`, `width`, `height`, `alt`, and no `loading="lazy"`, primary `"Book a table"` `#reservations` CTA, secondary `"See the menu"` `#menu` CTA).
      - `#catch` Catch of the Day block (`menu.catchOfTheDay` name, description, price, `"Catch of the day"` text tag, lazy-loaded image).
      - `#menu` with `<h2>Menu</h2>`, all 7 category `<h3>` headings, dish name, price, description, and readable tags (`Gluten-free`, `Spicy`, `Catch of the day`).
      - `#about` with `<h2>`, lazy-loaded dining-room photo, and 3 separate `<h3>` subsections (Story, Chef, Local Fishermen & Sustainability).
      - `#reservations` with `<form id="reservation-form" novalidate>`, visible `<label>` controls for `name`, `phone`, `email`, `date`, `time` (`<select>` from `site.reservations.timeSlots`), `guests` (`<input type="number" min="1" max="12" step="1">`), `notes` (marked `(optional)`), submit button, per-field error containers, and `aria-live="polite"` `#reservation-status` region.
      - `#visit` with street address, opening hours, `tel:` link, `https://wa.me/<whatsappDigits>` link, and labelled static coastal map placeholder (`role="region"`, `aria-label`, caption, `aria-hidden="true"` vector SVG).
      - `<footer>` with configured restaurant name, matching street address and opening hours, and accessible social links.
  - **Test that proves it works**:
    - Create `tests/render.test.ts` testing `renderHeadSeo` and `renderPageHtml` with default and overridden test configs: verifies `restaurantName` propagates to header, footer, `<title>`, OG tags, and JSON-LD (AC16, AC36, AC37); verifies `catchOfTheDay` updates dynamically (AC10, AC11); verifies all 7 categories, dish fields, and readable tags (AC7, AC8); verifies About sections, Visit links (`tel:`, `https://wa.me/`), footer consistency, landmarks/single `<h1>`/form labels (AC12–AC15, AC17, AC31); verifies hero vs non-hero image `loading`/`fetchpriority`/`alt` attributes (AC28, AC34).
  - **Acceptance criteria**: AC1, AC7, AC8, AC10, AC11, AC12, AC13, AC14, AC15, AC16, AC17, AC28, AC31, AC34, AC36, AC37.

- [ ] **Task 5: Client navigation, scroll reveal, reservation validation, and booking hook**
  - **What to change**:
    - Create `src/services/booking.ts` exporting `BookingSubmissionResult` and `submitReservationRequest(payload: ReservationPayload): BookingSubmissionResult` with explicit JSDoc and inline markers indicating it is the single integration point to replace when wiring a live booking API.
    - Create `src/client/nav.ts` exporting `initNav(doc?: Document, win?: Window): () => void` to toggle `.is-scrolled` on `#site-header`, open/close `#mobile-nav` via click/keyboard on the toggle button while syncing `aria-expanded` and `aria-label`, close on nav link click, and close on `Escape` while returning focus to the toggle button.
    - Create `src/client/reveal.ts` exporting `initReveal(doc?: Document, win?: Window): void` using `IntersectionObserver` to add `.is-revealed` to `.reveal` blocks, and immediately revealing all blocks when `prefers-reduced-motion: reduce` matches or `IntersectionObserver` is unavailable.
    - Create `src/client/reservation.ts` exporting:
      - `formatLocalToday(date?: Date): string` using local `getFullYear()`, `getMonth() + 1`, `getDate()`.
      - `validateReservation(input: ReservationFormInput, allowedTimeSlots: readonly string[], todayLocal: string): ReservationValidationResult` enforcing required trimmed values (`name`, `phone`, `email`, `date`, `time`, `guests`), 7–15 digit phone rule (`/^\+?[\d\s()-]+$/`), email format (`/^\S+@\S+\.\S+$/`), `date >= todayLocal`, `time` membership in `allowedTimeSlots`, whole-number `guests` `1..12` (`/^\d+$/`), and optional `notes`.
      - `initReservationForm(doc?: Document, submitHook?: typeof submitReservationRequest, nowProvider?: () => Date): void` preventing default form submission, rendering accessible inline errors (`aria-invalid="true"`, `aria-describedby`), retaining entered values, hiding prior success output, focusing the first invalid control on error, calling `submitHook(payload)` on success, and populating the `aria-live="polite"` success region with guest name, date, time, and party size without claiming a confirmed booking.
    - Create `src/main.ts` importing `./styles/tokens.css` and `./styles/main.css` and calling `initNav()`, `initReveal()`, and `initReservationForm()`.
  - **Test that proves it works**:
    - Create `tests/interaction.test.ts` using `jsdom` + `@testing-library/dom` covering:
      - Mobile menu button click/keyboard toggle updates `aria-expanded` and `aria-label`; link click closes menu; `Escape` closes menu and returns focus to toggle button (AC5, AC6).
      - Sticky header scroll listener toggles `.is-scrolled` (AC4).
      - `initReveal` immediately reveals `.reveal` elements when `prefers-reduced-motion: reduce` matches (AC30).
      - Empty/whitespace reservation submission blocks success state, renders per-field accessible errors, and focuses the first invalid field (AC18).
      - Invalid email, invalid phone (`< 7` digits, `> 15` digits, letters), past local-timezone date (`today` accepted, `yesterday` rejected), invalid time slot, and invalid guest counts (`0`, `-1`, `2.5`, `13`) block submission, show accessible field errors, and retain entered values (AC19–AC22).
      - Valid submission (with empty and populated `notes`) calls `preventDefault()`, invokes the `submitReservationRequest` hook with normalized payload, and renders `aria-live="polite"` success feedback with guest name, date, time, and party size without claiming confirmed booking (AC23, AC24).
  - **Acceptance criteria**: AC2, AC3, AC4, AC5, AC6, AC18, AC19, AC20, AC21, AC22, AC23, AC24, AC29, AC30, AC32.

- [ ] **Task 6: Maintainer documentation and changelog**
  - **What to change**:
    - Update `README.md` with step-by-step instructions to:
      1. Install dependencies and run the local dev server (`npm install`, `npm run dev`).
      2. Build and preview the static production output (`npm run build`, `npm run preview`) and deploy `dist/`.
      3. Run the automated test suite (`npm test`) and design token linter (`npm run lint:design`).
      4. Change the restaurant name, tagline, contact details, hours, social links, and images in `src/data/site.json`.
      5. Edit menu categories, dishes, prices, dietary tags, and Catch of the Day in `src/data/menu.json`.
      6. Locate and replace the booking-service hook (`submitReservationRequest` in `src/services/booking.ts`).
    - Create `CHANGELOG.md` summarizing the WI-1 initial release changes and configuration files.
  - **Test that proves it works**: Verify every file path, JSON key, symbol name, and npm script documented in `README.md` matches the actual codebase and runs cleanly.
  - **Acceptance criteria**: AC39, Definition of Done.

- [ ] **Task 7: Full build, browser responsive verification, and Lighthouse audit**
  - **What to change**:
    - No feature code changes (only fix defects if verification exposes any).
  - **Test that proves it works**:
    - Run `npm run lint:design`, `npm test`, and `npm run build` cleanly.
    - Serve `dist/` with `npm run preview` and inspect in Chrome DevTools at `375px`, `768px`, and `1280px` widths: capture screenshots across sections and reservation empty/error/success states, verify zero horizontal overflow (`scrollWidth <= innerWidth`), verify CTA anchor navigation (`#reservations`, `#menu`), keyboard navigation and `:focus-visible` contrast, `prefers-reduced-motion: reduce`, and WCAG AA contrast ratios.
    - Run Lighthouse mobile audit on the served production build and verify Performance, Accessibility, Best Practices, and SEO each score `>= 90`.
  - **Acceptance criteria**: AC2, AC3, AC9, AC25, AC27, AC30, AC32, AC33, AC35, AC38.

## Exact Commands

```sh
# 1. Install locked/configured dependencies
npm install

# 2. Lint DESIGN.md tokens and contrast
npm run lint:design

# 3. Run unit & DOM test suite
npm test

# 4. Typecheck and build static production bundle (outputs to dist/)
npm run build

# 5. Serve the production build locally for browser & Lighthouse checks
npm run preview
```
