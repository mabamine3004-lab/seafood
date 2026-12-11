import { fireEvent } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clampProgress,
  computeAboutParallaxOffset,
  computeFishState,
  computeHeroParallaxOffsets,
  computeWaveState,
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
  delete document.documentElement.dataset.storyDriver;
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

describe('coastal motion driver selection and math', () => {
  it('selects static when reduced motion is active, css-timeline when fully supported, raf fallback, and static when unavailable', () => {
    mockCssSupports(true);
    expect(selectMotionDriver(window, true)).toBe('static');
    expect(selectMotionDriver(window, false)).toBe('css-timeline');

    // Partial CSS support (missing timeline-scope) falls back to rAF
    mockCssSupports((prop) => prop !== 'timeline-scope');
    expect(selectMotionDriver(window, false)).toBe('raf');

    // Neither CSS timelines nor rAF falls back to static without throwing
    Reflect.deleteProperty(window, 'requestAnimationFrame');
    expect(selectMotionDriver(window, false)).toBe('static');
  });

  it('attaches zero scroll or rAF listeners when css-timeline driver is active', () => {
    mockCssSupports(true);
    const rafSpy = vi.fn(() => 1);
    const addListenerSpy = vi.spyOn(window, 'addEventListener');
    Object.defineProperty(window, 'requestAnimationFrame', { configurable: true, value: rafSpy });

    cleanupMotion = initCoastalMotion();
    expect(document.documentElement.dataset.storyDriver).toBe('css-timeline');
    expect(document.documentElement.dataset.parallaxDriver).toBe('css-timeline');
    expect(rafSpy).not.toHaveBeenCalled();
    expect(addListenerSpy.mock.calls.filter(([type]) => type === 'scroll')).toHaveLength(0);
  });

  it('computes three distinct clamped hero parallax displacements and clamped About depth', () => {
    expect(clampProgress(-0.5)).toBe(0);
    expect(clampProgress(1.8)).toBe(1);

    const start = computeHeroParallaxOffsets(-0.2);
    const mid = computeHeroParallaxOffsets(0.5);
    const end = computeHeroParallaxOffsets(1);
    const over = computeHeroParallaxOffsets(2.4);

    expect(start).toEqual({ seaY: 0, waveY: 0, copyY: 0 });
    expect(mid).toEqual({ seaY: 24, waveY: 8, copyY: -12 });
    expect(new Set([mid.seaY, mid.waveY, mid.copyY]).size).toBe(3);
    expect(end).toEqual({ seaY: 48, waveY: 16, copyY: -24 });
    expect(over).toEqual(end);

    expect(computeAboutParallaxOffset(-1, 16)).toBe(-16);
    expect(computeAboutParallaxOffset(0.5, 16)).toBe(0);
    expect(computeAboutParallaxOffset(2, 22)).toBe(22);
  });

  it('computes sea-to-plate fish endpoints, reverse scroll determinism, and compact vs wide routes', () => {
    const desktopStart = computeFishState(0, 1280, 800);
    const desktopMid = computeFishState(0.5, 1280, 800);
    const desktopPlate = computeFishState(1, 1280, 800);
    const desktopOver = computeFishState(1.6, 1280, 800);

    expect(desktopStart.route).toBe('desktop');
    expect(desktopStart.y).toBeCloseTo(-816, 1);
    expect(desktopMid).toEqual(computeFishState(0.5, 1280, 800));
    expect(desktopPlate).toEqual({ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, route: 'desktop' });
    expect(desktopOver).toEqual(desktopPlate);

    const tabletStart = computeFishState(0, 768, 1024);
    expect(tabletStart.route).toBe('tablet');
    expect(tabletStart.x).toBe(0);

    const phone375Start = computeFishState(0, 375, 812);
    const phone390Mid = computeFishState(0.36, 390, 844);
    const phone390Seam = computeFishState(0.5, 390, 844);
    const phone390Plate = computeFishState(1, 390, 844);

    expect(phone375Start.route).toBe('compact');
    expect(phone375Start.scale).toBe(0.9);
    expect(phone390Mid.opacity).toBe(0);
    expect(phone390Seam.opacity).toBe(1);
    expect(phone390Plate).toEqual({
      x: 0,
      y: 0,
      rotate: 0,
      scale: 0.9,
      opacity: 1,
      route: 'compact',
    });
  });

  it('computes finite wave leap state that swells mid-leap and settles outside the segment', () => {
    const resting = computeWaveState(0);
    const peak = computeWaveState(0.24);
    const settled = computeWaveState(0.45);
    const faded = computeWaveState(0.8);

    expect(resting).toEqual({ y: 0, scaleY: 1, opacity: 0.42 });
    expect(peak.y).toBeCloseTo(-8, 6);
    expect(peak.scaleY).toBeCloseTo(1.06, 6);
    expect(peak.opacity).toBeCloseTo(0.82, 6);
    expect(settled).toEqual(resting);
    expect(faded.opacity).toBe(0);
  });

  it('pauses rAF fallback when off-screen or document.hidden and syncs once on re-entry', () => {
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

    const home = document.querySelector('#home')!;
    const catchSection = document.querySelector('#catch')!;
    const aboutSection = document.querySelector('#about')!;
    vi.spyOn(home, 'getBoundingClientRect').mockReturnValue({
      top: -400,
      height: 800,
      left: 0,
      right: 1280,
      bottom: 400,
      width: 1280,
      x: 0,
      y: -400,
      toJSON: () => ({}),
    });
    vi.spyOn(catchSection, 'getBoundingClientRect').mockReturnValue({
      top: 400,
      height: 800,
      left: 0,
      right: 1280,
      bottom: 1200,
      width: 1280,
      x: 0,
      y: 400,
      toJSON: () => ({}),
    });

    cleanupMotion = initCoastalMotion();
    expect(document.documentElement.dataset.storyDriver).toBe('raf');
    expect(rafSpy).not.toHaveBeenCalled();

    // Story enters viewport -> schedules 1 sync frame
    observerCallback?.(
      [
        { target: home, isIntersecting: true } as IntersectionObserverEntry,
        { target: catchSection, isIntersecting: true } as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );
    expect(rafSpy).toHaveBeenCalledTimes(1);
    queue.shift()?.(16);
    expect(document.querySelector<HTMLElement>('.hero-image')?.style.transform).toContain('24.00px');
    expect(document.querySelector<HTMLElement>('.story-fish')?.style.transform).not.toBe('');

    // No recursive idle loop after frame runs
    expect(rafSpy).toHaveBeenCalledTimes(1);

    // Off-screen -> scroll triggers zero rAF calls
    observerCallback?.(
      [
        { target: home, isIntersecting: false } as IntersectionObserverEntry,
        { target: catchSection, isIntersecting: false } as IntersectionObserverEntry,
        { target: aboutSection, isIntersecting: false } as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );
    fireEvent.scroll(window);
    expect(rafSpy).toHaveBeenCalledTimes(1);

    // Re-enter story -> 1 sync frame; document.hidden = true cancels & blocks scheduling
    observerCallback?.(
      [{ target: home, isIntersecting: true } as IntersectionObserverEntry],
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
    expect(document.documentElement.dataset.storyDriver).toBe('raf');
    queue.shift()?.(16);
    expect(document.querySelector<HTMLElement>('.story-fish')?.style.transform).not.toBe('');

    media.setMatches(true);
    expect(document.documentElement.dataset.storyDriver).toBe('static');
    expect(document.documentElement.dataset.parallaxDriver).toBe('static');
    expect(document.querySelector<HTMLElement>('.story-fish')?.style.transform).toBe('');
    expect(document.querySelector<HTMLElement>('.hero-image')?.style.transform).toBe('');

    media.setMatches(false);
    expect(document.documentElement.dataset.storyDriver).toBe('raf');
  });

  it('permanently settles the hero entrance on focusin, animationend, pre-existing focus, and reduced motion without replaying on blur', () => {
    mockCssSupports(true);
    cleanupMotion = initCoastalMotion();
    const hero = document.querySelector<HTMLElement>('#home')!;
    const cta = hero.querySelector<HTMLAnchorElement>('.hero-actions a')!;

    expect(hero.classList.contains('is-hero-settled')).toBe(false);
    fireEvent.focusIn(cta);
    expect(hero.classList.contains('is-hero-settled')).toBe(true);
    fireEvent.focusOut(cta);
    expect(hero.classList.contains('is-hero-settled')).toBe(true);

    // animationend on .hero-actions settles the hero only for hero-enter (or empty animationName)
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

    // Pre-existing focus inside #home settles immediately on init
    cleanupMotion();
    cleanupMotion = null;
    hero.classList.remove('is-hero-settled');
    const heading = hero.querySelector<HTMLElement>('#main-content')!;
    heading.focus();
    cleanupMotion = initCoastalMotion();
    expect(hero.classList.contains('is-hero-settled')).toBe(true);
    heading.blur();
    expect(hero.classList.contains('is-hero-settled')).toBe(true);

    // Starting in or toggling reduced motion keeps hero settled even if reduced motion is turned off later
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

    // Initial scheduled frame + subsequent scroll frames reuse cached config
    queue.shift()?.(16);
    fireEvent.scroll(window);
    queue.shift()?.(32);
    fireEvent.scroll(window);
    queue.shift()?.(48);
    expect(computedStyleSpy).toHaveBeenCalledTimes(1);

    // Resize refreshes the cached config once
    fireEvent.resize(window);
    expect(computedStyleSpy).toHaveBeenCalledTimes(2);
    queue.shift()?.(64);
    expect(computedStyleSpy).toHaveBeenCalledTimes(2);
  });
});
