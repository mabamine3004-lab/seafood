// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const tokens = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../src/styles/main.css', import.meta.url), 'utf8');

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

    const darkSurfaces = ruleBody('.skip-link, .site-header, .hero, .catch-section, .site-footer');
    expect(darkSurfaces).toContain('--focus-ring-color: var(--color-tertiary-light);');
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

  it('scales the hero continuously from 44px to a 76px desktop maximum', () => {
    const rootTokens = ruleBody(':root', tokens);
    expect(rootTokens).toContain('--text-hero: 4.75rem;');
    expect(rootTokens).toContain('--text-hero-compact: 2.75rem;');
    expect(ruleBody('.hero h1')).toContain(
      'font-size: clamp(var(--text-hero-compact), 6vw, var(--text-hero));',
    );
  });
});
