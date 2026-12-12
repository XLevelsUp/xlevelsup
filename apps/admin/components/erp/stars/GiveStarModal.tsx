'use client';

/**
 * Give a star: pick a colleague, give a reason, send. Used by the "Give a
 * Star" button (any time) and after a successful clock-out.
 *
 * After clock-out it offers "Skip" as well as close. Nothing here touches the
 * clock-out itself: it opens only once clock-out has already succeeded, and a
 * failure here just shows a message.
 */

import { useEffect, useState, useTransition } from 'react';
import Modal from '@/components/ui/Modal';
import Spinner from '@/components/ui/Spinner';
import { toast } from '@/lib/toast';
import {
  getStarAllowanceAction,
  getStarRecipientsAction,
  giveStarAction,
} from '@/actions/erp/stars';
import { STAR_REASON_MAX, STAR_REASON_MIN } from '@/lib/erp/stars-rules';
import type { StarAllowance, StarRecipient } from '@/lib/erp/stars';

interface GiveStarModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** 'clock-out' shows a Skip button and clock-out wording. */
  context?: 'manual' | 'clock-out';
}

const FIELD_CLASS =
  'w-full px-4 py-2 bg-[#0a0a0a] border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--cyan)] text-white placeholder-gray-500';

export default function GiveStarModal({ isOpen, onClose, context = 'manual' }: GiveStarModalProps) {
  const [allowance, setAllowance] = useState<StarAllowance | null>(null);
  const [recipients, setRecipients] = useState<StarRecipient[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [receiverId, setReceiverId] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, startSubmit] = useTransition();

  // Load fresh each time it opens: the allowance changes as stars are given.
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resets the form and shows the loader each time the modal opens.
    setIsLoading(true);
    setError(null);
    setReceiverId('');
    setReason('');
    Promise.all([getStarAllowanceAction(), getStarRecipientsAction()])
      .then(([nextAllowance, nextRecipients]) => {
        if (cancelled) return;
        setAllowance(nextAllowance);
        setRecipients(nextRecipients);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load your stars. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const trimmedLength = reason.trim().length;
  const reasonOk = trimmedLength >= STAR_REASON_MIN && trimmedLength <= STAR_REASON_MAX;
  const canSubmit = !!receiverId && reasonOk && !isSubmitting;
  const remaining = allowance?.remaining ?? 0;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    setError(null);
    startSubmit(async () => {
      try {
        const result = await giveStarAction({ receiverId: Number(receiverId), reason });
        if (!result.success) {
          setError(result.error);
          return;
        }
        toast.success(
          result.remaining > 0
            ? `Star sent! You have ${result.remaining} more to give today.`
            : 'Star sent! ⭐',
        );
        onClose();
      } catch {
        setError('Could not give the star. Please try again.');
      }
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? () => {} : onClose}
      title={context === 'clock-out' ? '⭐ Recognise a colleague' : '⭐ Give a Star'}
      maxWidthClassName='max-w-lg'
    >
      {isLoading ? (
        <div className='flex items-center justify-center gap-3 py-10 text-gray-400'>
          <Spinner /> Loading…
        </div>
      ) : allowance && remaining === 0 ? (
        <div className='space-y-4'>
          <p className='text-gray-300'>
            {allowance.allowance === 0
              ? "Your account can't give stars."
              : "You've given all your stars for today. You get new ones tomorrow."}
          </p>
          <button
            type='button'
            onClick={onClose}
            className='w-full px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors'
          >
            Close
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className='space-y-4'>
          <p className='text-sm text-gray-400'>
            {context === 'clock-out' && 'Clocked out. '}
            Who helped or impressed you today? You have{' '}
            <strong className='text-yellow-400'>
              {remaining} star{remaining === 1 ? '' : 's'}
            </strong>{' '}
            left today. They&apos;ll see your reason, but not your name.
          </p>

          <div>
            <label htmlFor='star-receiver' className='block text-sm font-medium text-gray-300 mb-2'>
              Colleague
            </label>
            <select
              id='star-receiver'
              value={receiverId}
              onChange={(e) => setReceiverId(e.target.value)}
              disabled={isSubmitting}
              required
              className={FIELD_CLASS}
            >
              <option value=''>Choose someone…</option>
              {recipients.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name} — {person.department}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor='star-reason' className='block text-sm font-medium text-gray-300 mb-2'>
              Reason
            </label>
            <textarea
              id='star-reason'
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={isSubmitting}
              required
              rows={4}
              maxLength={STAR_REASON_MAX + 50}
              placeholder={`What did they do? (at least ${STAR_REASON_MIN} characters)`}
              className={`${FIELD_CLASS} resize-none`}
            />
            <p
              className={`text-xs mt-1 text-right ${
                trimmedLength > STAR_REASON_MAX ? 'text-red-400' : 'text-gray-500'
              }`}
            >
              {trimmedLength}/{STAR_REASON_MAX}
              {trimmedLength < STAR_REASON_MIN && ` · ${STAR_REASON_MIN - trimmedLength} more needed`}
            </p>
          </div>

          {error && (
            <p role='alert' className='text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2'>
              {error}
            </p>
          )}

          <div className='flex gap-3'>
            <button
              type='button'
              onClick={onClose}
              disabled={isSubmitting}
              className='flex-1 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors disabled:opacity-50'
            >
              {context === 'clock-out' ? 'Skip' : 'Cancel'}
            </button>
            <button
              type='submit'
              disabled={!canSubmit}
              className='flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-black font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
            >
              {isSubmitting ? (
                <>
                  <Spinner /> Sending…
                </>
              ) : (
                '⭐ Give Star'
              )}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
