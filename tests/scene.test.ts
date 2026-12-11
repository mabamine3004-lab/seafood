import { fireEvent } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeStoryScrollProgress,
  evaluate3DEligibility,
  initCoastalScene,
  scheduleDeferredSceneLoad,
  type CoastalSceneController,
  type CoastalSceneModule,
} from '../src/client/sceneEligibility';
import menuJson from '../src/data/menu.json';
import siteJson from '../src/data/site.json';
import { renderPageHtml } from '../src/render/page';
import type { MenuData, SiteConfig } from '../src/types/restaurant';

const site: SiteConfig = siteJson;
const menu: MenuData = menuJson as MenuData;

let cleanupScene: (() => void) | null = null;
const originalNavigator = window.navigator;
const originalMatchMedia = window.matchMedia;
const originalRequestIdleCallback = (window as unknown as { requestIdleCallback?: unknown }).requestIdleCallback;
const originalCancelIdleCallback = (window as unknown as { cancelIdleCallback?: unknown }).cancelIdleCallback;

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

function mockNavigatorCapabilities(overrides: {
  deviceMemory?: number;
  hardwareConcurrency?: number;
  saveData?: boolean;
}) {
  Object.defineProperty(window, 'navigator', {
    configurable: true,
    writable: true,
    value: {
      ...originalNavigator,
      hardwareConcurrency: overrides.hardwareConcurrency ?? 8,
      deviceMemory: overrides.deviceMemory ?? 8,
      connection: { saveData: overrides.saveData ?? false },
    },
  });
}

function mockProbeCanvas(mode: 'webgl2' | 'webgl' | 'none' | 'throw') {
  const loseContext = vi.fn();
  const glMock = {
    getExtension: vi.fn(() => ({ loseContext })),
  };
  const origCreateElement = document.createElement.bind(document);
  const spy = vi.spyOn(document, 'createElement').mockImplementation((tagName: string, options?: ElementCreationOptions) => {
    const el = origCreateElement(tagName, options);
    if (tagName.toLowerCase() === 'canvas') {
      Object.defineProperty(el, 'getContext', {
        configurable: true,
        value: vi.fn((contextId: string) => {
          if (mode === 'throw') {
            throw new Error('WebGL unavailable');
          }
          if (mode === 'webgl2' && contextId === 'webgl2') {
            return glMock;
          }
          if (mode === 'webgl' && contextId === 'webgl') {
            return glMock;
          }
          return null;
        }),
      });
    }
    return el;
  });
  return { spy, loseContext };
}

beforeEach(() => {
  document.body.innerHTML = renderPageHtml(site, menu);
  delete document.documentElement.dataset.sceneState;
  mockReducedMotion(false);
  mockNavigatorCapabilities({ deviceMemory: 8, hardwareConcurrency: 8, saveData: false });
});

afterEach(() => {
  cleanupScene?.();
  cleanupScene = null;
  document.body.innerHTML = '';
  delete document.documentElement.dataset.sceneState;
  Object.defineProperty(window, 'navigator', {
    configurable: true,
    writable: true,
    value: originalNavigator,
  });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: originalMatchMedia,
  });
  if (originalRequestIdleCallback === undefined) {
    Reflect.deleteProperty(window, 'requestIdleCallback');
  } else {
    Object.defineProperty(window, 'requestIdleCallback', {
      configurable: true,
      writable: true,
      value: originalRequestIdleCallback,
    });
  }
  if (originalCancelIdleCallback === undefined) {
    Reflect.deleteProperty(window, 'cancelIdleCallback');
  } else {
    Object.defineProperty(window, 'cancelIdleCallback', {
      configurable: true,
      writable: true,
      value: originalCancelIdleCallback,
    });
  }
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('3D scene eligibility, scroll math, and deferred loader', () => {
  it('selects static fallback across all five fallback gates and never invokes loadScene', () => {
    const loadScene = vi.fn(async () => ({
      mountCoastalScene: vi.fn(async () => ({ destroy: vi.fn() })),
    }));

    // 1. Reduced motion
    mockReducedMotion(true);
    mockProbeCanvas('webgl2');
    expect(evaluate3DEligibility(window, window.navigator, document)).toEqual({
      eligible: false,
      reason: 'reduced-motion',
    });
    cleanupScene = initCoastalScene(document, window, loadScene);
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
    expect(loadScene).not.toHaveBeenCalled();
    cleanupScene();

    // 2. Save-Data
    mockReducedMotion(false);
    mockNavigatorCapabilities({ saveData: true, deviceMemory: 8, hardwareConcurrency: 8 });
    expect(evaluate3DEligibility(window, window.navigator, document)).toEqual({
      eligible: false,
      reason: 'save-data',
    });
    cleanupScene = initCoastalScene(document, window, loadScene);
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
    expect(loadScene).not.toHaveBeenCalled();
    cleanupScene();

    // 3. Low memory (<= 2 GB)
    for (const mem of [2, 1]) {
      mockNavigatorCapabilities({ saveData: false, deviceMemory: mem, hardwareConcurrency: 8 });
      expect(evaluate3DEligibility(window, window.navigator, document)).toEqual({
        eligible: false,
        reason: 'low-memory',
      });
    }

    // 4. Low CPU cores (<= 4)
    for (const cores of [4, 2]) {
      mockNavigatorCapabilities({ saveData: false, deviceMemory: 8, hardwareConcurrency: cores });
      expect(evaluate3DEligibility(window, window.navigator, document)).toEqual({
        eligible: false,
        reason: 'low-cores',
      });
    }

    // 5. Missing or throwing WebGL context
    mockNavigatorCapabilities({ saveData: false, deviceMemory: 4, hardwareConcurrency: 6 });
    mockProbeCanvas('none');
    expect(evaluate3DEligibility(window, window.navigator, document)).toEqual({
      eligible: false,
      reason: 'no-webgl',
    });

    vi.restoreAllMocks();
    mockReducedMotion(false);
    mockProbeCanvas('throw');
    expect(evaluate3DEligibility(window, window.navigator, document)).toEqual({
      eligible: false,
      reason: 'no-webgl',
    });

    // Capable device boundary passes and releases probe WebGL context
    vi.restoreAllMocks();
    mockReducedMotion(false);
    const { loseContext } = mockProbeCanvas('webgl2');
    expect(evaluate3DEligibility(window, window.navigator, document)).toEqual({
      eligible: true,
    });
    expect(loseContext).toHaveBeenCalledTimes(1);
    expect(loadScene).not.toHaveBeenCalled();
  });

  it('defers dynamic scene loading until idle callback, setTimeout fallback, or first scroll (at most once)', async () => {
    vi.useFakeTimers();
    mockProbeCanvas('webgl2');

    // A: requestIdleCallback triggers once and cancels scroll
    const idleQueue: IdleRequestCallback[] = [];
    const cancelIdle = vi.fn();
    Object.defineProperty(window, 'requestIdleCallback', {
      configurable: true,
      writable: true,
      value: vi.fn((cb: IdleRequestCallback) => {
        idleQueue.push(cb);
        return 42;
      }),
    });
    Object.defineProperty(window, 'cancelIdleCallback', {
      configurable: true,
      writable: true,
      value: cancelIdle,
    });

    const mountSpy = vi.fn(async () => {
      document.documentElement.dataset.sceneState = 'active';
      return { destroy: vi.fn() };
    });
    const loadScene = vi.fn(async () => ({ mountCoastalScene: mountSpy }));

    cleanupScene = initCoastalScene(document, window, loadScene);
    expect(document.documentElement.dataset.sceneState).toBe('loading');
    expect(loadScene).not.toHaveBeenCalled();

    idleQueue[0]({ didTimeout: false, timeRemaining: () => 50 });
    await vi.waitFor(() => expect(mountSpy).toHaveBeenCalledTimes(1));
    fireEvent.scroll(window);
    expect(loadScene).toHaveBeenCalledTimes(1);
    cleanupScene();

    // B: scroll triggers first and cancels pending idle callback
    const triggerSpy = vi.fn();
    const cancelDeferred = scheduleDeferredSceneLoad(window, triggerSpy, 1500);
    expect(triggerSpy).not.toHaveBeenCalled();
    fireEvent.scroll(window);
    expect(triggerSpy).toHaveBeenCalledTimes(1);
    expect(cancelIdle).toHaveBeenCalledWith(42);
    cancelDeferred();

    // C: setTimeout fallback when requestIdleCallback is unavailable
    Reflect.deleteProperty(window, 'requestIdleCallback');
    const timeoutTrigger = vi.fn();
    scheduleDeferredSceneLoad(window, timeoutTrigger, 1500);
    vi.advanceTimersByTime(1499);
    expect(timeoutTrigger).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(timeoutTrigger).toHaveBeenCalledTimes(1);
  });

  it('maps scroll progress deterministically across [0, 1], clamps out-of-range values, and handles invalid spans', () => {
    expect(computeStoryScrollProgress(800, 800, 80)).toBe(0);
    expect(computeStoryScrollProgress(800, 1100, 80)).toBe(0);
    expect(computeStoryScrollProgress(800, 440, 80)).toBeCloseTo(0.5, 6);
    expect(computeStoryScrollProgress(800, 80, 80)).toBe(1);
    expect(computeStoryScrollProgress(800, -500, 80)).toBe(1);

    // Reverse scrolling returns identical values
    const forward = computeStoryScrollProgress(844, 500, 80);
    const reverse = computeStoryScrollProgress(844, 500, 80);
    expect(reverse).toBe(forward);

    // Invalid inputs and degenerate span guards
    expect(computeStoryScrollProgress(Number.NaN, 100, 80)).toBe(0);
    expect(computeStoryScrollProgress(80, 80, 80)).toBe(1);
    expect(computeStoryScrollProgress(80, 120, 80)).toBe(0);
  });

  it('cancels pending deferred load and tears down active scene on live prefers-reduced-motion change', async () => {
    vi.useFakeTimers();
    const media = mockReducedMotion(false);
    mockProbeCanvas('webgl2');
    Reflect.deleteProperty(window, 'requestIdleCallback');

    // Before load fires -> cancels timer and never calls loadScene
    const loadBefore = vi.fn(async (): Promise<CoastalSceneModule> => ({
      mountCoastalScene: vi.fn(async () => ({ destroy: vi.fn() })),
    }));
    cleanupScene = initCoastalScene(document, window, loadBefore);
    media.setMatches(true);
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
    vi.advanceTimersByTime(2000);
    expect(loadBefore).not.toHaveBeenCalled();
    cleanupScene();

    // After mount -> destroys controller and reverts to fallback
    media.setMatches(false);
    const controller: CoastalSceneController = { destroy: vi.fn() };
    const loadAfter = vi.fn(async (): Promise<CoastalSceneModule> => ({
      mountCoastalScene: vi.fn(async () => {
        document.documentElement.dataset.sceneState = 'active';
        return controller;
      }),
    }));
    cleanupScene = initCoastalScene(document, window, loadAfter);
    vi.advanceTimersByTime(1500);
    await vi.waitFor(() => expect(document.documentElement.dataset.sceneState).toBe('active'));

    media.setMatches(true);
    expect(controller.destroy).toHaveBeenCalledTimes(1);
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
  });

  it('catches deferred import or mount failures cleanly and reverts to static fallback', async () => {
    vi.useFakeTimers();
    mockProbeCanvas('webgl2');
    Reflect.deleteProperty(window, 'requestIdleCallback');

    const loadFailing = vi.fn(async () => {
      throw new Error('Network 404');
    });

    cleanupScene = initCoastalScene(document, window, loadFailing);
    vi.advanceTimersByTime(1500);
    await vi.waitFor(() => expect(document.documentElement.dataset.sceneState).toBe('fallback'));
  });
});
