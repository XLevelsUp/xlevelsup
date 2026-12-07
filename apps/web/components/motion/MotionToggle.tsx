'use client';

// The site-wide pause button (WCAG 2.2.2): a round icon button in the navbar, next to the main CTA. Freezes every looping animation on the site and remembers the choice.
import { setMotionPaused, useMotionPaused } from './motionPause';

export default function MotionToggle() {
  const paused = useMotionPaused();
  const label = paused ? 'Play animations' : 'Pause animations';
  return (
    <button
      type='button'
      onClick={() => setMotionPaused(!paused)}
      aria-pressed={paused}
      aria-label={label}
      title={label}
      className='grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/[0.14] text-white/80 transition-colors duration-300 hover:border-white/40 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]'
    >
      {paused ? (
        <svg width='14' height='14' viewBox='0 0 14 14' aria-hidden='true'><path d='M4 2.5v9l7.5-4.5z' fill='currentColor' /></svg>
      ) : (
        <svg width='14' height='14' viewBox='0 0 14 14' aria-hidden='true'><rect x='3' y='2.5' width='2.6' height='9' rx='0.8' fill='currentColor' /><rect x='8.4' y='2.5' width='2.6' height='9' rx='0.8' fill='currentColor' /></svg>
      )}
    </button>
  );
}
