# Changelog

All notable changes to this project are documented in this file. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

WI-2 animation enhancements, targeting version `1.1.0` (see `docs/factory/WI-2/07-release-notes.md`). No new runtime dependencies; all motion is compositor-only and fully respects `prefers-reduced-motion`.

### Added

- Token-driven staggered hero entrance (heading, tagline, CTA group) completing within 640ms independently of hero image load, with immediate cancellation on keyboard focus.
- Three-rate coastal hero parallax (`hero-image`, middle `.hero-coastal-layer` wave band, and `.hero-content`) and clipped differential depth on the About photographs, driven by CSS Scroll-Driven Animations with an event-driven `requestAnimationFrame` and static fallback (`src/client/motion.ts`).
- "From the sea to the plate" decorative inline-SVG fish journey from the hero ocean to Catch of the Day (with a compact route below `48rem` and a static fish-on-plate fallback for reduced-motion or static mode) paired with a finite leap wave swell and one-shot Catch of the Day shimmer.
- DOM-order `--reveal-index` stagger across `[data-reveal-group]` sections and dish rows in `src/client/reveal.ts`, plus compositor-only micro-interactions, `.field-control` focus accents, and animated status/error transitions.
- Automated tests in `tests/motion.test.ts`, `tests/design.test.ts`, `tests/render.test.ts`, and `tests/interaction.test.ts` covering motion driver selection, parallax/fish clamping, off-screen/hidden-tab pausing, token parity, compositor-only rules, drawer `inert` transitions, and non-rehiding reduced motion.

### Changed

- Restricted all CSS transitions and keyframes in `src/styles/main.css` to `transform` and `opacity` only (moving `.site-header` backdrop transitions to `.site-header::before` opacity), consuming all motion values from `DESIGN.md` / `src/styles/tokens.css`.
- Updated `src/client/nav.ts` mobile drawer dismissal to fade/slide out smoothly while applying `inert`, `aria-hidden="true"`, and `Escape` focus restoration synchronously at activation.
- Scoped `vitest.config.ts` collection to `tests/**/*.test.ts`.

### Fixed

- Hero copy entrance no longer replays from `opacity: 0` after focus moves through the hero; once settled, `#home` keeps its content visible.
- `:active` press feedback now wins over `:hover` lift on buttons and links (natural LVHA ordering).
- Keyboard focus on a not-yet-revealed section now reveals it permanently instead of allowing it to re-hide on blur.
- Removed duplicate `::after` underlines on `.contact-links a` and `.footer-list a`.

## [1.0.0]

Initial public release (see `docs/factory/WI-1/07-release-notes.md`).

### Added

- Initial Salt & Tide coastal restaurant website with a full-bleed hero, sticky responsive navigation and anchored sections.
- Seven-category menu with dish descriptions, prices and readable dietary tags, driven by `src/data/menu.json`.
- Independently editable Catch of the Day feature and responsive, lazy-loaded Unsplash photography.
- Story, chef, local sourcing, visit information, map placeholder, contact links and configured footer content.
- Accessible reservation form with client-side validation, focus management, clear request feedback and a single booking-service hook.
- Static Vite build pipeline with SEO metadata, Open Graph tags and Restaurant JSON-LD generated from `src/data/site.json`.
- Coastal editorial design tokens, reduced-motion support, automated rendering/interaction tests and maintainer documentation.

### Changed

- Soft Coral focus rings now cover every dark surface, while Burnt Coral remains the light-surface focus color.
- Menu category headings increased to 24px Newsreader 600 for clearer scanning.
- Hero display type now scales fluidly from 44px to a 76px desktop maximum.

### Fixed

- Mobile navigation link clicks now close the drawer without pulling focus back to the menu toggle button, reserving toggle focus restoration for `Escape`.
- Skip-link focus ring now uses Soft Coral (`#F3A18B`) against the dark header surface for WCAG AA contrast.
- Static map placeholder now uses a semantic `<div>` container with `role="region"` instead of overriding `<figure>` with `<figcaption>`.
- Desktop navigation links render immediately before client JavaScript executes, and reservation validation now enforces the configured `reservations.maxGuests` limit, rejects multiple `@` signs in email addresses, and clears status banners on field `change` events.
