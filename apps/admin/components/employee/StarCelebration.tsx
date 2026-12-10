'use client';

/**
 * When the employee has received stars since they last opened this page, a
 * short burst of stars and a note saying how many are new. The last-seen
 * total is kept on this device. Skipped for reduced-motion users (the note
 * still shows).
 */
import { useEffect, useState } from 'react';

const KEY = 'xlu-stars-seen';

export default function StarCelebration({ total }: { total: number }) {
  const [fresh, setFresh] = useState(0);
  const [burst, setBurst] = useState(false);

  useEffect(() => {
    let seen: number | null = null;
    try {
      const raw = localStorage.getItem(KEY);
      seen = raw === null ? null : Number(raw);
      localStorage.setItem(KEY, String(total));
    } catch {}
    // First visit on this device: remember the total, don't celebrate.
    if (seen === null || Number.isNaN(seen) || total <= seen) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the last-seen total lives in localStorage, readable only after mount.
    setFresh(total - seen);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setBurst(true);
      const t = setTimeout(() => setBurst(false), 1800);
      return () => clearTimeout(t);
    }
  }, [total]);

  if (!fresh) return null;

  return (
    <>
      <div
        role='status'
        className='flex items-center gap-3 rounded-2xl border border-amber-300/25 bg-amber-300/[0.08] px-4 py-3 text-sm text-amber-100'
      >
        <span className='text-lg' aria-hidden>
          ✨
        </span>
        You&apos;ve received {fresh} new star{fresh === 1 ? '' : 's'} since your last visit. Nice work!
      </div>
      {burst && (
        <div aria-hidden className='pointer-events-none fixed inset-0 z-[70] grid place-items-center overflow-hidden'>
          {Array.from({ length: 18 }, (_, i) => {
            const angle = (i / 18) * Math.PI * 2;
            const dist = 140 + (i % 3) * 60;
            return (
              <span
                key={i}
                className='absolute text-2xl'
                style={
                  {
                    '--sx': `${Math.cos(angle) * dist}px`,
                    '--sy': `${Math.sin(angle) * dist}px`,
                    '--sr': `${(i % 2 ? 1 : -1) * 180}deg`,
                    animation: `starBurst 1.4s cubic-bezier(.2,.7,.2,1) ${(i % 4) * 0.05}s forwards`,
                    opacity: 0,
                  } as React.CSSProperties
                }
              >
                ⭐
              </span>
            );
          })}
        </div>
      )}
    </>
  );
}
