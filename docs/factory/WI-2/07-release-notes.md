# Release Notes: WI-2 — Animation enhancements for the seafood website

- **Work item:** WI-2 (medium priority)
- **Branch:** `factory/wi-2-animation-enhancements-for-the-seafood-w` (base `main`)
- **Version:** `1.1.0`
- **Release commit:** `9ff9ff9` (plus this release commit)
- **Status:** Ready for board approval → merge into `main`
- **Artifacts:** [01-requirements.md](01-requirements.md) · [02-design.md](02-design.md) · [03-plan.md](03-plan.md) · [04-implementation.md](04-implementation.md) · [05-review.md](05-review.md) · [06-qa-report.md](06-qa-report.md)

WI-2 makes the Salt & Tide site feel more premium and alive with a cohesive set of
coastal motion enhancements. It ships green: `npm test` passes **73/73** tests,
`npm run build` succeeds, design-token lint is clean, and QA approved all **34**
acceptance criteria with **0 defects** and Lighthouse Mobile **100 / 100 / 100**
(Accessibility / Best Practices / SEO), **CLS 0.00** and mobile LCP **538 ms**.

There are **no new runtime or dev dependencies** — the work uses inline SVG, CSS
Scroll-Driven Animations, `IntersectionObserver`, `matchMedia`, and
`requestAnimationFrame`. All motion animates only `transform` and `opacity`.

---

## What changed for users

### Hero

- **Gentle staggered entrance** — the headline, tagline, and CTA group fade and
  slide in, completing within **640 ms** and independent of whether the hero
  photograph has loaded. Keyboard focus anywhere in the hero immediately cancels
  the entrance and locks the content in its final, fully visible state.
- **Subtle three-rate parallax** — the hero image, a mid-layer coastal wave band,
  and the hero copy drift at different, capped rates as you scroll, adding depth
  without layout shift (`overflow: clip`, capped travel).

### Scroll reveals & menu

- **Refined, staggered reveals** — menu dishes and section content now reveal in
  DOM order with a capped stagger, once, on first viewport entry. Content never
  re-hides when you scroll back up.
- **Keyboard-safe** — tabbing into a not-yet-revealed section reveals it
  immediately and permanently, so focus is never hidden or delayed.

### Catch of the Day & decorative motion

- **Sea-to-plate fish journey** — a lightweight inline-SVG fish travels from the
  hero ocean to the Catch of the Day plate as you scroll (with a compact route on
  phones), paired with a finite wave swell and a one-shot shimmer on the Catch
  photo. All decorative artwork is `aria-hidden` and non-interactive.
- **Reduced motion** — when `prefers-reduced-motion: reduce` is set (at load or
  toggled live), all non-essential motion stops, content stays visible, and the
  travelling fish is replaced by a static fish-on-plate illustration.

### Micro-interactions & forms

- **Buttons, links, and the mobile drawer** now have tasteful hover/press states
  (with press feedback correctly overriding hover), and the drawer fades/slides
  in and out while updating `aria-expanded`, `inert`, and `aria-hidden`
  synchronously. `Escape` restores focus to the menu toggle.
- **Reservation form** — smooth field focus accents, validation messages that
  animate in, and animated success/error status transitions.

---

## Upgrade notes

- **Drop-in static release.** No database, API, paid service, or environment
  variables are introduced. Deploy the contents of `dist/` to the existing static
  host or CDN as before.
- **Node.js 22.12 or newer** is still required to build.
- **No breaking changes** and **no migration** required. Existing
  `src/data/site.json` and `src/data/menu.json` content continues to work
  unchanged; all motion values are token-driven and centralised in `DESIGN.md` /
  `src/styles/tokens.css`.
- **Browser support:** the richest motion uses CSS Scroll-Driven Animations where
  supported, with an automatic `requestAnimationFrame` fallback and a final
  static fallback. Older browsers simply see a calm, static-but-complete page —
  no content is hidden.

---

## How to verify after deploying

1. **Build integrity** — `npm ci --include=dev`, then `npm test` (73/73),
   `npm run lint:design` (0 errors/warnings), and `npm run build` (emits `dist/`).
2. **Hero entrance & focus** — load the page; the headline, tagline, and CTAs
   fade/slide in within ~640 ms. Press `Tab` into the hero: content is fully
   visible immediately and does not replay from `opacity: 0` on blur.
3. **Parallax & no layout shift** — scroll slowly; hero image, wave band, and copy
   drift at capped, differing rates with no horizontal overflow. In DevTools
   Performance, confirm **CLS stays 0.00** and mobile **LCP < 1 s**.
4. **Reveals** — scroll down: sections and menu dishes reveal in order, once. Tab
   into an unrevealed section to confirm it reveals immediately and permanently.
5. **Catch of the Day** — confirm the fish arrives on the plate and the shimmer
   plays once; no content or controls are covered at 375/390/768/1280 px.
6. **Mobile drawer** — at a phone width, open the menu: `aria-expanded` toggles,
   the drawer animates in/out, and `Escape` restores focus to the toggle.
7. **Reservation form** — submit empty/invalid data to see animated inline errors
   and focus moving to the first invalid field; submit a valid request to see the
   animated success message (still stating the booking is not confirmed).
8. **Reduced motion** — enable "Reduce motion" in the OS/browser: all
   non-essential motion stops, the static fish-on-plate appears, and every block
   remains visible.
9. **Lighthouse** — run the Mobile preset on the deployed URL; Accessibility,
   Best Practices, and SEO should each read **100**.

Reproduce locally with:

```sh
npm ci --include=dev
npm test          # 73/73 tests should pass
npm run build     # emits dist/
npm run preview   # serve dist/ locally for the checks above
```

---

## How to roll back

This release is additive and self-contained, so rollback is simple and safe:

- **Static host / CDN rollback:** re-deploy the previous `dist/` build (the
  v1.0.0 bundle) to the host. No data migration or server-side state needs
  undoing.
- **Repository rollback:** if `main` has been merged, revert the merge or the
  release commit on `main`:

  ```sh
  git revert -m 1 <merge-commit-or-9ff9ff9>
  ```

  Then rebuild and redeploy `dist/`.
- **Feature-level rollback (optional):** because motion is entirely
  token-driven and `prefers-reduced-motion: reduce` disables it, you can also
  neutralise the enhancements for all users by forcing the reduced-motion
  code path or reverting only `src/styles/main.css`, `src/styles/tokens.css`,
  `src/client/motion.ts`, and `src/client/reveal.ts`.
- **No persistent side effects:** there is no database, cache warming, secrets
  rotation, or scheduled job to reverse.
