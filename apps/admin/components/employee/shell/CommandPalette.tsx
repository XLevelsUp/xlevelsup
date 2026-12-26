'use client';

/**
 * Ctrl/⌘+K: type to jump to a page or start a common task. Arrow keys move,
 * Enter runs, Esc closes.
 */

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, type IconName } from '../icons';
import { navFor } from './nav';

interface Command {
  id: string;
  label: string;
  hint: string;
  icon: IconName;
  keywords?: string;
  run: () => void;
}

export default function CommandPalette({
  open,
  onClose,
  freelancer,
  canManageBlog = false,
  onGiveStar,
}: {
  open: boolean;
  onClose: () => void;
  freelancer: boolean;
  canManageBlog?: boolean;
  onGiveStar: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo<Command[]>(() => {
    const go = (href: string) => () => router.push(href);
    const pages: Command[] = navFor(freelancer, canManageBlog).map((n) => ({
      id: n.href,
      label: n.label,
      hint: 'Go to page',
      icon: n.icon,
      run: go(n.href),
    }));
    if (freelancer) return pages;
    return [
      { id: 'apply-leave', label: 'Apply for leave', hint: 'Action', icon: 'plus', keywords: 'leave request time off wfh sick casual', run: go('/employee/leave#apply') },
      { id: 'regularise', label: 'Fix a missed clock-in or clock-out', hint: 'Action', icon: 'edit', keywords: 'regularise regularisation correction attendance', run: go('/employee/attendance#request') },
      { id: 'give-star', label: 'Give a star', hint: 'Action', icon: 'star', keywords: 'kudos thanks recognise', run: onGiveStar },
      { id: 'latest-payslip', label: 'Latest payslip', hint: 'Action', icon: 'download', keywords: 'salary pay slip', run: go('/employee/payslips') },
      { id: 'leaderboard', label: 'Leaderboard', hint: 'Go to page', icon: 'trophy', keywords: 'employee of the month stars ranking', run: go('/employee/leaderboard') },
      ...pages,
    ];
  }, [freelancer, canManageBlog, router, onGiveStar]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => `${c.label} ${c.keywords ?? ''}`.toLowerCase().includes(q));
  }, [commands, query]);

  // Reset each time it opens.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setQuery('');
      setIndex(0);
    }
  }

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  if (!open) return null;

  const runAt = (i: number) => {
    const cmd = results[i];
    if (!cmd) return;
    onClose();
    cmd.run();
  };

  return (
    <div className='fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]' role='dialog' aria-modal='true' aria-label='Search'>
      <button type='button' aria-label='Close' className='absolute inset-0 animate-[fadeIn_.15s_ease] bg-black/60 backdrop-blur-sm' onClick={onClose} />
      <div className='relative w-full max-w-lg animate-[popIn_.18s_cubic-bezier(.2,.8,.2,1)] overflow-hidden rounded-2xl border border-white/10 bg-[#121219] shadow-2xl'>
        <div className='flex items-center gap-3 border-b border-white/[0.07] px-4'>
          <Icon name='search' className='h-5 w-5 text-white/40' />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setIndex((i) => Math.min(results.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                runAt(index);
              }
            }}
            placeholder='Search pages and actions…'
            aria-label='Search pages and actions'
            className='h-14 flex-1 bg-transparent text-[15px] text-white placeholder:text-white/35 focus:outline-none'
          />
          <kbd className='rounded-md border border-white/10 px-1.5 py-0.5 text-[10px] text-white/40'>Esc</kbd>
        </div>
        <ul className='max-h-[50vh] overflow-y-auto p-2' role='listbox'>
          {results.length === 0 && <li className='px-3 py-6 text-center text-sm text-white/45'>Nothing matches “{query}”.</li>}
          {results.map((c, i) => (
            <li key={c.id} role='option' aria-selected={i === index}>
              <button
                type='button'
                onMouseEnter={() => setIndex(i)}
                onClick={() => runAt(i)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                  i === index ? 'bg-white/[0.07] text-white' : 'text-white/70'
                }`}
              >
                <span className='grid h-8 w-8 place-items-center rounded-lg bg-white/[0.05]'>
                  <Icon name={c.icon} className='h-4 w-4' />
                </span>
                {c.label}
                <span className='ml-auto text-xs text-white/35'>{c.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
