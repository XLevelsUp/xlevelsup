/**
 * Employee Portal — "Today" dashboard: clock in/out, this week at a glance,
 * leave left, next holiday, latest payslip and stars, with the events
 * calendar alongside on wide screens.
 */

import { requireFullPortalAccess } from '@/lib/erp/employee-portal-auth';
import { getEmployeeLeaveRequests, getEmployeeLeaveBalance } from '@/lib/erp/leave-requests';
import { getTimeLogSummary, getTimeLogsByRange } from '@/lib/erp/time-logs';
import {
  getEmployeeAttendanceChangeRequests,
  getEmployeeAttendanceWithRequests,
} from '@/lib/erp/attendance-change-requests';
import { getHolidaysInRange, getUpcomingHolidays } from '@/lib/erp/holidays';
import { getEmployeePayslips } from '@/lib/erp/payroll';
import { getStarAllowance, getStarsReceived } from '@/lib/erp/stars';
import { getMonthEventsAction } from '@/actions/erp/events';
import { getTodayIST } from '@/lib/erp/utils';
import UpcomingEventsSidebar from '@/components/erp/UpcomingEventsSidebar';
import { buildWeek, weekRange } from '@/components/employee/dashboard/week';
import DashboardView from '@/components/employee/dashboard/DashboardView';

export const metadata = { title: 'Today' };

/** A failed optional widget shouldn't take the whole dashboard down. */
function soft<T>(p: Promise<T>, fallback: T, what: string): Promise<T> {
  return p.catch((error) => {
    console.error(`Dashboard: ${what} failed`, error);
    return fallback;
  });
}

function greeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false }).format(new Date()),
  );
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default async function EmployeeDashboardPage() {
  const session = await requireFullPortalAccess();
  const { year, month, day } = getTodayIST();
  const week = weekRange(year, month, day);

  // Independent reads, side by side — this page is also what every clock
  // in/out re-renders, so its load time is part of each click.
  const [
    leaveRequests,
    leaveBalances,
    timeLogSummary,
    monthEvents,
    weekAttendance,
    weekLogs,
    weekHolidays,
    upcoming,
    payslips,
    starAllowance,
    starsReceived,
    changeRequests,
  ] = await Promise.all([
    getEmployeeLeaveRequests(session.id),
    // Balances only, so skip the earned-leave recompute.
    getEmployeeLeaveBalance(session.id, undefined, { syncEarned: false }),
    getTimeLogSummary(session.id),
    // This month's birthdays, anniversaries and holidays for the calendar
    // sidebar; other months load client-side.
    getMonthEventsAction(year, month),
    soft(getEmployeeAttendanceWithRequests(session.id, week.start, week.end), [], 'week attendance'),
    soft(getTimeLogsByRange(session.id, week.start, week.end), [], 'week time logs'),
    soft(getHolidaysInRange(week.start, week.end), [], 'week holidays'),
    soft(getUpcomingHolidays(120), [], 'upcoming holidays'),
    soft(getEmployeePayslips(session.id), [], 'payslips'),
    soft(getStarAllowance(session.id), null, 'star allowance'),
    soft(getStarsReceived(session.id), null, 'stars received'),
    soft(getEmployeeAttendanceChangeRequests(session.id), [], 'change requests'),
  ]);

  const days = buildWeek({
    mondayUTC: week.mondayUTC,
    todayUTC: week.todayUTC,
    attendance: weekAttendance,
    timeLogs: weekLogs,
    holidays: weekHolidays,
    leaves: leaveRequests,
    clockedInToday: timeLogSummary.is_clocked_in,
  });
  const weekHours = days.reduce((s, d) => s + d.hours, 0);
  const daysToFix = days.filter((d) => d.state === 'missing' || d.state === 'absent').length;

  // WFH is a work arrangement, not leave, so it's not counted here.
  const pendingLeaves = leaveRequests.filter((l) => l.status === 'pending' && l.leave_type !== 'wfh').length;
  const pendingFixes = changeRequests.filter((r) => r.status === 'pending').length;

  const nextHoliday = upcoming.find((h) => h.holiday_type !== 'floater' && h.holiday_type !== 'optional') ?? upcoming[0];
  const latestPayslip = [...payslips].sort((a, b) => b.month.localeCompare(a.month))[0] ?? null;

  const todayLabel = new Date(week.todayUTC).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });

  return (
    <DashboardView
      employeeId={session.id}
      firstName={session.name.split(' ')[0]}
      role={session.role}
      department={session.department}
      greeting={greeting()}
      todayLabel={todayLabel}
      timeLogSummary={timeLogSummary}
      days={days}
      weekHours={weekHours}
      pendingLeaves={pendingLeaves}
      daysToFix={daysToFix}
      pendingFixes={pendingFixes}
      leaveBalances={leaveBalances}
      nextHoliday={nextHoliday}
      latestPayslip={latestPayslip ? { id: latestPayslip.id, month: latestPayslip.month, net_salary: latestPayslip.net_salary } : null}
      starsReceived={starsReceived}
      starAllowance={starAllowance}
      sidebar={<UpcomingEventsSidebar initialEvents={monthEvents} year={year} month={month} />}
    />
  );
}
