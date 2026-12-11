const MAX_STAGGER_STEPS = 5;

function assignRevealIndices(elements: HTMLElement[], maxSteps: number): void {
  const groupCounts = new Map<Element, number>();

  for (const element of elements) {
    const group = element.closest('[data-reveal-group]');
    if (!group) {
      element.style.setProperty('--reveal-index', '0');
      continue;
    }

    const offsetRaw = Number.parseInt(group.getAttribute('data-reveal-offset') ?? '0', 10);
    const offset = Number.isFinite(offsetRaw) && offsetRaw > 0 ? offsetRaw : 0;
    const count = groupCounts.get(group) ?? 0;
    groupCounts.set(group, count + 1);
    const index = Math.min(maxSteps, offset + count);
    element.style.setProperty('--reveal-index', String(index));
  }
}

export function initReveal(doc: Document = document, win: Window = window): () => void {
  const elements = [...doc.querySelectorAll<HTMLElement>('.reveal')];
  if (elements.length === 0) {
    return () => {};
  }

  const revealAll = () => {
    doc.documentElement.classList.remove('reveal-ready');
    elements.forEach((element) => element.classList.add('is-revealed'));
  };

  const styles =
    typeof win.getComputedStyle === 'function' ? win.getComputedStyle(doc.documentElement) : null;
  const maxStepsRaw = Number.parseInt(
    styles?.getPropertyValue('--motion-stagger-max-steps').trim() ?? '',
    10,
  );
  const maxSteps = Number.isFinite(maxStepsRaw) && maxStepsRaw > 0 ? maxStepsRaw : MAX_STAGGER_STEPS;

  assignRevealIndices(elements, maxSteps);

  const motionPreference = win.matchMedia('(prefers-reduced-motion: reduce)');
  const Observer = (win as unknown as { IntersectionObserver?: typeof IntersectionObserver })
    .IntersectionObserver;
  if (motionPreference.matches || typeof Observer !== 'function') {
    revealAll();
    return () => {};
  }

  const observer = new Observer(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          revealElement(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );

  function revealElement(element: Element): void {
    element.classList.add('is-revealed');
    observer.unobserve(element);
  }

  const onFocusIn = (event: FocusEvent) => {
    const target = event.target as Element | null;
    const revealTarget = typeof target?.closest === 'function' ? target.closest('.reveal') : null;
    if (revealTarget && !revealTarget.classList.contains('is-revealed')) {
      revealElement(revealTarget);
    }
  };

  doc.documentElement.classList.add('reveal-ready');
  elements.forEach((element) => observer.observe(element));
  doc.addEventListener('focusin', onFocusIn);

  const activeElement = doc.activeElement as Element | null;
  const activeReveal = typeof activeElement?.closest === 'function' ? activeElement.closest('.reveal') : null;
  if (activeReveal && !activeReveal.classList.contains('is-revealed')) {
    revealElement(activeReveal);
  }

  const onMotionChange = (event: MediaQueryListEvent) => {
    if (event.matches) {
      doc.removeEventListener('focusin', onFocusIn);
      observer.disconnect();
      revealAll();
    }
  };

  motionPreference.addEventListener?.('change', onMotionChange);

  return () => {
    doc.removeEventListener('focusin', onFocusIn);
    observer.disconnect();
    motionPreference.removeEventListener?.('change', onMotionChange);
  };
}
