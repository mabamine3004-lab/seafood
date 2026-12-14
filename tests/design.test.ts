// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const tokens = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../src/styles/main.css', import.meta.url), 'utf8');
const designMd = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');

function extractYamlSection(sectionName: string): Record<string, string> {
  const frontMatter = designMd.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
  const sectionMatch = frontMatter.match(
    new RegExp(`^${sectionName}:\\n((?:  [^\\n]*\\n?)*)`, 'm'),
  );
  const block = sectionMatch?.[1] ?? '';
  const result: Record<string, string> = {};
  for (const line of block.split('\n')) {
    const match = /^  ([a-z0-9-]+):\s*(.+)$/.exec(line);
    if (match) {
      result[match[1]] = match[2].replace(/^"|"$/g, '').trim();
    }
  }
  return result;
}

function ruleBody(selector: string, source = styles): string {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = source
    .replace(/\s+/g, ' ')
    .match(new RegExp(`${escapedSelector}\\s*\\{([^}]+)\\}`));
  expect(match, `Expected a CSS rule for ${selector}`).not.toBeNull();
  return match?.[1] ?? '';
}

describe('approved design refinements', () => {
  it('uses Soft Coral focus rings throughout dark surfaces and Burnt Coral elsewhere', () => {
    expect(ruleBody(':root', tokens)).toContain('--focus-ring-color: var(--color-tertiary);');
    expect(
      ruleBody(':where(a, button, input, select, textarea, [tabindex]):focus-visible'),
    ).toContain('outline: var(--focus-ring) solid var(--focus-ring-color);');

    const darkSurfaces = ruleBody(
      '.skip-link, .site-header, .coastal-story-band, .coastal-finale-band, .hero, .catch-section, .site-footer',
    );
    expect(darkSurfaces).toContain('--focus-ring-color: var(--color-tertiary-light);');
  });

  it('frames the single shared fixed WebGL stage across story/finale bands with opaque middle curtains', () => {
    const storyBand = ruleBody('.coastal-story-band');
    expect(storyBand).not.toContain('isolation: isolate');
    expect(storyBand).toContain('background: var(--color-primary-deep);');
    expect(storyBand).not.toContain('overflow: hidden');

    const canvasStage = ruleBody('.coastal-canvas-stage');
    expect(canvasStage).toContain('position: fixed;');
    expect(canvasStage).toContain('pointer-events: none;');
    expect(canvasStage).toContain('z-index: 1;');

    const menuCurtain = ruleBody('#menu');
    expect(menuCurtain).toContain('z-index: 4;');
    expect(menuCurtain).toContain('background: var(--color-surface);');

    const warmCurtains = ruleBody('.about-section, .reservations-section');
    expect(warmCurtains).toContain('z-index: 4;');
    expect(warmCurtains).toContain('background: var(--color-surface-warm);');

    const finaleBand = ruleBody('.coastal-finale-band');
    expect(finaleBand).toContain('background: var(--color-primary-deep);');
    expect(finaleBand).toContain('color: var(--color-on-primary);');
    expect(finaleBand).not.toContain('isolation: isolate');

    const finaleCard = ruleBody('.visit-section .finale-surface, .visit-section .map-placeholder');
    expect(finaleCard).toContain('background: var(--color-finale-card-surface);');
    expect(finaleCard).toContain('color: var(--color-on-primary);');

    const footerCard = ruleBody('.site-footer .finale-surface');
    expect(footerCard).toContain('background: var(--color-finale-card-surface);');
    expect(footerCard).toContain('color: var(--color-on-primary);');

    const catchScrim = ruleBody('.catch-copy::before');
    expect(catchScrim).toContain('background: var(--color-primary-frosted);');

    const canvasRule = ruleBody('.coastal-canvas');
    expect(canvasRule).toContain('opacity: 0;');
    expect(canvasRule).toContain('pointer-events: none;');

    const heroRule = ruleBody('.hero');
    expect(heroRule).not.toContain('isolation: isolate');
    expect(heroRule).not.toContain('z-index:');

    const heroImageRule = ruleBody('.hero-image');
    expect(heroImageRule).toContain('inset-block-start: var(--border-thin);');
    expect(heroImageRule).toContain('block-size: calc(100% - var(--border-thin));');

    const heroEnterMatch = styles.match(/@keyframes\s+hero-enter\s*\{([\s\S]*?)\n\}/);
    expect(heroEnterMatch).not.toBeNull();
    expect(heroEnterMatch?.[1]).not.toContain('opacity: 0');

    const catchSectionRule = ruleBody('.catch-section');
    expect(catchSectionRule).not.toContain('z-index:');
    expect(catchSectionRule).not.toContain('background: var(--color-primary)');

    const catchStageRule = ruleBody('.catch-stage');
    expect(catchStageRule).toContain('min-block-size: var(--catch-stage-min-height);');
    expect(catchStageRule).toContain('background: transparent;');

    for (const removedSelector of [
      '.story-fish',
      '.story-fish-static',
      '.hero-wave-svg',
      '.hero-coastal-layer',
      '.hero-wave-band',
      '.catch-image-frame',
      'data-story-driver',
    ]) {
      expect(styles).not.toContain(removedSelector);
    }
  });

  it('avoids overriding [hidden] with !important and omits dead status-banner rules', () => {
    expect(styles).not.toMatch(/\[hidden\]\s*\{[^}]*!important/);
    expect(styles).not.toContain('.reservation-status:empty');
  });

  it('distinguishes menu categories from dish names with a 24px Newsreader heading', () => {
    expect(ruleBody(':root', tokens)).toContain('--text-category: 1.5rem;');
    const categoryHeading = ruleBody('.menu-category h3');
    expect(categoryHeading).toContain('font-family: var(--font-display);');
    expect(categoryHeading).toContain('font-size: var(--text-category);');
    expect(categoryHeading).toContain('font-weight: var(--weight-semibold);');
  });

  it('scales the hero continuously from 46px to an 84px desktop maximum', () => {
    const rootTokens = ruleBody(':root', tokens);
    expect(rootTokens).toContain('--text-hero: 5.25rem;');
    expect(rootTokens).toContain('--text-hero-compact: 2.875rem;');
    expect(rootTokens).toContain('--leading-hero: 0.98;');
    expect(rootTokens).toContain('--leading-hero-compact: 1.02;');
    expect(rootTokens).toContain('--tracking-hero: -0.03em;');
    expect(rootTokens).toContain('--tracking-hero-compact: -0.025em;');
    expect(ruleBody('.hero h1')).toContain(
      'font-size: clamp(var(--text-hero-compact), 6vw, var(--text-hero));',
    );
  });

  it('maps every DESIGN.md color, spacing, and motion token into tokens.css without deprecated WI-2 tokens', () => {
    const rootTokens = ruleBody(':root', tokens);
    const colors = extractYamlSection('colors');
    const motion = extractYamlSection('motion');

    const colorKeys = Object.keys(colors);
    expect(colorKeys).toHaveLength(46);
    for (const key of colorKeys) {
      expect(rootTokens, `Missing --color-${key} in tokens.css`).toContain(`--color-${key}:`);
    }

    expect(rootTokens).toContain('--hero-copy-max: 34rem;');
    expect(rootTokens).toContain('--catch-stage-min-height: 16.25rem;');

    const motionKeys = Object.keys(motion);
    expect(motionKeys).toHaveLength(72);
    for (const key of motionKeys) {
      expect(rootTokens, `Missing --motion-${key} in tokens.css`).toContain(`--motion-${key}:`);
    }

    expect(tokens).not.toContain('--motion-scene-dpr-max:');
    expect(tokens).not.toContain('--motion-scene-water-roughness:');
    expect(tokens).not.toContain('--motion-scene-water-fresnel:');
    expect(tokens).not.toContain('--motion-scene-swim-frequency:');
    expect(tokens).not.toContain('--motion-scene-swim-amplitude:');
    expect(tokens).not.toMatch(/--motion-scene-journey-/);

    expect(tokens).not.toContain('--color-wave-crest');
    expect(tokens).not.toMatch(/--motion-wave-/);
    expect(tokens).not.toMatch(/--motion-fish-/);
    expect(tokens).not.toMatch(/--motion-parallax-sea-/);
    expect(tokens).not.toContain('--motion-parallax-wave-cap');
    expect(tokens).not.toContain('--motion-parallax-copy-cap');
  });

  it('animates only transform and opacity across all transitions and keyframes', () => {
    const transitions = [...styles.matchAll(/transition\s*:\s*([^;]+);/g)].map((m) => m[1].trim());
    expect(transitions.length).toBeGreaterThan(0);

    for (const value of transitions) {
      if (value === 'none') {
        continue;
      }
      const segments = value.split(',').map((segment) => segment.trim());
      for (const segment of segments) {
        const property = segment.split(/\s+/)[0];
        expect(['transform', 'opacity']).toContain(property);
      }
    }

    expect(styles).not.toMatch(/transition\s*:\s*[^;]*(?:color|background|border|width|height|box-shadow|filter|\ball\b)/);

    const keyframeMatches = [...styles.matchAll(/@keyframes\s+([a-z0-9-]+)\s*\{([\s\S]*?)\n\s*\}/g)];
    expect(keyframeMatches.length).toBeGreaterThan(5);
    for (const [, name, body] of keyframeMatches) {
      const properties = [...body.matchAll(/([a-z-]+)\s*:\s*[^;]+;/g)].map((m) => m[1]);
      expect(properties.length, `Expected animated properties in @keyframes ${name}`).toBeGreaterThan(0);
      for (const prop of properties) {
        expect(['transform', 'opacity']).toContain(prop);
      }
    }
  });

  it('uses centralized motion tokens with no hardcoded durations or curves in main.css', () => {
    expect(styles).not.toMatch(/:\s*[^;]*\b\d+(?:\.\d+)?m?s\b/);
    expect(styles).not.toContain('cubic-bezier(');
    expect(styles).not.toContain('infinite');

    const motion = extractYamlSection('motion');
    const heroDuration = Number.parseFloat(motion['hero-entrance-duration']);
    const heroActionsDelay = Number.parseFloat(motion['hero-stagger-actions']);
    expect(heroDuration + heroActionsDelay).toBeLessThanOrEqual(1000);
  });

  it('guards scroll timelines with @supports, cancels entrance/reveal delays on focus, and honors reduced motion', () => {
    expect(styles).toContain(
      '@supports ((animation-timeline: view()) and (animation-range: cover 0% cover 100%))',
    );
    expect(styles).toContain(
      ':is(#main-content, .hero-tagline, .hero-actions):is(:focus, :focus-visible, :focus-within)',
    );
    expect(styles).toContain('.reveal-ready .reveal:is(:focus, :focus-visible, :focus-within)');
    expect(styles).toContain('.catch-stage.is-revealed .catch-shimmer');
    expect(styles).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.coastal-canvas-stage\s*\{[^}]*display:\s*none;/);
    expect(styles).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.catch-fallback-picture[\s\S]*?opacity:\s*1;/);

    const timelineRules = [...styles.matchAll(/\{([^{}]*animation-timeline:[^{}]*)\}/g)];
    expect(timelineRules).toHaveLength(2);
    for (const [, body] of timelineRules) {
      const animationIndex = body.indexOf('animation:');
      const timelineIndex = body.indexOf('animation-timeline:');
      const rangeIndex = body.indexOf('animation-range:');
      expect(animationIndex).toBeGreaterThanOrEqual(0);
      expect(timelineIndex).toBeGreaterThan(animationIndex);
      expect(rangeIndex).toBeGreaterThan(animationIndex);
    }
  });

  it('keeps hero permanently settled once focused/ended, orders :active after :hover, and avoids double underlines on contact/footer links', () => {
    const heroSettledRule = ruleBody(
      '.hero.is-hero-settled :is(#main-content, .hero-tagline, .hero-actions), :is(#main-content, .hero-tagline, .hero-actions):is(:focus, :focus-visible, :focus-within)',
    );
    expect(heroSettledRule).toContain('animation: none;');
    expect(heroSettledRule).toContain('opacity: 1;');
    expect(heroSettledRule).toContain('transform: none;');

    const hoverIndex = styles.indexOf('.button:hover,\n  .menu-toggle:hover');
    const activeIndex = styles.indexOf('.button:active,\n  .menu-toggle:active');
    const reducedIndex = styles.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(hoverIndex).toBeGreaterThan(-1);
    expect(activeIndex).toBeGreaterThan(hoverIndex);
    expect(reducedIndex).toBeGreaterThan(activeIndex);
    expect(ruleBody('.button:hover, .menu-toggle:hover')).toContain(
      'translate3d(0, calc(-1 * var(--motion-lift-distance)), 0)',
    );
    expect(ruleBody('.button:active, .menu-toggle:active')).toContain(
      'scale(var(--motion-press-scale))',
    );

    expect(styles).not.toContain('.contact-links a::after');
    expect(styles).not.toContain('.footer-list a::after');
  });

  it('removes legacy WI-4 GPU swim shader and ocean-surface.glb from scene source', () => {
    const coastalSource = readFileSync(
      new URL('../src/client/scene/coastalScene.ts', import.meta.url),
      'utf8',
    );
    expect(coastalSource).not.toContain('uSwimPhase');
    expect(coastalSource).not.toContain('uSwimAmp');
    expect(coastalSource).not.toContain('sea-bream-swim-v1');
    expect(coastalSource).not.toContain('ocean-surface.glb');
  });
});
