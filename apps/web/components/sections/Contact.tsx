'use client';

// Closing contact: big headline + direct lines on the left, the (unchanged) ContactForm on a panel on the right, over a slowly turning glow.
import { m as motion, useReducedMotion } from 'framer-motion';
import ContactForm from '../ContactForm';
import { Eyebrow, HEADING, rise } from './landing';
import RevealTitle from './RevealTitle';

const LINES = [
  { label: 'Email', value: 'hello@xlevelsup.com', href: 'mailto:hello@xlevelsup.com' },
  { label: 'Call', value: '+91 90470 55888', href: 'tel:+919047055888' },
  { label: 'Book a call', value: 'Free 30-min growth audit', href: 'https://cal.com/pranesh-s-zomkol/growth-audit' },
];

export default function Contact() {
  const reduced = useReducedMotion() ?? false;
  return (
    <section className='xlu relative isolate overflow-hidden py-[clamp(2.5rem,6vh,4.5rem)]' style={{ background: 'transparent' }} id='contact'>
      {/* Turning glow */}
      <div aria-hidden className='pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[60rem] w-[60rem] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 motion-reduce:animate-none lg:animate-[spin_40s_linear_infinite]' style={{ background: 'radial-gradient(circle at 35% 40%, rgba(34,211,238,0.35), transparent 45%), radial-gradient(circle at 65% 60%, rgba(168,85,247,0.4), transparent 45%)' }} />

      <div className='xlu-container grid items-start gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-16'>
        <div>
          <motion.div {...rise(reduced)} className='inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] px-4 py-1.5'>
            <span className='relative flex h-2 w-2'>
              <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4ade80] opacity-70 motion-reduce:animate-none' />
              <span className='relative inline-flex h-2 w-2 rounded-full bg-[#4ade80]' />
            </span>
            <span className='text-[12px] text-white/65'>Open to New Possibilities</span>
          </motion.div>
          <RevealTitle lines={["Let's Create ", "Something Extraordinary."]} reduced={reduced} className='mt-5 text-[clamp(2.4rem,5.2vw,4.5rem)]' />

          <ul className='mt-9 max-w-[30rem]'>
            {LINES.map((l, i) => (
              <motion.li key={l.label} {...rise(reduced, 0.1 + i * 0.06)} className='border-t border-white/[0.08] last:border-b'>
                <a href={l.href} target={l.href.startsWith('http') ? '_blank' : undefined} rel={l.href.startsWith('http') ? 'noopener noreferrer' : undefined} className='group flex items-center justify-between gap-4 py-4'>
                  <span>
                    <span className='block text-[11px] uppercase tracking-[0.25em] text-white/55'>{l.label}</span>
                    <span className='mt-1 block text-lg text-white/85 transition-colors group-hover:text-white md:text-xl' style={HEADING}>{l.value}</span>
                  </span>
                  <span aria-hidden className='grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 text-white/70 transition-all duration-500 group-hover:rotate-45 group-hover:border-white group-hover:bg-white group-hover:text-[#07070B]'>↗</span>
                </a>
              </motion.li>
            ))}
          </ul>
        </div>

        <motion.div {...rise(reduced, 0.15)} className='relative rounded-[28px] border border-white/10 bg-[#101018]/80 p-6 shadow-[0_40px_120px_-40px_rgba(168,85,247,0.45)] backdrop-blur-xl md:p-7 [&_input]:py-2.5 [&_select]:py-2.5 [&_label]:mb-1.5 [&_label]:text-[13px] [&_form]:space-y-4'>
          <Eyebrow className='mb-6'>Let’s Build Together</Eyebrow>
          <ContactForm />
        </motion.div>
      </div>
    </section>
  );
}
