import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vitest/config';
import { renderPageHtml } from './src/render/page';
import { renderHeadSeo } from './src/render/seo';
import type { MenuData, SiteConfig } from './src/types/restaurant';

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as T;
}

function injectRestaurantSite(): Plugin {
  return {
    name: 'inject-restaurant-site',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const site = readJson<SiteConfig>('./src/data/site.json');
        const menu = readJson<MenuData>('./src/data/menu.json');

        return html
          .replace('<!--HEAD_SEO-->', () => renderHeadSeo(site, menu))
          .replace('<!--APP_HTML-->', () => renderPageHtml(site, menu));
      },
    },
  };
}

export default defineConfig({
  plugins: [injectRestaurantSite()],
  test: {
    environment: 'jsdom',
  },
});
