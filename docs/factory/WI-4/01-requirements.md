# WI-4 Requirements: Immersive 3D Redesign — Real 3D Fish from Sea to Plate

## Problem

Prospective diners visiting Salt & Tide on v1.1.0 see a tiny 4-path white SVG fish (~40–84 px wide) floating like clip-art across the dark ocean hero photograph, and in Catch of the Day the same flat icon sits on top of a stock salmon photo like a sticker rather than being served on a plate (confirmed in `docs/factory/WI-2/qa/after-desktop-1280-hero.png`, `after-desktop-1280-catch.png`, `after-mobile-390-hero.png`, and `after-mobile-390-catch.png`). Because the rest of the layout was built around static 2D photography rather than a spatial centerpiece, the site fails to deliver the crafted, memorable coastal dining atmosphere expected of the restaurant. Salt & Tide needs a cohesive v2.0.0 visual redesign built around a real, Meshy-sourced Three.js 3D sea-to-plate experience that feels like an elevated coastal restaurant while keeping all existing dining, menu, and reservation workflows fast, accessible, and reliable on every device.

## User stories

- As a first-time visitor, I want the entire website to feel like a cohesive, refined coastal dining experience framed around a realistic 3D fish swimming in ocean water, so that the restaurant immediately communicates craft and freshness without feeling like a game.
- As a diner scrolling from Home to Catch of the Day, I want the 3D fish to travel smoothly with my scroll and land plated on a garnished ceramic dish, so that the sea-to-plate story connects directly to today's featured dish rather than floating as a sticker over an unrelated photo.
- As a visitor on a mobile phone or slower connection, I want the hero photograph, headings, and booking actions to appear immediately while 3D assets load only after the page is interactive, so that I can read the menu or book a table without waiting for WebGL downloads.
- As a visitor on a low-end device, with Data Saver enabled, without WebGL, or with `prefers-reduced-motion: reduce`, I want a high-quality static render of the same plated 3D fish instead of an interactive canvas, so that I get an intact editorial visual without jank, battery drain, or motion discomfort.
- As a keyboard or screen-reader user, I want the 3D scene to stay purely decorative, never obscure text or focus indicators, and maintain WCAG AA contrast, so that navigating the menu, mobile drawer, and reservation form remains effortless.
- As a restaurant maintainer, I want all restaurant details, menu categories, prices, and Catch of the Day copy to remain editable in `src/data/site.json` and `src/data/menu.json`, and every 3D model's Meshy source and design token to be documented, so that the site stays maintainable across future releases.
- As a delivery team engineer or reviewer, I want clear 3D payload budgets, Meshy asset provenance rules, Three.js skill standards, and `context7` API verification gates, so that quality and performance can be verified objectively before releasing v2.0.0.

## Acceptance criteria

All v1.1.0 baseline visual issues were confirmed by inspecting `docs/factory/WI-2/qa/` at 390×844 and 1280×800 CSS pixels (`after-desktop-1280-hero.png`, `after-desktop-1280-catch.png`, `after-desktop-1280-reduced-motion-plate.png`, `after-mobile-390-hero.png`, `after-mobile-390-catch.png`, `after-mobile-390-reduced-motion-plate.png`).

### Mandatory skills, MCP servers, and tool governance

**AC1 — Stage-by-stage use of Three.js skills and MCP servers**

Given Architecture & Design, Planning, Implementation, Code Review, and QA execute for WI-4, when each stage writes its artifact under `docs/factory/WI-4/`, then every artifact records which required skills (`threejs-fundamentals`, `threejs-animation`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-materials`, `threejs-lighting`, `threejs-performance`) were read and which required MCP servers (`meshy`, `context7`, `inspo`, `chrome-devtools`) were called along with a summary of what each call returned:
- Architecture & Design (`02-design.md`) cites 2–4 real immersive 3D restaurant, food, or ocean site references retrieved via `inspo`, confirms loader, compression, and animation APIs via `context7`, documents an ADR for the 3D stack, and specifies each Meshy asset's exact prompt, target polycount, and texture resolution.
- Planning (`03-plan.md`) defines one task per Meshy asset (generate, optimise, commit) and cites the specific Three.js skill(s) governing each 3D implementation task.
- Implementation (`04-implementation.md`) lists every `meshy` task ID and prompt used, confirms `context7` lookups for Three.js APIs, and records optimisation outputs.
- Code Review (`05-review.md`) verifies the implementation against the seven Three.js skills (especially `threejs-performance`), `context7` documentation, and Meshy provenance.
- QA (`06-qa-report.md`) records real-browser verification using `chrome-devtools` and `threejs-performance`.

**AC2 — Stop-and-report gate when a required tool fails or lacks balance**

Given any required MCP server (`meshy`, `context7`, `inspo`, `chrome-devtools`) or Three.js skill fails, is unreachable, or reports insufficient Meshy credits during a stage that requires it, when that failure occurs, then the stage stops and reports the exact error in its artifact rather than falling back to hand-drawn SVG artwork, code-built placeholder geometry, or unverified Three.js APIs.

### Visual redesign and design system

**AC3 — Holistic visual redesign documented in `DESIGN.md`**

Given `DESIGN.md`, `src/styles/tokens.css`, and `src/styles/main.css` are updated for the v2.0.0 redesign, when a reviewer inspects them and runs `npm run lint:design`, then `DESIGN.md` defines the new coastal visual direction — including palette, typography, spacing, motion, and 3D tokens (camera framing, lighting rig, material targets, and scroll-journey timing) — `src/styles/tokens.css` exposes every corresponding CSS custom property, `src/styles/main.css` consumes tokens rather than hardcoded motion durations or timing curves, and `npm run lint:design` exits `0` with zero errors.

**AC4 — Page layout built around the 3D coastal experience**

Given a visitor loads the site at 375, 390, 768, and 1280 CSS pixels, when viewing Home, Catch of the Day, Menu, About, Reservations, and Visit us, then the redesigned layout frames the shared 3D stage seamlessly across Home and Catch of the Day (presenting the 3D fish on its ceramic plate in Catch of the Day rather than overlaying an icon onto a separate stock dish photograph), uses restrained editorial styling appropriate for a seafood restaurant (no game HUD, orbit-control toolbar, or arcade chrome), and exhibits zero horizontal page overflow (`scrollWidth <= clientWidth`).

**AC5 — Removal of deprecated WI-2 SVG fish and obsolete code**

Given the built HTML, stylesheets, and client TypeScript modules are inspected, when checking for v1.1.0 sea-to-plate remnants, then `.story-fish`, `.story-fish-static`, `.hero-wave-svg`, and any WI-2 SVG fish-journey CSS/TS code superseded by the 3D scene are removed, while working v1.1.0 behaviours (one-shot scroll reveals, mobile drawer transitions, reservation form validation/feedback transitions, and reduced-motion handling) remain active.

### 3D assets and optimisation pipeline

**AC6 — Meshy provenance for all 3D assets**

Given `public/models/`, `public/models/README.md`, and `docs/factory/WI-4/04-implementation.md` are inspected, when verifying asset origin, then:
- the fish (a realistic, textured coastal fish matching the menu, such as sea bream or Cornish hake, generated via `meshy` `text_to_3d_preview` and `text_to_3d_refine`, rigged and given a swim animation via `meshy`),
- the ceramic plate with garnish, and
- any 3D water/wave mesh asset
all originate from `meshy` and are committed as `.glb` files under `public/models/`; neither the fish, the ceramic plate, nor the water mesh is drawn by hand in SVG or constructed from primitive Three.js geometry (Three.js materials/shaders may enhance water light refraction on the ocean surface as specified in the ADR); and both `public/models/README.md` and `docs/factory/WI-4/04-implementation.md` list the source (`Meshy`), exact Meshy task IDs, and prompts for every asset.

**AC7 — Asset optimisation and gzipped 3D payload budgets**

Given every committed `.glb` file and any external 3D textures/decoders served by `npm run build` are measured via Chrome DevTools network transfer (gzipped) and build output inspection, when the 3D scene loads, then every model is optimised according to `threejs-asset-pipeline` and `threejs-performance` (remeshed/decimated geometry, Draco or meshopt compression, and KTX2 or WebP textures), the fish model transfers at **<= 300 KB gzipped**, and the combined 3D payload (all `.glb` models and 3D textures) transfers at **<= 600 KB gzipped**.

### Three.js architecture and 3D sea-to-plate scene

**AC8 — Vanilla Three.js stack verified with `context7`**

Given `package.json`, `package-lock.json`, and `src/` are inspected, when reviewing dependencies and 3D source code, then `three` is the only new 3D runtime dependency, imports are tree-shaken to only the modules used, React is not added, no external animation library (such as GSAP or Lenis) is added unless explicitly justified in the Architecture & Design ADR, and every Three.js API used (`GLTFLoader`, `DRACOLoader`/`MeshoptDecoder`, `KTX2Loader`, `AnimationMixer`, `WebGLRenderer`, tone mapping, color-management settings, and disposal) matches current Three.js documentation confirmed via `context7`.

**AC9 — Single shared WebGL canvas**

Given the site renders on a WebGL-capable device with reduced motion not requested, when inspecting the DOM and active WebGL contexts across the entire page, then at most one `<canvas>` element and one `WebGLRenderer` instance exist to render the hero ocean, fish transition, and Catch of the Day plated composition (no per-section WebGL canvases).

**AC10 — Hero ocean scene with animated swim and light refraction**

Given the 3D scene has initialised on a capable device with reduced motion not requested, when the visitor is at the top of Home (`scrollProgress = 0`), then the 3D fish plays its Meshy swim animation inside the hero ocean scene with realistic PBR textures, coastal lighting, and water light refraction, while the restaurant name, tagline, and primary/secondary CTAs remain legible and immediately clickable.

**AC11 — Scroll-driven sea-to-plate journey and Catch of the Day plating**

Given the 3D scene is active, when the visitor scrolls downward from Home through Catch of the Day and back upward at varying speeds, then the fish smoothly transitions along the documented 3D path from the hero sea down onto the 3D ceramic plate with garnish in Catch of the Day (`scrollProgress = 1`), remains plated on the dish for all further downward scroll positions, maps deterministically to the same position and orientation whenever a scroll position is revisited, and never hijacks or overrides native browser scrolling.

**AC12 — 3D visuals never cover content, prices, or controls**

Given QA samples the live site at 0%, 25%, 50%, 75%, and 100% of the sea-to-plate scroll range in both downward and upward directions at 375, 390, 768, and 1280 CSS pixels, when the 3D scene is rendered, then the 3D fish, plate, and water never cover, clip, or render unreadable any heading, navigation link, tagline, Catch dish title/description/price, menu item/price, booking CTA, reservation form control, or keyboard focus indicator, and all foreground text over the 3D scene maintains at least WCAG 2.1 AA contrast (4.5:1 normal text, 3:1 large text and UI components).

**AC13 — Viewport resize and orientation handling**

Given the 3D scene is active, when the viewport resizes or rotates across 375, 390, 768, and 1280 CSS pixels, then the WebGL canvas dimensions, camera projection, and sea-to-plate alignment recalculate without stretched aspect ratio, clipped fish or plate, layout shift, or console errors.

### Performance, lazy loading, and resource lifecycle

**AC14 — Deferred 3D loading and preserved hero LCP**

Given the production build is loaded cold in a clean Chrome session at 390×844 with cache disabled, when initial page load completes, then:
- the static hero photograph/poster remains the Largest Contentful Paint (LCP) element with cold-load mobile **LCP < 1,000 ms** and **CLS = 0.00**;
- `three`, its geometry/texture decoders, and all `.glb` models are excluded from the critical initial bundle and are fetched via dynamic `import()` only after the page is interactive (once the hero reaches idle or the visitor starts scrolling); and
- loading and mounting the 3D canvas produces **0.00** additional CLS.

**AC15 — Frame rate target, pixel-ratio cap, and off-screen / hidden-tab pause**

Given the 3D scene is active, when inspected via automated tests and a Chrome DevTools performance trace, then:
- renderer pixel ratio is capped at `Math.min(window.devicePixelRatio, 2)`;
- rendering maintains a smooth target up to **60 fps** on mid-range mobile performance profiles with no runaway main-thread frame drops during scroll;
- when the 3D canvas/story region scrolls completely outside the viewport (`IntersectionObserver`) or `document.hidden` becomes `true`, the render loop (`requestAnimationFrame`) stops executing completely; and
- when the region re-enters the viewport or the tab becomes visible again, rendering resumes smoothly from the current scroll progress without spawning duplicate animation loops.

**AC16 — Clean GPU and listener disposal**

Given the 3D scene controller is torn down (due to runtime `prefers-reduced-motion: reduce`, WebGL context loss, or test cleanup), when teardown executes, then all geometries, materials, textures, `AnimationMixer` instances, observers, event listeners, and the `WebGLRenderer` are disposed, zero `requestAnimationFrame` loops continue running, and zero uncaught errors are thrown.

### Fallbacks and unhappy paths

**AC17 — Static plated-fish fallback on unsupported, low-end, save-data, or reduced-motion environments**

Given any of the following conditions is true at page load:
1. WebGL / WebGL2 is unavailable or context creation returns `null`,
2. `navigator.deviceMemory <= 2`,
3. `navigator.hardwareConcurrency <= 4`,
4. `navigator.connection?.saveData === true`, or
5. `prefers-reduced-motion: reduce` is active,

when the page initialises, then the dynamic `three` chunk and `.glb` models are not requested, no interactive WebGL canvas is mounted, the hero displays its static coastal poster, and Catch of the Day displays a high-quality static render of the plated 3D fish (rendered from the same 3D scene and served in WebP and/or AVIF) with zero layout shift and zero console errors.

**AC18 — Runtime `prefers-reduced-motion` toggle**

Given the interactive 3D scene is running, when the user enables `prefers-reduced-motion: reduce` while on the page, then the render loop stops immediately, the WebGL canvas is hidden/disposed cleanly, Catch of the Day shows the static plated-fish render, all reveal targets remain visible, and toggling `prefers-reduced-motion` back to `no-preference` never re-hides any page content.

**AC19 — Network failure, corrupt/missing model, or WebGL context loss**

Given a capable device initiates deferred 3D loading, when any `.glb` model or decoder request fails (HTTP 404/500 or network error) or the canvas emits `webglcontextlost`, then the error is caught cleanly with no uncaught promise rejection, the canvas is removed or hidden so no black/broken WebGL rectangle remains, the hero poster and static plated-fish fallback image remain visible, and all navigation, menu, and reservation features continue working normally.

**AC20 — JavaScript disabled or missing `IntersectionObserver`**

Given JavaScript is disabled or `window.IntersectionObserver` is undefined, when the HTML document renders, then the static hero poster, static plated-fish fallback visual, all headings, menu categories, About copy, Visit details, and the reservation form render visibly at `opacity: 1` without script errors or obscured content.

### Accessibility and preservation of existing features

**AC21 — Decorative canvas accessibility and Lighthouse 100s**

Given the 3D canvas is present in the DOM, when inspected in the accessibility tree and audited with Lighthouse Mobile (navigation preset), then the canvas and its wrapper carry `aria-hidden="true"`, `pointer-events: none`, and are excluded from tab order; keyboard focus is never hidden, delayed, or trapped behind the 3D layer; and Lighthouse Mobile scores **100** for Accessibility, **100** for Best Practices, and **100** for SEO.

**AC22 — Preservation of all existing content, configuration, and interactive features**

Given the redesigned v2.0.0 site is built and exercised, when verifying existing product features, then:
- sticky navigation (`Home`, `Menu`, `About`, `Reservations`, `Visit us`), skip link, and animated mobile drawer (`aria-expanded`, `inert`, `Escape` focus return, navigation-link close) function at all supported widths;
- all seven Menu categories (`Raw bar & oysters`, `Starters`, `Grilled fish`, `Shellfish platters`, `Sides`, `Desserts`, `Drinks`), dish descriptions, prices, and readable text dietary tags render from `src/data/menu.json`;
- editing `catchOfTheDay` name, description, or price in `src/data/menu.json` updates Catch of the Day upon rebuild without component or stylesheet edits;
- About (story, chef, local sourcing), Visit us (address, opening hours, `tel:` phone link, `https://wa.me/` WhatsApp link, labelled map placeholder), Footer (hours, address, valid social links), SEO meta tags, Open Graph tags, and Restaurant JSON-LD render from `src/data/site.json`, and editing `restaurantName` updates all of them without code edits; and
- the reservation form preserves all fields, client-side validation rules, synchronous `aria-invalid`/`aria-describedby` + first-invalid focus, single `submitReservationRequest` booking hook (`src/services/booking.ts`), “not a confirmed booking” success feedback, error-state handling, and one-shot scroll reveals.

### Testing, QA, and release

**AC23 — Automated tests and build verification**

Given implementation is complete, when `npm test`, `npm run lint:design`, and `npm run build` execute, then all three commands exit `0`, and the Vitest suite covers:
- fallback selection across WebGL absence, `deviceMemory <= 2`, `hardwareConcurrency <= 4`, `saveData: true`, `prefers-reduced-motion: reduce`, and capable devices;
- deferred dynamic loading (no synchronous `three` load at initial render; loads on idle or scroll);
- scroll-progress mapping, `[0, 1]` clamping, deterministic reverse scrolling, and off-screen / `document.hidden` pause and resume;
- runtime reduced-motion switch and asset-load failure / `webglcontextlost` fallback; and
- design-token parity (`DESIGN.md` vs `tokens.css`) plus existing render, drawer, reveal, and reservation regression suites.

**AC24 — Real-browser QA evidence with `chrome-devtools` and `threejs-performance`**

Given QA audits the v2.0.0 production build against the v1.1.0 baseline in a real Chrome browser using the `chrome-devtools` MCP server and the `threejs-performance` skill at 375, 390, 768, and 1280 CSS pixels, when `docs/factory/WI-4/06-qa-report.md` is complete, then:
- before/after screenshots are committed under `docs/factory/WI-4/qa/` capturing (1) the 3D fish swimming in the hero sea, (2) mid-journey transition, (3) the fish plated on the ceramic plate in Catch of the Day, and (4) the static fallback state; and
- the report records JS/CSS bundle sizes, gzipped 3D payload (fish and total), cold-load mobile LCP, CLS, measured frame rate / performance trace, Lighthouse Mobile scores, console/network error counts (`0`), and AC12 text/control non-overlap verification across all four widths.

**AC25 — Release as v2.0.0**

Given Code Review and QA approve WI-4, when the Release stage runs, then `package.json` version is updated to `2.0.0`, `CHANGELOG.md` documents the v2.0.0 visual and 3D redesign (noting removal of the WI-2 SVG story), and `docs/factory/WI-4/07-release-notes.md` records the release summary, Meshy asset inventory, and verified performance and accessibility metrics.

## Out of scope

- Multi-page routing, React or other UI framework adoption, menu category tabs, interactive dish cards, online ordering, or e-commerce checkout.
- Game-like 3D controls (user-controlled orbit camera, clickable 3D mini-games, spatial audio, custom cursors) or scroll-jacking libraries.
- Per-section WebGL canvases or additional 3D models beyond the unified Home-to-Catch-of-the-Day sea-to-plate story (e.g., no individual 3D dish models for Menu items, About, or Visit us).
- Hand-drawn SVG artwork or code-built procedural meshes substituting for Meshy-generated fish, plate, or water 3D assets.
- External animation frameworks (GSAP, Lenis, Lottie, etc.) unless explicitly justified in the Architecture & Design ADR.
- Changes to reservation form fields, validation rules, the `submitReservationRequest` service interface, booking confirmation wording, or building a live reservation backend/CMS.
- Replacing restaurant business information, prices, opening hours, or contact details in `src/data/site.json` and `src/data/menu.json`.

## Open questions

## Stage Tool & Skill Usage Log (Requirements — Priya)

- **Skills read**:
  - `.factory/skills/writing-acceptance-criteria/SKILL.md` — applied Given/When/Then structure, single observable behaviour per criterion, numbered IDs (`AC1`–`AC25`), and explicit unhappy paths.
  - Note: the seven Three.js skills (`threejs-fundamentals`, `threejs-animation`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-materials`, `threejs-lighting`, `threejs-performance`) are provisioned to the downstream engineering/review/QA stages and are explicitly mandated in `AC1`, `AC2`, `AC7`, `AC8`, and `AC24`.
- **MCP tools called**:
  - `meshy:get_balance` — returned `balance: 1100` credits on `plan: "pro"` with `downloads.unlimited: true` (`text_to_3d_preview: 20`, `text_to_3d_refine: 10`, `remesh_model: 5`, `rig_model: 5`, `animate_model: 3`, `text_to_motion: 3–10`). Confirms Meshy is operational with ample credit headroom for deliberate asset generation.
  - Note: `inspo`, `context7`, and `chrome-devtools` are provisioned to downstream stages (not mounted in the Requirements stage toolset); baseline visual defects were verified directly from the v1.1.0 screenshots in `docs/factory/WI-2/qa/` at 390 px and 1280 px.
