'use client';

// Statement panel: a violet panel grows to full width as it scrolls in, the sentence lights up word by word with scroll, and client names sit underneath as a quiet logo row.
import { useRef } from 'react';
import { m as motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { HEADING, rise } from './landing';

const STATEMENT = 'We brand, build, automate and market businesses that want to grow.';
const CLIENTS = ['Wanderingkite', 'Sakthi Chains', 'Alusea', 'MeetMyPets', 'Nihaa Jewels', 'TagMyTaxi', 'Studio OS', 'Pratyagra Silks', 'Kandangi Sarees', 'Rajendra Glass House', 'Astrosara'];
const INK = '#0C0C13';

function Word({ word, i, n, p }: { word: string; i: number; n: number; p: MotionValue<number> }) {
  // Unlit words start at 0.6, not lower: ink at 60% on the violet still passes the 3:1 contrast needed for large text.
  const opacity = useTransform(p, [i / n, (i + 1) / n], [0.6, 1]);
  return <motion.span className='inline-block whitespace-pre' style={{ opacity }}>{word} </motion.span>;
}

export default function SocialProof() {
  const reduced = useReducedMotion() ?? false;
  const section = useRef<HTMLElement>(null);
  const text = useRef<HTMLParagraphElement>(null);
  // Panel: inset card with rounded corners → full-bleed as the section reaches the top.
  const { scrollYProgress: enter } = useScroll({ target: section, offset: ['start end', 'start 0.15'] });
  const inset = useTransform(enter, [0, 1], reduced ? ['0px', '0px'] : ['clamp(12px, 3vw, 40px)', '0px']);
  const radius = useTransform(enter, [0, 1], reduced ? [0, 0] : [40, 0]);
  // Words light up while the sentence crosses the screen.
  const { scrollYProgress: read } = useScroll({ target: text, offset: ['start 0.85', 'end 0.45'] });
  const words = STATEMENT.split(' ');

  return (
    <section ref={section} className='xlu relative' style={{ background: 'transparent' }} aria-label='What XLEVELSUP does'>
      <motion.div style={{ marginInline: inset }}>
        <motion.div className='overflow-hidden' style={{ borderRadius: radius, background: '#A78BFA', color: INK }}>
          <div className='xlu-container flex flex-col justify-center py-[clamp(3.5rem,9vh,6rem)] lg:min-h-[70svh]'>
            <p ref={text} className='mx-auto max-w-[22ch] text-center text-[clamp(2rem,4.6vw,4.25rem)] font-medium leading-[1.05] tracking-[-0.04em]' style={HEADING}>
              {reduced ? STATEMENT : words.map((w, i) => <Word key={i} word={w} i={i} n={words.length} p={read} />)}
            </p>

            {/* Clients, quiet and small */}
            <motion.div {...rise(reduced, 0.1)} className='mt-[clamp(2.5rem,6vh,4rem)]'>
              <p className='mb-6 text-center text-[11px] uppercase tracking-[0.3em] opacity-80'>Trusted by Brands That Think Bigger</p>
              <ul className='mx-auto flex max-w-[1000px] flex-wrap items-center justify-center gap-x-10 gap-y-4'>
                {CLIENTS.map((c) => (
                  <li key={c} className='text-[15px] font-semibold tracking-[-0.01em] opacity-80 transition-opacity duration-300 hover:opacity-100 md:text-[17px]' style={HEADING}>{c}</li>
                ))}
              </ul>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
