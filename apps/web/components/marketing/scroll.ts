// Shared scroll actions for CTAs. Dependency-free (the navbar imports it on every page): uses Lenis only if a page started it.

interface SmoothScroller {
  scrollTo: (target: number, options?: { duration?: number }) => void;
}

let active: SmoothScroller | null = null;

/** Called by useSmoothScroll so CTAs scroll through Lenis while it runs. */
export function registerSmoothScroller(s: SmoothScroller | null) {
  active = s;
}

/** Smoothly scroll to an absolute Y position (Lenis when running, native smooth scroll otherwise). */
export function smoothScrollTo(top: number) {
  if (active) active.scrollTo(top, { duration: 1.4 });
  else window.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

/** Scrolls to an element by id (e.g. 'contact', 'services'); falls back to the homepage anchor when it isn't on this page. */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) {
    window.location.href = `/#${id}`;
    return;
  }
  smoothScrollTo(el.getBoundingClientRect().top + window.scrollY);
}

export const scrollToContact = () => scrollToId('contact');
