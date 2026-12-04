'use client';

// Service page template (/solutions/<slug>): a pinned "watch it happen" story you scroll through, a results ticker, the work on every screen, stacked client builds and a closing CTA. Motion is transform/opacity only.
import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { m as motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Eyebrow, GRADIENT, GRADIENT_TEXT, HEADING, rise } from '@/components/sections/landing';
import RevealTitle from '@/components/sections/RevealTitle';
import { SLIDES } from '@/components/sections/solutionsShowcase.data';
import { AiFlow, ART_CSS, Devices, SaasShowcase, SaraSpotlight, ServiceStory } from './ServiceArt';
import { BrandGallery, LogoWall, PosterStrip } from './BrandArt';
const VIOLET = '#A78BFA';
const INK = '#0C0C13';

/** Full-width violet band (as on the homepage): it grows from an inset rounded card to edge-to-edge as it scrolls in. Content inside uses dark ink. */
function VioletBand({ children, reduced, className = '', compact = false }: { children: React.ReactNode; reduced: boolean; className?: string; compact?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.2'] });
  const inset = useTransform(scrollYProgress, [0, 1], reduced ? ['0px', '0px'] : ['clamp(12px, 3vw, 40px)', '0px']);
  const radius = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [40, 0]);
  return (
    <section ref={ref} className={className}>
      <motion.div style={{ marginInline: inset }}>
        <motion.div className='overflow-hidden' style={{ borderRadius: radius, background: VIOLET, color: INK }}>
          <div className={`xlu-container ${compact ? 'py-[clamp(2.5rem,6vh,4rem)]' : 'py-[clamp(4rem,10vh,7rem)]'}`}>{children}</div>
        </motion.div>
      </motion.div>
    </section>
  );
}
import type { ServiceData } from './services.data';

function Arrow() {
  return <svg width='14' height='14' viewBox='0 0 14 14' fill='none' aria-hidden='true'><path d='M3 11L11 3M11 3H5M11 3V9' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round' /></svg>;
}

function Cta({ dark = false }: { dark?: boolean }) {
  return (
    <Link href='/contact' className={`group inline-flex h-12 shrink-0 items-center gap-3 rounded-full pl-6 pr-1.5 text-[15px] font-medium transition-transform duration-300 hover:-translate-y-0.5 ${dark ? 'bg-[#0C0C13] text-white' : 'bg-white text-[#07070B]'}`}>
      Let’s Build Together
      <span className={`grid h-9 w-9 place-items-center rounded-full transition-transform duration-500 group-hover:rotate-45 ${dark ? 'bg-white text-[#0C0C13]' : 'bg-[#07070B] text-white'}`}><Arrow /></span>
    </Link>
  );
}

/** Pinned intro: title + stage tracker on the left, the service "happening" on the right as you scroll. */
function Story({ data, reduced }: { data: ServiceData; reduced: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [stage, setStage] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', (v) => setStage(Math.min(3, Math.floor(v * 4))));
  const hint = useTransform(scrollYProgress, [0, 0.06], [1, 0]);
  const fill = useTransform(scrollYProgress, [0, 1], [0.02, 1]);

  return (
    <section ref={ref} className='relative h-[300svh]'>
      <div className='sticky top-0 flex h-[100svh] items-center overflow-hidden pb-4 pt-24'>
        {/* Soft dot grid, like a design canvas */}
        <span aria-hidden className='pointer-events-none absolute inset-0 opacity-[0.35]' style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)', backgroundSize: '28px 28px', maskImage: 'radial-gradient(ellipse 70% 70% at 65% 50%, black, transparent)', WebkitMaskImage: 'radial-gradient(ellipse 70% 70% at 65% 50%, black, transparent)' }} />
        <div className='xlu-container grid w-full items-center gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12'>
          <div>
            <Eyebrow>{data.eyebrow}</Eyebrow>
            <RevealTitle instant lines={data.title} reduced={reduced} className='mt-3 text-[clamp(2rem,min(4vw,7.5vh),4rem)]' />
            {data.description && <p className='mt-[2vh] max-w-[46ch] text-[15px] leading-relaxed text-white/60 lg:text-[clamp(15px,2vh,17px)]'>{data.description}</p>}
            <div className='mt-[3.5vh] hidden lg:block'><Cta /></div>

            {/* Stage tracker (sizes follow screen height so it always fits under the navbar) */}
            <ol className='mt-6 flex gap-2 lg:mt-[4vh] lg:block'>
              {data.stages.map((s, i) => (
                <li key={s.title} className={`flex-1 rounded-xl transition-all duration-500 lg:flex lg:items-baseline lg:gap-4 lg:px-0 lg:py-[0.9vh] ${i === stage ? 'opacity-100' : 'opacity-35'}`}>
                  <span className={`block text-center text-[12px] tabular-nums lg:w-6 lg:text-left ${i === stage ? 'text-[#22D3EE]' : 'text-white/50'}`}>{String(i + 1).padStart(2, '0')}</span>
                  <span className='block text-center lg:text-left'>
                    <span className='block text-[14px] font-medium text-white lg:text-[clamp(17px,2.5vh,22px)] lg:tracking-[-0.02em]' style={HEADING}>{s.title}</span>
                    <span className={`hidden text-[14px] text-white/55 transition-all duration-500 lg:block ${i === stage ? 'max-h-6' : 'max-h-0 overflow-hidden'}`}>{s.line}</span>
                  </span>
                </li>
              ))}
            </ol>
            <span className='relative mt-4 block h-[2px] overflow-hidden rounded-full bg-white/10 lg:max-w-[18rem]'>
              <motion.span className='absolute inset-0 origin-left' style={{ scaleX: fill, background: GRADIENT }} />
            </span>
          </div>

          <ServiceStory id={data.id} p={scrollYProgress} stage={stage} />
        </div>

        <motion.p style={{ opacity: hint }} className='pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 text-[12px] uppercase tracking-[0.3em] text-white/55'>
          {data.sub} ↓
        </motion.p>
      </div>
    </section>
  );
}

/** Results moving across the screen in big type. */
function Ticker({ stats }: { stats: ServiceData['stats'] }) {
  const items = [...stats, ...stats];
  return (
    <section aria-label='Results' className='overflow-hidden border-y border-white/[0.08] py-4 text-white' style={{ maskImage: 'linear-gradient(90deg, transparent, black 8%, black 92%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, black 8%, black 92%, transparent)' }}>
      <div className='svc-ticker flex w-max items-center'>
        {[0, 1].map((copy) => (
          <div key={copy} className='flex items-center' aria-hidden={copy === 1}>
            {items.map((s, i) => (
              <span key={`${copy}-${i}`} className='flex items-center'>
                <span className='flex items-baseline gap-2.5 px-6 md:px-9'>
                  <span className='text-[clamp(1.6rem,2.6vw,2.4rem)] font-medium leading-none tracking-[-0.04em]' style={{ ...HEADING, ...GRADIENT_TEXT }}>{s.value}</span>
                  <span className='whitespace-nowrap text-[14px] text-white/55'>{s.label}</span>
                </span>
                <span className='h-2 w-2 rotate-45 rounded-[2px]' style={{ background: GRADIENT }} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Client builds as big cards that stack over each other while scrolling. */
function StackedWork({ data, reduced }: { data: ServiceData; reduced: boolean }) {
  const work = data.work.map((name) => SLIDES.find((s) => s.client === name)).filter((s) => s !== undefined);
  if (work.length === 0) return null;
  return (
    <section id='work' className='xlu-container scroll-mt-24 pt-[clamp(4rem,10vh,7rem)]'>
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <RevealTitle lines={['From Concepts to Clicks.']} reduced={reduced} className='text-[clamp(2.2rem,4.4vw,3.75rem)]' />
        <Link href='/work' className='group inline-flex items-center gap-2 text-[15px] text-white/75 hover:text-white'>All projects <span className='transition-transform duration-500 group-hover:translate-x-1'>→</span></Link>
      </div>
      <div className='mt-8'>
        {work.map((w, i) => (
          <div key={w.client} className='sticky mb-[8vh] last:mb-0' style={{ top: `calc(6rem + ${i * 14}px)` }}>
            <a href={w.url} target='_blank' rel='noopener noreferrer' className='group relative block h-[min(70svh,640px)] overflow-hidden rounded-[28px] border border-white/10 bg-[#111119] shadow-[0_-30px_80px_-30px_rgba(0,0,0,0.9)]'>
              <Image src={w.image} alt={`${w.client} website built by XLEVELSUP`} fill sizes='(min-width: 1280px) 1200px, 100vw' className='object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]' />
              <span aria-hidden className='absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/90 via-black/40 to-transparent' />
              <div className='absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6 md:p-10'>
                <span>
                  <span className='block text-[12px] uppercase tracking-[0.25em] text-white/60'>{w.solution}</span>
                  <span className='mt-1 block text-[clamp(1.8rem,3.6vw,3.25rem)] font-medium leading-none tracking-[-0.04em] text-white' style={HEADING}>{w.client}</span>
                </span>
                <span className='flex items-center gap-4'>
                  <span className='text-right'>
                    <span className='block text-[clamp(1.6rem,2.6vw,2.4rem)] font-medium leading-none' style={{ ...HEADING, ...GRADIENT_TEXT }}>{w.result}</span>
                    <span className='block text-[12px] text-white/60'>{w.resultLabel}</span>
                  </span>
                  <span className='grid h-12 w-12 place-items-center rounded-full bg-white text-[#07070B] transition-transform duration-500 group-hover:rotate-45'><Arrow /></span>
                </span>
              </div>
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function ServicePage({ data }: { data: ServiceData }) {
  const reduced = useReducedMotion() ?? false;
  return (
    <main className='xlu relative -mt-20' style={{ background: '#0C0C13' }}>
      <style>{ART_CSS}</style>
      <Story data={data} reduced={reduced} />
      <Ticker stats={data.stats} />

      {data.devices && (
        <VioletBand reduced={reduced} compact className='pt-[clamp(4rem,10vh,7rem)]'>
          <div className='grid items-center gap-8 lg:grid-cols-[minmax(0,0.65fr)_minmax(0,1.35fr)] lg:gap-10'>
            <div>
              <RevealTitle lines={['Every Screen.', 'One Seamless Experience.']} reduced={reduced} className='text-[#0C0C13] text-[clamp(2rem,3.2vw,2.75rem)]' accent={{ color: '#ffffff' }} />
              <motion.p {...rise(reduced, 0.2)} className='mt-4 text-[15px] font-medium opacity-80'>{data.devices.domain} · desktop, tablet, phone</motion.p>
            </div>
            <Devices {...data.devices} />
          </div>
        </VioletBand>
      )}

      {data.id === 'websites' && <SaasShowcase reduced={reduced} />}

      {data.id === 'ai-automation' && (
        <>
          <VioletBand reduced={reduced} compact className='pt-[clamp(4rem,10vh,7rem)]'><SaraSpotlight reduced={reduced} /></VioletBand>
          <AiFlow reduced={reduced} />
        </>
      )}

      {data.id === 'brand' && (
        <>
          <VioletBand reduced={reduced} compact className='pt-[clamp(4rem,10vh,7rem)]'><LogoWall reduced={reduced} /></VioletBand>
          <BrandGallery reduced={reduced} />
          <PosterStrip reduced={reduced} />
        </>
      )}

      <StackedWork data={data} reduced={reduced} />

      <section className='xlu-container py-[clamp(4rem,10vh,7rem)]'>
        <motion.div {...rise(reduced)} className='flex flex-col items-start justify-between gap-8 rounded-[32px] p-8 md:flex-row md:items-end md:p-12' style={{ background: '#A78BFA', color: '#0C0C13' }}>
          <h2 className='text-[clamp(2.2rem,4.6vw,4rem)] font-medium leading-[0.98] tracking-[-0.045em]' style={HEADING}>{data.cta[0]}<br />{data.cta[1]}</h2>
          <Cta dark />
        </motion.div>
      </section>
    </main>
  );
}
