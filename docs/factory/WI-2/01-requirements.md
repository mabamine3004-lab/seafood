# WI-2 Requirements: Animation Enhancements

## Problem

Prospective guests browsing Salt & Tide see a polished static site, but its immediately visible hero, uniform scroll reveals, and abrupt drawer and form-state changes do not fully express the crafted coastal editorial direction. Phone and desktop visitors need restrained motion that clarifies hierarchy and interaction feedback without delaying reading or reservation tasks, increasing layout instability, or excluding motion-sensitive users.

## User stories

- As a first-time visitor, I want a gentle hero entrance and subtle coastal image motion, so that the restaurant feels distinctive while its booking and menu actions remain easy to find.
- As a diner browsing the page, I want ordered section and dish reveals, so that I can follow the content hierarchy without being confronted by everything moving at once.
- As a diner interested in fresh seafood, I want a restrained Catch of the Day highlight, so that the featured dish catches my attention without distracting from its details.
- As a visitor using touch, a mouse, or a keyboard, I want clear control, drawer, and form-state feedback, so that I understand when an action or input has been received.
- As a motion-sensitive visitor, I want my reduced-motion preference honoured immediately, so that I can read and use every part of the site comfortably.
- As a keyboard or screen-reader user, I want visible focus and timely accessible feedback during animated states, so that motion never hides my location or delays important messages.
- As a site maintainer, I want shared motion tokens and native browser capabilities, so that animation remains consistent, lightweight, and straightforward to change.

## Acceptance criteria

The v1.0.0 preview was reviewed in Chrome at 390×844 and 1280×800 before defining this scope. The baseline has a static, immediately visible hero, 13 reveal blocks sharing one 420ms fade/16px translation with no stagger, an instantaneous mobile drawer, and reduced-motion handling that exposes all reveal content.

The selected first-release scope is a finite hero entrance and slow image zoom (not scroll parallax), one-shot staggered reveals for section content and individual menu dishes, a one-shot soft shimmer on Catch of the Day, micro-interactions on existing controls, mobile drawer transitions, and reservation feedback transitions. Non-interactive dish rows will not become cards or controls, menu category tabs will not be added, and the optional continuously moving divider/footer water motif is omitted to preserve the restrained design and avoid permanent background animation.

### Hero and scroll reveals

**AC1 — Ordered hero entrance**

Given the browser reports `prefers-reduced-motion: no-preference`, when Home initially renders, then the restaurant heading, tagline, and CTA group complete an opacity-and-transform entrance in that DOM order with a token-driven stagger, and all three are fully visible no later than 1,000ms after `DOMContentLoaded`.

**AC2 — Finite hero image zoom**

Given reduced motion is not requested and the hero image is available, when the hero entrance runs, then a subtle transform-only zoom runs once for its documented duration, the image covers the hero throughout, and the zoom stops at its documented final state without changing the hero's dimensions or restarting.

**AC3 — Hero copy does not wait for photography**

Given the hero image is slow to load or fails, when the hero entrance runs, then the heading, tagline, and CTAs still complete AC1 within the same time limit and remain readable against the existing hero background/scrim.

**AC4 — Reveal once on viewport entry**

Given reduced motion is not requested and a reveal target is below the viewport, when it crosses the configured IntersectionObserver threshold, then it changes from its documented offset/transparent state to `opacity: 1` and its final transform, and scrolling it out of and back into view does not repeat the reveal.

**AC5 — Ordered content and dish stagger**

Given reduced motion is not requested, when a related reveal group enters the viewport, then menu dish rows within each category and About pillars start in DOM order using token-driven sibling delays; Catch copy precedes its image; and each Menu, About, Reservations, and Visit section heading/introduction precedes its body-content group rather than the whole page moving simultaneously.

**AC6 — Reveal fallback**

Given JavaScript is disabled or `IntersectionObserver` is unavailable, when the page renders, then every element targeted by a reveal or stagger remains visible with its final opacity and transform and no script error leaves content hidden.

**AC7 — Reduced motion at load and during a session**

Given `prefers-reduced-motion: reduce` is active at load or becomes active while motion is running, when the page renders or the preference changes, then all reveal targets and hero copy are immediately visible at their final positions, active decorative motion stops, and hero zoom, shimmer, stagger delays, smooth scrolling, drawer transitions, form-message transitions, and hover/press motion are disabled without re-hiding content if the preference later changes.

### Highlights and interaction feedback

**AC8 — Catch of the Day shimmer**

Given reduced motion is not requested and Catch of the Day enters the viewport, when its reveal starts, then one decorative soft-shimmer sweep uses only transform and opacity, finishes without looping or flashing, does not intercept input or add accessible content, and leaves the dish name, description, price, tag, and image visible throughout.

**AC9 — Existing-control micro-interactions**

Given a hover-capable device with reduced motion not requested, when a visitor hovers over or presses an existing button, navigation link, contact link, or social link, then the control shows a token-driven visual response using transform and/or opacity and returns to the appropriate resting state, while non-interactive dish rows gain no tab stop, press behaviour, or misleading control affordance.

**AC10 — Immediate keyboard focus**

Given a visitor navigates by keyboard while any entrance, reveal, drawer, control, or form animation is pending or running, when an interactive element receives focus, then the element and its existing visible focus ring are immediately fully visible and operable without waiting for a delay or animation, and focus is not moved except for the existing Escape and first-invalid-field behaviours.

**AC11 — Animated mobile drawer**

Given the mobile drawer is used at 375 or 390 CSS pixels with reduced motion not requested, when it opens or closes by touch, mouse, Enter, Space, Escape, or navigation-link activation, then it visually fades/slides with transform and opacity, the toggle's accessible name and `aria-expanded` update at activation, Escape restores focus to the toggle immediately, and closing removes drawer links from keyboard navigation and the accessibility tree at activation even while the visual exit completes.

**AC12 — Reservation field focus**

Given reduced motion is not requested, when a reservation input, select, or textarea receives or loses focus, then a decorative focus accent uses a token-driven transform/opacity transition without changing the field's geometry, hiding its label or value, or delaying the existing focus outline.

**AC13 — Validation-message entrance**

Given a visitor submits an invalid reservation, when inline validation messages appear, then each new message uses a short transform/opacity entrance while its complete text, `aria-invalid`, and `aria-describedby` relationships are exposed synchronously, entered values are retained, no success state is shown, and focus moves to the first invalid control without waiting for the animation.

**AC14 — Successful-request transition**

Given the booking hook accepts a valid reservation request, when the success region renders, then it enters with a short transform/opacity transition and its existing polite status text, guest details, and “not a confirmed booking” explanation are available to assistive technology without waiting for the visual transition.

**AC15 — Failed-request transition**

Given the booking hook rejects or throws for an otherwise valid reservation request, when the error region renders, then it enters with a short transform/opacity transition and the existing failure guidance is immediately exposed through the status region rather than displaying a success state.

### Motion constraints and quality gates

**AC16 — Compositor-safe animated properties**

Given the completed CSS and any Web Animations API usage, when all keyframe animations and animated transitions are inspected, then every animated property is `transform` or `opacity`; colour and border changes are instantaneous, and no width, height, margin, padding, position, flex/grid, font, box-shadow, or filter property is animated.

**AC17 — Central motion tokens**

Given a reviewer compares `DESIGN.md`, `src/styles/tokens.css`, and `src/styles/main.css`, when tracing any WI-2 motion, then every duration, delay, easing curve, travel distance, stagger interval, and scale factor is documented as a motion token and consumed through a CSS custom property, `main.css` contains no hardcoded value for those motion parameters, and `npm run lint:design` completes with zero errors.

**AC18 — Native implementation**

Given the manifest, lockfile, and production JavaScript are inspected, when the enhancement is built and run, then it adds no runtime dependency and uses CSS with native browser APIs such as IntersectionObserver or the Web Animations API rather than an animation framework.

**AC19 — Layout and loading performance**

Given the production build is served locally in a clean Chrome session at 390×844 with the cache disabled and no additional CPU or network throttling, when a cold load, full-page scroll, and QA interaction sequence are traced, then cumulative layout shift is 0.00 and the cold-load largest contentful paint is below 1,000ms.

**AC20 — Automated browser quality**

Given the production build is audited in a clean Chrome session using Lighthouse's mobile navigation preset, when the audit completes, then Accessibility, Best Practices, and SEO each score 100.

**AC21 — Real-browser responsive evidence**

Given QA compares v1.0.0 with the WI-2 production build in a real Chrome browser at 375, 390, 768, and 1280 CSS pixels, when exercising the hero, Catch of the Day, menu reveals, drawer where applicable, control states, invalid reservation, successful reservation, and reduced-motion mode, then the QA report records before/after observations for each width and shows no horizontal overflow, clipped content, unreadable intermediate state, or unreachable control.

**AC22 — Automated regression verification**

Given the implementation is complete, when `npm test` and `npm run build` run, then both exit successfully, and the test suite covers ordinary observer entry and one-shot behaviour, DOM-order stagger assignment, missing-observer fallback, reduced motion at load and on preference change, immediate focus/accessible state during drawer and reservation transitions, and preservation of existing reservation validation outcomes.

## Out of scope

- New pages, routing, menu category tabs, interactive dish cards, ordering, or changes to the restaurant's content, prices, imagery, information architecture, palette, or typography.
- Scroll-jacking, scroll-linked parallax, autoplay video, custom cursors, 3D effects, page-transition frameworks, or perpetual decorative water/footer animation.
- Changes to reservation fields, validation rules, booking-service integration, confirmation wording, or adding a live reservation backend.
- Animation libraries or other new runtime dependencies, and framework or build-tool migrations.
- General performance or accessibility redesign unrelated to the animation changes.

## Open questions
