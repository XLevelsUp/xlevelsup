'use client';

// /solutions/growth-systems: SEO + Google Ads + tracking. A search page that types itself and puts "your brand" on top, three pillar tiles with small live pictures, the lead journey traced on violet, and a close. Illustrative only: no client claims or invented numbers.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, m as motion, useReducedMotion } from 'framer-motion';
import { EASE, Eyebrow, GRADIENT, HEADING, rise } from '@/components/sections/landing';
import RevealTitle from '@/components/sections/RevealTitle';

const VIOLET = '#A78BFA';
const INK = '#0C0C13';
const S = 'clamp(4rem,10vh,7rem)'; // the one gap between sections

const QUERIES = ['aluminium windows near me', 'silk sarees in coimbatore', 'best jewellery shop near me'];

const JOURNEY = [
  { title: 'Search', line: 'They look for what you sell.', icon: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4' },
  { title: 'Click', line: 'Your ad or your page, on top.', icon: 'M9 3v10l3-3 2.5 5 2-1L14 9h4z' },
  { title: 'Lead', line: 'A form, a call or a WhatsApp.', icon: 'M21 12a8 8 0 01-11.5 7.2L4 21l1.8-5.5A8 8 0 1121 12z' },
  { title: 'Follow-up', line: 'Automatic messages, same day.', icon: 'M4 6h16v12H4zM4 7l8 6 8-6' },
  { title: 'Sale', line: 'Traced back to the keyword.', icon: 'M5 12l4 4L19 6' },
];

const OFFERS = [
  { title: 'Server-side tracking', line: 'Conversions counted even with iOS limits and ad blockers.' },
  { title: 'Automated follow-up', line: 'WhatsApp, SMS and email sequences triggered by what leads do.' },
  { title: 'Live ROAS dashboard', line: 'See what each rupee of ad spend brought back, any day.' },
];

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return <svg width={size} height={size} viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d={d} /></svg>;
}

/** Hero picture: a search results page that types a query, then shows your ad and your page at the top. */
function SearchDemo({ reduced }: { reduced: boolean }) {
  const [q, setQ] = useState(0);
  const [typed, setTyped] = useState(reduced ? QUERIES[0] : '');
  const [manual, setManual] = useState(false); // once the visitor types, the demo stops auto-typing and follows them
  const done = manual ? typed.trim().length > 2 : typed === QUERIES[q];
  const topic = manual ? typed.trim() : QUERIES[q].replace(/ near me| in coimbatore/, '');
  useEffect(() => {
    if (reduced || manual) return;
    const full = QUERIES[q];
    if (typed.length < full.length) {
      const t = setTimeout(() => setTyped(full.slice(0, typed.length + 1)), 55);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => { setQ((n) => (n + 1) % QUERIES.length); setTyped(''); }, 3600);
    return () => clearTimeout(t);
  }, [typed, q, reduced, manual]);

  const row = (i: number) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, ease: EASE, delay: i * 0.12 } });
  return (
    <div className='relative mx-auto w-full max-w-[560px] overflow-hidden rounded-[24px] border border-white/10 bg-[#111119] p-5 shadow-[0_50px_120px_-40px_rgba(34,211,238,0.35)] md:p-6'>
      <p className='mb-3 flex items-center gap-2 text-[12px] font-medium text-[#67E8F9]'><span className='h-1.5 w-1.5 animate-pulse rounded-full bg-[#22D3EE]' />{manual ? 'This could be you on Google' : 'Try it: type what you sell'}</p>
      <label className='flex items-center gap-3 rounded-full border border-white/15 bg-white/[0.04] px-4 py-3 text-[15px] text-white transition-colors focus-within:border-[#22D3EE]/60'>
        <span className='text-white/50'><Icon d='M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4' size={18} /></span>
        <span className='sr-only'>Type what your business sells</span>
        <input value={typed} onFocus={() => { if (!manual) { setManual(true); setTyped(''); } }} onChange={(e) => { setManual(true); setTyped(e.target.value.slice(0, 48)); }} placeholder='e.g. wedding photographer' className='w-full min-w-0 bg-transparent caret-[#22D3EE] outline-none placeholder:text-white/50' />
      </label>
      <div className='mt-5 min-h-[300px] space-y-3' aria-hidden>
        <AnimatePresence mode='wait'>
          {done && (
            <motion.div key={manual ? 'you' : q} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className='space-y-3'>
              <motion.div {...row(0)} className='rounded-2xl border border-[#A855F7]/40 bg-[#A855F7]/10 p-4'>
                <span className='text-[11px] font-semibold uppercase tracking-[0.15em] text-[#C4B5FD]'>Sponsored · Google Ads</span>
                <p className='mt-1 text-[17px] font-medium text-white' style={HEADING}>Your Brand · Visit our showroom today</p>
                <p className='text-[13px] text-white/50'>yourbrand.com · Call now · Get directions</p>
              </motion.div>
              <motion.div {...row(1)} className='relative rounded-2xl p-[1.5px]' style={{ background: GRADIENT }}>
                <div className='rounded-[15px] bg-[#111119] p-4'>
                  <span className='text-[11px] font-semibold uppercase tracking-[0.15em] text-[#67E8F9]'>#1 on Google · SEO</span>
                  <p className='mt-1 text-[17px] font-medium text-white' style={HEADING}>Your Brand: {topic}</p>
                  <p className='text-[13px] text-white/50'>yourbrand.com · ★★★★★ reviews · Open now</p>
                </div>
              </motion.div>
              {[0, 1].map((k) => (
                <motion.div key={k} {...row(2 + k)} className='rounded-2xl border border-white/[0.06] p-4'>
                  <span className='block h-3 w-1/3 rounded-full bg-white/10' />
                  <span className='mt-2 block h-3 w-2/3 rounded-full bg-white/[0.07]' />
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** SEO tile: your page climbing the results list. */
function RankArt({ on }: { on: boolean }) {
  return (
    <div className='relative h-full px-6 py-5'>
      {[0, 1, 2, 3, 4].map((i) => <span key={i} className='mb-2 block h-[14%] rounded-lg bg-white/[0.05]' style={{ width: `${88 - i * 8}%` }} />)}
      <motion.span className='absolute left-6 right-10 flex h-[14%] items-center gap-2 rounded-lg px-3 text-[12px] font-semibold text-[#07070B]' style={{ background: '#22D3EE' }} initial={{ top: '78%' }} animate={{ top: on ? '8%' : '78%' }} transition={{ duration: 1.6, ease: EASE, delay: 0.3 }}>
        ↑ yourbrand.com
      </motion.span>
    </div>
  );
}

/** Ads tile: search terms matched to your ad. */
function AdsArt({ on }: { on: boolean }) {
  const terms = ['windows near me', 'upvc vs aluminium', 'sliding door price'];
  return (
    <div className='flex h-full flex-col justify-center gap-2.5 px-6'>
      {terms.map((t, i) => (
        <motion.div key={t} className='flex items-center gap-2 text-[13px]' initial={{ opacity: 0, x: -20 }} animate={on ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.6, ease: EASE, delay: 0.2 + i * 0.25 }}>
          <span className='rounded-full border border-white/15 px-3 py-1 text-white/80'>{t}</span>
          <span className='h-px flex-1 bg-gradient-to-r from-white/30 to-[#A855F7]' />
          <span className='rounded-full bg-[#A855F7] px-2.5 py-1 text-[11px] font-semibold text-white'>Ad</span>
        </motion.div>
      ))}
    </div>
  );
}

/** Tracking tile: events flowing into one place. */
function TrackArt({ on }: { on: boolean }) {
  const ev = ['Click', 'Form', 'Call', 'Sale'];
  return (
    <div className='flex h-full items-center justify-between gap-1 px-5'>
      {ev.map((e, i) => (
        <motion.span key={e} className='flex flex-1 items-center' initial={{ opacity: 0, scale: 0.6 }} animate={on ? { opacity: 1, scale: 1 } : {}} transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.2 + i * 0.2 }}>
          <span className='grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-[11px] font-medium text-white'>{e}</span>
          {i < ev.length - 1 && <span className='relative mx-1 h-[2px] flex-1 overflow-hidden rounded-full bg-white/10'><span className='gr-flow absolute inset-y-0 w-1/2 rounded-full bg-[#FBBF24]' /></span>}
        </motion.span>
      ))}
    </div>
  );
}

const PILLARS = [
  { title: 'SEO', line: 'Rank for what your customers search, page by page.', color: '#22D3EE', Art: RankArt },
  { title: 'Google Ads', line: 'Show up the moment they’re ready to buy.', color: '#A855F7', Art: AdsArt },
  { title: 'Tracking', line: 'Every click, call and sale counted in one place.', color: '#FBBF24', Art: TrackArt },
];

// Radar pings: where (percent of the radar) and what someone nearby searched. Illustrative.
const PINGS = [
  { x: 30, y: 28, q: 'tile shop near me' },
  { x: 70, y: 22, q: 'best dentist rs puram' },
  { x: 78, y: 58, q: 'silk saree showroom' },
  { x: 24, y: 66, q: 'upvc windows price' },
  { x: 52, y: 80, q: 'photo studio for rent' },
  { x: 58, y: 40, q: 'gold rings new design' },
];

const CSS = `
@keyframes gr-flow { from { transform: translateX(-100%); } to { transform: translateX(220%); } }
.gr-flow { animation: gr-flow 1.6s linear infinite; }
@keyframes gr-sweep { to { transform: rotate(360deg); } }
.gr-sweep { animation: gr-sweep 6s linear infinite; }
@keyframes gr-ping { 0%, 100% { opacity: 0; transform: translate(-50%,-50%) scale(.6); } 6%, 30% { opacity: 1; transform: translate(-50%,-50%) scale(1); } 40% { opacity: 0; } }
.gr-ping { animation: gr-ping 9s ease-out infinite; opacity: 0; }
@keyframes gr-ring { 0% { transform: scale(.4); opacity: .9; } 100% { transform: scale(2.6); opacity: 0; } }
.gr-ring { animation: gr-ring 1.8s ease-out infinite; }
@media (prefers-reduced-motion: reduce) { .gr-flow, .gr-sweep, .gr-ring { animation: none; } .gr-ping { animation: none; opacity: 1; transform: translate(-50%,-50%); } }
html.xlu-paused .gr-ping { animation: none !important; opacity: 1; transform: translate(-50%,-50%); }
`;

/** Local SEO: a radar over your city, with searches popping up around your shop. */
function Radar({ reduced }: { reduced: boolean }) {
  return (
    <section className='xlu-container' style={{ paddingTop: S }}>
      <div className='grid items-center gap-10 overflow-hidden rounded-[32px] border border-white/[0.08] bg-[#0f0f17] p-6 md:p-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]'>
        <div>
          <RevealTitle lines={['Be the Business', 'They Find.']} reduced={reduced} className='text-[clamp(2rem,3.6vw,3.25rem)]' />
          <motion.p {...rise(reduced, 0.2)} className='mt-5 max-w-[38ch] text-[16px] leading-relaxed text-white/60'>
            Local SEO puts you on Google Maps and in the local results, so the people searching around your shop find you first, not a competitor down the road.
          </motion.p>
          <motion.ul {...rise(reduced, 0.3)} className='mt-6 space-y-2.5 text-[15px] text-white/80'>
            {['Google Business Profile, set up and kept fresh', 'Reviews that build trust, answered on time', 'Pages for every area and service you cover'].map((t) => (
              <li key={t} className='flex items-start gap-3'><span className='mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#22D3EE]' />{t}</li>
            ))}
          </motion.ul>
        </div>
        <div className='relative mx-auto aspect-square w-full max-w-[520px]' aria-hidden>
          {[1, 0.72, 0.44].map((s) => <span key={s} className='absolute left-1/2 top-1/2 rounded-full border border-[#22D3EE]/20' style={{ width: `${s * 100}%`, height: `${s * 100}%`, transform: 'translate(-50%,-50%)' }} />)}
          <span className='absolute inset-0 rounded-full' style={{ backgroundImage: 'linear-gradient(rgba(34,211,238,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.07) 1px, transparent 1px)', backgroundSize: '40px 40px', maskImage: 'radial-gradient(circle, black 60%, transparent 71%)', WebkitMaskImage: 'radial-gradient(circle, black 60%, transparent 71%)' }} />
          <span className='gr-sweep absolute inset-0 rounded-full' style={{ background: 'conic-gradient(from 0deg, rgba(34,211,238,0.35), transparent 22%)' }} />
          {/* Your shop in the middle */}
          <span className='absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2'>
            <span className='gr-ring absolute inset-0 rounded-full bg-[#22D3EE]' />
            <span className='relative flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-[#07070B] shadow-xl'>📍 Your shop</span>
          </span>
          {PINGS.map((p, i) => (
            <span key={p.q} className='gr-ping absolute z-20 flex items-center gap-2 whitespace-nowrap rounded-full border border-white/10 bg-[#16161f]/95 px-3 py-1.5 text-[12px] text-white shadow-lg backdrop-blur' style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${i * 1.5}s` }}>
              <span className='h-1.5 w-1.5 rounded-full bg-[#22D3EE]' />{p.q}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pillar({ p, i, reduced }: { p: (typeof PILLARS)[number]; i: number; reduced: boolean }) {
  const [on, setOn] = useState(reduced);
  return (
    <motion.div {...rise(reduced, i * 0.1)} onViewportEnter={() => setOn(true)} viewport={{ once: true, amount: 0.5 }} className='overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#111119]'>
      <div className='h-44 border-b border-white/[0.06]' style={{ background: `radial-gradient(circle at 85% 0%, ${p.color}33, transparent 60%)` }}>
        <p.Art on={on} />
      </div>
      <div className='p-6'>
        <p className='flex items-center gap-2 text-[clamp(1.3rem,1.8vw,1.6rem)] font-medium tracking-[-0.03em] text-white' style={HEADING}><span className='h-2.5 w-2.5 rounded-full' style={{ background: p.color }} />{p.title}</p>
        <p className='mt-2 text-[15px] text-white/55'>{p.line}</p>
      </div>
    </motion.div>
  );
}

export default function GrowthView() {
  const reduced = useReducedMotion() ?? false;
  return (
    <main className='xlu relative -mt-20 overflow-x-clip' style={{ background: INK }}>
      <style>{CSS}</style>

      {/* Hero */}
      <section className='xlu-container grid items-center gap-12 pt-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'>
        <div>
          <Eyebrow>Growth systems</Eyebrow>
          <RevealTitle instant lines={['Get Discovered.', 'Turn Searches into Opportunities.']} reduced={reduced} className='mt-5 text-[clamp(2.4rem,4.4vw,4.25rem)]' />
          <p className='xlu-rise-in mt-6 max-w-[44ch] text-[17px] leading-relaxed text-white/60' style={{ ...HEADING, animationDelay: '0.25s' }}>
            Get discovered by the right customers with SEO, Google Ads, local search optimization and conversion tracking.
          </p>
          <div className='xlu-rise-in mt-8' style={{ animationDelay: '0.35s' }}>
            <Link href='/contact' className='group inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
              Get a free growth audit
              <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
            </Link>
          </div>
        </div>
        <motion.div initial={{ opacity: 0, y: reduced ? 0 : 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: EASE, delay: 0.2 }}>
          <SearchDemo reduced={reduced} />
        </motion.div>
      </section>

      {/* Three pillars */}
      <section className='xlu-container' style={{ paddingTop: S }}>
        <RevealTitle lines={['Connected Strategies.', 'Measurable Growth.']} reduced={reduced} className='text-[clamp(2.2rem,4.4vw,3.75rem)]' />
        <div className='mt-10 grid gap-4 md:grid-cols-3'>
          {PILLARS.map((p, i) => <Pillar key={p.title} p={p} i={i} reduced={reduced} />)}
        </div>
      </section>

      <Radar reduced={reduced} />

      {/* The journey, on violet */}
      <section style={{ marginTop: S, background: VIOLET, color: INK }}>
        <div className='xlu-container' style={{ paddingTop: S, paddingBottom: S }}>
          <RevealTitle lines={['From First Click to Final Conversion.']} reduced={reduced} className='text-[clamp(2.2rem,4.4vw,3.75rem)] text-[#0C0C13]' accent={{ color: INK }} />
          <ol className='relative mt-10 grid gap-3 md:grid-cols-5'>
            <motion.span aria-hidden className='absolute left-[10%] right-[10%] top-7 hidden h-[2px] origin-left bg-[#0C0C13]/30 md:block' initial={{ scaleX: reduced ? 1 : 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 1.4, ease: EASE }} />
            {JOURNEY.map((j, i) => (
              <motion.li key={j.title} initial={{ opacity: 0, y: reduced ? 0 : 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 0.7, ease: EASE, delay: 0.2 + i * 0.15 }} className='relative flex items-center gap-4 md:flex-col md:text-center'>
                <span className='grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#0C0C13] text-white'><Icon d={j.icon} /></span>
                <span>
                  <span className='block text-[18px] font-medium' style={HEADING}>{j.title}</span>
                  <span className='mt-1 block text-[14px] opacity-80'>{j.line}</span>
                </span>
              </motion.li>
            ))}
          </ol>
          <div className='mt-12 grid gap-3 md:grid-cols-3'>
            {OFFERS.map((o, i) => (
              <motion.div key={o.title} {...rise(reduced, i * 0.1)} className='rounded-[20px] bg-[#0C0C13] p-5 text-white'>
                <p className='text-[17px] font-medium' style={HEADING}>{o.title}</p>
                <p className='mt-1.5 text-[14px] text-white/60'>{o.line}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Close */}
      <section className='xlu-container' style={{ paddingTop: S, paddingBottom: S }}>
        <motion.div {...rise(reduced)} className='relative flex flex-col items-start justify-between gap-8 overflow-hidden rounded-[32px] border border-white/[0.08] bg-[#111119] p-8 md:flex-row md:items-end md:p-12'>
          <span aria-hidden className='pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-30 blur-3xl' style={{ background: GRADIENT }} />
          <h2 className='relative text-[clamp(2.2rem,4.6vw,4rem)] font-medium leading-[0.98] tracking-[-0.045em] text-white' style={HEADING}>Be Found. Be Chosen.<br />Grow Further.</h2>
          <Link href='/contact' className='group relative inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
            Let’s Build Together
            <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
          </Link>
        </motion.div>
      </section>
    </main>
  );
}
