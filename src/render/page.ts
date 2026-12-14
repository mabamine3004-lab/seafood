import type {
  ImageAsset,
  MenuData,
  MenuItem,
  MenuTag,
  OpeningHourSpec,
  SiteConfig,
} from '../types/restaurant';
import { escapeHtml } from './escape';

const navigationItems = [
  { href: '#home', label: 'Home' },
  { href: '#menu', label: 'Menu' },
  { href: '#about', label: 'About' },
  { href: '#reservations', label: 'Reservations' },
  { href: '#visit', label: 'Visit us' },
];

const tagLabels: Record<MenuTag, string> = {
  'gluten-free': 'Gluten-free',
  spicy: 'Spicy',
  'catch of the day': 'Catch of the day',
};

function imageUrlAtWidth(imageUrl: string, width: number): string {
  const url = new URL(imageUrl);
  url.searchParams.set('w', String(width));
  return url.toString();
}

function renderImage(
  image: ImageAsset,
  className: string,
  sizes: string,
  isHero = false,
): string {
  const widths = isHero ? [480, 800, 1280, 1600] : [480, 800, 1200];
  const srcset = widths
    .map((width) => `${imageUrlAtWidth(image.imageUrl, width)} ${width}w`)
    .join(', ');
  const loadingAttributes = isHero
    ? 'fetchpriority="high" decoding="async"'
    : 'loading="lazy" decoding="async"';

  return `<img class="${className}" src="${escapeHtml(imageUrlAtWidth(image.imageUrl, image.width))}" srcset="${escapeHtml(srcset)}" sizes="${sizes}" width="${image.width}" height="${image.height}" style="--image-ratio: ${image.width} / ${image.height}" alt="${escapeHtml(image.imageAlt)}" ${loadingAttributes} />`;
}

function renderNavigationLinks(): string {
  return navigationItems
    .map(
      (item, index) =>
        `<li><a href="${item.href}"${index === 0 ? ' aria-current="page"' : ''}>${item.label}</a></li>`,
    )
    .join('');
}

function renderMenuItem(item: MenuItem): string {
  const tags = item.tags?.length
    ? `<p class="dish-tags">${item.tags.map((tag) => escapeHtml(tagLabels[tag] ?? tag)).join(' · ')}</p>`
    : '';

  return `<li class="reveal">
    <div class="dish-line">
      <p class="dish-name">${escapeHtml(item.name)}</p>
      <span class="dish-price">${escapeHtml(item.price)}</span>
    </div>
    <p class="dish-description">${escapeHtml(item.description)}</p>
    ${tags}
  </li>`;
}

function renderHours(hours: OpeningHourSpec[], footer = false): string {
  if (footer) {
    return `<ul class="footer-list" role="list">${hours
      .map(
        (hour) =>
          `<li>${escapeHtml(hour.days)}: ${escapeHtml(hour.open)}–${escapeHtml(hour.close)}</li>`,
      )
      .join('')}</ul>`;
  }

  return `<dl class="hours-list">${hours
    .map(
      (hour) => `<div class="hours-row"><dt>${escapeHtml(hour.days)}</dt><dd>${escapeHtml(hour.open)}–${escapeHtml(hour.close)}</dd></div>`,
    )
    .join('')}</dl>`;
}

function renderAddress(site: SiteConfig): string {
  const { address } = site.visit;
  return `${escapeHtml(address.street)}<br />${escapeHtml(address.city)}, ${escapeHtml(address.region)} ${escapeHtml(address.postalCode)}`;
}

function renderReservationForm(site: SiteConfig): string {
  const { reservations } = site;
  const timeOptions = reservations.timeSlots
    .map((time) => `<option value="${escapeHtml(time)}">${escapeHtml(time)}</option>`)
    .join('');

  return `<form id="reservation-form" class="reservation-form reveal" method="post" novalidate aria-labelledby="reservations-title">
    <p class="form-note">All fields are required except notes.</p>
    <div class="form-grid">
      <div class="field">
        <label for="name">Name</label>
        <div class="field-control">
          <input id="name" name="name" type="text" autocomplete="name" required aria-invalid="false" data-error="name-error" />
        </div>
        <p id="name-error" class="field-error" hidden></p>
      </div>
      <div class="field">
        <label for="phone">Phone</label>
        <div class="field-control">
          <input id="phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required aria-invalid="false" data-error="phone-error" />
        </div>
        <p id="phone-error" class="field-error" hidden></p>
      </div>
      <div class="field field-full">
        <label for="email">Email</label>
        <div class="field-control">
          <input id="email" name="email" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" required aria-invalid="false" data-error="email-error" />
        </div>
        <p id="email-error" class="field-error" hidden></p>
      </div>
      <div class="field">
        <label for="date">Date</label>
        <div class="field-control">
          <input id="date" name="date" type="date" required aria-invalid="false" data-error="date-error" />
        </div>
        <p id="date-error" class="field-error" hidden></p>
      </div>
      <div class="field">
        <label for="time">Time</label>
        <div class="field-control">
          <select id="time" name="time" required aria-invalid="false" data-error="time-error">
            <option value="">Select a time</option>
            ${timeOptions}
          </select>
        </div>
        <p id="time-error" class="field-error" hidden></p>
      </div>
      <div class="field">
        <label for="guests">Guests</label>
        <div class="field-control">
          <input id="guests" name="guests" type="number" min="1" max="${reservations.maxGuests}" step="1" inputmode="numeric" required aria-invalid="false" data-error="guests-error" />
        </div>
        <p id="guests-error" class="field-error" hidden></p>
      </div>
      <div class="field field-full">
        <label for="notes">Notes (optional)</label>
        <div class="field-control">
          <textarea id="notes" name="notes" rows="4" placeholder="Allergies, accessibility needs or a special occasion"></textarea>
        </div>
      </div>
    </div>
    <div class="form-actions">
      <button class="button button-primary" type="submit">Request reservation</button>
    </div>
    <div id="reservation-status" role="status" aria-live="polite" aria-atomic="true"></div>
  </form>`;
}

export function renderPageHtml(site: SiteConfig, menu: MenuData): string {
  const restaurantName = escapeHtml(site.restaurantName);
  const whatsappUrl = `https://wa.me/${site.visit.whatsappDigits.replace(/\D/g, '')}`;

  return `
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <header id="site-header" class="site-header">
      <div class="container header-inner">
        <a class="brand" href="#home">${restaurantName}</a>
        <nav class="primary-nav" aria-label="Primary">
          <button id="menu-toggle" class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-nav" aria-label="Open navigation menu">
            <span class="menu-icon" aria-hidden="true"></span>
            <span>Menu</span>
          </button>
          <ul id="mobile-nav" class="nav-links" role="list" hidden>${renderNavigationLinks()}</ul>
        </nav>
      </div>
    </header>
    <div class="coastal-canvas-stage" aria-hidden="true">
      <canvas class="coastal-canvas" aria-hidden="true"></canvas>
    </div>
    <main>
      <div class="coastal-story-band">
        <section id="home" class="hero" aria-labelledby="main-content">
          ${renderImage(site.hero, 'hero-image', '100vw', true)}
          <div class="container hero-content">
            <h1 id="main-content" tabindex="-1">${restaurantName}</h1>
            <p class="hero-tagline">${escapeHtml(site.tagline)}</p>
            <div class="hero-actions">
              <a class="button button-primary" href="#reservations">${escapeHtml(site.hero.primaryCtaLabel)}</a>
              <a class="button button-secondary" href="#menu">${escapeHtml(site.hero.secondaryCtaLabel)}</a>
            </div>
          </div>
        </section>
        <section id="catch" class="catch-section" aria-labelledby="catch-title">
          <div class="container catch-grid" data-reveal-group>
            <div class="catch-copy reveal">
              <h2 id="catch-title">${escapeHtml(menu.catchOfTheDay.name)}</h2>
              <p class="catch-tag">Catch of the day</p>
              <p class="catch-description">${escapeHtml(menu.catchOfTheDay.description)}</p>
              <p class="catch-price">${escapeHtml(menu.catchOfTheDay.price)}</p>
            </div>
            <div class="catch-stage reveal">
              <picture class="catch-fallback-picture">
                <source srcset="/images/plated-catch-fallback.avif" type="image/avif" />
                <img class="catch-fallback-image" src="/images/plated-catch-fallback.webp" width="1200" height="900" style="--image-ratio: 1200 / 900" alt="${escapeHtml(menu.catchOfTheDay.imageAlt)}" loading="lazy" decoding="async" />
              </picture>
              <span class="catch-shimmer" aria-hidden="true"></span>
            </div>
          </div>
        </section>
      </div>
      <section id="menu" class="section" aria-labelledby="menu-title">
        <div class="container">
          <div class="menu-header" data-reveal-group>
            <h2 id="menu-title" class="section-heading reveal">Menu</h2>
            <p class="section-intro reveal">Our menu follows the morning boats. Ask the team about today’s landing and any dietary needs.</p>
          </div>
          <div class="menu-grid">
            ${menu.categories
              .map(
                (category) => `<div class="menu-category" data-reveal-group>
                  <h3 class="reveal">${escapeHtml(category.title)}</h3>
                  <ul class="dish-list" role="list">${category.items.map(renderMenuItem).join('')}</ul>
                </div>`,
              )
              .join('')}
          </div>
        </div>
      </section>
      <section id="about" class="section about-section" aria-labelledby="about-title">
        <div class="container" data-reveal-group>
          <h2 id="about-title" class="section-heading reveal">${escapeHtml(site.about.heading)}</h2>
          <div class="about-layout">
            <div class="about-visuals">
              <div class="about-frame about-frame-coast reveal" style="--frame-ratio: ${site.about.width} / ${site.about.height}">
                ${renderImage(site.about, 'about-coast', '(min-width: 1200px) 25vw, (min-width: 768px) 50vw, 100vw')}
              </div>
              <div class="about-frame about-frame-dining reveal" style="--frame-ratio: ${site.diningRoomImage.width} / ${site.diningRoomImage.height}">
                ${renderImage(site.diningRoomImage, 'about-dining', '(min-width: 1200px) 25vw, (min-width: 768px) 50vw, 100vw')}
              </div>
            </div>
            <div class="about-copy" data-reveal-group data-reveal-offset="1">
              <article class="about-pillar reveal">
                <h3>${escapeHtml(site.about.storyTitle)}</h3>
                <p>${escapeHtml(site.about.storyBody)}</p>
              </article>
              <article class="about-pillar reveal">
                <h3>${escapeHtml(site.about.chefTitle)}</h3>
                <p>${escapeHtml(site.about.chefBody)}</p>
              </article>
              <article class="about-pillar reveal">
                <h3>${escapeHtml(site.about.sourcingTitle)}</h3>
                <p>${escapeHtml(site.about.sourcingBody)}</p>
              </article>
            </div>
          </div>
        </div>
      </section>
      <section id="reservations" class="section reservations-section" aria-labelledby="reservations-title">
        <div class="container reservation-layout" data-reveal-group>
          <div class="reservation-intro reveal">
            <h2 id="reservations-title" class="section-heading">${escapeHtml(site.reservations.heading)}</h2>
            <p>${escapeHtml(site.reservations.intro)}</p>
          </div>
          ${renderReservationForm(site)}
        </div>
      </section>
      <section id="visit" class="section coastal-finale-band visit-section" aria-labelledby="visit-title">
        <div class="container" data-reveal-group>
          <h2 id="visit-title" class="section-heading reveal">${escapeHtml(site.visit.heading)}</h2>
          <div class="visit-layout">
            <div class="visit-details finale-surface reveal">
              <div class="visit-block">
                <h3>Our address</h3>
                <address>${renderAddress(site)}</address>
              </div>
              <div class="visit-block">
                <h3>Opening hours</h3>
                ${renderHours(site.visit.hours)}
              </div>
              <div class="visit-block">
                <h3>Talk to us</h3>
                <div class="contact-links">
                  <a href="${escapeHtml(site.visit.phoneHref)}">${escapeHtml(site.visit.phoneDisplay)}</a>
                  <a href="${escapeHtml(whatsappUrl)}">WhatsApp us</a>
                </div>
              </div>
            </div>
            <div class="map-placeholder reveal" role="region" aria-label="${escapeHtml(site.visit.mapLabel)}">
              <svg viewBox="0 0 640 360" aria-hidden="true" focusable="false">
                <path d="M0 238 C92 198 130 270 218 224 C302 180 350 230 420 184 C492 136 552 174 640 112 L640 360 L0 360 Z" fill="currentColor" opacity="0.16" />
                <path d="M0 238 C92 198 130 270 218 224 C302 180 350 230 420 184 C492 136 552 174 640 112" fill="none" stroke="currentColor" stroke-width="3" />
                <path d="M72 78 C168 120 224 62 314 106 C402 148 470 84 574 54" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="8 10" opacity="0.7" />
                <circle cx="420" cy="184" r="12" fill="currentColor" />
                <circle cx="420" cy="184" r="26" fill="none" stroke="currentColor" stroke-width="2" opacity="0.5" />
              </svg>
              <div class="map-caption">
                <p class="map-title">${escapeHtml(site.visit.mapLabel)}</p>
                <p class="map-coordinates">${escapeHtml(site.visit.mapCoordinatesLabel)}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
    <footer class="site-footer coastal-finale-band">
      <div class="container">
        <div class="footer-grid finale-surface">
          <div>
            <p class="footer-brand">${restaurantName}</p>
            <address class="footer-address">${renderAddress(site)}</address>
          </div>
          <div>
            <p class="footer-heading">Opening hours</p>
            ${renderHours(site.visit.hours, true)}
          </div>
          <div>
            <p class="footer-heading">Follow the coast</p>
            <nav aria-label="Social">
              <ul class="footer-list" role="list">
                ${site.social
                  .map(
                    (social) =>
                      `<li><a href="${escapeHtml(social.href)}">${escapeHtml(social.label)}</a></li>`,
                  )
                  .join('')}
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  `;
}
