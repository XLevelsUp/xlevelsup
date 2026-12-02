'use client';

// /team: every person gets a generative poster seeded from their name (no photos needed). Hero with a fanned deck of the crew, leadership as large tilt posters, the crew filterable by team, values on violet, and a join-us close. One section gap everywhere (S).
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import Link from 'next/link';
import { AnimatePresence, animate, m as motion, useInView, useReducedMotion } from 'framer-motion';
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
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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
@media (prefers-reduced-motion: reduce) { .tm-ring, .tm-drift, .tm-float { animation: none; } }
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
const joined = (date: string) => {
  const [y, mo] = date.split('-').map(Number);
  return y && mo ? `Since ${MONTHS[mo - 1]} ${y}` : '';
};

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

/** A poster that tilts toward the pointer (mouse only, transform only). */
function Poster({ member, size, reduced, tag }: { member: TeamMember; size: 'md' | 'lg'; reduced: boolean; tag?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.transform = `perspective(900px) rotateY(${px * 10}deg) rotateX(${-py * 10}deg) translateY(-4px)`;
  };
  const leave = () => { if (ref.current) ref.current.style.transform = ''; };
  const sub = member.specialty ?? (member.role.includes('/') ? member.role.split('/')[1].trim() : null);
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={`group/poster relative overflow-hidden rounded-[24px] border border-white/10 transition-transform duration-500 ease-out will-change-transform ${size === 'lg' ? 'aspect-[3/4]' : 'aspect-[4/5] max-sm:aspect-[5/4]'}`}>
      <Art name={member.name} size={size} />
      {tag && <span className='absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-[#07070B]'>{tag}</span>}
      <div className='absolute inset-x-0 bottom-0 p-5 md:p-6'>
        <p className={`font-medium leading-tight tracking-[-0.03em] text-white ${size === 'lg' ? 'text-[clamp(22px,2vw,28px)]' : 'text-[19px]'}`} style={HEADING}>{member.name}</p>
        <p className='mt-1 text-[14px] text-white/70'>{size === 'lg' ? sub : title(member.role)}</p>
        {size === 'lg'
          ? <p className='mt-3 text-[12px] uppercase tracking-[0.2em] text-white/45'>{member.department}</p>
          : <p className='mt-3 text-[13px] text-white/45'>{member.department} · {joined(member.joining_date)}</p>}
      </div>
    </div>
  );
}

export default function TeamView({ members }: { members: TeamMember[] }) {
  const reduced = useReducedMotion() ?? false;
  const [dept, setDept] = useState('All');
  const [spread, setSpread] = useState(false);

  const leaders = useMemo(() => members.filter((m) => m.hierarchy_level === 1).sort((a, b) => a.exec_order - b.exec_order), [members]);
  const crewAll = useMemo(() => members.filter((m) => m.hierarchy_level !== 1), [members]);
  const depts = useMemo(() => [...new Set(crewAll.map((m) => m.department))], [crewAll]);
  const crew = dept === 'All' ? crewAll : crewAll.filter((m) => m.department === dept);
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
          <RevealTitle lines={members.length ? [`${count} people.`, 'One crew.'] : ['The people', 'behind it.']} reduced={reduced} className='mt-5 text-[clamp(2.8rem,6.4vw,6rem)]' />
          <motion.p {...rise(reduced, 0.25)} className='mt-6 max-w-[34ch] text-[17px] leading-relaxed text-white/60' style={HEADING}>Engineers, marketers and designers in Coimbatore, growing your business X times more.</motion.p>
          {members.length > 0 && (
            <motion.dl {...rise(reduced, 0.35)} className='mt-10 flex gap-10'>
              {[[members.length, 'People'], [teams, 'Teams'], [leaders.length, 'Leaders']].map(([v, l]) => (
                <div key={l}>
                  <dt className='sr-only'>{l}</dt>
                  <dd className='text-[clamp(2rem,3.4vw,3rem)] font-medium leading-none tracking-[-0.04em] text-white tabular-nums' style={HEADING}><CountUp value={v as number} reduced={reduced} /></dd>
                  <dd className='mt-2 text-[12px] uppercase tracking-[0.2em] text-white/45'>{l}</dd>
                </div>
              ))}
            </motion.dl>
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
                  <div className={`relative aspect-[3/4] overflow-hidden rounded-[18px] border shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] ${front ? 'tm-float border-white/30' : 'border-white/15'}`}>
                    <Art name={m.name} size='sm' />
                    {front && (
                      <span className='absolute inset-x-0 bottom-0 p-4'>
                        <span className='block text-[15px] font-medium text-white' style={HEADING}>{m.name}</span>
                        <span className='block text-[12px] text-white/65'>{title(m.role)}</span>
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* Leadership: large posters that tilt toward the pointer */}
      {leaders.length > 0 && (
        <section className='xlu-container' style={{ paddingTop: S }}>
          <RevealTitle lines={['Leading the crew.']} reduced={reduced} className='text-[clamp(2.2rem,4.2vw,3.75rem)]' />
          <div className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            {leaders.map((m, i) => (
              <motion.div key={m.id} initial={{ opacity: 0, y: reduced ? 0 : 60, rotate: reduced ? 0 : (i - 1) * 3 }} whileInView={{ opacity: 1, y: 0, rotate: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 1, ease: EASE, delay: i * 0.12 }}>
                <Poster member={m} size='lg' reduced={reduced} tag={title(m.role)} />
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* The crew, filterable by team */}
      {crewAll.length > 0 && (
        <section className='xlu-container' style={{ paddingTop: S }}>
          <div className='flex flex-wrap items-end justify-between gap-6'>
            <RevealTitle lines={['The crew.']} reduced={reduced} className='text-[clamp(2.2rem,4.2vw,3.75rem)]' />
            {depts.length > 1 && (
              <div role='tablist' aria-label='Filter by team' className='flex gap-1 rounded-full border border-white/10 bg-[#111119] p-1'>
                {['All', ...depts].map((d) => (
                  <button key={d} role='tab' aria-selected={dept === d} onClick={() => setDept(d)} className={`h-10 rounded-full px-5 text-[14px] font-medium transition-colors duration-300 ${dept === d ? 'bg-white text-[#07070B]' : 'text-white/60 hover:text-white'}`}>
                    {d}
                  </button>
                ))}
              </div>
            )}
          </div>
          <AnimatePresence mode='wait'>
            <motion.div key={dept} exit={{ opacity: 0, transition: { duration: 0.2 } }} className='mt-10 grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3'>
              {crew.map((m, i) => (
                <motion.div key={m.id} initial={{ opacity: 0, y: reduced ? 0 : 40, scale: reduced ? 1 : 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.8, ease: EASE, delay: (i % 3) * 0.1 }}>
                  <Poster member={m} size='md' reduced={reduced} />
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        </section>
      )}

      {/* How we work together, on violet */}
      <section style={{ marginTop: S, background: VIOLET, color: INK }}>
        <div className='xlu-container' style={{ paddingTop: S, paddingBottom: S }}>
          <p className='text-[11px] font-medium uppercase tracking-[0.3em] opacity-70'>How we work</p>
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
