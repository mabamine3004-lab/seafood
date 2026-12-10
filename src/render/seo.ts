import type { MenuData, SiteConfig } from '../types/restaurant';
import { escapeHtml } from './escape';

const dayNames: Record<string, string> = {
  Mo: 'Monday',
  Tu: 'Tuesday',
  We: 'Wednesday',
  Th: 'Thursday',
  Fr: 'Friday',
  Sa: 'Saturday',
  Su: 'Sunday',
};

function serializeJsonLd(value: object): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function renderHeadSeo(site: SiteConfig, menu: MenuData): string {
  const baseUrl = site.siteUrl.replace(/\/$/, '');
  const canonicalUrl = `${baseUrl}/`;
  const title = `${site.restaurantName} | ${site.seo.titleSuffix}`;
  const menuSections = [
    {
      '@type': 'MenuSection',
      name: 'Catch of the day',
      hasMenuItem: {
        '@type': 'MenuItem',
        name: menu.catchOfTheDay.name,
        description: menu.catchOfTheDay.description,
      },
    },
    ...menu.categories.map((category) => ({
      '@type': 'MenuSection',
      name: category.title,
      hasMenuItem: category.items.map((item) => ({
        '@type': 'MenuItem',
        name: item.name,
        description: item.description,
      })),
    })),
  ];
  const restaurantSchema = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: site.restaurantName,
    url: canonicalUrl,
    image: [site.hero.imageUrl, site.diningRoomImage.imageUrl],
    telephone: site.visit.phoneHref.replace(/^tel:/, ''),
    servesCuisine: site.cuisine,
    priceRange: site.priceRange,
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.visit.address.street,
      addressLocality: site.visit.address.city,
      addressRegion: site.visit.address.region,
      postalCode: site.visit.address.postalCode,
      addressCountry: site.visit.address.country,
    },
    openingHours: site.visit.hours.map(
      (hour) => `${hour.schemaSpec} ${hour.open}-${hour.close}`,
    ),
    openingHoursSpecification: site.visit.hours.map((hour) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: hour.schemaSpec.split(',').map((day) => {
        const dayName = dayNames[day] ?? day;
        return `https://schema.org/${dayName}`;
      }),
      opens: hour.open,
      closes: hour.close,
    })),
    hasMenu: {
      '@type': 'Menu',
      '@id': `${canonicalUrl}#menu`,
      hasMenuSection: menuSections,
    },
  };

  return `
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(site.seo.description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(site.seo.description)}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(site.seo.ogImage)}" />
    <meta property="og:image:alt" content="${escapeHtml(site.hero.imageAlt)}" />
    <script type="application/ld+json">${serializeJsonLd(restaurantSchema)}</script>
  `;
}
