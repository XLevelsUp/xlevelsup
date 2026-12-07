'use client';

// /careers: open roles rotating in the hero, three picture tracks that filter the board, the board as expandable rows, values on violet, and an open-application close. Job and track copy is verbatim. One section gap everywhere (S).
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m as motion, useInView, useReducedMotion } from 'framer-motion';
import { useMotionPaused } from '@/components/motion/motionPause';
import { EASE, Eyebrow, GRADIENT, HEADING, rise } from '@/components/sections/landing';
import RevealTitle from '@/components/sections/RevealTitle';

const VIOLET = '#A78BFA';
const INK = '#0C0C13';
const S = 'clamp(4rem,10vh,7rem)'; // the one gap between sections

type Track = 'growth' | 'product' | 'creative';
interface Job { id: number; title: string; category: Track; tag: string; description: string; experience: string; linkedinUrl: string }

// Open roles only; a track with none shows as "Opening soon".
const JOBS: Job[] = [
  { id: 4, title: 'Senior Software Engineer (Full Stack)', category: 'product', tag: 'Hybrid', description: 'Architect scalable web apps. You own the stack (React/Vue/Node). You care about render cycles, state management, and shipping bug-free code.', experience: '4+ Years', linkedinUrl: 'https://linkedin.com/company/xlevelsup/jobs' },
  { id: 5, title: 'Mobile Engineer (Flutter)', category: 'product', tag: 'Remote', description: 'Build cross-platform eCommerce apps that feel native. You will translate our web architectures into fluid mobile experiences using Flutter.', experience: '2+ Years', linkedinUrl: 'https://linkedin.com/company/xlevelsup/jobs' },
  { id: 9, title: 'Video Engineer (Editor)', category: 'creative', tag: 'Remote', description: 'Create high-retention ad creatives and motion graphics. Speed + Storytelling. You ship video content that converts, not just looks pretty.', experience: '2+ Years', linkedinUrl: 'https://linkedin.com/company/xlevelsup/jobs' },
];

const TRACKS: { key: Track; name: string; color: string; blurb: string }[] = [
  { key: 'growth', name: 'Growth Engineering', color: '#A855F7', blurb: 'Marketing roles for those who understand code, data, and conversion psychology. You build campaigns like software—testable, scalable, optimized.' },
  { key: 'product', name: 'Product & AI', color: '#22D3EE', blurb: 'Engineering roles for builders who ship. You write clean code, care about performance, and understand that every millisecond matters.' },
  { key: 'creative', name: 'Creative Engineering', color: '#A78BFA', blurb: 'Design and content roles for those who blend creativity with execution. You ship beautiful work that converts, not just looks good.' },
];

const VALUES = [
  { title: 'Execution Speed', desc: 'Ship fast. Iterate faster. No endless meetings.', icon: 'M13 2L4 14h7l-1 8 9-12h-7z' },
  { title: 'Data-Driven', desc: 'Every decision backed by metrics, not opinions.', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { title: 'Ownership', desc: 'You own your domain. No micromanagement.', icon: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 5a5 5 0 100 10 5 5 0 000-10zm0 3a2 2 0 100 4 2 2 0 000-4z' },
];

const CSS = `
@keyframes cr-bar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
`;

const WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const trackOf =(k: Track) => TRACKS.find((t) => t.key === k)!;

/** Hero visual: a stack of role tickets, the front one cycling through every open role. */
function RoleStack({ reduced }: { reduced: boolean }) {
  const [i, setI] = useState(0);
  const paused = useMotionPaused();
  useEffect(() => {
    if (reduced || paused) return;
    const t = setInterval(() => setI((n) => (n + 1) % JOBS.length), 2600);
    return () => clearInterval(t);
  }, [reduced, paused]);
  const job = JOBS[i];
  const tr = trackOf(job.category);
  return (
    <div className='relative mx-auto h-[360px] w-full max-w-[480px] md:h-[400px]' aria-hidden>
      {[2, 1].map((d) => {
        const next = JOBS[(i + d) % JOBS.length];
        return (
          <span key={d} className='absolute inset-x-0 top-0 flex h-[300px] items-end overflow-hidden rounded-[28px] border border-white/10 bg-[#15151f] p-7 transition-all duration-700' style={{ transform: `translateY(${d * 30}px) scale(${1 - d * 0.07})`, opacity: 1 - d * 0.3, zIndex: 3 - d }}>
            <span className='pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full opacity-25 blur-3xl' style={{ background: trackOf(next.category).color }} />
          </span>
        );
      })}
      <AnimatePresence mode='popLayout' initial={false}>
        <motion.div key={job.id} initial={{ y: -40, opacity: 0, rotateX: 25 }} animate={{ y: 0, opacity: 1, rotateX: 0 }} exit={{ y: 70, opacity: 0, scale: 0.9 }} transition={{ duration: 0.7, ease: EASE }} className='absolute inset-x-0 top-0 z-10 flex h-[300px] flex-col overflow-hidden rounded-[28px] border border-white/15 bg-[#14141f] p-7 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]' style={{ transformPerspective: 900 }}>
          <span className='pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left' style={{ background: tr.color, animation: reduced ? 'none' : 'cr-bar 2.6s linear' }} />
          <span className='pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-40 blur-3xl' style={{ background: tr.color }} />
          <div className='relative flex items-center justify-between'>
            <span className='flex items-center gap-2 rounded-full bg-[#4ade80]/15 px-3 py-1 text-[12px] font-medium text-[#4ade80]'><span className='h-1.5 w-1.5 animate-pulse rounded-full bg-[#4ade80]' />Hiring</span>
            <span className='text-[12px] tabular-nums text-white/55'>{String(i + 1).padStart(2, '0')} / {JOBS.length}</span>
          </div>
          <p className='relative mt-auto text-[13px] font-medium uppercase tracking-[0.2em]' style={{ color: tr.color }}>{tr.name}</p>
          <p className='relative mt-2 text-[clamp(22px,2.4vw,30px)] font-medium leading-[1.05] tracking-[-0.03em] text-white' style={HEADING}>{job.title}</p>
          <p className='relative mt-3 text-[14px] text-white/55'>{job.tag} · {job.experience}</p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** Picture for each track, animated when it scrolls into view. */
function TrackArt({ track, on }: { track: Track; on: boolean }) {
  const c = trackOf(track).color;
  if (track === 'growth') {
    return (
      <div className='flex h-full items-end gap-2.5 px-6 pb-6'>
        {[28, 42, 36, 58, 70, 92].map((h, i) => (
          <motion.span key={i} className='flex-1 origin-bottom rounded-t-lg' style={{ height: `${h}%`, background: i === 5 ? c : 'rgba(255,255,255,0.12)' }} initial={{ scaleY: 0 }} animate={{ scaleY: on ? 1 : 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.1 + i * 0.08 }} />
        ))}
      </div>
    );
  }
  if (track === 'product') {
    return (
      <div className='flex h-full flex-col justify-center gap-3 px-6 font-mono text-[12px]'>
        {[['const', 'agent', '= build()'], ['await', 'agent', '.ship()'], ['//', 'p95', '120ms'], ['deploy', '✓', 'live']].map((l, i) => (
          <motion.div key={i} className='flex gap-2 overflow-hidden whitespace-nowrap' initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: on ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)' }} transition={{ duration: 0.7, ease: 'linear', delay: 0.15 + i * 0.35 }}>
            <span style={{ color: c }}>{l[0]}</span><span className='text-white/85'>{l[1]}</span><span className='text-white/55'>{l[2]}</span>
          </motion.div>
        ))}
      </div>
    );
  }
  return (
    <div className='relative h-full'>
      {[{ x: '14%', y: '20%', r: -8, bg: '#22D3EE' }, { x: '34%', y: '14%', r: 4, bg: c }, { x: '54%', y: '24%', r: 12, bg: '#EC4899' }].map((f, i) => (
        <motion.span key={i} className='absolute h-[58%] w-[34%] rounded-2xl border border-white/20 shadow-xl' style={{ left: f.x, top: f.y, background: `linear-gradient(160deg, ${f.bg}, #111119 85%)` }} initial={{ rotate: 0, y: 30, opacity: 0 }} animate={on ? { rotate: f.r, y: 0, opacity: 1 } : { rotate: 0, y: 30, opacity: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.1 + i * 0.12 }} />
      ))}
    </div>
  );
}

function TrackTile({ track, active, count, onPick, index, reduced }: { track: (typeof TRACKS)[number]; active: boolean; count: number; onPick: () => void; index: number; reduced: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
  return (
    <motion.button ref={ref} type='button' onClick={onPick} disabled={count === 0} aria-pressed={active} {...rise(reduced, index * 0.08)} className={`group flex flex-col overflow-hidden rounded-[28px] border text-left transition-colors duration-500 disabled:cursor-default ${active ? 'border-white/40 bg-[#16161f]' : 'border-white/[0.08] bg-[#111119] enabled:hover:border-white/25'}`}>
      <div className='relative h-52 overflow-hidden border-b border-white/[0.06]' style={{ background: `radial-gradient(circle at 80% 0%, ${track.color}33, transparent 60%)` }}>
        <TrackArt track={track.key} on={seen || reduced} />
        {count > 0
          ? <span className='absolute right-4 top-4 rounded-full px-3 py-1 text-[12px] font-semibold text-[#07070B]' style={{ background: track.color }}>{count} open</span>
          : <span className='absolute right-4 top-4 rounded-full border border-white/20 bg-[#0C0C13]/70 px-3 py-1 text-[12px] font-medium text-white/70 backdrop-blur'>Opening soon</span>}
      </div>
      <div className='flex flex-1 flex-col p-6'>
        <p className='text-[clamp(1.3rem,1.8vw,1.6rem)] font-medium tracking-[-0.03em] text-white' style={HEADING}>{track.name}</p>
        <p className='mt-3 text-[14px] leading-relaxed text-white/55'>{track.blurb}</p>
        {count > 0
          ? <span className='mt-auto inline-flex pt-5 items-center gap-2 text-[14px] font-medium text-white/75 transition-colors group-hover:text-white'>{active ? 'Showing these roles' : 'See roles'} <span className='transition-transform duration-500 group-hover:translate-y-0.5'>↓</span></span>
          : <span className='mt-auto pt-5 text-[14px] text-white/55'>No open roles right now.</span>}
      </div>
    </motion.button>
  );
}

/** One role as an expandable row. */
function JobRow({ job, open, onToggle, index, reduced }: { job: Job; open: boolean; onToggle: () => void; index: number; reduced: boolean }) {
  const tr = trackOf(job.category);
  return (
    <motion.li initial={{ opacity: 0, y: reduced ? 0 : 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE, delay: index * 0.05 }} className='border-b border-white/[0.08]'>
      <button type='button' onClick={onToggle} aria-expanded={open} className='group grid w-full grid-cols-[1fr_auto] items-center gap-4 py-6 text-left md:grid-cols-[minmax(0,1fr)_200px_120px_180px_auto] md:gap-6'>
        <span className='text-[clamp(1.15rem,1.8vw,1.6rem)] font-medium tracking-[-0.03em] text-white transition-transform duration-500 group-hover:translate-x-2' style={HEADING}>{job.title}</span>
        <span className='hidden items-center gap-2 text-[14px] text-white/60 md:flex'><span className='h-2 w-2 rounded-full' style={{ background: tr.color }} />{tr.name}</span>
        <span className='hidden text-[14px] text-white/60 md:block'>{job.tag}</span>
        <span className='hidden text-[14px] text-white/60 md:block'>{job.experience}</span>
        <span className={`grid h-10 w-10 place-items-center rounded-full border text-[20px] leading-none transition-all duration-500 ${open ? 'rotate-45 border-white bg-white text-[#07070B]' : 'border-white/15 text-white/70 group-hover:border-white/40'}`}>+</span>
        <span className='col-span-2 -mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-white/50 md:hidden'><span style={{ color: tr.color }}>{tr.name}</span><span>{job.tag}</span><span>{job.experience}</span></span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.5, ease: EASE }} className='overflow-hidden'>
            <div className='flex flex-col items-start gap-6 pb-8 md:flex-row md:items-end md:justify-between'>
              <p className='max-w-[60ch] text-[16px] leading-relaxed text-white/65'>{job.description}</p>
              <a href={job.linkedinUrl} target='_blank' rel='noopener noreferrer' className='group/apply inline-flex h-12 shrink-0 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
                Apply on LinkedIn
                <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover/apply:rotate-45'>↗</span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export default function CareersView() {
  const reduced = useReducedMotion() ?? false;
  const [filter, setFilter] = useState<Track | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const board = useRef<HTMLElement>(null);
  const jobs = filter ? JOBS.filter((j) => j.category === filter) : JOBS;

  const pick = (k: Track | null, scroll = false) => {
    setFilter((f) => (f === k ? null : k));
    setOpen(null);
    if (scroll) board.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <main className='xlu relative -mt-20 overflow-x-clip' style={{ background: INK }}>
      <style>{CSS}</style>
      {/* Hero: the line, the numbers, and every open role cycling past */}
      <section className='xlu-container grid items-center gap-12 pt-32 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]'>
        <div>
          <Eyebrow>Careers</Eyebrow>
          <RevealTitle instant lines={['Build the', 'Machine.']} reduced={reduced} className='mt-5 text-[clamp(2.8rem,7vw,6.5rem)]' />
          <p className='xlu-rise-in mt-6 max-w-[40ch] text-[17px] leading-relaxed text-white/60' style={{ ...HEADING, animationDelay: '0.25s' }}>We don&apos;t hire employees. We hire engineers of growth. Join the team redefining how businesses scale.</p>
          <div className='xlu-rise-in mt-8 flex flex-wrap items-center gap-6' style={{ animationDelay: '0.35s' }}>
            <button type='button' onClick={() => board.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })} className='group inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
              See {WORD[JOBS.length] ?? JOBS.length} open role{JOBS.length === 1 ? '' : 's'}
              <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:translate-y-0.5'>↓</span>
            </button>
            <span className='text-[14px] text-white/55'>Coimbatore HQ · Hybrid &amp; Remote</span>
          </div>
        </div>
        <motion.div initial={{ opacity: 0, y: reduced ? 0 : 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: EASE, delay: 0.2 }}>
          <RoleStack reduced={reduced} />
        </motion.div>
      </section>

      {/* Three tracks as pictures; picking one filters the board */}
      <section className='xlu-container' style={{ paddingTop: S }}>
        <RevealTitle lines={['Pick your track.']} reduced={reduced} className='text-[clamp(2.2rem,4.2vw,3.75rem)]' />
        <div className='mt-10 grid gap-4 md:grid-cols-3'>
          {TRACKS.map((t, i) => (
            <TrackTile key={t.key} track={t} index={i} reduced={reduced} active={filter === t.key} count={JOBS.filter((j) => j.category === t.key).length} onPick={() => pick(t.key, true)} />
          ))}
        </div>
      </section>

      {/* The board */}
      <section ref={board} className='xlu-container scroll-mt-24' style={{ paddingTop: S }}>
        <div className='flex flex-wrap items-end justify-between gap-6'>
          <RevealTitle lines={['Open roles.']} reduced={reduced} className='text-[clamp(2.2rem,4.2vw,3.75rem)]' />
          <div role='tablist' aria-label='Filter by track' className='flex max-w-full gap-1 overflow-x-auto rounded-full border border-white/10 bg-[#111119] p-1'>
            {[null, ...TRACKS.filter((t) => JOBS.some((j) => j.category === t.key)).map((t) => t.key)].map((k) => (
              <button key={k ?? 'all'} role='tab' aria-selected={filter === k} onClick={() => { setFilter(k); setOpen(null); }} className={`h-10 shrink-0 rounded-full px-4 text-[14px] font-medium transition-colors duration-300 ${filter === k ? 'bg-white text-[#07070B]' : 'text-white/60 hover:text-white'}`}>
                {k ? trackOf(k).name : 'All'}
              </button>
            ))}
          </div>
        </div>
        <div className='mt-10 hidden grid-cols-[minmax(0,1fr)_200px_120px_180px_40px] gap-6 border-b border-white/[0.08] pb-3 text-[12px] uppercase tracking-[0.2em] text-white/55 md:grid'>
          <span>Role</span><span>Track</span><span>Mode</span><span>Experience</span><span />
        </div>
        <ul key={filter ?? 'all'} className='max-md:mt-6 max-md:border-t max-md:border-white/[0.08]'>
          {jobs.map((j, i) => <JobRow key={j.id} job={j} index={i} reduced={reduced} open={open === j.id} onToggle={() => setOpen((o) => (o === j.id ? null : j.id))} />)}
        </ul>
      </section>

      {/* What we value, on violet */}
      <section style={{ marginTop: S, background: VIOLET, color: INK }}>
        <div className='xlu-container' style={{ paddingTop: S, paddingBottom: S }}>
          <RevealTitle lines={['What we value.']} reduced={reduced} accent={{ color: INK }} className='text-[clamp(2.2rem,4.2vw,3.75rem)] text-[#0C0C13]' />
          <div className='mt-10 border-b border-black/20'>
            {VALUES.map((v, i) => (
              <motion.div key={v.title} initial={{ opacity: 0, x: reduced ? 0 : -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 0.9, ease: EASE, delay: i * 0.1 }} className='group grid items-center gap-4 border-t border-black/20 py-7 md:grid-cols-[80px_minmax(0,1fr)_minmax(0,0.8fr)_56px] md:gap-8'>
                <span className='text-[15px] font-medium opacity-80' style={HEADING}>0{i + 1}</span>
                <p className='text-[clamp(2rem,4.4vw,4rem)] font-medium leading-none tracking-[-0.045em] transition-transform duration-500 group-hover:translate-x-3' style={HEADING}>{v.title}</p>
                <p className='text-[16px] opacity-75'>{v.desc}</p>
                <motion.span initial={{ scale: reduced ? 1 : 0.4, rotate: reduced ? 0 : -30 }} whileInView={{ scale: 1, rotate: 0 }} viewport={{ once: true, amount: 0.6 }} transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.3 + i * 0.12 }} className='hidden h-14 w-14 place-items-center rounded-2xl bg-[#0C0C13] text-white md:grid'>
                  <svg width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d={v.icon} /></svg>
                </motion.span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Open application */}
      <section className='xlu-container' style={{ paddingTop: S, paddingBottom: S }}>
        <motion.div {...rise(reduced)} className='relative flex flex-col items-start justify-between gap-8 overflow-hidden rounded-[32px] border border-white/[0.08] bg-[#111119] p-8 md:flex-row md:items-end md:p-12'>
          <span aria-hidden className='pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-30 blur-3xl' style={{ background: GRADIENT }} />
          <div className='relative'>
            <h2 className='text-[clamp(2.2rem,4.6vw,4rem)] font-medium leading-[0.98] tracking-[-0.045em] text-white' style={HEADING}>Don&apos;t see<br />your role?</h2>
            <p className='mt-4 max-w-[38ch] text-[15px] text-white/55'>Send us your work and tell us what you&apos;d build here.</p>
          </div>
          <a href='mailto:hello@xlevelsup.com?subject=Open%20application' className='group relative inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
            hello@xlevelsup.com
            <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
          </a>
        </motion.div>
      </section>
    </main>
  );
}
