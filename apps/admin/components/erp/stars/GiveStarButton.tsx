'use client';

/**
 * The always-available "Give a Star" button. `floating` pins it to the corner
 * of every employee-portal page (see app/employee/layout.tsx); `inline` sits in
 * page content.
 */

import { useState } from 'react';
import GiveStarModal from './GiveStarModal';

export default function GiveStarButton({ variant = 'inline' }: { variant?: 'inline' | 'floating' }) {
  const [isOpen, setIsOpen] = useState(false);

  const className =
    variant === 'floating'
      ? 'fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold shadow-lg shadow-yellow-500/20 transition-colors'
      : 'inline-flex h-10 items-center gap-2 rounded-full bg-amber-400 px-4 text-sm font-semibold text-black transition-colors hover:bg-amber-300';

  return (
    <>
      <button type='button' onClick={() => setIsOpen(true)} className={className}>
        <span aria-hidden='true'>⭐</span> Give a Star
      </button>
      <GiveStarModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
