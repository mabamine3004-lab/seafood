# WI-5 Requirements: Cinematic Fish Motion — Rigged Swim, Scroll Choreography, Mirror Water & Underwater Finale

## Problem

Salt & Tide's v2.0.0 release introduced a real 3D European sea bream from Meshy, yet its motion still feels rigid because the entire mesh bends with a single GPU vertex shader wave along a simple arc and the 3D presence ends abruptly after Catch of the Day. Prospective diners miss the lifelike, atmospheric sea-to-table craftsmanship that makes a coastal restaurant memorable from first arrival through to booking and planning their visit. Upgrading the existing 3D centerpiece with skeletal swim animation, keyframed scroll choreography, mirror hero water, and an underwater finale behind Visit us and the footer will deliver a calm, cinematic experience while preserving fast mobile loads, strict payload budgets, and full accessibility.

## User stories

- As a first-time visitor arriving at Home, I want the 3D sea bream to swim naturally with independent spine, tail, and fin motion over reflective water, so that the restaurant immediately conveys living coastal freshness rather than a stiff 3D loop.
- As a visitor scrolling down the page and back up, I want the fish to follow a calm, choreographed journey—drifting across the hero water, diving smoothly, gliding onto the Catch of the Day plate, and reappearing in an underwater finale behind Visit us and the footer—without ever fighting my native scroll, so that the experience feels crafted and effortless.
- As a desktop visitor moving my cursor, I want a subtle camera tilt that adds depth without motion sickness, while touch and reduced-motion visitors never experience unexpected camera movement, so that the interaction feels refined and comfortable on every device.
- As a diner checking the address, opening hours, phone number, or social links in Visit us and the footer, I want the underwater finale to remain purely atmospheric behind high-contrast, unobstructed text and links, so that practical visit information stays effortless to read and tap.
- As a visitor on a mobile phone or slower connection, I want the hero photograph and booking actions to load immediately with zero layout shift while the 3D scene adapts its resolution to keep motion smooth and pauses whenever hidden or behind solid sections, so that browsing never feels sluggish or battery-heavy.
- As a visitor on an unsupported, low-end, Save-Data, or `prefers-reduced-motion` environment, I want clean static fallbacks with zero 3D downloads or broken canvas boxes, so that every section of the restaurant website remains intact and readable.
- As a delivery team maintainer or reviewer, I want reproducible build-time rigging scripts, documented asset provenance and licences (using `peachweb.io` for technique only), explicit payload budgets, and verifiable stage logs, so that v2.1.0 can be audited and maintained confidently.

## Acceptance criteria

### Tool governance, skills, and IP provenance

**AC1 — Stage-by-stage use of required skills and MCP servers**

Given Architecture & Design, Planning, Implementation, Code Review, and QA execute for WI-5, when each stage writes its artifact under `docs/factory/WI-5/`, then every artifact records which required skills (`threejs-fundamentals`, `threejs-animation`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-materials`, `threejs-lighting`, `threejs-performance`) were read and which required MCP tools (`context7`, `chrome-devtools`, `inspo`, and `meshy` only if Design justifies a new finale prop) were called along with a summary of what each call returned:
- Architecture & Design (`02-design.md`) inspects `https://peachweb.io` via `chrome-devtools` and documents observed motion techniques, cites 2–4 additional underwater or fish-motion references via `inspo`, verifies Three.js (`SkinnedMesh`, `Skeleton`, `Bone`, `AnimationMixer`, `AnimationClip`, `Water`/`Water2`, `MeshPhysicalMaterial`, `EffectComposer`/post-processing), `@gltf-transform` skin APIs, and `Lenis` via `context7`, records ADRs for rigging, timeline library, scroll smoothing, hero water, and post-processing, and defines per-asset budgets; if a new Meshy asset is proposed, `meshy` credit balance is checked first and Meshy fish rigging is never retried.
- Planning (`03-plan.md`) defines dedicated tasks for the rigging script and rigged GLB, the baked swim clip, the scroll timeline, mirror water, underwater finale, post-processing, and adaptive resolution, each citing the governing Three.js skill(s).
- Implementation (`04-implementation.md`) confirms `context7` lookups prior to API use and records bone count, swim clip duration, before/after file sizes, and the source and licence of every new or modified asset.
- Code Review (`05-review.md`) checks skinning, resource disposal (`mixer.uncacheRoot`, skeleton, textures, water/post targets), reverse-scroll behaviour, and payload/JS budgets against the seven Three.js skills and `context7`.
- QA (`06-qa-report.md`) records real-browser verification via `chrome-devtools` (keeping tool calls short) and a side-by-side motion feel comparison with `https://peachweb.io`.

**AC2 — Stop-and-report gate for tool failure or unclean rigging**

Given a required MCP server (`context7`, `chrome-devtools`, `inspo`, or `meshy` when needed) is missing or fails, or build-time `@gltf-transform` rigging of the Meshy sea bream produces mesh tearing, detached geometry, or broken skin deformation, when that failure occurs, then the stage stops and reports the exact error (including screenshots if rigging fails visually) in its artifact rather than silently falling back to hand-drawn artwork, primitive meshes, or retaining the WI-4 GPU swim shader.

**AC3 — Technique-only IP rule and asset provenance logging**

Given the repository, build output (`dist/`), `public/models/README.md`, and `docs/factory/WI-5/04-implementation.md` are audited, when checking asset and code origin, then zero 3D models, textures, HDR environment maps, videos, images, shaders, code snippets, or copy from `peachweb.io` exist anywhere in the project; every asset is either existing/new Meshy output, rendered from our own scene, authored in-repo, or royalty-free with its exact source URL and licence recorded in both `public/models/README.md` and `docs/factory/WI-5/04-implementation.md`.

### Rigged sea bream and baked swim clip (Scope A)

**AC4 — Reproducible build-time spine rigging script**

Given the existing Meshy sea bream (`public/models/sea-bream.glb` or its refined Meshy source) is rigged without retrying Meshy `check_rigging` / `rig_model` (already known to fail on task `01a264c3-8196-72a9-9176-27abcd38c88c`), when the committed Node rigging script (e.g., `scripts/rig-fish.mjs`) using `@gltf-transform` executes, then it produces a skinned mesh with:
- a spine bone chain of **10 to 14 bones** ordered from head to tail fork;
- per-vertex `JOINTS_0` and normalized `WEIGHTS_0` attributes derived from vertex position along the spine with smooth falloff between neighbouring bones, keeping head bones nearly rigid and tail bones progressively looser; and
- optional extra flutter bones for pectoral or dorsal fins if cleanly isolatable by vertex position.

**AC5 — Baked seamless looping swim clip and compressed rigged GLB**

Given `public/models/sea-bream-rigged.glb` is generated by the rigging script and inspected with `@gltf-transform/cli`, when validated, then:
- it embeds one seamless looping swim `AnimationClip` of **1.2 to 1.6 seconds** animating a travelling sinusoidal spine wave whose amplitude grows towards the tail, with subtle head yaw and tail-fin flick (plus subtle fin flutter if fin bones were added) and matching start/end pose for loop continuity;
- it preserves `EXT_meshopt_compression`, `KHR_mesh_quantization`, and `EXT_texture_webp` textures and passes `@gltf-transform` validation with `0` errors; and
- `public/models/README.md` and `docs/factory/WI-5/04-implementation.md` record exact bone count, clip duration, triangle count, and raw vs optimised/gzipped file sizes before and after rigging.

**AC6 — Runtime `AnimationMixer` skin playback and removal of legacy GPU swim shader**

Given the 3D scene loads `public/models/sea-bream-rigged.glb` on an eligible device, when inspecting runtime playback and `src/client/scene/`, then the fish renders as a `SkinnedMesh` driven by a Three.js `AnimationMixer` looping the baked swim clip continuously, and the WI-4 GPU vertex swim shader (`onBeforeCompile` swim deformation, `uSwimPhase`, `uSwimAmp`, `sea-bream-swim-v1`) is completely removed from the codebase.

### Two-layer motion and keyframed scroll timeline (Scope B)

**AC7 — Two-layer motion architecture and documented choreography in `DESIGN.md`**

Given `DESIGN.md`, `src/styles/tokens.css`, and the 3D scene source are inspected, when checking the motion architecture and running `npm run lint:design`, then:
- the skinned sea bream sits inside a parent `fishRig` `THREE.Group` so skeletal swimming loops continuously underneath while `fishRig` translates, rotates, and scales along a keyframed scroll timeline (implemented as a typed keyframe table with eased interpolation, or `@theatre/core` only if explicitly justified in the Design ADR);
- `DESIGN.md` contains the complete keyframe choreography table (scroll %, position, rotation, scale, tint, and camera parameters) plus any new scene tokens mirrored in `src/styles/tokens.css`; and
- `npm run lint:design` exits `0` with `0` errors.

**AC8 — Choreographed full-page journey with restrained restaurant tone**

Given the 3D scene is active on an eligible device, when a visitor scrolls from the top of `#home` through `#catch` to `#visit` and `<footer>`, then `fishRig` executes the choreography specified in `DESIGN.md`:
1. a gentle scale-in hero entrance;
2. a slow horizontal drift across the hero water with its mirror reflection visible;
3. one restrained roll or flip as the fish dives with subtle scale pulses;
4. a controlled glide onto the garnished stoneware plate in Catch of the Day (`#catch`), tapering swim intensity cleanly while plated; and
5. a calm re-entry swimming slowly into the underwater finale behind `#visit` and `<footer>`.

**AC9 — Deterministic reverse scrolling and non-hijacked native scroll**

Given the 3D scene is active with scroll smoothing (Lenis or lerped scroll tracking per Design ADR), when a visitor scrolls downward and back upward at slow or fast speeds, uses keyboard scrolling (`PageDown`/`PageUp`/`Space`/arrows), drags the scrollbar, or clicks anchor navigation links (`#home`, `#menu`, `#about`, `#reservations`, `#visit`), then every keyframe transform, camera pose, water state, material tint, and finale element reverses deterministically to the same visual state for any revisited scroll position, and native browser scroll behaviour is never blocked, trapped, or hijacked.

### Look, lighting, mirror water, camera, finale, post-processing, and hidden transitions (Scope C)

**AC10 — Spotlight parented to `fishRig`**

Given the 3D scene graph is inspected at runtime, when `fishRig` moves across the hero, dive, Catch of the Day plate, and underwater finale, then a Three.js `SpotLight` (and its aim target) is parented to `fishRig` so the sea bream receives consistent directional illumination throughout its entire path without falling into silhouette during transitions.

**AC11 — Physical fish materials and underwater tint shift**

Given the rigged sea bream renders in the hero, underwater dive, Catch of the Day plate, and underwater finale, when inspecting its materials and visual appearance, then:
- the fish body uses `MeshPhysicalMaterial` with light clearcoat and subtle iridescence lit by environment lighting defined in `DESIGN.md`;
- fins use translucent (`transmission`) and iridescent settings and eyes use glossy low-roughness (`~0.15`) iridescent settings wherever geometry or material/mask separation permits (exact separation method documented in Design and Implementation); and
- the fish body colour tint shifts smoothly towards a light coastal blue while underwater (during the dive and underwater finale) and restores cleanly to natural coastal tones on the plate and above water, reversing deterministically on scroll up.

**AC12 — Mirror water in the hero**

Given an eligible visitor views `#home`, when the 3D hero scene renders, then a Three.js flowing mirror water surface (`Water2`-style flow maps and planar reflection) reflects the swimming sea bream on the hero water surface (with an optional downward-facing underwater surface during the dive if specified in Design), and `docs/factory/WI-5/02-design.md` records an ADR deciding whether `public/models/ocean-surface.glb` is retained or replaced (if replaced, it is not fetched at runtime).

**AC13 — Camera dive tracking and bounded mouse tilt**

Given the 3D scene is active, when checking camera behaviour across input modes, then:
- the camera tracks and dives smoothly with the fish along the scroll timeline;
- on fine-pointer desktop viewports with `prefers-reduced-motion: no-preference`, moving the pointer tilts the camera by **at most 3 degrees** along pitch/yaw with approximately **0.3 s** eased damping; and
- on touch / coarse-pointer devices (`pointer: coarse` or touch input) and whenever `prefers-reduced-motion: reduce` is active, camera mouse tilt is disabled (`0°` offset).

**AC14 — Underwater finale behind Visit us and Footer**

Given an eligible visitor scrolls to `#visit` and `<footer>`, when the underwater finale renders inside the shared WebGL canvas, then:
- it displays a flat, unlit backdrop image of our own sea (rendered from our scene or a royalty-free photo with recorded licence) framed or masked with edge planes/overscan so backdrop borders are never visible at 375, 390, 768, or 1280 px;
- it layers animated light shimmer and sun rays implemented as lightweight shader layers (or self-made looping videos only if smaller and within budget);
- cyan and violet rim lights illuminate the swimming sea bream alongside subtle drifting particles or bubbles; and
- all `#visit` content (heading, address, opening hours, `tel:` phone link, WhatsApp link, labelled map region) and `<footer>` content (brand, address, hours, social links) remain completely unobstructed, clickable, focusable, and meet at least WCAG 2.1 AA contrast (`>= 4.5:1` normal text, `>= 3:1` large text and UI components).

**AC15 — Budget-gated post-processing**

Given Design evaluates post-processing (subtle bloom, 5–10% film grain, and filmic tone mapping), when implemented according to the Design ADR, then post-processing stays strictly within the JS and frame-rate budgets; if mobile performance cannot sustain the target frame rate with post-processing enabled, post-processing is enabled on desktop only (or omitted) with identical visual integrity and zero console warnings on mobile.

**AC16 — Large scene changes hidden behind solid sections**

Given a visitor scrolls smoothly or rapidly between `#catch` and `#visit`/`<footer>` in either direction, when the camera drops or the scene switches between the sea-to-plate configuration and the underwater finale configuration, then those scene-state transitions execute while solid opaque page sections (`#menu`, `#about`, `#reservations`) cover the canvas so the visitor never observes raw camera teleportation, sudden fish pops, or empty canvas flashes.

### Adaptive resolution, performance budgets, and lifecycle (Scope D & Constraints)

**AC17 — Adaptive resolution scaling**

Given the 3D scene renders on an eligible device, when monitoring renderer resolution over time, then:
- initial render scale is capped at `Math.min(window.devicePixelRatio, 1.5)` on mobile viewports and `Math.min(window.devicePixelRatio, 2)` on desktop viewports;
- when the rolling average frame rate remains below approximately **50 fps**, render scale steps down progressively to a floor of **0.75**; and
- render scale never exceeds the active viewport's cap (`min(dpr, 1.5)` mobile / `min(dpr, 2)` desktop).

**AC18 — Single shared WebGL canvas and pause/resume lifecycle**

Given the site renders on an eligible device across `#home`, `#catch`, `#menu`, `#about`, `#reservations`, `#visit`, and `<footer>`, when inspecting DOM and frame execution, then:
- at most **one `<canvas>` element** and **one `WebGLRenderer` instance** exist for the entire page (covering hero, dive, plate, and underwater finale);
- the render loop (`requestAnimationFrame`) pauses completely whenever the active 3D regions are off-screen / occluded behind solid middle sections (`IntersectionObserver`) or when `document.hidden === true`; and
- scrolling back into `#home`/`#catch` or `#visit`/`<footer>` or returning to the tab resumes rendering smoothly from the current scroll state without spawning duplicate animation loops.

**AC19 — Strict 3D, media, and JavaScript payload budgets**

Given `npm run build` completes and transfer sizes are measured on the production build, then every budget holds simultaneously:
- rigged fish model (`public/models/sea-bream-rigged.glb`): **<= 300 KB gzipped**;
- all runtime `.glb` models combined: **<= 650 KB gzipped**;
- underwater finale backdrop image (AVIF or WebP): **<= 150 KB**;
- any looping video layers (if used at all): **<= 300 KB in total**; and
- extra JavaScript added for Lenis and post-processing: **<= 40 KB gzipped** above the v2.0.0 deferred scene chunk baseline (`175.76 KB` gzipped, i.e. total Lenis + post-processing contribution `<= 40 KB` gzipped).

**AC20 — Preserved cold mobile hero LCP, CLS, and deferred loading (WI-4 AC14)**

Given the production build loads cold in Chrome at `390×844` with cache disabled, when initial page load completes, then:
- `IMG.hero-image` remains the Largest Contentful Paint (LCP) element with cold mobile **LCP < 1,000 ms** and **CLS = 0.00**;
- Three.js, meshopt/texture decoders, `.glb` models, finale backdrop/video assets, Lenis, and post-processing are excluded from the critical initial JS entry bundle and load only via deferred dynamic import after `window` `load` plus hero entrance settlement (with post-load fallback timeout) or upon first scroll; and
- mounting the 3D canvas and activating the finale add **0.00** CLS.

**AC21 — Complete GPU, skeleton, mixer, and listener disposal**

Given the 3D scene controller is torn down (runtime `prefers-reduced-motion: reduce`, `webglcontextlost`, abort, or test cleanup), when `destroy()` runs, then all geometries, materials, textures, `Skeleton` bone textures, `AnimationMixer` bindings (`stopAllAction()` + `uncacheRoot()`), mirror water render targets, post-processing `EffectComposer`/passes/render targets, Lenis instance (if used), pointer/scroll/resize/visibility listeners, observers, and `WebGLRenderer` are disposed cleanly with `0` remaining animation loops and `0` uncaught errors.

### Fallbacks, unhappy paths, accessibility, and v2.0.0 preservation

**AC22 — Static fallback at page load for ineligible environments**

Given any of the following conditions is true at initial load:
1. WebGL / WebGL2 is unavailable or context creation returns `null`,
2. `navigator.deviceMemory <= 2`,
3. `navigator.hardwareConcurrency <= 4`,
4. `navigator.connection?.saveData === true`, or
5. `prefers-reduced-motion: reduce` is active,

when the page initialises, then zero requests are made for the deferred Three.js scene chunk, Lenis, post-processing, `.glb` models, or finale videos; no interactive WebGL canvas is mounted; `#home` displays the static hero photograph; `#catch` displays `plated-catch-fallback.avif`/`.webp`; and `#visit` and `<footer>` display clean, high-contrast static styling with `0.00` CLS and `0` console errors.

**AC23 — Runtime `prefers-reduced-motion: reduce` switch**

Given the 3D scene (including swim animation, scroll timeline, mouse tilt, mirror water, and underwater finale) is running, when the user enables `prefers-reduced-motion: reduce` live, then the render loop stops immediately, GPU and animation resources dispose cleanly per AC21, `#catch` shows the static plated-fish fallback, `#visit` and `<footer>` remain clean and legible in static mode, all `.reveal` elements stay visible, and switching back to `no-preference` never re-hides any page content.

**AC24 — Asset load failure, corrupt model, or WebGL context loss**

Given deferred 3D loading starts on an eligible device, when any `.glb`, backdrop image, video, or decoder fetch fails (HTTP 404/500, timeout, or corrupt payload) or the canvas emits `webglcontextlost`, then the error is caught with zero uncaught promise rejections or console errors, the canvas is removed or hidden so no black or broken rectangle appears behind `#home`, `#catch`, `#visit`, or `<footer>`, static fallbacks remain visible, and all restaurant navigation, menu, and reservation workflows continue functioning normally.

**AC25 — JavaScript disabled or missing `IntersectionObserver`**

Given JavaScript is disabled or `window.IntersectionObserver` is undefined, when the static HTML renders, then `#home`, `#catch` (with `plated-catch-fallback`), `#menu`, `#about`, `#reservations`, `#visit`, and `<footer>` all render visibly at `opacity: 1` with zero layout shift, zero script errors, and full readability.

**AC26 — Accessibility, non-overlap, responsive stability, and Lighthouse 100s**

Given the production build is audited across 375, 390, 768, and 1280 CSS pixels in Chrome and with Lighthouse Mobile (navigation preset), when inspecting accessibility and layout at hero, dive, plate, and finale scroll positions, then:
- the WebGL canvas and any decorative finale backdrop/overlay elements carry `aria-hidden="true"`, `pointer-events: none`, and are excluded from keyboard tab order;
- horizontal page overflow is `0` (`scrollWidth <= clientWidth`) across all four widths and during orientation/viewport resize;
- 3D elements never obscure headings, nav links, Catch dish copy/price, menu items/prices, reservation controls, Visit us details/links, footer links, or keyboard focus rings; and
- Lighthouse Mobile scores **100** for Accessibility, **100** for Best Practices, and **100** for SEO.

**AC27 — Preservation of all v2.0.0 content, configuration, and interactive workflows**

Given the v2.1.0 site is built and exercised, when verifying existing functionality, then:
- sticky navigation (`Home`, `Menu`, `About`, `Reservations`, `Visit us`), skip link, and animated mobile drawer (`aria-expanded`, `inert`, `Escape` focus return, link-click dismissal) work at all supported widths;
- all seven Menu categories, prices, dietary tags, and independently editable `catchOfTheDay` render from `src/data/menu.json`;
- About (story, chef, local sourcing, clipped scroll depth), Visit us (address, hours, `tel:`, `https://wa.me/`, labelled map region), Footer, SEO meta tags, Open Graph tags, and Restaurant JSON-LD render from `src/data/site.json` (and changing `restaurantName` updates all of them); and
- the reservation form retains all fields, validation rules, `aria-invalid`/`aria-describedby` + first-invalid focus, single `submitReservationRequest` hook (`src/services/booking.ts`), “not a confirmed booking” success feedback, error handling, and one-shot scroll reveals.

### Testing, QA, and release (Scope E)

**AC28 — Automated tests, design lint, and production build**

Given implementation is complete, when `npm test`, `npm run lint:design`, and `npm run build` run, then all three exit `0`, and the Vitest suite covers:
- skeletal swim setup and absence of legacy GPU swim shader code;
- keyframe scroll timeline interpolation, clamping, and deterministic reverse scrolling;
- adaptive resolution stepping (mobile `1.5` cap, desktop `2.0` cap, step-down below ~50 fps to `0.75` floor, never exceeding cap);
- camera mouse tilt clamping (`<= 3°`) and disablement on touch / reduced motion;
- off-screen / solid-section / `document.hidden` pause and resume;
- complete disposal (`mixer.uncacheRoot`, skeleton, textures, water/post targets, listeners);
- static fallbacks, runtime reduced-motion switch, and asset/context-loss error recovery; and
- `DESIGN.md` vs `tokens.css` parity plus existing render, drawer, reveal, and reservation regression suites.

**AC29 — Real-browser QA evidence and `peachweb.io` motion comparison**

Given QA verifies the v2.1.0 production build in Chrome via `chrome-devtools` (keeping every tool call short) and commits `docs/factory/WI-5/06-qa-report.md` and screenshots under `docs/factory/WI-5/qa/`, then the report includes:
- screenshots at `390` px and `1280` px for **hero**, **dive**, **plate**, and **finale** while scrolling down and scrolling back up (plus static fallback confirmation);
- one cold mobile performance trace (`390×844`, cache disabled) confirming `IMG.hero-image` LCP `< 1,000 ms` and CLS `0.00`;
- measured frame rate on-screen and off-screen (verifying pause behind solid sections and off-screen), console errors (`0`), network errors (`0`), Lighthouse Mobile 100/100/100, and exact measured payload sizes against every AC19 budget; and
- a concise side-by-side comparison note evaluating the motion feel of Salt & Tide v2.1.0 against `https://peachweb.io`.

**AC30 — Release as `v2.1.0`**

Given Code Review and QA approve WI-5, when the Release stage completes, then `package.json` version is bumped to `2.1.0`, `CHANGELOG.md` includes a `2.1.0` entry covering the rigged swim, scroll choreography, mirror water, underwater finale, and adaptive resolution, and `docs/factory/WI-5/07-release-notes.md` records the release summary, full asset provenance and licence inventory, and verified performance and accessibility metrics.

## Out of scope

- Copying, downloading, hotlinking, or reusing any 3D model, texture, HDR, video, image, shader, code, or text from `peachweb.io`.
- Retrying Meshy auto-rigging (`check_rigging` / `rig_model`) for the sea bream mesh (already confirmed unsupported on task `01a264c3-8196-72a9-9176-27abcd38c88c`).
- Multi-page routing, React or other UI framework adoption, interactive 3D orbit controls, clickable 3D mini-games, sound/audio effects, custom cursors, or scroll-jacking that breaks native browser scrolling.
- Per-section WebGL canvases or additional 3D dish models for Menu categories, About, or Reservations.
- Changing restaurant copy, prices, opening hours, contact links, reservation form fields, validation rules, or the `submitReservationRequest` service interface in `src/data/` or `src/services/booking.ts`.
- Heavy desktop-only video/3D payloads exceeding AC19 budgets (e.g., multi-megabyte GLBs or large looping background videos).

## Open questions

## Stage Tool & Skill Usage Log (Requirements — Priya)

- **Skills read**:
  - `.factory/skills/writing-acceptance-criteria/SKILL.md` — applied one-behaviour-per-criterion Given/When/Then format, observable outcomes only, numbered IDs (`AC1`–`AC30`), and explicit unhappy paths.
  - Note: the seven Three.js skills (`threejs-fundamentals`, `threejs-animation`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-materials`, `threejs-lighting`, `threejs-performance`) are provisioned to downstream Architecture & Design, Planning, Implementation, Code Review, and QA stages and are explicitly mandated in `AC1`, `AC2`, `AC5`, `AC19`, and `AC29`.
- **MCP tools called**:
  - None invoked directly in this stage (`chrome-devtools`, `context7`, `inspo`, and `meshy` are not mounted in the Requirements stage toolset; they are provisioned to downstream stages and explicitly required in `AC1`, `AC2`, and `AC29`).
  - Repository baseline verified directly from `README.md`, `package.json`, `CHANGELOG.md`, `public/models/README.md`, `src/client/scene/coastalScene.ts`, `src/client/sceneEligibility.ts`, `src/render/page.ts`, `src/styles/tokens.css`, `src/styles/main.css`, `docs/factory/WI-4/01-requirements.md`, and `docs/factory/WI-4/07-release-notes.md`.
