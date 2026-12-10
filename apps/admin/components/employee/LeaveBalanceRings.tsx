/**
 * One ring per leave type showing days left of the year's allocation. Used on
 * the dashboard and the Leave page.
 */
import Link from 'next/link';
import type { LeaveBalance } from '@/types/erp';
import { ProgressRing } from './ui';

export const LEAVE_TYPES: Record<string, { label: string; color: string }> = {
  casual: { label: 'Casual', color: '#22d3ee' },
  sick: { label: 'Sick', color: '#fb7185' },
  floater: { label: 'Floater', color: '#a78bfa' },
  earned: { label: 'Earned', color: '#fbbf24' },
  annual: { label: 'Annual', color: '#22d3ee' },
};

const ORDER = ['casual', 'sick', 'floater', 'earned'];

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export default function LeaveBalanceRings({ balances, href }: { balances: LeaveBalance[]; href?: string }) {
  let shown = balances.filter((b) => ORDER.includes(b.leave_type));
  // Older records only have the legacy "annual" balance.
  if (shown.length === 0) shown = balances.filter((b) => b.leave_type === 'annual');
  shown.sort((a, b) => ORDER.indexOf(a.leave_type) - ORDER.indexOf(b.leave_type));

  if (shown.length === 0) {
    return <p className='text-sm text-white/45'>No leave balances yet. HR sets these up at the start of the year.</p>;
  }

  return (
    <ul className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
      {shown.map((b) => {
        const t = LEAVE_TYPES[b.leave_type] ?? { label: b.leave_type, color: '#94a3b8' };
        const tile = (
          <>
            <ProgressRing value={b.remaining_days} max={b.total_allocated} size={56} stroke={5} color={t.color}>
              <span className='text-sm font-semibold tabular-nums text-white'>{fmt(b.remaining_days)}</span>
            </ProgressRing>
            <span className='min-w-0'>
              <span className='block text-sm font-medium text-white'>{t.label}</span>
              <span className='block text-xs text-white/45'>
                {fmt(b.remaining_days)} of {fmt(b.total_allocated)} left
              </span>
            </span>
          </>
        );
        const cls = 'flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3';
        return (
          <li key={b.id}>
            {href ? (
              <Link href={href} className={`${cls} transition-colors hover:border-white/15`}>
                {tile}
              </Link>
            ) : (
              <div className={cls}>{tile}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
