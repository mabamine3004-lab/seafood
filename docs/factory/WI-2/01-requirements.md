# WI-2 Requirements: Animation Enhancements

## Problem

Prospective guests browsing Salt & Tide see a polished static site, but its immediately visible hero, uniform scroll reveals, and abrupt drawer and form-state changes do not fully express the crafted coastal editorial direction. Phone and desktop visitors need a distinctive coastal story and restrained interaction feedback without delaying reading or reservation tasks, increasing layout instability, or excluding motion-sensitive users.

## User stories

- As a first-time visitor, I want a gentle hero entrance and layered coastal depth as I scroll, so that the restaurant feels premium while its booking and menu actions remain easy to find.
- As a diner exploring the page, I want a decorative fish to journey from the sea to a plate in Catch of the Day, so that the restaurant's fresh-seafood story feels memorable and connected to the menu.
- As a diner browsing the page, I want ordered section and dish reveals, so that I can follow the content hierarchy without being confronted by everything moving at once.
- As a diner interested in fresh seafood, I want a restrained Catch of the Day highlight, so that the featured dish catches my attention without distracting from its details.
- As a visitor using touch, a mouse, or a keyboard, I want clear control, drawer, and form-state feedback, so that I understand when an action or input has been received.
- As a motion-sensitive visitor, I want my reduced-motion preference honoured immediately and a static fish-on-plate illustration instead of the travelling fish, so that I can read and use every part of the site comfortably.
- As a keyboard or screen-reader user, I want visible focus and timely accessible feedback during animated states, so that decorative motion never hides my location or delays important messages.
- As a site maintainer, I want shared motion tokens and native browser capabilities, so that animation remains consistent, lightweight, and straightforward to change.

## Acceptance criteria

The live v1.0.0 preview was reviewed in Chromium at 390×844 and 1280×800 before defining this scope. The baseline has a static, immediately visible hero, 13 reveal blocks sharing one 420ms fade/16px translation with no stagger, an instantaneous mobile drawer, and reduced-motion handling that exposes all reveal content.

The selected first-release scope is a finite hero entrance, three-layer coastal scroll parallax, a lightweight inline-SVG fish travelling from the hero sea to a plate in Catch of the Day, a restrained wave accent supporting that journey, one-shot staggered reveals, a one-shot Catch shimmer, micro-interactions on existing controls, mobile drawer transitions, and reservation feedback transitions. The fish has a compact route and scale at 375 and 390 CSS pixels. About photography receives subtle section-image depth while Catch photography remains a stable destination for the fish. Non-interactive dish rows will not become cards or controls, and menu category tabs will not be added.

### Hero entrance and layered coastal parallax

**AC1 — Ordered hero entrance**

Given the browser reports `prefers-reduced-motion: no-preference`, when Home initially renders, then the restaurant heading, tagline, and CTA group complete an opacity-and-transform entrance in that DOM order with a token-driven stagger, and all three are fully visible no later than 1,000ms after `DOMContentLoaded`.

**AC2 — Three-rate hero parallax**

Given reduced motion is not requested and a scroll-motion driver is available, when the visitor scrolls through the documented hero parallax range, then the sea/background, a separate middle coastal/wave layer, and the foreground hero copy have three distinct token-defined transform rates, and their computed transforms at identical sampled scroll positions show three different displacements without changing native scroll behaviour.

**AC3 — Capped and contained parallax travel**

Given the hero parallax is available, when scroll position is before, within, or after its documented range, then each layer's transform is clamped to its token-defined travel cap, the sea/background continues to cover the hero with no exposed blank edges, and the hero and its content retain their original layout dimensions.

**AC4 — Subtle About-image depth**

Given reduced motion is not requested and a scroll-motion driver is available, when either About photograph moves through the viewport, then its inner image receives a transform-only, token-capped depth movement within a fixed clipped frame while its frame, alt text, surrounding copy, and grid position do not move or change size.

**AC5 — Parallax capability fallback**

Given CSS scroll-driven animations are supported, when hero or About parallax initialises, then it uses `animation-timeline: scroll()` or `animation-timeline: view()` respectively; given they are unsupported and `requestAnimationFrame` is available, then native scroll position drives the same token-capped transforms through a frame-throttled fallback; given neither driver is available, then all parallax layers render in a readable static position without script errors.

**AC6 — Hero copy does not wait for photography**

Given the hero image is slow to load or fails, when the hero entrance and any parallax initialise, then the heading, tagline, and CTAs still complete AC1 within the same time limit and remain readable and operable against the existing hero background/scrim.

### From the sea to the plate

**AC7 — Fish journey endpoints**

Given reduced motion is not requested and a scroll-motion driver is available, when the story is at its documented start and completion scroll positions, then the same inline-SVG fish begins in the hero sea and ends visually on the plate area of the Catch of the Day image, and it remains at that plate destination for all further downward scrolling.

**AC8 — Scroll-determined fish travel**

Given the fish story is active, when the visitor scrolls downward or upward between those endpoints at different speeds, then the fish's transform follows the documented sea-to-plate path according to scroll progress rather than elapsed time, returns to the same transform whenever the same scroll position is revisited, and never autoplays or loops independently of scrolling.

**AC9 — Lightweight decorative artwork**

Given a reviewer inspects the rendered fish and supporting waves, when checking their markup and accessible output, then they are lightweight inline SVG, create no external image, video, or animation-library request, have `aria-hidden="true"`, `focusable="false"`, and `pointer-events: none`, add no tab stop or accessible content, and are not required to understand any restaurant information.

**AC10 — Compact phone story**

Given the viewport is 375 or 390 CSS pixels wide and reduced motion is not requested, when the fish story renders and progresses, then it uses its documented smaller token-defined scale and shorter route while preserving the hero-sea start and Catch-plate destination.

**AC11 — Story never covers content or controls**

Given QA samples the story at 0%, 25%, 50%, 75%, and 100% of its scroll range at 375, 390, 768, and 1280 CSS pixels in both scroll directions, when the fish and wave artwork are visible, then their painted bounds do not intersect any visible heading, navigation label, body copy, dish name, description, price, booking CTA, reservation control, or visible focus indicator.

**AC12 — Finite supporting wave accent**

Given reduced motion is not requested, when the fish crosses the documented leap segment of its route, then a subtle hero wave/water accent responds using only transform and opacity, settles at its documented resting state outside that segment, and has no autonomous or infinite animation iteration.

**AC13 — Off-screen and hidden-tab pause**

Given the fish/wave story region is entirely outside the viewport or the document is hidden, when time passes without relevant scrolling, then decorative transforms do not change and no continuous fallback animation-frame loop runs; when the region becomes visible again, then the artwork resumes directly from current scroll progress without replaying an autonomous sequence.

**AC14 — Reduced-motion static destination**

Given `prefers-reduced-motion: reduce` is active at load or becomes active while either signature feature is running, when the preference is applied, then hero and About parallax transforms stop at their static positions, fish travel and wave motion stop immediately, the travelling fish is replaced by a static decorative fish-on-plate illustration in Catch of the Day, and no content is hidden or subsequently re-hidden if the preference changes again.

**AC15 — Fish-story driver and static fallback**

Given CSS scroll-driven animations are supported, when the fish story initialises, then `animation-timeline: scroll()` or `view()` maps its transform to the documented scroll range; given they are unsupported but `requestAnimationFrame` is available, when the visitor scrolls, then a frame-throttled native fallback produces the same clamped sea-to-plate progress; given neither scroll-motion driver is available or JavaScript cannot initialise the fallback, then parallax and travelling motion remain off and the static fish-on-plate illustration is shown without hiding page content or producing a script error.

### Scroll reveals

**AC16 — Reveal once on viewport entry**

Given reduced motion is not requested and a reveal target is below the viewport, when it crosses the configured IntersectionObserver threshold, then it changes from its documented offset/transparent state to `opacity: 1` and its final transform, and scrolling it out of and back into view does not repeat the reveal.

**AC17 — Ordered content and dish stagger**

Given reduced motion is not requested, when a related reveal group enters the viewport, then menu dish rows within each category and About pillars start in DOM order using token-driven sibling delays; Catch copy precedes its image; and each Menu, About, Reservations, and Visit section heading/introduction precedes its body-content group rather than the whole page moving simultaneously.

**AC18 — Reveal fallback**

Given JavaScript is disabled or `IntersectionObserver` is unavailable, when the page renders, then every element targeted by a reveal or stagger remains visible with its final opacity and transform and no script error leaves content hidden.

**AC19 — Reduced motion for all other enhancements**

Given `prefers-reduced-motion: reduce` is active at load or becomes active while motion is running, when the page renders or the preference changes, then all reveal targets and hero copy are immediately visible at their final positions, active decorative motion stops, and hero entrance, shimmer, stagger delays, smooth scrolling, drawer transitions, form-message transitions, and hover/press motion are disabled without re-hiding content if the preference later changes.

### Highlights and interaction feedback

**AC20 — Catch of the Day shimmer**

Given reduced motion is not requested and Catch of the Day enters the viewport, when its reveal starts, then one decorative soft-shimmer sweep uses only transform and opacity, finishes without looping or flashing, does not intercept input or add accessible content, and leaves the dish name, description, price, tag, image, and final fish-on-plate position visible throughout.

**AC21 — Existing-control micro-interactions**

Given a hover-capable device with reduced motion not requested, when a visitor hovers over or presses an existing button, navigation link, contact link, or social link, then the control shows a token-driven visual response using transform and/or opacity and returns to the appropriate resting state, while non-interactive dish rows gain no tab stop, press behaviour, or misleading control affordance.

**AC22 — Immediate keyboard focus**

Given a visitor navigates by keyboard while any entrance, parallax, fish, wave, reveal, drawer, control, or form animation is pending or running, when an interactive element receives focus, then the element and its existing visible focus ring are immediately fully visible and operable without waiting for a delay or animation, decorative artwork never obscures either, and focus is not moved except for the existing Escape and first-invalid-field behaviours.

**AC23 — Animated mobile drawer**

Given the mobile drawer is used at 375 or 390 CSS pixels with reduced motion not requested, when it opens or closes by touch, mouse, Enter, Space, Escape, or navigation-link activation, then it visually fades/slides with transform and opacity, the toggle's accessible name and `aria-expanded` update at activation, Escape restores focus to the toggle immediately, and closing removes drawer links from keyboard navigation and the accessibility tree at activation even while the visual exit completes.

**AC24 — Reservation field focus**

Given reduced motion is not requested, when a reservation input, select, or textarea receives or loses focus, then a decorative focus accent uses a token-driven transform/opacity transition without changing the field's geometry, hiding its label or value, or delaying the existing focus outline.

**AC25 — Validation-message entrance**

Given a visitor submits an invalid reservation, when inline validation messages appear, then each new message uses a short transform/opacity entrance while its complete text, `aria-invalid`, and `aria-describedby` relationships are exposed synchronously, entered values are retained, no success state is shown, and focus moves to the first invalid control without waiting for the animation.

**AC26 — Successful-request transition**

Given the booking hook accepts a valid reservation request, when the success region renders, then it enters with a short transform/opacity transition and its existing polite status text, guest details, and “not a confirmed booking” explanation are available to assistive technology without waiting for the visual transition.

**AC27 — Failed-request transition**

Given the booking hook rejects or throws for an otherwise valid reservation request, when the error region renders, then it enters with a short transform/opacity transition and the existing failure guidance is immediately exposed through the status region rather than displaying a success state.

### Motion constraints and quality gates

**AC28 — Compositor-safe animated properties**

Given the completed CSS and any Web Animations API or `requestAnimationFrame` usage, when all keyframe animations, scroll-driven effects, and animated transitions are inspected, then every animated property is `transform` or `opacity`; colour and border changes are instantaneous, and no width, height, margin, padding, position, flex/grid, font, box-shadow, filter, or SVG geometry property is animated.

**AC29 — Central motion tokens**

Given a reviewer compares `DESIGN.md`, `src/styles/tokens.css`, and `src/styles/main.css`, when tracing any WI-2 motion, then every duration, delay, easing curve, travel distance, parallax rate and cap, stagger interval, scale factor, and finite wave/shimmer timing is documented as a motion token and consumed through a CSS custom property, the fish route and responsive variant are documented in `DESIGN.md`, `main.css` contains no hardcoded value for those motion parameters, and `npm run lint:design` completes with zero errors.

**AC30 — Native implementation**

Given the manifest, lockfile, rendered artwork, and production JavaScript are inspected, when the enhancement is built and run, then it adds no runtime dependency and uses inline SVG with CSS and native browser APIs such as IntersectionObserver, scroll-driven animations, the Web Animations API, or `requestAnimationFrame`, rather than video, a canvas/video sequence, or an animation framework.

**AC31 — Layout and loading performance**

Given the production build is served locally in a clean Chrome session at 390×844 with the cache disabled and no additional CPU or network throttling, when a cold load, full-page scroll, and QA interaction sequence are traced, then cumulative layout shift is 0.00 and the cold-load largest contentful paint is below 1,000ms.

**AC32 — Automated browser quality**

Given the production build is audited in a clean Chrome session using Lighthouse's mobile navigation preset, when the audit completes, then Accessibility, Best Practices, and SEO each score 100.

**AC33 — Real-browser responsive evidence**

Given QA compares v1.0.0 with the WI-2 production build in a real Chrome browser at 375, 390, 768, and 1280 CSS pixels, when exercising the hero entrance and all parallax layers, About-image depth, the fish at its start/middle/plate positions in both scroll directions, compact phone route, wave resting and off-screen states, Catch shimmer, menu reveals, drawer where applicable, control states, invalid reservation, successful reservation, keyboard focus, and reduced-motion mode, then the QA report records before/after observations for each width, includes the AC11 collision samples and static fish-on-plate reduced-motion evidence, and shows no horizontal overflow, clipped content, unreadable intermediate state, or unreachable control.

**AC34 — Automated regression verification**

Given the implementation is complete, when `npm test` and `npm run build` run, then both exit successfully, and the test suite covers ordinary observer entry and one-shot behaviour, DOM-order stagger assignment, missing-observer fallback, three-rate parallax and travel caps, CSS-native/`requestAnimationFrame`/static driver selection, fish start/progress/plate clamping and reverse scrolling, compact-route selection, decorative SVG semantics, off-screen/hidden-tab pausing without an idle frame loop, reduced motion at load and on preference change including the static fish-on-plate illustration, immediate focus/accessible state during drawer and reservation transitions, and preservation of existing reservation validation outcomes.

## Out of scope

- The previously proposed autonomous slow hero-image zoom; scroll-linked layered parallax replaces it.
- New pages, routing, menu category tabs, interactive dish cards, ordering, or changes to the restaurant's content, prices, configured photography, information architecture, palette, or typography; the decorative parallax, fish, and wave layers in this scope are not content replacements.
- Scroll-jacking, autoplay video, custom cursors, 3D effects, page-transition frameworks, additional story scenes beyond Catch of the Day, or perpetual decorative water/footer animation unrelated to the finite scroll-linked story.
- Changes to reservation fields, validation rules, booking-service integration, confirmation wording, or adding a live reservation backend.
- Animation libraries or other new runtime dependencies, and framework or build-tool migrations.
- General performance or accessibility redesign unrelated to the animation changes.

## Open questions
