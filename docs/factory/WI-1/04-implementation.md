# WI-1 Implementation Report: Seafood Restaurant Website

## Summary of Implementation

The Salt & Tide coastal seafood restaurant website has been implemented on branch `factory/wi-1-seafood-restaurant-website-with-a-premiu` using Vite, strict TypeScript, static HTML rendering, CSS custom properties mapped 1:1 from `DESIGN.md`, and progressive client-side enhancement.

### Task-by-Task Breakdown

1. **Task 1 — Project scaffolding and Vite static HTML pipeline (`c916580`)**
   - Configured `package.json` (`dev`, `build`, `preview`, `test`, `test:watch`, `lint:design`), `tsconfig.json`, `vitest.config.ts`, `index.html`, and `vite.config.ts`.
   - `vite.config.ts` injects SEO metadata and pre-rendered HTML into `<!--HEAD_SEO-->` and `<!--APP_HTML-->` from `src/data/site.json` and `src/data/menu.json` during dev and production builds (`dist/`).

2. **Task 2 — Domain contracts and configurable data (`641ca82`)**
   - Defined domain types in `src/types/restaurant.ts`.
   - Populated `src/data/site.json` (`Salt & Tide`, tagline, SEO metadata, Unsplash image assets with explicit `width`/`height` and `imageAlt`, About copy, reservation `timeSlots` and `maxGuests`, visit details, and social links) and `src/data/menu.json` (`catchOfTheDay` plus all 7 ordered categories: `Raw bar & oysters`, `Starters`, `Grilled fish`, `Shellfish platters`, `Sides`, `Desserts`, `Drinks`).

3. **Task 3 — Coastal design tokens and responsive stylesheet (`d95a29c`, refined in `ee463b1`)**
   - Mapped every color, typography, radius, spacing, and motion token from `DESIGN.md` into `src/styles/tokens.css`.
   - Implemented mobile-first responsive layouts, sticky transparent-to-frosted header, full-bleed `100svh` hero with scrims, alternating Foam White / Deep Sea Ink / Warm Sand bands, form error/success styles, and `@media (prefers-reduced-motion: reduce)` overrides in `src/styles/main.css`.

4. **Task 4 — Pure HTML, SEO metadata, and Restaurant JSON-LD renderers (`1d7b61f`, refined in `ee463b1`)**
   - Implemented `escapeHtml` (`src/render/escape.ts`), `renderHeadSeo` (`src/render/seo.ts` generating `<title>`, meta description, canonical link, Open Graph tags, and schema.org `Restaurant` JSON-LD), and `renderPageHtml` (`src/render/page.ts`).
   - Verified hero image (`fetchpriority="high"`, eager loading) vs below-the-fold lazy-loaded images (`loading="lazy"`), semantic landmarks, single `<h1>`, and readable dietary tags (`Gluten-free`, `Spicy`, `Catch of the day`).

5. **Task 5 — Client navigation, scroll reveal, reservation validation, and booking hook (`a87cf38`)**
   - Implemented `initNav` (`src/client/nav.ts`) for `.is-scrolled` state, accessible mobile drawer toggling (`aria-expanded`, `aria-label`), link-click closing, and `Escape` dismissal with focus restoration.
   - Implemented `initReveal` (`src/client/reveal.ts`) using `IntersectionObserver` with immediate fallback when `prefers-reduced-motion: reduce` matches or `IntersectionObserver` is unavailable.
   - Implemented `formatLocalToday`, `validateReservation`, and `initReservationForm` (`src/client/reservation.ts`) with local-timezone date checking, strict validation, focus shift to the first invalid control, `aria-live="polite"` feedback, and single integration call to `submitReservationRequest` (`src/services/booking.ts`).
   - Wired entry point in `src/main.ts`.

6. **Task 6 — Maintainer documentation and changelog (`63d65f7`, updated in `ee463b1`)**
   - Documented local setup, testing, building, editing `src/data/site.json` and `src/data/menu.json`, and replacing `submitReservationRequest` in `README.md`.
   - Recorded release notes in `CHANGELOG.md` and added `public/favicon.svg` and `public/robots.txt`.

7. **Task 7 — Full build, browser responsive verification, and Lighthouse audit**
   - Verified production build served via `npm run preview` in real headless Chrome via `chrome-devtools` across `375x812`, `390x844`, `768x1024`, and `1280x800`, plus reduced motion and Lighthouse/Performance audits.

## Board Design Feedback Addressed

All three design updates requested by the board were verified across `DESIGN.md`, `src/styles/tokens.css`, `src/styles/main.css`, `tests/design.test.ts`, and live Chrome computed styles:

1. **Dark-surface focus rings (`#F3A18B` Soft Coral)**:
   - `:root` defaults `--focus-ring-color` to `--color-tertiary` (`#b83e25`, Burnt Coral) for light surfaces.
   - `.site-header, .hero, .catch-section, .site-footer` overrides `--focus-ring-color` to `--color-tertiary-light` (`#f3a18b`, Soft Coral, 7.9:1 on `#0D2235`), covering the sticky header, mobile drawer, hero, Catch of the Day, and footer.
2. **Menu category `<h3>` headings (`24px` Newsreader `600`)**:
   - Added `--text-category: 1.5rem` (`24px`) in `DESIGN.md` (`heading-category`) and `src/styles/tokens.css`, applied to `.menu-category h3` with `font-family: var(--font-display)` and `font-weight: var(--weight-semibold)` so category headings clearly stand out above `18px` dish names.
3. **`DESIGN.md` consistency (wordmark/category exceptions & hero clamp)**:
   - Documented the `22px` brand wordmark and `24px` menu category heading as explicit exceptions in `DESIGN.md`.
   - Aligned `hero-display` (`4.75rem` / `76px`) and `hero-display-compact` (`2.75rem` / `44px`) in `DESIGN.md`, `src/styles/tokens.css`, and `.hero h1` (`clamp(var(--text-hero-compact), 6vw, var(--text-hero))`), verified at `44px` on `375px` mobile and `76px` on `1280px` desktop.

## How to Run, Test, and Maintain

```sh
npm install
npm run dev          # Local dev server
npm test             # Vitest unit & DOM interaction suite
npm run lint:design  # Lint DESIGN.md tokens and contrast
npm run build        # Typecheck (tsc --noEmit) and build static output to dist/
npm run preview      # Serve dist/ locally
```

- **Restaurant identity, contact details, hours, photos, reservation slots**: edit `src/data/site.json`.
- **Menu categories, dishes, prices, dietary tags, Catch of the Day**: edit `src/data/menu.json`.
- **Booking integration hook**: replace `submitReservationRequest` in `src/services/booking.ts`.

## Verification Results

### Automated Checks

- **`npm test`**: Passed (`3` test files, `45` tests passed: `tests/design.test.ts` [3], `tests/render.test.ts` [15], `tests/interaction.test.ts` [27]).
- **`npm run build`**: Passed (`tsc --noEmit` + `vite build` emitted `dist/index.html`, `dist/assets/index-Dpc-O5nG.css`, `dist/assets/index-OcQMT_CF.js`).
- **`npm run lint:design`**: Passed with `0` errors and `1` warning (`motion` token map in `DESIGN.md` is intentionally kept alongside the prose motion section for human/CSS token parity).

### Real Browser Verification (`chrome-devtools` against `npm run preview`)

- **Console & Network**: `0` console messages/errors; all initial document, stylesheet, script, font (`Newsreader`, `DM Sans`), SVG, and Unsplash image requests returned HTTP `200`, and all 4 page `<img>` elements loaded (`complete: true`, `naturalWidth > 0`).
- **Desktop (`1280x800`)**: `scrollWidth === 1280` (zero horizontal overflow); `.hero h1` computed `76px`; `.menu-category h3` computed `24px` `Newsreader, Georgia, serif` `600`; `.dish-name` computed `18px`; `--focus-ring-color` resolved to `#f3a18b` on `.site-header`, `.hero`, `.catch-section`, `.site-footer` and `#b83e25` on `body` and `.reservation-form`; full-page screenshot inspected across every section.
- **Tablet (`768x1024`)**: `scrollWidth === 768` (zero horizontal overflow); `#mobile-nav` visible (`hidden: false`), `#menu-toggle` hidden (`display: none`), `.menu-grid` rendered in `2` columns; viewport screenshot inspected.
- **Mobile (`375x812` & `390x844`)**: `scrollWidth === innerWidth` at both `375px` and `390px` (zero horizontal overflow); `.hero h1` computed `44px` at `375px`; mobile menu toggle opened `#mobile-nav` (`aria-expanded="true"`) and `Escape` closed it and restored focus to `#menu-toggle`; empty reservation submission blocked success, displayed all 6 `.field-error` messages (`aria-invalid="true"`), and focused `#name`; valid submission rendered `#reservation-status.success-banner` with guest name, date, time, party size, and `"not a confirmed booking"`; full-page mobile screenshot inspected.
- **Reduced Motion (`prefers-reduced-motion: reduce`)**: Reloading under reduced motion set `reveal-ready` absent and kept all `13` `.reveal` elements at `opacity: 1` and `transform: none`.
- **Lighthouse (`mobile`, `navigation`) & Performance Trace**:
  - **Accessibility**: `100`
  - **Best Practices**: `100`
  - **SEO**: `100`
  - **Performance trace (`NAVIGATION_0`, cold uncached load)**: `LCP: 245 ms` (`TTFB: 7 ms`, `Render delay: 238 ms`), `CLS: 0.00`.
  - *(Note: Lighthouse's experimental `agentic-browsing` category scored `25` due to missing optional `llms.txt`/`ard.json` files and `<figure role="region">` on the static map placeholder, which does not affect Accessibility [100], Best Practices [100], or SEO [100].)*

## Left Undone / Caveats

- No backend reservation API is wired by design; `submitReservationRequest` in `src/services/booking.ts` serves as the single clearly documented integration point.
- Placeholder brand details (`Salt & Tide`, example Cornwall address/phone, example `siteUrl`, and social links) in `src/data/site.json` should be replaced with live venue details before production deployment.
