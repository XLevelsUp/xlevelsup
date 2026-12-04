'use client';

// Section after the hero: a rounded sheet slides up over the hero, then (desktop) pins and scrolls real client builds sideways. Phones get stacked cards.
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { m as motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { scrollToContact } from '@/components/marketing/scroll';
import { SHOWCASE_COPY, SLIDES, type ShowcaseSlide } from './solutionsShowcase.data';

const EASE = [0.16, 1, 0.3, 1] as const;
const HEADING = { fontFamily: 'var(--font-space-grotesk), var(--font-inter), sans-serif' };
const GRADIENT = 'linear-gradient(90deg, #22D3EE, #A855F7)';
const MOBILE_COUNT = 4; // phones show only the first few builds, the rest live on /work

// The screenshot pans top → bottom inside its frame. Transform-only (GPU, no re-layout): --pan = image height − frame height, measured by PanViewport.
const PAN_CSS = `
@keyframes xlu-pan { 0%, 12% { transform: translateY(0); } 88%, 100% { transform: translateY(calc(-1 * var(--pan, 0px))); } }
.xlu-pan { position: absolute; inset-inline: 0; top: 0; will-change: transform; transition: transform 4s cubic-bezier(.45,0,.25,1); }
.xlu-pan[data-pan='true'] { animation: xlu-pan 10s cubic-bezier(.45,0,.25,1) infinite alternate; }
.xlu-frame:hover .xlu-pan { animation: none; transform: translateY(calc(-1 * var(--pan, 0px))); }
@media (prefers-reduced-motion: reduce) { .xlu-pan, .xlu-pan[data-pan='true'] { animation: none; transition: none; } }
`;

const SHOT_RATIO = 2400 / 1440; // screenshot height / width

/** The frame's visible area; it measures how far the screenshot can pan and hands that to the CSS as --pan. */
function PanViewport({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => el.style.setProperty('--pan', `${Math.max(0, el.clientWidth * SHOT_RATIO - el.clientHeight)}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <span ref={ref} className='relative block min-h-0 flex-1 overflow-hidden'>{children}</span>;
}

function ArrowUpRight({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox='0 0 14 14' fill='none' aria-hidden='true'>
      <path d='M3 11L11 3M11 3H5M11 3V9' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  );
}

/** One client build: a browser frame with the live site panning inside, and the result underneath. */
function Card({ slide, index, active, className = '' }: { slide: ShowcaseSlide; index: number; active: boolean; className?: string }) {
  return (
    <article className={`group relative flex flex-col rounded-[28px] border border-white/[0.08] bg-[#111119] p-2.5 transition-[opacity,transform,border-color] duration-700 ${className}`} style={{ boxShadow: active ? `0 40px 120px -40px ${slide.accent}99` : undefined }}>
      {/* Browser frame */}
      <a href={slide.url} target='_blank' rel='noopener noreferrer' aria-label={`Visit ${slide.client}`} className='xlu-frame relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[20px] bg-black'>
        <span className='flex h-9 shrink-0 items-center gap-3 border-b border-white/[0.06] bg-[#16161f] px-4'>
          <span className='flex gap-1.5'>
            <i className='h-2.5 w-2.5 rounded-full bg-white/15' />
            <i className='h-2.5 w-2.5 rounded-full bg-white/15' />
            <i className='h-2.5 w-2.5 rounded-full bg-white/15' />
          </span>
          <span className='mx-auto flex max-w-[70%] items-center gap-1.5 truncate rounded-full bg-white/[0.06] px-3 py-1 text-[11px] text-white/55'>
            <svg width='9' height='10' viewBox='0 0 9 10' fill='none' aria-hidden='true'><rect x='0.5' y='4' width='8' height='5.5' rx='1.2' stroke='currentColor' /><path d='M2.3 4V2.8a2.2 2.2 0 0 1 4.4 0V4' stroke='currentColor' /></svg>
            {slide.domain}
          </span>
          <span className='w-[42px]' />
        </span>
        <PanViewport>
          <span className='xlu-pan block' data-pan={active ? 'true' : 'false'}>
            <Image src={slide.image} alt={`${slide.client} website built by XLEVELSUP`} width={1440} height={2400} sizes='(min-width: 1024px) 52vw, 92vw' className='block h-auto w-full' />
          </span>
          <span aria-hidden className='pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 to-transparent' />
        </PanViewport>
      </a>

      {/* Meta: what we did, for whom, and what it did */}
      <div className='flex items-end justify-between gap-4 px-3 pb-2 pt-4'>
        <div className='min-w-0'>
          <p className='flex items-center gap-2 whitespace-nowrap text-[10px] uppercase tracking-[0.18em] text-white/55 sm:text-[11px] sm:tracking-[0.22em]'>
            <span className='tabular-nums'>{String(index + 1).padStart(2, '0')}</span>
            <span className='h-px w-5 bg-white/20' />
            {slide.solution}
          </p>
          <h3 className='mt-1.5 truncate text-[clamp(1.25rem,1.6vw,1.75rem)] font-medium tracking-[-0.03em] text-white' style={HEADING}>{slide.client}</h3>
        </div>
        <div className='flex shrink-0 items-end gap-4'>
          <p className='text-right'>
            <span className='block text-[clamp(1.6rem,2.4vw,2.6rem)] font-medium leading-none tracking-[-0.04em] text-transparent' style={{ ...HEADING, backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>{slide.result}</span>
            <span className='mt-1 block text-[12px] text-white/50'>{slide.resultLabel}</span>
          </p>
          <a href={slide.url} target='_blank' rel='noopener noreferrer' tabIndex={-1} aria-hidden className='hidden h-11 w-11 sm:grid place-items-center rounded-full border border-white/15 text-white/80 transition-all duration-500 group-hover:rotate-45 group-hover:border-white group-hover:bg-white group-hover:text-black'>
            <ArrowUpRight />
          </a>
        </div>
      </div>
    </article>
  );
}

function Header({ reduced }: { reduced: boolean }) {
  const rise = (delay: number) => ({ initial: { opacity: 0, y: reduced ? 0 : 28 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.6 }, transition: { duration: 1, ease: EASE, delay } });
  return (
    <div>
      <motion.p {...rise(0)} className='flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-white/50'>
        <span className='h-1.5 w-1.5 rounded-full' style={{ background: '#22D3EE', boxShadow: '0 0 10px #22D3EE' }} />
        {SHOWCASE_COPY.eyebrow}
      </motion.p>
      {/* The h2 watches the viewport (masked children are clipped, so they can't), then reveals each line. */}
      <motion.h2 initial='hidden' whileInView='show' viewport={{ once: true, amount: 0.5 }} className='mt-4 text-[clamp(2.2rem,min(4.6vw,8vh),4.75rem)] font-medium leading-[0.95] tracking-[-0.05em] text-white' style={HEADING}>
        {SHOWCASE_COPY.title.map((line, i) => (
          <span key={line} className='block overflow-hidden pb-[0.06em]'>
            <motion.span className='block' variants={{ hidden: { y: reduced ? 0 : '105%', opacity: reduced ? 0 : 1 }, show: { y: '0%', opacity: 1, transition: { duration: 1.1, ease: EASE, delay: 0.08 + i * 0.1 } } }}>
              {i === SHOWCASE_COPY.title.length - 1 ? <span className='text-transparent' style={{ backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>{line}</span> : line}
            </motion.span>
          </span>
        ))}
      </motion.h2>
      <motion.p {...rise(0.3)} className='mt-4 text-base text-white/55 md:text-lg' style={HEADING}>{SHOWCASE_COPY.sub}</motion.p>
    </div>
  );
}

function AllWorkLink() {
  return (
    <Link href='/work' className='group inline-flex items-center gap-2 text-[15px] text-white/75 transition-colors hover:text-white'>
      See What We’ve Built
      <span className='transition-transform duration-500 group-hover:translate-x-1'>→</span>
    </Link>
  );
}

/** Desktop: the section pins and vertical scroll drives the card track sideways. */
function DesktopTrack({ reduced }: { reduced: boolean }) {
  const section = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0); // how far the track travels sideways (px)
  const [active, setActive] = useState(0);
  const count = SLIDES.length + 1; // the cards plus the end card

  // Measure the track whenever it (or the window) resizes.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setDistance(Math.max(0, el.scrollWidth - window.innerWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);
  const bar = useTransform(scrollYProgress, [0, 1], [1 / count, 1]);
  useMotionValueEvent(scrollYProgress, 'change', (p) => setActive(Math.min(count - 1, Math.round(p * (count - 1)))));

  return (
    <div ref={section} className='relative hidden lg:block' style={{ height: `calc(100svh + ${distance}px)` }}>
      <div className='sticky top-0 flex h-[100svh] flex-col overflow-hidden'>
        <div className='xlu-container flex w-full items-end justify-between gap-10 pt-[clamp(2.5rem,7vh,5rem)]'>
          <Header reduced={reduced} />
          <div className='flex shrink-0 flex-col items-end gap-4 pb-2'>
            <p className='text-sm tabular-nums text-white/55' style={HEADING}>
              <span className='text-white'>{String(Math.min(active + 1, SLIDES.length)).padStart(2, '0')}</span> / {String(SLIDES.length).padStart(2, '0')}
            </p>
            <span className='relative block h-px w-48 bg-white/10'>
              <motion.span className='absolute inset-0 origin-left' style={{ scaleX: bar, background: GRADIENT }} />
            </span>
            <AllWorkLink />
          </div>
        </div>

        <div className='relative min-h-0 flex-1 pb-[clamp(1.5rem,5vh,3rem)] pt-[clamp(1.25rem,4vh,2.5rem)]'>
          <motion.div ref={track} className='flex h-full w-max gap-6 pr-[10vw]' style={{ x, paddingLeft: 'max(var(--xlu-gutter), calc((100vw - 84rem) / 2 + var(--xlu-gutter)))' }}>
            {SLIDES.map((s, i) => (
              <Card key={s.client} slide={s} index={i} active={i === active} className={`h-full w-[clamp(520px,52vw,960px)] ${i === active ? 'border-white/15' : 'scale-[0.97] opacity-55'}`} />
            ))}
            {/* End card */}
            <div className={`flex h-full w-[clamp(320px,30vw,480px)] flex-col justify-center rounded-[28px] border border-dashed border-white/15 p-10 transition-opacity duration-700 ${active === count - 1 ? 'opacity-100' : 'opacity-50'}`}>
              <p className='text-[11px] uppercase tracking-[0.3em] text-white/55'>12+ brands shipped</p>
              <p className='mt-4 text-[clamp(2rem,3vw,3rem)] font-medium leading-[1] tracking-[-0.04em] text-white' style={HEADING}>{SHOWCASE_COPY.endTitle}</p>
              <div className='mt-8 flex flex-col items-start gap-5'>
                <button type='button' onClick={scrollToContact} className='group inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
                  Let’s Build Together
                  <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'><ArrowUpRight /></span>
                </button>
                <AllWorkLink />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/** Phones and tablets: header, then cards that rise in as they scroll into view. */
function StackedCards({ reduced }: { reduced: boolean }) {
  return (
    <div className='xlu-container pb-12 pt-10 lg:hidden'>
      <Header reduced={reduced} />
      <div className='mt-10 flex flex-col gap-6'>
        {SLIDES.slice(0, MOBILE_COUNT).map((s, i) => (
          <motion.div key={s.client} initial={{ opacity: 0, y: reduced ? 0 : 48 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.9, ease: EASE }}>
            <Card slide={s} index={i} active className='h-[min(78svh,560px)]' />
          </motion.div>
        ))}
      </div>
      <div className='mt-10 flex flex-wrap items-center gap-6'>
        <button type='button' onClick={scrollToContact} className='inline-flex h-12 items-center rounded-full bg-white px-6 text-[15px] font-medium text-[#07070B]'>Let’s Build Together</button>
        <AllWorkLink />
      </div>
    </div>
  );
}

export default function SolutionsShowcase() {
  const reduced = useReducedMotion() ?? false;
  return (
    // A rounded sheet that slides up over the pinned hero (lg:-mt pulls it into the hero's scroll runway).
    <section id='services' aria-label='Our solutions and client work' className='xlu relative z-10 -mt-8 rounded-t-[32px] border-t border-white/[0.08] lg:-mt-[100svh] lg:rounded-t-[48px]' style={{ background: '#0C0C13', boxShadow: '0 -40px 100px rgba(0,0,0,0.6)' }}>
      <style>{PAN_CSS}</style>
      {/* Glowing top edge */}
      <span aria-hidden className='pointer-events-none absolute inset-x-[12%] top-0 h-px' style={{ background: 'linear-gradient(90deg, transparent, #22D3EE, #A855F7, transparent)' }} />
      <span aria-hidden className='pointer-events-none absolute left-1/2 top-0 h-40 w-[60%] -translate-x-1/2 rounded-full opacity-40' style={{ background: 'radial-gradient(circle, rgba(110,70,210,0.5), transparent 70%)' }} />
      <DesktopTrack reduced={reduced} />
      <StackedCards reduced={reduced} />
    </section>
  );
}
