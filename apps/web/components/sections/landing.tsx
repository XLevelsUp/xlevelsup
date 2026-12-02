// Shared look for the homepage sections after the hero (no 'use client', so server sections can import the values too).
import type { CSSProperties } from 'react';

export const EASE = [0.16, 1, 0.3, 1] as const;
export const HEADING: CSSProperties = { fontFamily: 'var(--font-space-grotesk), var(--font-inter), sans-serif' };
export const GRADIENT = 'linear-gradient(90deg, #22D3EE, #A855F7)';
export const GRADIENT_TEXT: CSSProperties = { backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };
export const SURFACE = '#0C0C13'; // page colour below the hero (matches the showcase sheet)

export function Eyebrow({ children, className = '' }: { children: string; className?: string }) {
  return (
    <p className={`flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-white/50 ${className}`}>
      <span className='h-1.5 w-1.5 rounded-full' style={{ background: '#22D3EE', boxShadow: '0 0 10px #22D3EE' }} />
      {children}
    </p>
  );
}

/** Fade-and-rise props for a framer block entering the viewport. */
export const rise = (reduced: boolean, delay = 0) => ({
  initial: { opacity: 0, y: reduced ? 0 : 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.3 },
  transition: { duration: 0.9, ease: EASE, delay },
});
