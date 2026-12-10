# WI-1 QA Report: Seafood Restaurant Website

## Summary

QA verification of `factory/wi-1-seafood-restaurant-website-with-a-premiu` (`4f28006`) against every acceptance criterion in [01-requirements.md](01-requirements.md) is complete. All automated checks (`npm ci --include=dev`, `npm test`, `npm run build`, `npm run lint:design`), static build/SEO/JSON-LD inspections, WCAG AA contrast calculations, and live Chrome DevTools verifications (`375x812`, `390x844`, `768x1024`, `1280x800`) passed with **0 console errors**, **0 failed network requests**, and **0 defects**.

**Verdict:** Approved (`approved`)

---

## Build, Test & Static Verification

| Check | Command | Result | Observed Output |
|---|---|---|---|
| Clean dependency install | `npm ci --include=dev` | Pass | Installed 109 packages cleanly in 1s (exit 0) |
| Unit & DOM test suite | `npm test` | Pass | Vitest v3.2.7: 3 test files passed, **51/51** tests passed (`tests/design.test.ts` [4], `tests/render.test.ts` [16], `tests/interaction.test.ts` [31]) |
| Typecheck & production build | `npm run build` | Pass | `tsc --noEmit && vite build` emitted `dist/index.html` (25.19 kB / 5.70 kB gzip), `dist/assets/index-hXXzRILt.css` (17.82 kB / 3.54 kB gzip), `dist/assets/index-5H3Olo0y.js` (6.79 kB / 2.88 kB gzip) |
| Design system lint | `npm run lint:design` | Pass | `@google/design.md lint DESIGN.md`: **0 errors**, 1 documented warning (`motion` top-level token map) |
| Hygiene & config separation | `grep` on `src/` & `tests/` | Pass | 0 `console.log`/`debug`/`warn`, `debugger`, `TODO`, `FIXME`, secrets, or hardcoded venue/menu strings outside `src/data/` |

---

## Acceptance Criteria Results

| Criterion | Result | Evidence |
|---|---|---|
| **AC1 — Hero content** | Pass | Verified in Chrome (`1280x800`, `768x1024`, `390x844`) and screenshots (`qa/desktop-1280-hero.png`, `qa/mobile-390-hero.png`): `#home` spans full viewport width (`1280x800` / `100svh`), renders `<h1>Salt & Tide</h1>`, concise tagline (`"The day’s catch, cooked over fire and served beside the sea."`), coastal Unsplash hero image (`naturalWidth: 1280`, HTTP `200`), primary `"Book a table"` CTA, and secondary `"See the menu"` CTA. |
| **AC2 — Reservation CTA** | Pass | Clicked `"Book a table"` (`#reservations`) in Chrome at `1280x800`: URL hash updated to `#reservations` without page reload, and `#reservations-title` (`top: 224`) + `#reservation-form` (`top: 224`) scrolled cleanly into the viewport below the `80px` sticky header (`reservationsRect.top: 80.14`). |
| **AC3 — Menu CTA** | Pass | Clicked `"See the menu"` (`#menu`) in Chrome at `1280x800`: URL hash updated to `#menu` without reload, bringing `#menu` (`top: 80`, `#menu-title` `top: 176`) and all 7 menu categories into view. |
| **AC4 — Sticky navigation** | Pass | Scrolled past hero in Chrome: `#site-header` remained fixed at `top: 0` (`position: fixed`), gained `.is-scrolled` (`rgba(13, 34, 53, 0.96)`), and exposed links to `Home`, `Menu`, `About`, `Reservations`, and `Visit us`. |
| **AC5 — Mobile menu** | Pass | Tested `#menu-toggle` at `390x844` in Chrome via click, `Enter`, and `Space`: toggled `#mobile-nav` visibility, updated `aria-expanded` (`"false"` ↔ `"true"`) and `aria-label` (`"Open navigation menu"` ↔ `"Close navigation menu"`). Covered in `tests/interaction.test.ts`. |
| **AC6 — Mobile menu dismissal** | Pass | Tested at `390x844` in Chrome: pressing `Escape` while focus was inside `#mobile-nav` closed the drawer and restored focus to `#menu-toggle`; clicking `#mobile-nav a[href="#menu"]` closed the drawer (`aria-expanded="false"`, `hidden=true`), navigated to `#menu`, and did not pull focus back to `#menu-toggle` (`activeElement: BODY`). Covered in `tests/interaction.test.ts`. |
| **AC7 — Menu categories** | Pass | Verified in Chrome accessibility tree and `tests/render.test.ts`: `#menu` renders `<h3>` headings in exact order for `"Raw bar & oysters"` (3 items), `"Starters"` (3 items), `"Grilled fish"` (3 items), `"Shellfish platters"` (2 items), `"Sides"` (3 items), `"Desserts"` (3 items), and `"Drinks"` (3 items). |
| **AC8 — Dish information** | Pass | Verified in Chrome (`qa/desktop-1280-full.png`, `qa/mobile-375-menu.png`) and `tests/render.test.ts`: every dish renders name, description, tabular price, and plain-text dietary tags (`Gluten-free`, `Spicy`), never color-only indicators. |
| **AC9 — Phone menu readability** | Pass | Checked in Chrome at `375x812` (`qa/mobile-375-menu.png`): `window.innerWidth === 375`, `document.documentElement.scrollWidth === 375`, and `0` `.dish-list > li` items exceeded their container width (`dishOverflow: 0`). |
| **AC10 — Catch of the day** | Pass | Verified `#catch` in Chrome (`qa/desktop-1280-full.png`, `qa/mobile-390-full.png`) and `src/data/menu.json`: renders `"Charred Cornish hake"`, description, `"£32"`, `"Catch of the day"` text tag, and featured dish image (`naturalWidth: 640`, HTTP `200`) on Deep Sea Ink (`#0D2235`). |
| **AC11 — Catch updates** | Pass | Verified `src/render/page.ts` and `src/render/seo.ts` read exclusively from `menu.catchOfTheDay` (`grep` found zero hardcoded catch text in components/CSS), and `tests/render.test.ts` confirms changing `catchOfTheDay` updates `#catch` without component or stylesheet edits. |
| **AC12 — About content** | Pass | Verified in Chrome (`#about`) and `tests/render.test.ts`: renders separate sections for `"Our story"`, `"Chef Mara Ellison"`, and `"Local boats, lighter footprint"` with natural coastal copy and zero lorem ipsum or placeholder filler. |
| **AC13 — Visit information** | Pass | Verified `#visit` in Chrome accessibility tree and screenshots: renders address (`14 Harbour Lane, Seabrook, Cornwall TR11 2QA`), opening hours (`Tu–Th 17:00–22:00`, `Fr–Sa 12:00–22:30`, `Su 12:00–20:00`), phone (`+44 (0)1326 555 014`), WhatsApp link (`WhatsApp us`), and clearly labelled map region (`"Coastal map placeholder"`, `"50.1528° N, 5.0656° W · Seabrook harbour"`). |
| **AC14 — Contact links** | Pass | Verified in Chrome DOM/a11y tree and `tests/render.test.ts`: phone link `href` is `"tel:+441326555014"` and WhatsApp link `href` is `"https://wa.me/441326555014"` (digits normalized via `.replace(/\D/g, '')`). |
| **AC15 — Footer** | Pass | Verified `<footer>` in Chrome and `tests/render.test.ts`: displays matching address and opening hours plus accessible social links (`Instagram` → `https://www.instagram.com/`, `Facebook` → `https://www.facebook.com/`), with no empty or `#` hrefs. |
| **AC16 — Restaurant identity configuration** | Pass | Verified `src/data/site.json` is the single source of truth (`grep` found zero hardcoded `"Salt & Tide"` strings in `src/render/`, `src/client/`, `src/styles/`, `index.html`), and `tests/render.test.ts` confirms changing `restaurantName` updates header `.brand`, `.footer-brand`, `<title>`, `og:title`, and JSON-LD `name`. |
| **AC17 — Reservation fields** | Pass | Verified in Chrome accessibility tree (`#reservation-form`): visible labels for `Name`, `Phone`, `Email`, `Date`, `Time`, `Guests`, and `Notes (optional)` (the only optional field, marked in both label and `.form-note`), plus submit button `"Request reservation"`. |
| **AC18 — Required-field errors** | Pass | Submitted empty form in Chrome (`qa/desktop-1280-reservation-errors.png`) and tested whitespace-only `name`: `#reservation-status` stayed empty, all 6 required fields received `aria-invalid="true"`, `aria-describedby="<field>-error"`, and visible `Error: ...` text, and `document.activeElement.id` moved to `"name"`. |
| **AC19 — Invalid email** | Pass | Submitted `"not-an-email"` and `"a@b@c.com"` in Chrome: submission blocked (`statusText: ""`), entered value retained, and `#email-error` displayed `"Error: Enter an email address in the format you@example.com."`. |
| **AC20 — Invalid phone** | Pass | Submitted `"123456"` (<7 digits), `"1234567890123456"` (>15 digits), and `"abc-1234567"` in Chrome: submission blocked, entered values retained, and `#phone-error` explained the 7–15 digit and allowed character rules. |
| **AC21 — Past date** | Pass | Submitted yesterday's local date (`"2026-12-09"` against `"2026-12-10"`) in Chrome: submission blocked, no success banner shown, and `#date-error` showed `"Error: Choose today or a future date for your reservation."`. Local-timezone formatting and leap-year/calendar validation also covered in `tests/interaction.test.ts`. |
| **AC22 — Invalid guest count** | Pass | Submitted `"0"`, `"-1"`, `"2.5"`, and `"13"` in Chrome: submission blocked and `#guests-error` showed `"Error: Guests must be a whole number from 1 through 12."`. Custom `maxGuests` config also verified in `tests/interaction.test.ts`. |
| **AC23 — Valid submission** | Pass | Submitted valid details both with and without notes in Chrome (`qa/desktop-1280-reservation-success.png`): default form submission prevented (no reload), `#reservation-status` (`role="status"`, `aria-live="polite"`) rendered `"Request received, Sam Fisher. Your request is for 4 guests on 2026-12-10 at 19:00. This is not a confirmed booking. We will contact you to confirm availability."`. |
| **AC24 — Booking-service hook** | Pass | Inspected `src/client/reservation.ts` and `src/services/booking.ts`: `initReservationForm` routes valid payloads solely through `submitReservationRequest(payload)`, documented as the single replacement point. Verified in `tests/interaction.test.ts`. |
| **AC25 — Documented visual system** | Pass | Verified live computed styles in Chrome against `DESIGN.md`: `bodyBg: rgb(247, 249, 250)` (`#F7F9FA`), `primaryBtnBg: rgb(184, 62, 37)` (`#B83E25`), `Newsreader` headings (`h1` `44px` at 375/390px → `76px` at 1280px; `h2` `36px`; menu `h3` `24px`), `DM Sans` body (`18px`), matching `DESIGN.md` and `tests/design.test.ts`. |
| **AC26 — Design references** | Pass | Inspected `DESIGN.md`: documents three Inspo hospitality/editorial references (`Mirazur`, `Atomix`, `Blue Bottle Coffee`), color hex palette, typography scale, spacing scale, motion tokens, and component specs; `@google/design.md lint` passed with 0 errors. |
| **AC27 — Responsive layouts** | Pass | Verified in Chrome across `375x812`, `390x844`, `768x1024`, and `1280x800` (with screenshots inspected): `scrollWidth === innerWidth` at all widths (`375`, `390`, `768`, `1280`), zero clipped text, overlapping controls, or unreachable elements. |
| **AC28 — Photography** | Pass | Verified in Chrome network log (`200` on all 4 Unsplash images) and DOM: hero ocean coast (`hero-image`), fresh catch dish (`catch-image`), quiet coast (`about-coast`), and dining room (`about-dining`) all rendered (`complete: true`, `naturalWidth > 0`) with concise descriptive `alt` text. |
| **AC29 — Subtle motion** | Pass | Inspected `src/styles/main.css` and Chrome rendering: `.reveal` uses `420ms cubic-bezier(0.22, 1, 0.36, 1)` upward fade/slide once via `IntersectionObserver`, `.button` transitions explicit properties over `180ms`, and all 13 `.reveal` elements resolved to `opacity: 1` (`hiddenReveals: 0`). |
| **AC30 — Reduced motion** | Pass | Emulated `prefers-reduced-motion: reduce` in Chrome and reloaded: `matchMedia('(prefers-reduced-motion: reduce)').matches === true`, `reveal-ready` not applied to `<html>`, all 13 `.reveal` elements immediately visible (`opacity: 1`, `transform: none`), `scrollBehavior: "auto"`, and `.button:hover { transform: none }` in `src/styles/main.css`. |
| **AC31 — Semantic structure** | Pass | Inspected Chrome accessibility snapshot: exposes `banner` (`<header>`), `navigation "Primary"`, `main`, `contentinfo` (`<footer>`), single `h1`, logically nested `h2`/`h3` headings, `<div role="region">` map placeholder (no `<figure role="region">` override), and native links/buttons/labelled inputs. |
| **AC32 — Keyboard access** | Pass | Traversed interactive controls via real `Tab` key presses in Chrome: `.skip-link`, header links, hero CTAs, and form inputs received focus with `:focus-visible` `2px solid` `2px` offset outlines (`rgb(243, 161, 139)` `#F3A18B` on dark surfaces; `rgb(184, 62, 37)` `#B83E25` on light surfaces). |
| **AC33 — Contrast** | Pass | Computed WCAG 2.1 contrast ratios for all `tokens.css` pairs: Ink on Foam (`15.33:1`), Slate on Foam (`6.79:1`), White on Burnt Coral (`5.59:1`), Slate on Warm Sand (`5.94:1`), Burnt Coral on Warm Sand (`4.63:1`), Soft Coral on Ink (`7.93:1`), Crimson on Error Container (`7.98:1`), Success on Success Container (`9.87:1`), Harbor Slate border on White (`4.65:1`). All meet `>= 4.5:1` (text) and `>= 3:1` (boundaries/focus). |
| **AC34 — Image loading** | Pass | Verified in Chrome DOM & network requests: `.hero-image` has `fetchpriority="high"` and no `loading="lazy"`; all 3 below-the-fold images (`catch-image`, `about-coast`, `about-dining`) have `loading="lazy"`, responsive `srcset`, and explicit `width`/`height` attributes. |
| **AC35 — Lighthouse quality** | Pass | Audited `http://127.0.0.1:4173/` (`dist/` via `npm run preview`) in Chrome DevTools `lighthouse_audit` (`device: "mobile"`, `mode: "navigation"`): **Accessibility: 100**, **Best Practices: 100**, **SEO: 100**. Because `lighthouse_audit` excludes Performance, ran `performance_start_trace` on cold reload (`ignoreCache: true`): **LCP: 178 ms** (TTFB `9 ms`, Render delay `169 ms`), **CLS: 0.00**. |
| **AC36 — Search and social metadata** | Pass | Inspected `dist/index.html` head: `<title>Salt &amp; Tide \| Coastal seafood from the day boats</title>`, non-empty `<meta name="description">`, `<link rel="canonical" href="https://saltandtide.example.com/">`, and `og:title`, `og:description`, `og:type`, `og:url`, `og:image`, `og:image:alt`. |
| **AC37 — Restaurant structured data** | Pass | Parsed `<script type="application/ld+json">` from `dist/index.html`: valid `Restaurant` schema with `name`, `address`, `telephone` (`+441326555014`), `openingHours` (`Tu,We,Th 17:00-22:00`, `Fr,Sa 12:00-22:30`, `Su 12:00-20:00`), `openingHoursSpecification`, `image`, `url`, `servesCuisine` (`Coastal seafood`), and `hasMenu` (8 sections: `Catch of the day` + 7 categories) matching visible content. |
| **AC38 — Static production build** | Pass | Ran `npm ci --include=dev && npm run build`: exited 0 and emitted self-contained static site under `dist/` (`index.html`, CSS, JS, `favicon.svg`, `robots.txt`). |
| **AC39 — Maintainer documentation** | Pass | Verified `README.md`: clearly documents Node version, local install/run (`npm install`, `npm run dev`), testing/lint/build/preview commands, `dist/` deployment, `src/data/site.json` fields (`restaurantName`, contact, hours, social, images), `src/data/menu.json` (items, prices, `catchOfTheDay`), and `submitReservationRequest` in `src/services/booking.ts`. |

---

## Chrome DevTools Artifacts

Screenshots captured from `npm run preview` (`http://127.0.0.1:4173/`) and visually inspected:
- [desktop-1280-hero.png](qa/desktop-1280-hero.png)
- [desktop-1280-full.png](qa/desktop-1280-full.png)
- [desktop-1280-reservation-errors.png](qa/desktop-1280-reservation-errors.png)
- [desktop-1280-reservation-success.png](qa/desktop-1280-reservation-success.png)
- [tablet-768-hero.png](qa/tablet-768-hero.png)
- [tablet-768-full.png](qa/tablet-768-full.png)
- [mobile-390-hero.png](qa/mobile-390-hero.png)
- [mobile-390-menu-open.png](qa/mobile-390-menu-open.png)
- [mobile-390-full.png](qa/mobile-390-full.png)
- [mobile-375-menu.png](qa/mobile-375-menu.png)

Console messages across all loads and interactions: `0`. Failed network requests: `0`.

---

## Defects

None.
