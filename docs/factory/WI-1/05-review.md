# WI-1 Code Review: Seafood Restaurant Website (Rework Round 1)

## Summary

All 3 blocking defects and 5 non-blocking findings from the initial review (`9b01a93`) have been cleanly resolved in commits `1b42789` and `efe70c5`, with regression tests added for every change and `CHANGELOG.md` / `docs/factory/WI-1/04-implementation.md` updated accordingly.

Re-inspecting the full branch (`main...HEAD`) against `01-requirements.md`, `02-design.md`, `DESIGN.md`, and Modern Web Guidance confirms:
- **Correctness & Requirements:** Build-time static HTML and `Restaurant` JSON-LD rendering (`src/render/page.ts`, `src/render/seo.ts`, `vite.config.ts`) cleanly source restaurant identity, contact details, menu categories, and Catch of the Day from `src/data/site.json` and `src/data/menu.json`; reservation validation (`src/client/reservation.ts`) enforces all field rules including configured `reservations.maxGuests` and routes valid submissions solely through `submitReservationRequest` (`src/services/booking.ts`).
- **Design & Token Discipline:** `DESIGN.md` names its three Inspo references (`Mirazur`, `Atomix`, `Blue Bottle Coffee`) without copying branding, imagery, or copy; `npx -y @google/design.md lint DESIGN.md` reports `0` errors (`1` documented warning for the `motion` token block); `src/styles/main.css` contains `0` hardcoded colors, lengths, or durations outside `@media` breakpoints and maps every visual value to `src/styles/tokens.css`.
- **Accessibility & Modern Web Patterns:** Semantic landmarks, single `<h1>` skip-link target with `tabindex="-1"`, valid `<div role="region">` map container (no invalid `<figure>` override), WCAG AA focus rings (`#F3A18B` Soft Coral on `.skip-link`, header, hero, Catch of the Day, and footer; `#B83E25` Burnt Coral on light surfaces), mobile drawer link dismissal without focus hijacking (`Escape` restores focus to `#menu-toggle`), immediate desktop navigation rendering before client JS execution, and full `prefers-reduced-motion` support.
- **Security & Hygiene:** All dynamic HTML and JSON-LD outputs are escaped (`src/render/escape.ts`, `serializeJsonLd`), unknown menu tags are escaped with fallback, WhatsApp URLs normalize to digits only, reservation status rendering uses safe DOM nodes (`textContent`), and no secrets, debug statements, or dead code are present.

The branch meets all acceptance criteria and the Definition of Done. **Approved** to proceed to QA & Testing.

## Verification Run

- `npm ci --include=dev`: installed locked dependencies cleanly.
- `npm test`: `3` test files, `51` tests passed (`tests/design.test.ts` [4], `tests/render.test.ts` [16], `tests/interaction.test.ts` [31]).
- `npm run build`: `tsc --noEmit && vite build` passed; emitted `dist/index.html` (`25.19 kB`), `dist/assets/index-hXXzRILt.css` (`17.82 kB`), `dist/assets/index-5H3Olo0y.js` (`6.79 kB`).
- `npx -y @google/design.md lint DESIGN.md`: `0` errors, `1` warning (`motion` top-level token map, explained in `02-design.md` and `04-implementation.md`).
- CSS token & hygiene audit: `0` hardcoded hex/rgb values or length/duration literals in `src/styles/main.css` outside `@media` breakpoints; `0` debug statements or `TODO`/`FIXME` markers in `src/` or `tests/`.
- Built output check (`dist/index.html`): valid `Restaurant` JSON-LD with `8` menu sections (`Catch of the day` + 7 categories); `.map-placeholder` rendered as `<div role="region">` with no `<figure role="region">`.

## Resolution of Prior Review Findings

| Prior Finding | Status | Verified In |
|---|---|---|
| 1. High (Blocking) — Mobile nav link clicks hijacked focus back to `#menu-toggle` | Resolved | `src/client/nav.ts` (`onLink` calls `closeMenu(false)` only when `isOpen`); `tests/interaction.test.ts` |
| 2. High (Blocking) — `.skip-link` focus ring failed WCAG AA 3:1 on dark header surface | Resolved | `src/styles/main.css` (`.skip-link` added to `--focus-ring-color: var(--color-tertiary-light)`); `tests/design.test.ts` |
| 3. High (Blocking) — Invalid `role="region"` override on `<figure>` with `<figcaption>` | Resolved | `src/render/page.ts` (changed to `<div class="map-placeholder reveal" role="region">` / `<div class="map-caption">`); `tests/render.test.ts` |
| 4. Medium — Desktop navigation hidden until JS executed due to `[hidden] { display: none !important; }` | Resolved | `src/styles/main.css` (removed `!important` override); `tests/design.test.ts` |
| 5. Low — Dead `.reservation-status:empty` CSS rule | Resolved | `src/styles/main.css` (deleted); `tests/design.test.ts` |
| 6. Low — Client validation hardcoded `maxGuests = 12` instead of using rendered config | Resolved | `src/client/reservation.ts` (reads `#guests` `max` attribute and passes to `validateReservation`); `tests/interaction.test.ts` |
| 7. Low — Email validation regex allowed multiple `@` characters | Resolved | `src/client/reservation.ts` (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`); `tests/interaction.test.ts` |
| 8. Low — Status clearing on `change` and HTML/URL boundary hardening | Resolved | `src/client/reservation.ts` (`clearStatus()` on `change`), `src/render/page.ts` (`escapeHtml(tagLabels[tag] ?? tag)` and `.replace(/\D/g, '')`); `tests/interaction.test.ts`, `tests/render.test.ts` |

---

## Findings

### Blocking

None.

### Non-Blocking

None.
