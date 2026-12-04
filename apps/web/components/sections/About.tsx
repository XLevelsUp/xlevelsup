'use client';

// What we do: a bento grid of five tiles with almost no text. Each tile plays a live demo of its service on a loop (replays on hover); the name sits underneath and the whole tile links to the service.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { m as motion, useInView, useReducedMotion } from 'framer-motion';
import { STATIONS } from '@/components/hero/config';
import ServiceIcon from '@/components/hero/ServiceIcon';
import { POPUP_CSS, StationDemo } from '@/components/hero/StationPopups';
import { EASE, Eyebrow, GRADIENT, HEADING } from './landing';
import RevealTitle from './RevealTitle';

const HREF: Record<string, string> = {
  brand: '/solutions/brand',
  web: '/solutions/websites',
  ai: '/solutions/ai-automation',
  marketing: '/solutions/digital-marketing',
  growth: '/solutions/growth-systems',
};

// Bento spans on a 6-column desktop grid: two wide tiles on top, three below.
const SPAN = ['lg:col-span-3', 'lg:col-span-3', 'lg:col-span-2', 'lg:col-span-2', 'lg:col-span-2'];
const LOOP_MS = 5200; // how often each demo replays while on screen

function Tile({ s, i, reduced }: { s: (typeof STATIONS)[number]; i: number; reduced: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const inView = useInView(ref, { amount: 0.5 });
  const [run, setRun] = useState(0); // bump to remount (replay) the demo

  // Replay when it comes into view (staggered so tiles don't restart together). Desktop keeps looping; phones play once per visit to save battery and keep scrolling smooth.
  useEffect(() => {
    if (!inView || reduced) return;
    const start = setTimeout(() => setRun((r) => r + 1), i * 350);
    if (!window.matchMedia('(hover: hover) and (min-width: 1024px)').matches) return () => clearTimeout(start);
    const loop = setInterval(() => setRun((r) => r + 1), LOOP_MS);
    return () => {
      clearTimeout(start);
      clearInterval(loop);
    };
  }, [inView, reduced, i]);

  return (
    <motion.div className={SPAN[i]} initial={{ opacity: 0, y: reduced ? 0 : 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.9, ease: EASE, delay: i * 0.08 }}>
      <Link ref={ref} href={HREF[s.id]} onMouseEnter={() => setRun((r) => r + 1)} className='group relative flex h-[340px] flex-col overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#111119] p-5 transition-all duration-500 hover:-translate-y-1 hover:border-white/20 md:h-[360px] md:p-6'>
        {/* Glow that brightens on hover */}
        <span aria-hidden className='pointer-events-none absolute left-1/2 top-[42%] h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30 transition-opacity duration-500 group-hover:opacity-70' style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.8), rgba(34,211,238,0.35) 60%, transparent 75%)' }} />

        {/* The live demo */}
        <div className='relative flex flex-1 items-center justify-center'>
          <div className='w-[232px] rounded-2xl border border-white/10 bg-[#0b0b12]/85 p-3.5 shadow-[0_20px_50px_-25px_rgba(0,0,0,0.9)] backdrop-blur-md transition-transform duration-500 group-hover:scale-[1.04]'>
            <StationDemo key={run} id={s.id} />
          </div>
        </div>

        {/* Name + arrow */}
        <div className='relative mt-4 flex items-center justify-between gap-4'>
          <span className='flex items-center gap-3'>
            <span className='grid h-10 w-10 place-items-center rounded-xl text-[#07070B]' style={{ background: GRADIENT }}>
              <ServiceIcon id={s.id} size={18} />
            </span>
            <span className='text-[clamp(1.3rem,1.8vw,1.7rem)] font-medium tracking-[-0.03em] text-white' style={HEADING}>{s.title}</span>
          </span>
          <span aria-hidden className='grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 text-white/70 transition-all duration-500 group-hover:rotate-45 group-hover:border-white group-hover:bg-white group-hover:text-[#07070B]'>↗</span>
        </div>
      </Link>
    </motion.div>
  );
}

export default function About() {
  const reduced = useReducedMotion() ?? false;
  return (
    <section className='xlu relative pb-[clamp(1.5rem,4vh,2.5rem)] pt-[clamp(2.5rem,6vh,4.5rem)]' style={{ background: 'transparent' }} id='about'>
      <style>{POPUP_CSS}</style>
      <div className='xlu-container'>
        <Eyebrow>What we do</Eyebrow>
        <RevealTitle lines={['Everything You Need to Move Forward.', '']} reduced={reduced} className='mt-5 text-[clamp(2.1rem,4.2vw,3.75rem)]' />
        <div className='mt-[clamp(2.5rem,6vh,4rem)] grid gap-4 sm:grid-cols-2 lg:grid-cols-6'>
          {STATIONS.map((s, i) => <Tile key={s.id} s={s} i={i} reduced={reduced} />)}
        </div>
      </div>
    </section>
  );
}
