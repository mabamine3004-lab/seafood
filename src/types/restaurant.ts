export interface ImageAsset {
  imageUrl: string;
  imageAlt: string;
  width: number;
  height: number;
}

export interface SeoConfig {
  titleSuffix: string;
  description: string;
  ogImage: string;
}

export interface HeroConfig extends ImageAsset {
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
}

export interface AboutConfig extends ImageAsset {
  heading: string;
  storyTitle: string;
  storyBody: string;
  chefTitle: string;
  chefBody: string;
  sourcingTitle: string;
  sourcingBody: string;
}

export interface ReservationsConfig {
  heading: string;
  intro: string;
  timeSlots: string[];
  maxGuests: number;
}

export interface OpeningHourSpec {
  days: string;
  open: string;
  close: string;
  schemaSpec: string;
}

export interface VisitConfig {
  heading: string;
  address: {
    street: string;
    city: string;
    region: string;
    postalCode: string;
    country: string;
  };
  phoneDisplay: string;
  phoneHref: string;
  whatsappDigits: string;
  hours: OpeningHourSpec[];
  mapLabel: string;
  mapCoordinatesLabel: string;
}

export interface SocialLink {
  label: string;
  href: string;
}

export interface SiteConfig {
  restaurantName: string;
  tagline: string;
  siteUrl: string;
  seo: SeoConfig;
  cuisine: string;
  priceRange: string;
  hero: HeroConfig;
  about: AboutConfig;
  diningRoomImage: ImageAsset;
  reservations: ReservationsConfig;
  visit: VisitConfig;
  social: SocialLink[];
}

export type MenuTag = 'gluten-free' | 'spicy' | 'catch of the day';

export interface MenuItem {
  name: string;
  description: string;
  price: string;
  tags?: MenuTag[];
}

export interface MenuCategory {
  id: string;
  title: string;
  items: MenuItem[];
}

export interface CatchOfTheDay extends ImageAsset {
  name: string;
  description: string;
  price: string;
}

export interface MenuData {
  catchOfTheDay: CatchOfTheDay;
  categories: MenuCategory[];
}

export interface ReservationPayload {
  name: string;
  phone: string;
  email: string;
  date: string;
  time: string;
  guests: number;
  notes: string;
}

export type ReservationFormInput = Record<keyof ReservationPayload, string>;

export type ValidationErrors = Partial<Record<keyof ReservationFormInput, string>>;

export interface ReservationValidationResult {
  errors: ValidationErrors;
  payload: ReservationPayload | null;
}
