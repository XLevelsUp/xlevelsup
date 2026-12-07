'use client';

// /solutions/digital-marketing: a fan of real client reels playing in phones, the real reach numbers from Instagram insights, a swipeable reel carousel, how a reel gets made, and a close. Videos live in /public/marketing/<client>/ (WebM + WebP poster) and only play while on screen.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, animate, m as motion, useInView, useReducedMotion } from 'framer-motion';
import { useMotionPaused } from '@/components/motion/motionPause';
import { EASE, Eyebrow, GRADIENT, GRADIENT_TEXT, HEADING, rise } from '@/components/sections/landing';
import RevealTitle from '@/components/sections/RevealTitle';

const VIOLET = '#A78BFA';
const INK = '#0C0C13';
const S = 'clamp(4rem,10vh,7rem)'; // the one gap between sections

const REELS = [
  { slug: 'alusea/reel-window-showcase', client: 'Alusea', what: 'Product showcase', tint: '#3B5BA9' },
  { slug: 'meetmypets/reel-every-pet-welcome', client: 'MeetMyPets', what: 'Launch teaser', tint: '#FF5A7A' },
  { slug: 'sakthi-chains/reel-ring-collection', client: 'Sakthi Chains', what: 'Collection reel', tint: '#C9A24A' },
  { slug: 'meetmypets/reel-cat-attention', client: 'MeetMyPets', what: 'Animated story', tint: '#FBBF24' },
];

// Instagram account insights, last 90 days (screenshots shared 2 Dec 2026).
const ACCOUNTS = [
  { client: 'MeetMyPets', views: 368470, viewers: 301562, nonFollowers: 98.9, reels: 84.2 },
  { client: 'Alusea', views: 140951, viewers: 62065, nonFollowers: 93.8, reels: 95.6 },
];
const TOTAL_VIEWS = ACCOUNTS.reduce((s, a) => s + a.views, 0);

const STEPS = [
  { n: '01', title: 'Hook', line: 'A script built around the first two seconds.', icon: '✍️' },
  { n: '02', title: 'Shoot', line: 'On location, product-first, phone-native.', icon: '🎬' },
  { n: '03', title: 'Post', line: 'Reels, posts and stories on a steady rhythm.', icon: '📲' },
  { n: '04', title: 'Boost', line: 'Winners pushed with Meta ads to new people.', icon: '🚀' },
];

// Content calendar: what goes out each day of a typical month (R reel, P post/carousel, S story, A ad, - rest).
// icon: a 24×24 stroke path (reel = video camera, post = picture, story = story ring, ad = megaphone).
const KINDS = {
  R: { label: 'Reel', short: 'Reel', color: '#F43F5E', icon: 'M3 7h12v10H3zM15 10.5l6-3.5v10l-6-3.5' },
  P: { label: 'Post & carousel', short: 'Post', color: '#22D3EE', icon: 'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 8.5h.01' },
  S: { label: 'Story', short: 'Story', color: '#FBBF24', icon: 'M12 3a9 9 0 11-6.4 2.6M12 8v8M8 12h8' },
  A: { label: 'Meta ad', short: 'Ad', color: '#A855F7', icon: 'M3 10v4h3l7 4V6L6 10H3zM17 9a4 4 0 010 6' },
} as const;

function KindIcon({ d, color, size = 16 }: { d: string; color: string; size?: number }) {
  return <svg width={size} height={size} viewBox='0 0 24 24' fill='none' stroke={color} strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true' className='shrink-0'><path d={d} /></svg>;
}
const MONTH = 'RSP-RAS' + 'SRAPS-R' + 'RPS-RAS' + 'SRAPSR-';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Hero reactions and notifications (illustrative, no numbers).
const REACTIONS = ['❤️', '🔥', '😍', '👀', '❤️', '🙌', '💬', '❤️'];
const NOTES = [
  { icon: '❤️', text: 'Liked your reel' },
  { icon: '➕', text: 'Started following you' },
  { icon: '🔖', text: 'Saved your post' },
  { icon: '💬', text: '“Price please?”' },
  { icon: '↗️', text: 'Shared to their story' },
];

const CSS = `
@keyframes mk-rise { 0% { transform: translate3d(0,0,0) scale(.6); opacity: 0; } 12% { opacity: 1; } 100% { transform: translate3d(var(--dx), -320px, 0) scale(1.15); opacity: 0; } }
.mk-rise { animation: mk-rise 5.5s cubic-bezier(.2,.6,.3,1) infinite; }
@media (prefers-reduced-motion: reduce) { .mk-rise { animation: none; opacity: 0; } }
`;

/** Notification toasts cycling next to the phones. */
function Toasts({ reduced }: { reduced: boolean }) {
  const [i, setI] = useState(0);
  const paused = useMotionPaused();
  useEffect(() => {
    if (reduced || paused) return;
    const t = setInterval(() => setI((n) => (n + 1) % NOTES.length), 2200);
    return () => clearInterval(t);
  }, [reduced, paused]);
  const n = NOTES[i];
  return (
    <div className='absolute right-0 top-[12%] z-20 h-12 w-[min(60%,250px)] max-sm:right-2' aria-hidden>
      <AnimatePresence mode='popLayout'>
        <motion.div key={i} initial={{ opacity: 0, y: 16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -16, scale: 0.95 }} transition={{ duration: 0.45, ease: EASE }} className='flex items-center gap-3 rounded-2xl border border-white/10 bg-[#16161f]/95 px-3 py-2.5 text-[13px] text-white shadow-[0_20px_40px_-20px_rgba(0,0,0,0.9)] backdrop-blur'>
          <span className='grid h-7 w-7 shrink-0 place-items-center rounded-full text-[14px]' style={{ background: GRADIENT }}>{n.icon}</span>
          <span className='truncate'>{n.text}</span>
          <span className='ml-auto text-[11px] text-white/55'>now</span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** Four weeks of content filling in, day by day. */
function Calendar({ reduced }: { reduced: boolean }) {
  return (
    <div className='rounded-[28px] bg-[#0C0C13] p-4 text-white md:p-7'>
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <p className='text-[clamp(1.4rem,2.2vw,2rem)] font-medium tracking-[-0.03em]' style={HEADING}>A month on your feed</p>
        <div className='flex flex-wrap gap-3 text-[13px] text-white/70'>
          {Object.values(KINDS).map((k) => <span key={k.label} className='flex items-center gap-1.5'><KindIcon d={k.icon} color={k.color} />{k.label}</span>)}
        </div>
      </div>
      <div className='mt-6 grid grid-cols-7 gap-1.5 md:gap-2.5'>
        {DAYS.map((d) => <span key={d} className='pb-1 text-center text-[11px] uppercase tracking-[0.15em] text-white/55'>{d}</span>)}
        {MONTH.split('').map((c, i) => {
          const k = c === '-' ? null : KINDS[c as keyof typeof KINDS];
          return (
            <motion.div key={i} initial={{ opacity: 0, scale: reduced ? 1 : 0.6 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, amount: 0.2 }} transition={{ type: 'spring', stiffness: 320, damping: 22, delay: reduced ? 0 : 0.15 + i * 0.035 }} className='relative flex aspect-square flex-col justify-between rounded-lg border border-white/[0.06] p-1.5 md:aspect-[5/4] md:rounded-xl md:p-2.5 lg:aspect-[2/1]' style={{ background: k ? `${k.color}1f` : 'rgba(255,255,255,0.02)' }}>
              <span className='text-[10px] tabular-nums text-white/55 md:text-[12px]'>{i + 1}</span>
              {k && (
                <span className='flex items-center gap-1.5'>
                  <KindIcon d={k.icon} color={k.color} size={15} />
                  <span className='hidden truncate text-[12px] font-medium text-white/85 lg:block'>{k.short}</span>
                </span>
              )}
            </motion.div>
          );
        })}
      </div>
      <p className='mt-5 text-[14px] text-white/50'>Planned a month ahead, shot in batches, posted on a steady rhythm, with monthly insights to see what worked.</p>
    </div>
  );
}

const fmt = (n: number) => n.toLocaleString('en-IN');

/** A reel in a phone frame. Plays (muted, looping) only while on screen; tap the speaker to hear it. */
function Phone({ slug, className = '', sound = false, reduced }: { slug: string; className?: string; sound?: boolean; reduced: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const seen = useInView(ref, { amount: 0.4 });
  const [muted, setMuted] = useState(true);
  const paused = useMotionPaused(); // site-wide pause button stops every reel
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (seen && !reduced && !paused) v.play().catch(() => { });
    else v.pause();
  }, [seen, reduced, paused]);
  return (
    <div className={`relative overflow-hidden rounded-[30px] border-[6px] border-[#1c1c26] bg-black shadow-[0_40px_80px_-30px_rgba(0,0,0,0.95)] ${className}`}>
      <span aria-hidden className='absolute left-1/2 top-2 z-10 h-4 w-16 -translate-x-1/2 rounded-full bg-black' />
      <video ref={ref} className='block aspect-[9/16] w-full object-cover' src={`/marketing/${slug}.webm`} poster={`/marketing/${slug}.webp`} muted={muted} loop playsInline preload='metadata' aria-label='Client reel by XLEVELSUP' />
      {sound && (
        <button type='button' onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Turn sound on' : 'Mute'} className='absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition-colors hover:bg-white hover:text-black'>
          <svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <path d='M11 5L6 9H3v6h3l5 4V5z' />
            {muted ? <path d='M22 9l-6 6M16 9l6 6' /> : <path d='M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13' />}
          </svg>
        </button>
      )}
    </div>
  );
}

/** Counts up once when it scrolls into view. */
function Count({ to, decimals = 0, suffix = '', reduced }: { to: number; decimals?: number; suffix?: string; reduced: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  useEffect(() => {
    const el = ref.current;
    if (!el || !seen) return;
    const show = (v: number) => { el.textContent = (decimals ? v.toFixed(decimals) : fmt(Math.round(v))) + suffix; };
    if (reduced) { show(to); return; }
    const c = animate(0, to, { duration: 1.6, ease: EASE, onUpdate: show });
    return () => c.stop();
  }, [seen, to, decimals, suffix, reduced]);
  return <span ref={ref}>{reduced ? (decimals ? to.toFixed(decimals) : fmt(to)) + suffix : `0${suffix}`}</span>;
}

/** Swipeable reel carousel with arrows; each reel can be unmuted. */
function Carousel({ reduced }: { reduced: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const step = (d: number) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>('[data-reel]');
    el.scrollBy({ left: d * ((card?.offsetWidth ?? 280) + 20), behavior: reduced ? 'auto' : 'smooth' });
  };
  const onScroll = () => {
    const el = track.current;
    const card = el?.querySelector<HTMLElement>('[data-reel]');
    if (el && card) setAt(Math.round(el.scrollLeft / (card.offsetWidth + 20)));
  };
  const arrow = 'grid h-12 w-12 place-items-center rounded-full border border-white/15 text-white transition-colors hover:bg-white hover:text-[#07070B] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white';
  return (
    <section className='pt-[clamp(4rem,10vh,7rem)]'>
      <div className='xlu-container flex flex-wrap items-end justify-between gap-6'>
        <div>
          <RevealTitle lines={['Creativity in Motion.']} reduced={reduced} className='text-[clamp(2.2rem,4.4vw,3.75rem)]' />
          <p className='mt-3 text-[15px] text-white/50'>Swipe through. Tap the speaker for sound.</p>
        </div>
        <div className='flex gap-2 lg:hidden'>
          <button type='button' aria-label='Previous reel' onClick={() => step(-1)} disabled={at === 0} className={arrow}>←</button>
          <button type='button' aria-label='Next reel' onClick={() => step(1)} disabled={at >= REELS.length - 1} className={arrow}>→</button>
        </div>
      </div>
      <div ref={track} onScroll={onScroll} className='mt-10 flex snap-x snap-mandatory scroll-px-[var(--xlu-gutter)] gap-5 overflow-x-auto scroll-smooth px-[var(--xlu-gutter)] pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-auto lg:grid lg:max-w-[84rem] lg:grid-cols-4 lg:overflow-visible lg:pb-0'>
        {REELS.map((r, i) => (
          <motion.figure key={r.slug} data-reel initial={{ opacity: 0, y: reduced ? 0 : 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.8, ease: EASE, delay: i * 0.08 }} className='w-[min(64vw,260px)] shrink-0 snap-start lg:w-auto'>
            <div className='rounded-[36px] p-2' style={{ background: `radial-gradient(circle at 50% 0%, ${r.tint}55, transparent 70%)` }}>
              <Phone slug={r.slug} sound reduced={reduced} />
            </div>
            <figcaption className='mt-4 flex items-baseline justify-between gap-3 px-1'>
              <span className='text-[17px] font-medium text-white' style={HEADING}>{r.client}</span>
              <span className='text-[13px] text-white/50'>{r.what}</span>
            </figcaption>
          </motion.figure>
        ))}
      </div>
      <div className='mt-4 flex justify-center gap-2 lg:hidden' aria-hidden>
        {REELS.map((r, i) => <span key={r.slug} className={`h-1.5 rounded-full transition-all duration-500 ${i === at ? 'w-6 bg-white' : 'w-1.5 bg-white/25'}`} />)}
      </div>
    </section>
  );
}

export default function MarketingView() {
  const reduced = useReducedMotion() ?? false;
  return (
    <main className='xlu relative -mt-20 overflow-x-clip' style={{ background: INK }}>
      <style>{CSS}</style>
      {/* Hero: the line on the left, a fan of real reels playing on the right, reactions floating up */}
      <section className='xlu-container grid items-center gap-12 pt-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'>
        <div>
          <Eyebrow>Digital marketing</Eyebrow>
          <RevealTitle instant lines={['Turn Attention', 'into Action.']} reduced={reduced} className='mt-5 text-[clamp(2.6rem,6vw,5.5rem)]' />
          <p className='xlu-rise-in mt-6 max-w-[46ch] text-[17px] leading-relaxed text-white/60' style={{ ...HEADING, animationDelay: '0.25s' }}>
            We combine creative content, social media marketing and performance advertising to help your brand reach the right audience.
          </p>
          <div className='xlu-rise-in mt-8 flex flex-wrap items-center gap-6' style={{ animationDelay: '0.35s' }}>
            <Link href='/contact' className='group inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
              Let’s Build Together
              <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
            </Link>
            <span className='text-[14px] text-white/50'><span className='font-medium text-white'>{fmt(TOTAL_VIEWS)}</span> views in 90 days</span>
          </div>
        </div>
        <div className='relative mx-auto h-[clamp(420px,60vh,600px)] w-full max-w-[560px]'>
          {[{ i: 2, x: '-128%', r: -10, y: 40, w: 'w-[38%]' }, { i: 3, x: '28%', r: 10, y: 40, w: 'w-[38%]' }, { i: 0, x: '-50%', r: 0, y: 0, w: 'w-[46%]' }].map((p, k) => (
            <motion.div key={p.i} initial={{ opacity: 0, y: reduced ? 0 : 80, rotate: 0 }} animate={{ opacity: 1, y: p.y, rotate: p.r }} transition={{ duration: 1.1, ease: EASE, delay: 0.2 + k * 0.12 }} className={`absolute left-1/2 top-0 ${p.w}`} style={{ x: p.x, zIndex: k === 2 ? 3 : 1 }}>
              <Phone slug={REELS[p.i].slug} reduced={reduced} />
            </motion.div>
          ))}
          {/* Reactions drifting up from behind the phones */}
          <div aria-hidden className='pointer-events-none absolute inset-x-0 bottom-[10%] z-[5] h-0'>
            {REACTIONS.map((r, i) => (
              <span key={i} className='mk-rise absolute text-[clamp(20px,2.4vw,30px)] opacity-0' style={{ left: `${12 + ((i * 37) % 76)}%`, animationDelay: `${i * 0.7}s`, ['--dx' as string]: `${(i % 2 ? 1 : -1) * (10 + (i * 7) % 30)}px` }}>{r}</span>
            ))}
          </div>
          <Toasts reduced={reduced} />
          <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease: EASE, delay: 0.9 }} className='absolute bottom-[6%] left-[4%] z-10 flex items-center gap-2 rounded-full border border-white/10 bg-[#111119]/90 px-4 py-2 text-[13px] text-white backdrop-blur'>
            <span className='h-2 w-2 animate-pulse rounded-full bg-[#F43F5E]' />Live client reels
          </motion.span>
        </div>
      </section>

      {/* Real reach: two accounts we run, straight from Instagram insights */}
      <section className='xlu-container' style={{ paddingTop: S }}>
        <RevealTitle lines={['Real Audiences.', 'Measurable Impact.']} reduced={reduced} className='text-[clamp(2.2rem,4.4vw,3.75rem)]' />
        <p className='mt-3 text-[15px] text-white/50'>Instagram insights, last 90 days, for two accounts we run.</p>
        <div className='mt-10 grid gap-4 md:grid-cols-2'>
          {ACCOUNTS.map((a, i) => (
            <motion.div key={a.client} {...rise(reduced, i * 0.1)} className='relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#111119] p-6 md:p-7'>
              <span aria-hidden className='pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full opacity-25 blur-3xl' style={{ background: GRADIENT }} />
              <p className='relative text-[13px] uppercase tracking-[0.25em] text-white/55'>{a.client}</p>
              <p className='relative mt-3 text-[clamp(2.4rem,4vw,3.5rem)] font-medium leading-none tracking-[-0.05em] tabular-nums' style={{ ...HEADING, ...GRADIENT_TEXT }}><Count to={a.views} reduced={reduced} /></p>
              <p className='relative mt-2 text-[15px] text-white/60'>views · <span className='text-white'><Count to={a.viewers} reduced={reduced} /></span> people reached</p>
              <div className='relative mt-6 space-y-3'>
                {[['From non-followers', a.nonFollowers], ['From reels', a.reels]].map(([label, v]) => (
                  <div key={label as string}>
                    <div className='flex justify-between text-[14px]'><span className='text-white/60'>{label}</span><span className='font-medium text-white tabular-nums'><Count to={v as number} decimals={1} suffix='%' reduced={reduced} /></span></div>
                    <div className='mt-2 h-2 overflow-hidden rounded-full bg-white/10'>
                      <motion.span className='block h-full origin-left rounded-full' style={{ background: GRADIENT, width: `${v}%` }} initial={{ scaleX: reduced ? 1 : 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease: EASE, delay: 0.2 }} />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <Carousel reduced={reduced} />

      {/* How a reel gets made, on violet */}
      <section style={{ marginTop: S, background: VIOLET, color: INK }}>
        <div className='xlu-container' style={{ paddingTop: S, paddingBottom: S }}>
          <RevealTitle lines={['From Strategy to Spotlight.']} reduced={reduced} className='text-[clamp(2.2rem,4.4vw,3.75rem)] text-[#0C0C13]' accent={{ color: INK }} />
          <div className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            {STEPS.map((s, i) => (
              <motion.div key={s.n} initial={{ opacity: 0, y: reduced ? 0 : 30, rotate: reduced ? 0 : (i % 2 ? 2 : -2) }} whileInView={{ opacity: 1, y: 0, rotate: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.8, ease: EASE, delay: i * 0.1 }} className='flex min-h-[150px] flex-col rounded-[20px] bg-[#0C0C13] p-5 text-white'>
                <span className='flex items-center justify-between'>
                  <span className='text-[13px] tabular-nums text-white/55'>{s.n}</span>
                  <span className='grid h-9 w-9 place-items-center rounded-xl bg-white/[0.06] text-[16px]' aria-hidden>{s.icon}</span>
                </span>
                <span className='mt-auto text-[clamp(1.35rem,1.7vw,1.6rem)] font-medium leading-none tracking-[-0.04em]' style={HEADING}>{s.title}</span>
                <span className='mt-2 text-[14px] text-white/60'>{s.line}</span>
              </motion.div>
            ))}
          </div>
          <div className='mt-4'>
            <Calendar reduced={reduced} />
          </div>
        </div>
      </section>

      {/* Close */}
      <section className='xlu-container' style={{ paddingTop: S, paddingBottom: S }}>
        <motion.div {...rise(reduced)} className='relative flex flex-col items-start justify-between gap-8 overflow-hidden rounded-[32px] border border-white/[0.08] bg-[#111119] p-8 md:flex-row md:items-end md:p-12'>
          <span aria-hidden className='pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-30 blur-3xl' style={{ background: GRADIENT }} />
          <h2 className='relative text-[clamp(2.2rem,4.6vw,4rem)] font-medium leading-[0.98] tracking-[-0.045em] text-white' style={HEADING}>Let’s Make Your Brand<br />Stand Out.</h2>
          <Link href='/contact' className='group relative inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
            Let’s Build Together
            <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
          </Link>
        </motion.div>
      </section>
    </main>
  );
}
