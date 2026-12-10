/**
 * Employee Leave page: balances, long-weekend tips, the request form and the
 * employee's requests with where each one is.
 */

import { requireFullPortalAccess } from '@/lib/erp/employee-portal-auth';
import { getEmployeeLeaveRequests, getEmployeeLeaveBalance } from '@/lib/erp/leave-requests';
import { getUpcomingHolidays } from '@/lib/erp/holidays';
import LeaveRequestForm from '@/components/erp/employee/LeaveRequestForm';
import LeaveRequestList from '@/components/erp/employee/LeaveRequestList';
import LeaveBalanceRings from '@/components/employee/LeaveBalanceRings';
import LongWeekendTips from '@/components/employee/LongWeekendTips';
import { Card, CardTitle, PageHeader } from '@/components/employee/ui';

export const metadata = { title: 'Leave' };

export default async function EmployeeLeavePage() {
  const session = await requireFullPortalAccess();
  const [leaveRequests, leaveBalances, upcoming] = await Promise.all([
    getEmployeeLeaveRequests(session.id),
    getEmployeeLeaveBalance(session.id),
    getUpcomingHolidays(120).catch(() => []),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow='Leave'
        title='Time off'
        subtitle='Check what you have left, plan around holidays and track your requests'
        actions={
          <a
            href='#apply'
            className='inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-[#0a0a0f] transition-colors hover:bg-white/90 lg:hidden'
          >
            Apply for leave
          </a>
        }
      />

      <div className='space-y-4 lg:space-y-6'>
        <Card>
          <CardTitle icon='leave'>Leave left this year</CardTitle>
          <LeaveBalanceRings balances={leaveBalances} />
          <p className='mt-4 text-xs text-white/40'>
            Casual leave builds up at 1.5 days a month. The form below shows exactly what you can take now.
          </p>
        </Card>

        <LongWeekendTips holidays={upcoming} />

        <div className='grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6'>
          <div id='apply' className='scroll-mt-20 lg:col-span-1'>
            <div>
              <LeaveRequestForm employeeId={session.id} leaveBalances={leaveBalances} />
            </div>
          </div>
          <div className='min-w-0 lg:col-span-2'>
            <LeaveRequestList requests={leaveRequests} employeeId={session.id} />
          </div>
        </div>
      </div>
    </div>
  );
}
