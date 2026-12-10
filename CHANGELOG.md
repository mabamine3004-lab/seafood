# Changelog

All notable changes to this project are documented in this file. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

Initial public release, targeting version `1.0.0` (see `docs/factory/WI-1/07-release-notes.md`).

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
