'use client';

// FAQ: short title + CTA on the left, compact accordion on the right. Copy lives in faq.data.ts (shared with the homepage FAQ schema).
import { useState } from 'react';
import { AnimatePresence, m as motion, useReducedMotion } from 'framer-motion';
import { scrollToContact } from '@/components/marketing/scroll';
import { EASE, Eyebrow, GRADIENT, HEADING, rise } from './landing';
import RevealTitle from './RevealTitle';
import { FAQS } from './faq.data';


export default function FAQ() {
  const reduced = useReducedMotion() ?? false;
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className='xlu relative py-[clamp(2.5rem,6vh,4.5rem)]' style={{ background: 'transparent' }} id='faq'>
      <div className='xlu-container grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20'>
        <div className='lg:sticky lg:top-28 lg:self-start'>
          <Eyebrow>FAQ</Eyebrow>
          <RevealTitle lines={['Curious? We’ve Got Answers.']} reduced={reduced} className='mt-5 text-[clamp(2.1rem,4.2vw,3.5rem)]' />
          <motion.div {...rise(reduced, 0.2)} className='mt-7'>
            <button type='button' onClick={scrollToContact} className='group inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
              Book a free growth audit
              <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
            </button>
          </motion.div>
        </div>

        <ul className='border-b border-white/[0.08]'>
          {FAQS.map((f, i) => {
            const isOpen = open === i;
            return (
              <motion.li key={f.q} {...rise(reduced, i * 0.05)} className='relative border-t border-white/[0.08]'>
                {/* Active marker */}
                <span aria-hidden className='absolute -top-px left-0 h-px transition-all duration-700' style={{ width: isOpen ? '100%' : '0%', background: GRADIENT }} />
                <h3>
                  <button type='button' onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen} aria-controls={`faq-${i}`} className='group flex w-full items-center gap-5 py-5 text-left'>
                    <span className={`w-6 shrink-0 text-[12px] tabular-nums transition-colors ${isOpen ? 'text-[#22D3EE]' : 'text-white/55'}`}>{String(i + 1).padStart(2, '0')}</span>
                    <span className={`flex-1 text-[clamp(1.05rem,1.4vw,1.3rem)] font-medium tracking-[-0.02em] transition-colors ${isOpen ? 'text-white' : 'text-white/75 group-hover:text-white'}`} style={HEADING}>{f.q}</span>
                    <span aria-hidden className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border transition-all duration-500 ${isOpen ? 'rotate-45 border-transparent bg-white text-[#07070B]' : 'border-white/15 text-white/70 group-hover:border-white/40'}`}>
                      <svg width='14' height='14' viewBox='0 0 14 14' fill='none'><path d='M7 1v12M1 7h12' stroke='currentColor' strokeWidth='1.6' strokeLinecap='round' /></svg>
                    </span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div key='a' id={`faq-${i}`} role='region' initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduced ? 0.15 : 0.45, ease: EASE }} className='overflow-hidden'>
                      <p className='max-w-[56ch] pb-5 pl-11 leading-relaxed text-white/60'>{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
