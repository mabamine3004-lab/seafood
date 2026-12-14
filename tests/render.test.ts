import { describe, expect, it } from 'vitest';
import menuJson from '../src/data/menu.json';
import siteJson from '../src/data/site.json';
import type { MenuData, MenuTag, SiteConfig } from '../src/types/restaurant';
import { renderPageHtml } from '../src/render/page';
import { renderHeadSeo } from '../src/render/seo';

const site: SiteConfig = siteJson;
const menu = menuJson as MenuData;
const requiredCategories = [
  'Raw bar & oysters',
  'Starters',
  'Grilled fish',
  'Shellfish platters',
  'Sides',
  'Desserts',
  'Drinks',
];
const allowedTags = new Set<MenuTag>(['gluten-free', 'spicy', 'catch of the day']);

function renderDocument(customSite: SiteConfig = site, customMenu: MenuData = menu): Document {
  const doc = document.implementation.createHTMLDocument('');
  doc.body.innerHTML = renderPageHtml(customSite, customMenu);
  return doc;
}

function renderHeadDocument(customSite: SiteConfig = site, customMenu: MenuData = menu): Document {
  const doc = document.implementation.createHTMLDocument('');
  doc.head.innerHTML = renderHeadSeo(customSite, customMenu);
  return doc;
}

describe('restaurant configuration', () => {
  it('provides a concise identity and complete contact details', () => {
    expect(site.restaurantName.trim()).not.toBe('');
    expect(site.tagline.trim().split(/\s+/).length).toBeLessThanOrEqual(15);
    expect(site.visit.phoneHref).toMatch(/^tel:\+?\d+$/);
    expect(site.visit.whatsappDigits).toMatch(/^\d+$/);
    expect(site.visit.hours.length).toBeGreaterThan(0);
    expect(site.social.length).toBeGreaterThan(0);
    for (const link of site.social) {
      expect(link.label.trim()).not.toBe('');
      expect(() => new URL(link.href)).not.toThrow();
      expect(link.href).not.toBe('#');
    }
  });

  it('uses complete, accessible photography metadata', () => {
    const images = [site.hero, site.about, site.diningRoomImage, menu.catchOfTheDay];
    for (const image of images) {
      expect(image.imageUrl).toMatch(/^https:\/\/images\.unsplash\.com\//);
      expect(image.imageAlt.trim()).not.toBe('');
      expect(image.width).toBeGreaterThan(0);
      expect(image.height).toBeGreaterThan(0);
    }
  });

  it('contains natural copy without filler', () => {
    expect(JSON.stringify({ site, menu }).toLowerCase()).not.toContain('lorem ipsum');
    expect(site.about.storyBody.length).toBeGreaterThan(80);
    expect(site.about.chefBody.length).toBeGreaterThan(80);
    expect(site.about.sourcingBody.length).toBeGreaterThan(80);
  });
});

describe('menu configuration', () => {
  it('contains every required category in order', () => {
    expect(menu.categories.map((category) => category.title)).toEqual(requiredCategories);
  });

  it('gives every dish a description, price and supported readable tags', () => {
    for (const category of menu.categories) {
      expect(category.items.length).toBeGreaterThan(0);
      for (const item of category.items) {
        expect(item.name.trim()).not.toBe('');
        expect(item.description.trim()).not.toBe('');
        expect(item.price.trim()).not.toBe('');
        for (const tag of item.tags ?? []) {
          expect(allowedTags.has(tag)).toBe(true);
        }
      }
    }
  });

  it('keeps the daily catch complete and independently editable', () => {
    expect(menu.catchOfTheDay.name.trim()).not.toBe('');
    expect(menu.catchOfTheDay.description.trim()).not.toBe('');
    expect(menu.catchOfTheDay.price.trim()).not.toBe('');
  });
});

describe('static page rendering', () => {
  it('propagates the configured identity to the page, metadata and structured data', () => {
    const customSite = structuredClone(site);
    customSite.restaurantName = 'Harbour & Hearth';
    const page = renderDocument(customSite);
    const head = renderHeadDocument(customSite);
    const schema = JSON.parse(
      head.querySelector('script[type="application/ld+json"]')?.textContent ?? '{}',
    );

    expect(page.querySelector('.brand')?.textContent).toBe(customSite.restaurantName);
    expect(page.querySelector('.footer-brand')?.textContent).toBe(customSite.restaurantName);
    expect(head.querySelector('title')?.textContent).toContain(customSite.restaurantName);
    expect(head.querySelector('meta[property="og:title"]')?.getAttribute('content')).toContain(
      customSite.restaurantName,
    );
    expect(schema.name).toBe(customSite.restaurantName);
  });

  it('escapes configured content without changing structured data values', () => {
    const customSite = structuredClone(site);
    customSite.restaurantName = '<script>alert("no")</script>';
    const page = renderDocument(customSite);
    const head = renderHeadDocument(customSite);
    const schemaText = head.querySelector('script[type="application/ld+json"]')?.textContent ?? '{}';

    expect(page.querySelector('.brand script')).toBeNull();
    expect(page.querySelector('.brand')?.textContent).toBe(customSite.restaurantName);
    expect(JSON.parse(schemaText).name).toBe(customSite.restaurantName);
  });

  it('renders complete SEO metadata and matching Restaurant structured data', () => {
    const head = renderHeadDocument();
    const schema = JSON.parse(
      head.querySelector('script[type="application/ld+json"]')?.textContent ?? '{}',
    );

    expect(head.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      site.seo.description,
    );
    expect(head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `${site.siteUrl}/`,
    );
    for (const property of ['og:title', 'og:description', 'og:type', 'og:url', 'og:image']) {
      expect(head.querySelector(`meta[property="${property}"]`)?.getAttribute('content')).not.toBe('');
    }
    expect(schema['@type']).toBe('Restaurant');
    expect(schema.url).toBe(`${site.siteUrl}/`);
    expect(schema.telephone).toBe('+441326555014');
    expect(schema.address.streetAddress).toBe(site.visit.address.street);
    expect(schema.openingHours).toHaveLength(site.visit.hours.length);
    expect(schema.openingHoursSpecification).toHaveLength(site.visit.hours.length);
    expect(schema.servesCuisine).toBe(site.cuisine);
    expect(schema.image).toContain(site.hero.imageUrl);
    expect(schema.hasMenu.hasMenuSection).toHaveLength(8);
  });

  it('renders the daily catch from one independently editable entry', () => {
    const customMenu = structuredClone(menu);
    customMenu.catchOfTheDay.name = 'Fire-roasted brill';
    customMenu.catchOfTheDay.description = 'Sea herbs, brown shrimp and lemon.';
    customMenu.catchOfTheDay.price = '£34';
    const page = renderDocument(site, customMenu);
    const catchSection = page.querySelector('#catch');

    expect(catchSection?.textContent).toContain('Fire-roasted brill');
    expect(catchSection?.textContent).toContain('Sea herbs, brown shrimp and lemon.');
    expect(catchSection?.textContent).toContain('£34');
    expect(catchSection?.querySelector('.catch-tag')?.textContent).toBe('Catch of the day');
  });

  it('renders every category with complete dishes and readable tags', () => {
    const page = renderDocument();
    const headings = [...page.querySelectorAll('.menu-category h3')].map(
      (heading) => heading.textContent,
    );

    expect(headings).toEqual(requiredCategories);
    expect(page.querySelectorAll('.dish-list > li')).toHaveLength(
      menu.categories.reduce((total, category) => total + category.items.length, 0),
    );
    expect(page.querySelector('.dish-tags')?.textContent).toContain('Gluten-free');
    expect(page.body.textContent).toContain('Spicy');
    for (const item of page.querySelectorAll('.dish-list > li')) {
      expect(item.querySelector('.dish-name')?.textContent?.trim()).not.toBe('');
      expect(item.querySelector('.dish-description')?.textContent?.trim()).not.toBe('');
      expect(item.querySelector('.dish-price')?.textContent?.trim()).not.toBe('');
    }
  });

  it('renders separate story, chef and sustainability content', () => {
    const page = renderDocument();
    const about = page.querySelector('#about');

    expect(about?.textContent).toContain(site.about.storyTitle);
    expect(about?.textContent).toContain(site.about.storyBody);
    expect(about?.textContent).toContain(site.about.chefTitle);
    expect(about?.textContent).toContain(site.about.chefBody);
    expect(about?.textContent).toContain(site.about.sourcingTitle);
    expect(about?.textContent).toContain(site.about.sourcingBody);
  });

  it('keeps visit information, contact links and footer content consistent', () => {
    const page = renderDocument();
    const visit = page.querySelector('#visit');
    const footer = page.querySelector('footer');

    expect(visit?.textContent).toContain(site.visit.address.street);
    expect(visit?.textContent).toContain(site.visit.address.postalCode);
    expect(visit?.querySelector(`a[href="${site.visit.phoneHref}"]`)).not.toBeNull();
    expect(
      visit?.querySelector(`a[href="https://wa.me/${site.visit.whatsappDigits}"]`)?.textContent,
    ).toBe('WhatsApp us');
    const mapRegion = visit?.querySelector('[role="region"]');
    expect(mapRegion?.tagName).toBe('DIV');
    expect(mapRegion?.querySelector('figcaption')).toBeNull();
    expect(mapRegion?.getAttribute('aria-label')).toBe(site.visit.mapLabel);
    for (const hour of site.visit.hours) {
      expect(visit?.textContent).toContain(hour.days);
      expect(visit?.textContent).toContain(hour.open);
      expect(footer?.textContent).toContain(hour.days);
      expect(footer?.textContent).toContain(hour.open);
    }
    expect(footer?.textContent).toContain(site.visit.address.street);
    for (const social of site.social) {
      expect(footer?.querySelector(`a[href="${social.href}"]`)?.textContent).toBe(social.label);
    }
  });

  it('escapes unmapped menu tags and normalizes whatsapp digits in links', () => {
    const customSite = structuredClone(site);
    customSite.visit.whatsappDigits = '+44 1326 555-014';
    const customMenu = structuredClone(menu);
    customMenu.categories[0].items[0].tags = ['<img src=x onerror=alert(1)>' as MenuTag];

    const page = renderDocument(customSite, customMenu);
    expect(page.querySelector('.dish-tags img')).toBeNull();
    expect(page.querySelector('.dish-tags')?.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(page.querySelector('#visit a[href="https://wa.me/441326555014"]')).not.toBeNull();
  });

  it('exposes semantic landmarks, one h1 and labelled reservation controls', () => {
    const page = renderDocument();

    for (const selector of ['header', 'nav[aria-label="Primary"]', 'main', 'footer']) {
      expect(page.querySelector(selector)).not.toBeNull();
    }
    expect(page.querySelectorAll('h1')).toHaveLength(1);
    for (const field of ['name', 'phone', 'email', 'date', 'time', 'guests', 'notes']) {
      expect(page.querySelector(`label[for="${field}"]`)?.textContent?.trim()).not.toBe('');
      expect(page.querySelector(`#${field}`)).not.toBeNull();
    }
    expect(page.querySelector('#notes')?.hasAttribute('required')).toBe(false);
    expect(page.querySelector('label[for="notes"]')?.textContent).toContain('optional');
    expect(page.querySelector('#reservation-status')?.getAttribute('aria-live')).toBe('polite');
    expect(page.querySelector('#reservation-form')?.hasAttribute('novalidate')).toBe(true);
  });

  it('prioritizes the hero image and lazy-loads all informative below-fold images', () => {
    const page = renderDocument();
    const hero = page.querySelector('.hero-image');
    const otherImages = [...page.querySelectorAll('img:not(.hero-image)')];

    expect(hero?.getAttribute('fetchpriority')).toBe('high');
    expect(hero?.hasAttribute('loading')).toBe(false);
    expect(hero?.getAttribute('srcset')).toContain('480w');
    expect(hero?.getAttribute('style')).toContain('--image-ratio: 1600 / 1000');
    expect(hero?.getAttribute('alt')?.trim()).not.toBe('');
    expect(otherImages.length).toBeGreaterThanOrEqual(3);
    for (const image of otherImages) {
      expect(image.getAttribute('loading')).toBe('lazy');
      expect(image.getAttribute('alt')?.trim()).not.toBe('');
      expect(Number(image.getAttribute('width'))).toBeGreaterThan(0);
      expect(Number(image.getAttribute('height'))).toBeGreaterThan(0);
    }

    for (const unsplashImage of page.querySelectorAll('img.about-coast, img.about-dining')) {
      expect(unsplashImage.getAttribute('srcset')).toContain('800w');
    }

    const fallbackPicture = page.querySelector('picture.catch-fallback-picture');
    const avifSource = fallbackPicture?.querySelector('source[type="image/avif"]');
    const fallbackImg = fallbackPicture?.querySelector('img.catch-fallback-image');
    expect(avifSource?.getAttribute('srcset')).toBe('/images/plated-catch-fallback.avif');
    expect(fallbackImg?.getAttribute('src')).toBe('/images/plated-catch-fallback.webp');
    expect(fallbackImg?.getAttribute('width')).toBe('1200');
    expect(fallbackImg?.getAttribute('height')).toBe('900');
    expect(fallbackImg?.hasAttribute('fetchpriority')).toBe(false);
  });

  it('frames hero and Catch inside a single decorative 3D stage and removes WI-2 SVG story remnants', () => {
    const page = renderDocument();
    for (const obsoleteSelector of [
      '.story-fish',
      '.story-fish-static',
      '.hero-wave-svg',
      '.hero-coastal-layer',
      '.hero-wave-band',
      '.story-fish-anchor',
      '.catch-image-frame',
      '.catch-image',
    ]) {
      expect(page.querySelector(obsoleteSelector), `${obsoleteSelector} should be removed`).toBeNull();
    }

    const storyBand = page.querySelector('.coastal-story-band');
    expect(storyBand).not.toBeNull();
    expect(storyBand?.querySelector('#home')).not.toBeNull();
    expect(storyBand?.querySelector('#catch')).not.toBeNull();

    const stages = page.querySelectorAll('.coastal-canvas-stage');
    const canvases = page.querySelectorAll('canvas.coastal-canvas');
    expect(stages).toHaveLength(1);
    expect(canvases).toHaveLength(1);

    const stage = stages[0];
    const canvas = canvases[0];
    expect(stage.parentElement).toBe(page.body);
    expect(stage.previousElementSibling?.tagName).toBe('HEADER');
    expect(stage.nextElementSibling?.tagName).toBe('MAIN');
    expect(stage.getAttribute('aria-hidden')).toBe('true');
    expect(stage.hasAttribute('tabindex')).toBe(false);
    expect(canvas.getAttribute('aria-hidden')).toBe('true');
    expect(canvas.hasAttribute('tabindex')).toBe(false);
    expect(stage.querySelector('[tabindex], a, button, input, select, textarea')).toBeNull();

    expect(page.querySelector('#visit.coastal-finale-band.visit-section')).not.toBeNull();
    expect(page.querySelector('#visit .visit-details.finale-surface')).not.toBeNull();
    expect(page.querySelector('footer.site-footer.coastal-finale-band')).not.toBeNull();
    expect(page.querySelector('footer.site-footer .footer-grid.finale-surface')).not.toBeNull();

    const catchStage = page.querySelector('#catch [data-reveal-group] .catch-stage.reveal');
    const shimmer = catchStage?.querySelector('.catch-shimmer');
    expect(catchStage).not.toBeNull();
    expect(catchStage?.querySelector('picture.catch-fallback-picture img.catch-fallback-image')).not.toBeNull();
    expect(shimmer).not.toBeNull();
    expect(shimmer?.getAttribute('aria-hidden')).toBe('true');
    expect(page.querySelector('#catch [data-reveal-group] .catch-copy.reveal')).not.toBeNull();
  });

  it('wraps About photographs in clipped frames and organizes reveal groups with non-interactive dish rows', () => {
    const page = renderDocument();
    const coastFrame = page.querySelector('.about-frame-coast.reveal');
    const diningFrame = page.querySelector('.about-frame-dining.reveal');

    expect(coastFrame?.querySelector('img.about-coast')).not.toBeNull();
    expect(diningFrame?.querySelector('img.about-dining')).not.toBeNull();
    expect(coastFrame?.getAttribute('style')).toContain('--frame-ratio:');
    expect(diningFrame?.getAttribute('style')).toContain('--frame-ratio:');

    expect(page.querySelector('#menu .menu-header[data-reveal-group] #menu-title.reveal')).not.toBeNull();
    expect(page.querySelector('#menu .menu-header[data-reveal-group] .section-intro.reveal')).not.toBeNull();
    expect(page.querySelectorAll('.menu-category[data-reveal-group] h3.reveal')).toHaveLength(
      requiredCategories.length,
    );
    expect(page.querySelectorAll('.dish-list > li.reveal')).toHaveLength(
      menu.categories.reduce((total, category) => total + category.items.length, 0),
    );
    for (const dish of page.querySelectorAll('.dish-list > li')) {
      expect(dish.hasAttribute('tabindex')).toBe(false);
      expect(dish.hasAttribute('role')).toBe(false);
      expect(dish.querySelector('a, button, input, select, textarea, [tabindex]')).toBeNull();
    }

    expect(page.querySelector('#about [data-reveal-group] #about-title.reveal')).not.toBeNull();
    expect(page.querySelector('.about-copy[data-reveal-group][data-reveal-offset="1"]')).not.toBeNull();
    expect(page.querySelector('#reservations .reservation-layout[data-reveal-group] .reservation-intro.reveal')).not.toBeNull();
    expect(page.querySelector('#reservations .reservation-layout[data-reveal-group] #reservation-form.reveal')).not.toBeNull();
    expect(page.querySelector('#visit [data-reveal-group] #visit-title.reveal')).not.toBeNull();
    expect(page.querySelector('#visit [data-reveal-group] .visit-details.reveal')).not.toBeNull();
    expect(page.querySelector('#visit [data-reveal-group] .map-placeholder.reveal')).not.toBeNull();
  });

  it('wraps every reservation control in a .field-control focus container', () => {
    const page = renderDocument();
    for (const field of ['name', 'phone', 'email', 'date', 'time', 'guests', 'notes']) {
      const control = page.querySelector(`#${field}`);
      expect(control?.parentElement?.classList.contains('field-control')).toBe(true);
      expect(page.querySelector(`label[for="${field}"]`)).not.toBeNull();
      if (field !== 'notes') {
        expect(page.querySelector(`#${field}-error.field-error`)).not.toBeNull();
      }
    }
  });
});
