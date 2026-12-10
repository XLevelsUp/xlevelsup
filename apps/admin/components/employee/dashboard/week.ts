/**
 * Builds the Mon–Sun "this week" strip for the employee dashboard from the
 * week's attendance rows, time logs, holidays and approved leave. Pure: the
 * page fetches, this only decides what each day shows.
 */
import type { Attendance, LeaveRequest, TimeLog } from '@/types/erp';
import type { CompanyHoliday } from '@/lib/erp/holidays';

export type DayState =
  | 'present'
  | 'half'
  | 'absent'
  | 'leave'
  | 'wfh'
  | 'holiday'
  | 'weekend'
  | 'today'
  | 'future'
  | 'missing';

export interface WeekDay {
  date: string; // YYYY-MM-DD
  weekday: string; // Mon
  dayNum: number;
  isToday: boolean;
  state: DayState;
  hours: number;
  note?: string;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const iso = (utcMs: number) => new Date(utcMs).toISOString().slice(0, 10);

/** Monday and Sunday (YYYY-MM-DD) of the week containing the given IST date. */
export function weekRange(year: number, month: number, day: number): { start: string; end: string; todayUTC: number; mondayUTC: number } {
  const todayUTC = Date.UTC(year, month - 1, day);
  const dow = (new Date(todayUTC).getUTCDay() + 6) % 7; // Mon = 0
  const mondayUTC = todayUTC - dow * 86400000;
  return { start: iso(mondayUTC), end: iso(mondayUTC + 6 * 86400000), todayUTC, mondayUTC };
}

export function buildWeek({
  mondayUTC,
  todayUTC,
  attendance,
  timeLogs,
  holidays,
  leaves,
  clockedInToday,
}: {
  mondayUTC: number;
  todayUTC: number;
  attendance: Attendance[];
  timeLogs: TimeLog[];
  holidays: CompanyHoliday[];
  leaves: LeaveRequest[];
  clockedInToday: boolean;
}): WeekDay[] {
  const byDate = new Map(attendance.map((a) => [a.date, a]));
  const hoursByDate = new Map<string, number>();
  for (const log of timeLogs) hoursByDate.set(log.date, (hoursByDate.get(log.date) ?? 0) + (log.total_hours ?? 0));
  const holidayByDate = new Map(
    holidays.filter((h) => h.holiday_type !== 'floater' && h.holiday_type !== 'optional').map((h) => [h.date, h]),
  );
  const approved = leaves.filter((l) => l.status === 'approved');
  const leaveOn = (date: string) => approved.find((l) => l.start_date <= date && l.end_date >= date);

  return WEEKDAYS.map((weekday, i) => {
    const utc = mondayUTC + i * 86400000;
    const date = iso(utc);
    const isToday = utc === todayUTC;
    const isWeekend = i >= 5;
    const hours = hoursByDate.get(date) ?? 0;
    const holiday = holidayByDate.get(date);
    const leave = leaveOn(date);
    const row = byDate.get(date);
    const base = { date, weekday, dayNum: new Date(utc).getUTCDate(), isToday, hours };

    if (holiday) return { ...base, state: 'holiday', note: holiday.name };
    if (leave) {
      if (leave.leave_type === 'wfh') return { ...base, state: hours > 0 || utc < todayUTC ? 'wfh' : 'future', note: 'Work from home' };
      return { ...base, state: 'leave', note: leave.is_half_day ? 'Half-day leave' : 'On leave' };
    }

    if (utc > todayUTC) return { ...base, state: isWeekend ? 'weekend' : 'future' };
    if (isToday) {
      if (row?.status === 'present') return { ...base, state: 'present' };
      return { ...base, state: isWeekend && !clockedInToday && hours === 0 ? 'weekend' : 'today' };
    }

    switch (row?.status) {
      case 'present':
        return { ...base, state: 'present' };
      case 'half-day':
        return { ...base, state: 'half', note: 'Half day' };
      case 'paid-leave':
      case 'unpaid-leave':
        return { ...base, state: 'leave', note: row.status === 'paid-leave' ? 'Paid leave' : 'Unpaid leave' };
      case 'holiday':
        return { ...base, state: 'holiday' };
      case 'absent':
        return { ...base, state: 'absent', note: 'Marked absent' };
      case 'in_progress':
        return { ...base, state: 'missing', note: 'Clock-out missing' };
    }
    if (isWeekend) return { ...base, state: 'weekend' };
    if (hours > 0) return { ...base, state: 'present' };
    return { ...base, state: 'missing', note: 'No attendance' };
  });
}
