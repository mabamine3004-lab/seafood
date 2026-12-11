export type FallbackReason =
  | 'reduced-motion'
  | 'save-data'
  | 'low-memory'
  | 'low-cores'
  | 'no-webgl';

export interface SceneEligibilityResult {
  eligible: boolean;
  reason?: FallbackReason;
}

export interface CoastalSceneController {
  destroy(): void;
}

export interface CoastalSceneModule {
  mountCoastalScene(
    doc: Document,
    win: Window,
    signal?: AbortSignal,
  ): Promise<CoastalSceneController | null>;
}

interface NavigatorWithCapabilities extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
  };
}

const DEFAULT_IDLE_TIMEOUT_MS = 1500;

/** Parses a CSS duration string (`"1500ms"`, `"1.5s"`, or unitless ms) into milliseconds. */
export function parseCssDurationMs(raw: string, fallback: number): number {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) {
    return fallback;
  }
  const value = Number.parseFloat(trimmed);
  if (!Number.isFinite(value) || value < 0) {
    return fallback;
  }
  if (trimmed.endsWith('ms')) {
    return value;
  }
  if (trimmed.endsWith('s')) {
    return value * 1000;
  }
  return value;
}

/** Evaluates synchronously whether the current environment is eligible for the 3D scene. */
export function evaluate3DEligibility(
  win: Window,
  nav: Navigator,
  doc: Document,
): SceneEligibilityResult {
  const reducedMotion =
    typeof win.matchMedia === 'function' &&
    win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    return { eligible: false, reason: 'reduced-motion' };
  }

  const capNav = nav as NavigatorWithCapabilities;
  if (capNav.connection?.saveData === true) {
    return { eligible: false, reason: 'save-data' };
  }

  if (typeof capNav.deviceMemory === 'number' && capNav.deviceMemory <= 2) {
    return { eligible: false, reason: 'low-memory' };
  }

  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) {
    return { eligible: false, reason: 'low-cores' };
  }

  try {
    const probeCanvas = doc.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') ??
      probeCanvas.getContext('webgl');
    if (!gl) {
      return { eligible: false, reason: 'no-webgl' };
    }
    try {
      (gl as WebGLRenderingContext).getExtension?.('WEBGL_lose_context')?.loseContext?.();
    } catch {
      // Ignore cleanup errors on synthetic probe contexts.
    }
    return { eligible: true };
  } catch {
    return { eligible: false, reason: 'no-webgl' };
  }
}

/**
 * Computes normalized [0, 1] scroll progress from the hero ocean top to the
 * Catch of the Day plated settle position, clamped cleanly at both ends.
 */
export function computeStoryScrollProgress(
  heroHeight: number,
  catchTop: number,
  settleTop: number,
): number {
  if (!Number.isFinite(heroHeight) || !Number.isFinite(catchTop) || !Number.isFinite(settleTop)) {
    return 0;
  }
  const span = heroHeight - settleTop;
  if (span <= 0) {
    return catchTop <= settleTop ? 1 : 0;
  }
  const raw = (heroHeight - catchTop) / span;
  return Math.min(1, Math.max(0, raw));
}

/**
 * Schedules a single deferred callback triggered only after both the window
 * `load` event AND hero entrance settlement complete (or after a post-load
 * fallback timeout), or immediately upon the visitor's first scroll event.
 */
export function scheduleDeferredSceneLoad(
  win: Window,
  onTrigger: () => void,
  idleTimeoutMs = DEFAULT_IDLE_TIMEOUT_MS,
  doc: Document = win.document,
): () => void {
  const safeTimeout =
    Number.isFinite(idleTimeoutMs) && idleTimeoutMs >= 0
      ? idleTimeoutMs
      : DEFAULT_IDLE_TIMEOUT_MS;
  const heroSection = doc.querySelector<HTMLElement>('#home');
  const heroActions = heroSection?.querySelector<HTMLElement>('.hero-actions') ?? null;

  let settled = false;
  let pageLoaded = doc.readyState === 'complete';
  let heroSettled = !heroSection || heroSection.classList.contains('is-hero-settled');
  let timerHandle: number | null = null;
  let paintTimerHandle: number | null = null;
  let rafHandle: number | null = null;

  const clearScheduled = () => {
    if (timerHandle !== null) {
      win.clearTimeout(timerHandle);
      timerHandle = null;
    }
    if (paintTimerHandle !== null) {
      win.clearTimeout(paintTimerHandle);
      paintTimerHandle = null;
    }
    if (rafHandle !== null && typeof win.cancelAnimationFrame === 'function') {
      win.cancelAnimationFrame(rafHandle);
      rafHandle = null;
    }
  };

  const detachListeners = () => {
    win.removeEventListener('scroll', onScroll);
    win.removeEventListener('load', onWindowLoad);
    heroSection?.removeEventListener('coastal:hero-settled', onHeroSettled);
    heroSection?.removeEventListener('focusin', onHeroSettled);
    heroActions?.removeEventListener('animationend', onHeroActionsAnimationEnd);
  };

  const cancel = () => {
    clearScheduled();
    detachListeners();
  };

  function trigger() {
    if (settled) {
      return;
    }
    settled = true;
    cancel();
    onTrigger();
  }

  function scheduleAfterPaint() {
    if (settled || paintTimerHandle !== null || rafHandle !== null) {
      return;
    }
    if (timerHandle !== null) {
      win.clearTimeout(timerHandle);
      timerHandle = null;
    }
    if (typeof win.requestAnimationFrame === 'function') {
      rafHandle = win.requestAnimationFrame(() => {
        rafHandle = null;
        if (!settled) {
          paintTimerHandle = win.setTimeout(trigger, 0);
        }
      });
    } else {
      paintTimerHandle = win.setTimeout(trigger, 0);
    }
  }

  function evaluateGate() {
    if (settled || !pageLoaded) {
      return;
    }
    if (heroSettled) {
      scheduleAfterPaint();
      return;
    }
    if (timerHandle === null) {
      timerHandle = win.setTimeout(trigger, safeTimeout);
    }
  }

  function onScroll() {
    trigger();
  }

  function onWindowLoad() {
    pageLoaded = true;
    evaluateGate();
  }

  function onHeroSettled() {
    if (heroSettled) {
      return;
    }
    heroSettled = true;
    heroSection?.removeEventListener('coastal:hero-settled', onHeroSettled);
    heroSection?.removeEventListener('focusin', onHeroSettled);
    heroActions?.removeEventListener('animationend', onHeroActionsAnimationEnd);
    evaluateGate();
  }

  function onHeroActionsAnimationEnd(event: AnimationEvent) {
    if (event.target === heroActions && (!event.animationName || event.animationName === 'hero-enter')) {
      onHeroSettled();
    }
  }

  win.addEventListener('scroll', onScroll, { passive: true, once: true });

  if (!heroSettled) {
    heroSection?.addEventListener('coastal:hero-settled', onHeroSettled, { once: true });
    heroSection?.addEventListener('focusin', onHeroSettled, { once: true });
    heroActions?.addEventListener('animationend', onHeroActionsAnimationEnd);
  }

  if (!pageLoaded) {
    win.addEventListener('load', onWindowLoad, { once: true });
  } else {
    evaluateGate();
  }

  return () => {
    settled = true;
    cancel();
  };
}

function readIdleTimeoutMs(doc: Document, win: Window): number {
  if (typeof win.getComputedStyle !== 'function') {
    return DEFAULT_IDLE_TIMEOUT_MS;
  }
  const raw = win
    .getComputedStyle(doc.documentElement)
    .getPropertyValue('--motion-scene-idle-timeout');
  return parseCssDurationMs(raw, DEFAULT_IDLE_TIMEOUT_MS);
}

/**
 * Evaluates 3D scene eligibility synchronously and defers loading the Three.js
 * scene bundle until window load and hero entrance settlement complete (with a
 * post-load fallback timeout) or the visitor starts scrolling.
 */
export function initCoastalScene(
  doc: Document = document,
  win: Window = window,
  loadScene: () => Promise<CoastalSceneModule> = () => import('./scene/coastalScene'),
): () => void {
  const root = doc.documentElement;
  const eligibility = evaluate3DEligibility(win, win.navigator, doc);

  if (!eligibility.eligible) {
    root.dataset.sceneState = 'fallback';
    return () => {};
  }

  root.dataset.sceneState = 'loading';

  let disposed = false;
  let cancelDeferred: (() => void) | null = null;
  let controller: CoastalSceneController | null = null;
  const abortController = typeof AbortController === 'function' ? new AbortController() : null;

  const motionQuery =
    typeof win.matchMedia === 'function'
      ? win.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  const fallback = () => {
    disposed = true;
    cancelDeferred?.();
    cancelDeferred = null;
    abortController?.abort();
    if (controller) {
      const activeController = controller;
      controller = null;
      try {
        activeController.destroy();
      } catch {
        // Ignore teardown errors during fallback transition.
      }
    }
    root.dataset.sceneState = 'fallback';
  };

  const onMotionChange = (event: MediaQueryListEvent) => {
    if (event.matches) {
      fallback();
    }
  };

  motionQuery?.addEventListener?.('change', onMotionChange);

  const startMount = async () => {
    if (disposed || motionQuery?.matches) {
      fallback();
      return;
    }

    try {
      const mod = await loadScene();
      if (disposed || motionQuery?.matches) {
        fallback();
        return;
      }
      const mounted = await mod.mountCoastalScene(doc, win, abortController?.signal);
      if (disposed || motionQuery?.matches) {
        mounted?.destroy();
        fallback();
        return;
      }
      if (!mounted) {
        fallback();
        return;
      }
      controller = mounted;
    } catch {
      fallback();
    }
  };

  const idleTimeoutMs = readIdleTimeoutMs(doc, win);
  cancelDeferred = scheduleDeferredSceneLoad(
    win,
    () => {
      void startMount();
    },
    idleTimeoutMs,
    doc,
  );

  return () => {
    motionQuery?.removeEventListener?.('change', onMotionChange);
    fallback();
  };
}
