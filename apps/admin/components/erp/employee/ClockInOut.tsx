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
import PushReminderToggle from '@/components/erp/employee/PushReminderToggle';
import GiveStarModal from '@/components/erp/stars/GiveStarModal';
import { getStarAllowanceAction } from '@/actions/erp/stars';
import { toast } from '@/lib/toast';
import type { TimeLogSummary } from '@/types/erp';
import { getCurrentPosition } from '@/lib/utils/geolocation';
import { formatDuration } from '@/lib/erp/utils';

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

  return (
    <>
      <div className='bg-[#1a1a1a] border border-gray-800 rounded-lg p-6'>
        <h2 className='text-xl font-bold text-white mb-4'>⏰ Time Tracker</h2>

        {/* Missed Clock-Out Warning */}
        {summary.missed_clock_out && (
          <div className='mb-6 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 text-sm text-yellow-400'>
            <div className='flex items-start gap-3'>
              <span className='text-lg'>⚠️</span>
              <div>
                <p className='font-semibold mb-1'>Missed Clock-Out Detected</p>
                <p className='text-gray-300 text-xs mb-2 leading-relaxed'>
                  You clocked in but missed to clock out on{' '}
                  <strong>
                    {new Date(summary.missed_clock_out.date).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </strong>.
                </p>
                <Link
                  href={`/employee/attendance?date=${summary.missed_clock_out.date}&missed=true`}
                  className='text-xs font-semibold text-cyan hover:underline hover:text-cyan/80 transition-colors'
                >
                  Regularise Missed Clock-Out →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Current Status */}
        <div className='mb-6'>
          <div className='flex items-center justify-between mb-2'>
            <span className='text-sm text-gray-400'>Status:</span>
            <span
              className={`text-sm font-semibold px-3 py-1 rounded-full ${
                summary.is_clocked_in
                  ? 'bg-green-500/20 text-green-400'
                  : 'bg-gray-700 text-gray-300'
              }`}
            >
              {summary.is_clocked_in ? '🟢 Clocked In' : '⚪ Clocked Out'}
            </span>
          </div>

          {/* Live Timer */}
          {summary.is_clocked_in && (
            <div className='bg-gray-900/50 rounded-lg p-4 mb-4'>
              <p className='text-xs text-gray-400 mb-1'>Current Session</p>
              <div className='text-3xl font-mono font-bold text-cyan-400'>
                {isMounted ? formatTime(currentTime) : '00:00:00'}
              </div>
              <p className='text-xs text-gray-500 mt-1'>
                {isMounted ? formatDuration(currentTime / 3600, false) : '0 mins'}
              </p>
            </div>
          )}

          {/* Total Hours Today */}
          <div className='bg-gray-900/50 rounded-lg p-4'>
            <div className='flex items-center justify-between'>
              <div>
                <p className='text-xs text-gray-400 mb-1'>Total Today</p>
                <p className='text-2xl font-bold text-white'>
                  {isMounted ? formatDuration(totalHours, false) : '0 mins'}
                </p>
                {isMounted && isLessThan9Hours && (
                  <p className='text-xs text-yellow-400 mt-1'>
                    ⚠️ Pending: {formatDuration(9 - totalHours, false)}
                  </p>
                )}
                {isMounted && !isLessThan9Hours && (
                  <p className='text-xs text-green-400 mt-1'>
                    ✅ Full day complete
                  </p>
                )}
              </div>
              <div className='text-right'>
                <div className='text-xs text-gray-500'>Required</div>
                <div className='text-lg font-semibold text-gray-400'>
                  9 hours
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sessions Info */}
        {summary.completed_sessions.length > 0 && (
          <div className='mb-6'>
            <p className='text-xs text-gray-400 mb-2'>
              Completed Sessions Today: {summary.completed_sessions.length}
            </p>
            <div className='space-y-2'>
              {summary.completed_sessions.map((session, index) => (
                <div
                  key={session.id}
                  className='bg-gray-900/30 rounded px-3 py-2 text-xs'
                >
                  <div className='flex justify-between text-gray-400'>
                    <span>Session {index + 1}</span>
                    <span className='text-white font-semibold'>
                      {session.total_hours ? formatDuration(session.total_hours, true) : '0m'}
                    </span>
                  </div>
                  {isMounted && (
                    <div className='text-gray-500 mt-1'>
                      {new Date(session.clock_in_time).toLocaleTimeString()} -{' '}
                      {session.clock_out_time
                        ? new Date(session.clock_out_time).toLocaleTimeString()
                        : 'In Progress'}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className='mt-4'>
          {summary.is_clocked_in ? (
            <Button
              onClick={handleClockOut}
              variant='secondary'
              className='w-full !bg-red-600 hover:!bg-red-700 !outline-red-700 !shadow-red-500'
              loading={isProcessing}
              loadingText={step === 'locating' ? 'Getting your location…' : 'Clocking out…'}
            >
              🔴 Clock Out
            </Button>
          ) : (
            <Button
              onClick={handleClockIn}
              variant='primary'
              className='w-full'
              loading={isProcessing}
              loadingText={step === 'locating' ? 'Getting your location…' : 'Clocking in…'}
            >
              🟢 Clock In
            </Button>
          )}
        </div>

        <PushReminderToggle />
      </div>

      {/* Warning Modal for < 9 hours */}
      <Modal
        isOpen={showWarningModal}
        onClose={() => setShowWarningModal(false)}
        title='⚠️ Incomplete Working Hours'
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
