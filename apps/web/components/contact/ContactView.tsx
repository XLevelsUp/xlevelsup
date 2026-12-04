'use client';

// /contact for new enquiries: a big statement with the email front and centre, the enquiry form beside what happens next, and a violet office card. One section gap everywhere (S).
import { useState } from 'react';
import Link from 'next/link';
import { m as motion, useReducedMotion } from 'framer-motion';
import ContactForm from '@/components/ContactForm';
import { EASE, Eyebrow, GRADIENT, GRADIENT_TEXT, HEADING, rise } from '@/components/sections/landing';
import RevealTitle from '@/components/sections/RevealTitle';

const VIOLET = '#A78BFA';
const INK = '#0C0C13';
const S = 'clamp(4rem,10vh,7rem)'; // the one gap between sections

const EMAIL = 'hello@xlevelsup.com';
const PHONE_DISPLAY = '+91 90470 55888';
const PHONE_HREF = 'tel:+919047055888';
const WHATSAPP_HREF = 'https://wa.me/919047055888';
const MAPS_HREF = 'https://www.google.com/maps/search/?api=1&query=XLEVELSUP+Ramachandra+Rd+R.S.+Puram+Coimbatore+641002';

const NEXT = [
  { title: 'We reply within 24 hours', note: 'A real person, not an autoresponder.', icon: 'M4 6h16v12H4zM4 7l8 6 8-6' },
  { title: 'A quick call', note: 'We listen to your goals and ask the right questions.', icon: 'M5 4h3l2 5-2.5 1.5a11 11 0 005 5L14 13l5 2v3a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z' },
  { title: 'A clear plan and quote', note: 'Scope, timeline and price. No surprises.', icon: 'M9 12l2 2 4-4M7 3h10a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2z' },
];

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return <svg width={size} height={size} viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d={d} /></svg>;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className='border-t border-black/15 py-4'>
      <p className='text-[11px] font-medium uppercase tracking-[0.25em] opacity-80'>{label}</p>
      <div className='mt-1.5 text-[16px] font-medium' style={HEADING}>{children}</div>
    </div>
  );
}

/** The email as the hero's centrepiece, with a one-tap copy button. */
function BigEmail({ reduced }: { reduced: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(EMAIL).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }).catch(() => {});
  };
  return (
    <div className='xlu-rise-in mt-10 flex flex-wrap items-center gap-4' style={{ animationDelay: '0.3s' }}>
      <a href={`mailto:${EMAIL}`} className='group relative text-[clamp(1.9rem,6vw,5rem)] font-medium leading-none tracking-[-0.04em] text-white' style={HEADING}>
        {EMAIL}
        <span className='absolute -bottom-2 left-0 h-[3px] w-full origin-left scale-x-0 rounded-full transition-transform duration-700 group-hover:scale-x-100' style={{ background: GRADIENT, transitionTimingFunction: 'cubic-bezier(0.16,1,0.3,1)' }} />
      </a>
      <button type='button' onClick={copy} className='inline-flex h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-[14px] text-white/75 transition-colors duration-300 hover:border-white hover:text-white' aria-live='polite'>
        {copied ? '✓ Copied' : 'Copy'}
      </button>
    </div>
  );
}

export default function ContactView() {
  const reduced = useReducedMotion() ?? false;

  return (
    <main className='xlu relative -mt-20 overflow-x-clip' style={{ background: INK }}>

      {/* Hero: short statement, the email big, the quick channels as pills */}
      <section className='xlu-container pt-32'>
        <Eyebrow>Contact</Eyebrow>
        <RevealTitle instant lines={['Got a project?', 'Let’s talk.']} reduced={reduced} className='mt-5 text-[clamp(2.8rem,7vw,6.5rem)]' />
        <BigEmail reduced={reduced} />
        <div className='xlu-rise-in mt-8 flex flex-wrap gap-3' style={{ animationDelay: '0.4s' }}>
          <a href={PHONE_HREF} className='group inline-flex h-12 items-center gap-3 rounded-full border border-white/12 bg-[#111119] pl-2 pr-5 text-[15px] text-white transition-colors duration-300 hover:border-white/30'>
            <span className='grid h-8 w-8 place-items-center rounded-full text-[#07070B]' style={{ background: GRADIENT }}><Icon d={NEXT[1].icon} size={16} /></span>
            {PHONE_DISPLAY}
          </a>
          <a href={WHATSAPP_HREF} target='_blank' rel='noopener noreferrer' className='inline-flex h-12 items-center gap-3 rounded-full border border-white/12 bg-[#111119] pl-2 pr-5 text-[15px] text-white transition-colors duration-300 hover:border-white/30'>
            <span className='grid h-8 w-8 place-items-center rounded-full bg-[#25D366] text-[#07070B]'><Icon d='M20 12a8 8 0 01-11.8 7L4 20l1-4.2A8 8 0 1120 12zM9 10.5c.5 2 2 3.5 4.5 4.5' size={16} /></span>
            WhatsApp us
          </a>
        </div>
      </section>

      {/* Enquiry form beside what happens after you hit send */}
      <section className='xlu-container grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]' style={{ paddingTop: S }}>
        <motion.div {...rise(reduced)} className='rounded-[28px] border border-white/[0.08] bg-[#111119] p-6 md:p-10'>
          <h2 className='text-[clamp(1.9rem,3.2vw,2.75rem)] font-medium leading-none tracking-[-0.04em] text-white' style={HEADING}>Tell us about <span style={GRADIENT_TEXT}>it.</span></h2>
          <p className='mt-3 text-[15px] text-white/55'>Two minutes. We&apos;ll take it from there.</p>
          <div className='mt-8'><ContactForm /></div>
        </motion.div>

        <motion.div {...rise(reduced, 0.1)} className='flex flex-col rounded-[28px] border border-white/[0.08] bg-[#111119] p-6 md:p-10'>
          <p className='text-[12px] font-medium uppercase tracking-[0.25em] text-white/55'>What happens next</p>
          <ol className='relative mt-8 space-y-8'>
            <motion.span aria-hidden className='absolute bottom-6 left-[23px] top-6 w-[2px] origin-top rounded-full' style={{ background: GRADIENT }} initial={{ scaleY: reduced ? 1 : 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 1.4, ease: EASE }} />
            {NEXT.map((n, i) => (
              <motion.li key={n.title} className='relative flex gap-5' initial={{ opacity: 0, x: reduced ? 0 : 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 0.7, ease: EASE, delay: 0.3 + i * 0.3 }}>
                <span className='relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/10 bg-[#0C0C13] text-white'><Icon d={n.icon} /></span>
                <span className='pt-1'>
                  <span className='block text-[clamp(18px,1.6vw,21px)] font-medium text-white' style={HEADING}>{n.title}</span>
                  <span className='mt-1 block text-[14px] text-white/55'>{n.note}</span>
                </span>
              </motion.li>
            ))}
          </ol>
          <Link href='/support' className='group mt-10 flex items-center lg:mt-auto justify-between gap-4 rounded-2xl border border-white/[0.08] p-4 text-[14px] text-white/70 transition-colors duration-300 hover:border-white/25 hover:text-white'>
            Already a client? Get support
            <span className='transition-transform duration-500 group-hover:rotate-45'>↗</span>
          </Link>
        </motion.div>
      </section>

      {/* Where we are: violet card with a stylised map */}
      <section className='xlu-container' style={{ paddingTop: S, paddingBottom: S }}>
        <motion.div {...rise(reduced)} className='grid overflow-hidden rounded-[28px] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]' style={{ background: VIOLET, color: INK }}>
          <a href={MAPS_HREF} target='_blank' rel='noopener noreferrer' aria-label='Open our office in Google Maps' className='group relative block min-h-[260px] overflow-hidden' style={{ backgroundColor: '#9b7df5', backgroundImage: 'linear-gradient(rgba(12,12,19,0.10) 2px, transparent 2px), linear-gradient(90deg, rgba(12,12,19,0.10) 2px, transparent 2px)', backgroundSize: '44px 44px' }}>
            <span className='absolute left-[-10%] top-[58%] h-6 w-[130%] -rotate-12 bg-white/35' />
            <span className='absolute left-[38%] top-[-10%] h-[130%] w-5 rotate-6 bg-white/30' />
            <span className='absolute left-[70%] top-[-10%] h-[130%] w-3 -rotate-12 bg-white/20' />
            <span className='absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full'>
              <span className='absolute left-1/2 top-[85%] h-10 w-10 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-[#0C0C13]/25' />
              <svg width='42' height='52' viewBox='0 0 24 30' className='relative drop-shadow-[0_8px_12px_rgba(12,12,19,0.35)] transition-transform duration-500 group-hover:-translate-y-1' aria-hidden='true'><path d='M12 0a10 10 0 0110 10c0 7.5-10 19-10 19S2 17.5 2 10A10 10 0 0112 0z' fill='#0C0C13' /><circle cx='12' cy='10' r='4' fill='#A78BFA' /></svg>
            </span>
            <span className='absolute bottom-4 right-4 rounded-full bg-[#0C0C13] px-3 py-1.5 text-[12px] font-medium text-white'>Open in Maps ↗</span>
          </a>
          <div className='p-6 md:p-10'>
            <p className='text-[clamp(1.9rem,3.2vw,2.75rem)] font-medium leading-none tracking-[-0.04em]' style={HEADING}>Come say hi.</p>
            <p className='mt-2 text-[13px] opacity-80'>XLEVELSUP Technologies Private Limited</p>
            <div className='mt-6'>
              <Row label='Office'>2nd floor, 178 A, Ramachandra Rd,<br />R.S. Puram, Coimbatore 641002</Row>
              <Row label='Hours'>Mon – Fri · 9:00 AM – 6:00 PM IST</Row>
              <Row label='Languages'>English, Tamil</Row>
            </div>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
