'use client';

// /coimbatore-agency: the one page that speaks to local searches ("... in Coimbatore"), so the service pages can stay general. Every claim here is already true elsewhere on the site: the five services, real client builds and the R.S. Puram office.
import Image from 'next/image';
import Link from 'next/link';
import { m as motion, useReducedMotion } from 'framer-motion';
import { EASE, Eyebrow, GRADIENT, HEADING, rise } from '@/components/sections/landing';
import RevealTitle from '@/components/sections/RevealTitle';
import { SLIDES } from '@/components/sections/solutionsShowcase.data';
import { FAQS } from './coimbatore.data';

const VIOLET = '#A78BFA';
const INK = '#0C0C13';
const MAPS_HREF = 'https://www.google.com/maps/search/?api=1&query=XLEVELSUP+Ramachandra+Rd+R.S.+Puram+Coimbatore+641002';

const SERVICES = [
  { href: '/solutions/brand', name: 'Brand Identity', title: 'Branding agency in Coimbatore', line: 'Logo design, brand identity and visual systems, carried onto visiting cards, stall banners, posters and merch.', color: '#F472B6' },
  { href: '/solutions/websites', name: 'Websites', title: 'Website development company in Coimbatore', line: 'Fast, responsive and SEO-friendly business websites, eCommerce stores and custom web apps.', color: '#22D3EE' },
  { href: '/solutions/digital-marketing', name: 'Digital Marketing', title: 'Digital marketing agency in Coimbatore', line: 'Reels, social media marketing and Meta Ads that reach people who don’t follow you yet.', color: '#A855F7' },
  { href: '/solutions/growth-systems', name: 'Growth Systems', title: 'SEO services in Coimbatore', line: 'Local SEO for Google Maps, search rankings, Google Ads and tracking that shows which lead came from where.', color: '#34D399' },
  { href: '/solutions/ai-automation', name: 'AI & Automation', title: 'AI automation company in Coimbatore', line: 'AI assistants that answer customers 24/7, qualify leads, book visits and alert your team.', color: '#FBBF24' },
];

const Arrow = () => <span className='grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/20 text-white transition-all duration-500 group-hover:rotate-45 group-hover:border-white group-hover:bg-white group-hover:text-[#07070B]'>↗</span>;

export default function CoimbatoreView() {
  const reduced = useReducedMotion() ?? false;
  const work = SLIDES.slice(0, 6);

  return (
    <main className='xlu relative -mt-20 overflow-x-clip' style={{ background: INK }}>
      {/* Hero */}
      <section className='xlu-container pb-[clamp(3rem,8vh,5rem)] pt-36'>
        <Eyebrow>R.S. Puram, Coimbatore</Eyebrow>
        <RevealTitle instant as='h1' lines={['Your digital growth', 'partner in Coimbatore.']} reduced={reduced} className='mt-5 max-w-[16ch] text-[clamp(2.6rem,6vw,5.5rem)]' />
        <p className='xlu-rise-in mt-6 max-w-[52ch] text-[17px] leading-relaxed text-white/60' style={{ ...HEADING, animationDelay: '0.25s' }}>
          Branding, websites, digital marketing, SEO and AI automation for businesses in Coimbatore and beyond, from one team under one roof.
        </p>
        <div className='xlu-rise-in mt-8 flex flex-wrap items-center gap-6' style={{ animationDelay: '0.35s' }}>
          <Link href='/contact' className='group inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
            Let’s Build Together
            <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
          </Link>
          <a href={MAPS_HREF} target='_blank' rel='noopener noreferrer' className='text-[15px] text-white/75 underline decoration-white/30 underline-offset-[6px] hover:text-white'>Visit our office</a>
        </div>
      </section>

      {/* Services, each with its local name, linking to the full service page */}
      <section className='xlu-container pt-[clamp(2rem,6vh,4rem)]'>
        <RevealTitle lines={['Everything your business', 'needs to grow.']} reduced={reduced} className='text-[clamp(2.2rem,4.4vw,3.75rem)]' />
        <div className='mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
          {SERVICES.map((s, i) => (
            <motion.div key={s.href} {...rise(reduced, (i % 3) * 0.08)}>
              <Link href={s.href} className='group flex h-full flex-col rounded-[22px] border border-white/10 bg-[#111119] p-6 transition-colors duration-500 hover:border-white/30 md:p-7'>
                <span className='flex items-center justify-between gap-4'>
                  <span className='flex items-center gap-2 text-[12px] uppercase tracking-[0.25em] text-white/50'><span className='h-2 w-2 rounded-full' style={{ background: s.color }} />{s.name}</span>
                  <Arrow />
                </span>
                <h3 className='mt-8 text-[clamp(1.35rem,1.8vw,1.6rem)] font-medium leading-tight tracking-[-0.03em] text-white' style={HEADING}>{s.title}</h3>
                <p className='mt-3 text-[15px] leading-relaxed text-white/55'>{s.line}</p>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Real work */}
      <section className='xlu-container pt-[clamp(4rem,10vh,7rem)]'>
        <div className='flex flex-wrap items-end justify-between gap-4'>
          <RevealTitle lines={['Built in Coimbatore.']} reduced={reduced} className='text-[clamp(2.2rem,4.4vw,3.75rem)]' />
          <Link href='/work' className='group inline-flex items-center gap-2 text-[15px] text-white/75 hover:text-white'>All projects <span className='transition-transform duration-500 group-hover:translate-x-1'>→</span></Link>
        </div>
        <div className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {work.map((w, i) => (
            <motion.a key={w.client} href={w.url} target='_blank' rel='noopener noreferrer' initial={{ opacity: 0, y: reduced ? 0 : 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.9, ease: EASE, delay: (i % 3) * 0.08 }} className='group overflow-hidden rounded-[22px] border border-white/10 bg-[#111119] transition-colors duration-500 hover:border-white/30'>
              <div className='relative aspect-[4/3] overflow-hidden'>
                <Image src={w.image} alt={`${w.client} ${w.solution.toLowerCase()} by XLEVELSUP`} fill sizes='(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw' className='object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]' />
              </div>
              <div className='flex items-end justify-between gap-4 p-5'>
                <span>
                  <span className='block text-[17px] font-medium text-white' style={HEADING}>{w.client}</span>
                  <span className='block text-[13px] text-white/50'>{w.solution}</span>
                </span>
                <span className='text-right'>
                  <span className='block text-[20px] font-medium leading-none' style={{ ...HEADING, backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{w.result}</span>
                  <span className='block text-[12px] text-white/50'>{w.resultLabel}</span>
                </span>
              </div>
            </motion.a>
          ))}
        </div>
      </section>

      {/* Office */}
      <section className='mt-[clamp(4rem,10vh,7rem)]' style={{ background: VIOLET, color: INK }}>
        <div className='xlu-container grid gap-10 py-[clamp(4rem,10vh,7rem)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end'>
          <div>
            <p className='mb-6 text-[11px] font-medium uppercase tracking-[0.3em] opacity-80'>Meet us in person</p>
            <h2 className='max-w-[18ch] text-[clamp(2rem,4.2vw,3.75rem)] font-medium leading-[1.02] tracking-[-0.045em]' style={HEADING}>Talk to the team that builds it, face to face.</h2>
          </div>
          <div className='space-y-5 text-[16px]'>
            <p><span className='block text-[12px] uppercase tracking-[0.25em] opacity-80'>Office</span>2nd floor, 178 A, Ramachandra Rd,<br />R.S. Puram, Coimbatore 641002</p>
            <p><span className='block text-[12px] uppercase tracking-[0.25em] opacity-80'>Call</span><a href='tel:+919047055888' className='underline decoration-black/30 underline-offset-4'>+91 90470 55888</a></p>
            <p><span className='block text-[12px] uppercase tracking-[0.25em] opacity-80'>Email</span><a href='mailto:hello@xlevelsup.com' className='underline decoration-black/30 underline-offset-4'>hello@xlevelsup.com</a></p>
            <a href={MAPS_HREF} target='_blank' rel='noopener noreferrer' className='group inline-flex h-12 items-center gap-3 rounded-full bg-[#0C0C13] pl-6 pr-1.5 text-[15px] font-medium text-white transition-transform duration-300 hover:-translate-y-0.5'>
              Open in Google Maps
              <span className='grid h-9 w-9 place-items-center rounded-full bg-white text-[#0C0C13] transition-transform duration-500 group-hover:rotate-45'>↗</span>
            </a>
          </div>
        </div>
      </section>

      {/* FAQ (also sent to Google as FAQ structured data by the page) */}
      <section className='xlu-container pt-[clamp(4rem,10vh,7rem)]'>
        <RevealTitle lines={['Questions, answered.']} reduced={reduced} className='text-[clamp(2.2rem,4.4vw,3.75rem)]' />
        <div className='mt-10 divide-y divide-white/10 border-y border-white/10'>
          {FAQS.map((f) => (
            <details key={f.q} className='group py-5'>
              <summary className='flex cursor-pointer list-none items-center justify-between gap-6 text-[clamp(1.05rem,1.4vw,1.25rem)] font-medium text-white [&::-webkit-details-marker]:hidden' style={HEADING}>
                {f.q}
                <span className='grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 text-white/70 transition-transform duration-300 group-open:rotate-45'>+</span>
              </summary>
              <p className='mt-3 max-w-[70ch] text-[15px] leading-relaxed text-white/60'>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Closing */}
      <section className='xlu-container py-[clamp(4rem,10vh,7rem)]'>
        <motion.div {...rise(reduced)} className='flex flex-col items-start justify-between gap-8 rounded-[32px] border border-white/10 bg-[#111119] p-8 md:flex-row md:items-end md:p-12'>
          <h2 className='text-[clamp(2.2rem,4.6vw,4rem)] font-medium leading-[0.98] tracking-[-0.045em] text-white' style={HEADING}>Let’s grow your<br /><span style={{ backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>business, together.</span></h2>
          <Link href='/contact' className='group inline-flex h-12 shrink-0 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
            Let’s Build Together
            <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
          </Link>
        </motion.div>
      </section>
    </main>
  );
}
