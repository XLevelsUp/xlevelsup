'use client';

// Client voices, compact: one panel with client pills on top (auto-advancing, paused on hover or while a quote is expanded), the quote clipped to two lines with "Read more", and the person + result underneath.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, m as motion, useReducedMotion } from 'framer-motion';
import { EASE, Eyebrow, GRADIENT, GRADIENT_TEXT, HEADING } from './landing';

const VOICES = [
  { name: 'Poorani Anandakumar', company: 'Pratyagra Silks', result: '300%', resultLabel: 'online revenue in 6 months', quote: 'XLEVELSUP engineered our entire digital presence from scratch. Their technical approach to eCommerce resulted in a 300% increase in online revenue within 6 months.' },
  { name: 'Sandesh Anantha Kumar', company: 'Wanderingkite Studio', result: '2.5x', resultLabel: 'conversions', quote: 'They analyzed our workflows, optimized our tech stack, and built a high-performance platform. Page load times dropped by 70%, conversions increased by 2.5x.' },
  { name: 'Anand Kumar', company: "Sakthi Chain's", result: '8x', resultLabel: 'ROI on every campaign', quote: 'Not just marketing, growth engineering. They automated our customer acquisition, optimized our ad spend, and delivered 8x ROI on every campaign.' },
];

const SECONDS = 8; // how long each quote stays before advancing

const CSS = `
@keyframes xlu-story { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.xlu-story { transform-origin: left; animation: xlu-story ${SECONDS}s linear forwards; }
.xlu-voices:hover .xlu-story, .xlu-voices[data-expanded='true'] .xlu-story { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) { .xlu-story { animation: none; transform: scaleX(1); } }
`;

export default function Testimonials() {
  const reduced = useReducedMotion() ?? false;
  const [i, setI] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [clipped, setClipped] = useState(false); // true when the quote is longer than two lines
  const ro = useRef<ResizeObserver | null>(null);
  const v = VOICES[i];
  const go = (k: number) => {
    setExpanded(false);
    setI(k);
  };

  // Show "Read more" only when the two-line clamp actually hides text. A callback ref, because each quote is a fresh element (it fades in on change).
  const quote = useCallback((el: HTMLQuoteElement | null) => {
    ro.current?.disconnect();
    if (!el) return;
    ro.current = new ResizeObserver(() => setClipped(el.scrollHeight > el.clientHeight + 2));
    ro.current.observe(el);
  }, []);
  useEffect(() => () => ro.current?.disconnect(), []);

  return (
    <section className='xlu xlu-voices relative overflow-hidden pb-[clamp(2.5rem,6vh,4.5rem)] pt-[clamp(1.5rem,4vh,2.5rem)]' style={{ background: 'transparent' }} id='testimonials' data-expanded={expanded}>
      <style>{CSS}</style>
      <div className='xlu-container'>
        <Eyebrow>Great Partnerships. Real Stories.</Eyebrow>

        <div className='relative mt-6 overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#111119] p-6 md:p-8'>
          <span aria-hidden className='pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-30' style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.7), transparent 70%)' }} />

          {/* Client pills with story progress */}
          <div role='tablist' aria-label='Client testimonials' className='relative flex flex-wrap gap-2'>
            {VOICES.map((x, k) => (
              <button key={x.company} type='button' role='tab' aria-selected={k === i} onClick={() => go(k)} className={`relative overflow-hidden rounded-full border px-4 py-2 text-[13px] transition-colors duration-300 ${k === i ? 'border-white/20 bg-white/[0.06] text-white' : 'border-white/[0.08] text-white/50 hover:text-white/80'}`}>
                {x.company}
                {k === i && <span key={i} className='xlu-story absolute inset-x-0 bottom-0 h-[2px]' style={{ background: GRADIENT }} onAnimationEnd={() => go((i + 1) % VOICES.length)} />}
              </button>
            ))}
          </div>

          {/* Quote */}
          <AnimatePresence mode='wait'>
            <motion.figure key={i} className='relative mt-6' aria-live='polite' initial={{ opacity: 0, y: reduced ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -8 }} transition={{ duration: 0.45, ease: EASE }}>
              <blockquote ref={quote} className={`max-w-[60ch] text-[clamp(1.15rem,1.9vw,1.6rem)] font-medium leading-[1.3] tracking-[-0.02em] text-white ${expanded ? '' : 'line-clamp-2'}`} style={HEADING}>
                <span className='mr-1 text-transparent' style={GRADIENT_TEXT}>&ldquo;</span>
                {v.quote}
              </blockquote>
              {(clipped || expanded) && (
                <button type='button' onClick={() => setExpanded((e) => !e)} aria-expanded={expanded} className='mt-2 text-[13px] font-medium text-[#22D3EE] hover:text-white'>
                  {expanded ? 'Show less ↑' : 'Read more ↓'}
                </button>
              )}

              <figcaption className='mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-white/[0.08] pt-5'>
                <span className='grid h-10 w-10 place-items-center rounded-full text-[13px] font-semibold text-[#07070B]' style={{ background: GRADIENT }}>
                  {v.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                </span>
                <span>
                  <span className='block text-[14px] font-medium text-white'>{v.name}</span>
                  <span className='block text-[13px] text-white/50'>{v.company}</span>
                </span>
                <span className='ml-auto flex items-baseline gap-2 rounded-full border border-white/10 px-4 py-1.5'>
                  <span className='text-lg font-medium' style={{ ...HEADING, ...GRADIENT_TEXT }}>{v.result}</span>
                  <span className='text-[12px] text-white/55'>{v.resultLabel}</span>
                </span>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
