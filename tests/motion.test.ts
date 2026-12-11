import { fireEvent } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clampProgress,
  computeAboutParallaxOffset,
  initCoastalMotion,
  selectMotionDriver,
} from '../src/client/motion';
import menuJson from '../src/data/menu.json';
import siteJson from '../src/data/site.json';
import { renderPageHtml } from '../src/render/page';
import type { MenuData, SiteConfig } from '../src/types/restaurant';

const site: SiteConfig = siteJson;
const menu = menuJson as MenuData;

let cleanupMotion: (() => void) | null = null;
const originalCss = window.CSS;
const originalRaf = window.requestAnimationFrame;
const originalCancelRaf = window.cancelAnimationFrame;
const originalObserver = window.IntersectionObserver;

function mockReducedMotion(initialMatches = false) {
  let matches = initialMatches;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      get matches() {
        return query === '(prefers-reduced-motion: reduce)' ? matches : false;
      },
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((_type: string, listener: (event: MediaQueryListEvent) => void) => {
        if (query === '(prefers-reduced-motion: reduce)') {
          listeners.add(listener);
        }
      }),
      removeEventListener: vi.fn((_type: string, listener: (event: MediaQueryListEvent) => void) => {
        listeners.delete(listener);
      }),
      dispatchEvent: vi.fn(() => true),
    })),
  });

  return {
    setMatches(next: boolean) {
      matches = next;
      const event = { matches: next, media: '(prefers-reduced-motion: reduce)' } as MediaQueryListEvent;
      for (const listener of listeners) {
        listener(event);
      }
    },
  };
}

function mockCssSupports(supported: boolean | ((prop: string, val?: string) => boolean)) {
  Object.defineProperty(window, 'CSS', {
    configurable: true,
    writable: true,
    value: {
      supports:
        typeof supported === 'function' ? supported : vi.fn(() => supported),
    },
  });
}

beforeEach(() => {
  document.body.innerHTML = renderPageHtml(site, menu);
  Object.defineProperty(document, 'hidden', { configurable: true, writable: true, value: false });
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1280 });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 800 });
  Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: 0 });
  mockReducedMotion(false);
});

afterEach(() => {
  cleanupMotion?.();
  cleanupMotion = null;
  document.body.innerHTML = '';
  delete document.documentElement.dataset.parallaxDriver;
  Object.defineProperty(window, 'CSS', { configurable: true, writable: true, value: originalCss });
  Object.defineProperty(window, 'requestAnimationFrame', {
    configurable: true,
    writable: true,
    value: originalRaf,
  });
  Object.defineProperty(window, 'cancelAnimationFrame', {
    configurable: true,
    writable: true,
    value: originalCancelRaf,
  });
  Object.defineProperty(window, 'IntersectionObserver', {
    configurable: true,
    writable: true,
    value: originalObserver,
  });
  vi.restoreAllMocks();
});

describe('coastal motion driver selection and About depth', () => {
  it('selects static when reduced motion is active, css-timeline when supported, raf fallback, and static when unavailable', () => {
    mockCssSupports(true);
    expect(selectMotionDriver(window, true)).toBe('static');
    expect(selectMotionDriver(window, false)).toBe('css-timeline');

    mockCssSupports((prop) => prop !== 'animation-range');
    expect(selectMotionDriver(window, false)).toBe('raf');

    Reflect.deleteProperty(window, 'requestAnimationFrame');
    expect(selectMotionDriver(window, false)).toBe('static');
  });

  it('attaches zero scroll or rAF listeners when css-timeline driver is active and omits deprecated storyDriver', () => {
    mockCssSupports(true);
    const rafSpy = vi.fn(() => 1);
    const addListenerSpy = vi.spyOn(window, 'addEventListener');
    Object.defineProperty(window, 'requestAnimationFrame', { configurable: true, value: rafSpy });

    cleanupMotion = initCoastalMotion();
    expect(document.documentElement.dataset.parallaxDriver).toBe('css-timeline');
    expect(document.documentElement.dataset.storyDriver).toBeUndefined();
    expect(rafSpy).not.toHaveBeenCalled();
    expect(addListenerSpy.mock.calls.filter(([type]) => type === 'scroll')).toHaveLength(0);
  });

  it('clamps progress values and computes symmetrical About depth offsets', () => {
    expect(clampProgress(-0.5)).toBe(0);
    expect(clampProgress(0.4)).toBe(0.4);
    expect(clampProgress(1.8)).toBe(1);
    expect(clampProgress(Number.NaN)).toBe(0);

    expect(computeAboutParallaxOffset(-1, 16)).toBe(-16);
    expect(computeAboutParallaxOffset(0.5, 16)).toBe(0);
    expect(computeAboutParallaxOffset(2, 22)).toBe(22);
  });

  it('pauses rAF fallback when About is off-screen or document.hidden and syncs once on re-entry', () => {
    mockCssSupports(false);

    let observerCallback: IntersectionObserverCallback = () => {};
    const observed = new Set<Element>();
    class MockObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = '';
      readonly thresholds = [];
      constructor(cb: IntersectionObserverCallback) {
        observerCallback = cb;
      }
      observe(target: Element) {
        observed.add(target);
      }
      unobserve() {}
      disconnect() {
        observed.clear();
      }
      takeRecords() {
        return [];
      }
    }
    Object.defineProperty(window, 'IntersectionObserver', {
      configurable: true,
      writable: true,
      value: MockObserver,
    });

    const queue: FrameRequestCallback[] = [];
    const rafSpy = vi.fn((cb: FrameRequestCallback) => {
      queue.push(cb);
      return queue.length;
    });
    const cancelSpy = vi.fn();
    Object.defineProperty(window, 'requestAnimationFrame', { configurable: true, value: rafSpy });
    Object.defineProperty(window, 'cancelAnimationFrame', { configurable: true, value: cancelSpy });

    const aboutSection = document.querySelector('#about')!;
    const coastFrame = document.querySelector('.about-frame-coast')!;
    const diningFrame = document.querySelector('.about-frame-dining')!;
    vi.spyOn(coastFrame, 'getBoundingClientRect').mockReturnValue({
      top: 0,
      height: 400,
      left: 0,
      right: 400,
      bottom: 400,
      width: 400,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    vi.spyOn(diningFrame, 'getBoundingClientRect').mockReturnValue({
      top: 400,
      height: 400,
      left: 420,
      right: 820,
      bottom: 800,
      width: 400,
      x: 420,
      y: 400,
      toJSON: () => ({}),
    });

    cleanupMotion = initCoastalMotion();
    expect(document.documentElement.dataset.parallaxDriver).toBe('raf');
    expect(observed.has(aboutSection)).toBe(true);
    expect(rafSpy).not.toHaveBeenCalled();

    // About enters viewport -> schedules 1 sync frame
    observerCallback(
      [{ target: aboutSection, isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(rafSpy).toHaveBeenCalledTimes(1);
    queue.shift()?.(16);
    expect(document.querySelector<HTMLElement>('.about-coast')?.style.transform).toContain('translate3d(');
    expect(document.querySelector<HTMLElement>('.about-dining')?.style.transform).toContain('translate3d(');

    // No recursive idle loop after frame runs
    expect(rafSpy).toHaveBeenCalledTimes(1);

    // Off-screen -> scroll triggers zero rAF calls
    observerCallback(
      [{ target: aboutSection, isIntersecting: false } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    fireEvent.scroll(window);
    expect(rafSpy).toHaveBeenCalledTimes(1);

    // Re-enter About -> 1 sync frame; document.hidden = true cancels & blocks scheduling
    observerCallback(
      [{ target: aboutSection, isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(rafSpy).toHaveBeenCalledTimes(2);
    Object.defineProperty(document, 'hidden', { configurable: true, writable: true, value: true });
    fireEvent(document, new Event('visibilitychange'));
    expect(cancelSpy).toHaveBeenCalled();
    fireEvent.scroll(window);
    expect(rafSpy).toHaveBeenCalledTimes(2);

    // Unhide -> 1 sync frame from current scroll position
    Object.defineProperty(document, 'hidden', { configurable: true, writable: true, value: false });
    fireEvent(document, new Event('visibilitychange'));
    expect(rafSpy).toHaveBeenCalledTimes(3);
  });

  it('switches cleanly to static on live prefers-reduced-motion change and clears inline transforms', () => {
    const media = mockReducedMotion(false);
    mockCssSupports(false);
    const queue: FrameRequestCallback[] = [];
    Object.defineProperty(window, 'requestAnimationFrame', {
      configurable: true,
      value: vi.fn((cb: FrameRequestCallback) => {
        queue.push(cb);
        return queue.length;
      }),
    });
    Object.defineProperty(window, 'cancelAnimationFrame', {
      configurable: true,
      value: vi.fn(),
    });
    Reflect.deleteProperty(window, 'IntersectionObserver');

    cleanupMotion = initCoastalMotion();
    expect(document.documentElement.dataset.parallaxDriver).toBe('raf');
    queue.shift()?.(16);
    expect(document.querySelector<HTMLElement>('.about-coast')?.style.transform).not.toBe('');

    media.setMatches(true);
    expect(document.documentElement.dataset.parallaxDriver).toBe('static');
    expect(document.querySelector<HTMLElement>('.about-coast')?.style.transform).toBe('');
    expect(document.querySelector<HTMLElement>('.about-dining')?.style.transform).toBe('');

    media.setMatches(false);
    expect(document.documentElement.dataset.parallaxDriver).toBe('raf');
  });

  it('permanently settles the hero entrance on focusin, animationend, pre-existing focus, and reduced motion without replaying on blur', () => {
    mockCssSupports(true);
    cleanupMotion = initCoastalMotion();
    const hero = document.querySelector<HTMLElement>('#home')!;
    const cta = hero.querySelector<HTMLAnchorElement>('.hero-actions a')!;

    const settledEvents = vi.fn();
    hero.addEventListener('coastal:hero-settled', settledEvents);
    expect(hero.classList.contains('is-hero-settled')).toBe(false);
    fireEvent.focusIn(cta);
    expect(hero.classList.contains('is-hero-settled')).toBe(true);
    expect(settledEvents).toHaveBeenCalledTimes(1);
    fireEvent.focusOut(cta);
    expect(hero.classList.contains('is-hero-settled')).toBe(true);

    cleanupMotion();
    cleanupMotion = null;
    hero.classList.remove('is-hero-settled');
    cleanupMotion = initCoastalMotion();
    const heroActions = hero.querySelector<HTMLElement>('.hero-actions')!;

    const unrelatedAnimation = new Event('animationend', { bubbles: true }) as AnimationEvent;
    Object.defineProperty(unrelatedAnimation, 'animationName', { value: 'other-anim' });
    heroActions.dispatchEvent(unrelatedAnimation);
    expect(hero.classList.contains('is-hero-settled')).toBe(false);

    const heroEnterEnd = new Event('animationend', { bubbles: true }) as AnimationEvent;
    Object.defineProperty(heroEnterEnd, 'animationName', { value: 'hero-enter' });
    heroActions.dispatchEvent(heroEnterEnd);
    expect(hero.classList.contains('is-hero-settled')).toBe(true);

    cleanupMotion();
    cleanupMotion = null;
    hero.classList.remove('is-hero-settled');
    const heading = hero.querySelector<HTMLElement>('#main-content')!;
    heading.focus();
    cleanupMotion = initCoastalMotion();
    expect(hero.classList.contains('is-hero-settled')).toBe(true);
    heading.blur();
    expect(hero.classList.contains('is-hero-settled')).toBe(true);

    cleanupMotion();
    cleanupMotion = null;
    hero.classList.remove('is-hero-settled');
    const media = mockReducedMotion(true);
    cleanupMotion = initCoastalMotion();
    expect(hero.classList.contains('is-hero-settled')).toBe(true);
    media.setMatches(false);
    expect(hero.classList.contains('is-hero-settled')).toBe(true);
  });

  it('caches computed motion config in rAF fallback and refreshes on resize instead of per scroll frame', () => {
    mockCssSupports(false);
    Reflect.deleteProperty(window, 'IntersectionObserver');
    const queue: FrameRequestCallback[] = [];
    Object.defineProperty(window, 'requestAnimationFrame', {
      configurable: true,
      value: vi.fn((cb: FrameRequestCallback) => {
        queue.push(cb);
        return queue.length;
      }),
    });
    Object.defineProperty(window, 'cancelAnimationFrame', {
      configurable: true,
      value: vi.fn(),
    });

    const computedStyleSpy = vi.spyOn(window, 'getComputedStyle');
    cleanupMotion = initCoastalMotion();
    expect(computedStyleSpy).toHaveBeenCalledTimes(1);

    queue.shift()?.(16);
    fireEvent.scroll(window);
    queue.shift()?.(32);
    fireEvent.scroll(window);
    queue.shift()?.(48);
    expect(computedStyleSpy).toHaveBeenCalledTimes(1);

    fireEvent.resize(window);
    expect(computedStyleSpy).toHaveBeenCalledTimes(2);
    queue.shift()?.(64);
    expect(computedStyleSpy).toHaveBeenCalledTimes(2);
  });
});
