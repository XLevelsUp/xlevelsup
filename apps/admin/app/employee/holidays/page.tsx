/**
 * Employee Holiday Calendar Page
 */

import { requireFullPortalAccess } from '@/lib/erp/employee-portal-auth';
import { getHolidaysForYear, getUpcomingHolidays } from '@/lib/erp/holidays';
import EmployeeHolidayCalendar from '@/components/erp/employee/EmployeeHolidayCalendar';
import AddToCalendarButton from '@/components/employee/AddToCalendarButton';
import LongWeekendTips from '@/components/employee/LongWeekendTips';
import { PageHeader } from '@/components/employee/ui';

export const metadata = { title: 'Holidays' };

export default async function EmployeeHolidaysPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  await requireFullPortalAccess();

  const params = await searchParams;
  const year = params.year ? parseInt(params.year) : new Date().getFullYear();

  const [holidays, upcoming] = await Promise.all([getHolidaysForYear(year), getUpcomingHolidays(120).catch(() => [])]);
  const next = upcoming[0];

  return (
    <div>
      <PageHeader
        eyebrow='Holidays'
        title='Holiday calendar'
        subtitle={
          next
            ? `Next: ${next.name} — ${next.daysUntil === 0 ? 'today' : next.daysUntil === 1 ? 'tomorrow' : `in ${next.daysUntil} days`}`
            : 'Mandatory, floater and company holidays'
        }
        actions={<AddToCalendarButton holidays={holidays} year={year} />}
      />
      <div className='space-y-4 lg:space-y-6'>
        <LongWeekendTips holidays={upcoming} />
        <EmployeeHolidayCalendar holidays={holidays} initialYear={year} />
      </div>
    </div>
  );
}
