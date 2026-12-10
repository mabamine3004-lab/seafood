# WI-1 Code Review: Seafood Restaurant Website

## Summary

The implementation on `factory/wi-1-seafood-restaurant-website-with-a-premiu` is well-structured, clean, and closely aligned with `01-requirements.md`, `02-design.md`, and `DESIGN.md`. Build-time static HTML and `Restaurant` JSON-LD rendering (`src/render/page.ts`, `src/render/seo.ts`, `vite.config.ts`) cleanly keep configuration in `src/data/site.json` and `src/data/menu.json`, every styling value in `src/styles/main.css` maps to `DESIGN.md` custom properties in `src/styles/tokens.css`, all 45 unit/DOM tests pass (`npm test`), `npm run build` succeeds cleanly, `npx -y @google/design.md lint DESIGN.md` reports 0 errors (1 documented warning for the `motion` token block), and all five Unsplash photography URLs return HTTP `200 image/jpeg`. Design direction follows the three named Inspo references (`Mirazur`, `Atomix`, `Blue Bottle Coffee`) without copying branding, imagery, or copy.

However, checking interactive focus behavior, contrast, and semantic HTML against the acceptance criteria and Modern Web Guidance surfaced **3 blocking defects** (mobile navigation link focus hijacking, skip-link focus-ring contrast failing WCAG AA 3:1 on dark ink, and an invalid `role="region"` override on `<figure>` with `<figcaption>`) plus **5 non-blocking improvements**. Changes are requested before approval.

## Verification Run

- `npm ci --include=dev`: installed locked dependencies cleanly.
- `npm test`: `3` test files, `45` tests passed (`tests/design.test.ts`, `tests/render.test.ts`, `tests/interaction.test.ts`).
- `npm run build`: `tsc --noEmit && vite build` passed; emitted `dist/index.html` (`25.21 kB`), `dist/assets/index-Dpc-O5nG.css` (`17.88 kB`), `dist/assets/index-OcQMT_CF.js` (`6.70 kB`).
- `npx -y @google/design.md lint DESIGN.md`: `0` errors, `1` warning (`motion` top-level token map, documented in `02-design.md` and `04-implementation.md`).
- CSS token audit: `0` hardcoded colors, lengths, or durations in `src/styles/main.css` outside `@media` breakpoints; all 18 hex values in `DESIGN.md` are mapped in `src/styles/tokens.css`.
- External image check: all 5 configured Unsplash URLs returned `200 image/jpeg`.
- Contrast audit: all tested text and control pairs pass WCAG AA except `.skip-link:focus-visible` (`2.89:1` against `#0D2235`).

---

## Findings

### Blocking

#### 1. High — Mobile navigation link activation forces focus back to the header toggle button
- **File:** `src/client/nav.ts` (lines 36–49) and `tests/interaction.test.ts` (lines 139–149)
- **Problem:** `onLink` unconditionally calls `closeMenu(true)`, which executes `toggle.focus({ preventScroll: true })` whenever a visitor activates a navigation link inside `#mobile-nav`. When a mobile keyboard user opens the menu and selects `#menu`, `#about`, `#reservations`, or `#visit`, the page scrolls to that section while `document.activeElement` is forced back to `#menu-toggle` at the top of `<header>`. The next `Tab` press then jumps back to the top hero CTA instead of moving into the target section. On desktop viewports (`>= 48rem`), clicking any nav link also runs `closeMenu(true)` against a hidden toggle button. This violates **AC6** (focus must return to the menu button specifically *after Escape*) and **AC32** (keyboard operability).
- **Requested change:** In `src/client/nav.ts`, update `onLink` to close the menu only when open and without returning focus to `toggle` (e.g., `if (isOpen) { closeMenu(false); }`), leaving `closeMenu(true)` exclusively for `Escape` dismissal. Update the link-activation test in `tests/interaction.test.ts` (line 148) to assert that the menu closes and `aria-expanded` resets without pulling focus back to `#menu-toggle`.

#### 2. High — `.skip-link` focus indicator fails WCAG AA 3:1 contrast on dark header surfaces
- **File:** `src/styles/main.css` (lines 73–78, 115–133) and `tests/design.test.ts` (lines 18–26)
- **Problem:** `.skip-link` is rendered as a sibling before `<header id="site-header" class="site-header">` (`src/render/page.ts:153`) and positioned `fixed` at `top: 0.5rem; left: 0.5rem` directly over the `#0D2235` dark header/hero top scrim. Because it is outside `.site-header`, it inherits `:root`'s `--focus-ring-color: var(--color-tertiary)` (`#B83E25`). Its `2px` outline with `2px` `outline-offset` therefore renders in `#B83E25` directly against `#0D2235` (`2.89:1` contrast), failing **AC33** (`>= 3:1` for focus indicators against adjacent colours) and `DESIGN.md` (which prohibits Burnt Coral focus rings on dark ink).
- **Requested change:** Add `.skip-link` to the dark-surface focus-ring override selector in `src/styles/main.css` (lines 73–78) so it uses `--focus-ring-color: var(--color-tertiary-light)` (`#F3A18B`, `7.93:1` on `#0D2235`), and update `tests/design.test.ts` to assert `.skip-link` is included.

#### 3. High — Invalid ARIA role override (`role="region"`) on `<figure>` with `<figcaption>`
- **File:** `src/render/page.ts` (lines 260–272)
- **Problem:** The static map placeholder renders `<figure class="map-placeholder reveal" role="region" aria-label="...">` containing a `<figcaption>`. Under the WAI-ARIA in HTML specification, a `<figure>` with a `<figcaption>` descendant has an implicit `figure` role and forbids overriding its role to `region` (also noted in `04-implementation.md` line 86). This conflicts with semantic HTML and ARIA best practices (**AC31**).
- **Requested change:** In `src/render/page.ts` (lines 260–272), change `<figure class="map-placeholder reveal" role="region" ...>` / `<figcaption class="map-caption">` to `<div class="map-placeholder reveal" role="region" aria-label="...">` / `<div class="map-caption">` so the `region` role specified in `02-design.md` and checked by `tests/render.test.ts:205` is valid ARIA-in-HTML without overriding `<figure>` semantics.

---

### Non-Blocking

#### 4. Medium — Desktop navigation is hidden in static HTML until client JS executes
- **File:** `src/render/page.ts` (line 162) and `src/styles/main.css` (lines 64–66, 827–840)
- **Problem:** `#mobile-nav` is rendered in static HTML with `hidden`, and `src/styles/main.css:64-66` declares `[hidden] { display: none !important; }`. At desktop widths (`>= 48rem`), `.menu-toggle` is `display: none`, while `!important` overrides `.nav-links { display: flex; }`. As a result, before the deferred ES module `src/main.ts` executes (or when JS is unavailable), desktop visitors see no navigation controls at all, causing a brief flash of missing links on initial paint.
- **Requested change:** Remove `[hidden] { display: none !important; }` from `src/styles/main.css` (lines 64–66) — native UA `[hidden] { display: none; }` already hides `.field-error[hidden]` and closed mobile `.nav-links[hidden]`, while allowing `@media (min-width: 48rem) { .nav-links { display: flex; } }` to display desktop navigation immediately on first paint before `initNav()` runs.

#### 5. Low — Dead CSS rule `.reservation-status:empty`
- **File:** `src/styles/main.css` (lines 608–610)
- **Problem:** `src/render/page.ts:144` renders `<div id="reservation-status" role="status" aria-live="polite" aria-atomic="true"></div>` with an `id` and no `.reservation-status` class, so `.reservation-status:empty { display: none; }` never matches anything.
- **Requested change:** Delete the unused `.reservation-status:empty` rule rather than changing it to `#reservation-status:empty`, because keeping the live-region container rendered (instead of toggling `display: none`) ensures reliable screen-reader announcements when status text is inserted.

#### 6. Low — `reservations.maxGuests` from `site.json` is not used by client validation
- **File:** `src/client/reservation.ts` (lines 10, 105–107, 149–152)
- **Problem:** `src/render/page.ts:133` renders `max="${reservations.maxGuests}"` from `src/data/site.json`, and `README.md:37` states that `reservations` updates the maximum guest control. However, `src/client/reservation.ts:10` hardcodes `const maximumGuests = 12;` and the error message `'Guests must be a whole number from 1 through 12.'`, unlike `allowedTimeSlots` which is read from the rendered `<select>`.
- **Requested change:** Pass `maxGuests` (defaulting to `12`, read from `Number(controls.guests.max) || 12` in `initReservationForm`) into `validateReservation` so editing `reservations.maxGuests` in `src/data/site.json` updates both the HTML attribute and validation consistently.

#### 7. Low — Email validation regex allows multiple `@` characters
- **File:** `src/client/reservation.ts` (line 83)
- **Problem:** `/^\S+@\S+\.\S+$/` accepts malformed addresses containing more than one `@` (such as `a@b@c.com`), because `\S+` matches `@`.
- **Requested change:** Tighten the pattern to `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` and add a unit test case (e.g., `a@b@c.com`) in `tests/interaction.test.ts`.

#### 8. Low — Minor boundary-safety improvements in form and menu rendering
- **File:** `src/client/reservation.ts` (lines 206–211) and `src/render/page.ts` (lines 58–60, 150)
- **Problem:**
  1. In `src/client/reservation.ts:206-211`, the `change` handler clears field errors but does not call `clearStatus()`, unlike the `input` handler.
  2. In `src/render/page.ts:59`, `tagLabels[tag]` is interpolated without `escapeHtml` or a fallback if a maintainer mistypes a tag value in `src/data/menu.json`.
  3. In `src/render/page.ts:150`, `site.visit.whatsappDigits` is interpolated directly; stripping non-digits defensively or validating it at build time prevents broken `wa.me` URLs if a maintainer enters formatting characters.
- **Requested change:** Call `clearStatus()` in the `change` listener, render tags via `escapeHtml(tagLabels[tag] ?? tag)`, and normalize `whatsappDigits` with `.replace(/\D/g, '')` (or validate it explicitly during rendering).
