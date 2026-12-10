# WI-1 Requirements: Seafood Restaurant Website

## Problem

People choosing where to eat need to quickly judge the restaurant's food, atmosphere, location, and availability, often from a phone. The restaurant currently has no website, so it needs a distinctive, fast, mobile-first marketing site that builds desire and trust while letting a visitor find essential information and prepare a reservation request without staff support.

## User stories

- As a first-time visitor, I want an immediate sense of the restaurant's food and coastal atmosphere, so that I can decide whether it is the right place for me.
- As a hungry visitor, I want to move directly from the hero to the menu or reservation form, so that I can complete my intended task without searching.
- As a diner with dietary preferences, I want clear dish descriptions, prices, and tags, so that I can shortlist suitable dishes before visiting.
- As a diner interested in fresh seafood, I want a prominent catch-of-the-day feature, so that I can see what makes today's menu special.
- As a prospective guest, I want to understand the story, chef, and sourcing practices, so that I can trust the restaurant's quality and values.
- As a prospective guest, I want a simple reservation form with useful validation and feedback, so that I know my details are complete and understand what happens next.
- As a visitor planning a trip, I want opening hours, contact details, directions, and WhatsApp access, so that I can plan or ask a question using my preferred channel.
- As a restaurant maintainer, I want the restaurant identity and menu content in documented data files, so that I can change names, dishes, prices, and the daily catch without editing components.

## Acceptance criteria

The first release may present these areas as anchored sections on one page or as separate static routes. All required content and behaviours must be available in either implementation.

### Content and navigation

**AC1 — Hero content**

Given a visitor opens Home, when the hero renders, then it spans the available width and contains the configured restaurant name, one concise promise line, a high-quality seafood or coastal image, a primary “Book a table” CTA, and a secondary “See the menu” CTA.

**AC2 — Reservation CTA**

Given the Home hero is visible, when the visitor activates “Book a table”, then the Reservations heading and form are brought into the viewport without requiring a page reload in a single-page implementation.

**AC3 — Menu CTA**

Given the Home hero is visible, when the visitor activates “See the menu”, then the Menu categories are displayed.

**AC4 — Sticky navigation**

Given the site is open at any supported viewport, when the visitor scrolls beyond the hero, then the header remains available at the top and provides navigation to Home, Menu, About, Reservations, and Visit us.

**AC5 — Mobile menu**

Given the mobile header is displayed, when the visitor activates its menu button by touch, mouse, Enter, or Space, then the navigation opens or closes and the button's accessible name and `aria-expanded` value reflect the new state.

**AC6 — Mobile menu dismissal**

Given the mobile menu is open, when the visitor presses Escape or activates a navigation link, then the menu closes; after Escape, keyboard focus returns to the menu button.

**AC7 — Menu categories**

Given a visitor opens the Menu, when it renders, then it contains the headings “Raw bar & oysters”, “Starters”, “Grilled fish”, “Shellfish platters”, “Sides”, “Desserts”, and “Drinks”, each with at least one item.

**AC8 — Dish information**

Given any menu item is visible, when the visitor reads it, then its name, short description, and price are visible, and any applicable “gluten-free”, “spicy”, or “catch of the day” tags are presented as readable text rather than colour alone.

**AC9 — Phone menu readability**

Given the Menu is viewed at 375 CSS pixels wide, when the visitor scans every category, then no dish name, description, price, or tag requires horizontal page scrolling or browser zoom to read.

**AC10 — Catch of the day**

Given the daily catch has a value in the documented menu/catch JSON or TS data file, when the site renders, then a visually highlighted Catch of the day block shows that entry's name, description, price, and “catch of the day” tag.

**AC11 — Catch updates**

Given a maintainer changes only the daily-catch entry in the documented menu/catch JSON or TS data file, when the site is rebuilt, then the Catch of the day block displays the changed values without any component or stylesheet edits.

**AC12 — About content**

Given a visitor opens About, when the section renders, then it includes separate, natural-sounding content about the restaurant's story, its chef, and its relationships with local fishermen or sustainability practices, with no lorem ipsum or untranslated filler text.

**AC13 — Visit information**

Given a visitor opens Visit us, when the section renders, then it shows the street address, opening hours, phone number, a clearly labelled map placeholder, and links for calling and WhatsApp.

**AC14 — Contact links**

Given the configured contact details are displayed in Visit us, when a visitor activates the phone or WhatsApp link, then the phone link uses the `tel:` scheme and the WhatsApp link uses an `https://wa.me/` URL containing the configured number in international digits-only format.

**AC15 — Footer**

Given a visitor reaches the footer at any viewport, when it renders, then it contains social links with accessible names, opening hours and an address consistent with Visit us, and valid configured link targets rather than empty `href` values or `#` placeholders.

**AC16 — Restaurant identity configuration**

Given a maintainer changes only the restaurant name in the single documented site configuration file, when the site is rebuilt, then the new name appears in the header, footer, document title, and Restaurant structured data without editing components.

### Reservations

For validation, a valid phone contains only digits, spaces, parentheses, hyphens, and an optional leading `+`, with 7–15 digits in total; a valid email has non-whitespace local and domain parts separated by `@`, with a dot in the domain; a valid date is today or later in the browser's local timezone; a valid time is one of the options offered by the form; and a valid guest count is a whole number from 1 through 12. Name, phone, email, date, time, and guests are required; notes are optional.

**AC17 — Reservation fields**

Given a visitor opens Reservations, when the empty form renders, then it contains visible labels for name, phone, email, date, time, guests, and notes, with only notes marked optional and a submit control for sending the request.

**AC18 — Required-field errors**

Given the required reservation fields are empty or whitespace-only, when the visitor submits the form, then no success state is shown, each invalid required field has a specific accessible error message, and focus moves to the first invalid field.

**AC19 — Invalid email**

Given an otherwise valid reservation form contains an email without a valid address format, when the visitor submits it, then submission is blocked, the email error identifies the expected format, and the entered values are retained.

**AC20 — Invalid phone**

Given an otherwise valid reservation form contains a phone value outside the stated 7–15 digit rule, when the visitor submits it, then submission is blocked, an accessible phone error is shown, and the entered values are retained.

**AC21 — Past date**

Given an otherwise valid reservation form contains a date before the browser's current local date, when the visitor submits it, then submission is blocked, an accessible date error is shown, and no success state is displayed.

**AC22 — Invalid guest count**

Given an otherwise valid reservation form contains zero, a negative number, a fraction, or a number greater than 12 for guests, when the visitor submits it, then submission is blocked and an accessible error states that guests must be a whole number from 1 through 12.

**AC23 — Valid submission**

Given all required fields are valid and notes is either empty or populated, when the visitor submits the form, then the default navigation is prevented and an accessible success region displays the guest name, date, time, and party size without claiming that a real booking has been confirmed.

**AC24 — Booking-service hook**

Given a developer inspects the valid-submission path, when the client-side success state is produced, then a clearly marked booking-service hook receives the validated form payload and is the only integration point that needs replacement to connect a real booking service.

### Visual design, responsiveness, and accessibility

**AC25 — Documented visual system**

Given the architecture handoff is complete, when a reviewer compares the site with `DESIGN.md`, then the implemented deep sea blue/ink, sand/foam neutrals, single warm accent, serif headings, sans-serif body text, type scale, spacing, and component states match the documented values at 375, 768, and 1280 CSS pixels.

**AC26 — Design references**

Given a reviewer opens `DESIGN.md`, when evaluating the chosen direction, then the file records upscale restaurant or hospitality references obtained through inspo, the gemini-frontend-design-informed visual system, palette hex values, typography and type scale, spacing scale, and component guidance.

**AC27 — Responsive layouts**

Given the production site is checked in Chrome DevTools at widths of 375, 768, and 1280 CSS pixels, when every section and the reservation states are captured, then there is no unintended horizontal page overflow, clipped content, overlapping text, or unreachable control.

**AC28 — Photography**

Given the rendered pages contain photography, when a reviewer inspects the images, then fresh catch, the sea or coast, and the dining room are represented using high-quality royalty-free sources, every informative image has concise meaningful alt text, and decorative images use empty alt text.

**AC29 — Subtle motion**

Given reduced motion is not requested, when a visitor scrolls or hovers over interactive elements, then any reveal or hover motion uses the subtle fade, slide, or state transitions specified in `DESIGN.md` and does not prevent content from being read or controls from being activated.

**AC30 — Reduced motion**

Given the browser requests reduced motion, when the visitor loads and scrolls through the site, then nonessential reveal and hover animations are disabled or reduced to an immediate state change and all content remains visible.

**AC31 — Semantic structure**

Given a reviewer inspects any rendered page, when using the accessibility tree, then the page exposes header, navigation, main, and footer landmarks, one primary `h1`, logically nested section headings, and native links, buttons, and labelled form controls for their intended actions.

**AC32 — Keyboard access**

Given a visitor uses only a keyboard, when moving through the header, CTAs, menu interactions, form, and footer, then every interactive control is reachable and operable, focus is never trapped, and a clearly visible focus indicator identifies the current control.

**AC33 — Contrast**

Given text and interactive controls are rendered in their default, hover, focus, error, and success states, when their colours are measured, then normal text meets a contrast ratio of at least 4.5:1, large text meets at least 3:1, and control boundaries and focus indicators meet at least 3:1 against adjacent colours.

### Performance, SEO, and delivery

**AC34 — Image loading**

Given the production site loads, when a reviewer inspects its image requests and layout, then images use appropriately sized modern or compressed sources with intrinsic dimensions, non-hero images are lazy-loaded, and the hero image is not lazy-loaded.

**AC35 — Lighthouse quality**

Given the production build is served locally and audited in a clean Chrome session using Lighthouse's mobile preset, when the audit finishes, then Performance, Accessibility, Best Practices, and SEO each score at least 90; automated scores supplement rather than replace the manual accessibility criteria above.

**AC36 — Search and social metadata**

Given a reviewer inspects the rendered Home document head, when evaluating SEO basics, then it contains a descriptive title, a non-empty meta description, canonical URL, and Open Graph title, description, type, URL, and image values based on the configured restaurant identity.

**AC37 — Restaurant structured data**

Given a reviewer extracts and parses the JSON-LD on Home, when validating it, then it describes a `Restaurant` with name, address, telephone, openingHours, image, url, servesCuisine, and menu or hasMenu properties, and its identity, contact, and opening-hours values match the visible configured content.

**AC38 — Static production build**

Given a clean checkout has its locked dependencies installed, when `npm run build` runs, then it exits successfully and produces a documented static output folder containing the HTML and assets needed to deploy the site without an application server or paid service.

**AC39 — Maintainer documentation**

Given a maintainer opens `README.md`, when following it without other instructions, then they can install and run the site locally, create and serve a production build, identify the restaurant-name configuration file, edit menu items and prices, update the daily catch, replace placeholder contact and social details, and locate the booking-service hook.

## Out of scope

- Sending reservations to a live backend, checking real-time table availability, or confirming bookings.
- Payments, deposits, online ordering, delivery, loyalty programmes, and customer accounts.
- A CMS, admin interface, database, or multi-user content-editing workflow.
- A live interactive map or directions provider; this release includes only a labelled map placeholder and contact/location information.
- Multilingual content, translations, and a currency switcher.
- Analytics, advertising trackers, chatbots, and paid third-party services.
- Producing custom photography or creating real restaurant social-media profiles; royalty-free imagery and configurable placeholder details are sufficient.

## Open questions
