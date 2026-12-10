'use client';

/**
 * Leave Request Form Component (Employee Portal)
 */

import { useActionState, useEffect, useState, useRef } from 'react';
import { createLeaveRequestAction } from '@/actions/erp/leave-requests';
import Button from '@/components/ui/Button';
import DatePicker from '@/components/ui/DatePicker';
import { toast } from '@/lib/toast';
import { restoreFormValues } from '@/lib/utils/form';
import type { LeaveBalance } from '@/types/erp';

interface LeaveRequestFormProps {
  employeeId: number;
  leaveBalances: LeaveBalance[];
}

export default function LeaveRequestForm({
  employeeId,
  leaveBalances,
}: LeaveRequestFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const lastFormData = useRef<FormData | null>(null);

  const [state, formAction, isPending] = useActionState(
    async (
      prevState: { success: boolean; error?: string } | null,
      formData: FormData,
    ) => {
      lastFormData.current = formData;
      return await createLeaveRequestAction(employeeId, prevState, formData);
    },
    null,
  );

  const [selectedLeaveType, setSelectedLeaveType] = useState<string>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  // Holidays that block a leave date (public/company/optional closures).
  const [holidayDates, setHolidayDates] = useState<Set<string>>(new Set());
  // Floater holidays — the ONLY days floater leave may be taken on, so they
  // are an allowlist here rather than part of the blocked set.
  const [floaterDates, setFloaterDates] = useState<Set<string>>(new Set());
  const [floaterHolidays, setFloaterHolidays] = useState<
    { date: string; name: string }[]
  >([]);
  // Floater leave allowlists the floater dates, so an empty-because-still-
  // loading set would render the whole calendar unselectable with no
  // explanation. Track the fetch so that state can be labelled.
  const [holidaysLoaded, setHolidaysLoaded] = useState(false);
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [halfDayPeriod, setHalfDayPeriod] = useState<'' | 'first_half' | 'second_half'>('');

  // Compute date boundaries. Uses local getters, not toISOString() — the
  // latter converts to UTC first, which rolls back to the previous day in
  // any timezone ahead of UTC (e.g. IST) during the early-morning hours.
  const today = (() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  })();
  // Same-day requests are only allowed for Sick/Emergency — everything else
  // must still be planned a day ahead (server enforces this too).
  const isSameDayRequest = startDate === today;
  const SAME_DAY_LEAVE_TYPES = ['sick', 'emergency'];
  // Floater leave may only be taken on a floater holiday, and always as a
  // single day — the picker and the end-date field below change shape for it.
  const isFloaterLeave = selectedLeaveType === 'floater';
  const upcomingFloaterHolidays = floaterHolidays.filter((h) => h.date >= today);

  // Fetch holidays for the current AND next year so they are handled in the
  // DatePicker — a request raised in December can legitimately span January.
  useEffect(() => {
    const year = new Date().getFullYear();
    Promise.all(
      [year, year + 1].map((y) =>
        fetch(`/api/erp/holidays?year=${y}`)
          .then((r) => r.json())
          .then(({ holidays }) => (Array.isArray(holidays) ? holidays : []))
          .catch(() => []),
      ),
    )
      .then((results) => {
        const all = results.flat() as {
          date: string;
          name: string;
          holiday_type: string;
        }[];
        // Floater holidays are opt-in days the employee still works unless
        // they spend floater leave on them — so they must NOT be blocked.
        setHolidayDates(
          new Set(
            all
              .filter((h) => h.holiday_type !== 'floater')
              .map((h) => h.date),
          ),
        );
        const floaters = all
          .filter((h) => h.holiday_type === 'floater')
          .sort((a, b) => a.date.localeCompare(b.date));
        setFloaterDates(new Set(floaters.map((h) => h.date)));
        setFloaterHolidays(
          floaters.map((h) => ({ date: h.date, name: h.name })),
        );
      })
      .catch(() => {
        // Non-fatal: holidays just won't be blocked in the picker
      })
      .finally(() => setHolidaysLoaded(true));
  }, []);

  useEffect(() => {
    if (state?.success) {
      toast.success('Leave request submitted successfully!');
      // Reset form
      const form = document.querySelector('form') as HTMLFormElement;
      form?.reset();
      setTimeout(() => {
        setSelectedLeaveType('');
        setStartDate('');
        setEndDate('');
        setIsHalfDay(false);
        setHalfDayPeriod('');
      }, 0);
    } else if (state?.error) {
      toast.error(state.error);
      // React resets uncontrolled fields once the action resolves, even
      // though this is an error — put the user's input back.
      restoreFormValues(formRef.current, lastFormData.current);
    }
  }, [state]);


  // Get balance for selected leave type
  const getLeaveBalance = (leaveType: string) => {
    const balance = leaveBalances.find((b) => b.leave_type === leaveType);
    return balance || null;
  };

  const selectedBalance = selectedLeaveType
    ? getLeaveBalance(selectedLeaveType)
    : null;

  // Calculate accrued casual leave for current month
  const calculateAccruedCasualLeave = () => {
    const currentMonth = new Date().getMonth() + 1; // 1-12
    return currentMonth * 1.5; // 1.5 days per month
  };

  return (
    <div className='rounded-2xl border border-white/[0.07] bg-[#111118] p-6'>
      <h2 className='text-[15px] font-semibold text-white mb-4'>New Leave Request</h2>

      <form ref={formRef} action={formAction} className='space-y-4'>
        {/* Leave Type */}
        <div>
          <label
            htmlFor='leave_type'
            className='block text-sm font-medium mb-2 text-gray-300'
          >
            Leave Type <span className='text-red-500'>*</span>
          </label>
          <select
            id='leave_type'
            name='leave_type'
            required
            disabled={isPending}
            value={selectedLeaveType}
            onChange={(e) => {
              const next = e.target.value;
              setSelectedLeaveType(next);
              // A date already picked may be invalid for the new type —
              // floater accepts only floater holidays, and every other type
              // rejects them. Clear it rather than submit something the
              // server will bounce.
              const stillValid =
                !startDate ||
                (next === 'floater'
                  ? floaterDates.has(startDate)
                  : !floaterDates.has(startDate));
              if (!stillValid) {
                setStartDate('');
                setEndDate('');
              }
            }}
            className='w-full px-4 py-2 bg-black/40 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--cyan)] text-white'
          >
            <option value=''>Select leave type</option>
            {isSameDayRequest ? (
              <>
                <option value='sick'>Sick Leave</option>
                <option value='emergency'>Emergency Leave</option>
              </>
            ) : (
              <>
                <option value='casual'>Casual Leave</option>
                <option value='floater'>Floater Leave</option>
                <option value='sick'>Sick Leave</option>
                <option value='earned'>Earned Leave</option>
                <option value='unpaid'>Unpaid Leave</option>
                <option value='maternity'>Maternity Leave</option>
                <option value='paternity'>Paternity Leave</option>
                <option value='wfh'>Work From Home</option>
                <option value='emergency'>Emergency Leave</option>
              </>
            )}
          </select>

          {isSameDayRequest && (
            <p className='mt-2 text-xs text-amber-400'>
              💡 Only Sick or Emergency leave can be requested for today. Other leave types must be planned in advance.
            </p>
          )}

          {/* Show available balance for selected leave type */}
          {selectedBalance &&
            ['casual', 'floater', 'sick', 'earned'].includes(
              selectedLeaveType,
            ) && (
              <div className='mt-2 p-3 bg-gray-900/50 border border-gray-700 rounded-lg'>
                <div className='flex items-center justify-between text-sm'>
                  <span className='text-gray-400'>Available:</span>
                  <span
                    className={`font-semibold ${
                      selectedBalance.remaining_days > 5
                        ? 'text-green-400'
                        : selectedBalance.remaining_days > 0
                          ? 'text-yellow-400'
                          : 'text-red-400'
                    }`}
                  >
                    {selectedBalance.remaining_days} /{' '}
                    {selectedBalance.total_allocated} days
                  </span>
                </div>
                <div className='flex items-center justify-between text-xs mt-1'>
                  <span className='text-gray-500'>Used:</span>
                  <span className='text-gray-400'>
                    {selectedBalance.used_days} days
                  </span>
                </div>
                {selectedLeaveType === 'casual' && (
                  <div className='mt-2 pt-2 border-t border-gray-700'>
                    <div className='flex items-center justify-between text-xs'>
                      <span className='text-gray-500'>Accrued so far:</span>
                      <span className='text-cyan-400 font-medium'>
                        {calculateAccruedCasualLeave().toFixed(1)} days
                      </span>
                    </div>
                    <div className='flex items-center justify-between text-xs mt-1'>
                      <span className='text-gray-500'>Available now:</span>
                      <span className='text-cyan-400 font-medium'>
                        {Math.max(
                          0,
                          calculateAccruedCasualLeave() -
                            selectedBalance.used_days,
                        ).toFixed(1)}{' '}
                        days
                      </span>
                    </div>
                    <p className='mt-1 text-xs text-gray-500'>
                      💡 1.5 days accrued per month
                    </p>
                  </div>
                )}
                {selectedBalance.remaining_days === 0 && (
                  <p className='mt-2 text-xs text-red-400'>
                    ⚠️ No leave balance available
                  </p>
                )}
              </div>
            )}

          {selectedLeaveType === 'unpaid' && (
            <p className='mt-2 text-xs text-gray-400'>
              💡 Unpaid leave has no balance limit
            </p>
          )}

          {(selectedLeaveType === 'maternity' ||
            selectedLeaveType === 'paternity') && (
            <p className='mt-2 text-xs text-gray-400'>
              💡 Subject to company policy and approval
            </p>
          )}

          {selectedLeaveType === 'wfh' && (
            <p className='mt-2 text-xs text-[var(--cyan)]'>
              💡 Work From Home requests are limited to a maximum of 2 days per calendar month.
            </p>
          )}

          {selectedLeaveType === 'emergency' && (
            <p className='mt-2 text-xs text-gray-400'>
              💡 For urgent, unplanned situations — can be requested for today.
            </p>
          )}

          {isFloaterLeave && (
            <div className='mt-2 p-3 bg-gray-900/50 border border-gray-700 rounded-lg'>
              <p className='text-xs text-[var(--cyan)]'>
                💡 Floater leave can only be taken on a floater holiday, one
                day at a time. Pick one of the dates below.
              </p>
              {!holidaysLoaded ? (
                <p className='mt-2 text-xs text-gray-400'>
                  Loading floater holidays…
                </p>
              ) : upcomingFloaterHolidays.length > 0 ? (
                <ul className='mt-2 space-y-1'>
                  {upcomingFloaterHolidays.map((h) => (
                    <li
                      key={h.date}
                      className='flex items-center justify-between text-xs'
                    >
                      <span className='text-gray-300'>{h.name}</span>
                      <span className='text-gray-400'>
                        {new Date(
                          `${h.date}T00:00:00`,
                        ).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className='mt-2 text-xs text-amber-400'>
                  ⚠️ No floater holidays remain this year.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Start Date */}
        <div>
          <DatePicker
            label='Start Date'
            required
            value={startDate}
            onChange={(date) => {
              setStartDate(date);
              // Default end date to the same day — covers the common
              // single-day-leave case with no extra clicks; the employee
              // can still change it for a multi-day request.
              setEndDate(date);
              // Today only allows Sick/Emergency — clear an incompatible
              // type already picked (e.g. switching from a future date).
              if (date === today && selectedLeaveType && !SAME_DAY_LEAVE_TYPES.includes(selectedLeaveType)) {
                setSelectedLeaveType('');
              }
            }}
            minDate={today}
            placeholder={
              isFloaterLeave ? 'Select a floater holiday' : 'Select start date'
            }
            disableWeekends
            disabledDates={holidayDates}
            // Floater leave inverts the rule: instead of blocking holidays,
            // the floater holidays are the only selectable days.
            enabledDates={isFloaterLeave ? floaterDates : undefined}
            helperText={
              isFloaterLeave
                ? 'Only floater holidays are selectable for this leave type.'
                : 'The first Saturday of each month is a working day, so it can be selected too. Only Sick/Emergency leave can be requested for today.'
            }
          />
          {/* Hidden field for form submission */}
          <input type='hidden' name='start_date' value={startDate} />
        </div>

        {/* Half-day toggle — only meaningful once a start date is picked */}
        {startDate && (
          <div className='flex items-center gap-2'>
            <input
              type='checkbox'
              id='is_half_day'
              checked={isHalfDay}
              disabled={isPending}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsHalfDay(checked);
                if (checked) {
                  setEndDate(startDate);
                } else {
                  setHalfDayPeriod('');
                }
              }}
              className='w-4 h-4 rounded border-gray-700 bg-[#0a0a0a] text-[var(--cyan)] focus:ring-[var(--cyan)]'
            />
            <label htmlFor='is_half_day' className='text-sm text-gray-300'>
              This is a half-day leave
            </label>
          </div>
        )}
        <input type='hidden' name='is_half_day' value={isHalfDay ? 'true' : 'false'} />

        {isHalfDay ? (
          <div>
            <label
              htmlFor='half_day_period'
              className='block text-sm font-medium mb-2 text-gray-300'
            >
              Which half? <span className='text-red-500'>*</span>
            </label>
            <select
              id='half_day_period'
              name='half_day_period'
              required
              disabled={isPending}
              value={halfDayPeriod}
              onChange={(e) => setHalfDayPeriod(e.target.value as 'first_half' | 'second_half')}
              className='w-full px-4 py-2 bg-black/40 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--cyan)] text-white'
            >
              <option value=''>Select half</option>
              <option value='first_half'>First Half (Morning)</option>
              <option value='second_half'>Second Half (Afternoon)</option>
            </select>
            <input type='hidden' name='end_date' value={startDate} />
            <p className='mt-2 text-xs text-gray-500'>
              💡 Half-day leave counts as 0.5 day against your balance.
            </p>
          </div>
        ) : isFloaterLeave ? (
          // A floater holiday is a single day, so there is no range to pick.
          <input type='hidden' name='end_date' value={startDate} />
        ) : (
          <div>
            <DatePicker
              label='End Date'
              required
              value={endDate}
              onChange={setEndDate}
              minDate={startDate || today}
              placeholder='Select end date'
              disableWeekends
              disabledDates={holidayDates}
            />
            {/* Hidden field for form submission */}
            <input type='hidden' name='end_date' value={endDate} />
          </div>
        )}

        {/* Reason */}
        <div>
          <label
            htmlFor='reason'
            className='block text-sm font-medium mb-2 text-gray-300'
          >
            Reason <span className='text-red-500'>*</span>
          </label>
          <textarea
            id='reason'
            name='reason'
            required
            minLength={10}
            rows={4}
            placeholder='Please provide a reason for your leave request (minimum 10 characters)'
            disabled={isPending}
            className='w-full px-4 py-2 bg-black/40 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--cyan)] text-white placeholder-gray-500 resize-none'
          />
        </div>

        {/* Submit Button */}
        <Button
          type='submit'
          variant='primary'
          className='w-full'
          loading={isPending}
          loadingText='Submitting…'
        >
          Submit Request
        </Button>
      </form>
    </div>
  );
}
