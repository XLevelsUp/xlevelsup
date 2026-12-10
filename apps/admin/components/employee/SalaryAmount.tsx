'use client';

/**
 * A salary figure that stays blurred until tapped, so it isn't on show to
 * anyone looking over a shoulder. The choice is remembered on this device.
 */
import { useEffect, useState } from 'react';
import { formatCurrency } from '@/lib/erp/utils';
import { Icon } from './icons';

const KEY = 'xlu-show-salary';

export function useSalaryVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is client-only, so the saved choice can only be read after mount.
      setVisible(localStorage.getItem(KEY) === '1');
    } catch {}
  }, []);
  const toggle = () =>
    setVisible((v) => {
      try {
        localStorage.setItem(KEY, v ? '0' : '1');
      } catch {}
      return !v;
    });
  return { visible, toggle };
}

export default function SalaryAmount({
  amount,
  className = 'text-2xl font-semibold',
  visible,
  onToggle,
}: {
  amount: number;
  className?: string;
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type='button'
      onClick={onToggle}
      aria-label={visible ? 'Hide amount' : 'Show amount'}
      className='group inline-flex items-center gap-2 text-left'
    >
      <span
        className={`tabular-nums tracking-tight text-white transition-[filter] duration-300 ${className} ${visible ? '' : 'select-none blur-md'}`}
        aria-hidden={!visible}
      >
        {formatCurrency(amount)}
      </span>
      <Icon name={visible ? 'eyeOff' : 'eye'} className='h-4 w-4 text-white/40 group-hover:text-white/70' />
    </button>
  );
}
