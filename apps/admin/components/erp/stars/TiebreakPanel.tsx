'use client';

/**
 * Finished months tied for 1st. For each, the Star Log viewer picks one of the
 * tied people and gives a reason; that extra star makes them the month's
 * single Employee of the Month. It can't be undone, so it asks to confirm.
 */

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { awardTiebreakStarAction } from '@/actions/erp/star-tiebreak';
import { confirmDialog } from '@/components/ui/ConfirmDialog';
import type { PendingTiebreak } from '@/lib/erp/stars';
import { formatMonthLabel, STAR_REASON_MAX, STAR_REASON_MIN } from '@/lib/erp/stars-rules';

function TiebreakMonth({ pending, viewerEmployeeId }: { pending: PendingTiebreak; viewerEmployeeId: number | null }) {
  const router = useRouter();
  const [receiverId, setReceiverId] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const label = formatMonthLabel(pending.month);
  const chosen = pending.contenders.find((c) => c.employeeId === receiverId);
  const reasonLength = reason.trim().length;
  const canSubmit = chosen && reasonLength >= STAR_REASON_MIN && reasonLength <= STAR_REASON_MAX && !isPending;

  const submit = async () => {
    if (!chosen) return;
    const confirmed = await confirmDialog({
      title: `Give the tie-break star to ${chosen.name}?`,
      message: `They become Employee of the Month for ${label}. This can't be undone.`,
      confirmLabel: 'Give tie-break star',
    });
    if (!confirmed) return;
    setError(null);
    startTransition(async () => {
      const result = await awardTiebreakStarAction({ month: pending.month, receiverId: chosen.employeeId, reason });
      if (result.success) {
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  };

  return (
    <div className='rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-4 space-y-3'>
      <div>
        <h3 className='font-semibold text-white'>{label}: tied for 1st on ⭐ {pending.contenders[0]?.totalStars}</h3>
        <p className='text-xs text-gray-400 mt-0.5'>
          Choose who gets the extra star. They become Employee of the Month with ⭐ {(pending.contenders[0]?.totalStars ?? 0) + 1}.
        </p>
      </div>

      <fieldset className='space-y-1.5'>
        <legend className='sr-only'>Tied for 1st in {label}</legend>
        {pending.contenders.map((c) => {
          const isSelf = c.employeeId === viewerEmployeeId;
          return (
            <label
              key={c.employeeId}
              className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm ${
                receiverId === c.employeeId ? 'border-[var(--cyan)] bg-white/5' : 'border-gray-800'
              } ${isSelf ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <span className='flex items-center gap-3'>
                <input
                  type='radio'
                  name={`tiebreak-${pending.month}`}
                  checked={receiverId === c.employeeId}
                  disabled={isSelf || isPending}
                  onChange={() => setReceiverId(c.employeeId)}
                />
                <span className='text-white'>
                  {c.name} <span className='text-xs text-gray-500'>{c.employeeCode}</span>
                  {isSelf && <span className='text-xs text-gray-500'> · you can&apos;t choose yourself</span>}
                </span>
              </span>
              <span className='text-xs text-gray-400'>{c.uniqueGivers} unique giver{c.uniqueGivers === 1 ? '' : 's'}</span>
            </label>
          );
        })}
      </fieldset>

      <div>
        <label htmlFor={`tiebreak-reason-${pending.month}`} className='block text-xs text-gray-400 mb-1'>
          Reason (kept in the Star Log only, never shown to employees)
        </label>
        <textarea
          id={`tiebreak-reason-${pending.month}`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={STAR_REASON_MAX}
          rows={2}
          disabled={isPending}
          className='w-full px-3 py-2 text-sm bg-dark-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-[var(--cyan)]'
          placeholder={`At least ${STAR_REASON_MIN} characters`}
        />
      </div>

      {error && <p className='text-sm text-red-400'>{error}</p>}

      <button
        type='button'
        onClick={submit}
        disabled={!canSubmit}
        className='px-4 py-2 text-sm rounded-lg bg-yellow-500 text-black font-semibold hover:bg-yellow-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors'
      >
        {isPending ? 'Giving…' : chosen ? `Give tie-break star to ${chosen.name.split(' ')[0]}` : 'Give tie-break star'}
      </button>
    </div>
  );
}

export default function TiebreakPanel({
  pending,
  viewerEmployeeId,
}: {
  pending: PendingTiebreak[];
  viewerEmployeeId: number | null;
}) {
  if (pending.length === 0) return null;
  return (
    <section className='bg-[#1a1a1a] border border-yellow-500/40 rounded-lg p-4 sm:p-6 space-y-4'>
      <div>
        <h2 className='text-lg font-bold text-white'>Employee of the Month: tie to settle</h2>
        <p className='text-xs text-gray-500 mt-1'>
          These months ended with more than one person tied for 1st. There is only one Employee of the Month, so it
          isn&apos;t announced until you give one of them the tie-break star.
        </p>
      </div>
      {pending.map((p) => (
        <TiebreakMonth key={p.month} pending={p} viewerEmployeeId={viewerEmployeeId} />
      ))}
    </section>
  );
}
