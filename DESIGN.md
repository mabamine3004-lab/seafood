---
version: alpha
name: Salt & Tide Coastal Editorial
description: Design system for a coastal seafood restaurant website pairing deep sea ink, foam and sand neutrals, and burnt coral with Newsreader serif headings and DM Sans body typography.
colors:
  primary: "#0D2235"
  primary-container: "#16344E"
  primary-frosted: "rgba(13, 34, 53, 0.96)"
  primary-scrim: "rgba(13, 34, 53, 0.88)"
  primary-transparent: "rgba(13, 34, 53, 0)"
  on-primary: "#F7F9FA"
  secondary: "#465A69"
  on-secondary: "#FFFFFF"
  tertiary: "#B83E25"
  tertiary-hover: "#9C321C"
  on-tertiary: "#FFFFFF"
  tertiary-light: "#F3A18B"
  surface: "#F7F9FA"
  surface-warm: "#EFE9DF"
  surface-mist: "#E3EBEF"
  surface-card: "#FFFFFF"
  on-surface: "#0D2235"
  on-surface-variant: "#465A69"
  outline: "#637786"
  outline-variant: "#C9D4DC"
  error: "#B3261E"
  on-error: "#FFFFFF"
  error-container: "#FDECEC"
  on-error-container: "#8C1D18"
  success: "#146C43"
  on-success: "#FFFFFF"
  success-container: "#ECF6F0"
  on-success-container: "#0B462B"
typography:
  hero-display:
    fontFamily: Newsreader
    fontSize: 4.75rem
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: -0.025em
  hero-display-compact:
    fontFamily: Newsreader
    fontSize: 2.75rem
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: -0.025em
  brand-wordmark:
    fontFamily: Newsreader
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.01em
  heading-section:
    fontFamily: Newsreader
    fontSize: 36px
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: -0.02em
  heading-category:
    fontFamily: Newsreader
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.01em
  heading-sub:
    fontFamily: Newsreader
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.01em
  body-base:
    fontFamily: DM Sans
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0px
  body-strong:
    fontFamily: DM Sans
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: 0px
  meta-sm:
    fontFamily: DM Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: 0px
  label-sm:
    fontFamily: DM Sans
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0.01em
rounded:
  none: 0px
  xs: 2px
  sm: 4px
  md: 8px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  section-gap: 96px
  container-gutter: 24px
  container-max: 1200px
  header-height: 80px
  control-min: 48px
  control-padding: 14px
  input-padding: 12px
  prose-measure: 640px
  border-thin: 1px
  focus-ring: 2px
  focus-offset: 2px
  header-blur: 8px
motion:
  reveal-duration: 420ms
  interaction-duration: 180ms
  reveal-distance: 16px
  ease-out: "cubic-bezier(0.22, 1, 0.36, 1)"
components:
  site-header:
    backgroundColor: "{colors.primary-frosted}"
    textColor: "{colors.on-primary}"
  hero-scrim:
    backgroundColor: "{colors.primary-scrim}"
  hero-scrim-clear:
    backgroundColor: "{colors.primary-transparent}"
  button-primary:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-tertiary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.sm}"
    padding: 14px
  button-primary-hover:
    backgroundColor: "{colors.tertiary-hover}"
    textColor: "{colors.on-tertiary}"
  button-secondary-hero:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.sm}"
    padding: 14px
  catch-highlight:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: 32px
  catch-tag:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.tertiary-light}"
    typography: "{typography.label-sm}"
    padding: 4px
  section-warm:
    backgroundColor: "{colors.surface-warm}"
    textColor: "{colors.on-surface}"
    padding: 64px
  map-placeholder:
    backgroundColor: "{colors.surface-mist}"
    textColor: "{colors.on-surface}"
    typography: "{typography.meta-sm}"
    rounded: "{rounded.sm}"
    padding: 24px
  form-input:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-base}"
    rounded: "{rounded.sm}"
    padding: 12px
  success-banner:
    backgroundColor: "{colors.success-container}"
    textColor: "{colors.on-success-container}"
    typography: "{typography.body-base}"
    rounded: "{rounded.sm}"
    padding: 24px
  error-banner:
    backgroundColor: "{colors.error-container}"
    textColor: "{colors.on-error-container}"
    typography: "{typography.meta-sm}"
    rounded: "{rounded.sm}"
    padding: 12px
---

# Salt & Tide Coastal Editorial Design System

## Overview

Salt & Tide is an editorial coastal hospitality design system built for a seafood restaurant marketing website. Rather than relying on nautical clichés (rope borders, pastel stripes, or generic beige-and-rust palettes), it pairs **Deep Sea Ink** (`#0D2235`) with **Foam White** (`#F7F9FA`), **Warm Sand** (`#EFE9DF`), and a single deliberate **Burnt Coral** (`#B83E25`) accent.

The chosen macrostructure is **Split Studio**, pairing full-bleed edge-to-edge coastal photography in the opening viewport with asymmetric editorial grids and generous section seams below the fold. This system synthesizes patterns from three curated Inspo references:

1. **Mirazur (`https://mirazur.fr`)** — Coastal horizon full-bleed hero framing, refined serif display typography paired with a light geometric sans, and serene slate-blue and warm sand tonal balance.
2. **Atomix (`https://atomixnyc.com`)** — Understated fine-dining restraint, deep moody ink surfaces balanced by warm coral accents, and uncluttered top-level navigation.
3. **Blue Bottle Coffee (`https://bluebottlecoffee.com`)** — Crisp 4px/8px structural spacing rhythm, hairline editorial dividers, and high-contrast typographic hierarchy without nested card clutter.

## Colors

Every color role is calibrated for WCAG AA contrast (`>= 4.5:1` for normal text, `>= 3:1` for large text and UI boundaries).

- **Deep Sea Ink (`#0D2235` / `primary`)**: Primary ink for headings and body copy on light grounds, and the surface background for the highlighted Catch of the Day band and site footer.
- **Abyssal Navy (`#16344E` / `primary-container`)**: Elevated dark surface for subtle contrast within dark sections and hover states.
- **Foam White (`#F7F9FA` / `surface`)**: Primary page canvas, providing a cool, luminous coastal ground.
- **Warm Sand (`#EFE9DF` / `surface-warm`)**: Alternating editorial background for the About and Reservations bands, creating clear rhythm without heavy borders.
- **Sea Mist (`#E3EBEF` / `surface-mist`)**: Subtle architectural fill for the map placeholder and muted secondary containers.
- **Coastal Slate (`#465A69` / `secondary`)**: Secondary prose, opening hours, and dish descriptions (`6.7:1` on Foam White, `5.9:1` on Warm Sand).
- **Burnt Coral (`#B83E25` / `tertiary`)**: Single warm accent used for the primary `"Book a table"` / `"Request reservation"` CTA buttons, light-ground dietary emphasis, and focus rings on light surfaces (`5.6:1` with white text; `5.3:1` on Foam White; `4.67:1` on Warm Sand). It is not used for focus rings on dark ink, where its contrast is only `2.9:1`.
- **Soft Coral (`#F3A18B` / `tertiary-light`)**: Light coral tint used for `"catch of the day"` text markers, inline accents, and every focus ring on Deep Sea Ink (`#0D2235`) surfaces, including the sticky header, mobile drawer, hero, Catch of the Day, and footer (`7.9:1` contrast).
- **Harbor Slate (`#637786` / `outline`)** & **Hairline Mist (`#C9D4DC` / `outline-variant`)**: Form field boundaries (`>= 4.4:1`) and `1px` menu row dividers.
- **Semantic Status**: **Signal Crimson (`#B3261E`)** / `#FDECEC` for validation errors and **Kelp Green (`#146C43`)** / `#ECF6F0` (`#0B462B` text) for the reservation request confirmation state.

## Typography

Typography enforces a strict **2-family** pairing and **3-size body discipline** below the hero:

- **Headings (`Newsreader`)**: High-craft editorial serif with variable optical sizing. Used for the hero `<h1>` (`clamp(2.75rem, 6vw, 4.75rem)`, spanning `44px` to a desktop maximum of `76px`, `-0.025em` tracking), navbar wordmark (`22px`, weight `600`), section `<h2>` headings (`36px`), menu category `<h3>` headings (`24px`, weight `600` with a hairline underline), and About / Visit pillar `<h3>` headings (`18px`, weight `600`). The `22px` wordmark and `24px` menu category headings are explicit exceptions to the prohibition on intermediate `20px–24px` body heading sizes; dish names remain `18px` DM Sans so categories retain a clear hierarchy.
- **Body & UI (`DM Sans`)**: Clean, open geometric-humanist sans used in exactly two sizes below the hero: `18px` (`body-base` / `body-strong`) for all prose, dish names, descriptions, nav links, and form inputs (`<= 65ch` prose width), and `14px` (`meta-sm` / `label-sm`) for prices (`font-variant-numeric: tabular-nums`), dietary tags, hours, and validation feedback.
- **Sentence case**: All headings, navigation links, buttons, and category titles use sentence case. No tracked-out `ALL CAPS` micro-labels or `< 13px` text above the fold.

## Layout

- **Container**: Centered max-width column of `1200px` (`75rem`) with `24px` horizontal padding on mobile and `48px` from `768px`, so content never touches viewport edges at `375px`, `768px`, or `1280px`.
- **Vertical Rhythm**: Generous editorial seams of `64px` on mobile and `96px` from `768px`, declared on section vertical padding separately from container horizontal padding.
- **Responsive Grids**:
  - `375px` (mobile): Single-column stack; sticky header with wordmark + accessible hamburger drawer button; menu items stack dish name, price, description, and readable tags cleanly with zero horizontal overflow.
  - `768px` (tablet): 2-column menu category grid and asymmetric 2-column About / Visit layouts.
  - `1280px` (desktop): Full-bleed `100svh` hero (`y = 0`), single-line compact sticky header, editorial 2-column menu layout (`1fr 1fr` with `48px` gutter), split Catch of the Day showcase, and 2-column Reservations / Visit grid.

## Elevation & Depth

Depth relies on **tonal surface alternation** (`#F7F9FA` → `#0D2235` → `#F7F9FA` → `#EFE9DF`) and crisp `1px` architectural hairlines (`#C9D4DC`) rather than heavy drop shadows. Only the scrolled sticky header and mobile navigation drawer use subtle surface backdrop separation (`rgba(13, 34, 53, 0.96)` with `backdrop-filter: blur(8px)`).

## Shapes

Restrained **architectural crispness**:
- Buttons, form inputs, status banners, and featured containers use a subtle `4px` radius (`rounded.sm`).
- Photographs and editorial dividers use `0px` (`rounded.none`) or `2px` (`rounded.xs`) for clean magazine-like framing.
- No rounded pill badges or floating sticker chips over photography.

## Motion & Micro-interaction

- **Scroll Reveals**: Subtle upward translate (`16px` → `0`) and opacity (`0` → `1`) over `420ms` using `cubic-bezier(0.22, 1, 0.36, 1)` triggered once via `IntersectionObserver`, while keeping above-the-fold hero content immediately visible (`opacity: 1`) at rest.
- **Interactive Transitions**: Explicit property transitions (`background-color`, `border-color`, `color`, `transform`) at `180ms cubic-bezier(0.22, 1, 0.36, 1)`. Never `transition: all`.
- **Reduced Motion**: Under `@media (prefers-reduced-motion: reduce)`, all reveal animations and smooth scroll transitions are disabled immediately (`opacity: 1`, `transform: none`, `transition-duration: 0.01ms`).

## Voice & Content Strategy

- **Natural, Appetising, Direct**: Concise descriptions focused on provenance, preparation, and coastal ingredients (e.g., line-caught turbot, cold-water oysters, sea fennel). Zero filler words (*"elevate"*, *"seamless"*, *"reimagined"*), zero em-dashes in generated UI copy, and zero lorem ipsum.
- **No Pre-Heading Eyebrows or Fake Telemetry**: Every section opens directly with its `<h2>` heading. No `.eyebrow` kickers, no `01`/`02` numbering prefixes, and no `"SCROLL"` or `"LIVE"` indicators.

## Components

- **Sticky Header & Mobile Drawer**: Single-line top bar floating transparently over the hero at `y = 0` with dark gradient protection, transitioning to solid Deep Sea Ink (`#0D2235`) upon scroll. On viewports `< 768px`, collapses links into a drawer toggle button with dynamic `aria-expanded`, `aria-label`, `Escape` dismissal, and focus restoration.
- **Full-Bleed Hero**: `min-height: 100svh` edge-to-edge coastal photography (`fetchpriority="high"`, no lazy loading), localized lower-third gradient scrim, `<h1>` restaurant name, one-line promise, primary `"Book a table"` CTA (`button-primary`), and secondary `"See the menu"` link (`button-secondary-hero`).
- **Catch of the Day Block**: High-contrast `#0D2235` showcase block pairing a featured photograph with the daily catch name, description, `tabular-nums` price, and readable `"Catch of the day"` text marker in Soft Coral (`#F3A18B`).
- **Menu Grid**: Seven category groups (`Raw bar & oysters`, `Starters`, `Grilled fish`, `Shellfish platters`, `Sides`, `Desserts`, `Drinks`) with `24px` Newsreader `600` category headings, each separated by `1px` `#C9D4DC` rules. Each item renders an `18px` DM Sans dish name, right-aligned tabular price, description, and inline text dietary markers (`Gluten-free`, `Spicy`, `Catch of the day`) without color-only encoding or pill clutter.
- **Reservation Form & States**: Native `<form novalidate>` with visible `<label>` elements for Name, Phone, Email, Date, Time (`<select>`), Guests (`number`), and Notes (`optional`). Inline accessible error text (`aria-describedby`, `aria-invalid="true"`) beneath invalid controls, focus shift to the first invalid control on submit, and a polite `aria-live="polite"` success summary card (`success-banner`) displaying guest name, date, time, and party size without claiming live confirmation.
- **Visit Us & Footer**: Structured address, opening hours, clickable `tel:` phone link, `https://wa.me/` WhatsApp link, clearly labelled static coastal map placeholder (`#E3EBEF` SVG/grid figure with accessible description), and matching footer with configured social links.

## Do's and Don'ts

- **Do** take every color, font size, spacing value, and radius from `DESIGN.md` via CSS custom properties in `src/styles/tokens.css`.
- **Do** ensure every interactive control has a visible `:focus-visible` ring (`2px solid` with `2px` offset, `>= 3:1` contrast). Use Burnt Coral (`#B83E25`) on light surfaces and Soft Coral (`#F3A18B`, `7.9:1` on Deep Sea Ink) throughout the sticky header, mobile drawer, hero, Catch of the Day, and footer.
- **Do** render dietary and catch tags as plain readable text (`Gluten-free`, `Spicy`, `Catch of the day`) rather than relying on color dots or icons alone.
- **Don't** place `< 13px` text anywhere, invent intermediate `20px–24px` heading sizes beyond the explicit `22px` brand wordmark and `24px` menu category exceptions, or add `.eyebrow` kickers above section headings.
- **Don't** place rounded decorative badges over food/coastal photography or nest bordered cards inside bordered cards.
- **Don't** hardcode restaurant names, phone numbers, or menu items in HTML or TypeScript components; read them solely from `src/data/site.json` and `src/data/menu.json`.
