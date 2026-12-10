import { describe, expect, it } from 'vitest';
import menuJson from '../src/data/menu.json';
import siteJson from '../src/data/site.json';
import type { MenuData, MenuTag, SiteConfig } from '../src/types/restaurant';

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
