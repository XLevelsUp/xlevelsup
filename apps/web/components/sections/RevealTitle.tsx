'use client';

// Section title revealed line by line; the last line is in the brand gradient. The h2 watches the viewport because masked lines are clipped.
import type { CSSProperties } from 'react';
import { m as motion } from 'framer-motion';
import { EASE, GRADIENT_TEXT, HEADING } from './landing';

// accent styles the last line (gradient by default); pass e.g. { color: '#fff' } on coloured backgrounds, and a text colour class for the rest. Pass as='h1' for a page's main heading.
// instant: for hero titles already on screen at load. The same reveal runs in CSS (globals.css .xlu-line-in), so it starts at first paint instead of after hydration.
export default function RevealTitle({ lines, reduced, className = '', accent = GRADIENT_TEXT, as = 'h2', instant = false }: { lines: string[]; reduced: boolean; className?: string; accent?: CSSProperties; as?: 'h1' | 'h2'; instant?: boolean }) {
  const cls = `font-medium leading-[0.95] tracking-[-0.05em] ${/(^|\s)text-\[#|(^|\s)text-(white|black)/.test(className) ? '' : 'text-white'} ${className}`;
  const text = (line: string, i: number) => (i === lines.length - 1 ? <span style={accent}>{line}</span> : line);

  if (instant) {
    const Static = as;
    return (
      <Static className={cls} style={HEADING}>
        {lines.map((line, i) => (
          <span key={line} className='block overflow-hidden pb-[0.08em]'>
            <span className='xlu-line-in block' style={{ animationDelay: `${0.05 + i * 0.1}s` }}>{text(line, i)}</span>
          </span>
        ))}
      </Static>
    );
  }

  const Tag = as === 'h1' ? motion.h1 : motion.h2;
  return (
    <Tag initial='hidden' whileInView='show' viewport={{ once: true, amount: 0.5 }} className={cls} style={HEADING}>
      {lines.map((line, i) => (
        <span key={line} className='block overflow-hidden pb-[0.08em]'>
          <motion.span className='block' variants={{ hidden: { y: reduced ? 0 : '105%', opacity: reduced ? 0 : 1 }, show: { y: '0%', opacity: 1, transition: { duration: 1.1, ease: EASE, delay: 0.05 + i * 0.1 } } }}>
            {text(line, i)}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
