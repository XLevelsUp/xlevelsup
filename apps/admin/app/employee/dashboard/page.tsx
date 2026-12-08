/**
 * Employee Portal Dashboard
 */

import { requireFullPortalAccess } from '@/lib/erp/employee-portal-auth';
import {
  getEmployeeLeaveRequests,
  getEmployeeLeaveBalance,
} from '@/lib/erp/leave-requests';
import { getEmployeeById } from '@/lib/erp/employees';
import { getTimeLogSummary } from '@/lib/erp/time-logs';
import { employeeLogoutAction } from '@/actions/erp/employee-auth';
import { getMonthEventsAction } from '@/actions/erp/events';
import { getTodayIST } from '@/lib/erp/utils';
import ClockInOut from '@/components/erp/employee/ClockInOut';
import UpcomingEventsSidebar from '@/components/erp/UpcomingEventsSidebar';
import SubmitButton from '@/components/ui/SubmitButton';
import Link from 'next/link';

export default async function EmployeeDashboardPage() {
  const session = await requireFullPortalAccess();
  const { year, month } = getTodayIST();
  // Independent reads, so they run side by side — this page is also what
  // every clock in/out re-renders, so its load time is part of each click.
  const [employee, leaveRequests, leaveBalances, timeLogSummary, monthEvents] = await Promise.all([
    getEmployeeById(session.id),
    getEmployeeLeaveRequests(session.id),
    // Only the annual balance is shown here, so skip the earned-leave recompute.
    getEmployeeLeaveBalance(session.id, undefined, { syncEarned: false }),
    getTimeLogSummary(session.id),
    // This month's birthdays, anniversaries and holidays for the calendar
    // sidebar — fetched here so it paints with real content on first load,
    // same as the admin dashboard; other months load client-side.
    getMonthEventsAction(year, month),
  ]);

  // Get pending leave requests. WFH is a work arrangement, not leave — the
  // employee still worked that day — so it's excluded here, matching how
  // leave balances already treat it.
  const pendingLeaves = leaveRequests.filter((l) => l.status === 'pending' && l.leave_type !== 'wfh');
  const approvedLeaves = leaveRequests.filter((l) => l.status === 'approved' && l.leave_type !== 'wfh');

  // Get annual leave balance
  const annualLeaveBalance = leaveBalances.find(
    (b) => b.leave_type === 'annual',
  );

  return (
    <div className='min-h-screen bg-gradient-to-br from-[#0a0a0a] to-[#1a1a1a]'>
      {/* Header */}
      <header className='bg-[#1a1a1a] border-b border-gray-800'>
        <div className='max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-8 py-4'>
          <div className='flex items-center justify-between'>
            <div>
              <h1 className='text-2xl font-bold bg-gradient-to-r from-[var(--cyan)] to-[var(--purple)] bg-clip-text text-transparent'>
                Employee Portal
              </h1>
              <p className='text-gray-400 text-sm mt-1'>
                Welcome, {session.name}!
              </p>
            </div>
            <form action={employeeLogoutAction}>
              <SubmitButton
                pendingText='Logging out…'
                className='px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors text-sm'
              >
                Logout
              </SubmitButton>
            </form>
          </div>
        </div>
      </header>

      {/* Main Content — widened from max-w-7xl (header too, so they line
          up) so the calendar sidebar fits alongside without squeezing the
          cards; same layout as the admin dashboard. Below xl the sidebar
          drops under the content. */}
      <main className='max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        <div className='grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 items-start'>
          <div className='min-w-0'>
        <div className='grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6'>
          {/* Clock In/Out - Takes 1 column */}
          <div className='lg:col-span-1'>
            <ClockInOut
              employeeId={session.id}
              initialSummary={timeLogSummary}
            />
          </div>

          {/* Profile Card - Takes 2 columns */}
          <div className='lg:col-span-2'>
            <div className='bg-[#1a1a1a] border border-gray-800 rounded-lg p-6 h-full'>
              <div className='flex items-center justify-between mb-4'>
                <h2 className='text-xl font-bold text-white'>Your Profile</h2>
                <Link
                  href='/employee/profile'
                  className='text-sm text-[var(--cyan)] hover:underline'
                >
                  Edit Profile
                </Link>
              </div>
              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <p className='text-gray-400 text-sm'>Employee ID</p>
                  <p className='text-white font-medium'>
                    {employee?.employee_id}
                  </p>
                </div>
                <div>
                  <p className='text-gray-400 text-sm'>Department</p>
                  <p className='text-white font-medium'>{session.department}</p>
                </div>
                <div>
                  <p className='text-gray-400 text-sm'>Role</p>
                  <p className='text-white font-medium'>{session.role}</p>
                </div>
                <div>
                  <p className='text-gray-400 text-sm'>Email</p>
                  <p className='text-white font-medium'>{session.email}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Leave Balance Card */}
        {annualLeaveBalance && (
          <div className='bg-[#1a1a1a] border border-gray-800 rounded-lg p-6 mb-6'>
            <h2 className='text-xl font-bold text-white mb-4'>Leave Balance</h2>
            <div className='grid grid-cols-3 gap-4'>
              <div className='text-center'>
                <p className='text-3xl font-bold text-[var(--cyan)]'>
                  {annualLeaveBalance.total_allocated}
                </p>
                <p className='text-gray-400 text-sm mt-1'>Total Allocated</p>
              </div>
              <div className='text-center'>
                <p className='text-3xl font-bold text-yellow-500'>
                  {annualLeaveBalance.used_days}
                </p>
                <p className='text-gray-400 text-sm mt-1'>Used</p>
              </div>
              <div className='text-center'>
                <p className='text-3xl font-bold text-green-500'>
                  {annualLeaveBalance.remaining_days}
                </p>
                <p className='text-gray-400 text-sm mt-1'>Remaining</p>
              </div>
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className='grid grid-cols-1 md:grid-cols-3 gap-6 mb-6'>
          <StatCard
            title='Pending Requests'
            value={pendingLeaves.length}
            color='yellow'
          />
          <StatCard
            title='Approved Leaves'
            value={approvedLeaves.length}
            color='green'
          />
          <StatCard
            title='Total Requests'
            value={leaveRequests.length}
            color='cyan'
          />
        </div>

        {/* Quick Actions */}
        <div className='bg-[#1a1a1a] border border-gray-800 rounded-lg p-6'>
          <h2 className='text-xl font-bold text-white mb-4'>Quick Actions</h2>
          <div className='grid grid-cols-1 md:grid-cols-3 2xl:grid-cols-6 gap-4'>
            <Link
              href='/employee/profile'
              className='block p-4 bg-orange-500/10 border border-orange-500/30 rounded-lg hover:bg-orange-500/20 transition-colors'
            >
              <h3 className='font-semibold text-white mb-1'>👤 My Profile</h3>
              <p className='text-sm text-gray-400'>
                Update your name, phone, and date of birth
              </p>
            </Link>
            <Link
              href='/employee/attendance'
              className='block p-4 bg-green-500/10 border border-green-500/30 rounded-lg hover:bg-green-500/20 transition-colors'
            >
              <h3 className='font-semibold text-white mb-1'>📅 Attendance</h3>
              <p className='text-sm text-gray-400'>
                View attendance and request changes
              </p>
            </Link>
            <Link
              href='/employee/leave'
              className='block p-4 bg-[var(--cyan)]/10 border border-[var(--cyan)]/30 rounded-lg hover:bg-[var(--cyan)]/20 transition-colors'
            >
              <h3 className='font-semibold text-white mb-1'>
                🏖️ Leave Requests
              </h3>
              <p className='text-sm text-gray-400'>
                View and manage your leave requests
              </p>
            </Link>
            <Link
              href='/employee/holidays'
              className='block p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg hover:bg-purple-500/20 transition-colors'
            >
              <h3 className='font-semibold text-white mb-1'>
                🎉 Holiday Calendar
              </h3>
              <p className='text-sm text-gray-400'>
                Mandatory, floater, and company holidays
              </p>
            </Link>
            <Link
              href='/employee/payslips'
              className='block p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg hover:bg-yellow-500/20 transition-colors'
            >
              <h3 className='font-semibold text-white mb-1'>💰 Payslips</h3>
              <p className='text-sm text-gray-400'>
                View and download your monthly payslips
              </p>
            </Link>
            <Link
              href='/employee/stars'
              className='block p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg hover:bg-amber-500/20 transition-colors'
            >
              <h3 className='font-semibold text-white mb-1'>⭐ Stars</h3>
              <p className='text-sm text-gray-400'>
                Your stars and the monthly leaderboard
              </p>
            </Link>
          </div>
        </div>
          </div>

          <UpcomingEventsSidebar initialEvents={monthEvents} year={year} month={month} />
        </div>
      </main>
    </div>
  );
}

function StatCard({
  title,
  value,
  color,
}: {
  title: string;
  value: number;
  color: 'yellow' | 'green' | 'cyan';
}) {
  const colorClasses = {
    yellow: 'text-yellow-500 border-yellow-500/30 bg-yellow-500/10',
    green: 'text-green-500 border-green-500/30 bg-green-500/10',
    cyan: 'text-[var(--cyan)] border-[var(--cyan)]/30 bg-[var(--cyan)]/10',
  };

  return (
    <div className={`border rounded-lg p-6 ${colorClasses[color]}`}>
      <p className='text-4xl font-bold mb-2'>{value}</p>
      <p className='text-sm text-gray-300'>{title}</p>
    </div>
  );
}
