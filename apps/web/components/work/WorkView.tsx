'use client';

// /work: four category "doors" up top, then each category in its own look: marketing + website (gradient, dual-tagged cards), websites (light section, hover-preview index), marketing (violet band) and our products (amber, built in-house). One section gap everywhere (S).
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, m as motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { EASE, Eyebrow, GRADIENT, HEADING, rise } from '@/components/sections/landing';
import RevealTitle from '@/components/sections/RevealTitle';

const VIOLET = '#A78BFA';
const CYAN = '#22D3EE';
const AMBER = '#FBBF24';
const INK = '#0C0C13';
const S = 'clamp(4rem,10vh,7rem)'; // the one gap between sections

type Cat = 'both' | 'web' | 'mkt' | 'product';
interface Item { name: string; cat: Cat; domain?: string; image?: string; kind?: string; note: string; logo?: string }

// note = one line on what we did; brand files live in /public/brand/<client>/.
const WORK: Item[] = [
  { name: 'Alusea', cat: 'both', domain: 'alusea.in', image: '/work/alusea.webp', kind: 'Aluminium doors & windows', note: 'A premium site for luxury-home doors and windows, plus the social and ad campaigns around it.' },
  { name: 'Pratyagra Silks', cat: 'both', domain: 'pratyagrasilks.com', image: '/work/pratyagra-silks.webp', kind: 'Handwoven silk sarees', note: 'Online store, brand identity and stall creatives, with marketing that keeps the collection in front of buyers.' },
  { name: 'Wandering Kite Photography', cat: 'both', domain: 'wanderingkite.in', image: '/work/wanderingkite.webp', kind: 'Photography studio', note: 'A portfolio-first studio site and the marketing that brings in shoots.' },
  { name: 'StudioSpace', cat: 'both', domain: 'wanderingkite.in/studiospace', image: '/work/studio-os.webp', kind: 'Rentable studio space', note: 'A booking site for the studio floor, marketed to photographers and creators.' },
  { name: 'Sakthi Chains', cat: 'both', domain: 'sakthichains.com', image: '/work/sakthi-chains.webp', kind: 'Gold jewellery house', note: 'Collection-led site with showroom appointment booking, plus ongoing marketing.' },
  { name: 'Nihaa Jewels', cat: 'both', domain: 'nihaajewels.com', image: '/work/nihaa-jewels.webp', kind: 'Fine jewellery', note: 'An elegant storefront that carries the in-store feel online, with SEO and marketing.' },
  { name: 'Rajendra Glass House', cat: 'web', domain: 'rajendraglasshouse.com', image: '/work/rajendra-glass-house.webp', kind: 'Glass dealer since 1977', note: 'Catalogue-led site with quote requests routed straight to WhatsApp.' },
  { name: 'Astrosara', cat: 'web', domain: 'astrosara.in', image: '/work/astrosara.webp', kind: 'Vedic astrology', note: 'Consultation site with online booking for a personal astrology practice.' },
  { name: 'TagMyTaxi', cat: 'web', domain: 'tagmytaxi.ae', image: '/work/tagmytaxi.webp', kind: 'Taxi dispatch software, UAE', note: 'Conversion-focused website that gives the product a credible, modern face.' },
  { name: 'Kandangi Sarees', cat: 'web', domain: 'kandangisarees.com', image: '/work/kandangi-sarees.webp', kind: 'Handloom sarees', note: 'Catalogue-driven online store, built to browse by weave.' },
  { name: 'Ohm Murugha Electrical', cat: 'web', domain: 'ohmmurughaelectrical.com', image: '/work/ohm-murugha.webp', kind: 'Industrial electrical', note: 'A 40-category parts catalogue with a quote flow in place of a checkout.' },
  { name: 'MSR Properties', cat: 'mkt', logo: '/brand/msr-properties/logo.webp', note: 'Brand identity and marketing for a property business.' },
  { name: 'MeetMyPets', cat: 'product', domain: 'meetmypets.app', image: '/work/meetmypets.webp', logo: '/brand/meetmypets/icon.webp', kind: 'Pet social app', note: 'Our pet-social app: profiles, playdate matches and local vets. On Google Play, App Store coming soon.' },
  { name: 'TruckBuck', cat: 'product', domain: 'truckbuck.in', image: '/work/truckbuck.webp', logo: '/brand/truckbuck/logo.webp', kind: 'Truck booking', note: 'A closed network that connects shippers, vetted transporters and drivers in one app.' },
];

// Each category has its own colour and icon, used on its door, its section header and the sticky bar.
const ICON = {
  web: 'M3 5h18v14H3zM3 9h18M6.5 7h.01M9 7h.01',
  mkt: 'M3 10.5v3a1 1 0 001 1h2.5L12 19V5L6.5 9.5H4a1 1 0 00-1 1zM15.5 9a3.5 3.5 0 010 6M18.5 6a7.5 7.5 0 010 12',
  both: 'M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5',
  product: 'M12 2l9 5v10l-9 5-9-5V7l9-5zM3 7l9 5 9-5M12 12v10',
};
const GROUPS: { cat: Cat; id: string; label: string; line: string; color: string; fill: string }[] = [
  { cat: 'both', id: 'marketing-website', label: 'Marketing + Website', line: 'We built the site, then we grow it.', color: VIOLET, fill: GRADIENT },
  { cat: 'web', id: 'websites', label: 'Websites', line: 'Designed and built by us.', color: CYAN, fill: CYAN },
  { cat: 'mkt', id: 'marketing', label: 'Marketing', line: 'Growth for brands already online.', color: VIOLET, fill: VIOLET },
  { cat: 'product', id: 'products', label: 'Our products', line: 'Things we build for ourselves.', color: AMBER, fill: AMBER },
];

// Exact live addresses, keyed by the shown domain.
const URLS: Record<string, string> = {
  'alusea.in': 'https://www.alusea.in',
  'wanderingkite.in': 'https://www.wanderingkite.in',
  'wanderingkite.in/studiospace': 'https://www.wanderingkite.in/studiospace',
  'nihaajewels.com': 'https://www.nihaajewels.com',
  'rajendraglasshouse.com': 'https://www.rajendraglasshouse.com',
  'kandangisarees.com': 'https://www.kandangisarees.com',
  'meetmypets.app': 'https://www.meetmypets.app',
  'truckbuck.in': 'https://www.truckbuck.in/',
};
const href = (d: string) => URLS[d] ?? `https://${d}`;
const of = (c: Cat) => WORK.filter((w) => w.cat === c);
const group = (c: Cat) => GROUPS.find((g) => g.cat === c)!;

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return <svg width={size} height={size} viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d={d} /></svg>;
}

/** Browser-framed screenshot that scrolls down the page on hover. */
function Frame({ item, sizes, children }: { item: Item; sizes: string; children?: ReactNode }) {
  return (
    <div className='relative overflow-hidden rounded-[22px] border border-white/10 bg-[#111119]'>
      <div className='flex items-center gap-1.5 border-b border-white/[0.06] px-4 py-3'>
        {[0, 1, 2].map((i) => <span key={i} className='h-2.5 w-2.5 rounded-full bg-white/15' />)}
        <span className='ml-3 truncate rounded-full bg-white/[0.05] px-3 py-0.5 text-[11px] text-white/55'>{item.domain}</span>
      </div>
      <div className='relative aspect-[16/10] overflow-hidden'>
        {item.image && <Image src={item.image} alt={`${item.name} website by XLEVELSUP`} fill sizes={sizes} className='object-cover object-top transition-[object-position] duration-[4s] ease-in-out group-hover:object-bottom' />}
        {children}
      </div>
    </div>
  );
}

/** Section header: the category's icon tile, label and count, then the title. */
function Head({ cat, reduced, light = false }: { cat: Cat; reduced: boolean; light?: boolean }) {
  const g = group(cat);
  return (
    <div className='flex flex-wrap items-end justify-between gap-6'>
      <div>
        <span className={`inline-flex items-center gap-3 rounded-full py-1 pl-1 pr-4 text-[13px] font-medium ${light ? 'bg-black/[0.06] text-[#0C0C13]' : 'bg-white/[0.06] text-white'}`}>
          <span className='grid h-8 w-8 place-items-center rounded-full text-[#07070B]' style={{ background: g.fill }}><Icon d={ICON[cat]} size={16} /></span>
          {of(cat).length} {of(cat).length === 1 ? 'project' : 'projects'}
        </span>
        <RevealTitle lines={[`${g.label}.`]} reduced={reduced} className={`mt-5 text-[clamp(2.2rem,4.6vw,4rem)] ${light ? 'text-[#0C0C13]' : ''}`} accent={light ? { color: INK } : undefined} />
      </div>
      <p className={`max-w-[30ch] text-[16px] ${light ? 'text-black/55' : 'text-white/55'}`}>{g.line}</p>
    </div>
  );
}

/** Hero door: one per category, with its colour, count and a fan of its projects. */
function Door({ cat, onPick, index, reduced }: { cat: Cat; onPick: () => void; index: number; reduced: boolean }) {
  const g = group(cat);
  const items = of(cat);
  const pics = items.filter((w) => w.image).slice(0, 3);
  return (
    <motion.button type='button' onClick={onPick} initial={{ opacity: 0, y: reduced ? 0 : 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.25 + index * 0.08 }} className='group relative flex h-[clamp(320px,44vh,400px)] flex-col overflow-hidden rounded-[28px] border border-white/10 p-5 text-left transition-colors duration-500 hover:border-white/30' style={{ background: `radial-gradient(circle at 100% 0%, ${g.color}33, transparent 60%), #111119` }}>
      <div className='relative z-10 flex items-start justify-between'>
        <span className='grid h-11 w-11 place-items-center rounded-2xl text-[#07070B]' style={{ background: g.fill }}><Icon d={ICON[cat]} /></span>
        <span className='text-[clamp(2.4rem,4vw,3.4rem)] font-medium leading-none tracking-[-0.05em] text-white' style={HEADING}>{items.length}</span>
      </div>

      {/* The pictures: a fan of screenshots, or the logo for marketing */}
      <div className='pointer-events-none absolute inset-x-0 bottom-[7.5rem] top-[4.5rem]'>
        {pics.length > 0
          ? pics.map((w, i) => (
            <span key={w.name} className='absolute left-1/2 top-1/2 aspect-[16/11] w-[62%] overflow-hidden rounded-xl border border-white/15 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.9)] transition-transform duration-700 ease-out' style={{ transform: `translate(-50%,-50%) translateX(${(i - 1) * 16}%) rotate(${(i - 1) * 7}deg)`, zIndex: i === 1 ? 3 : 1 }}>
              <span className='absolute inset-0 transition-transform duration-700 group-hover:scale-105'><Image src={w.image!} alt='' fill sizes='240px' className='object-cover object-top' /></span>
            </span>
          ))
          : items.map((w) => w.logo && (
            <span key={w.name} className='absolute left-1/2 top-1/2 h-[70%] -translate-x-1/2 -translate-y-1/2 -rotate-3 overflow-hidden rounded-2xl bg-white shadow-[0_20px_40px_-20px_rgba(0,0,0,0.9)] transition-transform duration-700 group-hover:rotate-0' style={{ aspectRatio: '1' }}>
              <Image src={w.logo} alt='' fill sizes='200px' className='object-contain p-2' />
            </span>
          ))}
      </div>

      <div className='relative z-10 mt-auto flex items-end justify-between gap-3'>
        <span>
          <span className='block whitespace-nowrap text-[clamp(1.1rem,1.4vw,1.35rem)] font-medium leading-tight tracking-[-0.03em] text-white' style={HEADING}>{g.label}</span>
          <span className='mt-1 block text-[13px] text-white/50'>{g.line}</span>
        </span>
        <span className='grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20 text-white transition-all duration-500 group-hover:border-white group-hover:bg-white group-hover:text-[#07070B]'>↓</span>
      </div>
    </motion.button>
  );
}

/** Websites: a big name index; a preview of the hovered site follows the cursor. */
function HoverIndex({ items, reduced }: { items: Item[]; reduced: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 26 });
  const sy = useSpring(y, { stiffness: 220, damping: 26 });
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !box.current) return;
    const r = box.current.getBoundingClientRect();
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  };
  const cur = hover === null ? null : items[hover];
  return (
    <div ref={box} onPointerMove={move} onPointerLeave={() => setHover(null)} className='relative mt-10 border-t border-white/[0.08]'>
      {items.map((w, i) => (
        <motion.a key={w.name} href={href(w.domain!)} target='_blank' rel='noopener noreferrer' onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(i)} initial={{ opacity: 0, y: reduced ? 0 : 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 0.8, ease: EASE, delay: i * 0.06 }} className={`group grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-4 border-b border-white/[0.08] py-5 transition-opacity duration-500 md:grid-cols-[48px_minmax(0,1fr)_220px_56px] md:gap-8 md:py-7 ${hover !== null && hover !== i ? 'md:opacity-35' : ''}`}>
          <span className='relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10 md:hidden'>
            <Image src={w.image!} alt='' fill sizes='72px' className='object-cover object-top' />
          </span>
          <span className='hidden text-[14px] tabular-nums text-[#22D3EE]/70 md:block'>{String(i + 1).padStart(2, '0')}</span>
          <span className='min-w-0'>
            <span className='block text-[clamp(1.4rem,4.4vw,3.6rem)] font-medium leading-[1.05] tracking-[-0.045em] text-white transition-transform duration-500 md:truncate md:group-hover:translate-x-4' style={HEADING}>{w.name}</span>
            <span className='mt-2 block max-w-[60ch] text-[14px] leading-relaxed text-white/55 md:text-[15px]'>{w.note}</span>
          </span>
          <span className='hidden text-[14px] text-white/60 md:block'>{w.kind}<span className='block text-white/55'>{w.domain}</span></span>
          <span className='grid h-11 w-11 place-items-center rounded-full border border-white/15 text-white/70 transition-all duration-500 group-hover:rotate-45 group-hover:border-[#22D3EE] group-hover:bg-[#22D3EE] group-hover:text-[#07070B]'>↗</span>
        </motion.a>
      ))}
      <motion.div className='pointer-events-none absolute left-0 top-0 z-10 hidden w-[340px] md:block' style={{ x: sx, y: sy, translateX: '-50%', translateY: '-110%' }}>
        <AnimatePresence mode='popLayout'>
          {cur && (
            <motion.div key={cur.name} initial={{ opacity: 0, scale: 0.85, rotate: -4 }} animate={{ opacity: 1, scale: 1, rotate: -2 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.35, ease: EASE }} className='relative aspect-[4/3] overflow-hidden rounded-[18px] border border-white/20 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.95)]'>
              <Image src={cur.image!} alt='' fill sizes='340px' className='object-cover object-top' />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export default function WorkView() {
  const reduced = useReducedMotion() ?? false;
  const [active, setActive] = useState(GROUPS[0].id);

  useEffect(() => {
    const els = GROUPS.map((g) => document.getElementById(g.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (hit) setActive(hit.target.id);
    }, { rootMargin: '-35% 0px -55% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });

  return (
    <main className='xlu relative -mt-20 overflow-x-clip' style={{ background: INK }}>
      {/* Hero: the line, then four doors, one per kind of work */}
      <section className='xlu-container pt-32'>
        <div className='flex flex-wrap items-end justify-between gap-6'>
          <div>
            <Eyebrow>Our work</Eyebrow>
            <RevealTitle instant lines={['Work that', 'works.']} reduced={reduced} className='mt-5 text-[clamp(2.8rem,7vw,6.5rem)]' />
          </div>
          <p className='xlu-rise-in max-w-[30ch] text-[17px] leading-relaxed text-white/60' style={{ ...HEADING, animationDelay: '0.3s' }}>{WORK.length - of('product').length} clients and {of('product').length} products of our own. Pick a door.</p>
        </div>
        <div className='mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          {GROUPS.map((g, i) => <Door key={g.id} cat={g.cat} index={i} reduced={reduced} onPick={() => jump(g.id)} />)}
        </div>
      </section>

      {/* Sticky category bar, each with its colour dot */}
      <div className='sticky top-[84px] z-30' style={{ marginTop: S }}>
        <div className='xlu-container'>
          <nav aria-label='Work categories' className='mx-auto flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-white/10 bg-[#111119]/85 p-1 backdrop-blur-xl'>
            {GROUPS.map((g) => (
              <button key={g.id} type='button' onClick={() => jump(g.id)} aria-current={active === g.id} className={`flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-medium transition-colors duration-300 ${active === g.id ? 'bg-white text-[#07070B]' : 'text-white/60 hover:text-white'}`}>
                <span className='h-2 w-2 rounded-full' style={{ background: g.fill }} />
                {g.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Marketing + website: big staggered cards, each tagged with both services */}
      <section id='marketing-website' className='xlu-container scroll-mt-40' style={{ paddingTop: S }}>
        <Head cat='both' reduced={reduced} />
        <div className='mt-10 grid gap-x-5 gap-y-10 md:grid-cols-2'>
          {of('both').map((w, i) => (
            <motion.a key={w.name} href={href(w.domain!)} target='_blank' rel='noopener noreferrer' initial={{ opacity: 0, y: reduced ? 0 : 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 1, ease: EASE, delay: (i % 2) * 0.12 }} className={`group block ${i % 2 ? 'md:translate-y-24' : ''}`}>
              <div className='rounded-[24px] p-[1.5px] transition-transform duration-700 group-hover:-translate-y-1.5' style={{ background: GRADIENT }}>
                <Frame item={w} sizes='(min-width: 768px) 45vw, 92vw'>
                  <span className='absolute left-3 top-3 flex gap-2'>
                    <span className='flex items-center gap-1.5 rounded-full bg-[#0C0C13]/85 px-3 py-1 text-[12px] font-medium text-white backdrop-blur'><span style={{ color: CYAN }}><Icon d={ICON.web} size={14} /></span>Website</span>
                    <span className='flex items-center gap-1.5 rounded-full bg-[#0C0C13]/85 px-3 py-1 text-[12px] font-medium text-white backdrop-blur'><span style={{ color: VIOLET }}><Icon d={ICON.mkt} size={14} /></span>Marketing</span>
                  </span>
                </Frame>
              </div>
              <div className='mt-5 flex items-start justify-between gap-4'>
                <div>
                  <p className='text-[clamp(1.4rem,2.2vw,2rem)] font-medium tracking-[-0.03em] text-white' style={HEADING}>{w.name}</p>
                  <p className='mt-1 text-[14px] text-white/55'>{w.kind}</p>
                </div>
                <span className='grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/15 text-white/70 transition-all duration-500 group-hover:rotate-45 group-hover:border-white group-hover:bg-white group-hover:text-[#07070B]'>↗</span>
              </div>
              <p className='mt-3 max-w-[52ch] text-[15px] leading-relaxed text-white/65'>{w.note}</p>
            </motion.a>
          ))}
        </div>
        <div className='hidden h-24 md:block' aria-hidden />
      </section>

      {/* Websites: a light section, so it reads as its own thing */}
      <section id='websites' className='xlu-container scroll-mt-40' style={{ paddingTop: S }}>
        <div className='rounded-[32px] border border-[#22D3EE]/20 p-6 md:p-12' style={{ background: `radial-gradient(ellipse 60% 50% at 100% 0%, ${CYAN}1f, transparent 70%), #101018` }}>
          <Head cat='web' reduced={reduced} />
          <HoverIndex items={of('web')} reduced={reduced} />
        </div>
      </section>

      {/* Marketing only, on violet */}
      <section id='marketing' className='scroll-mt-40' style={{ marginTop: S, background: VIOLET, color: INK }}>
        <div className='xlu-container grid items-center gap-10 md:grid-cols-2' style={{ paddingTop: S, paddingBottom: S }}>
          <div>
            <span className='inline-flex items-center gap-3 rounded-full bg-black/10 py-1 pl-1 pr-4 text-[13px] font-medium'>
              <span className='grid h-8 w-8 place-items-center rounded-full bg-[#0C0C13] text-white'><Icon d={ICON.mkt} size={16} /></span>
              {of('mkt').length} project
            </span>
            <RevealTitle lines={['Marketing.']} reduced={reduced} className='mt-5 text-[clamp(2.2rem,4.6vw,4rem)] text-[#0C0C13]' accent={{ color: INK }} />
            <p className='mt-4 max-w-[30ch] text-[16px] opacity-80'>Campaigns, content and ads for brands that already have a home online.</p>
          </div>
          <div className='space-y-4'>
            {of('mkt').map((w, i) => (
              <motion.div key={w.name} initial={{ opacity: 0, y: reduced ? 0 : 30, rotate: reduced ? 0 : -2 }} whileInView={{ opacity: 1, y: 0, rotate: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 0.9, ease: EASE, delay: i * 0.1 }} className='flex flex-col gap-5 rounded-[28px] bg-[#0C0C13] p-5 text-white sm:flex-row sm:items-center'>
                {w.logo && <span className='relative aspect-square w-full shrink-0 overflow-hidden rounded-2xl bg-white sm:w-40'><Image src={w.logo} alt={`${w.name} logo`} fill sizes='160px' className='object-contain p-2' /></span>}
                <span>
                  <span className='block text-[clamp(1.8rem,3vw,2.6rem)] font-medium leading-none tracking-[-0.04em]' style={HEADING}>{w.name}</span>
                  <span className='mt-3 block text-[15px] text-white/60'>{w.note}</span>
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Our own products, in amber */}
      <section id='products' className='xlu-container scroll-mt-40' style={{ paddingTop: S }}>
        <Head cat='product' reduced={reduced} />
        <div className='mt-10 grid gap-5 md:grid-cols-2'>
          {of('product').map((w, i) => (
            <motion.a key={w.name} href={href(w.domain!)} target='_blank' rel='noopener noreferrer' {...rise(reduced, i * 0.1)} className='group relative block overflow-hidden rounded-[28px] border border-white/[0.08] p-3 transition-colors duration-500 hover:border-[#FBBF24]/50' style={{ background: `radial-gradient(circle at 0% 100%, ${AMBER}22, transparent 55%), #111119` }}>
              <Frame item={w} sizes='(min-width: 768px) 45vw, 92vw'>
                <span className='absolute left-3 top-3 rounded-full px-3 py-1 text-[12px] font-semibold text-[#07070B]' style={{ background: AMBER }}>Built in-house</span>
              </Frame>
              <div className='flex items-start justify-between gap-4 p-4 pt-6'>
                <div className='flex items-start gap-4'>
                  {w.logo && <span className='relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-white'><Image src={w.logo} alt={`${w.name} logo`} fill sizes='56px' className='object-contain p-1' /></span>}
                  <div>
                    <p className='text-[clamp(1.6rem,2.6vw,2.4rem)] font-medium leading-none tracking-[-0.04em] text-white' style={HEADING}>{w.name}</p>
                    <p className='mt-2 text-[14px] text-white/55'>{w.kind} · {w.domain}</p>
                    <p className='mt-3 max-w-[46ch] text-[15px] leading-relaxed text-white/65'>{w.note}</p>
                  </div>
                </div>
                <span className='grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/15 text-white/70 transition-all duration-500 group-hover:rotate-45 group-hover:border-[#FBBF24] group-hover:bg-[#FBBF24] group-hover:text-[#07070B]'>↗</span>
              </div>
            </motion.a>
          ))}
        </div>
      </section>

      {/* Close */}
      <section className='xlu-container' style={{ paddingTop: S, paddingBottom: S }}>
        <motion.div {...rise(reduced)} className='relative flex flex-col items-start justify-between gap-8 overflow-hidden rounded-[32px] border border-white/[0.08] bg-[#111119] p-8 md:flex-row md:items-end md:p-12'>
          <span aria-hidden className='pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-30 blur-3xl' style={{ background: GRADIENT }} />
          <h2 className='relative text-[clamp(2.2rem,4.6vw,4rem)] font-medium leading-[0.98] tracking-[-0.045em] text-white' style={HEADING}>Your project,<br />next.</h2>
          <Link href='/contact' className='group relative inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
            Start your project
            <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
          </Link>
        </motion.div>
      </section>
    </main>
  );
}
