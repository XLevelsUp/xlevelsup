'use client';

// Section title revealed line by line; the last line is in the brand gradient. The h2 watches the viewport because masked lines are clipped.
import type { CSSProperties } from 'react';
import { m as motion } from 'framer-motion';
import { EASE, GRADIENT_TEXT, HEADING } from './landing';

// accent styles the last line (gradient by default); pass e.g. { color: '#fff' } on coloured backgrounds, and a text colour class for the rest.
export default function RevealTitle({ lines, reduced, className = '', accent = GRADIENT_TEXT }: { lines: string[]; reduced: boolean; className?: string; accent?: CSSProperties }) {
  return (
    <motion.h2 initial='hidden' whileInView='show' viewport={{ once: true, amount: 0.5 }} className={`font-medium leading-[0.95] tracking-[-0.05em] ${/(^|\s)text-\[#|(^|\s)text-(white|black)/.test(className) ? '' : 'text-white'} ${className}`} style={HEADING}>
      {lines.map((line, i) => (
        <span key={line} className='block overflow-hidden pb-[0.08em]'>
          <motion.span className='block' variants={{ hidden: { y: reduced ? 0 : '105%', opacity: reduced ? 0 : 1 }, show: { y: '0%', opacity: 1, transition: { duration: 1.1, ease: EASE, delay: 0.05 + i * 0.1 } } }}>
            {i === lines.length - 1 ? <span style={accent}>{line}</span> : line}
          </motion.span>
        </span>
      ))}
    </motion.h2>
  );
}
