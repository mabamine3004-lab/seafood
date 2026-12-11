export type MotionDriver = 'css-timeline' | 'raf' | 'static';

export interface AboutParallaxCaps {
  aboutPrimary: number;
  aboutSecondary: number;
}

const DEFAULT_ABOUT_PARALLAX_CAPS: AboutParallaxCaps = {
  aboutPrimary: 16,
  aboutSecondary: 22,
};

/** Clamps normalized scroll progress into [0, 1]. */
export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}

/** Selects CSS scroll-driven timelines, rAF fallback, or static mode for About depth. */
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
    cssSupports('animation-range', 'cover 0% cover 100%')
  ) {
    return 'css-timeline';
  }

  if (typeof win.requestAnimationFrame === 'function') {
    return 'raf';
  }

  return 'static';
}

/** Computes clamped symmetrical depth offset for an About image frame. */
export function computeAboutParallaxOffset(progress: number, cap: number): number {
  const p = clampProgress(progress);
  return (-1 + 2 * p) * cap;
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

function readAboutMotionCaps(doc: Document, win: Window): AboutParallaxCaps {
  const styles = typeof win.getComputedStyle === 'function' ? win.getComputedStyle(doc.documentElement) : null;
  return {
    aboutPrimary: readTokenNumber(styles, '--motion-parallax-about-cap', DEFAULT_ABOUT_PARALLAX_CAPS.aboutPrimary),
    aboutSecondary: readTokenNumber(
      styles,
      '--motion-parallax-about-secondary-cap',
      DEFAULT_ABOUT_PARALLAX_CAPS.aboutSecondary,
    ),
  };
}

/**
 * Initializes hero entrance settlement and clipped About scroll depth.
 * Uses CSS Scroll-Driven Animations when supported, falls back to an
 * IntersectionObserver-gated requestAnimationFrame loop that pauses off-screen
 * and when document.hidden is true, and clears inline transforms in static mode.
 */
export function initCoastalMotion(doc: Document = document, win: Window = window): () => void {
  const root = doc.documentElement;
  const heroSection = doc.querySelector<HTMLElement>('#home');
  const heroActions = heroSection?.querySelector<HTMLElement>('.hero-actions') ?? null;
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
  let cachedCaps: AboutParallaxCaps | null = null;
  let heroSettled = false;
  let aboutVisible = true;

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
    heroSection?.dispatchEvent(new Event('coastal:hero-settled'));
    detachHeroSettlementListeners();
  };

  const clearInlineStyles = () => {
    for (const el of [aboutCoast, aboutDining]) {
      if (el) {
        el.style.transform = '';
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
    if (activeDriver !== 'raf' || !aboutVisible) {
      return;
    }

    const caps = cachedCaps ?? (cachedCaps = readAboutMotionCaps(doc, win));
    const viewportHeight = win.innerHeight || doc.documentElement.clientHeight || 800;

    const applyAboutFrame = (frame: HTMLElement | null, image: HTMLElement | null, cap: number) => {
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
  };

  const scheduleFrame = () => {
    if (activeDriver !== 'raf' || doc.hidden || !aboutVisible) {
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
    cachedCaps = readAboutMotionCaps(doc, win);
    scheduleFrame();
  };

  const detachRafDriver = () => {
    cancelPendingFrame();
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (rafListenersAttached) {
      win.removeEventListener('scroll', scheduleFrame);
      win.removeEventListener('resize', onResize);
      doc.removeEventListener('visibilitychange', onVisibilityChange);
      rafListenersAttached = false;
    }
    cachedCaps = null;
  };

  const attachRafDriver = () => {
    cachedCaps = readAboutMotionCaps(doc, win);
    const Observer = (win as unknown as { IntersectionObserver?: typeof IntersectionObserver })
      .IntersectionObserver;

    if (typeof Observer === 'function' && aboutSection) {
      aboutVisible = false;
      observer = new Observer(
        (entries) => {
          for (const entry of entries) {
            if (entry.target === aboutSection) {
              const becameVisible = entry.isIntersecting && !aboutVisible;
              aboutVisible = entry.isIntersecting;
              if (!aboutVisible) {
                cancelPendingFrame();
              } else if (becameVisible) {
                scheduleFrame();
              }
            }
          }
        },
        { threshold: 0 },
      );
      observer.observe(aboutSection);
    } else {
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
      root.dataset.parallaxDriver = activeDriver;
      if (activeDriver === 'raf') {
        attachRafDriver();
      }
    } catch {
      detachRafDriver();
      clearInlineStyles();
      activeDriver = 'static';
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
