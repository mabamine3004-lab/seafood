# Release Notes: WI-1 — Seafood Restaurant Website

- **Work item:** WI-1 (high priority)
- **Branch:** `factory/wi-1-seafood-restaurant-website-with-a-premiu` (base `main`)
- **Version:** `1.0.0`
- **Release commit:** `7bb49a5` (plus this release commit)
- **Status:** Ready for board approval → merge into `main`
- **Artifacts:** [01-requirements.md](01-requirements.md) · [02-design.md](02-design.md) · [03-plan.md](03-plan.md) · [04-implementation.md](04-implementation.md) · [05-review.md](05-review.md) · [06-qa-report.md](06-qa-report.md)

This is the first release of the Salt & Tide seafood restaurant website: a static,
fast, fully responsive marketing site with a premium coastal design. It ships
green: `npm test` passes **51/51** tests, `npm run build` succeeds, and QA
approved every acceptance criterion with **0 defects**.

---

## What changed for users

Everything below is new in this release.

### Pages & sections

- **Home** — full-bleed hero with coastal photography, a one-line promise, and
  the two primary actions: **Book a table** and **See the menu**.
- **Menu** — seven scannable categories (Raw bar & oysters, Starters, Grilled
  fish, Shellfish platters, Sides, Desserts, Drinks), each dish with a name,
  short appetising description, tabular price, and plain-text dietary tags
  (Gluten-free, Spicy). Optimised for one-hand phone reading.
- **Catch of the day** — a highlighted, quickly updatable feature block.
- **About** — the story, the chef, and local-fishermen/sustainability copy.
- **Reservations** — a validated booking request form (name, phone, email, date,
  time, guests, notes) with a clear, honest success state that states the request
  is **not** a confirmed booking yet.
- **Visit us** — address, opening hours, labelled map placeholder, phone link,
  and a WhatsApp link.
- **Footer** — social links, hours, and address.

### Experience & quality

- **Design** — coastal and premium (deep sea ink, sand/foam neutrals, one warm
  coral accent), Newsreader serif headings with DM Sans body text, generous
  whitespace, and subtle scroll/hover motion that respects
  `prefers-reduced-motion`.
- **Responsive & mobile-first** — sticky header with an accessible mobile menu
  drawer (Escape/click dismissal, focus restoration), verified across
  `375px`, `390px`, `768px`, and `1280px` with zero horizontal overflow.
- **Accessibility (WCAG AA)** — semantic landmarks, single `<h1>`, skip link,
  visible focus rings, labelled inputs, `aria-invalid` validation errors, and
  contrast ratios ≥ 4.5:1 for text.
- **Performance** — priority-loaded hero image, lazy-loaded + `srcset`
  below-the-fold images with explicit dimensions, minimal JS, `CLS 0.00` and a
  cold-load LCP of ~178 ms in the QA trace.
- **SEO & social** — per-page title and meta description, canonical URL, Open
  Graph tags, and schema.org `Restaurant` JSON-LD generated at build time from
  configuration.

### Editable content (no code changes required)

- **`src/data/site.json`** — restaurant name, tagline, SEO/social metadata,
  photography, About copy, reservation slots and max guests, visit details,
  opening hours, phone/WhatsApp, and social links.
- **`src/data/menu.json`** — the seven categories, dishes, prices, dietary tags,
  and the single `catchOfTheDay` entry.

Updating the Catch of the Day updates the highlighted block after a rebuild —
**no component or stylesheet edits needed**.

---

## Upgrade notes

- **No database, API, or paid service is required.** The site is a fully static
  bundle; deploy the contents of `dist/` to any static host or CDN.
- **Node.js 22.12 or newer** is required to build.
- **Replace placeholder details before a real launch.** `src/data/site.json`
  ships with example values (`Salt & Tide`, an example Cornwall address/phone,
  `https://saltandtide.example.com` canonical URL, and example Instagram/
  Facebook URLs). Update `siteUrl`, address, `phoneHref`, `whatsappDigits`, and
  social URLs, then rebuild. Keep `phoneHref` in `tel:` format and
  `whatsappDigits` as international digits only.
- **Reservations have no backend by design.** The form validates and normalises
  the request, then calls the single hook **`submitReservationRequest`** in
  `src/services/booking.ts`. Replace that clearly marked function with your
  booking provider to go live. Until then it returns an accepted local request
  and tells guests the booking is not confirmed.
- **No breaking changes** — this is the initial release, so there is nothing to
  migrate.
- **No new secrets or environment variables** are introduced.

---

## How to verify after deploying

1. **Static assets load** — open the deployed URL. The page renders the hero,
   menu, Catch of the Day, About, Reservations, Visit, and Footer with no
   console errors and no failed image requests.
2. **Primary CTAs work** — click **Book a table** and **See the menu**; each
   jumps to its section (`#reservations`, `#menu`) without a page reload.
3. **Mobile menu** — at a phone width, open the header menu, confirm
   `aria-expanded` toggles, and verify Escape restores focus to the toggle and a
   link tap closes the drawer.
4. **Reservation validation** — submit an empty form and confirm inline
   `Error: …` messages with focus moved to the first invalid field; then submit a
   valid request and confirm the polite status message appears and states the
   booking is not confirmed.
5. **Content configuration** — change `restaurantName` in `src/data/site.json`,
   rebuild, and confirm it updates the header, footer, `<title>`, `og:title`,
   and JSON-LD `name`.
6. **SEO/social** — view source / inspect the head for `<title>`, meta
   description, canonical link, Open Graph tags, and a valid `Restaurant`
   JSON-LD block listing 8 menu sections (Catch of the day + 7 categories).
7. **Search Console / rich results** — run the deployed URL through
   [Google Rich Results Test](https://search.google.com/test/rich-results) to
   confirm the `Restaurant` structured data parses.

Reproduce locally with:

```sh
npm ci --include=dev
npm test          # 51/51 tests should pass
npm run build     # emits dist/
npm run preview   # serve dist/ locally for the checks above
```

---

## How to roll back

This release is additive and self-contained, so rollback is simple:

- **Static host / CDN rollback:** re-deploy the previous `dist/` build (or the
  prior known-good release directory) to the host. No data migration or
  server-side state needs undoing.
- **Repository rollback:** if `main` has been merged, revert the merge or the
  release commit on `main`:

  ```sh
  git revert -m 1 <merge-commit-or-7bb49a5>
  ```

  Then rebuild and redeploy `dist/`.
- **Partial rollback:** because all copy, prices, images, and the daily catch
  live in `src/data/site.json` and `src/data/menu.json`, you can revert just the
  content without touching code. If a specific previous build was good, restore
  those two files, rebuild, and redeploy.
- **No persistent side effects:** there is no database, cache warming, secrets
  rotation, or scheduled job to reverse.
