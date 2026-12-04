'use client';

// Pictures for the brand page: the pinned story (Pratyagra's identity coming together), the logo wall, the applications gallery and the office posters. All real files from /public/brand. Motion is transform/opacity only.
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, m as motion, useTransform, type MotionValue } from 'framer-motion';
import { EASE } from '@/components/sections/landing';
import RevealTitle from '@/components/sections/RevealTitle';

const B = '/brand';
const SWATCH = ['#4E0F6E', '#F3E8DA', '#C9A24A', '#E0251B'];

/* -- Pinned story: mood → mark → system → applied, using Pratyagra Silks -- */

function Layer({ o, s, children, className = '' }: { o: MotionValue<number>; s?: MotionValue<number>; children: React.ReactNode; className?: string }) {
  return <motion.div style={{ opacity: o, scale: s }} className={`absolute inset-0 ${className}`}>{children}</motion.div>;
}

export function BrandStory({ p, stage }: { p: MotionValue<number>; stage: number }) {
  const mood = useTransform(p, [0, 0.2, 0.26], [1, 1, 0]);
  const mark = useTransform(p, [0.22, 0.3, 0.46, 0.52], [0, 1, 1, 0]);
  const markScale = useTransform(p, [0.22, 0.34], [0.7, 1]);
  const ring = useTransform(p, [0.26, 0.42], [0, 1]);
  const system = useTransform(p, [0.48, 0.56, 0.72, 0.78], [0, 1, 1, 0]);
  const cardY = useTransform(p, [0.5, 0.62], [60, 0]);
  const applied = useTransform(p, [0.74, 0.82], [0, 1]);
  const bigX = useTransform(p, [0.74, 0.9], [0, -30]);
  const smallX = useTransform(p, [0.74, 0.9], [0, 30]);
  const label = ['Moodboard', 'The mark', 'Identity system', 'Applied'][stage];

  return (
    <div className='relative mx-auto w-full max-w-[640px]'>
      <div className='relative aspect-[4/3] overflow-hidden rounded-[24px] border border-white/10 bg-[#F6EFE6] shadow-[0_50px_120px_-40px_rgba(168,85,247,0.45)]'>
        <span className='absolute left-4 top-4 z-10 rounded-full bg-[#0C0C13] px-3 py-1 text-[12px] font-medium text-white'>{label}</span>
        <span className='absolute right-4 top-4 z-10 text-[12px] font-medium text-[#4E0F6E]/70'>Pratyagra Silks</span>

        {/* Mood: colour and words */}
        <Layer o={mood} className='grid grid-cols-2 gap-3 p-[12%_8%_8%]'>
          {SWATCH.map((c, i) => (
            <span key={c} className='flex items-end rounded-2xl p-3 text-[12px] font-medium' style={{ background: c, color: i === 1 ? '#4E0F6E' : '#fff', border: i === 1 ? '1px solid rgba(78,15,110,0.15)' : undefined }}>
              {['Heritage', 'Silk', 'Zari', 'Celebration'][i]}
            </span>
          ))}
        </Layer>

        {/* Mark: the logo on its construction circles */}
        <Layer o={mark} s={markScale} className='grid place-items-center'>
          <motion.svg style={{ opacity: ring }} viewBox='0 0 200 200' className='absolute h-[78%] w-[78%]' aria-hidden='true'>
            {[90, 70, 50].map((r) => <circle key={r} cx='100' cy='100' r={r} fill='none' stroke='#4E0F6E' strokeOpacity='0.18' strokeDasharray='3 4' />)}
            <line x1='0' y1='100' x2='200' y2='100' stroke='#4E0F6E' strokeOpacity='0.12' />
            <line x1='100' y1='0' x2='100' y2='200' stroke='#4E0F6E' strokeOpacity='0.12' />
          </motion.svg>
          <span className='relative h-[62%] w-[62%]'><Image src={`${B}/pratyagra-silks/logo.webp`} alt='Pratyagra Silks logo by XLEVELSUP' fill sizes='400px' className='object-contain' /></span>
        </Layer>

        {/* System: logo, type, palette, then the visiting card rises in */}
        <Layer o={system} className='p-[14%_7%_7%]'>
          <div className='grid h-[46%] grid-cols-3 gap-3'>
            <span className='relative rounded-2xl bg-white'><Image src={`${B}/pratyagra-silks/logo.webp`} alt='' fill sizes='160px' className='object-contain p-2' /></span>
            <span className='flex flex-col justify-between rounded-2xl bg-white p-3 text-[#4E0F6E]'>
              <span className='font-serif text-[clamp(28px,5vw,46px)] leading-none'>Aa</span>
              <span className='text-[11px] opacity-80'>Display serif</span>
            </span>
            <span className='grid grid-cols-2 gap-1.5 rounded-2xl bg-white p-2'>
              {SWATCH.map((c) => <span key={c} className='rounded-lg' style={{ background: c, border: c === '#F3E8DA' ? '1px solid rgba(78,15,110,0.15)' : undefined }} />)}
            </span>
          </div>
          <motion.div style={{ y: cardY }} className='relative mt-3 h-[48%] overflow-hidden rounded-2xl shadow-xl'>
            <Image src={`${B}/pratyagra-silks/visiting-card.webp`} alt='Pratyagra Silks visiting card' fill sizes='600px' className='object-cover' />
          </motion.div>
        </Layer>

        {/* Applied: the stall banners and the card, out in the world */}
        <Layer o={applied} className='bg-[#1a1020]'>
          <motion.span style={{ x: bigX }} className='absolute left-[6%] top-[12%] h-[70%] w-[46%] -rotate-6 overflow-hidden rounded-xl shadow-2xl'>
            <Image src={`${B}/pratyagra-silks/stall-banner-big.webp`} alt='Pratyagra stall banner' fill sizes='320px' className='object-cover' />
          </motion.span>
          <motion.span style={{ x: smallX }} className='absolute right-[5%] top-[16%] h-[44%] w-[48%] rotate-[5deg] overflow-hidden rounded-xl shadow-2xl'>
            <Image src={`${B}/pratyagra-silks/stall-banner-small.webp`} alt='Pratyagra small stall banner' fill sizes='320px' className='object-cover' />
          </motion.span>
          <span className='absolute bottom-[8%] right-[8%] h-[22%] w-[52%] -rotate-2 overflow-hidden rounded-lg shadow-2xl'>
            <Image src={`${B}/pratyagra-silks/visiting-card.webp`} alt='' fill sizes='340px' className='object-cover' />
          </span>
        </Layer>
      </div>
    </div>
  );
}

/* -- Logo wall (sits on the violet band) -- */

const LOGOS = [
  { name: 'Pratyagra Silks', src: 'pratyagra-silks/logo.webp' },
  { name: 'Kandangi', src: 'kandangi-sarees/logo.webp' },
  { name: 'MSR Properties', src: 'msr-properties/logo.webp' },
  { name: 'TruckBuck', src: 'truckbuck/logo.webp' },
  { name: 'Suriya Valluvar Astrology', src: 'suriya-valluvar-astrology/logo.webp' },
  { name: 'MeetMyPets', src: 'meetmypets/icon.webp' },
  { name: 'Future Glass House', src: 'future-glass-house/logo.webp', dark: true, wide: true },
];

export function LogoWall({ reduced }: { reduced: boolean }) {
  return (
    <div>
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <RevealTitle lines={['Every Logo Tells a Story.']} reduced={reduced} className='text-[#0C0C13] text-[clamp(2rem,3.2vw,2.75rem)]' accent={{ color: '#0C0C13' }} />
        <p className='max-w-[30ch] text-[15px] font-medium opacity-80'>Silk houses, property brands, astrology and apps.</p>
      </div>
      <div className='mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4'>
        {LOGOS.map((l, i) => (
          <motion.div key={l.name} initial={{ opacity: 0, y: reduced ? 0 : 30, rotate: reduced ? 0 : (i % 2 ? 3 : -3) }} whileInView={{ opacity: 1, y: 0, rotate: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.8, ease: EASE, delay: (i % 4) * 0.08 }} className={`group relative overflow-hidden rounded-[22px] transition-transform duration-500 hover:-translate-y-1.5 hover:rotate-[-1.5deg] ${l.wide ? 'col-span-2 aspect-[2/1] md:aspect-auto' : 'aspect-square'} ${l.dark ? 'bg-[#0C0C13]' : 'bg-white'}`}>
            <Image src={`${B}/${l.src}`} alt={`${l.name} logo by XLEVELSUP`} fill sizes='(min-width: 768px) 22vw, 45vw' className={`object-contain transition-transform duration-700 group-hover:scale-105 ${l.wide ? 'p-[16%]' : 'p-[10%]'}`} />
            <span className={`absolute inset-x-0 bottom-0 px-4 py-3 text-[12px] font-medium opacity-0 transition-opacity duration-500 group-hover:opacity-100 ${l.dark ? 'text-white/70' : 'text-[#0C0C13]/60'}`}>{l.name}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* -- Full-screen zoom: click a tile to open; arrows or ←/→ to move, Esc or backdrop to close -- */

type Shot = { src: string; title: string; sub: string };

function Lightbox({ items, index, setIndex }: { items: Shot[]; index: number | null; setIndex: (i: number | null) => void }) {
  const open = index !== null;
  const go = (d: number) => index !== null && setIndex((index + d + items.length) % items.length);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIndex(null);
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  });
  const cur = index === null ? null : items[index];
  const btn = 'grid h-12 w-12 place-items-center rounded-full border border-white/20 bg-white/10 text-[20px] text-white backdrop-blur transition-colors hover:bg-white hover:text-[#07070B]';
  return (
    <AnimatePresence>
      {cur && (
        <motion.div role='dialog' aria-modal='true' aria-label={`${cur.title}, ${cur.sub}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={() => setIndex(null)} className='fixed inset-0 z-[100] flex flex-col bg-[#07070B]/92 backdrop-blur-md'>
          <div className='flex items-center justify-between px-5 py-4 text-white' onClick={(e) => e.stopPropagation()}>
            <span className='text-[14px]'><span className='font-medium'>{cur.title}</span><span className='text-white/50'> · {cur.sub}</span><span className='ml-3 tabular-nums text-white/55'>{index! + 1} / {items.length}</span></span>
            <button type='button' onClick={() => setIndex(null)} aria-label='Close' className={btn}>×</button>
          </div>
          <div className='relative flex-1'>
            <AnimatePresence mode='popLayout' initial={false}>
              <motion.div key={cur.src} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.35, ease: EASE }} className='absolute inset-x-4 inset-y-2 md:inset-x-24'>
                <Image src={cur.src} alt={`${cur.title} ${cur.sub.toLowerCase()} by XLEVELSUP`} fill sizes='100vw' className='object-contain' onClick={(e) => e.stopPropagation()} />
              </motion.div>
            </AnimatePresence>
            {items.length > 1 && (
              <>
                <button type='button' aria-label='Previous' onClick={(e) => { e.stopPropagation(); go(-1); }} className={`${btn} absolute left-4 top-1/2 -translate-y-1/2 max-md:top-auto max-md:bottom-4`}>←</button>
                <button type='button' aria-label='Next' onClick={(e) => { e.stopPropagation(); go(1); }} className={`${btn} absolute right-4 top-1/2 -translate-y-1/2 max-md:top-auto max-md:bottom-4`}>→</button>
              </>
            )}
          </div>
          <div className='h-6 md:h-10' />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ZoomIcon() {
  return <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' aria-hidden='true'><circle cx='11' cy='11' r='7' /><path d='M20 20l-3.5-3.5M11 8v6M8 11h6' /></svg>;
}

/* -- Applications gallery: real cards, banners and merch in even tiles -- */

const PIECES = [
  { src: 'pratyagra-silks/stall-banner-big.webp', w: 1800, h: 1800, client: 'Pratyagra Silks', what: 'Stall banner' },
  { src: 'pratyagra-silks/visiting-card.webp', w: 1800, h: 601, client: 'Pratyagra Silks', what: 'Visiting card' },
  { src: 'meetmypets/tshirt-mockup.webp', w: 905, h: 1024, client: 'MeetMyPets', what: 'Team tee' },
  { src: 'alusea/visiting-card.webp', w: 1800, h: 577, client: 'Alusea', what: 'Visiting card' },
  { src: 'meetmypets/stall-banner.webp', w: 1800, h: 1800, client: 'MeetMyPets', what: 'Stall banner' },
  { src: 'xlevelsup/visiting-card.webp', w: 1800, h: 573, client: 'XLEVELSUP', what: 'Visiting card' },
  { src: 'pratyagra-silks/stall-banner-small.webp', w: 1800, h: 1286, client: 'Pratyagra', what: 'Two-brand banner' },
  { src: 'future-glass-house/visiting-card.webp', w: 740, h: 232, client: 'Future Glass House', what: 'Visiting card' },
];

export function BrandGallery({ reduced }: { reduced: boolean }) {
  const [zoom, setZoom] = useState<number | null>(null);
  const shots = PIECES.map((x) => ({ src: `${B}/${x.src}`, title: x.client, sub: x.what }));
  return (
    <section className='xlu-container pt-[clamp(4rem,10vh,7rem)]'>
      <RevealTitle lines={['Your Brand. Beyond the Logo.']} reduced={reduced} className='text-[clamp(2.2rem,4.4vw,3.75rem)]' />
      {/* Every piece sits in the same 4:3 tile, shown whole (contain) so wide cards and square banners line up */}
      <div className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        {PIECES.map((x, i) => (
          <motion.figure key={x.src} initial={{ opacity: 0, y: reduced ? 0 : 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.9, ease: EASE, delay: (i % 4) * 0.08 }} className='overflow-hidden rounded-[22px] border border-white/10 bg-[#111119] transition-colors duration-500 hover:border-white/30'>
            <button type='button' onClick={() => setZoom(i)} aria-label={`Zoom ${x.client} ${x.what}`} className='group flex w-full flex-col text-left'>
              <div className='relative aspect-[4/3] w-full cursor-zoom-in overflow-hidden' style={{ background: 'radial-gradient(circle at 50% 40%, rgba(255,255,255,0.06), transparent 70%)' }}>
                <Image src={`${B}/${x.src}`} alt={`${x.client} ${x.what.toLowerCase()} by XLEVELSUP`} fill sizes='(min-width: 1024px) 24vw, (min-width: 640px) 45vw, 92vw' className='object-contain p-5 drop-shadow-[0_18px_24px_rgba(0,0,0,0.55)] transition-transform duration-700 group-hover:scale-[1.05]' />
                <span className='absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white text-[#07070B] opacity-0 transition-opacity duration-300 group-hover:opacity-100 max-md:opacity-100'><ZoomIcon /></span>
              </div>
              <figcaption className='flex w-full items-center justify-between gap-3 border-t border-white/[0.06] px-4 py-3 text-[13px]'>
                <span className='font-medium text-white'>{x.client}</span><span className='text-white/50'>{x.what}</span>
              </figcaption>
            </button>
          </motion.figure>
        ))}
      </div>
      <Lightbox items={shots} index={zoom} setIndex={setZoom} />
    </section>
  );
}

/* -- Our own office posters, drifting sideways as you scroll -- */

const POSTERS = [
  ['think-bigger', 1232, 1800], ['create', 1800, 1232], ['move-forward', 1232, 1800], ['make-it-happen', 1800, 1232], ['build', 1271, 1800],
  ['rise', 1232, 1800], ['think-outside-the-box', 1232, 1800], ['ideas-need-action', 1800, 1232], ['build-whats-next', 1232, 1800], ['automate-the-ordinary', 1800, 1232],
] as const;

/** Small even grid: every poster in the same square tile, shown whole. */
export function PosterStrip({ reduced }: { reduced: boolean }) {
  const [zoom, setZoom] = useState<number | null>(null);
  const shots = POSTERS.map(([name]) => ({ src: `${B}/xlevelsup/wall-posters/${name}.webp`, title: name.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()), sub: 'Office poster' }));
  return (
    <section className='xlu-container pt-[clamp(4rem,10vh,7rem)]'>
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <RevealTitle lines={['Our studio, our walls.']} reduced={reduced} className='text-[clamp(2.2rem,4.4vw,3.75rem)]' />
        <p className='max-w-[34ch] text-[15px] text-white/50'>Ten posters we designed to keep the team thinking bigger.</p>
      </div>
      <div className='mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5'>
        {POSTERS.map(([name], i) => (
          <motion.div key={name} initial={{ opacity: 0, y: reduced ? 0 : 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.8, ease: EASE, delay: (i % 5) * 0.06 }} className='relative aspect-square overflow-hidden rounded-[18px] border border-white/10 bg-[#111119] transition-colors duration-500 hover:border-white/30'>
            <button type='button' onClick={() => setZoom(i)} aria-label={`Zoom poster: ${name.replace(/-/g, ' ')}`} className='group absolute inset-0 cursor-zoom-in'>
              <Image src={`${B}/xlevelsup/wall-posters/${name}.webp`} alt={`XLEVELSUP office poster: ${name.replace(/-/g, ' ')}`} fill sizes='(min-width: 1024px) 240px, (min-width: 640px) 31vw, 48vw' className='object-contain p-3 transition-transform duration-700 group-hover:scale-[1.06]' />
              <span className='absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full bg-white text-[#07070B] opacity-0 transition-opacity duration-300 group-hover:opacity-100'><ZoomIcon /></span>
            </button>
          </motion.div>
        ))}
      </div>
      <Lightbox items={shots} index={zoom} setIndex={setZoom} />
    </section>
  );
}
