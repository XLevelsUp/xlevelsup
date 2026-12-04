'use client';

// /support for existing clients: live open/closed status, three direct channels, response times as a timeline, the support form beside a violet office card. One section gap everywhere (S).
import { useSyncExternalStore, type ReactNode } from 'react';
import Link from 'next/link';
import { m as motion, useReducedMotion } from 'framer-motion';
import ContactForm from '@/components/ContactForm';
import { EASE, Eyebrow, GRADIENT, HEADING, rise } from '@/components/sections/landing';
import RevealTitle from '@/components/sections/RevealTitle';

const VIOLET = '#A78BFA';
const INK = '#0C0C13';
const S = 'clamp(4rem,10vh,7rem)'; // the one gap between sections

const PHONE_DISPLAY = '+91 90470 55888';
const PHONE_HREF = 'tel:+919047055888';
const EMAIL = 'hello@xlevelsup.com';
const WHATSAPP_HREF = 'https://wa.me/919047055888';
const MAPS_HREF = 'https://www.google.com/maps/search/?api=1&query=XLEVELSUP+Ramachandra+Rd+R.S.+Puram+Coimbatore+641002';

const CHANNELS = [
  { label: 'Call us', value: PHONE_DISPLAY, note: 'Fastest in office hours', href: PHONE_HREF, icon: 'M5 4h3l2 5-2.5 1.5a11 11 0 005 5L14 13l5 2v3a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z' },
  { label: 'WhatsApp', value: PHONE_DISPLAY, note: 'Send screenshots & files', href: WHATSAPP_HREF, icon: 'M20 12a8 8 0 01-11.8 7L4 20l1-4.2A8 8 0 1120 12zM9 10.5c.5 2 2 3.5 4.5 4.5' },
  { label: 'Email', value: EMAIL, note: 'Best for detailed issues', href: `mailto:${EMAIL}`, icon: 'M4 6h16v12H4zM4 7l8 6 8-6' },
];

// Public commitments: position = how far along the 2-business-day track the reply lands.
const SLA = [
  { level: 'Urgent', window: '4 business hours', detail: 'Site down, payments failing, live campaign broken.', at: 22, color: '#22D3EE' },
  { level: 'Normal', window: '1 business day', detail: 'Bugs, change requests, anything blocking you.', at: 55, color: '#A855F7' },
  { level: 'Low', window: '2 business days', detail: 'Questions, advice, future ideas.', at: 92, color: '#9ca3af' },
];

/** Open right now? Mon–Fri, 9:00–18:00 in India (IST). Null during SSR so the badge renders only on the client. */
function useOpenNow() {
  return useSyncExternalStore(
    (cb) => {
      const t = setInterval(cb, 60_000);
      return () => clearInterval(t);
    },
    () => {
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date());
      const day = parts.find((p) => p.type === 'weekday')?.value ?? '';
      const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
      return !['Sat', 'Sun'].includes(day) && hour >= 9 && hour < 18;
    },
    () => null,
  );
}

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return <svg width={size} height={size} viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d={d} /></svg>;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className='border-t border-black/15 py-4'>
      <p className='text-[11px] font-medium uppercase tracking-[0.25em] opacity-80'>{label}</p>
      <div className='mt-1.5 text-[16px] font-medium' style={HEADING}>{children}</div>
    </div>
  );
}

export default function SupportView() {
  const reduced = useReducedMotion() ?? false;
  const open = useOpenNow();

  return (
    <main className='xlu relative -mt-20 overflow-x-clip' style={{ background: INK }}>
      {/* Hero: status, title, and the three ways to reach a human */}
      <section className='xlu-container grid items-center gap-12 pt-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16'>
        <div>
          <div className='flex flex-wrap items-center gap-3'>
            <Eyebrow>Client support</Eyebrow>
            {open !== null && (
              <span className={`flex items-center gap-2 rounded-full px-3 py-1 text-[12px] font-medium ${open ? 'bg-[#4ade80]/15 text-[#4ade80]' : 'bg-white/[0.06] text-white/60'}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${open ? 'animate-pulse bg-[#4ade80]' : 'bg-white/40'}`} />
                {open ? 'Open now' : 'Closed · back 9 AM IST'}
              </span>
            )}
          </div>
          <RevealTitle instant lines={['Need a hand?', 'We’re here.']} reduced={reduced} className='mt-5 text-[clamp(2.8rem,5.6vw,5rem)]' />
          <p className='xlu-rise-in mt-6 max-w-[34ch] text-[17px] leading-relaxed text-white/60' style={{ ...HEADING, animationDelay: '0.25s' }}>Talk to the team that built your system. No tickets, no bots.</p>
          <p className='xlu-rise-in mt-4 text-[14px] text-white/55' style={{ animationDelay: '0.3s' }}>Mon – Fri · 9:00 AM – 6:00 PM IST · English, Tamil</p>
        </div>

        <div className='space-y-3'>
          {CHANNELS.map((c, i) => (
            <motion.a
              key={c.label}
              href={c.href}
              {...(c.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              initial={{ opacity: 0, x: reduced ? 0 : 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.9, ease: EASE, delay: 0.15 + i * 0.1 }}
              className='group flex items-center gap-5 rounded-[24px] border border-white/[0.08] bg-[#111119] p-5 transition-all duration-500 hover:-translate-y-0.5 hover:border-white/25'
            >
              <span className='grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-[#07070B] transition-transform duration-500 group-hover:-rotate-6' style={{ background: i === 1 ? '#25D366' : GRADIENT }}>
                <Icon d={c.icon} size={24} />
              </span>
              <span className='min-w-0 flex-1'>
                <span className='block text-[12px] uppercase tracking-[0.2em] text-white/55'>{c.label}</span>
                <span className='mt-0.5 block truncate text-[clamp(17px,1.7vw,22px)] font-medium text-white' style={HEADING}>{c.value}</span>
                <span className='block text-[13px] text-white/50'>{c.note}</span>
              </span>
              <span className='grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/15 text-white/70 transition-all duration-500 group-hover:rotate-45 group-hover:border-white group-hover:bg-white group-hover:text-[#07070B]'>↗</span>
            </motion.a>
          ))}
        </div>
      </section>

      {/* Response times as a timeline: where on the clock each kind of request gets its reply */}
      <section className='xlu-container' style={{ paddingTop: S }}>
        <RevealTitle lines={['When you’ll hear back.']} reduced={reduced} className='text-[clamp(2.2rem,4.2vw,3.75rem)]' />
        <div className='mt-10 rounded-[28px] border border-white/[0.08] bg-[#111119] p-6 md:p-10'>
          {/* Track */}
          <div className='relative hidden h-24 md:block'>
            <span className='absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-white/10' />
            <motion.span className='absolute left-0 top-1/2 h-[3px] w-full origin-left -translate-y-1/2 rounded-full' style={{ background: GRADIENT }} initial={{ scaleX: reduced ? 1 : 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 1.6, ease: EASE }} />
            <span className='absolute left-0 top-[calc(50%+14px)] text-[12px] text-white/55'>You get in touch</span>
            {SLA.map((s, i) => (
              <motion.span key={s.level} className='absolute top-1/2 -translate-x-1/2 -translate-y-1/2' style={{ left: `${s.at}%` }} initial={{ opacity: 0, scale: 0.4 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 0.6, ease: EASE, delay: 0.5 + i * 0.35 }}>
                <span className='block h-6 w-6 rounded-full border-4 border-[#111119]' style={{ background: s.color, boxShadow: `0 0 20px ${s.color}` }} />
                <span className='absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-semibold text-[#07070B]' style={{ background: s.color }}>{s.level}</span>
              </motion.span>
            ))}
          </div>
          {/* Details */}
          <div className='grid gap-6 md:mt-6 md:grid-cols-3'>
            {SLA.map((s, i) => (
              <motion.div key={s.level} {...rise(reduced, 0.2 + i * 0.08)} className='border-t-2 pt-4' style={{ borderColor: s.color }}>
                <p className='text-[12px] font-semibold uppercase tracking-[0.2em]' style={{ color: s.color }}>{s.level}</p>
                <p className='mt-2 text-[clamp(24px,2.4vw,32px)] font-medium leading-none tracking-[-0.03em] text-white' style={HEADING}>{s.window}</p>
                <p className='mt-2 text-[14px] text-white/55'>{s.detail}</p>
              </motion.div>
            ))}
          </div>
          <p className='mt-8 text-[13px] text-white/55'>Business hours, Monday to Friday. Tell us which one applies when you get in touch.</p>
        </div>
      </section>

      {/* Raise a request + where we are */}
      <section className='xlu-container grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]' style={{ paddingTop: S }}>
        <motion.div {...rise(reduced)} className='rounded-[28px] border border-white/[0.08] bg-[#111119] p-6 md:p-10'>
          <h2 className='text-[clamp(1.9rem,3.2vw,2.75rem)] font-medium leading-none tracking-[-0.04em] text-white' style={HEADING}>Raise a request.</h2>
          <p className='mt-3 text-[15px] text-white/55'>Urgent? Call, it&apos;s faster.</p>
          <div className='mt-8'><ContactForm variant='support' /></div>
        </motion.div>

        <motion.div {...rise(reduced, 0.1)} className='overflow-hidden rounded-[28px]' style={{ background: VIOLET, color: INK }}>
          {/* Stylised map with a pulsing pin */}
          <a href={MAPS_HREF} target='_blank' rel='noopener noreferrer' aria-label='Open our office in Google Maps' className='group relative block h-52 overflow-hidden' style={{ backgroundColor: '#9b7df5', backgroundImage: 'linear-gradient(rgba(12,12,19,0.10) 2px, transparent 2px), linear-gradient(90deg, rgba(12,12,19,0.10) 2px, transparent 2px)', backgroundSize: '44px 44px' }}>
            <span className='absolute left-[-10%] top-[58%] h-6 w-[130%] -rotate-12 bg-white/35' />
            <span className='absolute left-[38%] top-[-10%] h-[130%] w-5 rotate-6 bg-white/30' />
            <span className='absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full'>
              <span className='absolute left-1/2 top-[85%] h-10 w-10 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-[#0C0C13]/25' />
              <svg width='42' height='52' viewBox='0 0 24 30' className='relative drop-shadow-[0_8px_12px_rgba(12,12,19,0.35)] transition-transform duration-500 group-hover:-translate-y-1' aria-hidden='true'><path d='M12 0a10 10 0 0110 10c0 7.5-10 19-10 19S2 17.5 2 10A10 10 0 0112 0z' fill='#0C0C13' /><circle cx='12' cy='10' r='4' fill='#A78BFA' /></svg>
            </span>
            <span className='absolute bottom-3 right-3 rounded-full bg-[#0C0C13] px-3 py-1.5 text-[12px] font-medium text-white'>Open in Maps ↗</span>
          </a>
          <div className='p-6 md:p-8'>
            <p className='text-[clamp(1.6rem,2.4vw,2.1rem)] font-medium leading-none tracking-[-0.04em]' style={HEADING}>Visit us.</p>
            <p className='mt-1 text-[13px] opacity-80'>XLEVELSUP Technologies Private Limited</p>
            <div className='mt-5'>
              <Row label='Office'>2nd floor, 178 A, Ramachandra Rd,<br />R.S. Puram, Coimbatore 641002</Row>
              <Row label='Hours'>Mon – Fri · 9:00 AM – 6:00 PM IST</Row>
              <Row label='Languages'>English, Tamil</Row>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Not a client yet */}
      <section className='xlu-container' style={{ paddingTop: S, paddingBottom: S }}>
        <motion.div {...rise(reduced)} className='flex flex-wrap items-center justify-between gap-6 rounded-[28px] border border-white/[0.08] bg-[#111119] p-6 md:p-8'>
          <p className='text-[clamp(1.4rem,2.2vw,1.9rem)] font-medium tracking-[-0.03em] text-white' style={HEADING}>Not a client yet?</p>
          <Link href='/contact' className='group inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
            Start a new enquiry
            <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
          </Link>
        </motion.div>
      </section>
    </main>
  );
}
