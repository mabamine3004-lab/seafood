import { fireEvent } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildRenderScaleLadder,
  computeMaxRenderScale,
  createAdaptiveResolutionController,
} from '../src/client/scene/adaptiveResolution';
import {
  computeStoryScrollProgress,
  evaluate3DEligibility,
  initCoastalScene,
  parseCssDurationMs,
  scheduleDeferredSceneLoad,
  type CoastalSceneController,
  type CoastalSceneModule,
} from '../src/client/sceneEligibility';
import menuJson from '../src/data/menu.json';
import siteJson from '../src/data/site.json';
import { renderPageHtml } from '../src/render/page';
import type { MenuData, SiteConfig } from '../src/types/restaurant';

const mocks = vi.hoisted(() => {
  const rendererCalls = {
    instances: [] as Array<{
      setPixelRatio: ReturnType<typeof vi.fn>;
      setSize: ReturnType<typeof vi.fn>;
      setClearColor: ReturnType<typeof vi.fn>;
      compileAsync: ReturnType<typeof vi.fn>;
      setAnimationLoop: ReturnType<typeof vi.fn>;
      render: ReturnType<typeof vi.fn>;
      dispose: ReturnType<typeof vi.fn>;
      forceContextLoss: ReturnType<typeof vi.fn>;
      toneMapping: unknown;
      toneMappingExposure: number;
      outputColorSpace: unknown;
      shadowMap: { enabled: boolean; type: unknown };
    }>,
    pmremDispose: vi.fn(),
    envTextureDispose: vi.fn(),
    envRenderTargetDispose: vi.fn(),
    pmremFromSceneOverride: null as null | (() => never),
    roomDispose: vi.fn(),
    timerConnect: vi.fn(),
    timerUpdate: vi.fn(),
    timerGetDelta: vi.fn(() => 0.016),
    timerGetElapsed: vi.fn(() => 0.5),
    timerDispose: vi.fn(),
    lastMixerRoot: null as unknown,
    mixerStopAllAction: vi.fn(),
    mixerUncacheRoot: vi.fn(),
    mixerUpdate: vi.fn(),
    actionSetLoop: vi.fn(),
    actionPlay: vi.fn(),
    actionSetEffectiveWeight: vi.fn(),
    loadingManagerAbort: vi.fn(),
    setMeshoptDecoder: vi.fn(),
    loadAsyncImpl: null as null | ((url: string, manager: { abort: () => void }) => Promise<unknown>),
  };
  return rendererCalls;
});

vi.mock('three', async (importOriginal) => {
  const actual = await importOriginal<typeof import('three')>();

  class MockWebGLRenderer {
    shadowMap = { enabled: false, type: actual.PCFShadowMap, autoUpdate: true };
    toneMapping: unknown = actual.NoToneMapping;
    toneMappingExposure = 1;
    outputColorSpace: unknown = actual.SRGBColorSpace;
    autoClear = true;
    autoClearColor = true;
    autoClearDepth = true;
    autoClearStencil = true;
    state = {
      buffers: {
        depth: { setMask: vi.fn() },
        stencil: { setTest: vi.fn(), setFunc: vi.fn() },
      },
    };
    private _pixelRatio = 1;
    private _renderTarget: unknown = null;
    private _clearColor = new actual.Color(0x000000);
    private _clearAlpha = 0;
    setPixelRatio = vi.fn((dpr: number) => {
      this._pixelRatio = dpr;
    });
    getPixelRatio = vi.fn(() => this._pixelRatio);
    setSize = vi.fn();
    getSize = vi.fn((target: { set: (w: number, h: number) => void }) => target.set(1280, 800));
    setClearColor = vi.fn((c: unknown, a = 1) => {
      if (c instanceof actual.Color) {
        this._clearColor.copy(c);
      }
      this._clearAlpha = a;
    });
    getClearColor = vi.fn((target: InstanceType<typeof actual.Color>) => target.copy(this._clearColor));
    getClearAlpha = vi.fn(() => this._clearAlpha);
    setClearAlpha = vi.fn((a: number) => {
      this._clearAlpha = a;
    });
    getRenderTarget = vi.fn(() => this._renderTarget);
    setRenderTarget = vi.fn((rt: unknown) => {
      this._renderTarget = rt;
    });
    getContext = vi.fn(() => ({ NOTEQUAL: 0x0205 }));
    clear = vi.fn();
    compileAsync = vi.fn(async () => {});
    setAnimationLoop = vi.fn();
    render = vi.fn();
    dispose = vi.fn();
    forceContextLoss = vi.fn();

    constructor() {
      mocks.instances.push(this);
    }
  }

  class MockPMREMGenerator {
    fromScene = vi.fn(() => {
      if (mocks.pmremFromSceneOverride) {
        return mocks.pmremFromSceneOverride();
      }
      return {
        texture: { dispose: mocks.envTextureDispose },
        dispose: mocks.envRenderTargetDispose,
      };
    });
    dispose = mocks.pmremDispose;
  }

  class MockLoadingManager {
    abort = mocks.loadingManagerAbort;
  }

  class MockTimer {
    connect = mocks.timerConnect;
    update = mocks.timerUpdate;
    getDelta = mocks.timerGetDelta;
    getElapsed = mocks.timerGetElapsed;
    dispose = mocks.timerDispose;
  }

  class MockAnimationMixer {
    private root: unknown;
    constructor(root: unknown) {
      this.root = root;
      mocks.lastMixerRoot = root;
    }
    getRoot = vi.fn(() => this.root);
    clipAction = vi.fn(() => ({
      setLoop: mocks.actionSetLoop,
      play: mocks.actionPlay,
      setEffectiveWeight: mocks.actionSetEffectiveWeight,
    }));
    update = mocks.mixerUpdate;
    stopAllAction = mocks.mixerStopAllAction;
    uncacheRoot = mocks.mixerUncacheRoot;
  }

  return {
    ...actual,
    WebGLRenderer: MockWebGLRenderer,
    PMREMGenerator: MockPMREMGenerator,
    LoadingManager: MockLoadingManager,
    Timer: MockTimer,
    AnimationMixer: MockAnimationMixer,
  };
});

vi.mock('three/addons/environments/RoomEnvironment.js', () => ({
  RoomEnvironment: class MockRoomEnvironment {
    dispose = mocks.roomDispose;
  },
}));

vi.mock('three/addons/libs/meshopt_decoder.module.js', () => ({
  MeshoptDecoder: { supported: true, ready: Promise.resolve() },
}));

vi.mock('three/addons/loaders/GLTFLoader.js', () => ({
  GLTFLoader: class MockGLTFLoader {
    private manager: { abort: () => void };
    constructor(manager: { abort: () => void }) {
      this.manager = manager;
    }
    setMeshoptDecoder = mocks.setMeshoptDecoder.mockReturnThis();
    loadAsync = (url: string) => {
      if (mocks.loadAsyncImpl) {
        return mocks.loadAsyncImpl(url, this.manager);
      }
      return Promise.reject(new Error('No mock loader configured'));
    };
  },
}));

import {
  ACESFilmicToneMapping,
  BackSide,
  Bone,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  PCFShadowMap,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  Skeleton,
  SkinnedMesh,
  SpotLight,
  SRGBColorSpace,
  ShaderMaterial,
  Texture,
  Vector3,
  type WebGLRenderer,
} from 'three';
import {
  CoastalGradeShader,
  createPostProcessing,
  isDesktopPostProcessingEligible,
} from '../src/client/scene/postProcessing';
import {
  createMirrorWater,
  createProceduralWaveNormalMap,
} from '../src/client/scene/mirrorWater';
import {
  createUnderwaterFinale,
  loadFinaleBackdropTexture,
} from '../src/client/scene/underwaterFinale';
import {
  getHeroWaterPlacement,
  mountCoastalScene,
  projectStageCenterToWorld,
  readSceneTokens,
} from '../src/client/scene/coastalScene';
import {
  computeBoundedMouseTilt,
  computeFinaleScrollProgress,
  createEmptyTimelinePose,
  evaluateFinaleTimeline,
  evaluateStoryTimeline,
  FINALE_KEYFRAMES,
  resolveSceneDomain,
  STORY_KEYFRAMES,
} from '../src/client/scene/scrollTimeline';

const site: SiteConfig = siteJson;
const menu: MenuData = menuJson as MenuData;

let cleanupScene: (() => void) | null = null;
const originalNavigator = window.navigator;
const originalMatchMedia = window.matchMedia;
const originalDpr = window.devicePixelRatio;
const originalObserver = window.IntersectionObserver;
const originalResizeObserver = (window as unknown as { ResizeObserver?: unknown }).ResizeObserver;
const originalRequestIdleCallback = (window as unknown as { requestIdleCallback?: unknown }).requestIdleCallback;
const originalCancelIdleCallback = (window as unknown as { cancelIdleCallback?: unknown }).cancelIdleCallback;

function mockReducedMotion(initialMatches = false, finePointer = true) {
  let matches = initialMatches;
  let pointerFine = finePointer;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      get matches() {
        if (query === '(prefers-reduced-motion: reduce)') {
          return matches;
        }
        if (query === '(pointer: fine)') {
          return pointerFine;
        }
        return false;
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
    setFinePointer(next: boolean) {
      pointerFine = next;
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

function createFakeRiggedFishGltf() {
  const tex = new Texture();
  const texDisposeSpy = vi.spyOn(tex, 'dispose');
  const bodyMat = new MeshStandardMaterial({ name: 'SeaBreamBody', map: tex });
  const finMat = new MeshStandardMaterial({ name: 'SeaBreamFins', map: tex });
  const eyeMat = new MeshStandardMaterial({ name: 'SeaBreamEyes', map: tex });

  const geom = new BufferGeometry();
  geom.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([0, 0, 0, 0.1, 0, 0, 0, 0.1, -0.2]), 3),
  );
  geom.setAttribute(
    'skinIndex',
    new BufferAttribute(new Uint16Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 4),
  );
  geom.setAttribute(
    'skinWeight',
    new BufferAttribute(new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]), 4),
  );
  const geomDisposeSpy = vi.spyOn(geom, 'dispose');

  const bone0 = new Bone();
  const bone1 = new Bone();
  bone0.add(bone1);
  const skeleton = new Skeleton([bone0, bone1]);
  const skeletonDisposeSpy = vi.spyOn(skeleton, 'dispose');

  const skMesh = new SkinnedMesh(geom, [bodyMat, finMat, eyeMat]);
  skMesh.add(bone0);
  skMesh.bind(skeleton);

  const group = new Group();
  group.add(skMesh);

  return {
    gltf: {
      scene: group,
      animations: [{ name: 'Swim', duration: 1.4 }],
    },
    skMesh,
    skeleton,
    spies: { texDisposeSpy, geomDisposeSpy, skeletonDisposeSpy },
  };
}

function createFakeGltf(withAnimation = false) {
  const tex = new Texture();
  const texDisposeSpy = vi.spyOn(tex, 'dispose');
  const mat = new MeshStandardMaterial({ map: tex });
  const matDisposeSpy = vi.spyOn(mat, 'dispose');
  const geom = new BoxGeometry(0.4, 0.2, 0.6);
  const geomDisposeSpy = vi.spyOn(geom, 'dispose');
  const mesh = new Mesh(geom, mat);
  const group = new Group();
  group.add(mesh);

  return {
    gltf: {
      scene: group,
      animations: withAnimation ? [{ name: 'Swim', duration: 1.4 }] : [],
    },
    spies: { texDisposeSpy, matDisposeSpy, geomDisposeSpy },
  };
}

const originalGlobalFetch = globalThis.fetch;
const originalGlobalCreateImageBitmap = (globalThis as { createImageBitmap?: unknown }).createImageBitmap;

function installMockBackdropFetch(shouldFail = false) {
  const closeSpy = vi.fn();
  globalThis.fetch = vi.fn(async () => {
    if (shouldFail) {
      return { ok: false, status: 404, blob: async () => new Blob() } as Response;
    }
    return { ok: true, status: 200, blob: async () => new Blob(['img']) } as Response;
  }) as unknown as typeof fetch;
  (globalThis as { createImageBitmap?: unknown }).createImageBitmap = vi.fn(async () => ({
    width: 1600,
    height: 1000,
    close: closeSpy,
  }));
  return { closeSpy };
}

function mockSceneLayoutRects(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: height });

  const stageEl = document.querySelector<HTMLElement>('.coastal-canvas-stage')!;
  const canvasEl = document.querySelector<HTMLCanvasElement>('.coastal-canvas')!;
  const heroEl = document.querySelector<HTMLElement>('#home')!;
  const catchEl = document.querySelector<HTMLElement>('#catch')!;
  const catchStage = document.querySelector<HTMLElement>('.catch-stage')!;
  const visitEl = document.querySelector<HTMLElement>('#visit')!;
  const footerEl = document.querySelector<HTMLElement>('.site-footer')!;

  const fullRect = {
    left: 0,
    top: 0,
    right: width,
    bottom: height,
    width,
    height,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  };
  vi.spyOn(stageEl, 'getBoundingClientRect').mockReturnValue(fullRect);
  vi.spyOn(canvasEl, 'getBoundingClientRect').mockReturnValue(fullRect);
  vi.spyOn(heroEl, 'getBoundingClientRect').mockReturnValue(fullRect);
  vi.spyOn(catchEl, 'getBoundingClientRect').mockReturnValue({
    ...fullRect,
    top: height,
    bottom: height * 1.6,
    height: height * 0.6,
    y: height,
  });
  vi.spyOn(catchStage, 'getBoundingClientRect').mockReturnValue({
    left: width >= 768 ? width * 0.52 : 24,
    top: height * 0.25,
    right: width - 24,
    bottom: height * 0.25 + 300,
    width: width >= 768 ? width * 0.42 : width - 48,
    height: 300,
    x: width >= 768 ? width * 0.52 : 24,
    y: height * 0.25,
    toJSON: () => ({}),
  });
  vi.spyOn(visitEl, 'getBoundingClientRect').mockReturnValue({
    ...fullRect,
    top: height * 3,
    bottom: height * 3.8,
    height: height * 0.8,
    y: height * 3,
  });
  vi.spyOn(footerEl, 'getBoundingClientRect').mockReturnValue({
    ...fullRect,
    top: height * 3.8,
    bottom: height * 4.2,
    height: height * 0.4,
    y: height * 3.8,
  });
}

beforeEach(() => {
  document.body.innerHTML = renderPageHtml(site, menu);
  delete document.documentElement.dataset.sceneState;
  Object.defineProperty(document, 'hidden', { configurable: true, writable: true, value: false });
  Object.defineProperty(window, 'devicePixelRatio', { configurable: true, writable: true, value: 1 });
  mockReducedMotion(false);
  mockNavigatorCapabilities({ deviceMemory: 8, hardwareConcurrency: 8, saveData: false });
  mocks.instances.length = 0;
  mocks.loadAsyncImpl = null;
  mocks.lastMixerRoot = null;
  mocks.pmremFromSceneOverride = null;
  installMockBackdropFetch(false);
  vi.clearAllMocks();
});

afterEach(() => {
  cleanupScene?.();
  cleanupScene = null;
  globalThis.fetch = originalGlobalFetch;
  if (originalGlobalCreateImageBitmap === undefined) {
    Reflect.deleteProperty(globalThis, 'createImageBitmap');
  } else {
    (globalThis as { createImageBitmap?: unknown }).createImageBitmap =
      originalGlobalCreateImageBitmap;
  }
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
  Object.defineProperty(window, 'devicePixelRatio', {
    configurable: true,
    writable: true,
    value: originalDpr,
  });
  Object.defineProperty(window, 'IntersectionObserver', {
    configurable: true,
    writable: true,
    value: originalObserver,
  });
  if (originalResizeObserver === undefined) {
    Reflect.deleteProperty(window, 'ResizeObserver');
  } else {
    Object.defineProperty(window, 'ResizeObserver', {
      configurable: true,
      writable: true,
      value: originalResizeObserver,
    });
  }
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
  Reflect.deleteProperty(document, 'readyState');
  vi.restoreAllMocks();
});

describe('3D scene eligibility, scroll math, and deferred loader', () => {
  it('selects static fallback across the 4 gates while keeping 4-core/2-core phones eligible (Board Override)', () => {
    const loadScene = vi.fn(async () => ({
      mountCoastalScene: vi.fn(async () => ({ destroy: vi.fn() })),
    }));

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

    for (const mem of [2, 1]) {
      mockNavigatorCapabilities({ saveData: false, deviceMemory: mem, hardwareConcurrency: 8 });
      expect(evaluate3DEligibility(window, window.navigator, document)).toEqual({
        eligible: false,
        reason: 'low-memory',
      });
    }

    for (const cores of [4, 2]) {
      mockNavigatorCapabilities({ saveData: false, deviceMemory: 8, hardwareConcurrency: cores });
      mockProbeCanvas('webgl2');
      expect(evaluate3DEligibility(window, window.navigator, document)).toEqual({
        eligible: true,
      });
    }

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

    vi.restoreAllMocks();
    mockReducedMotion(false);
    const { loseContext } = mockProbeCanvas('webgl2');
    expect(evaluate3DEligibility(window, window.navigator, document)).toEqual({
      eligible: true,
    });
    expect(loseContext).toHaveBeenCalledTimes(1);
    expect(loadScene).not.toHaveBeenCalled();
  });

  it('defers dynamic scene loading until window load AND hero settlement (never requestIdleCallback), post-load fallback timeout, or first scroll', async () => {
    vi.useFakeTimers();
    mockProbeCanvas('webgl2');

    const idleSpy = vi.fn(() => 42);
    Object.defineProperty(window, 'requestIdleCallback', {
      configurable: true,
      writable: true,
      value: idleSpy,
    });
    Object.defineProperty(document, 'readyState', {
      configurable: true,
      value: 'interactive',
    });

    const mountSpy = vi.fn(async () => {
      document.documentElement.dataset.sceneState = 'active';
      return { destroy: vi.fn() };
    });
    const loadScene = vi.fn(async () => ({ mountCoastalScene: mountSpy }));

    cleanupScene = initCoastalScene(document, window, loadScene);
    expect(document.documentElement.dataset.sceneState).toBe('loading');
    expect(idleSpy).not.toHaveBeenCalled();
    expect(loadScene).not.toHaveBeenCalled();

    // 1. Even after 5s and hero settlement before window.load, scene does not load early
    vi.advanceTimersByTime(5000);
    const heroActions = document.querySelector<HTMLElement>('.hero-actions')!;
    const heroEnterEnd = new Event('animationend', { bubbles: true }) as AnimationEvent;
    Object.defineProperty(heroEnterEnd, 'animationName', { value: 'hero-enter' });
    heroActions.dispatchEvent(heroEnterEnd);
    expect(loadScene).not.toHaveBeenCalled();

    // 2. Firing window load after hero settlement triggers after one paint frame (rAF + setTimeout 0)
    fireEvent(window, new Event('load'));
    expect(loadScene).not.toHaveBeenCalled();
    vi.advanceTimersByTime(20);
    await vi.waitFor(() => expect(mountSpy).toHaveBeenCalledTimes(1));
    fireEvent.scroll(window);
    expect(loadScene).toHaveBeenCalledTimes(1);
    cleanupScene();

    // 3. When window.load completes before hero settles, wait for settlement or 1500ms fallback
    document.body.innerHTML = renderPageHtml(site, menu);
    Object.defineProperty(document, 'readyState', {
      configurable: true,
      value: 'interactive',
    });
    const loadBeforeSettleSpy = vi.fn();
    const cancelLoadBeforeSettle = scheduleDeferredSceneLoad(window, loadBeforeSettleSpy, 1500, document);
    fireEvent(window, new Event('load'));
    vi.advanceTimersByTime(50);
    expect(loadBeforeSettleSpy).not.toHaveBeenCalled();
    document.querySelector('#home')!.dispatchEvent(new Event('coastal:hero-settled'));
    vi.advanceTimersByTime(20);
    expect(loadBeforeSettleSpy).toHaveBeenCalledTimes(1);
    expect(idleSpy).not.toHaveBeenCalled();
    cancelLoadBeforeSettle();

    // 4. Post-load fallback timeout fires at 1500ms when animations never emit animationend
    document.body.innerHTML = renderPageHtml(site, menu);
    Object.defineProperty(document, 'readyState', {
      configurable: true,
      value: 'complete',
    });
    const timeoutTrigger = vi.fn();
    const cancelTimeout = scheduleDeferredSceneLoad(window, timeoutTrigger, 1500, document);
    vi.advanceTimersByTime(1499);
    expect(timeoutTrigger).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(timeoutTrigger).toHaveBeenCalledTimes(1);
    cancelTimeout();

    // 5. First scroll triggers immediately (at most once) and cancels pending timers
    document.body.innerHTML = renderPageHtml(site, menu);
    Object.defineProperty(document, 'readyState', {
      configurable: true,
      value: 'interactive',
    });
    const scrollTrigger = vi.fn();
    const cancelScroll = scheduleDeferredSceneLoad(window, scrollTrigger, 1500, document);
    fireEvent.scroll(window);
    expect(scrollTrigger).toHaveBeenCalledTimes(1);
    fireEvent(window, new Event('load'));
    vi.advanceTimersByTime(2000);
    expect(scrollTrigger).toHaveBeenCalledTimes(1);
    cancelScroll();

    // 6. Cleanup before load/settlement prevents callback from firing
    document.body.innerHTML = renderPageHtml(site, menu);
    Object.defineProperty(document, 'readyState', {
      configurable: true,
      value: 'interactive',
    });
    const cancelledTrigger = vi.fn();
    const cancelEarly = scheduleDeferredSceneLoad(window, cancelledTrigger, 1500, document);
    cancelEarly();
    fireEvent(window, new Event('load'));
    document.querySelector('#home')!.dispatchEvent(new Event('coastal:hero-settled'));
    vi.advanceTimersByTime(2000);
    fireEvent.scroll(window);
    expect(cancelledTrigger).not.toHaveBeenCalled();
  });

  it('maps scroll progress deterministically across [0, 1], clamps out-of-range values, and handles invalid spans', () => {
    expect(computeStoryScrollProgress(800, 800, 80)).toBe(0);
    expect(computeStoryScrollProgress(800, 1100, 80)).toBe(0);
    expect(computeStoryScrollProgress(800, 440, 80)).toBeCloseTo(0.5, 6);
    expect(computeStoryScrollProgress(800, 80, 80)).toBe(1);
    expect(computeStoryScrollProgress(800, -500, 80)).toBe(1);

    const forward = computeStoryScrollProgress(844, 500, 80);
    const reverse = computeStoryScrollProgress(844, 500, 80);
    expect(reverse).toBe(forward);

    expect(computeStoryScrollProgress(Number.NaN, 100, 80)).toBe(0);
    expect(computeStoryScrollProgress(80, 80, 80)).toBe(1);
    expect(computeStoryScrollProgress(80, 120, 80)).toBe(0);

    // Minified CSS durations ("1.5s", "20s") and millisecond values ("1500ms", "20000ms")
    expect(parseCssDurationMs('1.5s', 500)).toBe(1500);
    expect(parseCssDurationMs('20s', 500)).toBe(20000);
    expect(parseCssDurationMs('1500ms', 500)).toBe(1500);
    expect(parseCssDurationMs('20000ms', 500)).toBe(20000);
    expect(parseCssDurationMs('.52s', 500)).toBe(520);
    expect(parseCssDurationMs('', 20000)).toBe(20000);
    expect(parseCssDurationMs('-5s', 20000)).toBe(20000);
  });

  it('cancels pending deferred load and tears down active scene on live prefers-reduced-motion change', async () => {
    vi.useFakeTimers();
    const media = mockReducedMotion(false);
    mockProbeCanvas('webgl2');
    Reflect.deleteProperty(window, 'requestIdleCallback');

    const loadBefore = vi.fn(async (): Promise<CoastalSceneModule> => ({
      mountCoastalScene: vi.fn(async () => ({ destroy: vi.fn() })),
    }));
    cleanupScene = initCoastalScene(document, window, loadBefore);
    media.setMatches(true);
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
    vi.advanceTimersByTime(2000);
    expect(loadBefore).not.toHaveBeenCalled();
    cleanupScene();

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

describe('coastal Three.js scene lifecycle, projection, pause/resume, and disposal', () => {
  it('caps DPR at 2, loads rigged GLB (never ocean-surface.glb), compiles async, and disposes mixer/skeleton/targets cleanly', async () => {
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, writable: true, value: 3 });
    mockSceneLayoutRects(1280, 800);

    const requestedUrls: string[] = [];
    const riggedFish = createFakeRiggedFishGltf();
    const plateAsset = createFakeGltf(false);
    mocks.loadAsyncImpl = async (url) => {
      requestedUrls.push(url);
      if (url === '/models/sea-bream-rigged.glb') {
        return riggedFish.gltf;
      }
      if (url === '/models/ceramic-plate.glb') {
        return plateAsset.gltf;
      }
      throw new Error(`Unexpected GLB request: ${url}`);
    };

    const controller = await mountCoastalScene(document, window);
    expect(controller).not.toBeNull();
    expect(requestedUrls).toEqual(['/models/sea-bream-rigged.glb', '/models/ceramic-plate.glb']);
    expect(requestedUrls).not.toContain('/models/ocean-surface.glb');

    const renderer = mocks.instances[0];
    expect(renderer.setPixelRatio).toHaveBeenCalledWith(2);
    expect(renderer.toneMapping).toBe(ACESFilmicToneMapping);
    expect(renderer.outputColorSpace).toBe(SRGBColorSpace);
    expect(renderer.shadowMap.enabled).toBe(true);
    expect(renderer.shadowMap.type).toBe(PCFShadowMap);
    expect(mocks.setMeshoptDecoder).toHaveBeenCalledTimes(1);
    expect(mocks.roomDispose).toHaveBeenCalledTimes(1);
    expect(mocks.pmremDispose).toHaveBeenCalledTimes(1);
    expect(renderer.compileAsync).toHaveBeenCalledTimes(1);
    expect(document.documentElement.dataset.sceneState).toBe('active');
    expect(renderer.setAnimationLoop).toHaveBeenCalledTimes(1);
    expect(mocks.actionPlay).toHaveBeenCalledTimes(1);
    expect(riggedFish.skMesh.frustumCulled).toBe(false);

    // Execute one animation frame and confirm zero errors + render call
    const loopFn = renderer.setAnimationLoop.mock.calls[0][0] as () => void;
    loopFn();
    expect(renderer.render).toHaveBeenCalled();
    expect(mocks.mixerUpdate).toHaveBeenCalledTimes(1);

    controller?.destroy();
    expect(renderer.setAnimationLoop).toHaveBeenLastCalledWith(null);
    expect(mocks.mixerStopAllAction).toHaveBeenCalledTimes(1);
    expect(mocks.lastMixerRoot).toBeInstanceOf(Group);
    expect(mocks.mixerUncacheRoot).toHaveBeenCalledTimes(1);
    expect(mocks.mixerUncacheRoot).toHaveBeenCalledWith(mocks.lastMixerRoot);
    expect(riggedFish.spies.skeletonDisposeSpy).toHaveBeenCalledTimes(1);
    expect(mocks.timerDispose).toHaveBeenCalledTimes(1);
    expect(mocks.envTextureDispose).toHaveBeenCalledTimes(1);
    expect(mocks.envRenderTargetDispose).toHaveBeenCalledTimes(1);
    expect(plateAsset.spies.geomDisposeSpy).toHaveBeenCalled();
    expect(plateAsset.spies.matDisposeSpy).toHaveBeenCalled();
    expect(plateAsset.spies.texDisposeSpy).toHaveBeenCalled();
    expect(renderer.dispose).toHaveBeenCalledTimes(1);
    expect(renderer.forceContextLoss).toHaveBeenCalledTimes(1);
    expect(document.querySelector('canvas.coastal-canvas')).toBeNull();
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
  });

  it('observes story, visit, and footer targets to pause behind opaque middle curtains and resume without duplicate loops', async () => {
    mockSceneLayoutRects(1280, 800);
    let ioCallback: IntersectionObserverCallback = () => {};
    const observedTargets: Element[] = [];
    class MockIO implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = '';
      readonly thresholds = [];
      constructor(cb: IntersectionObserverCallback) {
        ioCallback = cb;
      }
      observe(target: Element) {
        observedTargets.push(target);
      }
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    Object.defineProperty(window, 'IntersectionObserver', { configurable: true, value: MockIO });

    mocks.loadAsyncImpl = async (url) =>
      url === '/models/sea-bream-rigged.glb'
        ? createFakeRiggedFishGltf().gltf
        : createFakeGltf(false).gltf;

    const controller = await mountCoastalScene(document, window);
    const renderer = mocks.instances[0];
    const storyBand = document.querySelector('.coastal-story-band')!;
    const visitEl = document.querySelector('#visit')!;
    const footerEl = document.querySelector('.site-footer')!;

    expect(observedTargets).toEqual([storyBand, visitEl, footerEl]);
    expect(renderer.setAnimationLoop).toHaveBeenCalledTimes(1);

    // Scroll into opaque middle curtain (#menu/#about/#reservations) -> pauses loop
    ioCallback(
      [{ target: storyBand, isIntersecting: false } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(renderer.setAnimationLoop).toHaveBeenLastCalledWith(null);

    // Tab becomes visible while still occluded behind curtain -> remains paused
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    fireEvent(document, new Event('visibilitychange'));
    expect(renderer.setAnimationLoop).toHaveBeenCalledTimes(2);

    // Scroll down into #visit finale -> resumes loop once
    ioCallback(
      [{ target: visitEl, isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(renderer.setAnimationLoop).toHaveBeenCalledTimes(3);
    expect(typeof renderer.setAnimationLoop.mock.calls[2][0]).toBe('function');

    // Footer also enters while #visit is visible -> no duplicate loop
    ioCallback(
      [{ target: footerEl, isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(renderer.setAnimationLoop).toHaveBeenCalledTimes(3);

    // Hide tab -> pauses loop; unhide -> resumes once
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    fireEvent(document, new Event('visibilitychange'));
    expect(renderer.setAnimationLoop).toHaveBeenLastCalledWith(null);

    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    fireEvent(document, new Event('visibilitychange'));
    expect(renderer.setAnimationLoop).toHaveBeenCalledTimes(5);

    controller?.destroy();
  });

  it('recalculates projection and renderer size across 375, 390, 768, and 1280 px viewports', async () => {
    let roCallback: (() => void) | undefined;
    class MockResizeObserver {
      constructor(cb: () => void) {
        roCallback = cb;
      }
      observe() {}
      disconnect() {}
    }
    Object.defineProperty(window, 'ResizeObserver', {
      configurable: true,
      writable: true,
      value: MockResizeObserver,
    });

    mockSceneLayoutRects(375, 812);
    mocks.loadAsyncImpl = async (url) =>
      url === '/models/sea-bream-rigged.glb'
        ? createFakeRiggedFishGltf().gltf
        : createFakeGltf(false).gltf;
    const controller = await mountCoastalScene(document, window);
    const renderer = mocks.instances[0];

    const out = new Vector3();
    for (const [w, h] of [
      [375, 812],
      [390, 844],
      [768, 1024],
      [1280, 800],
    ]) {
      Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: w });
      mockSceneLayoutRects(w, h);
      (roCallback as (() => void) | undefined)?.();
      expect(renderer.setSize).toHaveBeenCalledWith(w, h, false);

      const cam = new PerspectiveCamera(38, w / h, 0.1, 45);
      cam.position.set(0, 0.15, 5.0);
      const canvasRect = { left: 0, top: 0, width: w, height: h };
      const stageRect = document.querySelector('.catch-stage')!.getBoundingClientRect();
      projectStageCenterToWorld(stageRect, canvasRect, cam, out);
      expect(Number.isFinite(out.x)).toBe(true);
      expect(Number.isFinite(out.y)).toBe(true);
      expect(out.z).toBeCloseTo(0, 5);
    }

    controller?.destroy();
  });

  it('handles GLB/backdrop rejection, 20s load timeout abort, and webglcontextlost cleanly with static fallback', async () => {
    // 1. GLB 404 / rejection
    mockSceneLayoutRects(1280, 800);
    mocks.loadAsyncImpl = async () => {
      throw new Error('404 Not Found');
    };
    const failedController = await mountCoastalScene(document, window);
    expect(failedController).toBeNull();
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
    expect(document.querySelector('canvas.coastal-canvas')).toBeNull();

    // 2. Finale backdrop 404 / rejection
    document.body.innerHTML = renderPageHtml(site, menu);
    mockSceneLayoutRects(1280, 800);
    installMockBackdropFetch(true);
    mocks.loadAsyncImpl = async () => createFakeRiggedFishGltf().gltf;
    const backdropFail = await mountCoastalScene(document, window);
    expect(backdropFail).toBeNull();
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
    installMockBackdropFetch(false);

    // 3. 20s timeout abort via LoadingManager.abort()
    vi.useFakeTimers();
    document.body.innerHTML = renderPageHtml(site, menu);
    mockSceneLayoutRects(1280, 800);
    mocks.loadAsyncImpl = (_url, manager) =>
      new Promise((_resolve, reject) => {
        const origAbort = manager.abort;
        manager.abort = () => {
          origAbort();
          reject(new Error('Aborted'));
        };
      });
    const pending = mountCoastalScene(document, window);
    vi.advanceTimersByTime(20000);
    const timedOutController = await pending;
    expect(timedOutController).toBeNull();
    expect(mocks.loadingManagerAbort).toHaveBeenCalledTimes(1);
    expect(document.documentElement.dataset.sceneState).toBe('fallback');

    // 4. webglcontextlost recovery
    vi.useRealTimers();
    document.body.innerHTML = renderPageHtml(site, menu);
    mockSceneLayoutRects(1280, 800);
    mocks.loadAsyncImpl = async (url) =>
      url === '/models/sea-bream-rigged.glb'
        ? createFakeRiggedFishGltf().gltf
        : createFakeGltf(false).gltf;
    await mountCoastalScene(document, window);
    const canvas = document.querySelector('canvas.coastal-canvas')!;
    const lostEvent = new Event('webglcontextlost', { cancelable: true });
    canvas.dispatchEvent(lostEvent);
    expect(lostEvent.defaultPrevented).toBe(true);
    expect(document.querySelector('canvas.coastal-canvas')).toBeNull();
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
  });

  it('parents SpotLight to fishRig, configures physical materials + underwater tint reversal, and respects pointer tilt', async () => {
    // Desktop fine-pointer run
    mockReducedMotion(false, true);
    mockSceneLayoutRects(1280, 800);
    const desktopFish = createFakeRiggedFishGltf();
    const plateAsset = createFakeGltf(false);
    mocks.loadAsyncImpl = async (url) =>
      url === '/models/sea-bream-rigged.glb' ? desktopFish.gltf : plateAsset.gltf;

    const addPointerSpy = vi.spyOn(window, 'addEventListener');
    const removePointerSpy = vi.spyOn(window, 'removeEventListener');

    const controller = await mountCoastalScene(document, window);
    expect(controller).not.toBeNull();
    expect(addPointerSpy).toHaveBeenCalledWith('pointermove', expect.any(Function), { passive: true });

    // SpotLight & target share fishRig parent with normalizedFish.pivot
    const fishRig = desktopFish.skMesh.parent?.parent?.parent as Group;
    expect(fishRig).toBeInstanceOf(Group);
    const spotLights = fishRig.children.filter((c): c is SpotLight => (c as SpotLight).isSpotLight);
    expect(spotLights).toHaveLength(1);
    expect(spotLights[0].target.parent).toBe(fishRig);

    // Physical materials: body clearcoat/iridescence, desktop fin transmission 0.88, glossy eye 0.15
    const mats = desktopFish.skMesh.material as MeshPhysicalMaterial[];
    expect(mats).toHaveLength(3);
    expect(mats[0]).toBeInstanceOf(MeshPhysicalMaterial);
    expect(mats[0].clearcoat).toBeCloseTo(0.55, 5);
    expect(mats[0].iridescence).toBeCloseTo(0.42, 5);
    expect(mats[1].iridescence).toBeCloseTo(0.66, 5);
    expect(mats[1].transmission).toBeCloseTo(0.88, 5);
    expect(mats[2].roughness).toBeCloseTo(0.15, 5);

    // Trigger pointermove and verify loop runs + underwater tint shifts and reverses deterministically
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 1280, clientY: 0 }));
    const renderer = mocks.instances[0];
    const loopFn = renderer.setAnimationLoop.mock.calls[0][0] as () => void;

    // Frame at hero (p = 0) -> pure white tint, full swim weight
    loopFn();
    expect(mats[0].color.getHexString()).toBe('ffffff');
    expect(mocks.actionSetEffectiveWeight).toHaveBeenLastCalledWith(1);

    // Scroll to finale (#visit visible) -> underwater blue tint applied, swim weight 0.85 -> 0.80
    const catchEl = document.querySelector<HTMLElement>('#catch')!;
    const visitEl = document.querySelector<HTMLElement>('#visit')!;
    vi.spyOn(catchEl, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: -1200,
      right: 1280,
      bottom: -600,
      width: 1280,
      height: 600,
      x: 0,
      y: -1200,
      toJSON: () => ({}),
    });
    vi.spyOn(visitEl, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 400,
      right: 1280,
      bottom: 1000,
      width: 1280,
      height: 600,
      x: 0,
      y: 400,
      toJSON: () => ({}),
    });
    loopFn();
    expect(mats[0].color.b).toBeGreaterThan(mats[0].color.r);

    // Scroll back up to hero (#catch below viewport again) -> tint restores cleanly to #FFFFFF
    mockSceneLayoutRects(1280, 800);
    loopFn();
    expect(mats[0].color.getHexString()).toBe('ffffff');

    controller?.destroy();
    expect(removePointerSpy).toHaveBeenCalledWith('pointermove', expect.any(Function));

    // Mobile coarse-pointer run: skips fin transmission (0) and never attaches pointermove
    document.body.innerHTML = renderPageHtml(site, menu);
    mockReducedMotion(false, false);
    mockSceneLayoutRects(390, 844);
    const mobileFish = createFakeRiggedFishGltf();
    mocks.loadAsyncImpl = async (url) =>
      url === '/models/sea-bream-rigged.glb' ? mobileFish.gltf : createFakeGltf(false).gltf;
    const mobilePointerSpy = vi.spyOn(window, 'addEventListener');
    const mobileCtrl = await mountCoastalScene(document, window);
    expect(mobilePointerSpy).not.toHaveBeenCalledWith(
      'pointermove',
      expect.any(Function),
      expect.anything(),
    );
    const mobileMats = mobileFish.skMesh.material as MeshPhysicalMaterial[];
    expect(mobileMats[1].transmission).toBe(0);
    expect(mobileMats[1].opacity).toBeCloseTo(0.86, 5);
    mobileCtrl?.destroy();
  });

  it('parses rgba() CSS color tokens, tears down partial initialization on error, and aborts in-flight loads on reduced motion', async () => {
    // 1. rgba() -> rgb() token parsing in readSceneTokens
    const styleSpy = vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      getPropertyValue: (prop: string) =>
        prop === '--color-sea-caustic' ? 'rgba(10, 20, 30, 0.5)' : '',
    } as CSSStyleDeclaration);
    const parsedTokens = readSceneTokens(document, window);
    expect(parsedTokens.seaCaustic).toBe('rgb(10, 20, 30)');
    styleSpy.mockRestore();

    // 2. Partial initialization failure (e.g., PMREMGenerator throws) disposes renderer and removes canvas
    mockSceneLayoutRects(1280, 800);
    mocks.pmremFromSceneOverride = () => {
      throw new Error('PMREM failed');
    };
    const partialResult = await mountCoastalScene(document, window);
    expect(partialResult).toBeNull();
    expect(mocks.instances[0].dispose).toHaveBeenCalledTimes(1);
    expect(mocks.instances[0].forceContextLoss).toHaveBeenCalledTimes(1);
    expect(document.querySelector('canvas.coastal-canvas')).toBeNull();
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
    mocks.pmremFromSceneOverride = null;

    // 3. Toggling prefers-reduced-motion: reduce mid-load aborts LoadingManager and stays in fallback
    vi.useFakeTimers();
    document.body.innerHTML = renderPageHtml(site, menu);
    mockSceneLayoutRects(1280, 800);
    const media = mockReducedMotion(false);
    mockProbeCanvas('webgl2');
    Reflect.deleteProperty(window, 'requestIdleCallback');

    let rejectPendingLoad: ((err: Error) => void) | null = null;
    mocks.loadAsyncImpl = (_url, manager) =>
      new Promise((_resolve, reject) => {
        rejectPendingLoad = reject;
        const origAbort = manager.abort;
        manager.abort = () => {
          origAbort();
          reject(new Error('Aborted by reduced motion'));
        };
      });

    cleanupScene = initCoastalScene(document, window, async () => ({
      mountCoastalScene,
    }));

    vi.advanceTimersByTime(1500);
    await vi.waitFor(() => expect(rejectPendingLoad).not.toBeNull());

    media.setMatches(true);
    await vi.waitFor(() => expect(mocks.loadingManagerAbort).toHaveBeenCalledTimes(1));
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
  });
});

describe('keyframed scroll choreography timeline and bounded mouse tilt', () => {
  it('evaluates hero entrance, dive roll/pulses/tint, plate settle, and finale turn deterministically in forward and reverse scroll', () => {
    const platePos = { x: 1.25, y: -0.1, z: 0 };
    const plateRestY = -0.02;
    const plateScale = 1.6;
    const heroFishScale = 1.55;
    const pose = createEmptyTimelinePose();

    // Clamped < 0 and hero entrance at 0.00 -> 0.02
    evaluateStoryTimeline(-0.5, true, platePos, plateRestY, plateScale, heroFishScale, pose);
    expect(pose.scale).toBeCloseTo(1.55 * 1.32, 5);
    expect(pose.waterOpacity).toBeCloseTo(1.0, 5);
    expect(pose.underwaterTint).toBe(0);
    expect(pose.swimWeight).toBe(1);

    evaluateStoryTimeline(0.02, true, platePos, plateRestY, plateScale, heroFishScale, pose);
    expect(pose.scale).toBeCloseTo(1.55, 5);

    // Dive beat (0.31 pulse 1 + tint rising; 0.42 restrained -34 deg roll)
    evaluateStoryTimeline(0.31, true, platePos, plateRestY, plateScale, heroFishScale, pose);
    expect(pose.scale).toBeCloseTo(1.55 * 1.24, 5);
    expect(pose.underwaterTint).toBeCloseTo(0.35, 5);
    expect(pose.underwaterCeilingOpacity).toBeGreaterThan(0.5);

    evaluateStoryTimeline(0.42, true, platePos, plateRestY, plateScale, heroFishScale, pose);
    expect(pose.rollRad).toBeCloseTo(MathUtils.degToRad(-34), 5);
    expect(pose.underwaterTint).toBeCloseTo(0.65, 5);

    // Rise & pulse 2 (0.55), arc to plate (0.68), then clear tint & plate settle (0.88..1.00)
    evaluateStoryTimeline(0.55, true, platePos, plateRestY, plateScale, heroFishScale, pose);
    expect(pose.plateAppear).toBeGreaterThan(0.5);

    evaluateStoryTimeline(0.68, true, platePos, plateRestY, plateScale, heroFishScale, pose);
    expect(pose.fishX).toBeCloseTo(platePos.x * 0.7, 5);
    expect(pose.fishY).toBeCloseTo(platePos.y + 0.26, 5);
    expect(pose.fishZ).toBeCloseTo(0.45, 5);

    evaluateStoryTimeline(1.5, true, platePos, plateRestY, plateScale, heroFishScale, pose);
    expect(pose.fishX).toBeCloseTo(platePos.x, 5);
    expect(pose.fishY).toBeCloseTo(plateRestY, 5);
    expect(pose.swimWeight).toBe(0);
    expect(pose.underwaterTint).toBe(0);
    expect(pose.waterOpacity).toBe(0);

    // Deterministic forward vs reverse scroll equality across all key story beats
    const samples = [0, 0.01, 0.12, 0.25, 0.36, 0.48, 0.62, 0.68, 0.78, 0.92, 1];
    const forward = samples.map((p) => {
      const out = createEmptyTimelinePose();
      evaluateStoryTimeline(p, true, platePos, plateRestY, plateScale, heroFishScale, out);
      return out;
    });
    const reverse = [...samples].reverse().map((p) => {
      const out = createEmptyTimelinePose();
      evaluateStoryTimeline(p, true, platePos, plateRestY, plateScale, heroFishScale, out);
      return out;
    });
    expect(reverse.reverse()).toEqual(forward);

    // Finale timeline entry & final turn toward viewer
    evaluateFinaleTimeline(0, true, heroFishScale, pose);
    expect(pose.finaleOpacity).toBe(1);
    expect(pose.underwaterTint).toBeCloseTo(0.8, 5);
    expect(pose.swimWeight).toBeCloseTo(0.85, 5);
    expect(pose.yawRad).toBeCloseTo(MathUtils.degToRad(-95), 5);

    evaluateFinaleTimeline(1, true, heroFishScale, pose);
    expect(pose.yawRad).toBeCloseTo(MathUtils.degToRad(-32), 5);
    expect(pose.underwaterTint).toBeCloseTo(0.85, 5);
    expect(pose.scale).toBeCloseTo(1.55 * 1.15, 5);

    const finaleForward = [0, 0.25, 0.6, 1].map((f) => {
      const out = createEmptyTimelinePose();
      evaluateFinaleTimeline(f, false, 1.08, out);
      return out;
    });
    const finaleReverse = [1, 0.6, 0.25, 0].map((f) => {
      const out = createEmptyTimelinePose();
      evaluateFinaleTimeline(f, false, 1.08, out);
      return out;
    });
    expect(finaleReverse.reverse()).toEqual(finaleForward);

    // Custom SceneTokens camera Z & Y values propagate into story and finale evaluations
    const customCamTokens = { heroZ: 7.0, catchZ: 4.5, finaleZ: 6.4, baseY: 0.25 };
    evaluateStoryTimeline(0, true, platePos, plateRestY, plateScale, heroFishScale, pose, customCamTokens);
    expect(pose.cameraZ).toBeCloseTo(7.0, 5);
    expect(pose.cameraY).toBeCloseTo(0.25, 5);
    evaluateStoryTimeline(1, true, platePos, plateRestY, plateScale, heroFishScale, pose, customCamTokens);
    expect(pose.cameraZ).toBeCloseTo(4.5, 5);
    evaluateFinaleTimeline(0, true, heroFishScale, pose, customCamTokens);
    expect(pose.cameraZ).toBeCloseTo(6.4, 5);
    evaluateFinaleTimeline(1, true, heroFishScale, pose, customCamTokens);
    expect(pose.cameraZ).toBeCloseTo(6.2, 5);
  });

  it('resolves story/curtain/finale domains, computes finale progress, and clamps mouse tilt <= 3 deg', () => {
    expect(resolveSceneDomain(240, 2600, 800)).toBe('story');
    expect(resolveSceneDomain(-40, 900, 800)).toBe('curtain');
    expect(resolveSceneDomain(-400, 600, 800)).toBe('finale');

    expect(computeFinaleScrollProgress(800, 800, 600, 400)).toBe(0);
    expect(computeFinaleScrollProgress(800, 300, 600, 400)).toBeCloseTo(0.5, 5);
    expect(computeFinaleScrollProgress(800, -200, 600, 400)).toBe(1);
    expect(computeFinaleScrollProgress(800, Number.NaN, 600, 400)).toBe(0);

    const maxRad = MathUtils.degToRad(3);
    const tilted = computeBoundedMouseTilt(5, -5, 3, 0, 0, 10, 0.1, true);
    expect(Math.abs(tilted.x)).toBeLessThanOrEqual(maxRad + 1e-6);
    expect(Math.abs(tilted.y)).toBeLessThanOrEqual(maxRad + 1e-6);
    expect(tilted.y).toBeLessThan(0);

    // Disabled on touch / reduced motion -> exact 0
    expect(computeBoundedMouseTilt(1, 1, 3, 0.04, 0.04, 10, 0.016, false)).toEqual({ x: 0, y: 0 });
  });
});

describe('hero planar mirror water', () => {
  it('generates procedural tileable normal maps, toggles reflector visibility off-hero, and disposes cleanly', () => {
    const tex = createProceduralWaveNormalMap(64, 0.4);
    expect(tex.wrapS).toBe(RepeatWrapping);
    expect(tex.wrapT).toBe(RepeatWrapping);
    expect(tex.colorSpace).toBe(NoColorSpace);
    expect(tex.image.width).toBe(64);
    tex.dispose();

    const water = createMirrorWater({
      isMobile: true,
      seaSurfaceColor: '#0e4a5c',
      seaRefractionColor: '#2d8ea0',
      seaCausticColor: '#b6e8f0',
      reflectivity: 0.58,
      flowSpeed: 0.018,
      causticStrength: 0.28,
    });

    const rt = water.reflector.getRenderTarget();
    expect(rt.width).toBe(256);
    expect(rt.height).toBe(256);

    const reflMat = water.reflector.material as ShaderMaterial;
    expect(reflMat.transparent).toBe(true);
    expect(reflMat.depthWrite).toBe(false);
    expect(reflMat.uniforms.tNormalMap0.value).toBe(water.normalMap0);
    expect(reflMat.uniforms.tNormalMap1.value).toBe(water.normalMap1);
    expect(reflMat.fragmentShader).toContain('uOpacity');
    expect(reflMat.fragmentShader).toContain('#include <tonemapping_fragment>');
    expect(reflMat.fragmentShader).toContain('#include <colorspace_fragment>');

    const ceilMat = water.ceilingMesh.material as ShaderMaterial;
    expect(ceilMat.side).toBe(BackSide);
    expect(ceilMat.uniforms.uCausticStrength.value).toBeCloseTo(0.28, 5);
    expect(ceilMat.fragmentShader).toContain('uCausticStrength');
    expect(ceilMat.fragmentShader).toContain('uOpacity');
    expect(ceilMat.fragmentShader).toContain('#include <tonemapping_fragment>');
    expect(ceilMat.fragmentShader).toContain('#include <colorspace_fragment>');

    // Hero visible, ceiling hidden, waterZ forwarded to group.position.z
    water.update(1.25, 0.9, 0, -0.35, 0.9);
    expect(water.group.visible).toBe(true);
    expect(water.reflector.visible).toBe(true);
    expect(water.ceilingMesh.visible).toBe(false);
    expect(water.group.position.y).toBeCloseTo(-0.35, 5);
    expect(water.group.position.z).toBeCloseTo(0.9, 5);
    expect(reflMat.uniforms.uTime.value).toBeCloseTo(1.25, 5);
    expect(reflMat.uniforms.uOpacity.value).toBeCloseTo(0.9, 5);

    // Dive: reflector off, underwater ceiling visible
    water.update(2.0, 0.0, 0.55, -0.35);
    expect(water.group.visible).toBe(true);
    expect(water.reflector.visible).toBe(false);
    expect(water.ceilingMesh.visible).toBe(true);
    expect(ceilMat.uniforms.uOpacity.value).toBeCloseTo(0.55, 5);

    // Off-hero / plated / finale: both hidden (zero reflection passes)
    water.update(3.0, 0.0, 0.0, -0.35);
    expect(water.group.visible).toBe(false);
    expect(water.reflector.visible).toBe(false);

    const reflectorDisposeSpy = vi.spyOn(water.reflector, 'dispose');
    const rtDisposeSpy = vi.spyOn(rt, 'dispose');
    const n0DisposeSpy = vi.spyOn(water.normalMap0, 'dispose');
    const n1DisposeSpy = vi.spyOn(water.normalMap1, 'dispose');
    const reflGeomDispose = vi.spyOn(water.reflector.geometry, 'dispose');
    const ceilGeomDispose = vi.spyOn(water.ceilingMesh.geometry, 'dispose');
    const reflMatDispose = vi.spyOn(reflMat, 'dispose');
    const ceilMatDispose = vi.spyOn(ceilMat, 'dispose');

    water.dispose();

    expect(reflectorDisposeSpy).toHaveBeenCalledTimes(1);
    expect(rtDisposeSpy).toHaveBeenCalledTimes(1);
    expect(n0DisposeSpy).toHaveBeenCalledTimes(1);
    expect(n1DisposeSpy).toHaveBeenCalledTimes(1);
    expect(reflGeomDispose).toHaveBeenCalledTimes(1);
    expect(ceilGeomDispose).toHaveBeenCalledTimes(1);
    expect(reflMatDispose).toHaveBeenCalledTimes(1);
    expect(ceilMatDispose).toHaveBeenCalledTimes(1);
  });

  it('projects mobile hero mirror reflections strictly inside PlaneGeometry(14, 10) above hero copy and clears text in finale corridors', () => {
    const mobileWater = getHeroWaterPlacement(false);
    const desktopWater = getHeroWaterPlacement(true);
    expect(desktopWater).toEqual({ y: -0.36, z: 0 });
    expect(mobileWater).toEqual({ y: -0.1, z: 0.9 });

    const mobileCam = new PerspectiveCamera(38, 390 / 844, 0.1, 45);
    mobileCam.position.set(0, 0.15, 6.2);
    mobileCam.lookAt(0, 0, 0);
    mobileCam.updateMatrixWorld();

    for (const t of [0, 0.02, 0.2]) {
      const kf = STORY_KEYFRAMES.find((k) => k.t === t)!;
      expect(kf).toBeDefined();

      // Fish center projects vertically above hero copy (ndcY > -0.35)
      const fishNdc = new Vector3(
        kf.fishPosMobile.x,
        kf.fishPosMobile.y,
        kf.fishPosMobile.z,
      ).project(mobileCam);
      expect(fishNdc.y).toBeGreaterThan(-0.35);

      // Reflected virtual fish across y = mobileWater.y
      const reflectedY = 2 * mobileWater.y - kf.fishPosMobile.y;
      const rayDy = reflectedY - mobileCam.position.y;
      const hitFactor = (mobileWater.y - mobileCam.position.y) / rayDy;
      expect(hitFactor).toBeGreaterThan(0);
      expect(hitFactor).toBeLessThan(1);

      const hitZ = mobileCam.position.z + (kf.fishPosMobile.z - mobileCam.position.z) * hitFactor;
      const planeDepth = 10;
      const uvY = 0.5 - (hitZ - mobileWater.z) / planeDepth;
      expect(uvY).toBeGreaterThanOrEqual(0.14);
      expect(uvY).toBeLessThanOrEqual(0.75);

      const edgeY = MathUtils.smoothstep(uvY, 0, 0.24) * (1 - MathUtils.smoothstep(uvY, 0.55, 1));
      expect(edgeY).toBeGreaterThan(0.1);
    }

    // Finale corridors clear #visit-title on desktop (f = 0.45) and sit above footer on both viewports (f = 1.0)
    const finaleMid = FINALE_KEYFRAMES.find((k) => k.t === 0.45)!;
    expect(finaleMid.fishPosDesktop.x).toBeGreaterThanOrEqual(1.0);
    expect(finaleMid.fishPosDesktop.y).toBeLessThan(0);

    const finaleEnd = FINALE_KEYFRAMES.find((k) => k.t === 1.0)!;
    expect(finaleEnd.fishPosDesktop.y).toBeLessThan(0);
    expect(finaleEnd.fishPosMobile.y).toBeGreaterThanOrEqual(0.5);
  });
});

describe('underwater finale module and backdrop loader', () => {
  it('overscans backdrop >= 1.18x across 375/390/768/1280, toggles rim lights from 0 to 28/22, and disposes cleanly', () => {
    const tex = new Texture();
    const texDisposeSpy = vi.spyOn(tex, 'dispose');

    const mobileFinale = createUnderwaterFinale({
      isMobile: true,
      backdropTexture: tex,
      edgeMaskColor: '#040e17',
      cyanColor: '#3cc8e0',
      violetColor: '#7a5ce0',
      raysColor: '#b6e8f0',
      shimmerOpacity: 0.42,
      raysOpacity: 0.36,
      cyanIntensity: 28,
      violetIntensity: 22,
    });

    expect(mobileFinale.particleCount).toBe(48);
    expect(mobileFinale.edgeMasks).toHaveLength(4);
    expect(mobileFinale.cyanRimLight.intensity).toBe(0);
    expect(mobileFinale.violetRimLight.intensity).toBe(0);
    expect(mobileFinale.group.visible).toBe(false);
    expect((mobileFinale.sunRaysMesh.material as ShaderMaterial).uniforms.uColor.value.getHexString()).toBe(
      'b6e8f0',
    );

    for (const [w, h] of [
      [375, 812],
      [390, 844],
      [768, 1024],
      [1280, 800],
    ]) {
      const cam = new PerspectiveCamera(38, w / h, 0.1, 45);
      cam.position.set(0, 0, 5.8);
      mobileFinale.resize(cam, 1.5);
      const dist = 5.8 - -4.5;
      const fh = 2 * Math.tan(MathUtils.degToRad(19)) * dist;
      const fw = fh * (w / h);
      expect(mobileFinale.backdropMesh.scale.x).toBeGreaterThanOrEqual(fw * 1.18 - 1e-4);
      expect(mobileFinale.backdropMesh.scale.y).toBeGreaterThanOrEqual(fh * 1.18 - 1e-4);
      if (w === 768 && h === 1024) {
        expect(mobileFinale.backdropMesh.scale.x).toBeGreaterThanOrEqual(fw * 1.22);
      }
    }

    // Activate finale
    mobileFinale.update(2.4, 1.0);
    expect(mobileFinale.group.visible).toBe(true);
    expect(mobileFinale.cyanRimLight.intensity).toBeCloseTo(28, 5);
    expect(mobileFinale.violetRimLight.intensity).toBeCloseTo(22, 5);
    expect((mobileFinale.shimmerMesh.material as ShaderMaterial).uniforms.uOpacity.value).toBeCloseTo(0.42, 5);
    expect((mobileFinale.sunRaysMesh.material as ShaderMaterial).uniforms.uOpacity.value).toBeCloseTo(0.36, 5);

    // Return to Story/Curtain -> rim lights return to 0 cleanly
    mobileFinale.update(3.0, 0);
    expect(mobileFinale.group.visible).toBe(false);
    expect(mobileFinale.cyanRimLight.intensity).toBe(0);
    expect(mobileFinale.violetRimLight.intensity).toBe(0);

    const desktopTex = new Texture();
    const desktopFinale = createUnderwaterFinale({
      isMobile: false,
      backdropTexture: desktopTex,
      edgeMaskColor: '#040e17',
      cyanColor: '#3cc8e0',
      violetColor: '#7a5ce0',
      raysColor: '#b6e8f0',
      shimmerOpacity: 0.42,
      raysOpacity: 0.36,
      cyanIntensity: 28,
      violetIntensity: 22,
    });
    expect(desktopFinale.particleCount).toBe(84);

    const pDispose = vi.spyOn(mobileFinale.particles.geometry, 'dispose');
    mobileFinale.dispose();
    desktopFinale.dispose();
    expect(texDisposeSpy).toHaveBeenCalledTimes(1);
    expect(pDispose).toHaveBeenCalledTimes(1);
  });

  it('falls back from AVIF to WebP and aborts cleanly without leaking textures', async () => {
    const origFetch = globalThis.fetch;
    const origCreateImageBitmap = (globalThis as { createImageBitmap?: unknown }).createImageBitmap;
    const closeSpy = vi.fn();

    try {
      const fetchMock = vi.fn(async (url: string) => {
        if (String(url).endsWith('.avif')) {
          return { ok: false, status: 404, blob: async () => new Blob() } as Response;
        }
        return { ok: true, status: 200, blob: async () => new Blob(['webp']) } as Response;
      });
      globalThis.fetch = fetchMock as unknown as typeof fetch;
      (globalThis as { createImageBitmap?: unknown }).createImageBitmap = vi.fn(async () => ({
        width: 1600,
        height: 1000,
        close: closeSpy,
      }));

      const tex = await loadFinaleBackdropTexture();
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[0][0]).toBe('/images/finale-sea-backdrop.avif');
      expect(fetchMock.mock.calls[1][0]).toBe('/images/finale-sea-backdrop.webp');
      expect(tex.colorSpace).toBe(SRGBColorSpace);
      tex.dispose();

      // Abort mid-decode disposes bitmap and rejects
      const ac = new AbortController();
      (globalThis as { createImageBitmap?: unknown }).createImageBitmap = vi.fn(async () => {
        ac.abort();
        return { width: 1600, height: 1000, close: closeSpy };
      });
      await expect(loadFinaleBackdropTexture(ac.signal)).rejects.toThrow(/Aborted/);
      expect(closeSpy).toHaveBeenCalledTimes(1);
    } finally {
      globalThis.fetch = origFetch;
      if (origCreateImageBitmap === undefined) {
        Reflect.deleteProperty(globalThis, 'createImageBitmap');
      } else {
        (globalThis as { createImageBitmap?: unknown }).createImageBitmap = origCreateImageBitmap;
      }
    }
  });

  it('uses portable GLSL ES 3.00 smoothstep(a < b) and non-negative pow() across all mirror water and underwater finale ShaderMaterials', () => {
    const tex = new Texture();
    const water = createMirrorWater({
      isMobile: false,
      seaSurfaceColor: '#0e4a5c',
      seaRefractionColor: '#071724',
      seaCausticColor: '#b6e8f0',
      reflectivity: 0.6,
      flowSpeed: 0.025,
      causticStrength: 0.24,
    });
    const finale = createUnderwaterFinale({
      isMobile: false,
      backdropTexture: tex,
      edgeMaskColor: '#040e17',
      cyanColor: '#3cc8e0',
      violetColor: '#7a5ce0',
      raysColor: '#b6e8f0',
      shimmerOpacity: 0.42,
      raysOpacity: 0.36,
      cyanIntensity: 28,
      violetIntensity: 22,
    });

    try {
      const reflectorMat = water.reflector.material as ShaderMaterial;
      const ceilingMat = water.ceilingMesh.material as ShaderMaterial;
      const edgeMats = finale.edgeMasks.map((m) => m.material as ShaderMaterial);
      const shimmerMat = finale.shimmerMesh.material as ShaderMaterial;
      const raysMat = finale.sunRaysMesh.material as ShaderMaterial;
      const particleMat = finale.particles.material as ShaderMaterial;

      const materials: Array<{ name: string; mat: ShaderMaterial }> = [
        { name: 'reflector', mat: reflectorMat },
        { name: 'ceilingMesh', mat: ceilingMat },
        ...edgeMats.map((mat, idx) => ({ name: `edgeMasks[${idx}]`, mat })),
        { name: 'shimmerMesh', mat: shimmerMat },
        { name: 'sunRaysMesh', mat: raysMat },
        { name: 'particles', mat: particleMat },
      ];

      let smoothstepCount = 0;
      const smoothstepRe = /smoothstep\(\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*,/g;
      const signedSquarePowRe = /pow\s*\([^;]*,\s*2\.0\s*\)/;

      for (const { name, mat } of materials) {
        expect(mat).toBeInstanceOf(ShaderMaterial);
        for (const [stage, src] of [
          ['vertexShader', mat.vertexShader],
          ['fragmentShader', mat.fragmentShader],
        ] as const) {
          expect(src, `${name}.${stage} signed square pow`).not.toMatch(signedSquarePowRe);
          for (const match of src.matchAll(smoothstepRe)) {
            smoothstepCount += 1;
            const edge0 = Number(match[1]);
            const edge1 = Number(match[2]);
            expect(edge0, `${name}.${stage} smoothstep(${edge0}, ${edge1})`).toBeLessThan(edge1);
          }
        }
      }

      expect(smoothstepCount).toBeGreaterThanOrEqual(10);
      expect(raysMat.fragmentShader).toContain('exp(-(offset * offset))');
      expect(raysMat.fragmentShader).not.toContain('pow(');
      expect(particleMat.fragmentShader).toContain('pow(max(1.0 - r2, 0.0), 1.8)');
      expect(reflectorMat.fragmentShader).toContain(
        'pow(1.0 - clamp(dot(viewDir, worldNormal), 0.0, 1.0), 3.0)',
      );
    } finally {
      water.dispose();
      finale.dispose();
    }
  });
});

describe('desktop-only EffectComposer post-processing', () => {
  it('enables post-processing only on fine-pointer desktop >= 768px and preserves alpha/order/disposal', () => {
    const fineWin = {
      innerWidth: 1280,
      matchMedia: vi.fn((q: string) => ({ matches: q === '(pointer: fine)' })),
    } as unknown as Window;
    expect(isDesktopPostProcessingEligible(fineWin)).toBe(true);

    const mobileWin = {
      innerWidth: 390,
      matchMedia: vi.fn(() => ({ matches: true })),
    } as unknown as Window;
    expect(isDesktopPostProcessingEligible(mobileWin)).toBe(false);

    const coarseWin = {
      innerWidth: 1280,
      matchMedia: vi.fn(() => ({ matches: false })),
    } as unknown as Window;
    expect(isDesktopPostProcessingEligible(coarseWin)).toBe(false);

    const fakeRenderer = {
      getPixelRatio: () => 1.5,
    } as unknown as WebGLRenderer;
    const scene = new Scene();
    const camera = new PerspectiveCamera(38, 16 / 10, 0.1, 45);
    const post = createPostProcessing(fakeRenderer, scene, camera, 1280, 800, {
      bloomStrength: 0.2,
      bloomRadius: 0.45,
      bloomThreshold: 0.9,
      filmGrainIntensity: 0.07,
      saturationBoost: 1.08,
    });

    expect(post.composer.passes).toEqual([
      post.renderPass,
      post.bloomPass,
      post.gradePass,
      post.outputPass,
    ]);
    expect(post.renderPass.clearAlpha).toBe(0);
    expect(post.bloomPass.strength).toBeCloseTo(0.2, 5);
    expect(post.bloomPass.threshold).toBeCloseTo(0.9, 5);
    expect(post.gradePass.uniforms.uFilmGrainIntensity.value).toBeCloseTo(0.07, 5);
    expect(post.gradePass.uniforms.uSaturationBoost.value).toBeCloseTo(1.08, 5);
    expect(CoastalGradeShader.fragmentShader).toContain('gl_FragColor = vec4(graded, baseAlpha);');
    expect(CoastalGradeShader.fragmentShader).toContain('grainMask * baseAlpha');

    const composerRenderSpy = vi.spyOn(post.composer, 'render').mockImplementation(() => {});
    const composerSizeSpy = vi.spyOn(post.composer, 'setSize');
    const composerDprSpy = vi.spyOn(post.composer, 'setPixelRatio');

    post.render(2.5);
    expect(post.gradePass.uniforms.uTime.value).toBeCloseTo(2.5, 5);
    expect(composerRenderSpy).toHaveBeenCalledTimes(1);

    post.setSize(1440, 900);
    expect(composerSizeSpy).toHaveBeenCalledWith(1440, 900);

    post.setPixelRatio(1.25);
    expect(composerDprSpy).toHaveBeenCalledWith(1.25);

    const renderDispose = vi.spyOn(post.renderPass, 'dispose');
    const bloomDispose = vi.spyOn(post.bloomPass, 'dispose');
    const gradeDispose = vi.spyOn(post.gradePass, 'dispose');
    const outputDispose = vi.spyOn(post.outputPass, 'dispose');
    const composerDispose = vi.spyOn(post.composer, 'dispose');

    post.dispose();
    expect(renderDispose).toHaveBeenCalledTimes(1);
    expect(bloomDispose).toHaveBeenCalledTimes(1);
    expect(gradeDispose).toHaveBeenCalledTimes(1);
    expect(outputDispose).toHaveBeenCalledTimes(1);
    expect(composerDispose).toHaveBeenCalledTimes(1);
  });
});

describe('adaptive resolution scaling and 30 fps runtime safety net', () => {
  it('caps DPR at 1.5 mobile / 2.0 desktop, steps down below 50 fps to 0.75 floor, and triggers safety net after 3s < 30 fps', () => {
    expect(computeMaxRenderScale(3, 390)).toBe(1.5);
    expect(computeMaxRenderScale(3, 1280)).toBe(2.0);
    expect(buildRenderScaleLadder(2.0)).toEqual([2, 1.5, 1.25, 1, 0.85, 0.75]);
    expect(buildRenderScaleLadder(1.5)).toEqual([1.5, 1.25, 1, 0.85, 0.75]);

    const scaleChanges: number[] = [];
    const fallbackSpy = vi.fn();
    const ctrl = createAdaptiveResolutionController({
      rawDpr: 3,
      viewportWidth: 390,
      onScaleChange: (s) => scaleChanges.push(s),
      onPerformanceFallback: fallbackSpy,
    });

    expect(ctrl.getScale()).toBe(1.5);
    expect(ctrl.getMaxScale()).toBe(1.5);

    // First warm-up frame is ignored
    ctrl.recordFrame(0.5);
    expect(scaleChanges).toEqual([]);

    // Feed 40 fps frames (25ms each) with cooldown windows to step all the way down to 0.75
    for (let step = 0; step < 5; step++) {
      for (let f = 0; f < 42; f++) {
        ctrl.recordFrame(0.025);
      }
      // Advance 1.6s of fast frames to clear cooldown
      for (let f = 0; f < 100; f++) {
        ctrl.recordFrame(0.016);
      }
    }
    expect(scaleChanges).toEqual([1.25, 1, 0.85, 0.75]);
    expect(ctrl.getScale()).toBe(0.75);
    expect(fallbackSpy).not.toHaveBeenCalled();

    // Pause/resume resets active sampling window without false trigger
    ctrl.recordFrame(0.05);
    ctrl.resetWindow();
    ctrl.recordFrame(0.5); // ignored as warm-up

    // Two seconds < 30 fps (20 fps = 50ms) then recovery >= 30 fps resets safety-net timer
    for (let w = 0; w < 2; w++) {
      for (let f = 0; f < 21; f++) {
        ctrl.recordFrame(0.05);
      }
    }
    expect(fallbackSpy).not.toHaveBeenCalled();
    for (let f = 0; f < 40; f++) {
      ctrl.recordFrame(0.025); // 40 fps recovers
    }
    expect(fallbackSpy).not.toHaveBeenCalled();

    // Sustained < 30 fps for >= 3000ms at 0.75 floor triggers fallback once
    for (let w = 0; w < 4; w++) {
      for (let f = 0; f < 21; f++) {
        ctrl.recordFrame(0.05);
      }
    }
    expect(fallbackSpy).toHaveBeenCalledTimes(1);

    // Resize from desktop 2.0 down to mobile 1.5 clamps active scale <= 1.5
    const desktopCtrl = createAdaptiveResolutionController({
      rawDpr: 3,
      viewportWidth: 1280,
      onScaleChange: () => {},
      onPerformanceFallback: () => {},
    });
    expect(desktopCtrl.getScale()).toBe(2.0);
    desktopCtrl.updateViewport(3, 390);
    expect(desktopCtrl.getMaxScale()).toBe(1.5);
    expect(desktopCtrl.getScale()).toBeLessThanOrEqual(1.5);
  });

  it('wires onPerformanceFallback from initCoastalScene to clean fallback state transition', async () => {
    vi.useFakeTimers();
    mockProbeCanvas('webgl2');
    Reflect.deleteProperty(window, 'requestIdleCallback');

    let capturedFallback: (() => void) | undefined;
    const destroySpy = vi.fn();

    cleanupScene = initCoastalScene(document, window, async () => ({
      mountCoastalScene: async (_doc, _win, _signal, onPerformanceFallback) => {
        capturedFallback = onPerformanceFallback;
        document.documentElement.dataset.sceneState = 'active';
        return { destroy: destroySpy };
      },
    }));

    vi.advanceTimersByTime(1500);
    await vi.waitFor(() => expect(document.documentElement.dataset.sceneState).toBe('active'));
    expect(typeof capturedFallback).toBe('function');

    capturedFallback?.();
    expect(destroySpy).toHaveBeenCalledTimes(1);
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
  });

  it('keeps plateGroup and fishRig world positions invariant to mouse tilt at p = 1.0 and ignores touch pointerType', async () => {
    mockReducedMotion(false, true);
    mockSceneLayoutRects(1280, 800);

    // Position #catch at top = 80 so computeStoryTarget() evaluates to p = 1.0 (settled on plate)
    const catchEl = document.querySelector<HTMLElement>('#catch')!;
    vi.spyOn(catchEl, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 80,
      right: 1280,
      bottom: 680,
      width: 1280,
      height: 600,
      x: 0,
      y: 80,
      toJSON: () => ({}),
    });

    const fishAsset = createFakeRiggedFishGltf();
    const plateAsset = createFakeGltf(false);
    mocks.loadAsyncImpl = async (url) =>
      url === '/models/sea-bream-rigged.glb' ? fishAsset.gltf : plateAsset.gltf;

    const controller = await mountCoastalScene(document, window);
    expect(controller).not.toBeNull();

    const renderer = mocks.instances[0];
    const loopFn = renderer.setAnimationLoop.mock.calls[0][0] as () => void;

    // Baseline untilted frame at Catch of the Day
    loopFn();
    const cam = renderer.render.mock.calls.find(
      (args): args is [unknown, PerspectiveCamera] => args[1] instanceof PerspectiveCamera,
    )?.[1];
    expect(cam).toBeInstanceOf(PerspectiveCamera);

    const fishRig = fishAsset.skMesh.parent?.parent?.parent as Group;
    const plateGroup = plateAsset.gltf.scene.parent?.parent as Group;
    const baselinePlatePos = plateGroup.position.clone();
    const baselineFishPos = fishRig.position.clone();
    const baselineCamRotX = cam!.rotation.x;
    const baselineCamRotY = cam!.rotation.y;
    expect(baselineCamRotY).toBeCloseTo(0, 6);

    // 1. Touch pointermove on hybrid fine-pointer device must keep 0 deg camera tilt
    const touchMove = new Event('pointermove') as PointerEvent;
    Object.defineProperties(touchMove, {
      pointerType: { value: 'touch' },
      clientX: { value: 1280 },
      clientY: { value: 0 },
    });
    window.dispatchEvent(touchMove);
    for (let i = 0; i < 6; i++) {
      loopFn();
    }
    expect(cam!.rotation.x).toBeCloseTo(baselineCamRotX, 6);
    expect(cam!.rotation.y).toBeCloseTo(0, 6);
    expect(plateGroup.position.x).toBeCloseTo(baselinePlatePos.x, 5);
    expect(fishRig.position.x).toBeCloseTo(baselineFishPos.x, 5);

    // 2. Mouse pointermove tilts camera <= 3 deg while plateGroup and fishRig stay stationary
    const mouseMove = new Event('pointermove') as PointerEvent;
    Object.defineProperties(mouseMove, {
      pointerType: { value: 'mouse' },
      clientX: { value: 1280 },
      clientY: { value: 0 },
    });
    window.dispatchEvent(mouseMove);
    for (let i = 0; i < 6; i++) {
      loopFn();
    }
    const maxTiltRad = MathUtils.degToRad(3);
    expect(Math.abs(cam!.rotation.y)).toBeGreaterThan(0.005);
    expect(Math.abs(cam!.rotation.y)).toBeLessThanOrEqual(maxTiltRad + 1e-5);
    expect(plateGroup.position.x).toBeCloseTo(baselinePlatePos.x, 5);
    expect(plateGroup.position.y).toBeCloseTo(baselinePlatePos.y, 5);
    expect(plateGroup.position.z).toBeCloseTo(baselinePlatePos.z, 5);
    expect(fishRig.position.x).toBeCloseTo(baselineFishPos.x, 5);
    expect(fishRig.position.y).toBeCloseTo(baselineFishPos.y, 5);
    expect(fishRig.position.z).toBeCloseTo(baselineFishPos.z, 5);

    controller?.destroy();
  });

  it('disposes unattached GLTF skeletons, textures, and ImageBitmap on partial load failure, post-load abort, and mid-setup error', async () => {
    // 1. Partial load failure: rigged fish & backdrop resolve (allocating ImageBitmap), then plate GLB rejects
    mockSceneLayoutRects(1280, 800);
    const partialFish = createFakeRiggedFishGltf();
    const { closeSpy: partialCloseSpy } = installMockBackdropFetch(false);
    let resolveBackdropCreated!: () => void;
    const backdropCreated = new Promise<void>((resolve) => {
      resolveBackdropCreated = resolve;
    });
    const origCreateBitmap = (
      globalThis as unknown as { createImageBitmap?: () => Promise<unknown> }
    ).createImageBitmap!;
    (globalThis as { createImageBitmap?: unknown }).createImageBitmap = vi.fn(async () => {
      const bm = await origCreateBitmap();
      resolveBackdropCreated();
      return bm;
    });
    mocks.loadAsyncImpl = async (url) => {
      if (url === '/models/sea-bream-rigged.glb') {
        return partialFish.gltf;
      }
      await backdropCreated;
      throw new Error('404 plate');
    };
    const partialRes = await mountCoastalScene(document, window);
    expect(partialRes).toBeNull();
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
    expect(partialFish.spies.skeletonDisposeSpy).toHaveBeenCalledTimes(1);
    expect(partialFish.spies.geomDisposeSpy).toHaveBeenCalledTimes(1);
    expect(partialFish.spies.texDisposeSpy).toHaveBeenCalledTimes(1);
    expect(partialCloseSpy).toHaveBeenCalledTimes(1);

    // 2. Post-load abort right after assets resolve (including allocated ImageBitmap)
    document.body.innerHTML = renderPageHtml(site, menu);
    mockSceneLayoutRects(1280, 800);
    const abortFish = createFakeRiggedFishGltf();
    const abortPlate = createFakeGltf(false);
    const { closeSpy: abortCloseSpy } = installMockBackdropFetch(false);
    let resolveAbortBackdrop!: () => void;
    const abortBackdropCreated = new Promise<void>((resolve) => {
      resolveAbortBackdrop = resolve;
    });
    const origAbortBitmap = (
      globalThis as unknown as { createImageBitmap?: () => Promise<unknown> }
    ).createImageBitmap!;
    (globalThis as { createImageBitmap?: unknown }).createImageBitmap = vi.fn(async () => {
      const bm = await origAbortBitmap();
      resolveAbortBackdrop();
      return bm;
    });
    const ac = new AbortController();
    mocks.loadAsyncImpl = async (url) => {
      if (url === '/models/sea-bream-rigged.glb') {
        return abortFish.gltf;
      }
      await abortBackdropCreated;
      ac.abort();
      return abortPlate.gltf;
    };
    const abortedRes = await mountCoastalScene(document, window, ac.signal);
    expect(abortedRes).toBeNull();
    expect(abortFish.spies.skeletonDisposeSpy).toHaveBeenCalledTimes(1);
    expect(abortPlate.spies.geomDisposeSpy).toHaveBeenCalledTimes(1);
    expect(abortCloseSpy).toHaveBeenCalledTimes(1);

    // 3. Mid-setup error (compileAsync rejects after fish/plate/finale created)
    document.body.innerHTML = renderPageHtml(site, menu);
    mockSceneLayoutRects(1280, 800);
    const setupFish = createFakeRiggedFishGltf();
    const setupPlate = createFakeGltf(false);
    const { closeSpy: setupCloseSpy } = installMockBackdropFetch(false);
    mocks.loadAsyncImpl = async (url) =>
      url === '/models/sea-bream-rigged.glb' ? setupFish.gltf : setupPlate.gltf;
    const origCompile = mocks.instances;
    const compileFailCtrl = mountCoastalScene(document, window);
    // Reject compileAsync on the newly pushed renderer instance
    await vi.waitFor(() => expect(origCompile.length).toBeGreaterThan(2));
    origCompile[origCompile.length - 1].compileAsync.mockRejectedValueOnce(new Error('Shader compile failed'));
    const setupRes = await compileFailCtrl;
    expect(setupRes).toBeNull();
    expect(document.documentElement.dataset.sceneState).toBe('fallback');
    expect(setupFish.spies.skeletonDisposeSpy).toHaveBeenCalledTimes(1);
    expect(setupCloseSpy).toHaveBeenCalledTimes(1);
  });

  it('activates the 30 fps / 3 s runtime safety net by default on / when frames stay slow', async () => {
    mockSceneLayoutRects(390, 844);
    mocks.loadAsyncImpl = async (url) =>
      url === '/models/sea-bream-rigged.glb'
        ? createFakeRiggedFishGltf().gltf
        : createFakeGltf(false).gltf;

    const fallbackSpy = vi.fn();
    const controller = await mountCoastalScene(document, window, undefined, fallbackSpy);
    expect(controller).not.toBeNull();

    const renderer = mocks.instances[0];
    const loopFn = renderer.setAnimationLoop.mock.calls[0][0] as () => void;

    // Warm up + step down from 1.0 -> 0.85 -> 0.75 at 20 fps (0.05s), then sustain < 30 fps for > 3s
    mocks.timerGetDelta.mockReturnValue(0.05);
    for (let i = 0; i < 200; i++) {
      if (fallbackSpy.mock.calls.length > 0) {
        break;
      }
      loopFn();
    }
    expect(fallbackSpy).toHaveBeenCalledTimes(1);
    controller?.destroy();
  });
});
