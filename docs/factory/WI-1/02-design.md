# WI-1 Architecture & Design: Seafood Restaurant Website

## Context

The repository currently contains only `README.md`, `docs/factory/WI-1/01-requirements.md`, and local factory skill definitions under `.factory/`. There is no existing application code, build pipeline, or `DESIGN.md`.

This design introduces:
1. `DESIGN.md` at the repository root as the normative visual specification (linted via `@google/design.md`).
2. A static-first marketing website built with **Vite + Vanilla TypeScript + modular CSS** that produces a deployable `dist/` bundle via `npm run build`.
3. Two documented JSON configuration files (`src/data/site.json` and `src/data/menu.json`) driving all identity, contact, hours, SEO metadata, `Restaurant` JSON-LD, menu categories, and Catch of the Day content.
4. Progressive client-side interactivity for sticky navigation, accessible mobile drawer, scroll reveal animations (with `prefers-reduced-motion` support), and reservation form validation backed by a single isolated booking-service hook.

---

## Design

### Architecture Overview

To maximize Lighthouse Performance (instant First Contentful Paint and Largest Contentful Paint without waiting for client JS execution) while keeping the stack minimal and static, **pure TypeScript renderers** (`src/render/page.ts`, `src/render/seo.ts`) generate the semantic HTML and JSON-LD at build/dev time via Vite's `transformIndexHtml` hook in `vite.config.ts`.

At runtime, `src/main.ts` loads only a lightweight behavioral bundle (`src/client/*`) that enhances the already-rendered DOM with navigation state, mobile drawer focus management, scroll reveals, and reservation validation.

```text
src/data/site.json ──┐
                     ├──▶ vite.config.ts (transformIndexHtml) ──▶ index.html (Head SEO, JSON-LD, Body HTML)
src/data/menu.json ──┘         │
                               ▼
                         src/render/page.ts & src/render/seo.ts (pure TS, shared with Vitest)
                               │
                               ▼
                         src/main.ts (attaches nav, reveal, reservation form listeners on DOM)
```

### Data Contracts

All configurable data lives in two JSON files validated by TypeScript interfaces in `src/types/restaurant.ts`:

1. **`src/data/site.json`** (`SiteConfig`)
   - `restaurantName`: string (e.g., `"Salt & Tide"` — single source of truth for header, footer, `<title>`, OG tags, and JSON-LD)
   - `tagline`: string (one-line hero promise, `<= 15` words)
   - `siteUrl`: string (canonical base URL, e.g., `"https://saltandtide.example.com"`)
   - `seo`: `{ titleSuffix: string; description: string; ogImage: string }`
   - `cuisine`: string (e.g., `"Coastal Seafood"`)
   - `priceRange`: string (e.g., `"$$$"`)
   - `hero`: `{ imageUrl: string; imageAlt: string; width: number; height: number; primaryCtaLabel: string; secondaryCtaLabel: string }`
   - `about`: `{ heading: string; storyTitle: string; storyBody: string; chefTitle: string; chefBody: string; sourcingTitle: string; sourcingBody: string; imageUrl: string; imageAlt: string; width: number; height: number }`
   - `diningRoomImage`: `{ imageUrl: string; imageAlt: string; width: number; height: number }` (represented in About or Visit visual framing so hero/fresh catch, coast/sea, and dining room are all photographed)
   - `reservations`: `{ heading: string; intro: string; timeSlots: string[]; maxGuests: number }`
   - `visit`: `{ heading: string; address: { street: string; city: string; region: string; postalCode: string; country: string }; phoneDisplay: string; phoneHref: string; whatsappDigits: string; hours: Array<{ days: string; open: string; close: string; schemaSpec: string }>; mapLabel: string; mapCoordinatesLabel: string }`
   - `social`: `Array<{ label: string; href: string }>` (non-empty valid URLs; never `#` or empty)

2. **`src/data/menu.json`** (`MenuData`)
   - `catchOfTheDay`: `{ name: string; description: string; price: string; imageUrl: string; imageAlt: string; width: number; height: number }` (automatically rendered with the `"Catch of the day"` text tag)
   - `categories`: `Array<{ id: string; title: string; items: Array<{ name: string; description: string; price: string; tags?: Array<"gluten-free" | "spicy" | "catch of the day"> }> }>`
     - Must contain the 7 required categories in order: `"Raw bar & oysters"`, `"Starters"`, `"Grilled fish"`, `"Shellfish platters"`, `"Sides"`, `"Desserts"`, `"Drinks"`.

### Page Sections & Navigation

Anchored single-page layout (`index.html`):
- **`<header id="site-header">`**: Sticky bar with brand wordmark (`<a href="#home">`), desktop navigation (`Home`, `Menu`, `About`, `Reservations`, `Visit us`), and mobile drawer toggle button (`aria-expanded`, `aria-controls="mobile-nav"`, dynamic `aria-label`).
- **`#home` (Hero)**: Full-bleed `min-height: 100svh` hero with `fetchpriority="high"` `<img>` (no `loading="lazy"`), localized lower-third dark gradient scrim, `<h1>` configured restaurant name, one-line promise, primary `"Book a table"` anchor button (`#reservations`), and secondary `"See the menu"` anchor (`#menu`).
- **`#catch` (Catch of the Day)**: Deep Sea Ink (`#0D2235`) feature block displaying `catchOfTheDay` name, description, `tabular-nums` price, readable `"Catch of the day"` text tag, and a high-quality fresh-catch photo (`loading="lazy"`).
- **`#menu` (Menu)**: Direct `<h2>Menu</h2>` opening into a 2-column responsive editorial grid (1 column on mobile) of the 7 categories. Each dish row shows dish name, right-aligned `tabular-nums` price, short description, and readable text tags (`Gluten-free`, `Spicy`, `Catch of the day`).
- **`#about` (About)**: Warm Sand (`#EFE9DF`) editorial section with `<h2>` heading, asymmetric dining-room photography (`loading="lazy"`), and three distinct blocks: Story, Chef, and Local Fishermen & Sustainability.
- **`#reservations` (Reservations)**: Native `<form id="reservation-form" novalidate>` with visible `<label>` controls for `name`, `phone`, `email`, `date`, `time` (`<select>`), `guests` (`<input type="number">`), and `notes` (marked `(optional)`).
- **`#visit` (Visit us)**: Street address, opening hours list, `tel:` phone link, `https://wa.me/<whatsappDigits>` WhatsApp link, and a clearly labelled static coastal map placeholder (`role="region"`, `aria-label` + accessible caption + stylized vector coastal coastline SVG with `aria-hidden="true"`).
- **`<footer>`**: Deep Sea Ink footer mirroring configured restaurant name, street address, opening hours, and accessible social links with real configured URLs.

### Reservation Validation & Booking Hook

Validation rules in `src/client/reservation.ts` (exported as pure `validateReservation(input, timeSlots, todayLocal)` for unit testing):
- **Required fields**: `name`, `phone`, `email`, `date`, `time`, `guests` must be non-empty after `.trim()`.
- **Phone**: Matches `/^\+?[\d\s()-]+$/` and total digit count (`phone.replace(/\D/g, '').length`) is between `7` and `15` inclusive.
- **Email**: Non-whitespace local part + `@` + domain with at least one dot and non-whitespace parts (`/^\S+@\S+\.\S+$/`).
- **Date**: Valid `YYYY-MM-DD` string `>= todayLocal` where `todayLocal` is formatted in the browser's local timezone (`YYYY-MM-DD` using `getFullYear()`, `getMonth() + 1`, `getDate()` — avoiding UTC midnight shift bugs from `new Date(dateStr)`).
- **Time**: Must match one of the configured `reservations.timeSlots` values.
- **Guests**: Whole integer from `1` through `12` (`Number.isInteger(n) && n >= 1 && n <= 12`, checking `/^\d+$/` on raw trimmed string so `"2.5"` or `"-1"` or `"0"` fails clearly).
- **Notes**: Optional string.
- **Submission behavior**:
  - On `submit`, call `event.preventDefault()`.
  - If invalid: attach inline error messages (`<p id="<field>-error" class="field-error">`), set `aria-invalid="true"` and `aria-describedby` on each invalid control, retain all user-entered values, hide any prior success region, and move `.focus()` to the first invalid field.
  - If valid: clear errors, pass normalized `ReservationPayload` to `submitReservationRequest(payload)` in `src/services/booking.ts` (the single clearly marked booking-service integration hook), and render an accessible `aria-live="polite"` success region displaying guest name, date, time, and party size with copy clarifying it is a request (not a live confirmed booking).

### SEO & Structured Data (`src/render/seo.ts`)

Injected directly into `<head>` during `transformIndexHtml`:
- `<title>${site.restaurantName} — ${site.seo.titleSuffix}</title>`
- `<meta name="description" content="${site.seo.description}">`
- `<link rel="canonical" href="${site.siteUrl}/">`
- Open Graph: `og:title`, `og:description`, `og:type` (`restaurant` / `website`), `og:url`, `og:image`
- `<script type="application/ld+json">` containing a valid schema.org `Restaurant` object with `name`, `url`, `image`, `telephone`, `servesCuisine`, `priceRange`, `address` (`PostalAddress`), `openingHoursSpecification` (derived from `site.visit.hours`), and `hasMenu` (`Menu` with `hasMenuSection` for all 7 categories and `Catch of the Day`).

### Files to Add / Update

| File | Role |
|---|---|
| `DESIGN.md` | Single source of truth for visual tokens, palette, typography, components, and rules |
| `package.json` | Vite, TypeScript, Vitest, `@testing-library/dom` / `jsdom` dev dependencies and `dev`/`build`/`preview`/`test` scripts |
| `tsconfig.json` | Strict TypeScript config |
| `vite.config.ts` | `transformIndexHtml` plugin reading `site.json` + `menu.json` and injecting static HTML + SEO/JSON-LD |
| `index.html` | Minimal HTML shell with Google Fonts preconnect + `<div id="app"><!--APP_HTML--></div>` + `src/main.ts` |
| `src/types/restaurant.ts` | TypeScript interfaces for `SiteConfig`, `MenuData`, `ReservationPayload`, `ValidationErrors` |
| `src/data/site.json` | Single configurable file for restaurant identity, copy, contact, hours, social, and hero/about imagery |
| `src/data/menu.json` | Single configurable file for `catchOfTheDay` and the 7 menu categories |
| `src/styles/tokens.css` | CSS custom properties mapped 1:1 from `DESIGN.md` tokens |
| `src/styles/main.css` | Mobile-first responsive layout, typography, menu, form states, header/drawer, and `prefers-reduced-motion` |
| `src/render/seo.ts` | Head metadata and schema.org `Restaurant` JSON-LD generator |
| `src/render/page.ts` | Pure semantic HTML renderer for header, hero, catch, menu, about, reservations, visit, footer |
| `src/services/booking.ts` | Clearly marked booking-service integration hook (`submitReservationRequest`) |
| `src/client/nav.ts` | Sticky scroll styling + accessible mobile menu drawer (keyboard, `aria-expanded`, `Escape` focus return) |
| `src/client/reservation.ts` | Pure validator + DOM form handler + accessible error/success state rendering |
| `src/client/reveal.ts` | `IntersectionObserver` subtle scroll reveal respecting `prefers-reduced-motion` |
| `src/main.ts` | Client entry importing CSS and initializing nav, reveal, and reservation modules |
| `tests/render.test.ts` | Unit/DOM tests verifying config injection, all 7 menu categories, tags, `tel:`/`wa.me/`, SEO/JSON-LD |
| `tests/interaction.test.ts` | Unit/DOM tests verifying mobile menu keyboard/`Escape` behavior and all reservation validation rules + hook |
| `README.md` | Maintainer guide covering install, dev, build, editing `site.json` / `menu.json` / `catchOfTheDay`, and `src/services/booking.ts` |

---

## Decisions

### ADR-1: Vite + Vanilla TypeScript with Build-Time Static HTML Injection
- **Decision**: Use Vite + Vanilla TypeScript with a `vite.config.ts` `transformIndexHtml` hook that injects pre-rendered HTML and JSON-LD from `src/render/page.ts` and `src/render/seo.ts` at build/dev time, paired with minimal client-side DOM listeners in `src/main.ts`.
- **Context**: The site is a static marketing site where Lighthouse Performance (`>= 90`), SEO metadata/JSON-LD in the initial HTML document, zero paid backend services, and easy non-code data updates are top priorities.
- **Alternatives considered**:
  1. *React / Next.js SPA or SSG*: Adds framework bundle weight and hydration complexity for a single-page marketing site with only two interactive widgets (mobile drawer and reservation form).
  2. *Pure client-side DOM rendering in Vanilla TS*: Delays discovery of the hero `<img>` until JS executes (hurting LCP) and leaves `<div id="app"></div>` empty for non-JS HTML/JSON-LD validators.
  3. *Hand-written raw HTML without a bundler*: Forces manual duplication of restaurant identity, opening hours, and menu items across HTML, JSON-LD, and footer, risking drift against AC11 and AC16.
- **Consequences**: Zero framework runtime overhead (`< 5 KB` gzipped JS), immediate FCP/LCP for static HTML + hero image, full SEO/JSON-LD in `dist/index.html`, and shared pure TS render functions that Vitest can test directly in milliseconds.

### ADR-2: Single-Page Anchored Architecture
- **Decision**: Structure Home, Catch of the Day, Menu, About, Reservations, and Visit us as anchored sections (`#home`, `#catch`, `#menu`, `#about`, `#reservations`, `#visit`) on one page.
- **Context**: `01-requirements.md` permits anchored sections on one page, and AC2 specifically notes bringing Reservations into the viewport without a page reload.
- **Alternatives considered**:
  1. *Multi-page static HTML routes (`/menu.html`, `/reservations.html`)*: Requires cross-page header/footer syncing and adds navigation latency between inspecting the menu and booking a table.
- **Consequences**: Smooth zero-reload navigation from hero CTAs and sticky nav to Reservations or Menu, simple single-bundle `dist/index.html`, and natural editorial pacing.

### ADR-3: JSON Data Files (`src/data/site.json`, `src/data/menu.json`) as Single Source of Truth
- **Decision**: Store restaurant identity, contact, hours, social links, copy, and photography URLs in `src/data/site.json`, and `catchOfTheDay` + 7 menu categories in `src/data/menu.json`.
- **Context**: AC11 and AC16 require maintainers to update the restaurant name and daily catch in documented data files without editing components or stylesheets.
- **Alternatives considered**:
  1. *TypeScript config files (`site.ts`, `menu.ts`)*: Slightly less approachable for non-developer restaurant staff editing prices or daily catch entries, and harder to re-read dynamically inside Vite's `transformIndexHtml` dev hook without cache invalidation.
- **Consequences**: `vite.config.ts` reads fresh JSON on every dev reload and production build, TypeScript interfaces enforce structure in tests/build, and maintainers edit clean JSON without touching code.

### ADR-4: Native `<form novalidate>` with Explicit Client Validation and Isolated Booking Hook
- **Decision**: Implement custom accessible validation in `src/client/reservation.ts` with `<form novalidate>` and isolate submission behind `submitReservationRequest(payload)` in `src/services/booking.ts`.
- **Context**: AC18–AC24 specify exact validation rules (7–15 digit phone, email format, local-timezone date >= today, offered time slot, 1–12 whole-number guests), specific error messaging, focus movement to the first invalid field, value retention, and a single replaceable booking-service hook.
- **Alternatives considered**:
  1. *Browser native HTML5 validation bubbles*: Inconsistent styling across browsers, cannot enforce exact local-timezone date/7–15 digit rules uniformly, and does not move focus/render persistent accessible error text reliably.
- **Consequences**: Predictable WCAG AA error presentation, deterministic focus management, full unit test coverage in Vitest, and a clean one-function swap when connecting a real reservation API later.

---

## UI

### References

| Site | Link | What we take from it |
|---|---|---|
| Mirazur | https://mirazur.fr | Full-bleed coastal horizon hero composition, refined transitional/editorial serif display paired with clean sans body, slate-blue and warm sand coastal tones, airy vertical rhythm |
| Atomix | https://atomixnyc.com | Understated fine-dining restraint, deep ink surfaces paired with burnt coral accent, crisp uncluttered navigation |
| Blue Bottle Coffee | https://bluebottlecoffee.com | Strict 4px/8px structural spacing rhythm, hairline editorial dividers instead of heavy card borders, high-contrast typographic hierarchy |

Visual direction, color palette, typography scale, spacing, and component states are defined normatively in `DESIGN.md` (linted with `@google/design.md`, 0 errors; the linter reports one warning because its exporter does not recognize the format's top-level `motion` token map) and follow the `gemini-frontend-design` discipline:
- **2 font families** (`Newsreader` for display/headings, `DM Sans` for body/UI with `font-variant-numeric: tabular-nums` for prices).
- **3 core body font-size steps** below the hero (`36px` `<h2>`, `18px` body, dish names and About / Visit `<h3>`, `14px` prices/tags/helper text; zero `< 13px` text). Board-approved exceptions are the `22px` brand wordmark and `24px` Newsreader 600 menu category `<h3>` headings. The hero uses `clamp(2.75rem, 6vw, 4.75rem)` to scale from `44px` to `76px`.
- **No decorative clutter**: No `.eyebrow` kickers above headings, no `01`/`02` prefixes, no rounded pill stickers over photos, no nested card cages. Dietary and catch tags (`Gluten-free`, `Spicy`, `Catch of the day`) render as clear readable inline text markers rather than color-only indicators.

### Screens, Sections, and States

| Section / State | Behavior & Content | `DESIGN.md` Tokens & Components |
|---|---|---|
| Sticky Header (Rest & Scrolled) | Transparent over hero top (`y = 0`) with top gradient legibility; transitions to `#0D2235` solid/frosted bar on scroll. Single-line nav at `>= 768px`. | `colors.primary`, `colors.on-primary`, `typography.brand-wordmark`, `typography.label-sm` |
| Mobile Menu Drawer (`< 768px`) | Toggle button updates `aria-expanded` & `aria-label`; opens full-width panel below header; closes on link activation or `Escape` (returning focus to toggle button). | `colors.primary`, `colors.primary-container`, `colors.on-primary`, `spacing.lg` |
| Hero (`#home`) | Full-bleed ocean/dining image (`fetchpriority="high"`), lower-third dark scrim, `<h1>` restaurant name, 1-line promise, `"Book a table"` primary CTA, `"See the menu"` secondary CTA. | `typography.hero-display`, `components.button-primary`, `components.button-secondary-hero` |
| Catch of the Day (`#catch`) | Highlighted `#0D2235` band showing `catchOfTheDay` name, description, `tabular-nums` price, readable `"Catch of the day"` text marker, and fresh catch image (`loading="lazy"`). | `components.catch-highlight`, `components.catch-tag`, `colors.tertiary-light` |
| Menu (`#menu`) | `<h2>Menu</h2>` + 7 categories (`<h3>` with `1px` `outline-variant` divider). Dishes list name, price, description, and readable tags. | `colors.surface`, `colors.on-surface`, `colors.outline-variant`, `typography.heading-section`, `typography.heading-category`, `typography.body-strong`, `typography.meta-sm` |
| About (`#about`) | Warm sand alternating band with Story, Chef, and Local Fishermen / Sustainability plus dining room photography (`loading="lazy"`). | `components.section-warm`, `colors.surface-warm`, `colors.secondary`, `typography.body-base` |
| Reservations (`#reservations`) | Empty state (all fields blank, Notes marked optional); Error state (inline red errors + `aria-invalid` + focus on first error); Valid/Success state (`aria-live="polite"` banner showing guest name, date, time, party size). | `components.form-input`, `components.button-primary`, `components.error-banner`, `components.success-banner`, `colors.error`, `colors.success-container` |
| Visit Us (`#visit`) & Footer | Street address, hours, `tel:` & `https://wa.me/` links, static labelled map placeholder; dark footer matching address/hours + valid social links. | `components.map-placeholder`, `colors.surface-mist`, `colors.primary`, `colors.on-primary` |

### Responsive Behavior

- **Mobile (`375px`)**: Single-column stack, `24px` horizontal container gutter, mobile drawer header, stacked dish name/price/tags wrapping cleanly with zero horizontal overflow (`scrollWidth <= innerWidth`).
- **Tablet (`768px`)**: Single-line header links visible (or drawer cleanly transitioned), 2-column grid for menu categories and reservation form fields (`date`/`time`/`guests`), 2-column Visit us + map placeholder.
- **Desktop (`1280px`)**: `1200px` centered container, full-bleed `100svh` hero fitting cleanly within `1280x800`, 2-column editorial menu with `48px` gutter, split Catch of the Day & About blocks, `96px` vertical section seams.

### Accessibility Notes

- **Landmarks & Outline**: `<header>`, `<nav aria-label="Primary">`, `<main>`, and `<footer>`; exactly one `<h1>` in the hero, `<h2>` for each major section, `<h3>` for menu categories and About pillars.
- **Keyboard & Focus**: All interactive links, drawer toggle, inputs, and buttons are native `<a>`/`<button>`/`<input>`/`<select>`/`<textarea>` elements with a `2px solid` `:focus-visible` outline (`2px` offset). Burnt Coral (`#B83E25`) is used on light surfaces; Soft Coral (`#F3A18B`, `7.9:1` on Deep Sea Ink) is inherited throughout the sticky header, mobile drawer, hero, Catch of the Day, and footer.
- **Motion**: `@media (prefers-reduced-motion: reduce)` immediately disables scroll reveal offsets/transitions and smooth scrolling so all content remains visible and operable.

---

## Testing Strategy

1. **Automated Unit & DOM Tests (`npm test` via Vitest + `jsdom`)**:
   - **Data & Rendering (`tests/render.test.ts`)**:
     - Updating `restaurantName` in a test config updates header, footer, `<title>`, OG tags, and `Restaurant` JSON-LD (AC16, AC36, AC37).
     - Updating `catchOfTheDay` updates the Catch of the Day block with `"Catch of the day"` text tag (AC10, AC11).
     - Menu renders all 7 exact category headings with `>= 1` item each, dish descriptions/prices, and readable text tags (`gluten-free`, `spicy`, `catch of the day`) (AC7, AC8).
     - About renders separate Story, Chef, and Sustainability copy without lorem ipsum (AC12).
     - Visit us renders address, hours, `tel:` phone link, `https://wa.me/<digits>` WhatsApp link, and labelled map placeholder; Footer renders valid non-`#` social links matching address/hours (AC13, AC14, AC15).
     - Hero `<img>` lacks `loading="lazy"` and uses `fetchpriority="high"`; non-hero images include `loading="lazy"` and non-empty `alt` text (AC28, AC34).
   - **Interactions & Validation (`tests/interaction.test.ts`)**:
     - Mobile menu toggle via click/keyboard updates `aria-expanded` and accessible label; `Escape` closes menu and restores focus to toggle button; nav link click closes menu (AC5, AC6).
     - Reservation empty/whitespace submission blocks success state, renders per-field accessible errors, and moves focus to first invalid field (AC17, AC18).
     - Invalid email, invalid phone (<7 or >15 digits or bad chars), past local-timezone date, and invalid guest counts (`0`, `-1`, `2.5`, `13`) block submission, show specific accessible errors, and retain entered values (AC19, AC20, AC21, AC22).
     - Valid submission prevents default navigation, invokes `submitReservationRequest` hook with normalized payload, and renders `aria-live` success region with guest name, date, time, and party size without claiming confirmed booking (AC23, AC24).
2. **Production Build Verification**:
   - Run `npm run build` and verify `dist/index.html` and hashed assets are emitted cleanly with zero TypeScript/Vite errors (AC38).
   - Verify `npx -y @google/design.md lint DESIGN.md` passes with 0 errors.
3. **Browser & Visual Verification (Chrome DevTools + Lighthouse)**:
   - Serve `dist/` locally via `npm run preview` (or static HTTP server).
   - Capture screenshots and inspect layout, computed styles, zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`), contrast, and reservation error/success states at `375px`, `768px`, and `1280px` (AC9, AC25, AC27, AC32, AC33).
   - Verify hero CTA anchor scroll (`#reservations`, `#menu`) and `prefers-reduced-motion: reduce` emulation (AC2, AC3, AC29, AC30).
   - Run Lighthouse mobile audit in Chrome verifying Performance, Accessibility, Best Practices, and SEO each score `>= 90` (AC35).

---

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| External Unsplash image URLs return 404 or mismatched dimensions | Broken imagery, CLS > 0, or failed AC28/AC34 | Verify every Unsplash URL returns HTTP `200 image/*` during implementation, use `fit=crop&auto=format&q=80` with `srcset`, and set explicit `width`/`height` attributes matching container aspect ratios. |
| Local-timezone vs UTC date off-by-one bug in reservation date validation | Valid "today" booking rejected in certain timezones (fails AC21) | Format `today` using local `Date` methods (`getFullYear`, `getMonth() + 1`, `getDate`) and compare `YYYY-MM-DD` strings lexicographically; test boundary dates explicitly in Vitest. |
| Font loading delay or contrast failure over hero photography | Invisible text (FOIT), `< 4.5:1` contrast, or Lighthouse performance drop | Use `rel="preconnect"`, `font-display: swap`, fallback font stack (`Georgia, serif` / `system-ui, sans-serif`), and a localized dark lower-third scrim (`rgba(13, 34, 53, 0.88)`) behind hero copy. |
| Lighthouse mobile Performance < 90 due to large hero image bytes | Fails AC35 | Serve responsive `srcset` (`800w`, `1280w`, `1600w`) on the hero image, inline/bundle minimal CSS and `< 5 KB` JS, and pre-render static HTML at build time so LCP occurs without waiting for JS. |
