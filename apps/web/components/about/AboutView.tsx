'use client';

// /about: picture-led company page. Real client work scrolling in the hero, the mission lighting up on violet, an output bento, a pinned "how we work" story, a before/after "why us" slider, the live team roster, and a closing CTA. Motion is transform/opacity only.
import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { m as motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { EASE, Eyebrow, GRADIENT, HEADING, rise } from '@/components/sections/landing';
import RevealTitle from '@/components/sections/RevealTitle';
import { SLIDES } from '@/components/sections/solutionsShowcase.data';
import { HowWeWork, OutputBento, WhyUs } from './AboutSections';

const VIOLET = '#A78BFA';
const INK = '#0C0C13';

const CSS = `
@keyframes ab-up { from { transform: translate3d(0,0,0); } to { transform: translate3d(0,-50%,0); } }
@keyframes ab-down { from { transform: translate3d(0,-50%,0); } to { transform: translate3d(0,0,0); } }
@keyframes ab-left { from { transform: translate3d(0,0,0); } to { transform: translate3d(-50%,0,0); } }
.ab-up { animation: ab-up 48s linear infinite; }
.ab-down { animation: ab-down 56s linear infinite; }
.ab-left { animation: ab-left 60s linear infinite; }
@media (prefers-reduced-motion: reduce) { .ab-up, .ab-down, .ab-left { animation: none; } }
`;

const MISSION = 'We build the brand, the website, the automation and the marketing, so your business reaches X times more.';

type Person = { name: string; role: string };

/** One word of the mission; lights up as the paragraph scrolls past. */
function Word({ word, i, n, p }: { word: string; i: number; n: number; p: MotionValue<number> }) {
  // Unlit words start at 0.6, not lower: ink at 60% on the violet still passes the 3:1 contrast needed for large text.
  const opacity = useTransform(p, [i / n, (i + 1) / n], [0.6, 1]);
  return <motion.span className='inline-block whitespace-pre' style={{ opacity }}>{word} </motion.span>;
}

/** A column of client screenshots drifting up or down forever. */
function ShotColumn({ shots, dir, className = '' }: { shots: typeof SLIDES; dir: 'up' | 'down'; className?: string }) {
  const list = [...shots, ...shots];
  return (
    <div className={`overflow-hidden ${className}`}>
      <div className={`${dir === 'up' ? 'ab-up' : 'ab-down'} flex flex-col gap-4`}>
        {list.map((s, i) => (
          <div key={`${s.client}-${i}`} className='relative aspect-[4/5] overflow-hidden rounded-[18px] border border-white/10 bg-[#111119]' aria-hidden={i >= shots.length}>
            <Image src={s.image} alt={i < shots.length ? `${s.client} website by XLEVELSUP` : ''} fill sizes='(min-width: 1024px) 16vw, 30vw' className='object-cover object-top' />
            <span className='absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-10 text-[12px] font-medium text-white'>{s.client}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AboutView({ people }: { people: Person[] }) {
  const reduced = useReducedMotion() ?? false;
  const mission = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress: read } = useScroll({ target: mission, offset: ['start 0.85', 'end 0.5'] });
  const words = MISSION.split(' ');
  const cols = [SLIDES.slice(0, 3), SLIDES.slice(3, 6), [...SLIDES.slice(6), SLIDES[0]]];

  return (
    <main className='xlu relative -mt-20 overflow-x-clip' style={{ background: INK }}>
      <style>{CSS}</style>

      {/* Hero: short title, real work drifting beside it */}
      <section className='relative'>
        <div className='xlu-container grid min-h-[100svh] items-center gap-10 pb-[clamp(4rem,10vh,7rem)] pt-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12 lg:pb-0'>
          <div>
            <Eyebrow>About XLEVELSUP</Eyebrow>
            <RevealTitle instant lines={['We level up', 'businesses.']} reduced={reduced} className='mt-5 text-[clamp(2.8rem,6vw,5.5rem)]' />
            <p className='xlu-rise-in mt-6 max-w-[34ch] text-[17px] leading-relaxed text-white/60' style={{ ...HEADING, animationDelay: '0.25s' }}>Design, engineering and marketing under one roof, in Coimbatore.</p>
            <div className='xlu-rise-in mt-8 flex flex-wrap items-center gap-6' style={{ animationDelay: '0.35s' }}>
              <Link href='/contact' className='group inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
                Work with us
                <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
              </Link>
              <Link href='/work' className='text-[15px] text-white/75 underline decoration-white/30 underline-offset-[6px] hover:text-white'>See our work</Link>
            </div>
          </div>
          <motion.div initial={{ opacity: 0, y: reduced ? 0 : 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, ease: EASE, delay: 0.2 }} className='grid h-[min(78svh,720px)] grid-cols-3 gap-4 max-lg:h-[420px]' style={{ maskImage: 'linear-gradient(180deg, transparent, black 12%, black 88%, transparent)', WebkitMaskImage: 'linear-gradient(180deg, transparent, black 12%, black 88%, transparent)' }}>
            <ShotColumn shots={cols[0]} dir='up' />
            <ShotColumn shots={cols[1]} dir='down' className='-mt-16' />
            <ShotColumn shots={cols[2]} dir='up' />
          </motion.div>
        </div>
      </section>

      {/* Mission on violet, lighting up word by word */}
      <section style={{ background: VIOLET, color: INK }}>
        <div className='xlu-container py-[clamp(4rem,10vh,7rem)]'>
          <p className='mb-6 text-[11px] font-medium uppercase tracking-[0.3em] opacity-80'>Our mission</p>
          <p ref={mission} className='max-w-[24ch] text-[clamp(2rem,4.6vw,4.25rem)] font-medium leading-[1.04] tracking-[-0.04em]' style={HEADING}>
            {reduced ? MISSION : words.map((w, i) => <Word key={i} word={w} i={i} n={words.length} p={read} />)}
          </p>
        </div>
      </section>

      <OutputBento people={people} reduced={reduced} />
      <HowWeWork reduced={reduced} />
      <WhyUs reduced={reduced} />

      {/* The people: live roster rolling past */}
      {people.length > 0 && (
        <section className='pt-[clamp(4rem,10vh,7rem)]'>
          <div className='xlu-container flex flex-wrap items-end justify-between gap-4'>
            <RevealTitle lines={['The people behind it.']} reduced={reduced} className='text-[clamp(2.2rem,4.2vw,3.75rem)]' />
            <Link href='/team' className='group inline-flex items-center gap-2 text-[15px] text-white/75 hover:text-white'>Meet the team <span className='transition-transform duration-500 group-hover:translate-x-1'>→</span></Link>
          </div>
          <div className='mt-10 overflow-hidden' style={{ maskImage: 'linear-gradient(90deg, transparent, black 8%, black 92%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, black 8%, black 92%, transparent)' }}>
            <div className='ab-left flex w-max gap-3'>
              {[...people, ...people].map((p, i) => (
                <div key={`${p.name}-${i}`} aria-hidden={i >= people.length} className='flex shrink-0 items-center gap-3 rounded-full border border-white/10 bg-[#111119] py-2 pl-2 pr-5'>
                  <span className='grid h-10 w-10 place-items-center rounded-full text-[13px] font-semibold text-[#07070B]' style={{ background: GRADIENT }}>
                    {p.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                  </span>
                  <span>
                    <span className='block whitespace-nowrap text-[14px] font-medium text-white'>{p.name}</span>
                    <span className='block whitespace-nowrap text-[12px] text-white/50'>{p.role}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Closing */}
      <section className='xlu-container py-[clamp(4rem,10vh,7rem)]'>
        <motion.div {...rise(reduced)} className='flex flex-col items-start justify-between gap-8 rounded-[32px] p-8 md:flex-row md:items-end md:p-12' style={{ background: VIOLET, color: INK }}>
          <h2 className='text-[clamp(2.2rem,4.6vw,4rem)] font-medium leading-[0.98] tracking-[-0.045em]' style={HEADING}>Let&apos;s build<br />what&apos;s next.</h2>
          <Link href='/contact' className='group inline-flex h-12 shrink-0 items-center gap-3 rounded-full bg-[#0C0C13] pl-6 pr-1.5 text-[15px] font-medium text-white transition-transform duration-300 hover:-translate-y-0.5'>
            Let’s Build Together
            <span className='grid h-9 w-9 place-items-center rounded-full bg-white text-[#0C0C13] transition-transform duration-500 group-hover:rotate-45'>↗</span>
          </Link>
        </motion.div>
      </section>
    </main>
  );
}
