export function initReveal(doc: Document = document, win: Window = window): void {
  const elements = [...doc.querySelectorAll<HTMLElement>('.reveal')];
  if (elements.length === 0) {
    return;
  }

  const revealAll = () => {
    doc.documentElement.classList.remove('reveal-ready');
    elements.forEach((element) => element.classList.add('is-revealed'));
  };

  const motionPreference = win.matchMedia('(prefers-reduced-motion: reduce)');
  const Observer = (win as unknown as { IntersectionObserver?: typeof IntersectionObserver })
    .IntersectionObserver;
  if (motionPreference.matches || typeof Observer !== 'function') {
    revealAll();
    return;
  }

  const observer = new Observer(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );

  doc.documentElement.classList.add('reveal-ready');
  elements.forEach((element) => observer.observe(element));
  motionPreference.addEventListener('change', (event) => {
    if (event.matches) {
      observer.disconnect();
      revealAll();
    }
  });
}
