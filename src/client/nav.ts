const desktopQuery = '(min-width: 48rem)';
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const DEFAULT_DRAWER_CLOSE_FAILSAFE_MS = 260;
const DRAWER_FAILSAFE_BUFFER_MS = 40;

function parseCssDurationMs(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  const match = /^([0-9]+(?:\.[0-9]+)?)(ms|s)$/i.exec(trimmed);
  if (!match) {
    return null;
  }
  const value = Number.parseFloat(match[1]);
  if (!Number.isFinite(value) || value < 0) {
    return null;
  }
  return match[2].toLowerCase() === 's' ? value * 1000 : value;
}

function readDrawerCloseFailsafeMs(doc: Document, win: Window): number {
  const styles =
    typeof win.getComputedStyle === 'function' ? win.getComputedStyle(doc.documentElement) : null;
  const durationMs = parseCssDurationMs(styles?.getPropertyValue('--motion-drawer-duration') ?? '');
  if (durationMs === null) {
    return DEFAULT_DRAWER_CLOSE_FAILSAFE_MS;
  }
  return Math.ceil(durationMs + DRAWER_FAILSAFE_BUFFER_MS);
}

export function initNav(doc: Document = document, win: Window = window): () => void {
  const header = doc.querySelector<HTMLElement>('#site-header');
  const toggle = doc.querySelector<HTMLButtonElement>('#menu-toggle');
  const navigation = doc.querySelector<HTMLElement>('#mobile-nav');

  if (!header || !toggle || !navigation) {
    throw new Error('Navigation controls are missing from the rendered page.');
  }

  const media = win.matchMedia(desktopQuery);
  const reducedMotion = win.matchMedia(reducedMotionQuery);
  const links = [...navigation.querySelectorAll<HTMLAnchorElement>('a')];
  let isOpen = false;
  let closeTimer: number | null = null;
  let pendingAnimationEnd: ((event: AnimationEvent) => void) | null = null;

  const updateScrolledState = () => {
    header.classList.toggle('is-scrolled', win.scrollY > 0);
  };

  const cancelPendingClose = () => {
    if (closeTimer !== null) {
      win.clearTimeout(closeTimer);
      closeTimer = null;
    }
    if (pendingAnimationEnd) {
      navigation.removeEventListener('animationend', pendingAnimationEnd);
      pendingAnimationEnd = null;
    }
  };

  const setNavigationInert = (inertState: boolean) => {
    navigation.inert = inertState;
    if (inertState) {
      navigation.setAttribute('inert', '');
      navigation.setAttribute('aria-hidden', 'true');
    } else {
      navigation.removeAttribute('inert');
      navigation.removeAttribute('aria-hidden');
    }
  };

  const finishClose = () => {
    cancelPendingClose();
    navigation.classList.remove('is-closing');
    if (!media.matches && !isOpen) {
      navigation.hidden = true;
    }
  };

  const syncDesktopOrInitial = () => {
    cancelPendingClose();
    const isDesktop = media.matches;
    isOpen = false;
    navigation.classList.remove('is-open', 'is-closing');
    header.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation menu');

    if (isDesktop) {
      navigation.hidden = false;
      setNavigationInert(false);
    } else {
      navigation.hidden = true;
      setNavigationInert(true);
    }
  };

  const openMenu = () => {
    if (media.matches) {
      return;
    }
    cancelPendingClose();
    isOpen = true;
    navigation.classList.remove('is-closing');
    navigation.hidden = false;
    setNavigationInert(false);
    navigation.classList.add('is-open');
    header.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Close navigation menu');
  };

  const closeMenu = (restoreFocus: boolean) => {
    cancelPendingClose();
    isOpen = false;
    navigation.classList.remove('is-open');
    header.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation menu');

    if (media.matches) {
      navigation.hidden = false;
      setNavigationInert(false);
      navigation.classList.remove('is-closing');
      return;
    }

    if (restoreFocus) {
      toggle.focus({ preventScroll: true });
    }
    setNavigationInert(true);

    if (reducedMotion.matches) {
      navigation.classList.remove('is-closing');
      navigation.hidden = true;
      return;
    }

    navigation.classList.add('is-closing');
    pendingAnimationEnd = (event: AnimationEvent) => {
      if (event.target === navigation && (!event.animationName || event.animationName === 'drawer-out')) {
        finishClose();
      }
    };
    navigation.addEventListener('animationend', pendingAnimationEnd);
    closeTimer = win.setTimeout(finishClose, readDrawerCloseFailsafeMs(doc, win));
  };

  const onToggle = () => {
    if (isOpen) {
      closeMenu(false);
    } else {
      openMenu();
    }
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
  media.addEventListener('change', syncDesktopOrInitial);
  links.forEach((link) => link.addEventListener('click', onLink));

  updateScrolledState();
  syncDesktopOrInitial();

  return () => {
    cancelPendingClose();
    toggle.removeEventListener('click', onToggle);
    doc.removeEventListener('keydown', onKeydown);
    win.removeEventListener('scroll', updateScrolledState);
    media.removeEventListener('change', syncDesktopOrInitial);
    links.forEach((link) => link.removeEventListener('click', onLink));
  };
}
