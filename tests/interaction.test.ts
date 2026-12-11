import { fireEvent } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initNav } from '../src/client/nav';
import { initReservationForm, formatLocalToday, validateReservation } from '../src/client/reservation';
import { initReveal } from '../src/client/reveal';
import menuJson from '../src/data/menu.json';
import siteJson from '../src/data/site.json';
import { renderPageHtml } from '../src/render/page';
import type {
  MenuData,
  ReservationFormInput,
  SiteConfig,
} from '../src/types/restaurant';

const site: SiteConfig = siteJson;
const menu = menuJson as MenuData;
const cleanupCallbacks: (() => void)[] = [];

function mockMatchMedia(matches: (query: string) => boolean) {
  const listeners = new Map<string, Set<(event: MediaQueryListEvent) => void>>();

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      get matches() {
        return matches(query);
      },
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((_type: string, listener: (event: MediaQueryListEvent) => void) => {
        if (!listeners.has(query)) {
          listeners.set(query, new Set());
        }
        listeners.get(query)?.add(listener);
      }),
      removeEventListener: vi.fn((_type: string, listener: (event: MediaQueryListEvent) => void) => {
        listeners.get(query)?.delete(listener);
      }),
      dispatchEvent: vi.fn(() => true),
    })),
  });

  return {
    notify(query: string) {
      const event = { matches: matches(query), media: query } as MediaQueryListEvent;
      for (const listener of listeners.get(query) ?? []) {
        listener(event);
      }
    },
  };
}

function setupNav(isDesktop = false, isReducedMotion = false) {
  mockMatchMedia((query) => {
    if (query === '(min-width: 48rem)') {
      return isDesktop;
    }
    if (query === '(prefers-reduced-motion: reduce)') {
      return isReducedMotion;
    }
    return false;
  });
  const cleanup = initNav();
  cleanupCallbacks.push(cleanup);
  return {
    header: document.querySelector<HTMLElement>('#site-header')!,
    toggle: document.querySelector<HTMLButtonElement>('#menu-toggle')!,
    navigation: document.querySelector<HTMLElement>('#mobile-nav')!,
  };
}

function setupReservation() {
  const hook = vi.fn(() => ({ accepted: true }));
  initReservationForm(document, hook, () => new Date(2026, 5, 15, 12));
  return {
    form: document.querySelector<HTMLFormElement>('#reservation-form')!,
    hook,
    status: document.querySelector<HTMLElement>('#reservation-status')!,
  };
}

function control(field: keyof ReservationFormInput) {
  return document.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    `#${field}`,
  )!;
}

function fillValidForm(notes = '') {
  const values: ReservationFormInput = {
    name: ' Ada Lovelace ',
    phone: '+44 1326 555014',
    email: ' ada@example.com ',
    date: '2026-06-15',
    time: '17:00',
    guests: '2',
    notes,
  };
  for (const [field, value] of Object.entries(values)) {
    control(field as keyof ReservationFormInput).value = value;
  }
}

function submitForm(form: HTMLFormElement): Event {
  const event = new Event('submit', { bubbles: true, cancelable: true });
  form.dispatchEvent(event);
  return event;
}

function validInput(overrides: Partial<ReservationFormInput> = {}): ReservationFormInput {
  return {
    name: 'Ada Lovelace',
    phone: '+44 1326 555014',
    email: 'ada@example.com',
    date: '2026-06-15',
    time: '17:00',
    guests: '2',
    notes: '',
    ...overrides,
  };
}

beforeEach(() => {
  document.body.innerHTML = renderPageHtml(site, menu);
  Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
  mockMatchMedia(() => false);
});

afterEach(() => {
  cleanupCallbacks.splice(0).forEach((cleanup) => cleanup());
  document.body.innerHTML = '';
  document.documentElement.classList.remove('reveal-ready');
  document.documentElement.style.removeProperty('--motion-drawer-duration');
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('navigation and reveal behavior', () => {
  it('opens and closes the mobile navigation with synchronous inert/aria-hidden state and animated exit', () => {
    vi.useFakeTimers();
    const { header, toggle, navigation } = setupNav();

    expect(toggle.tagName).toBe('BUTTON');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(navigation.hidden).toBe(true);
    expect(navigation.inert).toBe(true);
    expect(navigation.getAttribute('aria-hidden')).toBe('true');

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-label')).toBe('Close navigation menu');
    expect(navigation.hidden).toBe(false);
    expect(navigation.inert).toBe(false);
    expect(navigation.hasAttribute('aria-hidden')).toBe(false);
    expect(header.classList.contains('is-open')).toBe(true);

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-label')).toBe('Open navigation menu');
    expect(header.classList.contains('is-open')).toBe(false);
    expect(navigation.inert).toBe(true);
    expect(navigation.getAttribute('aria-hidden')).toBe('true');
    expect(navigation.classList.contains('is-closing')).toBe(true);
    expect(navigation.hidden).toBe(false);

    vi.advanceTimersByTime(260);
    expect(navigation.hidden).toBe(true);
    expect(navigation.classList.contains('is-closing')).toBe(false);
  });

  it('closes on Escape, restores focus before setting aria-hidden, and finishes hiding on animationend', () => {
    const { toggle, navigation } = setupNav();
    fireEvent.click(toggle);
    navigation.querySelector('a')?.focus();

    const callOrder: string[] = [];
    const originalFocus = toggle.focus.bind(toggle);
    vi.spyOn(toggle, 'focus').mockImplementation((options?: FocusOptions) => {
      callOrder.push('focus-toggle');
      originalFocus(options);
    });
    const originalSetAttr = navigation.setAttribute.bind(navigation);
    vi.spyOn(navigation, 'setAttribute').mockImplementation((name: string, value: string) => {
      if (name === 'aria-hidden' && value === 'true') {
        callOrder.push('aria-hidden-true');
      }
      originalSetAttr(name, value);
    });

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(callOrder).toEqual(['focus-toggle', 'aria-hidden-true']);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(navigation.inert).toBe(true);
    expect(navigation.getAttribute('aria-hidden')).toBe('true');
    expect(navigation.classList.contains('is-closing')).toBe(true);
    expect(document.activeElement).toBe(toggle);

    const event = new Event('animationend', { bubbles: true }) as AnimationEvent;
    Object.defineProperty(event, 'animationName', { value: 'drawer-out' });
    navigation.dispatchEvent(event);
    expect(navigation.hidden).toBe(true);
    expect(navigation.classList.contains('is-closing')).toBe(false);
  });

  it('derives the drawer close failsafe timeout from --motion-drawer-duration plus buffer', () => {
    vi.useFakeTimers();
    document.documentElement.style.setProperty('--motion-drawer-duration', '400ms');
    const { toggle, navigation } = setupNav();

    fireEvent.click(toggle);
    fireEvent.click(toggle);
    vi.advanceTimersByTime(260);
    expect(navigation.hidden).toBe(false);
    expect(navigation.classList.contains('is-closing')).toBe(true);

    vi.advanceTimersByTime(180);
    expect(navigation.hidden).toBe(true);
    expect(navigation.classList.contains('is-closing')).toBe(false);
  });

  it('closes after navigation link activation without returning focus to the toggle', () => {
    vi.useFakeTimers();
    const { toggle, navigation } = setupNav();
    const link = navigation.querySelector<HTMLAnchorElement>('a[href="#menu"]')!;
    link.addEventListener('click', (event) => event.preventDefault());
    fireEvent.click(toggle);
    link.focus();
    fireEvent.click(link);

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(navigation.inert).toBe(true);
    expect(navigation.getAttribute('aria-hidden')).toBe('true');
    expect(document.activeElement).not.toBe(toggle);

    vi.advanceTimersByTime(260);
    expect(navigation.hidden).toBe(true);
  });

  it('cancels a pending close timer when reopened mid-exit and hides synchronously under reduced motion', () => {
    vi.useFakeTimers();
    const { toggle, navigation } = setupNav();

    fireEvent.click(toggle);
    fireEvent.click(toggle);
    expect(navigation.classList.contains('is-closing')).toBe(true);

    // Reopen before exit finishes
    fireEvent.click(toggle);
    vi.advanceTimersByTime(300);
    expect(navigation.hidden).toBe(false);
    expect(navigation.inert).toBe(false);
    expect(navigation.hasAttribute('aria-hidden')).toBe(false);
    expect(navigation.classList.contains('is-open')).toBe(true);
    expect(navigation.classList.contains('is-closing')).toBe(false);

    // Reduced motion closes synchronously with zero exit class or timer
    cleanupCallbacks.splice(0).forEach((cleanup) => cleanup());
    const reduced = setupNav(false, true);
    fireEvent.click(reduced.toggle);
    fireEvent.click(reduced.toggle);
    expect(reduced.navigation.hidden).toBe(true);
    expect(reduced.navigation.inert).toBe(true);
    expect(reduced.navigation.classList.contains('is-closing')).toBe(false);
  });

  it('does not move focus to the toggle when a desktop navigation link is clicked', () => {
    const { toggle, navigation } = setupNav(true);
    const link = navigation.querySelector<HTMLAnchorElement>('a[href="#menu"]')!;
    link.addEventListener('click', (event) => event.preventDefault());
    link.focus();
    fireEvent.click(link);

    expect(navigation.hidden).toBe(false);
    expect(document.activeElement).toBe(link);
    expect(document.activeElement).not.toBe(toggle);
  });

  it('keeps the desktop navigation available and marks the header on scroll', () => {
    const { header, navigation } = setupNav(true);
    expect(navigation.hidden).toBe(false);

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 120 });
    fireEvent.scroll(window);
    expect(header.classList.contains('is-scrolled')).toBe(true);
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    fireEvent.scroll(window);
    expect(header.classList.contains('is-scrolled')).toBe(false);
  });

  it('immediately reveals all content when reduced motion is requested', () => {
    mockMatchMedia((query) => query === '(prefers-reduced-motion: reduce)');
    const reveals = [...document.querySelectorAll('.reveal')];
    initReveal();

    expect(reveals.length).toBeGreaterThan(0);
    expect(reveals.every((element) => element.classList.contains('is-revealed'))).toBe(true);
    expect(document.documentElement.classList.contains('reveal-ready')).toBe(false);
  });

  it('reveals all content when IntersectionObserver is unavailable', () => {
    Reflect.deleteProperty(window, 'IntersectionObserver');
    const reveals = [...document.querySelectorAll('.reveal')];
    cleanupCallbacks.push(initReveal());

    expect(reveals.every((element) => element.classList.contains('is-revealed'))).toBe(true);
  });

  it('assigns DOM-order stagger indices within groups, reveals once, and never re-hides on dynamic reduced-motion toggles', () => {
    let reduced = false;
    const media = mockMatchMedia((query) =>
      query === '(prefers-reduced-motion: reduce)' ? reduced : false,
    );

    let observerCallback: IntersectionObserverCallback = () => {};
    const unobserved: Element[] = [];
    const observed: Element[] = [];
    const originalObserver = window.IntersectionObserver;

    class MockRevealObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = '';
      readonly thresholds = [];
      constructor(cb: IntersectionObserverCallback) {
        observerCallback = cb;
      }
      observe(target: Element) {
        observed.push(target);
      }
      unobserve(target: Element) {
        unobserved.push(target);
      }
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    Object.defineProperty(window, 'IntersectionObserver', {
      configurable: true,
      writable: true,
      value: MockRevealObserver,
    });

    try {
      cleanupCallbacks.push(initReveal());

      expect(document.documentElement.classList.contains('reveal-ready')).toBe(true);
      expect(observed.length).toBe(document.querySelectorAll('.reveal').length);

      expect(
        document.querySelector<HTMLElement>('.catch-copy.reveal')?.style.getPropertyValue('--reveal-index'),
      ).toBe('0');
      expect(
        document.querySelector<HTMLElement>('.catch-image-frame.reveal')?.style.getPropertyValue('--reveal-index'),
      ).toBe('1');
      expect(
        document.querySelector<HTMLElement>('#menu-title.reveal')?.style.getPropertyValue('--reveal-index'),
      ).toBe('0');
      expect(
        document.querySelector<HTMLElement>('#menu .section-intro.reveal')?.style.getPropertyValue('--reveal-index'),
      ).toBe('1');

      const firstCategory = document.querySelector('.menu-category')!;
      expect(
        firstCategory.querySelector<HTMLElement>('h3.reveal')?.style.getPropertyValue('--reveal-index'),
      ).toBe('0');
      const dishIndices = [...firstCategory.querySelectorAll<HTMLElement>('.dish-list > li.reveal')].map(
        (el) => el.style.getPropertyValue('--reveal-index'),
      );
      expect(dishIndices[0]).toBe('1');
      for (const index of dishIndices) {
        expect(Number(index)).toBeLessThanOrEqual(5);
      }

      expect(
        document.querySelector<HTMLElement>('#about-title.reveal')?.style.getPropertyValue('--reveal-index'),
      ).toBe('0');
      expect(
        document.querySelector<HTMLElement>('.about-frame-coast.reveal')?.style.getPropertyValue('--reveal-index'),
      ).toBe('1');
      expect(
        document.querySelector<HTMLElement>('.about-frame-dining.reveal')?.style.getPropertyValue('--reveal-index'),
      ).toBe('2');
      const pillarIndices = [...document.querySelectorAll<HTMLElement>('.about-pillar.reveal')].map(
        (el) => el.style.getPropertyValue('--reveal-index'),
      );
      expect(pillarIndices).toEqual(['1', '2', '3']);

      expect(
        document.querySelector<HTMLElement>('.reservation-intro.reveal')?.style.getPropertyValue('--reveal-index'),
      ).toBe('0');
      expect(
        document.querySelector<HTMLElement>('#reservation-form.reveal')?.style.getPropertyValue('--reveal-index'),
      ).toBe('1');
      expect(
        document.querySelector<HTMLElement>('#visit-title.reveal')?.style.getPropertyValue('--reveal-index'),
      ).toBe('0');
      expect(
        document.querySelector<HTMLElement>('.visit-details.reveal')?.style.getPropertyValue('--reveal-index'),
      ).toBe('1');
      expect(
        document.querySelector<HTMLElement>('.map-placeholder.reveal')?.style.getPropertyValue('--reveal-index'),
      ).toBe('2');

      const catchCopy = document.querySelector<HTMLElement>('.catch-copy.reveal')!;
      observerCallback(
        [{ target: catchCopy, isIntersecting: true } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
      expect(catchCopy.classList.contains('is-revealed')).toBe(true);
      expect(unobserved).toContain(catchCopy);

      // Toggling reduced motion on reveals everything; toggling off never re-hides
      reduced = true;
      media.notify('(prefers-reduced-motion: reduce)');
      const reveals = [...document.querySelectorAll('.reveal')];
      expect(reveals.every((element) => element.classList.contains('is-revealed'))).toBe(true);
      expect(document.documentElement.classList.contains('reveal-ready')).toBe(false);

      reduced = false;
      media.notify('(prefers-reduced-motion: reduce)');
      expect(reveals.every((element) => element.classList.contains('is-revealed'))).toBe(true);
    } finally {
      Object.defineProperty(window, 'IntersectionObserver', {
        configurable: true,
        writable: true,
        value: originalObserver,
      });
    }
  });

  it('permanently reveals an unrevealed .reveal container when focus enters it so blur never re-hides it', () => {
    const unobserved: Element[] = [];
    const originalObserver = window.IntersectionObserver;

    class MockRevealObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = '';
      readonly thresholds = [];
      constructor(_cb: IntersectionObserverCallback) {}
      observe() {}
      unobserve(target: Element) {
        unobserved.push(target);
      }
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    Object.defineProperty(window, 'IntersectionObserver', {
      configurable: true,
      writable: true,
      value: MockRevealObserver,
    });

    try {
      cleanupCallbacks.push(initReveal());
      const formReveal = document.querySelector<HTMLElement>('#reservation-form.reveal')!;
      const nameInput = control('name');

      expect(formReveal.classList.contains('is-revealed')).toBe(false);
      fireEvent.focusIn(nameInput);
      expect(formReveal.classList.contains('is-revealed')).toBe(true);
      expect(unobserved).toContain(formReveal);

      fireEvent.focusOut(nameInput);
      expect(formReveal.classList.contains('is-revealed')).toBe(true);
    } finally {
      Object.defineProperty(window, 'IntersectionObserver', {
        configurable: true,
        writable: true,
        value: originalObserver,
      });
    }
  });
});

describe('reservation validation', () => {
  it('formats today from local calendar fields', () => {
    expect(formatLocalToday(new Date(2026, 0, 2, 23, 30))).toBe('2026-01-02');
  });

  it('requires every field except notes, including whitespace-only values', () => {
    const result = validateReservation(
      { name: ' ', phone: '', email: ' ', date: '', time: '', guests: ' ', notes: '' },
      site.reservations.timeSlots,
      '2026-06-15',
    );

    expect(result.payload).toBeNull();
    expect(Object.keys(result.errors)).toEqual(
      expect.arrayContaining(['name', 'phone', 'email', 'date', 'time', 'guests']),
    );
    expect(result.errors.notes).toBeUndefined();
  });

  it('accepts today and rejects yesterday using local ISO calendar dates', () => {
    expect(
      validateReservation(validInput(), site.reservations.timeSlots, '2026-06-15').payload,
    ).not.toBeNull();
    const past = validateReservation(
      validInput({ date: '2026-06-14' }),
      site.reservations.timeSlots,
      '2026-06-15',
    );
    expect(past.payload).toBeNull();
    expect(past.errors.date).toContain('today or a future date');
  });

  it('rejects impossible calendar dates and unoffered times', () => {
    const invalidDate = validateReservation(
      validInput({ date: '2026-02-31' }),
      site.reservations.timeSlots,
      '2026-01-01',
    );
    const invalidTime = validateReservation(
      validInput({ time: '22:00' }),
      site.reservations.timeSlots,
      '2026-06-15',
    );

    expect(invalidDate.errors.date).toContain('valid calendar date');
    expect(invalidTime.errors.time).toContain('times offered');
  });

  it('rejects email addresses with multiple @ characters', () => {
    const result = validateReservation(
      validInput({ email: 'a@b@c.com' }),
      site.reservations.timeSlots,
      '2026-06-15',
    );
    expect(result.payload).toBeNull();
    expect(result.errors.email).toContain('you@example.com');
  });

  it('validates against a custom maxGuests limit in validateReservation and initReservationForm', () => {
    const directResult = validateReservation(
      validInput({ guests: '9' }),
      site.reservations.timeSlots,
      '2026-06-15',
      8,
    );
    expect(directResult.payload).toBeNull();
    expect(directResult.errors.guests).toBe('Guests must be a whole number from 1 through 8.');

    control('guests').setAttribute('max', '8');
    const { form, hook } = setupReservation();
    fillValidForm();
    control('guests').value = '9';
    submitForm(form);

    expect(hook).not.toHaveBeenCalled();
    expect(document.querySelector('#guests-error')?.textContent).toContain(
      'Guests must be a whole number from 1 through 8.',
    );
  });

  it.each(['123', '1234567890123456', 'phone-number', '++441326555014']) (
    'rejects an invalid phone value: %s',
    (phone) => {
      const result = validateReservation(
        validInput({ phone }),
        site.reservations.timeSlots,
        '2026-06-15',
      );
      expect(result.payload).toBeNull();
      expect(result.errors.phone).toContain('7 to 15 digits');
    },
  );

  it.each(['0', '-1', '2.5', '13'])('rejects an invalid guest count: %s', (guests) => {
    const result = validateReservation(
      validInput({ guests }),
      site.reservations.timeSlots,
      '2026-06-15',
    );
    expect(result.payload).toBeNull();
    expect(result.errors.guests).toBe('Guests must be a whole number from 1 through 12.');
  });

  it('shows specific accessible errors and focuses the first invalid field', () => {
    const { form, hook, status } = setupReservation();
    const event = submitForm(form);

    expect(event.defaultPrevented).toBe(true);
    expect(hook).not.toHaveBeenCalled();
    expect(status.textContent).toBe('');
    for (const field of ['name', 'phone', 'email', 'date', 'time', 'guests'] as const) {
      expect(control(field).getAttribute('aria-invalid')).toBe('true');
      expect(control(field).getAttribute('aria-describedby')).toBe(`${field}-error`);
      expect(document.querySelector(`#${field}-error`)?.textContent).toContain('Error:');
      expect(document.querySelector<HTMLElement>(`#${field}-error`)?.hidden).toBe(false);
    }
    expect(document.activeElement).toBe(control('name'));
  });

  it.each([
    ['email', 'not-an-email', 'you@example.com'],
    ['phone', '123', '7 to 15 digits'],
    ['date', '2026-06-14', 'today or a future date'],
    ['guests', '2.5', 'whole number from 1 through 12'],
  ] as const)('retains input and exposes the %s error', (field, value, message) => {
    const { form, hook, status } = setupReservation();
    fillValidForm();
    control(field).value = value;
    submitForm(form);

    expect(control(field).value).toBe(value);
    expect(control(field).getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector(`#${field}-error`)?.textContent).toContain(message);
    expect(hook).not.toHaveBeenCalled();
    expect(status.textContent).toBe('');
  });

  it('clears a resolved field error on input without validating every keystroke', () => {
    const { form } = setupReservation();
    submitForm(form);
    const name = control('name');
    name.value = 'Ada';
    fireEvent.input(name);

    expect(name.getAttribute('aria-invalid')).toBe('false');
    expect(name.hasAttribute('aria-describedby')).toBe(false);
    expect(document.querySelector<HTMLElement>('#name-error')?.hidden).toBe(true);
    expect(control('email').getAttribute('aria-invalid')).toBe('true');
  });

  it('clears an existing status banner when a control fires change', () => {
    const { form, status } = setupReservation();
    fillValidForm();
    submitForm(form);
    expect(status.classList.contains('success-banner')).toBe(true);

    const timeSelect = control('time');
    timeSelect.value = site.reservations.timeSlots[1];
    fireEvent.change(timeSelect);

    expect(status.textContent).toBe('');
    expect(status.classList.contains('success-banner')).toBe(false);
  });

  it.each(['', ' Window seat, if available '])(
    'submits normalized details and shows a non-confirming success state with notes: %s',
    (notes) => {
      const { form, hook, status } = setupReservation();
      fillValidForm(notes);
      const event = submitForm(form);

      expect(event.defaultPrevented).toBe(true);
      expect(hook).toHaveBeenCalledWith({
        name: 'Ada Lovelace',
        phone: '+44 1326 555014',
        email: 'ada@example.com',
        date: '2026-06-15',
        time: '17:00',
        guests: 2,
        notes: notes.trim(),
      });
      expect(status.getAttribute('aria-live')).toBe('polite');
      expect(status.textContent).toContain('Ada Lovelace');
      expect(status.textContent).toContain('2026-06-15');
      expect(status.textContent).toContain('17:00');
      expect(status.textContent).toContain('2 guests');
      expect(status.textContent).toContain('not a confirmed booking');
      expect(status.classList.contains('success-banner')).toBe(true);
    },
  );

  it('shows an explicit error if the booking hook cannot accept the request', () => {
    const failingHook = vi.fn(() => ({ accepted: false }));
    initReservationForm(document, failingHook, () => new Date(2026, 5, 15));
    fillValidForm();
    const form = document.querySelector<HTMLFormElement>('#reservation-form')!;
    const status = document.querySelector<HTMLElement>('#reservation-status')!;
    submitForm(form);

    expect(status.textContent).toContain('could not prepare your reservation request');
    expect(status.classList.contains('error-banner')).toBe(true);
    expect(status.classList.contains('success-banner')).toBe(false);
    expect(failingHook).toHaveBeenCalledOnce();
  });

  it('shows an explicit error banner synchronously if the booking hook throws', () => {
    const throwingHook = vi.fn(() => {
      throw new Error('Booking service offline');
    });
    initReservationForm(document, throwingHook, () => new Date(2026, 5, 15));
    fillValidForm();
    const form = document.querySelector<HTMLFormElement>('#reservation-form')!;
    const status = document.querySelector<HTMLElement>('#reservation-status')!;
    submitForm(form);

    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toContain('could not prepare your reservation request');
    expect(status.classList.contains('error-banner')).toBe(true);
    expect(status.classList.contains('success-banner')).toBe(false);
    expect(throwingHook).toHaveBeenCalledOnce();
  });
});
