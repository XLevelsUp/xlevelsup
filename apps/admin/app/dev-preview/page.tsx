/**
 * DEV ONLY — the redesigned employee portal filled with sample data, so it can
 * be looked at without signing in: http://localhost:3001/dev-preview
 * (?page=dashboard | leave | payslips | holidays). Returns 404 in production.
 *
 * Nothing here is real and nothing is saved: buttons that talk to the server
 * (clock in, apply for leave, give a star) fail without a login.
 */
import { notFound } from 'next/navigation';
import type { Attendance, LeaveBalance, LeaveRequest, TimeLog, TimeLogSummary } from '@/types/erp';
import type { CompanyHoliday, UpcomingHoliday } from '@/lib/erp/holidays';
import type { EmployeePayslip } from '@/lib/erp/payroll';
import type { UpcomingEvent } from '@/actions/erp/events';
import { getTodayIST } from '@/lib/erp/utils';
import EmployeeShell from '@/components/employee/shell/EmployeeShell';
import DashboardView from '@/components/employee/dashboard/DashboardView';
import { buildWeek, weekRange } from '@/components/employee/dashboard/week';
import UpcomingEventsSidebar from '@/components/erp/UpcomingEventsSidebar';
import LeaveBalanceRings from '@/components/employee/LeaveBalanceRings';
import LongWeekendTips from '@/components/employee/LongWeekendTips';
import LeaveRequestForm from '@/components/erp/employee/LeaveRequestForm';
import LeaveRequestList from '@/components/erp/employee/LeaveRequestList';
import PayslipList from '@/components/erp/employee/PayslipList';
import EmployeeHolidayCalendar from '@/components/erp/employee/EmployeeHolidayCalendar';
import AddToCalendarButton from '@/components/employee/AddToCalendarButton';
import { Card, CardTitle, EmptyState, PageHeader } from '@/components/employee/ui';

export const metadata = { title: 'Portal preview (sample data)', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const DAY = 86400000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const now = () => Date.now();
const ts = (o: Partial<TimeLog>) =>
  ({ employee_id: 0, status: 'completed', created_at: '', updated_at: '', ...o }) as TimeLog;

function sample() {
  const { year, month, day } = getTodayIST();
  const week = weekRange(year, month, day);
  const today = iso(week.todayUTC);

  // Earlier weekdays this week: present, except Wednesday's forgotten clock-out.
  const attendance: Attendance[] = [];
  const logs: TimeLog[] = [];
  for (let i = 0; i < 5; i++) {
    const utc = week.mondayUTC + i * DAY;
    if (utc >= week.todayUTC) break;
    const date = iso(utc);
    const forgot = i === 2;
    attendance.push({ id: i, employee_id: 0, date, status: forgot ? 'in_progress' : 'present', created_at: '', updated_at: '' });
    logs.push(ts({ id: 100 + i, date, clock_in_time: `${date}T04:30:00Z`, total_hours: forgot ? 0 : [9.2, 8.6, 0, 9.4][i] ?? 9 }));
  }

  const active = ts({ id: 900, date: today, status: 'active', clock_in_time: new Date(now() - 3.2 * 3600000).toISOString() });
  const morning = ts({
    id: 899,
    date: today,
    clock_in_time: new Date(now() - 6 * 3600000).toISOString(),
    clock_out_time: new Date(now() - 4.1 * 3600000).toISOString(),
    total_hours: 1.9,
  });
  const summary: TimeLogSummary = { total_hours_today: 1.9, is_clocked_in: true, active_session: active, completed_sessions: [morning] };

  const d = (offset: number) => iso(week.todayUTC + offset * DAY);
  const holidays: CompanyHoliday[] = [
    { id: 1, date: d(-40), name: 'Diwali', holiday_type: 'public', is_active: true },
    { id: 2, date: d(14), name: 'Christmas', holiday_type: 'public', is_active: true },
    { id: 3, date: d(21), name: 'New Year’s Day', holiday_type: 'public', is_active: true },
    { id: 4, date: d(35), name: 'Pongal', holiday_type: 'public', is_active: true },
    { id: 5, date: d(36), name: 'Thiruvalluvar Day', holiday_type: 'floater', is_active: true },
    { id: 6, date: d(46), name: 'Republic Day', holiday_type: 'public', is_active: true },
  ];
  const upcoming: UpcomingHoliday[] = holidays
    .map((h) => ({ ...h, daysUntil: Math.round((Date.parse(`${h.date}T00:00:00Z`) - week.todayUTC) / DAY) }))
    .filter((h) => h.daysUntil >= 0);
  // Make the tips show something whatever weekday today is: put one holiday on a Tuesday and one on a Thursday.
  const nextDow = (dow: number, from: number) => {
    let t = week.todayUTC + from * DAY;
    while (new Date(t).getUTCDay() !== dow) t += DAY;
    return t;
  };
  upcoming.push(
    { id: 7, date: iso(nextDow(2, 50)), name: 'Company Foundation Day', holiday_type: 'company', is_active: true, daysUntil: Math.round((nextDow(2, 50) - week.todayUTC) / DAY) },
    { id: 8, date: iso(nextDow(4, 60)), name: 'Tamil New Year', holiday_type: 'public', is_active: true, daysUntil: Math.round((nextDow(4, 60) - week.todayUTC) / DAY) },
  );
  upcoming.sort((a, b) => a.daysUntil - b.daysUntil);

  const bal = (id: number, leave_type: string, total: number, used: number): LeaveBalance => ({
    id, employee_id: 0, year, leave_type, total_allocated: total, used_days: used, remaining_days: total - used, created_at: '', updated_at: '',
  });
  const balances = [bal(1, 'casual', 18, 7.5), bal(2, 'sick', 6, 1), bal(3, 'floater', 2, 1), bal(4, 'earned', 3, 0)];

  const req = (id: number, leave_type: LeaveRequest['leave_type'], start: number, end: number, status: LeaveRequest['status'], reason: string, extra: Partial<LeaveRequest> = {}): LeaveRequest => ({
    id, employee_id: 0, leave_type, start_date: d(start), end_date: d(end), total_days: end - start + 1, is_half_day: false, reason, status, created_at: d(start - 10), updated_at: '', ...extra,
  });
  const requests = [
    req(1, 'casual', 15, 16, 'pending', 'Family trip over the Christmas weekend'),
    req(2, 'wfh', 3, 3, 'approved', 'Plumber visit at home'),
    req(3, 'sick', -12, -12, 'approved', 'Fever', { review_comments: 'Get well soon!', reviewed_at: d(-11) }),
    req(4, 'casual', -30, -29, 'rejected', 'Cousin’s wedding', { review_comments: 'Launch week — can we move this?', reviewed_at: d(-35) }),
  ];

  const payslips: EmployeePayslip[] = Array.from({ length: 10 }, (_, i) => {
    const dt = new Date(Date.UTC(year, month - 2 - i, 1));
    const m = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
    const gross = i < 4 ? 62000 : 56000;
    const pf = 1800, pt = 208;
    return {
      id: 500 + i, month: m, net_salary: gross - pf - pt - (i === 1 ? 1500 : 0), paid_at: `${m}-30`, receipt_path: '',
      breakdown: { gross_salary: gross, basic_salary: gross * 0.5, hra: gross * 0.2, special_allowance: gross * 0.25, other_allowance: gross * 0.05, pf_deduction: pf, esi_deduction: 0, professional_tax_deduction: pt, tds_deduction: i === 1 ? 1500 : 0, other_structured_deduction: 0, total_deductions: pf + pt },
    } as EmployeePayslip;
  });

  const events: UpcomingEvent[] = [
    { type: 'birthday', title: 'Priya’s birthday', date: d(2), daysUntil: 2 },
    { type: 'anniversary', title: 'Arun · 3 years at XLEVELSUP', date: d(5), daysUntil: 5 },
    { type: 'birthday', title: 'Karthik’s birthday', date: d(9), daysUntil: 9 },
  ];

  return { year, month, week, attendance, logs, summary, holidays, upcoming, balances, requests, payslips, events };
}

const PAGES = ['dashboard', 'leave', 'payslips', 'holidays'];

export default async function DevPreviewPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  if (process.env.NODE_ENV === 'production') notFound();
  const { page: raw } = await searchParams;
  const page = raw ?? 'dashboard';
  const s = sample();

  let body: React.ReactNode;
  if (page === 'dashboard') {
    const days = buildWeek({
      mondayUTC: s.week.mondayUTC, todayUTC: s.week.todayUTC, attendance: s.attendance, timeLogs: s.logs,
      holidays: [], leaves: s.requests, clockedInToday: true,
    });
    body = (
      <DashboardView
        employeeId={0}
        firstName='Aditi'
        role='Senior Designer'
        department='Creative'
        greeting='Good afternoon'
        todayLabel={new Date(s.week.todayUTC).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}
        timeLogSummary={s.summary}
        days={days}
        weekHours={days.reduce((t, x) => t + x.hours, 0)}
        pendingLeaves={1}
        daysToFix={days.filter((x) => x.state === 'missing' || x.state === 'absent').length}
        pendingFixes={0}
        leaveBalances={s.balances}
        nextHoliday={s.upcoming[0]}
        latestPayslip={{ id: s.payslips[0].id, month: s.payslips[0].month, net_salary: s.payslips[0].net_salary }}
        starsReceived={{ thisMonth: 7, total: 41 }}
        starAllowance={{ remaining: 2, allowance: 3 }}
        sidebar={<UpcomingEventsSidebar initialEvents={s.events} year={s.year} month={s.month} />}
      />
    );
  } else if (page === 'leave') {
    body = (
      <div>
        <PageHeader eyebrow='Leave' title='Time off' subtitle='Check what you have left, plan around holidays and track your requests' />
        <div className='space-y-4 lg:space-y-6'>
          <Card>
            <CardTitle icon='leave'>Leave left this year</CardTitle>
            <LeaveBalanceRings balances={s.balances} />
          </Card>
          <LongWeekendTips holidays={s.upcoming} />
          <div className='grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6'>
            <div id='apply' className='scroll-mt-20'>
              <LeaveRequestForm employeeId={0} leaveBalances={s.balances} />
            </div>
            <div className='min-w-0 lg:col-span-2'>
              <LeaveRequestList requests={s.requests} employeeId={0} />
            </div>
          </div>
        </div>
      </div>
    );
  } else if (page === 'payslips') {
    body = (
      <div>
        <PageHeader eyebrow='Pay' title='Payslips' subtitle='Amounts stay hidden until you choose to show them' />
        <PayslipList payslips={s.payslips} />
      </div>
    );
  } else if (page === 'holidays') {
    const all = [...s.holidays, ...s.upcoming.filter((u) => u.id > 6)];
    body = (
      <div>
        <PageHeader
          eyebrow='Holidays'
          title='Holiday calendar'
          subtitle={`Next: ${s.upcoming[0].name} — in ${s.upcoming[0].daysUntil} days`}
          actions={<AddToCalendarButton holidays={all} year={s.year} />}
        />
        <div className='space-y-4 lg:space-y-6'>
          <LongWeekendTips holidays={s.upcoming} />
          <EmployeeHolidayCalendar holidays={all} initialYear={s.year} />
        </div>
      </div>
    );
  } else {
    body = (
      <Card>
        <EmptyState icon='key' title='Not in the preview'>
          This page needs real data — sign in to see it. The preview covers {PAGES.join(', ')}.
        </EmptyState>
      </Card>
    );
  }

  return (
    <>
      <div className='relative z-[45] bg-amber-400 px-4 py-1.5 text-center text-xs font-semibold text-black lg:pl-64'>
        Preview with sample data · nothing here is real or saved
      </div>
      <EmployeeShell
        user={{ name: 'Aditi Raman', employeeCode: 'XLU012', role: 'Senior Designer', freelancer: false, viaAdmin: false }}
        preview={{ base: '/dev-preview', page }}
      >
        {body}
      </EmployeeShell>
    </>
  );
}
