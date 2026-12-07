'use client';

// Homepage hero. Desktop: one headline + CTAs above "The Growth Line" 3D studio, all within one screen. Phones: copy above an animated six-step pipeline (no 3D).
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import { AnimatePresence, m as motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import type { GrowthLineProps } from '@/components/hero/GrowthLine';
import { STATIONS } from '@/components/hero/config';
import ServiceIcon from '@/components/hero/ServiceIcon';
import { POPUP_CSS, StationPopup } from '@/components/hero/StationPopups';
import { scrollToContact, scrollToId } from '@/components/marketing/scroll';
import { useSmoothScroll } from '@/components/marketing/useSmoothScroll';
import { useMotionPaused } from '@/components/motion/motionPause';

// The 3D chunk is only requested on desktop-width screens.
const GrowthLine = dynamic<GrowthLineProps>(() => import('@/components/hero/GrowthLine'), { ssr: false });

/* -- Copy (edit here) ------------------------------------------------------ */

const EYEBROW = 'Strategy meets technology.';
const HEADLINE = 'Your Vision. Engineered for Growth.';
const INTRO = 'From your first idea to your next milestone, we bring design, technology and marketing together.';

const EASE = [0.16, 1, 0.3, 1] as const;
const HEADING = { fontFamily: 'var(--font-space-grotesk), var(--font-inter), sans-serif' };
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const HOLD = 0.25; // screens of scroll the desktop hero stays fully visible before the next section rises (must match the 225svh runway below)
const DESKTOP = '(min-width: 1024px)'; // matches Tailwind's lg breakpoint used by the layout below

/** True on desktop-width screens (false during SSR, so phones never download the 3D chunk). */
function useIsDesktop() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(DESKTOP);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    },
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  );
}

// The headline reveal runs in CSS (globals.css .xlu-line-in) so it starts at first paint, not after the page's JavaScript loads (this is the phone LCP element).
function MaskLine({ children, delay }: { children: ReactNode; delay: number }) {
  return (
    <span className='block overflow-hidden pb-[0.08em]'>
      <span className='xlu-line-in block' style={{ animationDelay: `${delay}s`, ['--xlu-line-from' as string]: '108%' }}>
        {children}
      </span>
    </span>
  );
}

/** Desktop 3D waits until the page has loaded and the browser is idle, so it doesn't compete with first paint. It already fades in over 1.4s, so nothing looks different. */
function useAfterLoad() {
  const [go, setGo] = useState(false);
  useEffect(() => {
    const ric = typeof window.requestIdleCallback === 'function';
    let idle = 0;
    const start = () => {
      idle = ric ? window.requestIdleCallback(() => setGo(true), { timeout: 1500 }) : globalThis.setTimeout(() => setGo(true), 200) as unknown as number;
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      window.removeEventListener('load', start);
      if (ric) window.cancelIdleCallback(idle);
      else globalThis.clearTimeout(idle);
    };
  }, []);
  return go;
}

function Arrow() {
  return (
    <svg width='14' height='14' viewBox='0 0 14 14' fill='none' aria-hidden='true'>
      <path d='M3 11L11 3M11 3H5M11 3V9' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  );
}

const ROW = 76; // px per step row on phones (row height + gap), used to move the traveller

/** Phones: an animated pipeline. A glowing traveller moves down the six steps; tap any step to play its demo. */
function MobilePipeline({ reduced }: { reduced: boolean }) {
  const [active, setActive] = useState(reduced ? STATIONS.length : 0); // 0…5 = working at a step, 6 = finished
  const [open, setOpen] = useState<number | null>(null);
  // The demo sheet renders into <body> (outside the hero's stacking context) once the page is on the client.
  const mounted = useSyncExternalStore(() => () => { }, () => true, () => false);

  // Auto-advance (paused while a demo is open or animations are paused, off under reduced motion).
  const paused = useMotionPaused();
  useEffect(() => {
    if (reduced || paused || open !== null) return;
    const t = setInterval(() => setActive((a) => (a + 1) % (STATIONS.length + 1)), 2200);
    return () => clearInterval(t);
  }, [reduced, paused, open]);

  const done = active >= STATIONS.length;
  return (
    <div className='mx-auto mt-12 w-full max-w-[420px] text-left lg:hidden'>
      <ol className='relative'>
        {/* Track + progress fill */}
        <span aria-hidden className='absolute left-[22px] top-[22px] w-px bg-white/10' style={{ height: ROW * STATIONS.length }} />
        <motion.span aria-hidden className='absolute left-[22px] top-[22px] w-px origin-top' style={{ height: ROW * STATIONS.length, background: 'linear-gradient(180deg, #22D3EE, #A855F7)' }} animate={{ scaleY: Math.min(active, STATIONS.length) / STATIONS.length }} transition={{ duration: 0.8, ease: EASE }} />
        {/* The traveller: glowing orb carrying the current service */}
        <motion.span
          aria-hidden
          className='absolute left-0 top-0 z-20 grid h-11 w-11 place-items-center rounded-full text-white'
          style={{ background: 'linear-gradient(135deg, #22D3EE, #A855F7)', boxShadow: '0 0 28px rgba(168,85,247,0.7)' }}
          animate={{ y: active * ROW, scale: [1, 1.12, 1] }}
          transition={{ y: { duration: 0.8, ease: EASE }, scale: { duration: 0.8 } }}
        >
          {done ? <span className='text-lg'>↗</span> : <ServiceIcon id={STATIONS[active].id} size={20} />}
        </motion.span>

        {STATIONS.map((s, i) => {
          const state = i < active ? 'done' : i === active ? 'now' : 'next';
          return (
            <li key={s.id} className='relative flex h-[68px] items-center gap-4' style={{ marginBottom: ROW - 68 }}>
              <span className='relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-[#0d0d15] text-white/70'>
                <ServiceIcon id={s.id} size={20} />
              </span>
              <button
                type='button'
                onClick={() => {
                  setOpen(i);
                  setActive(i);
                }}
                className={`flex h-full flex-1 flex-col justify-center rounded-xl border px-4 text-left transition-all duration-500 ${state === 'now' ? 'border-[#A855F7]/60 bg-white/[0.06] shadow-[0_0_30px_-10px_rgba(168,85,247,0.8)]' : 'border-white/[0.08] bg-white/[0.03]'}`}
              >
                <span className='flex items-baseline justify-between gap-3'>
                  <span className='text-[16px] font-medium text-white' style={HEADING}>{s.title}</span>
                  <span className={`text-[11px] ${state === 'done' ? 'text-[#4ade80]' : state === 'now' ? 'text-[#c4a7ff]' : 'text-white/55'}`}>
                    {state === 'done' ? '✓ Done' : state === 'now' ? 'In progress' : 'Tap to see'}
                  </span>
                </span>
                <span className='mt-0.5 block text-[13px] text-white/55'>{s.sub}</span>
              </button>
            </li>
          );
        })}
        <li className={`relative flex items-center gap-4 pl-[7px] text-[14px] transition-colors duration-500 ${done ? 'text-white' : 'text-white/55'}`}>
          <span className='relative z-10 h-[30px] w-[30px] rounded-full border border-white/15' style={done ? { background: 'linear-gradient(135deg, #22D3EE, #A855F7)', boxShadow: '0 0 24px rgba(168,85,247,0.6)' } : undefined} />
          Your business, growing.
        </li>
      </ol>

      {/* Demo sheet: same pop-up animation as desktop */}
      {mounted && createPortal(
        <AnimatePresence>
          {open !== null && (
            <motion.div
              key='sheet'
              className='fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-4 pb-8 backdrop-blur-sm'
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(null)}
            >
              <style>{POPUP_CSS}</style>
              <motion.div initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} transition={{ duration: 0.4, ease: EASE }} onClick={(e) => e.stopPropagation()} className='flex flex-col items-center gap-3'>
                <StationPopup key={open} station={STATIONS[open]} />
                <button type='button' onClick={() => setOpen(null)} className='rounded-full border border-white/15 px-5 py-2 text-sm text-white/80'>
                  Close
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}

export default function Hero() {
  const reduced = useReducedMotion() ?? false;
  const desktop = useIsDesktop();
  const section = useRef<HTMLElement>(null);
  useSmoothScroll(!reduced);

  const loaded = useAfterLoad();
  const motionPaused = useMotionPaused(); // site-wide pause button: freezes the 3D render
  // Copy fades up in CSS (globals.css .xlu-rise-in), starting at first paint.
  const fade = (delay: number) => ({ style: { animationDelay: `${delay}s`, ['--xlu-rise-from' as string]: '14px' } as React.CSSProperties });

  // Desktop exit: while the next section's sheet slides up, the pinned hero shrinks back, rounds its corners and dims.
  const { scrollY } = useScroll();
  const vh = () => (typeof window === 'undefined' ? 1 : window.innerHeight);
  // 0 → 1 while the sheet rises; it waits for the first HOLD of scroll so the whole hero (cards included) stays in view first.
  const exitT = (y: number) => Math.min(1, Math.max(0, (y - HOLD * vh()) / vh()));
  const exitScale = useTransform(scrollY, (y) => 1 - 0.08 * exitT(y));
  const exitRadius = useTransform(scrollY, (y) => 40 * exitT(y));
  const exitDim = useTransform(scrollY, (y) => 0.75 * exitT(y));
  // Once the sheet covers most of the hero, pause the 3D render (state only flips at the threshold, so this doesn't re-render on every scroll).
  const [covered, setCovered] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => setCovered(exitT(y) > 0.55));
  const exit = desktop && !reduced;

  const words = HEADLINE.split(' ');
  const last = words.pop() ?? '';

  return (
    // -mt-20 slides the hero under the transparent navbar (the layout pads every page by 5rem). On desktop the 225svh runway pins it: 25svh of hold, then 100svh while the next section (pulled up by -100svh) covers it.
    <div className='relative -mt-20 lg:h-[225svh]' style={{ background: '#07070B' }}>
      <motion.section ref={section} className='xlu relative isolate flex flex-col overflow-hidden pb-16 lg:sticky lg:top-0 lg:h-[100svh] lg:pb-0' style={exit ? { background: '#07070B', scale: exitScale, borderRadius: exitRadius } : { background: '#07070B' }}>
        {exit && <motion.div aria-hidden className='pointer-events-none absolute inset-0 z-30 bg-black' style={{ opacity: exitDim }} />}
        {/* Desktop: the 3D studio fills the hero */}
        {desktop && loaded && (
          <div className='absolute inset-0 -z-10'>
            <GrowthLine container={section} reduced={reduced} covered={covered || motionPaused} />
          </div>
        )}
        {/* Phones: a quiet brand glow instead of 3D */}
        <div aria-hidden className='pointer-events-none absolute left-1/2 top-0 -z-10 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full lg:hidden' style={{ background: 'radial-gradient(circle, rgba(110,70,210,0.35), transparent 70%)' }} />
        {/* Legibility behind the copy + film grain */}
        <div aria-hidden className='pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-[52%] lg:block' style={{ background: 'linear-gradient(to bottom, rgba(7,7,11,0.9) 0%, rgba(7,7,11,0.6) 55%, transparent 100%)' }} />
        <div aria-hidden className='pointer-events-none absolute inset-0 -z-10 opacity-[0.06]' style={{ backgroundImage: GRAIN }} />

        {/* One centred column */}
        <div className='xlu-container w-full pt-32 lg:pt-[clamp(5.5rem,13vh,8rem)]'>
          <div className='mx-auto flex max-w-[980px] flex-col items-center text-center'>
            <p style={fade(0.05).style} className={`xlu-rise-in mb-5 flex items-center gap-3 text-[11px] lg:hidden uppercase tracking-[0.3em] text-white/50`}>
              <span className='h-1.5 w-1.5 rounded-full' style={{ background: '#22D3EE', boxShadow: '0 0 10px #22D3EE' }} />
              {EYEBROW}
            </p>
            <h1 className='text-[clamp(2.6rem,min(5.4vw,9.5vh),6rem)] font-medium leading-[0.95] tracking-[-0.055em] text-white' style={HEADING}>
              <MaskLine delay={0.1}>
                {words.join(' ')}{' '}
                <span style={{ backgroundImage: 'linear-gradient(90deg, #22D3EE, #A855F7)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{last}</span>
              </MaskLine>
            </h1>
            <p className='xlu-rise-in mt-5 max-w-[48ch] lg:hidden text-base leading-snug text-white/65 md:text-lg' style={{ ...HEADING, ...fade(0.45).style }}>
              {INTRO}
            </p>
            <div className='xlu-rise-in mt-8 flex flex-wrap items-center justify-center gap-6 lg:mt-[clamp(1rem,3vh,2rem)]' style={fade(0.6).style}>
              <button
                type='button'
                onClick={scrollToContact}
                className='group inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'
              >
                Let’s Build Together
                <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>
                  <Arrow />
                </span>
              </button>
              <button type='button' onClick={() => scrollToId('services')} className='group relative py-1 text-[15px] text-white/75 transition-colors hover:text-white'>
                Explore What We Do ↓
                <span aria-hidden className='absolute bottom-0 left-0 h-px w-full origin-left bg-white/40 transition-transform duration-500 group-hover:scale-x-0' />
              </button>
            </div>

            <MobilePipeline reduced={reduced} />
          </div>
        </div>
      </motion.section>
    </div>
  );
}
