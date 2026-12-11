export type MotionDriver = 'css-timeline' | 'raf' | 'static';
export type FishRouteVariant = 'compact' | 'tablet' | 'desktop';

export interface ParallaxCaps {
  sea: number;
  wave: number;
  copy: number;
  aboutPrimary: number;
  aboutSecondary: number;
}

export interface WaveParams {
  restingOpacity: number;
  leapOpacity: number;
  leapLift: number;
  leapScale: number;
}

export interface FishWaypoint {
  stop: number;
  x: string;
  y: string;
  rotate?: number;
  scale?: number;
  opacity?: number;
}

export interface FishRouteTokens {
  compactScale: number;
  compact: FishWaypoint[];
  tablet: FishWaypoint[];
  desktop: FishWaypoint[];
}

export interface FishState {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  opacity: number;
  route: FishRouteVariant;
}

export interface WaveState {
  y: number;
  scaleY: number;
  opacity: number;
}

const DEFAULT_PARALLAX_CAPS: ParallaxCaps = {
  sea: 48,
  wave: 16,
  copy: -24,
  aboutPrimary: 16,
  aboutSecondary: 22,
};

const DEFAULT_WAVE_PARAMS: WaveParams = {
  restingOpacity: 0.42,
  leapOpacity: 0.82,
  leapLift: -8,
  leapScale: 1.06,
};

const DEFAULT_FISH_TOKENS: FishRouteTokens = {
  compactScale: 0.9,
  compact: [
    { stop: 0, x: '16vw', y: '-108svh', opacity: 1 },
    { stop: 0.25, x: '22vw', y: '-112svh', opacity: 1 },
    { stop: 0.28, x: '20vw', y: '-108svh', opacity: 1 },
    { stop: 0.31, x: '18vw', y: '-100svh', opacity: 0 },
    { stop: 0.41, x: '14vw', y: '-62svh', opacity: 0 },
    { stop: 0.44, x: '10vw', y: '-60svh', opacity: 1 },
    { stop: 0.5, x: '6vw', y: '-60svh', opacity: 1 },
    { stop: 0.75, x: '-8vw', y: '-59svh', opacity: 1 },
    { stop: 0.78, x: '-9vw', y: '-58svh', opacity: 1 },
    { stop: 0.81, x: '-8vw', y: '-54svh', opacity: 0 },
    { stop: 0.91, x: '-4vw', y: '-8svh', opacity: 0 },
    { stop: 0.94, x: '-2vw', y: '-4svh', opacity: 1 },
    { stop: 1, x: '0px', y: '0px', opacity: 1 },
  ],
  tablet: [
    { stop: 0, x: '0px', y: '-68svh', rotate: -14, opacity: 1 },
    { stop: 0.25, x: '5vw', y: '-56svh', rotate: 10, opacity: 1 },
    { stop: 0.5, x: '11vw', y: '-40svh', rotate: 20, opacity: 1 },
    { stop: 0.75, x: '5vw', y: '-20svh', rotate: 12, opacity: 1 },
    { stop: 1, x: '0px', y: '0px', rotate: 0, opacity: 1 },
  ],
  desktop: [
    { stop: 0, x: '-6vw', y: '-102svh', rotate: -14, opacity: 1 },
    { stop: 0.25, x: '-2vw', y: '-86svh', rotate: 10, opacity: 1 },
    { stop: 0.5, x: '2vw', y: '-60svh', rotate: 22, opacity: 1 },
    { stop: 0.75, x: '2.5vw', y: '-30svh', rotate: 14, opacity: 1 },
    { stop: 1, x: '0px', y: '0px', rotate: 0, opacity: 1 },
  ],
};

/** Clamps normalized scroll progress into [0, 1]. */
export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}

/** Selects CSS scroll-driven timelines, rAF fallback, or static mode. */
export function selectMotionDriver(win: Window, reducedMotion: boolean): MotionDriver {
  if (reducedMotion) {
    return 'static';
  }

  const cssSupports = (
    win as unknown as { CSS?: { supports?: (property: string, value?: string) => boolean } }
  ).CSS?.supports;

  if (
    typeof cssSupports === 'function' &&
    cssSupports('animation-timeline', 'view()') &&
    cssSupports('animation-range', 'entry 0% entry 100%') &&
    cssSupports('timeline-scope', '--hero-tl')
  ) {
    return 'css-timeline';
  }

  if (typeof win.requestAnimationFrame === 'function') {
    return 'raf';
  }

  return 'static';
}

/** Computes clamped pixel offsets for the three hero parallax layers. */
export function computeHeroParallaxOffsets(
  progress: number,
  caps: Pick<ParallaxCaps, 'sea' | 'wave' | 'copy'> = DEFAULT_PARALLAX_CAPS,
): { seaY: number; waveY: number; copyY: number } {
  const p = clampProgress(progress);
  return {
    seaY: p * caps.sea || 0,
    waveY: p * caps.wave || 0,
    copyY: p * caps.copy || 0,
  };
}

/** Computes clamped symmetrical depth offset for an About image frame. */
export function computeAboutParallaxOffset(progress: number, cap: number): number {
  const p = clampProgress(progress);
  return (-1 + 2 * p) * cap;
}

/** Computes the finite wave leap transform and opacity for Catch timeline progress. */
export function computeWaveState(
  progress: number,
  params: WaveParams = DEFAULT_WAVE_PARAMS,
): WaveState {
  const p = clampProgress(progress);
  if (p <= 0.1) {
    return { y: 0, scaleY: 1, opacity: params.restingOpacity };
  }
  if (p <= 0.24) {
    const t = (p - 0.1) / 0.14;
    return {
      y: params.leapLift * t,
      scaleY: 1 + (params.leapScale - 1) * t,
      opacity: params.restingOpacity + (params.leapOpacity - params.restingOpacity) * t,
    };
  }
  if (p <= 0.38) {
    const t = (p - 0.24) / 0.14;
    return {
      y: params.leapLift * (1 - t),
      scaleY: params.leapScale + (1 - params.leapScale) * t,
      opacity: params.leapOpacity + (params.restingOpacity - params.leapOpacity) * t,
    };
  }
  if (p <= 0.56) {
    return { y: 0, scaleY: 1, opacity: params.restingOpacity };
  }
  if (p <= 0.66) {
    const t = (p - 0.56) / 0.1;
    return { y: 0, scaleY: 1, opacity: params.restingOpacity * (1 - t) };
  }
  return { y: 0, scaleY: 1, opacity: 0 };
}

function resolveCssLength(value: string, viewportWidth: number, viewportHeight: number): number {
  const trimmed = value.trim();
  const numeric = Number.parseFloat(trimmed);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  if (trimmed.endsWith('vw')) {
    return (numeric / 100) * viewportWidth;
  }
  if (trimmed.endsWith('svh') || trimmed.endsWith('vh')) {
    return (numeric / 100) * viewportHeight;
  }
  if (trimmed.endsWith('rem')) {
    return numeric * 16;
  }
  return numeric;
}

/** Computes clamped fish coordinates, rotation, scale, opacity, and route variant. */
export function computeFishState(
  progress: number,
  viewportWidth: number,
  viewportHeight: number,
  tokens: FishRouteTokens = DEFAULT_FISH_TOKENS,
): FishState {
  const p = clampProgress(progress);
  const route: FishRouteVariant =
    viewportWidth >= 1200 ? 'desktop' : viewportWidth >= 768 ? 'tablet' : 'compact';
  const waypoints = tokens[route];
  const baseScale = route === 'compact' ? tokens.compactScale : 1;

  let prev = waypoints[0];
  let next = waypoints[waypoints.length - 1];
  for (let index = 0; index < waypoints.length - 1; index += 1) {
    if (p >= waypoints[index].stop && p <= waypoints[index + 1].stop) {
      prev = waypoints[index];
      next = waypoints[index + 1];
      break;
    }
  }

  const span = next.stop - prev.stop;
  const t = span > 0 ? (p - prev.stop) / span : 0;
  const x0 = resolveCssLength(prev.x, viewportWidth, viewportHeight);
  const x1 = resolveCssLength(next.x, viewportWidth, viewportHeight);
  const y0 = resolveCssLength(prev.y, viewportWidth, viewportHeight);
  const y1 = resolveCssLength(next.y, viewportWidth, viewportHeight);
  const r0 = prev.rotate ?? 0;
  const r1 = next.rotate ?? 0;
  const o0 = prev.opacity ?? 1;
  const o1 = next.opacity ?? 1;
  const s0 = prev.scale ?? baseScale;
  const s1 = next.scale ?? baseScale;

  return {
    x: x0 + (x1 - x0) * t,
    y: y0 + (y1 - y0) * t,
    rotate: r0 + (r1 - r0) * t,
    scale: s0 + (s1 - s0) * t,
    opacity: o0 + (o1 - o0) * t,
    route,
  };
}

function readTokenNumber(styles: CSSStyleDeclaration | null, name: string, fallback: number): number {
  if (!styles) {
    return fallback;
  }
  const raw = styles.getPropertyValue(name).trim();
  if (!raw) {
    return fallback;
  }
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readTokenString(styles: CSSStyleDeclaration | null, name: string, fallback: string): string {
  if (!styles) {
    return fallback;
  }
  const raw = styles.getPropertyValue(name).trim();
  return raw || fallback;
}

function readMotionConfig(doc: Document, win: Window) {
  const styles = typeof win.getComputedStyle === 'function' ? win.getComputedStyle(doc.documentElement) : null;
  const caps: ParallaxCaps = {
    sea: readTokenNumber(styles, '--motion-parallax-sea-cap', DEFAULT_PARALLAX_CAPS.sea),
    wave: readTokenNumber(styles, '--motion-parallax-wave-cap', DEFAULT_PARALLAX_CAPS.wave),
    copy: readTokenNumber(styles, '--motion-parallax-copy-cap', DEFAULT_PARALLAX_CAPS.copy),
    aboutPrimary: readTokenNumber(styles, '--motion-parallax-about-cap', DEFAULT_PARALLAX_CAPS.aboutPrimary),
    aboutSecondary: readTokenNumber(
      styles,
      '--motion-parallax-about-secondary-cap',
      DEFAULT_PARALLAX_CAPS.aboutSecondary,
    ),
  };
  const waveParams: WaveParams = {
    restingOpacity: readTokenNumber(styles, '--motion-wave-resting-opacity', DEFAULT_WAVE_PARAMS.restingOpacity),
    leapOpacity: readTokenNumber(styles, '--motion-wave-leap-opacity', DEFAULT_WAVE_PARAMS.leapOpacity),
    leapLift: readTokenNumber(styles, '--motion-wave-leap-lift', DEFAULT_WAVE_PARAMS.leapLift),
    leapScale: readTokenNumber(styles, '--motion-wave-leap-scale', DEFAULT_WAVE_PARAMS.leapScale),
  };
  const fishTokens: FishRouteTokens = {
    compactScale: readTokenNumber(styles, '--motion-fish-compact-scale', DEFAULT_FISH_TOKENS.compactScale),
    compact: DEFAULT_FISH_TOKENS.compact.map((wp) => {
      const stopKey = Math.round(wp.stop * 100);
      if (stopKey === 100) {
        return wp;
      }
      return {
        ...wp,
        x: readTokenString(styles, `--motion-fish-compact-p${stopKey}-x`, wp.x),
        y: readTokenString(styles, `--motion-fish-compact-p${stopKey}-y`, wp.y),
      };
    }),
    tablet: DEFAULT_FISH_TOKENS.tablet.map((wp) => {
      const stopKey = Math.round(wp.stop * 100);
      if (stopKey === 100) {
        return wp;
      }
      return {
        ...wp,
        x: readTokenString(styles, `--motion-fish-wide-p${stopKey}-x-tablet`, wp.x),
        y: readTokenString(styles, `--motion-fish-wide-p${stopKey}-y-tablet`, wp.y),
        rotate: readTokenNumber(styles, `--motion-fish-wide-p${stopKey}-rot-tablet`, wp.rotate ?? 0),
      };
    }),
    desktop: DEFAULT_FISH_TOKENS.desktop.map((wp) => {
      const stopKey = Math.round(wp.stop * 100);
      if (stopKey === 100) {
        return wp;
      }
      return {
        ...wp,
        x: readTokenString(styles, `--motion-fish-wide-p${stopKey}-x-desktop`, wp.x),
        y: readTokenString(styles, `--motion-fish-wide-p${stopKey}-y-desktop`, wp.y),
        rotate: readTokenNumber(styles, `--motion-fish-wide-p${stopKey}-rot-desktop`, wp.rotate ?? 0),
      };
    }),
  };

  return { caps, waveParams, fishTokens };
}

/**
 * Initializes coastal scroll-linked parallax and sea-to-plate story drivers.
 * Uses CSS scroll-driven timelines when supported, falls back to an event-driven
 * requestAnimationFrame loop that pauses off-screen and when hidden, and switches
 * cleanly to static mode when reduced motion is active.
 */
export function initCoastalMotion(doc: Document = document, win: Window = window): () => void {
  const root = doc.documentElement;
  const heroSection = doc.querySelector<HTMLElement>('#home');
  const heroActions = heroSection?.querySelector<HTMLElement>('.hero-actions') ?? null;
  const heroImage = doc.querySelector<HTMLElement>('.hero-image');
  const heroCoastal = doc.querySelector<HTMLElement>('.hero-coastal-layer');
  const heroWaveBand = doc.querySelector<HTMLElement>('.hero-wave-band');
  const heroContent = doc.querySelector<HTMLElement>('.hero-content');
  const catchSection = doc.querySelector<HTMLElement>('#catch');
  const storyFish = doc.querySelector<HTMLElement>('.story-fish');
  const aboutSection = doc.querySelector<HTMLElement>('#about');
  const aboutCoast = doc.querySelector<HTMLElement>('.about-coast');
  const aboutDining = doc.querySelector<HTMLElement>('.about-dining');
  const aboutCoastFrame = doc.querySelector<HTMLElement>('.about-frame-coast');
  const aboutDiningFrame = doc.querySelector<HTMLElement>('.about-frame-dining');

  const motionQuery =
    typeof win.matchMedia === 'function' ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;

  let activeDriver: MotionDriver = 'static';
  let rafId: number | null = null;
  let observer: IntersectionObserver | null = null;
  let rafListenersAttached = false;
  let cachedConfig: ReturnType<typeof readMotionConfig> | null = null;
  let heroSettled = false;
  let storyVisible = true;
  let aboutVisible = true;
  const intersectingStoryTargets = new Set<Element>();

  const onHeroActionsAnimationEnd = (event: AnimationEvent) => {
    if (event.target === heroActions && (!event.animationName || event.animationName === 'hero-enter')) {
      settleHeroEntrance();
    }
  };

  const detachHeroSettlementListeners = () => {
    heroSection?.removeEventListener('focusin', settleHeroEntrance);
    heroActions?.removeEventListener('animationend', onHeroActionsAnimationEnd);
  };

  const settleHeroEntrance = () => {
    if (heroSettled) {
      return;
    }
    heroSettled = true;
    heroSection?.classList.add('is-hero-settled');
    detachHeroSettlementListeners();
  };

  const clearInlineStyles = () => {
    for (const el of [
      heroImage,
      heroCoastal,
      heroWaveBand,
      heroContent,
      storyFish,
      aboutCoast,
      aboutDining,
    ]) {
      if (el) {
        el.style.transform = '';
        el.style.opacity = '';
      }
    }
  };

  const cancelPendingFrame = () => {
    if (rafId !== null && typeof win.cancelAnimationFrame === 'function') {
      win.cancelAnimationFrame(rafId);
    }
    rafId = null;
  };

  const applyRafFrame = () => {
    if (activeDriver !== 'raf') {
      return;
    }

    const { caps, waveParams, fishTokens } = cachedConfig ?? (cachedConfig = readMotionConfig(doc, win));
    const viewportHeight = win.innerHeight || doc.documentElement.clientHeight || 800;
    const viewportWidth = win.innerWidth || doc.documentElement.clientWidth || 1280;

    if (storyVisible) {
      let heroProgress = 0;
      if (heroSection) {
        const rect = heroSection.getBoundingClientRect();
        heroProgress =
          rect.height > 0 ? clampProgress(-rect.top / rect.height) : clampProgress(win.scrollY / viewportHeight);
      }

      const heroOffsets = computeHeroParallaxOffsets(heroProgress, caps);
      if (heroImage) {
        heroImage.style.transform = `translate3d(0, ${heroOffsets.seaY.toFixed(2)}px, 0)`;
      }
      if (heroCoastal) {
        heroCoastal.style.transform = `translate3d(0, ${heroOffsets.waveY.toFixed(2)}px, 0)`;
      }
      if (heroContent) {
        heroContent.style.transform = `translate3d(0, ${heroOffsets.copyY.toFixed(2)}px, 0)`;
      }

      let catchProgress = 0;
      if (catchSection) {
        const rect = catchSection.getBoundingClientRect();
        const catchHeight = rect.height > 0 ? rect.height : viewportHeight;
        catchProgress = clampProgress((viewportHeight - rect.top) / catchHeight);
      }

      const waveState = computeWaveState(catchProgress, waveParams);
      if (heroWaveBand) {
        heroWaveBand.style.transform = `translate3d(0, ${waveState.y.toFixed(2)}px, 0) scaleY(${waveState.scaleY.toFixed(3)})`;
        heroWaveBand.style.opacity = waveState.opacity.toFixed(3);
      }

      const fishState = computeFishState(catchProgress, viewportWidth, viewportHeight, fishTokens);
      if (storyFish) {
        storyFish.style.opacity = fishState.opacity.toFixed(3);
        storyFish.style.transform =
          fishState.route === 'compact'
            ? `translate3d(${fishState.x.toFixed(2)}px, ${fishState.y.toFixed(2)}px, 0) scale(${fishState.scale})`
            : `translate3d(${fishState.x.toFixed(2)}px, ${fishState.y.toFixed(2)}px, 0) rotate(${fishState.rotate.toFixed(2)}deg)`;
      }
    }

    if (aboutVisible) {
      const applyAboutFrame = (
        frame: HTMLElement | null,
        image: HTMLElement | null,
        cap: number,
      ) => {
        if (!image) {
          return;
        }
        const rect = (frame ?? image).getBoundingClientRect();
        const total = viewportHeight + (rect.height || 0);
        const progress = total > 0 ? clampProgress((viewportHeight - rect.top) / total) : 0.5;
        const offset = computeAboutParallaxOffset(progress, cap);
        image.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
      };

      applyAboutFrame(aboutCoastFrame, aboutCoast, caps.aboutPrimary);
      applyAboutFrame(aboutDiningFrame, aboutDining, caps.aboutSecondary);
    }
  };

  const scheduleFrame = () => {
    if (activeDriver !== 'raf' || doc.hidden || (!storyVisible && !aboutVisible)) {
      cancelPendingFrame();
      return;
    }
    if (rafId !== null) {
      return;
    }
    rafId = win.requestAnimationFrame(() => {
      rafId = null;
      applyRafFrame();
    });
  };

  const onVisibilityChange = () => {
    if (doc.hidden) {
      cancelPendingFrame();
    } else {
      scheduleFrame();
    }
  };

  const onResize = () => {
    cachedConfig = readMotionConfig(doc, win);
    scheduleFrame();
  };

  const detachRafDriver = () => {
    cancelPendingFrame();
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    intersectingStoryTargets.clear();
    if (rafListenersAttached) {
      win.removeEventListener('scroll', scheduleFrame);
      win.removeEventListener('resize', onResize);
      doc.removeEventListener('visibilitychange', onVisibilityChange);
      rafListenersAttached = false;
    }
    cachedConfig = null;
  };

  const attachRafDriver = () => {
    cachedConfig = readMotionConfig(doc, win);
    const Observer = (win as unknown as { IntersectionObserver?: typeof IntersectionObserver })
      .IntersectionObserver;

    if (typeof Observer === 'function' && (heroSection || catchSection || aboutSection)) {
      storyVisible = false;
      aboutVisible = false;
      observer = new Observer(
        (entries) => {
          let becameVisible = false;
          for (const entry of entries) {
            if (entry.target === heroSection || entry.target === catchSection) {
              if (entry.isIntersecting) {
                if (!intersectingStoryTargets.has(entry.target)) {
                  becameVisible = true;
                }
                intersectingStoryTargets.add(entry.target);
              } else {
                intersectingStoryTargets.delete(entry.target);
              }
            } else if (entry.target === aboutSection) {
              if (entry.isIntersecting && !aboutVisible) {
                becameVisible = true;
              }
              aboutVisible = entry.isIntersecting;
            }
          }
          storyVisible = intersectingStoryTargets.size > 0;
          if (!storyVisible && !aboutVisible) {
            cancelPendingFrame();
          } else if (becameVisible) {
            scheduleFrame();
          }
        },
        { threshold: 0 },
      );

      for (const target of [heroSection, catchSection, aboutSection]) {
        if (target) {
          observer.observe(target);
        }
      }
    } else {
      storyVisible = true;
      aboutVisible = true;
    }

    win.addEventListener('scroll', scheduleFrame, { passive: true });
    win.addEventListener('resize', onResize, { passive: true });
    doc.addEventListener('visibilitychange', onVisibilityChange);
    rafListenersAttached = true;
    scheduleFrame();
  };

  const applyDriver = (reducedMotion: boolean) => {
    detachRafDriver();
    clearInlineStyles();
    if (reducedMotion) {
      settleHeroEntrance();
    }
    try {
      activeDriver = selectMotionDriver(win, reducedMotion);
      root.dataset.storyDriver = activeDriver;
      root.dataset.parallaxDriver = activeDriver;
      if (activeDriver === 'raf') {
        attachRafDriver();
      }
    } catch {
      detachRafDriver();
      clearInlineStyles();
      activeDriver = 'static';
      root.dataset.storyDriver = 'static';
      root.dataset.parallaxDriver = 'static';
    }
  };

  const onMotionChange = (event: MediaQueryListEvent) => {
    applyDriver(event.matches);
  };

  applyDriver(motionQuery?.matches ?? false);
  if (heroSection && !heroSettled) {
    if (heroSection.contains(doc.activeElement)) {
      settleHeroEntrance();
    } else {
      heroSection.addEventListener('focusin', settleHeroEntrance);
      heroActions?.addEventListener('animationend', onHeroActionsAnimationEnd);
    }
  }
  motionQuery?.addEventListener?.('change', onMotionChange);

  return () => {
    motionQuery?.removeEventListener?.('change', onMotionChange);
    detachHeroSettlementListeners();
    detachRafDriver();
    clearInlineStyles();
  };
}
