'use client';

/**
 * Clock In/Out Component for Employee Portal
 * Features:
 * - Clock in/out with live timer
 * - Multiple sessions per day support
 * - Warning when clocking out < 8 hours
 * - Shows total hours worked today
 * - Location tracking on clock in/out
 */

import { useState, useEffect, useTransition } from 'react';
import Link from 'next/link';
import { clockInAction, clockOutAction } from '@/actions/erp/time-logs';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Spinner from '@/components/ui/Spinner';
import PushReminderToggle from '@/components/erp/employee/PushReminderToggle';
import GiveStarModal from '@/components/erp/stars/GiveStarModal';
import { getStarAllowanceAction } from '@/actions/erp/stars';
import { toast } from '@/lib/toast';
import type { TimeLogSummary } from '@/types/erp';
import { getCurrentPosition } from '@/lib/utils/geolocation';
import { formatDuration } from '@/lib/erp/utils';
import { ProgressRing } from '@/components/employee/ui';

interface ClockInOutProps {
  employeeId: number;
  initialSummary: TimeLogSummary;
}

export default function ClockInOut({
  employeeId,
  initialSummary,
}: ClockInOutProps) {
  // Read from props, not copied into state: the clock actions revalidate this
  // page, so Next sends the fresh summary back in the same response as the
  // action. A useState copy would pin the pre-click value — which is why this
  // used to need a full window.location.reload() to show the new status.
  const summary = initialSummary;
  const [currentTime, setCurrentTime] = useState<number>(0);
  // Pending from the click until the action AND the re-rendered page it
  // returns have both landed, so the loader never ends on stale data.
  const [isProcessing, startTransition] = useTransition();
  // Which step the pending job is on — getting a GPS fix can take seconds on
  // its own, so say so rather than a generic "Processing...".
  const [step, setStep] = useState<'locating' | 'saving'>('locating');
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [showStarModal, setShowStarModal] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // After a successful clock-out, offer a star if any are left today. Not
  // awaited by the clock-out and fully caught: the clock-out has already been
  // saved, and nothing here can undo or delay it.
  const offerStarAfterClockOut = () => {
    getStarAllowanceAction()
      .then((allowance) => {
        if (allowance && allowance.remaining > 0) setShowStarModal(true);
      })
      .catch((error) => console.warn('Star offer skipped:', error));
  };

  // Set mounted state to avoid hydration mismatch
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the hydration guard: flips once after mount so time-dependent text renders client-side only.
    setIsMounted(true);
  }, []);

  // Show toast warning if there is a missed clock-out. Keyed on the date, not
  // the object, so a refreshed summary for the same day doesn't re-toast.
  const missedClockOutDate = summary.missed_clock_out?.date;
  useEffect(() => {
    if (isMounted && missedClockOutDate) {
      const formattedDate = new Date(missedClockOutDate).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      toast.warning(`You missed to clock out on ${formattedDate}. Please regularise it.`, {
        duration: 8000,
        id: 'missed-clock-out-toast',
      });
    }
  }, [isMounted, missedClockOutDate]);

  // Update timer every second when clocked in
  useEffect(() => {
    if (!summary.is_clocked_in || !summary.active_session) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resets the live timer when the session (an external clock) ends.
      setCurrentTime(0);
      return;
    }

    const calculateElapsed = () => {
      try {
        const clockInTimeStr = summary.active_session!.clock_in_time;

        // Parse timestamp - handle both with and without timezone
        let clockInTime: Date;
        if (clockInTimeStr.includes('+') || clockInTimeStr.endsWith('Z')) {
          // Already has timezone info
          clockInTime = new Date(clockInTimeStr);
        } else {
          // No timezone, assume UTC
          clockInTime = new Date(clockInTimeStr + 'Z');
        }

        // Validate the date
        if (isNaN(clockInTime.getTime())) {
          console.error('Invalid clock in time:', clockInTimeStr);
          return 0;
        }

        const now = new Date();
        const diffMs = now.getTime() - clockInTime.getTime();

        // Ensure positive value
        return Math.max(0, diffMs / 1000); // seconds
      } catch (error) {
        console.error('Error calculating elapsed time:', error);
        return 0;
      }
    };

    // Set initial time
    const initialElapsed = calculateElapsed();
    setCurrentTime(initialElapsed);

    // Update every second
    const interval = setInterval(() => {
      setCurrentTime(calculateElapsed());
    }, 1000);

    return () => clearInterval(interval);
  }, [summary.is_clocked_in, summary.active_session]);

  // Format time as HH:MM:SS
  const formatTime = (seconds: number): string => {
    if (!seconds || isNaN(seconds) || seconds < 0) {
      return '00:00:00';
    }
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Calculate total hours including current session
  const getTotalHours = (): number => {
    if (!summary.is_clocked_in) {
      return summary.total_hours_today || 0;
    }
    const currentHours = currentTime / 3600;
    const total = (summary.total_hours_today || 0) + currentHours;
    return isNaN(total) ? 0 : total;
  };

  // Handle clock in
  const handleClockIn = () => {
    // Set outside the transition: updates made inside one are held back
    // until the whole job finishes, which would hide this label.
    setStep('locating');
    startTransition(async () => {
      try {
        // Get location first
        let location: { latitude: number; longitude: number; accuracy: number } | undefined;

        try {
          const position = await getCurrentPosition();
          location = {
            latitude: position.latitude,
            longitude: position.longitude,
            accuracy: position.accuracy,
          };
          toast.success('Location captured');
        } catch (error) {
          // Toast suppressed for now — clock-in should feel uninterrupted even
          // when location can't be captured; still logged for debugging.
          console.warn('Location capture failed:', error);
        }

        setStep('saving');
        const result = await clockInAction(employeeId, location);

        if (result.success) {
          toast.success('Clocked in successfully!');
        } else {
          toast.error(result.error || 'Failed to clock in');
        }
      } catch (error) {
        console.error('Clock in failed:', error);
        toast.error('An error occurred');
      }
    });
  };

  // Handle clock out
  const handleClockOut = async () => {
    const totalHours = getTotalHours();

    // Show warning if less than 9 hours
    if (totalHours < 9) {
      setShowWarningModal(true);
      return;
    }

    await performClockOut();
  };

  // Perform the actual clock out
  const performClockOut = () => {
    setShowWarningModal(false);
    setStep('locating');
    startTransition(async () => {
      try {
        // Get location first
        let location: { latitude: number; longitude: number; accuracy: number } | undefined;

        try {
          const position = await getCurrentPosition();
          location = {
            latitude: position.latitude,
            longitude: position.longitude,
            accuracy: position.accuracy,
          };
          toast.success('Location captured');
        } catch (error) {
          const errMsg = error instanceof Error ? error.message : 'Unknown error';
          console.warn('Location capture failed:', error);
          toast.warning(`Location unavailable (${errMsg}) - clocking out without location`);
        }

        setStep('saving');
        const result = await clockOutAction(employeeId, undefined, location);

        if (result.success) {
          toast.success('Clocked out successfully!');
          offerStarAfterClockOut();
        } else {
          toast.error(result.error || 'Failed to clock out');
        }
      } catch (error) {
        console.error('Clock out failed:', error);
        toast.error('An error occurred');
      }
    });
  };

  const totalHours = getTotalHours();
  const isLessThan9Hours = totalHours < 9;

  const ringColor = summary.is_clocked_in ? 'var(--cyan)' : isLessThan9Hours ? '#a78bfa' : '#34d399';
  const fmtClock = (iso: string) =>
    new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });

  return (
    <>
      <div className='relative h-full overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111118] p-5 md:p-6'>
        {summary.is_clocked_in && (
          <span aria-hidden className='pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[var(--cyan)]/10 blur-3xl' />
        )}

        <div className='relative flex items-center justify-between gap-3'>
          <h2 className='text-[15px] font-semibold text-white'>Time tracker</h2>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
              summary.is_clocked_in ? 'bg-emerald-400/10 text-emerald-300' : 'bg-white/[0.06] text-white/55'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${summary.is_clocked_in ? 'animate-pulse bg-emerald-400' : 'bg-white/40'}`} />
            {summary.is_clocked_in ? 'Clocked in' : 'Clocked out'}
          </span>
        </div>

        {/* Missed Clock-Out Warning */}
        {summary.missed_clock_out && (
          <Link
            href={`/employee/attendance?date=${summary.missed_clock_out.date}&missed=true#request`}
            className='relative mt-4 flex items-start gap-3 rounded-xl border border-amber-400/25 bg-amber-400/[0.07] p-3 text-sm transition-colors hover:bg-amber-400/[0.12]'
          >
            <span className='mt-0.5 text-amber-300'>
              <svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d='M12 9v4M12 17h.01M10.3 3.9 2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z' /></svg>
            </span>
            <span className='min-w-0'>
              <span className='block font-medium text-amber-200'>
                Missed clock-out on{' '}
                {new Date(summary.missed_clock_out.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </span>
              <span className='text-xs text-white/55'>Tap to fix it with a regularisation request →</span>
            </span>
          </Link>
        )}

        {/* Ring + live figures */}
        <div className='relative mt-5 flex items-center gap-5'>
          <ProgressRing value={isMounted ? totalHours : 0} max={9} size={132} stroke={10} color={ringColor}>
            <div>
              <p className='font-mono text-xl font-semibold tabular-nums text-white'>
                {isMounted ? (summary.is_clocked_in ? formatTime(currentTime) : formatDuration(totalHours, true)) : '—'}
              </p>
              <p className='mt-0.5 text-[11px] text-white/45'>{summary.is_clocked_in ? 'this session' : 'today'}</p>
            </div>
          </ProgressRing>
          <dl className='grid min-w-0 flex-1 gap-3 text-sm'>
            <div>
              <dt className='text-xs text-white/45'>Total today</dt>
              <dd className='font-semibold tabular-nums text-white'>{isMounted ? formatDuration(totalHours, false) : '—'}</dd>
            </div>
            <div>
              <dt className='text-xs text-white/45'>{isLessThan9Hours ? 'Left to 9 hours' : 'Target'}</dt>
              <dd className={`font-semibold tabular-nums ${isLessThan9Hours ? 'text-violet-300' : 'text-emerald-300'}`}>
                {isMounted ? (isLessThan9Hours ? formatDuration(9 - totalHours, false) : 'Full day done') : '—'}
              </dd>
            </div>
            {summary.is_clocked_in && summary.active_session && isMounted && (
              <div>
                <dt className='text-xs text-white/45'>Since</dt>
                <dd className='font-semibold text-white'>{fmtClock(summary.active_session.clock_in_time)}</dd>
              </div>
            )}
          </dl>
        </div>

        {/* Action Button — own styling (not ui/Button, whose padding and
            outline fight a fixed-height full-width button). */}
        <div className='relative mt-5'>
          <button
            type='button'
            onClick={summary.is_clocked_in ? handleClockOut : handleClockIn}
            disabled={isProcessing}
            aria-busy={isProcessing || undefined}
            className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-semibold leading-none transition-[background-color,transform] duration-150 active:scale-[0.98] disabled:cursor-wait disabled:opacity-70 ${
              summary.is_clocked_in
                ? 'border border-rose-400/40 bg-rose-500/15 text-rose-100 hover:bg-rose-500/25'
                : 'bg-gradient-to-r from-[#12E5FE] via-[#6C92FF] to-[#C640FF] text-white hover:brightness-110'
            }`}
          >
            {isProcessing && <Spinner className='h-4 w-4' />}
            {isProcessing
              ? step === 'locating'
                ? 'Getting your location…'
                : summary.is_clocked_in
                  ? 'Clocking out…'
                  : 'Clocking in…'
              : summary.is_clocked_in
                ? 'Clock out'
                : 'Clock in'}
          </button>
        </div>

        {/* Sessions today */}
        {summary.completed_sessions.length > 0 && isMounted && (
          <details className='group relative mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02]'>
            <summary className='flex cursor-pointer list-none items-center justify-between px-3 py-2.5 text-xs text-white/60 [&::-webkit-details-marker]:hidden'>
              {summary.completed_sessions.length} completed session{summary.completed_sessions.length === 1 ? '' : 's'} today
              <svg className='h-4 w-4 transition-transform group-open:rotate-90' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' aria-hidden='true'><path d='m9 6 6 6-6 6' /></svg>
            </summary>
            <ul className='space-y-1 px-3 pb-3'>
              {summary.completed_sessions.map((session) => (
                <li key={session.id} className='flex justify-between text-xs text-white/55'>
                  <span>
                    {fmtClock(session.clock_in_time)} – {session.clock_out_time ? fmtClock(session.clock_out_time) : 'In progress'}
                  </span>
                  <span className='font-medium text-white'>{session.total_hours ? formatDuration(session.total_hours, true) : '0m'}</span>
                </li>
              ))}
            </ul>
          </details>
        )}

        <PushReminderToggle />
      </div>

      {/* Warning Modal for < 9 hours */}
      <Modal
        isOpen={showWarningModal}
        onClose={() => setShowWarningModal(false)}
        title='Incomplete working hours'
      >
        <div className='space-y-4'>
          <p className='text-gray-300'>
            You have only worked{' '}
            <strong className='text-yellow-400'>
              {formatDuration(totalHours, false)}
            </strong>{' '}
            today.
          </p>
          <p className='text-gray-300'>
            Required working hours:{' '}
            <strong className='text-white'>9 hours</strong>
          </p>
          <p className='text-gray-300'>
            Pending hours:{' '}
            <strong className='text-red-400'>
              {formatDuration(9 - totalHours, false)}
            </strong>
          </p>

          <div className='bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4'>
            <p className='text-sm text-yellow-400'>
              ⚠️ Clocking out before completing 9 hours may be marked as early
              leave or half-day.
            </p>
          </div>

          <div className='flex gap-3'>
            <Button
              onClick={() => setShowWarningModal(false)}
              variant='secondary'
              className='flex-1'
            >
              Cancel
            </Button>
            <Button
              onClick={performClockOut}
              variant='secondary'
              className='flex-1 !bg-red-600 hover:!bg-red-700 !outline-red-700 !shadow-red-500'
              disabled={isProcessing}
            >
              {isProcessing ? 'Processing...' : 'Clock Out Anyway'}
            </Button>
          </div>
        </div>
      </Modal>

      <GiveStarModal
        isOpen={showStarModal}
        onClose={() => setShowStarModal(false)}
        context='clock-out'
      />
    </>
  );
}
