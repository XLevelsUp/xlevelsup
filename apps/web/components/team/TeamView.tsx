'use client';

// /team: every person gets a generative poster seeded from their name (no photos needed). Hero with a fanned deck of the crew, leadership as large tilt posters, the crew filterable by team, values on violet, and a join-us close. One section gap everywhere (S).
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, animate, m as motion, useInView, useReducedMotion } from 'framer-motion';
import { useMotionPaused } from '@/components/motion/motionPause';
import type { TeamMember } from '@/lib/team';
import { EASE, Eyebrow, GRADIENT, HEADING, rise } from '@/components/sections/landing';
import RevealTitle from '@/components/sections/RevealTitle';

const VIOLET = '#A78BFA';
const INK = '#0C0C13';
const S = 'clamp(4rem,10vh,7rem)'; // the one gap between sections

const PALETTE: [string, string][] = [
  ['#22D3EE', '#6366F1'],
  ['#A855F7', '#22D3EE'],
  ['#A78BFA', '#EC4899'],
  ['#2DD4BF', '#A855F7'],
  ['#6366F1', '#A78BFA'],
  ['#22D3EE', '#A78BFA'],
];
const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];

// ID-card artwork in /public/team/<employee id>.webp (204×324, transparent rounded corners). Add an id here when a new card is added; anyone without one gets the generative poster.
// Keyed by employee id; a card can also be found by name (for someone whose ERP id isn't final yet). ratio = the art's width/height.
type Card = { src: string; ratio: string };
const STD = '204 / 324';
const CARDS: Record<string, Card> = Object.fromEntries(
  ['XLU000', 'XLU001', 'XLU002', 'XLU003', 'XLU004', 'XLU005', 'XLU006', 'XLU007', 'XLU009'].map((id) => [id, { src: `/team/${id.toLowerCase()}.webp`, ratio: STD }]),
);
const CARDS_BY_NAME: Record<string, Card> = { 'ajay vinayak': { src: '/team/ajay-vinayak.webp', ratio: STD } };
const cardFor = (m: TeamMember): Card | null => CARDS[m.employee_id] ?? CARDS_BY_NAME[m.name.trim().toLowerCase()] ?? null;
const cardOf = (m: TeamMember) => cardFor(m)?.src ?? null;

const VALUES = [
  { title: 'Engineering mindset', line: 'If we can’t measure it, we find a way to.', icon: 'M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3' },
  { title: 'Iterate and improve', line: 'Measurably better, every single week.', icon: 'M4 12a8 8 0 0114-5.3M20 4v5h-5M20 12a8 8 0 01-14 5.3M4 20v-5h5' },
  { title: 'Client partnership', line: 'Your growth metrics are our KPIs.', icon: 'M7 11l3 3 7-7M3 12a9 9 0 1018 0 9 9 0 00-18 0' },
];

const CSS = `
@keyframes tm-breathe { 0%,100% { transform: translate(-50%,-50%) scale(1); } 50% { transform: translate(-50%,-50%) scale(1.06); } }
@keyframes tm-drift { 0%,100% { transform: translate3d(0,0,0) rotate(0deg); } 50% { transform: translate3d(4%,-3%,0) rotate(8deg); } }
@keyframes tm-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
.tm-ring { transform: translate(-50%,-50%); animation: tm-breathe 7s ease-in-out infinite; }
.tm-drift { animation: tm-drift 14s ease-in-out infinite; }
.tm-float { animation: tm-float 5s ease-in-out infinite; }
@keyframes tm-shine { 0%, 60% { transform: translateX(-120%); } 100% { transform: translateX(120%); } }
.tm-shine { overflow: hidden; }
.tm-shine::after { content: ""; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.28) 50%, transparent 65%); mix-blend-mode: overlay; animation: tm-shine 4.5s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .tm-ring, .tm-drift, .tm-float, .tm-shine::after { animation: none; } }
`;

/** Counts up from 0 the first time it scrolls into view. */
function CountUp({ value, reduced }: { value: number; reduced: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  useEffect(() => {
    if (!seen || !ref.current) return;
    if (reduced) { ref.current.textContent = String(value); return; }
    const c = animate(0, value, { duration: 1.4, ease: EASE, onUpdate: (v) => { if (ref.current) ref.current.textContent = String(Math.round(v)); } });
    return () => c.stop();
  }, [seen, value, reduced]);
  return <span ref={ref}>{reduced ? value : 0}</span>;
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const initials = (name: string) => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const title = (role: string) => role.split('/')[0].trim();

/** Generative portrait: colours, light position and a motif all seeded from the name, so each person's poster is unique and stable. */
function Art({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const h = hash(name);
  const [a, b] = PALETTE[h % PALETTE.length];
  const x = 20 + ((h >> 3) % 60);
  const y = 12 + ((h >> 9) % 45);
  const rot = (h >> 13) % 360;
  const motif = (h >> 17) % 3;
  const type = size === 'lg' ? 'text-[clamp(6rem,11vw,10rem)]' : size === 'md' ? 'text-[clamp(4.5rem,8vw,6.5rem)]' : 'text-[3.2rem]';
  return (
    <div aria-hidden className='absolute inset-0 overflow-hidden' style={{ background: `conic-gradient(from ${rot}deg at 50% 50%, #111119, #1b1b30, #111119)` }}>
      <span className='tm-drift absolute -inset-[15%]' style={{ background: `radial-gradient(circle at ${x}% ${y}%, ${a} 0%, transparent 50%), radial-gradient(circle at ${100 - x}% ${70 + (y % 25)}%, ${b} 0%, transparent 55%)`, animationDelay: `-${h % 14}s` }} />
      {motif === 0 && [0.55, 0.85, 1.15].map((r, i) => <span key={r} className='tm-ring absolute left-1/2 top-[42%] aspect-square rounded-full border border-white/20' style={{ width: `${r * 100}%`, animationDelay: `-${i * 1.2}s` }} />)}
      {motif === 1 && <span className='absolute inset-0 opacity-40' style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.55) 1.2px, transparent 1.2px)', backgroundSize: '16px 16px', maskImage: 'linear-gradient(180deg, black, transparent 75%)', WebkitMaskImage: 'linear-gradient(180deg, black, transparent 75%)' }} />}
      {motif === 2 && <span className='absolute inset-0 opacity-30' style={{ backgroundImage: `repeating-linear-gradient(${rot % 180}deg, rgba(255,255,255,0.5) 0 1px, transparent 1px 18px)`, maskImage: 'radial-gradient(circle at 50% 40%, black, transparent 70%)', WebkitMaskImage: 'radial-gradient(circle at 50% 40%, black, transparent 70%)' }} />}
      <span className={`absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 font-medium leading-none tracking-[-0.06em] text-white/90 mix-blend-overlay transition-transform duration-700 ease-out group-hover/poster:scale-110 ${type}`} style={HEADING}>{initials(name)}</span>
      <span className='absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 via-black/40 to-transparent' />
    </div>
  );
}

/** One card on the stage: the ID-card art, or a generative poster for someone without a card yet. */
function CardFace({ member, sizes, priority = false }: { member: TeamMember; sizes: string; priority?: boolean }) {
  const card = cardFor(member);
  if (card) return <Image src={card.src} alt='' fill sizes={sizes} priority={priority} className='object-contain' draggable={false} />;
  return (
    <span className='absolute inset-[1.5%] overflow-hidden rounded-[12px] border border-white/15'>
      <Art name={member.name} size='sm' />
      <span className='absolute inset-x-0 bottom-0 p-3 text-left'>
        <span className='block text-[14px] font-medium text-white' style={HEADING}>{member.name}</span>
        <span className='block text-[11px] text-white/70'>{title(member.role)}</span>
      </span>
    </span>
  );
}

/** "Meet the crew": a character-select stage. The chosen card stands centre-stage under a spotlight with a floor reflection,
 * neighbours fan back in 3D; a details panel names them; a strip of mini cards jumps to anyone. Plays on its own until the
 * visitor takes over (click, swipe, arrows, keys). Transform/opacity only. */
function Showcase({ members, reduced }: { members: TeamMember[]; reduced: boolean }) {
  const leaders = useMemo(() => members.filter((m) => m.hierarchy_level === 1).sort((a, b) => a.exec_order - b.exec_order), [members]);
  const crew = useMemo(() => members.filter((m) => m.hierarchy_level !== 1).sort((a, b) => a.hierarchy_level - b.hierarchy_level), [members]);
  const groups = useMemo(() => ['Everyone', ...(leaders.length ? ['Leadership'] : []), ...new Set(crew.map((m) => m.department))], [leaders, crew]);
  const [group, setGroup] = useState('Everyone');
  const list = group === 'Everyone' ? [...leaders, ...crew] : group === 'Leadership' ? leaders : crew.filter((m) => m.department === group);
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const live = useInView(stage, { amount: 0.4 });
  const len = list.length;
  const at = len ? Math.min(i, len - 1) : 0;
  const cur = list[at];

  // Plays through the crew while on screen, until the visitor takes over.
  const paused = useMotionPaused();
  useEffect(() => {
    if (!auto || !live || reduced || paused || len < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % len), 3800);
    return () => clearInterval(t);
  }, [auto, live, reduced, paused, len]);

  const go = (d: number) => { setAuto(false); setI((n) => (Math.min(n, len - 1) + d + len) % len); };
  const pick = (j: number) => { setAuto(false); setI(j); };
  const pickGroup = (g: string) => { setGroup(g); setI(0); };
  if (!cur) return null;
  const [lead, sub] = cur.role.split('/').map((s) => s.trim());

  return (
    <section className='xlu-container' style={{ paddingTop: S }}>
      <div className='flex flex-wrap items-end justify-between gap-6'>
        <RevealTitle lines={['Meet the crew.']} reduced={reduced} className='text-[clamp(2.2rem,4.2vw,3.75rem)]' />
        {groups.length > 2 && (
          <div role='tablist' aria-label='Show' className='flex max-w-full gap-1 overflow-x-auto rounded-full border border-white/10 bg-[#111119] p-1'>
            {groups.map((g) => (
              <button key={g} type='button' role='tab' aria-selected={group === g} onClick={() => pickGroup(g)} className={`h-10 shrink-0 rounded-full px-4 text-[14px] font-medium transition-colors duration-300 ${group === g ? 'bg-white text-[#07070B]' : 'text-white/65 hover:text-white'}`}>{g}</button>
            ))}
          </div>
        )}
      </div>

      <div className='mt-8 grid grid-cols-[minmax(0,1fr)] items-center gap-8 overflow-hidden rounded-[32px] border border-white/[0.08] bg-[#0b0b12] p-4 md:p-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:gap-6'>
        {/* The stage */}
        <motion.div
          ref={stage}
          role='region'
          aria-roledescription='carousel'
          aria-label='Team members'
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}
          drag={reduced ? false : 'x'}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.15}
          onDragEnd={(_, info) => { if (info.offset.x < -40) go(1); else if (info.offset.x > 40) go(-1); }}
          className='relative h-[clamp(400px,46vw,560px)] cursor-grab touch-pan-y select-none overflow-hidden rounded-[24px] outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-[#22D3EE]/60'
          style={{ perspective: 1400, maskImage: 'linear-gradient(90deg, transparent, black 12%, black 88%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, black 12%, black 88%, transparent)' }}
        >
          {/* Spotlight and floor */}
          <span aria-hidden className='pointer-events-none absolute left-1/2 top-0 h-[85%] w-[70%] -translate-x-1/2' style={{ background: 'radial-gradient(ellipse 50% 60% at 50% 0%, rgba(167,139,250,0.28), transparent 70%)' }} />
          <span aria-hidden className='pointer-events-none absolute inset-x-[8%] bottom-[14%] h-px' style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent)' }} />
          <span aria-hidden className='pointer-events-none absolute bottom-[10%] left-1/2 h-10 w-[46%] -translate-x-1/2 rounded-[50%] bg-black/70 blur-xl' />

          {list.map((m, j) => {
            let d = j - at;
            if (d > len / 2) d -= len;
            if (d < -len / 2) d += len;
            const a = Math.abs(d);
            if (a > 3) return null;
            const centre = d === 0;
            return (
              <motion.button
                key={m.id}
                type='button'
                onClick={() => (centre ? undefined : pick(j))}
                aria-label={centre ? `${m.name}, ${title(m.role)}` : `Show ${m.name}`}
                tabIndex={-1}
                className='absolute left-1/2 top-[6%] w-[clamp(170px,19vw,250px)] focus:outline-none'
                style={{ marginLeft: 'calc(clamp(170px,19vw,250px) / -2)', zIndex: 20 - a, aspectRatio: cardFor(m)?.ratio ?? STD, transformStyle: 'preserve-3d', WebkitBoxReflect: centre ? 'below 10px linear-gradient(transparent 70%, rgba(255,255,255,0.16))' : undefined } as CSSProperties}
                initial={false}
                animate={{ x: `${d * 64}%`, rotateY: d === 0 ? 0 : d < 0 ? 38 : -38, scale: 1 - a * 0.13, opacity: a > 2 ? 0 : 1 - a * 0.28, filter: centre ? 'brightness(1)' : 'brightness(0.55)' }}
                transition={{ duration: reduced ? 0 : 0.75, ease: EASE }}
              >
                <CardFace member={m} sizes='(min-width: 1024px) 250px, 190px' priority={centre} />
                {centre && <span aria-hidden className='tm-shine pointer-events-none absolute inset-[2%] rounded-[12px]' />}
              </motion.button>
            );
          })}

          {/* Arrows */}
          <div className='absolute inset-x-0 bottom-1 flex items-center justify-center gap-3'>
            <button type='button' onClick={() => go(-1)} aria-label='Previous person' className='grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-[#111119]/80 text-white backdrop-blur transition-colors hover:bg-white hover:text-[#07070B]'>←</button>
            <span className='min-w-[64px] text-center text-[13px] tabular-nums text-white/60'>{String(at + 1).padStart(2, '0')} / {String(len).padStart(2, '0')}</span>
            <button type='button' onClick={() => go(1)} aria-label='Next person' className='grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-[#111119]/80 text-white backdrop-blur transition-colors hover:bg-white hover:text-[#07070B]'>→</button>
          </div>
        </motion.div>

        {/* The details */}
        <div aria-live='polite' className='min-h-[220px] lg:pr-4'>
          <AnimatePresence mode='wait'>
            <motion.div key={cur.id} initial={{ opacity: 0, y: reduced ? 0 : 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -12 }} transition={{ duration: 0.45, ease: EASE }}>
              <span className='inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[12px] font-semibold tracking-[0.15em] text-white/70'>
                <span className='h-1.5 w-1.5 rounded-full' style={{ background: GRADIENT }} />{cur.employee_id === 'TEMP' ? 'XLU · NEW' : cur.employee_id}
              </span>
              <p className='mt-5 text-[clamp(2rem,3.4vw,3rem)] font-medium leading-[1] tracking-[-0.045em] text-white' style={HEADING}>{cur.name}</p>
              <p className='mt-4 text-[clamp(1.1rem,1.6vw,1.4rem)] font-medium' style={{ background: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', ...HEADING }}>{lead}</p>
              {sub && <p className='mt-1 text-[16px] text-white/70'>{sub}</p>}
              {cur.specialty && cur.specialty !== sub && <p className='mt-1 text-[15px] text-white/60'>{cur.specialty}</p>}
              <p className='mt-6 text-[13px] uppercase tracking-[0.2em] text-white/50'>{cur.hierarchy_level === 1 ? 'Leadership' : cur.department}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Mini cards: jump to anyone */}
        <div className='lg:col-span-2'>
          <div className='flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:justify-center'>
            {list.map((m, j) => (
              <button key={m.id} type='button' onClick={() => pick(j)} aria-label={`Show ${m.name}`} aria-current={j === at} className={`relative w-[46px] shrink-0 rounded-[6px] transition-all duration-300 md:w-[54px] ${j === at ? '-translate-y-1 opacity-100 ring-2 ring-[#A78BFA] ring-offset-2 ring-offset-[#0b0b12]' : 'opacity-45 hover:opacity-90'}`} style={{ aspectRatio: cardFor(m)?.ratio ?? STD }}>
                <CardFace member={m} sizes='54px' />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function TeamView({ members }: { members: TeamMember[] }) {
  const reduced = useReducedMotion() ?? false;
  const [spread, setSpread] = useState(false);

  const leaders = useMemo(() => members.filter((m) => m.hierarchy_level === 1).sort((a, b) => a.exec_order - b.exec_order), [members]);
  const crewAll = useMemo(() => members.filter((m) => m.hierarchy_level !== 1), [members]);
  const depts = useMemo(() => [...new Set(crewAll.map((m) => m.department))], [crewAll]);
  const teams = depts.length;
  const count = WORDS[members.length] ?? String(members.length);
  const deck = members.slice(0, 7);

  return (
    <main className='xlu relative -mt-20 overflow-x-clip' style={{ background: INK }}>
      <style>{CSS}</style>
      {/* Hero: the headcount as the headline, the crew fanned like a deck of cards */}
      <section className='xlu-container grid items-center gap-10 pt-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'>
        <div>
          <Eyebrow>The team</Eyebrow>
          <RevealTitle instant lines={members.length ? [`${count} people.`, 'One crew.'] : ['The people', 'behind it.']} reduced={reduced} className='mt-5 text-[clamp(2.8rem,6.4vw,6rem)]' />
          <p className='xlu-rise-in mt-6 max-w-[34ch] text-[17px] leading-relaxed text-white/60' style={{ ...HEADING, animationDelay: '0.25s' }}>Engineers, marketers and designers in Coimbatore, growing your business X times more.</p>
          {members.length > 0 && (
            <dl className='xlu-rise-in mt-10 flex gap-10' style={{ animationDelay: '0.35s' }}>
              {[[members.length, 'People'], [teams, 'Teams'], [leaders.length, 'Leaders']].map(([v, l]) => (
                <div key={l}>
                  <dt className='sr-only'>{l}</dt>
                  <dd className='text-[clamp(2rem,3.4vw,3rem)] font-medium leading-none tracking-[-0.04em] text-white tabular-nums' style={HEADING}><CountUp value={v as number} reduced={reduced} /></dd>
                  <dd className='mt-2 text-[12px] uppercase tracking-[0.2em] text-white/55'>{l}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {deck.length > 0 && (
          <div onPointerEnter={() => setSpread(true)} onPointerLeave={() => setSpread(false)} className='group/deck relative mx-auto h-[clamp(300px,42vw,480px)] w-full max-w-[560px]' aria-hidden>
            {deck.map((m, i) => {
              // First in the roster sits front and centre; the rest alternate left and right behind it.
              const off = i === 0 ? 0 : (i % 2 ? -1 : 1) * Math.ceil(i / 2);
              const front = i === 0;
              return (
                <motion.div key={m.id} className='absolute bottom-0 left-1/2 w-[clamp(140px,17vw,210px)] origin-bottom' style={{ marginLeft: 'calc(clamp(140px,17vw,210px) / -2)', zIndex: 20 - Math.abs(off) * 2 - (off < 0 ? 1 : 0) }} initial={{ rotate: 0, x: 0, y: reduced ? 0 : 60, opacity: 0 }} animate={{ rotate: off * (spread ? 12 : 9), x: off * (spread ? 46 : 30), y: Math.abs(off) * (spread ? 16 : 10), opacity: 1, scale: front ? 1.08 : 1 }} transition={{ duration: spread ? 0.7 : 1.1, ease: EASE, delay: spread ? 0 : 0.25 + (deck.length - i) * 0.06 }}>
                  {cardOf(m) ? (
                    <div className={`relative ${front ? 'tm-float' : ''}`} style={{ aspectRatio: cardFor(m)?.ratio ?? STD }}>
                      <Image src={cardOf(m)!} alt='' fill sizes='210px' priority={front} className='object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.75)]' />
                    </div>
                  ) : (
                  <div className={`relative aspect-[3/4] overflow-hidden rounded-[18px] border shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] ${front ? 'tm-float border-white/30' : 'border-white/15'}`}>
                    <Art name={m.name} size='sm' />
                    {front && (
                      <span className='absolute inset-x-0 bottom-0 p-4'>
                        <span className='block text-[15px] font-medium text-white' style={HEADING}>{m.name}</span>
                        <span className='block text-[12px] text-white/65'>{title(m.role)}</span>
                      </span>
                    )}
                  </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      <Showcase members={members} reduced={reduced} />

      {/* How we work together, on violet */}
      <section style={{ marginTop: S, background: VIOLET, color: INK }}>
        <div className='xlu-container' style={{ paddingTop: S, paddingBottom: S }}>
          <p className='text-[11px] font-medium uppercase tracking-[0.3em] opacity-80'>How we work</p>
          <div className='mt-8 grid gap-10 md:grid-cols-3 md:gap-8'>
            {VALUES.map((v, i) => (
              <motion.div key={v.title} {...rise(reduced, i * 0.1)} className='border-t border-black/20 pt-6'>
                <motion.span initial={{ scale: reduced ? 1 : 0.4, rotate: reduced ? 0 : -30 }} whileInView={{ scale: 1, rotate: 0 }} viewport={{ once: true, amount: 0.6 }} transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.2 + i * 0.12 }} className='grid h-12 w-12 place-items-center rounded-2xl bg-[#0C0C13] text-white'>
                  <svg width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d={v.icon} /></svg>
                </motion.span>
                <p className='mt-6 text-[clamp(1.5rem,2.2vw,2rem)] font-medium leading-tight tracking-[-0.03em]' style={HEADING}>{v.title}</p>
                <p className='mt-2 text-[15px] opacity-75'>{v.line}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Join us */}
      <section className='xlu-container' style={{ paddingTop: S, paddingBottom: S }}>
        <motion.div {...rise(reduced)} className='relative flex flex-col items-start justify-between gap-8 overflow-hidden rounded-[32px] border border-white/[0.08] bg-[#111119] p-8 md:flex-row md:items-end md:p-12'>
          <span aria-hidden className='pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-30 blur-3xl' style={{ background: GRADIENT }} />
          <div className='relative'>
            <h2 className='text-[clamp(2.2rem,4.6vw,4rem)] font-medium leading-[0.98] tracking-[-0.045em] text-white' style={HEADING}>Want to join<br />the crew?</h2>
            <p className='mt-4 max-w-[38ch] text-[15px] text-white/55'>We&apos;re always looking for engineers, marketers and designers who treat growth as a science.</p>
          </div>
          <div className='relative flex flex-wrap items-center gap-5'>
            <Link href='/careers' className='group inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
              View open roles
              <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
            </Link>
            <Link href='/contact' className='text-[15px] text-white/75 underline decoration-white/30 underline-offset-[6px] hover:text-white'>Get in touch</Link>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
