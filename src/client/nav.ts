const desktopQuery = '(min-width: 48rem)';

export function initNav(doc: Document = document, win: Window = window): () => void {
  const header = doc.querySelector<HTMLElement>('#site-header');
  const toggle = doc.querySelector<HTMLButtonElement>('#menu-toggle');
  const navigation = doc.querySelector<HTMLElement>('#mobile-nav');

  if (!header || !toggle || !navigation) {
    throw new Error('Navigation controls are missing from the rendered page.');
  }

  const media = win.matchMedia(desktopQuery);
  const links = [...navigation.querySelectorAll<HTMLAnchorElement>('a')];
  let isOpen = false;

  const updateScrolledState = () => {
    header.classList.toggle('is-scrolled', win.scrollY > 0);
  };

  const renderState = () => {
    const isDesktop = media.matches;
    if (isDesktop) {
      isOpen = false;
    }

    navigation.hidden = !isDesktop && !isOpen;
    navigation.classList.toggle('is-open', !isDesktop && isOpen);
    header.classList.toggle('is-open', !isDesktop && isOpen);
    toggle.setAttribute('aria-expanded', String(!isDesktop && isOpen));
    toggle.setAttribute(
      'aria-label',
      isOpen ? 'Close navigation menu' : 'Open navigation menu',
    );
  };

  const closeMenu = (restoreFocus: boolean) => {
    isOpen = false;
    renderState();
    if (restoreFocus) {
      toggle.focus({ preventScroll: true });
    }
  };

  const onToggle = () => {
    isOpen = !isOpen;
    renderState();
  };

  const onLink = () => {
    if (isOpen) {
      closeMenu(false);
    }
  };
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      closeMenu(true);
    }
  };

  toggle.addEventListener('click', onToggle);
  doc.addEventListener('keydown', onKeydown);
  win.addEventListener('scroll', updateScrolledState, { passive: true });
  media.addEventListener('change', renderState);
  links.forEach((link) => link.addEventListener('click', onLink));

  updateScrolledState();
  renderState();

  return () => {
    toggle.removeEventListener('click', onToggle);
    doc.removeEventListener('keydown', onKeydown);
    win.removeEventListener('scroll', updateScrolledState);
    media.removeEventListener('change', renderState);
    links.forEach((link) => link.removeEventListener('click', onLink));
  };
}
