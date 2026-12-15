/**
 * The "Today" dashboard's layout, fed by app/employee/dashboard/page.tsx (real
 * data) and app/dev-preview (sample data), so both render the same thing.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { LeaveBalance, TimeLogSummary } from '@/types/erp';
import type { UpcomingHoliday } from '@/lib/erp/holidays';
import ClockInOut from '@/components/erp/employee/ClockInOut';
import { ButtonLink, Card, CardTitle, PageHeader, StatTile } from '../ui';
import { Icon } from '../icons';
import LeaveBalanceRings from '../LeaveBalanceRings';
import WeekStrip from './WeekStrip';
import LatestPayslipCard from './LatestPayslipCard';
import type { WeekDay } from './week';

export interface DashboardViewProps {
  employeeId: number;
  firstName: string;
  role: string;
  department: string;
  greeting: string;
  todayLabel: string;
  timeLogSummary: TimeLogSummary;
  days: WeekDay[];
  weekHours: number;
  pendingLeaves: number;
  daysToFix: number;
  pendingFixes: number;
  leaveBalances: LeaveBalance[];
  nextHoliday: UpcomingHoliday | undefined;
  latestPayslip: { id: number; month: string; net_salary: number } | null;
  starsReceived: { thisMonth: number; total: number } | null;
  starAllowance: { remaining: number; allowance: number } | null;
  sidebar?: ReactNode;
}

export default function DashboardView({
  employeeId,
  firstName,
  role,
  department,
  greeting,
  todayLabel,
  timeLogSummary,
  days,
  weekHours,
  pendingLeaves,
  daysToFix,
  pendingFixes,
  leaveBalances,
  nextHoliday,
  latestPayslip,
  starsReceived,
  starAllowance,
  sidebar,
}: DashboardViewProps) {
  return (
    <div className='grid grid-cols-1 items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_320px]'>
      <div className='min-w-0'>
        <PageHeader
          eyebrow={todayLabel}
          title={`${greeting}, ${firstName}`}
          subtitle={`${role}${department ? ` · ${department}` : ''}`}
          actions={
            <>
              <ButtonLink href='/employee/leave#apply' variant='primary' icon='plus'>
                Apply for leave
              </ButtonLink>
              <ButtonLink href='/employee/attendance#request' icon='edit'>
                Fix attendance
              </ButtonLink>
            </>
          }
        />

        <div className='grid grid-cols-1 gap-4 lg:grid-cols-5 lg:gap-6'>
          <div className='lg:col-span-2'>
            <ClockInOut employeeId={employeeId} initialSummary={timeLogSummary} />
          </div>

          <Card className='lg:col-span-3'>
            <CardTitle icon='calendar' href='/employee/attendance' linkLabel='Attendance'>
              This week
            </CardTitle>
            <WeekStrip days={days} />
            <div className='mt-5 grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-4'>
              <div>
                <p className='text-xs text-white/45'>Hours this week</p>
                <p className='mt-1 text-lg font-semibold tabular-nums'>{weekHours.toFixed(1)}h</p>
              </div>
              <Link href='/employee/leave' className='rounded-lg transition-colors hover:bg-white/[0.03]'>
                <p className='text-xs text-white/45'>Leave pending</p>
                <p className={`mt-1 text-lg font-semibold tabular-nums ${pendingLeaves ? 'text-amber-300' : ''}`}>{pendingLeaves}</p>
              </Link>
              <Link href='/employee/attendance' className='rounded-lg transition-colors hover:bg-white/[0.03]'>
                <p className='text-xs text-white/45'>{daysToFix ? 'Days to fix' : 'Fixes pending'}</p>
                <p className={`mt-1 text-lg font-semibold tabular-nums ${daysToFix ? 'text-rose-300' : pendingFixes ? 'text-amber-300' : ''}`}>
                  {daysToFix || pendingFixes}
                </p>
              </Link>
            </div>
          </Card>
        </div>

        <Card className='mt-4 lg:mt-6'>
          <CardTitle icon='leave' href='/employee/leave' linkLabel='Leave'>
            Leave left this year
          </CardTitle>
          <LeaveBalanceRings balances={leaveBalances} href='/employee/leave' />
        </Card>

        <div className='mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-6 lg:grid-cols-3 lg:gap-6'>
          <Link
            href='/employee/holidays'
            className='group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111118] p-5 transition-colors hover:border-white/15'
          >
            <span aria-hidden className='pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-fuchsia-500/10 blur-2xl' />
            <p className='flex items-center gap-2 text-xs text-white/50'>
              <Icon name='holiday' className='h-4 w-4' />
              Next holiday
            </p>
            {nextHoliday ? (
              <>
                <p className='mt-3 text-lg font-semibold leading-snug text-white'>{nextHoliday.name}</p>
                <p className='mt-1 text-sm text-white/55'>
                  {new Date(`${nextHoliday.date}T00:00:00Z`).toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    timeZone: 'UTC',
                  })}
                </p>
                <p className='mt-4 text-3xl font-semibold tabular-nums text-fuchsia-300'>
                  {nextHoliday.daysUntil === 0 ? 'Today' : nextHoliday.daysUntil === 1 ? 'Tomorrow' : `${nextHoliday.daysUntil} days`}
                </p>
              </>
            ) : (
              <p className='mt-3 text-sm text-white/45'>No holidays in the next few months.</p>
            )}
          </Link>

          <LatestPayslipCard payslip={latestPayslip} />

          <div className='grid grid-cols-2 gap-4 sm:col-span-2 lg:col-span-1 lg:grid-cols-1'>
            <StatTile
              label='Stars this month'
              value={
                <span className='inline-flex items-center gap-1.5'>
                  <Icon name='star' className='h-5 w-5 text-amber-300' strokeWidth={2} />
                  {starsReceived?.thisMonth ?? 0}
                </span>
              }
              hint={`${starsReceived?.total ?? 0} received in total`}
              tone='amber'
              href='/employee/stars'
            />
            <StatTile
              label='Stars left to give today'
              value={starAllowance ? `${starAllowance.remaining}/${starAllowance.allowance}` : '—'}
              hint='Recognise a teammate'
              href='/employee/leaderboard'
            />
          </div>
        </div>
      </div>

      {sidebar}
    </div>
  );
}
