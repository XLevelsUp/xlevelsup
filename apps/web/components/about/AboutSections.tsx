'use client';

// About page picture sections: an output bento (real work, speed dial, services, team), a pinned "how we work" story, and a draggable before/after "why us" slider. Transform/opacity motion only.
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from 'react';
import Image from 'next/image';
import { m as motion, useInView, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';
import ServiceIcon from '@/components/hero/ServiceIcon';
import { STATIONS } from '@/components/hero/config';
import { EASE, GRADIENT, GRADIENT_TEXT, HEADING, rise } from '@/components/sections/landing';
import RevealTitle from '@/components/sections/RevealTitle';
import { SLIDES } from '@/components/sections/solutionsShowcase.data';

const VIOLET = '#A78BFA';
const INK = '#0C0C13';

const CSS = `
@keyframes ab-drift { 0%,100% { transform: rotate(-8deg) scale(1.35) translate(0,0); } 50% { transform: rotate(-8deg) scale(1.35) translate(-3%,-4%); } }
.ab-drift { animation: ab-drift 18s ease-in-out infinite; }
@keyframes ab-light { 0%,100% { opacity: .35; transform: translateY(0); } 10%,22% { opacity: 1; transform: translateY(-6px); } 32% { opacity: .35; transform: translateY(0); } }
.ab-light { animation: ab-light 6s ease-in-out infinite; }
@keyframes ab-scan { 0%,100% { transform: translate(0,0); } 33% { transform: translate(140%,40%); } 66% { transform: translate(40%,110%); } }
.ab-scan { animation: ab-scan 7s cubic-bezier(.45,0,.25,1) infinite; }
@media (prefers-reduced-motion: reduce) { .ab-drift, .ab-light, .ab-scan { animation: none; } }
`;

type Person = { name: string; role: string };
const initials = (name: string) => name.split(' ').map((w) => w[0]).slice(0, 2).join('');

/* -- Small team. Big output. -- */

export function OutputBento({ people, reduced }: { people: Person[]; reduced: boolean }) {
  const shown = people.slice(0, 7);
  return (
    <section className='xlu-container pt-[clamp(4rem,10vh,7rem)]'>
      <style>{CSS}</style>
      <RevealTitle lines={['Small team, big output.']} reduced={reduced} className='text-[clamp(2.2rem,4.2vw,3.75rem)]' />
      <div className='mt-10 grid gap-4 lg:grid-cols-4 lg:grid-rows-[230px_230px]'>
        {/* Real work, drifting behind the number */}
        <motion.div {...rise(reduced)} className='relative h-[360px] overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#111119] lg:col-span-2 lg:row-span-2 lg:h-auto'>
          <div className='ab-drift absolute inset-0 grid grid-cols-3 gap-3 p-3 opacity-60'>
            {SLIDES.slice(0, 6).map((s) => (
              <div key={s.client} className='relative overflow-hidden rounded-xl'>
                <Image src={s.image} alt='' fill sizes='20vw' className='object-cover object-top' />
              </div>
            ))}
          </div>
          <span aria-hidden className='absolute inset-0 bg-gradient-to-t from-[#0C0C13] via-[#0C0C13]/60 to-transparent' />
          <div className='absolute bottom-0 left-0 p-7'>
            <p className='text-[clamp(4rem,7vw,6.5rem)] font-medium leading-[0.9] tracking-[-0.05em]' style={{ ...HEADING, ...GRADIENT_TEXT }}>12+</p>
            <p className='mt-2 text-[18px] text-white' style={HEADING}>Brands shipped</p>
          </div>
        </motion.div>

        {/* Speed dial */}
        <motion.div {...rise(reduced, 0.08)} className='flex items-center gap-5 rounded-[28px] border border-white/[0.08] bg-[#111119] p-6'>
          <div className='relative grid h-28 w-28 shrink-0 place-items-center'>
            <svg viewBox='0 0 100 100' className='absolute inset-0 -rotate-90'>
              <circle cx='50' cy='50' r='42' fill='none' stroke='rgba(255,255,255,0.08)' strokeWidth='8' />
              <motion.circle cx='50' cy='50' r='42' fill='none' stroke='#4ade80' strokeWidth='8' strokeLinecap='round' strokeDasharray='264' initial={{ strokeDashoffset: reduced ? 13 : 264 }} whileInView={{ strokeDashoffset: 13 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 1.6, ease: EASE, delay: 0.2 }} />
            </svg>
            <span className='text-[26px] font-semibold text-[#4ade80]' style={HEADING}>95+</span>
          </div>
          <p className='text-[17px] text-white' style={HEADING}>Speed score,<br /><span className='text-white/50'>every build</span></p>
        </motion.div>

        {/* Five services lighting up in turn */}
        <motion.div {...rise(reduced, 0.14)} className='flex flex-col justify-between rounded-[28px] border border-white/[0.08] bg-[#111119] p-6'>
          <div className='flex gap-2'>
            {STATIONS.map((s, i) => (
              <span key={s.id} className='ab-light grid h-11 w-11 place-items-center rounded-xl text-[#07070B]' style={{ background: GRADIENT, animationDelay: `${i * 0.6}s` }} title={s.title}>
                <ServiceIcon id={s.id} size={18} />
              </span>
            ))}
          </div>
          <p className='text-[17px] text-white' style={HEADING}><span className='mr-2 text-[40px] font-medium leading-none' style={GRADIENT_TEXT}>5</span>services, one roof</p>
        </motion.div>

        {/* The team */}
        <motion.div {...rise(reduced, 0.2)} className='flex flex-wrap items-center justify-between gap-6 rounded-[28px] border border-white/[0.08] bg-[#111119] p-6 lg:col-span-2'>
          <div className='flex -space-x-3'>
            {(shown.length ? shown : [{ name: 'X L', role: '' }]).map((p, i) => (
              <span key={`${p.name}-${i}`} className='grid h-14 w-14 place-items-center rounded-full border-2 border-[#111119] text-[14px] font-semibold text-[#07070B]' style={{ background: ['#22D3EE', '#5B8DEF', '#A855F7', '#c4b5fd', '#67e8f9'][i % 5] }}>
                {initials(p.name)}
              </span>
            ))}
            {people.length > shown.length && <span className='grid h-14 w-14 place-items-center rounded-full border-2 border-[#111119] bg-white/10 text-[13px] text-white'>+{people.length - shown.length}</span>}
          </div>
          <p className='text-[17px] text-white' style={HEADING}>
            <span className='mr-2 text-[40px] font-medium leading-none' style={GRADIENT_TEXT}>{people.length || 1}</span>
            {people.length ? 'people, one team' : 'team, in Coimbatore'}
          </p>
        </motion.div>
      </div>
    </section>
  );
}

/* -- How we work: pinned; the picture changes for each step as you scroll -- */

const STEPS = [
  { title: 'Listen', line: 'We learn your business and what isn’t working.' },
  { title: 'Build', line: 'We design and make it for you.' },
  { title: 'Launch', line: 'It goes live and works on every phone.' },
  { title: 'Grow', line: 'We keep improving it, month after month.' },
];

/** Step 1: sticky notes of what the client wants. */
function ListenArt() {
  const notes: [string, string, string][] = [
    ['More enquiries', '#FDE68A', '-rotate-2'],
    ['Look premium online', '#A5F3FC', 'rotate-2'],
    ['Customers can’t find us', '#FBCFE8', 'rotate-1'],
    ['Fewer missed calls', '#C4B5FD', '-rotate-1'],
  ];
  return (
    <div className='flex h-full w-full flex-col bg-[#100d26] p-[6%]'>
      <span className='flex items-center gap-2 text-[12px] text-white/60'><span className='h-2 w-2 rounded-full bg-[#22D3EE]' />First chat · your goals</span>
      <div className='mt-[5%] grid flex-1 grid-cols-2 gap-[5%]'>
        {notes.map(([t, c, tilt]) => (
          <span key={t} className={`${tilt} flex items-end rounded-lg p-[8%] text-[clamp(12px,1.5vw,18px)] font-medium leading-snug text-[#1f1b2e] shadow-[0_18px_30px_-12px_rgba(0,0,0,0.7)]`} style={{ background: c, ...HEADING }}>{t}</span>
        ))}
      </div>
    </div>
  );
}

/** Step 2: a website coming together (no code). */
function BuildArt() {
  return (
    <div className='flex h-full w-full items-center justify-center bg-[#0f0f18] p-[6%]'>
      <div className='w-full overflow-hidden rounded-xl border border-white/10 bg-[#f7f4ef]'>
        <div className='flex items-center gap-1.5 border-b border-black/10 bg-white px-3 py-2'>
          {[0, 1, 2].map((i) => <span key={i} className='h-2 w-2 rounded-full bg-black/15' />)}
          <span className='ml-2 rounded-full bg-black/[0.05] px-3 py-0.5 text-[10px] text-black/50'>yourbusiness.com</span>
        </div>
        <div className='grid grid-cols-2 gap-4 p-5'>
          <div>
            <p className='text-[clamp(16px,2vw,24px)] font-semibold leading-tight text-[#1f1b2e]' style={HEADING}>Welcome to<br />Your Business</p>
            <p className='mt-2 text-[11px] text-black/50'>Made in Coimbatore since 1998</p>
            <span className='mt-3 inline-block rounded-full bg-[#1f1b2e] px-3 py-1.5 text-[11px] font-medium text-white'>Book a visit</span>
          </div>
          <div className='rounded-lg' style={{ background: 'linear-gradient(135deg, #22D3EE, #A855F7)' }} />
        </div>
        <div className='grid grid-cols-3 gap-2 px-5 pb-5'>{['Products', 'Our story', 'Contact'].map((t) => <span key={t} className='rounded-md bg-black/[0.05] py-3 text-center text-[11px] text-black/60'>{t}</span>)}</div>
      </div>
    </div>
  );
}

/** Step 3: live on a phone. */
function LaunchArt() {
  return (
    <div className='relative flex h-full w-full items-center justify-center bg-[#0f0f18]'>
      <div className='relative h-[82%] aspect-[9/17] overflow-hidden rounded-[26px] border-[5px] border-[#1c1c26] bg-[#f7f4ef]'>
        <span className='absolute left-1/2 top-1.5 h-3 w-12 -translate-x-1/2 rounded-full bg-[#1c1c26]' />
        <div className='p-3 pt-7'>
          <p className='text-[13px] font-semibold leading-tight text-[#1f1b2e]' style={HEADING}>Your Business</p>
          <span className='mt-2 block h-16 rounded-lg' style={{ background: 'linear-gradient(135deg, #22D3EE, #A855F7)' }} />
          <span className='mt-2 inline-block rounded-full bg-[#1f1b2e] px-2.5 py-1 text-[9px] text-white'>Call now</span>
          <span className='mt-3 grid grid-cols-2 gap-1.5'>{[0, 1, 2, 3].map((i) => <span key={i} className='h-12 rounded-md bg-black/[0.06]' />)}</span>
          <span className='mt-3 block h-2 w-3/4 rounded-full bg-black/10' />
          <span className='mt-1.5 block h-2 w-1/2 rounded-full bg-black/[0.07]' />
        </div>
      </div>
      {[['Live ✓', 'left-[12%] top-[20%]', '#4ade80'], ['Opens in a blink', 'right-[10%] top-[38%]', '#22D3EE'], ['Easy to use on phones', 'left-[8%] bottom-[20%]', '#A855F7']].map(([t, pos, c]) => (
        <span key={t} className={`absolute ${pos} flex items-center gap-2 rounded-full border border-white/10 bg-[#111119] px-3 py-1.5 text-[12px] text-white`}>
          <span className='h-2 w-2 rounded-full' style={{ background: c }} />{t}
        </span>
      ))}
    </div>
  );
}

/** Step 4: things going up. */
function GrowArt({ active }: { active: boolean }) {
  return (
    <div className='relative h-full w-full bg-[#0f0f18] p-[6%]'>
      <div className='flex flex-wrap gap-2'>
        {['More visitors', 'More enquiries', 'More sales'].map((k) => (
          <span key={k} className='flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-[13px] text-white'>
            <span className='text-[#4ade80]'>↑</span>{k}
          </span>
        ))}
      </div>
      <svg viewBox='0 0 300 120' preserveAspectRatio='none' className='absolute inset-x-[6%] bottom-[10%] h-[52%] w-[88%]'>
        <defs><linearGradient id='ab-line' x1='0' x2='1'><stop offset='0' stopColor='#22D3EE' /><stop offset='1' stopColor='#A855F7' /></linearGradient></defs>
        <motion.path key={String(active)} d='M0 110 C40 100 60 96 90 84 S150 70 180 52 S240 30 300 8' fill='none' stroke='url(#ab-line)' strokeWidth='4' strokeLinecap='round' initial={{ pathLength: 0 }} animate={{ pathLength: active ? 1 : 0 }} transition={{ duration: 1.6, ease: EASE }} />
      </svg>
    </div>
  );
}

export function HowWeWork({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [stage, setStage] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', (v) => setStage(Math.min(3, Math.floor(v * 4))));
  const fill = useTransform(scrollYProgress, [0, 1], [0.03, 1]);
  const arts = [<ListenArt key='l' />, <BuildArt key='b' />, <LaunchArt key='o' />, <GrowArt key='g' active={stage === 3} />];

  return (
    <section ref={ref} className='relative h-[260svh]'>
      <div className='sticky top-0 overflow-hidden pb-[clamp(4rem,10vh,7rem)] pt-[7rem]'>
        <div className='xlu-container grid w-full items-center gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14'>
          <div>
            <RevealTitle lines={['How we work.']} reduced={reduced} className='text-[clamp(2.2rem,4.2vw,3.75rem)]' />
            <ol className='mt-6 flex gap-2 lg:mt-10 lg:block'>
              {STEPS.map((s, i) => (
                <li key={s.title} className={`flex-1 transition-all duration-500 lg:py-[1vh] ${i === stage ? 'opacity-100' : 'opacity-35'}`}>
                  <span className={`block text-center text-[12px] tabular-nums lg:inline lg:mr-4 ${i === stage ? 'text-[#22D3EE]' : 'text-white/50'}`}>{String(i + 1).padStart(2, '0')}</span>
                  <span className='block text-center text-[14px] font-medium text-white lg:inline lg:text-[clamp(20px,2.8vh,28px)] lg:tracking-[-0.02em]' style={HEADING}>{s.title}</span>
                  <span className={`hidden pl-9 text-[15px] text-white/55 transition-all duration-500 lg:block ${i === stage ? 'max-h-8' : 'max-h-0 overflow-hidden'}`}>{s.line}</span>
                </li>
              ))}
            </ol>
            <span className='relative mt-5 block h-[2px] overflow-hidden rounded-full bg-white/10 lg:max-w-[18rem]'>
              <motion.span className='absolute inset-0 origin-left' style={{ scaleX: fill, background: GRADIENT }} />
            </span>
            <p className='mt-4 text-[15px] text-white/55 lg:hidden'>{STEPS[stage].line}</p>
          </div>
          <div className='relative aspect-[16/11] w-full overflow-hidden rounded-[24px] border border-white/10 shadow-[0_50px_120px_-40px_rgba(168,85,247,0.45)]'>
            {arts.map((art, i) => (
              <div key={i} className='absolute inset-0 transition-[opacity,transform] duration-700' style={{ opacity: i === stage ? 1 : 0, transform: i === stage ? 'scale(1)' : 'scale(1.03)' }} aria-hidden={i !== stage}>
                {art}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* -- Why us: compare a typical agency setup with XLEVELSUP. Desktop/tablet: drag the divider. Phones: two tap buttons switch the full-width picture (dragging is unreliable on some phones). -- */

// Positions in % of the box. "split" = both halves share the box (drag mode); "full" = one side fills the box (phone mode).
const VENDORS = [
  { t: 'Designer', split: [6, 20], full: [6, 20] },
  { t: 'Web developer', split: [26, 29], full: [44, 31] },
  { t: 'Automation consultant', split: [9, 42], full: [8, 44] },
  { t: 'Ad agency', split: [28, 54], full: [52, 56] },
  { t: 'SEO freelancer', split: [7, 65], full: [12, 68] },
];
const HUB = { split: { x: 74, rx: 16, ry: 27 }, full: { x: 50, rx: 30, ry: 26 } };

/** True on phone-width screens (false during SSR). */
function usePhone() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia('(max-width: 639px)');
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia('(max-width: 639px)').matches,
    () => false,
  );
}

export function WhyUs({ reduced }: { reduced: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { once: true, amount: 0.6 });
  const phone = usePhone();
  const [x, setX] = useState(50);
  const [touched, setTouched] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [side, setSide] = useState<'agency' | 'xlu'>('agency');

  // Desktop only: a one-time hint that the divider can be dragged.
  useEffect(() => {
    if (phone || !inView || reduced || touched) return;
    const steps = [[300, 72], [1200, 30], [2100, 50]] as const;
    const timers = steps.map(([t, v]) => setTimeout(() => setX(v), t));
    return () => timers.forEach(clearTimeout);
  }, [phone, inView, reduced, touched]);

  // Phones: a one-time automatic switch to XLEVELSUP so the comparison is seen even without tapping.
  useEffect(() => {
    if (!phone || !inView || reduced || touched) return;
    const t = setTimeout(() => setSide('xlu'), 1800);
    return () => clearTimeout(t);
  }, [phone, inView, reduced, touched]);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setX(Math.min(95, Math.max(5, ((e.clientX - r.left) / r.width) * 100)));
  };
  const stop = () => setDragging(false);

  const mode = phone ? 'full' : 'split';
  const hub = HUB[mode];
  const reveal = phone ? (side === 'xlu' ? 0 : 100) : x; // how much of the XLEVELSUP side is clipped from the left
  const ease = 'cubic-bezier(.16,1,.3,1)';
  const pick = (s: 'agency' | 'xlu') => { setTouched(true); setSide(s); };

  return (
    <section className='xlu-container '>
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <RevealTitle lines={['Why us.']} reduced={reduced} className='text-[clamp(2.2rem,4.2vw,3.75rem)]' />
        {phone ? (
          <div role='tablist' aria-label='Compare' className='flex w-full gap-1 rounded-full border border-white/10 bg-[#111119] p-1'>
            {([['agency', 'Typical agency'], ['xlu', 'XLEVELSUP']] as const).map(([k, l]) => (
              <button key={k} type='button' role='tab' aria-selected={side === k} onClick={() => pick(k)} className={`h-10 flex-1 rounded-full text-[14px] font-medium transition-colors duration-300 ${side === k ? (k === 'xlu' ? 'bg-[#A78BFA] text-[#0C0C13]' : 'bg-white text-[#07070B]') : 'text-white/60'}`}>{l}</button>
            ))}
          </div>
        ) : (
          <p className='text-[14px] text-white/55'>Drag to compare ↔</p>
        )}
      </div>
      <div
        ref={box}
        className={`relative mt-8 aspect-[4/5] select-none overflow-hidden rounded-[28px] border border-white/10 sm:aspect-[16/9] ${phone ? '' : 'cursor-ew-resize touch-pan-y'}`}
        {...(phone
          ? {}
          : {
              onPointerDown: (e: PointerEvent<HTMLDivElement>) => { setDragging(true); setTouched(true); e.currentTarget.setPointerCapture(e.pointerId); move(e); },
              onPointerMove: (e: PointerEvent<HTMLDivElement>) => dragging && move(e),
              onPointerUp: stop,
              onPointerCancel: stop,
              onLostPointerCapture: stop,
              role: 'slider',
              'aria-label': 'Compare a typical agency with XLEVELSUP',
              'aria-valuemin': 5,
              'aria-valuemax': 95,
              'aria-valuenow': Math.round(x),
              tabIndex: 0,
              onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'ArrowLeft') { setTouched(true); setX((v) => Math.max(5, v - 5)); } if (e.key === 'ArrowRight') { setTouched(true); setX((v) => Math.min(95, v + 5)); } },
            })}
      >
        {/* Typical agency: scattered vendors, broken hand-offs, slow result */}
        <div className='absolute inset-0 bg-[#15151d]'>
          <span className='absolute left-5 top-5 rounded-full bg-white/10 px-3 py-1 text-[12px] font-medium text-white/75'>Typical agency</span>
          <svg className='absolute inset-0 h-full w-full' viewBox='0 0 100 100' preserveAspectRatio='none' aria-hidden='true'>
            {[[0, 1], [1, 2], [2, 3], [3, 4], [0, 2]].map(([a, b], i) => (
              <line key={i} x1={VENDORS[a][mode][0] + 6} y1={VENDORS[a][mode][1] + 3} x2={VENDORS[b][mode][0] + 6} y2={VENDORS[b][mode][1] + 3} stroke='rgba(255,255,255,0.25)' strokeWidth='0.4' strokeDasharray='1.5 2' vectorEffect='non-scaling-stroke' />
            ))}
          </svg>
          {VENDORS.map((v, i) => (
            <span key={v.t} className='absolute flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/10 bg-[#1f1f29] px-3 py-1.5 text-[12px] text-white/75' style={{ left: `${v[mode][0]}%`, top: `${v[mode][1]}%`, transform: `rotate(${[-4, 3, 5, -3, 2][i]}deg)` }}>
              <span className='h-1.5 w-1.5 rounded-full bg-[#f87171]' />{v.t}
            </span>
          ))}
          <div className='absolute bottom-5 left-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#111119] px-4 py-3'>
            <span className='grid h-10 w-10 place-items-center rounded-full border-2 border-[#f87171] text-[13px] font-semibold text-[#f87171]'>41</span>
            <span className='text-[12px] text-white/65'>5 invoices<br />5 timelines</span>
          </div>
        </div>

        {/* XLEVELSUP: one connected team, fast result (revealed from the divider rightwards) */}
        <div className='absolute inset-0' style={{ background: VIOLET, color: INK, clipPath: `inset(0 0 0 ${reveal}%)`, transition: dragging ? 'none' : `clip-path .9s ${ease}` }}>
          <span className='absolute right-5 top-5 rounded-full px-3 py-1 text-[12px] font-semibold text-white' style={{ background: INK }}>XLEVELSUP</span>
          <svg className='absolute inset-0 h-full w-full' viewBox='0 0 100 100' preserveAspectRatio='none' aria-hidden='true'>
            {STATIONS.map((_, i) => {
              const a = (i / STATIONS.length) * Math.PI * 2 - Math.PI / 2;
              return <line key={i} x1={hub.x} y1='50' x2={hub.x + Math.cos(a) * hub.rx} y2={50 + Math.sin(a) * hub.ry} stroke={INK} strokeOpacity='0.35' strokeWidth='1.5' vectorEffect='non-scaling-stroke' />;
            })}
          </svg>
          {STATIONS.map((s, i) => {
            const a = (i / STATIONS.length) * Math.PI * 2 - Math.PI / 2;
            return (
              <span key={s.id} className='absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium text-white' style={{ left: `${hub.x + Math.cos(a) * hub.rx}%`, top: `${50 + Math.sin(a) * hub.ry}%`, background: INK }}>
                <ServiceIcon id={s.id} size={13} />{s.title}
              </span>
            );
          })}
          <span className='absolute top-1/2 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[15px] font-bold text-white' style={{ left: `${hub.x}%`, background: INK, boxShadow: '0 0 0 8px rgba(12,12,19,0.12)' }}>XLU</span>
          <div className='absolute bottom-5 right-5 flex items-center gap-3 rounded-2xl px-4 py-3 text-white' style={{ background: INK }}>
            <span className='grid h-10 w-10 place-items-center rounded-full border-2 border-[#4ade80] text-[13px] font-semibold text-[#4ade80]'>98</span>
            <span className='text-[12px] text-white/75'>1 team<br />1 plan</span>
          </div>
        </div>

        {/* Divider handle (drag mode only) */}
        {!phone && (
          <div className='pointer-events-none absolute inset-y-0 w-[2px] bg-white' style={{ left: `${x}%`, transition: dragging ? 'none' : `left .9s ${ease}` }}>
            <span className='absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[16px] text-[#07070B] shadow-[0_10px_30px_rgba(0,0,0,0.4)]'>↔</span>
          </div>
        )}
      </div>
    </section>
  );
}
