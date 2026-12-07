'use client';

// Pictures for the service pages: the scroll-driven "watch it happen" story per service, and the multi-device mockup. Motion is transform/opacity only (scroll-linked or CSS), so it stays cheap.
import Image from 'next/image';
import { useSyncExternalStore, type ReactElement, type ReactNode } from 'react';
import { m as motion, useTransform, type MotionValue } from 'framer-motion';
import type { ServiceId } from './services.data';
import { BrandStory } from './BrandArt';

const GRADIENT = 'linear-gradient(135deg, #22D3EE, #A855F7)';
const HEADING = { fontFamily: 'var(--font-space-grotesk), var(--font-inter), sans-serif' };

export const ART_CSS = `
@keyframes svc-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
@keyframes svc-pan { 0%,15% { transform: translateY(0); } 85%,100% { transform: translateY(calc(var(--pan, 60%) * -1)); } }
@keyframes svc-draw { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes svc-ticker { from { transform: translate3d(0,0,0); } to { transform: translate3d(-50%,0,0); } }
.svc-float { animation: svc-float 6s ease-in-out infinite; }
.svc-pan { animation: svc-pan 16s cubic-bezier(.45,0,.25,1) infinite alternate; will-change: transform; }
.svc-draw { transform-origin: left; animation: svc-draw .9s cubic-bezier(.16,1,.3,1) both; }
.svc-ticker { animation: svc-ticker 38s linear infinite; }
@keyframes svc-cursor { 0%,100% { transform: translate(0,0); } 25% { transform: translate(140px,-70px); } 50% { transform: translate(260px,40px); } 75% { transform: translate(60px,110px); } }
.svc-cursor { animation: svc-cursor 9s cubic-bezier(.45,0,.25,1) infinite; }
@keyframes svc-dots { 0%, 100% { opacity: .25; } 50% { opacity: 1; } }
@keyframes svc-wave { 0%, 100% { transform: scaleY(.45); } 50% { transform: scaleY(1); } }
@keyframes svc-cycle { 0% { opacity: 0; transform: translateY(10px); } 4%, 18% { opacity: 1; transform: none; } 22%, 100% { opacity: 0; transform: translateY(-10px); } }
.svc-cycle { opacity: 0; animation: svc-cycle 10s cubic-bezier(.16,1,.3,1) infinite; }
@keyframes svc-flow-x { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes svc-flow-y { from { transform: translateY(-100%); } to { transform: translateY(100%); } }
.svc-flow { animation: svc-flow-y 2.2s linear infinite; }
@media (min-width: 768px) { .svc-flow { animation-name: svc-flow-x; } }
@media (prefers-reduced-motion: reduce) { .svc-float, .svc-pan, .svc-draw, .svc-ticker, .svc-flow, .svc-cursor { animation: none; } .svc-cycle { animation: none; } .svc-cycle:first-child { opacity: 1; } }
html.xlu-paused .svc-cycle { animation: none !important; } html.xlu-paused .svc-cycle:first-child { opacity: 1; }
`;

/* -- Websites story: a browser that builds itself as you scroll (plan → design → build → launch) -- */

// Layout blocks shared by the wireframe and the designed layer (percent of the browser viewport).
const BLOCKS = {
  logo: { left: '5%', top: '6%', width: '12%', height: '5%' },
  nav: [{ left: '62%' }, { left: '72%' }, { left: '82%' }].map((b) => ({ ...b, top: '7%', width: '7%', height: '3%' })),
  title1: { left: '5%', top: '22%', width: '40%', height: '7%' },
  title2: { left: '5%', top: '31%', width: '30%', height: '7%' },
  sub: { left: '5%', top: '42%', width: '34%', height: '3%' },
  button: { left: '5%', top: '50%', width: '15%', height: '7%' },
  image: { left: '52%', top: '18%', width: '43%', height: '42%' },
  cards: [{ left: '5%' }, { left: '36.5%' }, { left: '68%' }].map((b) => ({ ...b, top: '68%', width: '27%', height: '25%' })),
};

const wire = 'absolute rounded-[6px] border border-dashed border-white/20 bg-white/[0.04] svc-draw';

function Chip({ show, className = '', children }: { show: MotionValue<number>; className?: string; children: ReactNode }) {
  const y = useTransform(show, [0, 1], [16, 0]);
  return (
    <motion.div style={{ opacity: show, y }} className={`absolute z-20 flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#111119]/95 px-3.5 py-2.5 text-[13px] text-white shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] ${className}`}>
      {children}
    </motion.div>
  );
}

function WebsitesStory({ p, stage }: { p: MotionValue<number>; stage: number }) {
  const design = useTransform(p, [0.2, 0.34], [0, 1]);
  const content = useTransform(p, [0.46, 0.6], [0, 1]);
  const contentScale = useTransform(p, [0.46, 0.6], [1.06, 1]);
  const pan = useTransform(p, [0.7, 1], ['0%', '-38%']);
  const live = useTransform(p, [0.7, 0.78], [0, 1]);
  const draft = useTransform(live, (v) => 1 - v);
  const chip1 = useTransform(p, [0.74, 0.82], [0, 1]);
  const chip2 = useTransform(p, [0.82, 0.9], [0, 1]);
  const chip3 = useTransform(p, [0.9, 0.97], [0, 1]);
  const status = ['Planning', 'Designing', 'Building', 'Live'][stage];
  const tools = useTransform(p, [0, 0.4, 0.48], [1, 1, 0]);
  const code = useTransform(p, [0.5, 0.56, 0.68, 0.74], [0, 1, 1, 0]);

  return (
    <div className='relative mx-auto w-full max-w-[760px] py-6'>
      <div className='relative overflow-hidden rounded-[18px] border border-white/10 bg-[#0d0d15] shadow-[0_50px_120px_-40px_rgba(168,85,247,0.45)]'>
        {/* Address bar: draft URL → the real domain once live */}
        <div className='flex h-9 items-center gap-3 border-b border-white/[0.06] bg-[#16161f] px-4'>
          <span className='flex gap-1.5'><i className='h-2.5 w-2.5 rounded-full bg-[#ff5f57]/70' /><i className='h-2.5 w-2.5 rounded-full bg-[#febc2e]/70' /><i className='h-2.5 w-2.5 rounded-full bg-[#28c840]/70' /></span>
          <span className='relative mx-auto h-6 w-[46%] rounded-full bg-white/[0.06] text-[11px]'>
            <motion.span style={{ opacity: draft }} className='absolute inset-0 grid place-items-center text-white/55'>draft · your-new-site</motion.span>
            <motion.span style={{ opacity: live }} className='absolute inset-0 grid place-items-center font-medium text-white'>🔒 wanderingkite.in</motion.span>
          </span>
          <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${stage === 3 ? 'bg-[#4ade80]/15 text-[#4ade80]' : 'bg-white/[0.06] text-white/60'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${stage === 3 ? 'bg-[#4ade80]' : 'bg-[#A855F7]'}`} />{status}
          </span>
        </div>

        {/* Viewport */}
        <div className='relative aspect-[16/10] overflow-hidden' style={{ containerType: 'inline-size' }}>
          {/* 1 · Plan: dashed wireframe draws itself in */}
          <div className='absolute inset-0'>
            <span className={wire} style={BLOCKS.logo} />
            {BLOCKS.nav.map((b, i) => <span key={i} className={wire} style={{ ...b, animationDelay: `${0.1 + i * 0.06}s` }} />)}
            <span className={wire} style={{ ...BLOCKS.title1, animationDelay: '.25s' }} />
            <span className={wire} style={{ ...BLOCKS.title2, animationDelay: '.32s' }} />
            <span className={wire} style={{ ...BLOCKS.sub, animationDelay: '.4s' }} />
            <span className={wire} style={{ ...BLOCKS.button, animationDelay: '.46s' }} />
            <span className={`${wire} grid place-items-center text-white/25`} style={{ ...BLOCKS.image, animationDelay: '.3s' }}>
              <svg width='40%' height='40%' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1'><rect x='3' y='5' width='18' height='14' rx='2' /><path d='M3 16l5-5 4 4 3-3 6 6' /><circle cx='16' cy='9' r='1.5' /></svg>
            </span>
            {BLOCKS.cards.map((b, i) => <span key={i} className={wire} style={{ ...b, animationDelay: `${0.55 + i * 0.08}s` }} />)}
          </div>

          {/* 2 · Design: colour, type and buttons fill the same layout */}
          <motion.div style={{ opacity: design }} className='absolute inset-0 bg-[#100d26]'>
            <span className='absolute rounded-[6px]' style={{ ...BLOCKS.logo, background: GRADIENT }} />
            {BLOCKS.nav.map((b, i) => <span key={i} className='absolute rounded-full bg-white/25' style={b} />)}
            <span className='absolute font-semibold leading-none text-white' style={{ ...HEADING, left: '5%', top: '21%', fontSize: '6.2cqw' }}>Your Brand,</span>
            <span className='absolute font-semibold leading-none text-transparent' style={{ ...HEADING, left: '5%', top: '30.5%', fontSize: '6.2cqw', backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>made to sell.</span>
            <span className='absolute rounded-full bg-white/30' style={BLOCKS.sub} />
            <span className='absolute grid place-items-center rounded-full font-semibold text-[#07070B]' style={{ ...BLOCKS.button, background: GRADIENT, fontSize: '1.6cqw' }}>Shop now</span>
            <span className='absolute rounded-[10px]' style={{ ...BLOCKS.image, background: 'linear-gradient(135deg, #6d5cff, #A855F7 55%, #22D3EE)' }} />
            {BLOCKS.cards.map((b, i) => (
              <span key={i} className='absolute overflow-hidden rounded-[8px] bg-white/[0.06]' style={b}>
                <span className='block h-[58%]' style={{ background: ['#22D3EE55', '#3B82F655', '#A855F755'][i] }} />
              </span>
            ))}
          </motion.div>

          {/* 3 · Build: the real site arrives; 4 · Launch: it scrolls like a live page */}
          <motion.div style={{ opacity: content, scale: contentScale }} className='absolute inset-0'>
            <motion.div style={{ y: pan }} className='absolute inset-x-0 top-0'>
              <Image src='/work/wanderingkite.webp' alt='Wandering Kite website built by XLEVELSUP' width={1440} height={2400} sizes='(min-width: 1024px) 50vw, 92vw' priority className='block h-auto w-full' />
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Design-studio props around the browser: they belong to the plan/design stages and step aside once the real site arrives */}
      <motion.div style={{ opacity: tools }} className='pointer-events-none absolute inset-0 hidden md:block'>
        <div className='svc-float absolute -left-10 top-[8%] z-20 rounded-2xl border border-white/10 bg-[#111119]/95 px-4 py-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]'>
          <span className='block text-[30px] font-semibold leading-none text-white' style={HEADING}>Aa</span>
          <span className='mt-1 block text-[11px] text-white/50'>Space Grotesk · 600</span>
        </div>
        <div className='svc-float absolute -right-8 bottom-[14%] z-20 rounded-2xl border border-white/10 bg-[#111119]/95 p-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] [animation-delay:-3s]'>
          <span className='flex gap-1.5'>{['#22D3EE', '#3B82F6', '#A855F7', '#F5F5F7'].map((c) => <span key={c} className='h-7 w-7 rounded-lg' style={{ background: c }} />)}</span>
          <span className='mt-1.5 block text-[11px] text-white/50'>Brand palette</span>
        </div>
        {/* A collaborator's cursor working over the layout */}
        <div className='svc-cursor absolute left-[30%] top-[40%] z-20'>
          <svg width='20' height='20' viewBox='0 0 20 20' aria-hidden='true'><path d='M3 2l13 7-6 1.6L7.5 17z' fill='#A855F7' stroke='#fff' strokeWidth='1.2' strokeLinejoin='round' /></svg>
          <span className='ml-4 mt-0.5 block w-max rounded-full bg-[#A855F7] px-2 py-0.5 text-[10px] font-medium text-white'>Designer</span>
        </div>
      </motion.div>
      <motion.div style={{ opacity: code }} className='pointer-events-none absolute -left-6 bottom-[16%] z-20 hidden rounded-xl border border-white/10 bg-[#0d1117] px-3.5 py-2.5 font-mono text-[12px] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] md:block'>
        <span className='text-[#c678dd]'>&lt;</span><span className='text-[#e5c07b]'>Hero</span> <span className='text-[#61afef]'>title</span><span className='text-white/60'>=</span><span className='text-[#98c379]'>&quot;Wandering Kite&quot;</span> <span className='text-[#c678dd]'>/&gt;</span>
        <span className='mt-1 flex items-center gap-1.5 text-[11px] text-[#4ade80]'><span className='h-1.5 w-1.5 rounded-full bg-[#4ade80]' />Build passed</span>
      </motion.div>

      {/* Launch moments */}
      <Chip show={chip1} className='-left-2 top-[34%] md:-left-8'>
        <span className='grid h-8 w-8 place-items-center rounded-full border-2 border-[#4ade80] text-[12px] font-semibold text-[#4ade80]'>98</span>
        <span><span className='block font-medium'>Page speed</span><span className='block text-[11px] text-white/50'>Mobile score</span></span>
      </Chip>
      <Chip show={chip2} className='-right-2 top-[22%] md:-right-8'>
        <span className='h-2 w-2 rounded-full bg-[#4ade80]' /><span className='font-medium'>New enquiry</span>
      </Chip>
      <Chip show={chip3} className='-right-2 bottom-[8%] md:-right-6'>
        <span className='grid h-8 w-8 place-items-center rounded-full text-[#07070B]' style={{ background: GRADIENT }}>✓</span>
        <span><span className='block font-medium'>New booking</span><span className='block text-[11px] text-white/50'>just now</span></span>
      </Chip>
    </div>
  );
}

/* -- AI automation story: a late-night enquiry answered, qualified and booked by the AI, then handed to the team -- */

const CHAT: { from: 'customer' | 'ai'; text: string; at: number; voice?: boolean }[] = [
  { from: 'customer', text: 'Hi! Do you have sliding doors for a balcony?', at: -1, voice: true },
  { from: 'ai', text: 'Yes! Slim aluminium sliders work beautifully there. How wide is the opening?', at: 0.22 },
  { from: 'customer', text: 'About 8 feet.', at: 0.42 },
  { from: 'ai', text: 'Perfect. Shall I book a free site visit to measure? Saturday or Sunday?', at: 0.52 },
  { from: 'customer', text: 'Saturday, 11 AM 👍', at: 0.68 },
  { from: 'ai', text: 'Booked ✓ Saturday, 11:00 AM. See you then!', at: 0.78 },
];

function Bubble({ m, p }: { m: (typeof CHAT)[number]; p: MotionValue<number> }) {
  const show = useTransform(p, m.at < 0 ? [0, 1] : [m.at, m.at + 0.05], m.at < 0 ? [1, 1] : [0, 1]);
  const y = useTransform(show, [0, 1], [12, 0]);
  const ai = m.from === 'ai';
  return (
    <motion.div style={{ opacity: show, y }} className={`flex ${ai ? 'justify-start' : 'justify-end'}`}>
      {m.voice ? (
        // A voice note, with the AI's transcript underneath
        <span className='max-w-[82%] rounded-2xl rounded-br-md bg-white/[0.08] px-3.5 py-2.5 text-white/90'>
          <span className='flex items-center gap-2.5'>
            <span className='grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-[10px] text-[#07070B]'>▶</span>
            <span className='flex h-6 items-center gap-[3px]' aria-hidden>
              {[5, 9, 14, 8, 18, 11, 6, 15, 10, 17, 7, 12, 9, 5, 13, 8].map((h, i) => <span key={i} className='w-[3px] rounded-full bg-[#22D3EE]' style={{ height: h, animation: `svc-wave 1.2s ${i * 0.06}s ease-in-out infinite` }} />)}
            </span>
            <span className='text-[11px] tabular-nums text-white/50'>0:04</span>
          </span>
          <span className='mt-1.5 block text-[12px] italic leading-snug text-white/60'>“{m.text}”</span>
        </span>
      ) : (
        <span className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-[13px] leading-snug ${ai ? 'rounded-bl-md text-white' : 'rounded-br-md bg-white/[0.08] text-white/90'}`} style={ai ? { background: 'linear-gradient(135deg, rgba(34,211,238,0.28), rgba(168,85,247,0.32))' } : undefined}>
          {m.text}
        </span>
      )}
    </motion.div>
  );
}


/** True on phone-width screens (false during SSR). */
function useNarrow() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia('(max-width: 767px)');
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia('(max-width: 767px)').matches,
    () => false,
  );
}

/** The lead card the AI fills in while it chats (desktop only): each field appears when the chat reveals it. */
const LEAD = [
  { label: 'Need', value: 'Balcony sliding door', at: 0.24 },
  { label: 'Size', value: '8 ft opening', at: 0.44 },
  { label: 'Visit', value: 'Sat · 11:00 AM', at: 0.7 },
  { label: 'Status', value: 'Booked ✓', at: 0.8 },
];

function LeadField({ f, p }: { f: (typeof LEAD)[number]; p: MotionValue<number> }) {
  const on = useTransform(p, [f.at, f.at + 0.04], [0, 1]);
  const off = useTransform(on, (v) => 1 - v);
  return (
    <div className='flex items-center justify-between gap-3 border-b border-white/[0.06] py-2 last:border-0'>
      <span className='text-[12px] uppercase tracking-[0.15em] text-white/55'>{f.label}</span>
      <span className='relative mr-1 h-5 min-w-[120px] text-right'>
        <motion.span style={{ opacity: off }} className='absolute right-0 top-1.5 h-2 w-24 rounded-full bg-white/10' />
        <motion.span style={{ opacity: on }} className='absolute right-0 whitespace-nowrap text-[13px] font-medium text-white'>{f.value}</motion.span>
      </span>
    </div>
  );
}

function LeadCard({ p }: { p: MotionValue<number> }) {
  const heat = useTransform(p, [0.2, 0.82], [0.08, 1]);
  return (
    <div className='hidden rounded-2xl border border-white/10 bg-[#111119]/95 p-4 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] md:block'>
      <div className='flex items-center justify-between'>
        <span className='flex items-center gap-2 text-[13px] font-medium text-white'><span className='grid h-6 w-6 place-items-center rounded-full text-[11px] text-[#07070B]' style={{ background: GRADIENT }}>✦</span>Lead, built by AI</span>
        <span className='text-[11px] text-white/55'>live</span>
      </div>
      <div className='mt-2'>{LEAD.map((f) => <LeadField key={f.label} f={f} p={p} />)}</div>
      <div className='mt-3'>
        <div className='flex justify-between text-[11px] text-white/55'><span>Lead temperature</span><span>🔥</span></div>
        <div className='mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10'>
          <motion.span className='block h-full origin-left rounded-full' style={{ scaleX: heat, background: 'linear-gradient(90deg, #22D3EE, #A855F7, #F43F5E)' }} />
        </div>
      </div>
    </div>
  );
}

/** A hand-off card: in its own column beside the chat on desktop; on phones a notification over the chat header. */
function Toast({ show, children }: { show: MotionValue<number>; children: ReactNode }) {
  const y = useTransform(show, [0, 1], [14, 0]);
  return (
    <div className='pointer-events-none absolute inset-x-3 top-2.5 z-20 flex justify-center md:static md:inset-auto md:block'>
      <motion.div style={{ opacity: show, y }} className='flex w-max items-center gap-2.5 rounded-2xl border border-white/10 bg-[#111119]/95 px-3.5 py-2.5 text-[13px] text-white shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]'>
        {children}
      </motion.div>
    </div>
  );
}

function AiStory({ p, stage }: { p: MotionValue<number>; stage: number }) {
  const narrow = useNarrow();
  const typing = useTransform(p, [0.14, 0.18, 0.21, 0.22, 0.45, 0.47, 0.51, 0.52, 0.71, 0.73, 0.77, 0.78], [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0]);
  // Desktop keeps all three cards; phones show one at a time (each fades as the next arrives) since they share a spot.
  const speed = useTransform(p, narrow ? [0.24, 0.3, 0.78, 0.82] : [0.24, 0.3, 0.98, 1], narrow ? [0, 1, 1, 0] : [0, 1, 1, 1]);
  const alert = useTransform(p, narrow ? [0.82, 0.86, 0.88, 0.9] : [0.82, 0.88, 0.98, 1], narrow ? [0, 1, 1, 0] : [0, 1, 1, 1]);
  const crm = useTransform(p, [0.9, 0.96], [0, 1]);
  return (
    <div className='relative mx-auto grid w-full max-w-[660px] items-center gap-4 py-4 md:grid-cols-[minmax(0,380px)_minmax(0,1fr)] md:gap-6'>
      <div className='relative w-full overflow-hidden rounded-[24px] border border-white/10 bg-[#0f0f18] shadow-[0_50px_120px_-40px_rgba(168,85,247,0.5)]'>
        {/* Assistant header */}
        <div className='flex items-center gap-3 border-b border-white/[0.06] bg-[#16161f] px-4 py-3'>
          <span className='grid h-9 w-9 place-items-center rounded-full text-[15px] text-[#07070B]' style={{ background: GRADIENT }}>✦</span>
          <span className='flex-1'>
            <span className='block text-[14px] font-medium text-white'>AI assistant</span>
            <span className='flex items-center gap-1.5 text-[11px] text-[#4ade80]'><span className='h-1.5 w-1.5 rounded-full bg-[#4ade80]' />Online · 11:40 PM</span>
          </span>
          <span className='rounded-full bg-white/[0.06] px-2.5 py-1 text-[10px] text-white/60'>{['New message', 'Replying', 'Qualifying', 'Booked'][stage]}</span>
        </div>
        {/* Conversation */}
        <div className='space-y-2.5 px-4 py-4'>
          {CHAT.map((m, i) => <Bubble key={i} m={m} p={p} />)}
          <motion.div style={{ opacity: typing }} className='flex h-6 w-14 items-center justify-center gap-1 rounded-full bg-white/[0.06]'>
            {[0, 1, 2].map((d) => <span key={d} className='h-1.5 w-1.5 rounded-full bg-white/60' style={{ animation: `svc-dots 1s ${d * 0.15}s infinite` }} />)}
          </motion.div>
        </div>
      </div>

      {/* Hand-off to the team */}
      <div className='md:flex md:flex-col md:gap-3'>
        <LeadCard p={p} />
        <Toast show={speed}>
          <span className='grid h-8 w-8 place-items-center rounded-full border-2 border-[#4ade80] text-[11px] font-semibold text-[#4ade80]'>3s</span>
          <span><span className='block font-medium'>Replied</span><span className='block text-[11px] text-white/50'>at 11:40 PM</span></span>
        </Toast>
        <Toast show={alert}>
          <span className='grid h-8 w-8 place-items-center rounded-full bg-[#25D366] text-[13px] text-white'>✓</span>
          <span><span className='block font-medium'>Sales team alerted</span><span className='block text-[11px] text-white/50'>via WhatsApp</span></span>
        </Toast>
        <Toast show={crm}>
          <span className='grid h-8 w-8 place-items-center rounded-full text-[#07070B]' style={{ background: GRADIENT }}>＋</span>
          <span><span className='block font-medium'>Lead added to CRM</span><span className='block text-[11px] text-white/50'>Balcony slider · Sat 11 AM</span></span>
        </Toast>
      </div>
    </div>
  );
}

const STORIES: Partial<Record<ServiceId, (props: { p: MotionValue<number>; stage: number }) => ReactElement>> = { websites: WebsitesStory, 'ai-automation': AiStory, brand: BrandStory };

export function ServiceStory({ id, p, stage }: { id: ServiceId; p: MotionValue<number>; stage: number }) {
  const Story = STORIES[id];
  return Story ? <Story p={p} stage={stage} /> : null;
}

/* -- One client site on laptop, tablet and phone (real screenshots of each layout) -- */

// pan = how far (as % of the image's own height) it can scroll before running out, set per screen shape.
function Screen({ src, alt, w, h, sizes, pan }: { src: string; alt: string; w: number; h: number; sizes: string; pan: string }) {
  return (
    <div className='relative h-full overflow-hidden'>
      <div className='svc-pan absolute inset-x-0 top-0' style={{ ['--pan' as string]: pan }}>
        <Image src={src} alt={alt} width={w} height={h} sizes={sizes} className='block h-auto w-full' />
      </div>
    </div>
  );
}

export function Devices({ domain, desktop, tablet, phone }: { domain: string; desktop: string; tablet: string; phone: string }) {
  const enter = (delay: number, x = 0) => ({ initial: { opacity: 0, y: 60, x }, whileInView: { opacity: 1, y: 0, x: 0 }, viewport: { once: true, amount: 0.3 }, transition: { duration: 1, ease: [0.16, 1, 0.3, 1] as const, delay } });
  return (
    <div className='relative mx-auto aspect-[16/9] w-full max-w-[640px]'>
      {/* Laptop */}
      <motion.div {...enter(0)} className='absolute left-[8%] top-0 w-[72%]'>
        <div className='rounded-t-[14px] border border-white/10 bg-[#16161f] p-[1.2%]'>
          <div className='aspect-[16/10] overflow-hidden rounded-[6px] bg-black'><Screen src={desktop} alt={`${domain} on desktop`} w={1440} h={2400} sizes='(min-width: 1024px) 50vw, 72vw' pan='58%' /></div>
        </div>
        <div className='mx-[-5%] h-3 rounded-b-[12px] bg-gradient-to-b from-[#2a2a36] to-[#15151d]' />
      </motion.div>
      {/* Tablet */}
      <motion.div {...enter(0.15, -30)} className='absolute bottom-[2%] left-0 w-[26%] rounded-[18px] border border-white/15 bg-[#16161f] p-[1.4%] shadow-[0_30px_70px_-25px_rgba(0,0,0,0.9)]'>
        <div className='aspect-[3/4] overflow-hidden rounded-[10px] bg-black'><Screen src={tablet} alt={`${domain} on tablet`} w={1640} h={3600} sizes='26vw' pan='36%' /></div>
      </motion.div>
      {/* Phone */}
      <motion.div {...enter(0.3, 30)} className='absolute bottom-0 right-[4%] w-[16%] rounded-[22px] border border-white/15 bg-[#16161f] p-[1.2%] shadow-[0_30px_70px_-25px_rgba(0,0,0,0.9)]'>
        <div className='aspect-[9/19] overflow-hidden rounded-[16px] bg-black'><Screen src={phone} alt={`${domain} on phone`} w={780} h={3400} sizes='16vw' pan='48%' /></div>
      </motion.div>
    </div>
  );
}

/* -- AI automation extras: the live example (Sara on alusea.in) and how an assistant connects to the business -- */

const GREETINGS = [
  { word: 'Hello', lang: 'English' },
  { word: 'வணக்கம்', lang: 'Tamil' },
  { word: 'നമസ്കാരം', lang: 'Malayalam' },
  { word: 'నమస్కారం', lang: 'Telugu' },
  { word: 'ನಮಸ್ಕಾರ', lang: 'Kannada' },
];

// Only things Sara visibly does on alusea.in.
const SARA_CAN = ['Talks by voice', 'Chats by text', '5 languages', 'Recommends doors & windows', 'Answers price questions', 'Compares materials'];

const FLOW = [
  { label: 'Customer', sub: 'Website or WhatsApp', icon: '💬' },
  { label: 'AI assistant', sub: 'Answers & qualifies', icon: '✦' },
  { label: 'CRM', sub: 'Lead saved', icon: '＋' },
  { label: 'Your team', sub: 'Alerted instantly', icon: '✓' },
];

const AUTOMATE = [
  { label: 'Website assistants', icon: 'M4 5h16v11H8l-4 4zM8 9h8M8 12h5' },
  { label: 'WhatsApp replies', icon: 'M20 12a8 8 0 01-11.8 7L4 20l1-4.2A8 8 0 1120 12zM9 10.5c.5 2 2 3.5 4.5 4.5' },
  { label: 'Lead follow-ups', icon: 'M4 6h16v12H4zM4 7l8 6 8-6' },
  { label: 'Bookings & reminders', icon: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M9 14l2 2 4-4' },
  { label: 'Reports', icon: 'M5 20V10M12 20V4M19 20v-7' },
];
const INK = '#0C0C13';
const fadeUp = (reduced: boolean, delay = 0) => ({ initial: { opacity: 0, y: reduced ? 0 : 30 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.3 }, transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] as const, delay } });

/** Meet Sara: the real assistant we built for Alusea. Designed to sit on the violet band (dark ink text). */
export function SaraSpotlight({ reduced }: { reduced: boolean }) {
  return (
    <div className='grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12' style={{ color: INK }}>
      <motion.a {...fadeUp(reduced)} href='https://www.alusea.in' target='_blank' rel='noopener noreferrer' className='group mx-auto block w-full max-w-[600px] overflow-hidden rounded-[20px] border border-black/10 bg-[#0d0d15] shadow-[0_50px_100px_-40px_rgba(12,12,19,0.7)]'>
        <div className='flex h-8 items-center gap-1.5 border-b border-white/[0.06] bg-[#16161f] px-3'>
          <i className='h-2 w-2 rounded-full bg-white/15' /><i className='h-2 w-2 rounded-full bg-white/15' /><i className='h-2 w-2 rounded-full bg-white/15' />
          <span className='mx-auto rounded-full bg-white/[0.06] px-3 py-0.5 text-[11px] text-white/70'>🔒 alusea.in</span>
        </div>
        <Image src='/work/alusea-sara.webp' alt='Sara, the AI showroom advisor XLEVELSUP built for Alusea, open on alusea.in' width={1800} height={1125} sizes='(min-width: 1024px) 60vw, 92vw' className='block h-auto w-full transition-transform duration-700 group-hover:scale-[1.02]' />
      </motion.a>
      <div>
        <motion.p {...fadeUp(reduced, 0.1)} className='flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.3em] opacity-80'>
          <span className='h-1.5 w-1.5 rounded-full bg-[#15803d]' />Live on alusea.in
        </motion.p>
        <motion.h2 {...fadeUp(reduced, 0.15)} className='mt-4 text-[clamp(2rem,3.2vw,2.75rem)] font-medium leading-[0.98] tracking-[-0.045em]' style={HEADING}>
          Meet Sara.<br /><span className='text-white'>Your AI Assistant.</span>
        </motion.h2>
        {/* Greeting cycling through her five languages */}
        <motion.div {...fadeUp(reduced, 0.2)} className='relative mt-5 h-[2.8rem]'>
          {GREETINGS.map((g, i) => (
            <span key={g.lang} className='svc-cycle absolute inset-0 flex items-baseline gap-3' style={{ animationDelay: `${i * 2}s` }}>
              <span className='text-[clamp(1.7rem,2.6vw,2.25rem)] font-medium'>{g.word}</span>
              <span className='text-[13px] opacity-80'>{g.lang}</span>
            </span>
          ))}
        </motion.div>
        <motion.ul {...fadeUp(reduced, 0.25)} className='mt-5 flex flex-wrap gap-2'>
          {SARA_CAN.map((c) => <li key={c} className='rounded-full border border-black/15 bg-white/25 px-3.5 py-1.5 text-[13px] font-medium'>{c}</li>)}
        </motion.ul>
        <motion.a {...fadeUp(reduced, 0.3)} href='https://www.alusea.in' target='_blank' rel='noopener noreferrer' className='group mt-6 inline-flex h-12 items-center gap-3 rounded-full pl-6 pr-1.5 text-[15px] font-medium text-white transition-transform duration-300 hover:-translate-y-0.5' style={{ background: INK }}>
          Talk to Sara
          <span className='grid h-9 w-9 place-items-center rounded-full bg-white transition-transform duration-500 group-hover:rotate-45' style={{ color: INK }}>↗</span>
        </motion.a>
      </div>
    </div>
  );
}

/** How an assistant connects to the business: data pulses travel from the customer to the team. */
export function AiFlow({ reduced }: { reduced: boolean }) {
  return (
    <section className='xlu-container pt-[clamp(4rem,10vh,7rem)]'>
      <motion.h2 {...fadeUp(reduced)} className='text-[clamp(2.2rem,4.4vw,3.75rem)] font-medium leading-[0.98] tracking-[-0.045em] text-white' style={HEADING}>
        From Conversation<br /><span className='text-transparent' style={{ backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>to Conversion.</span>
      </motion.h2>
      <motion.div {...fadeUp(reduced, 0.15)} className='mt-10 flex flex-col items-center rounded-[28px] border border-white/[0.08] bg-[#111119] p-6 md:flex-row md:p-10'>
        {FLOW.map((n, i) => (
          <div key={n.label} className='contents'>
            <div className='flex w-full max-w-[220px] flex-col items-center text-center md:w-auto md:flex-1'>
              <span className={`grid h-16 w-16 place-items-center rounded-2xl text-[22px] ${i === 1 ? 'text-[#07070B]' : 'border border-white/10 bg-white/[0.04] text-white'}`} style={i === 1 ? { background: GRADIENT, boxShadow: '0 0 40px rgba(168,85,247,0.5)' } : undefined}>{n.icon}</span>
              <span className='mt-3 text-[17px] font-medium text-white' style={HEADING}>{n.label}</span>
              <span className='text-[13px] text-white/50'>{n.sub}</span>
            </div>
            {i < FLOW.length - 1 && (
              <span aria-hidden className='relative my-3 h-12 w-[2px] overflow-hidden rounded-full bg-white/15 md:mx-3 md:my-0 md:h-[2px] md:w-auto md:flex-1'>
                <span className='svc-flow absolute inset-0' style={{ background: 'linear-gradient(90deg, transparent, #22D3EE 40%, #A855F7 70%, transparent)', animationDelay: `${i * 0.4}s` }} />
              </span>
            )}
          </div>
        ))}
      </motion.div>
      {/* We also automate: highlighted tiles */}
      <motion.p {...fadeUp(reduced, 0.2)} className='mt-12 text-[12px] uppercase tracking-[0.3em] text-white/50'>More Ways to Work Smarter</motion.p>
      <div className='mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5'>
        {AUTOMATE.map((a, i) => (
          <motion.div key={a.label} {...fadeUp(reduced, 0.25 + i * 0.06)} className='group relative overflow-hidden rounded-[20px] p-px transition-transform duration-500 hover:-translate-y-1' style={{ background: 'linear-gradient(135deg, rgba(34,211,238,0.55), rgba(168,85,247,0.55) 50%, rgba(255,255,255,0.06))' }}>
            <div className='relative h-full rounded-[19px] bg-[#111119] p-5'>
              <span aria-hidden className='pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-30 transition-opacity duration-500 group-hover:opacity-70' style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.7), transparent 70%)' }} />
              <span className='relative grid h-11 w-11 place-items-center rounded-xl text-[#07070B]' style={{ background: GRADIENT }}>
                <svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d={a.icon} /></svg>
              </span>
              <p className='relative mt-4 text-[16px] font-medium leading-snug text-white' style={HEADING}>{a.label}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
/* -- Websites extra: web apps & SaaS, shown as an app dashboard mockup -- */

const BARS = [38, 52, 46, 64, 58, 76, 70, 92];
const ROWS = [
  { name: 'Studio booking', when: 'Today · 4 PM', status: 'Confirmed' },
  { name: 'Podcast session', when: 'Tomorrow · 11 AM', status: 'Pending' },
  { name: 'Product shoot', when: 'Sat · 10 AM', status: 'Confirmed' },
];
const APP_KINDS = ['Dashboards', 'Customer portals', 'Booking systems', 'Admin panels', 'SaaS products'];

export function SaasShowcase({ reduced }: { reduced: boolean }) {
  return (
    <section className='xlu-container grid items-center gap-12 pt-[clamp(4rem,10vh,7rem)] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14'>
      <div>
        <motion.p {...fadeUp(reduced)} className='flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-white/50'>
          <span className='h-1.5 w-1.5 rounded-full bg-[#22D3EE]' style={{ boxShadow: '0 0 10px #22D3EE' }} />Beyond websites
        </motion.p>
        <motion.h2 {...fadeUp(reduced, 0.08)} className='mt-4 text-[clamp(2.2rem,4vw,3.5rem)] font-medium leading-[0.98] tracking-[-0.045em] text-white' style={HEADING}>
          Beyond Websites.<br /><span className='text-transparent' style={{ backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>Built for Business.</span>
        </motion.h2>
        <motion.p {...fadeUp(reduced, 0.14)} className='mt-4 max-w-[32ch] text-[16px] text-white/55'>The tools your team and customers log in to.</motion.p>
        <motion.ul {...fadeUp(reduced, 0.2)} className='mt-6 flex flex-wrap gap-2'>
          {APP_KINDS.map((k) => <li key={k} className='rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[13px] text-white/80'>{k}</li>)}
        </motion.ul>
      </div>

      {/* Dashboard mockup */}
      <motion.div {...fadeUp(reduced, 0.1)} className='overflow-hidden rounded-[20px] border border-white/10 bg-[#0d0d15] shadow-[0_50px_120px_-40px_rgba(168,85,247,0.45)]'>
        <div className='flex h-8 items-center gap-1.5 border-b border-white/[0.06] bg-[#16161f] px-3'>
          <i className='h-2 w-2 rounded-full bg-white/15' /><i className='h-2 w-2 rounded-full bg-white/15' /><i className='h-2 w-2 rounded-full bg-white/15' />
          <span className='mx-auto rounded-full bg-white/[0.06] px-3 py-0.5 text-[11px] text-white/60'>🔒 app.yourbrand.com</span>
        </div>
        <div className='flex'>
          {/* Sidebar */}
          <div className='hidden w-[22%] shrink-0 flex-col gap-2 border-r border-white/[0.06] p-4 sm:flex'>
            <span className='mb-3 h-6 w-16 rounded-md' style={{ background: GRADIENT }} />
            {['Overview', 'Bookings', 'Clients', 'Invoices', 'Reports'].map((n, i) => (
              <span key={n} className={`rounded-lg px-2.5 py-1.5 text-[12px] ${i === 0 ? 'bg-white/[0.08] text-white' : 'text-white/55'}`}>{n}</span>
            ))}
          </div>
          {/* Main */}
          <div className='min-w-0 flex-1 p-4 md:p-5'>
            <div className='flex items-center justify-between'>
              <span className='text-[15px] font-medium text-white' style={HEADING}>Overview</span>
              <span className='rounded-full bg-white/[0.06] px-2.5 py-1 text-[10px] text-white/55'>This month</span>
            </div>
            <div className='mt-3 grid grid-cols-3 gap-2.5'>
              {[['Bookings', '128', '+18%'], ['Revenue', '₹4.2L', '+24%'], ['Clients', '36', '+9%']].map(([k, v, d]) => (
                <div key={k} className='rounded-xl border border-white/[0.06] bg-white/[0.03] p-3'>
                  <span className='block text-[10px] text-white/55'>{k}</span>
                  <span className='mt-1 block text-[clamp(15px,1.6vw,20px)] font-semibold text-white' style={HEADING}>{v}</span>
                  <span className='text-[10px] text-[#4ade80]'>{d}</span>
                </div>
              ))}
            </div>
            {/* Chart: bars grow in once */}
            <div className='mt-3 flex h-28 items-end gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] p-3'>
              {BARS.map((h, i) => (
                <motion.span key={i} className='flex-1 origin-bottom rounded-t-md' style={{ height: `${h}%`, background: i === BARS.length - 1 ? GRADIENT : 'rgba(255,255,255,0.12)' }} initial={{ scaleY: reduced ? 1 : 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.2 + i * 0.06 }} />
              ))}
            </div>
            {/* Table */}
            <div className='mt-3 divide-y divide-white/[0.06] rounded-xl border border-white/[0.06]'>
              {ROWS.map((r) => (
                <div key={r.name} className='flex items-center justify-between gap-3 px-3 py-2 text-[12px]'>
                  <span className='truncate text-white/85'>{r.name}</span>
                  <span className='hidden text-white/55 sm:inline'>{r.when}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${r.status === 'Confirmed' ? 'bg-[#4ade80]/15 text-[#4ade80]' : 'bg-[#febc2e]/15 text-[#febc2e]'}`}>{r.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}