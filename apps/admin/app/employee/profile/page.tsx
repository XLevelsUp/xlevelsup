/**
 * Employee Profile Page
 */

import { requireFullPortalAccess } from '@/lib/erp/employee-portal-auth';
import { getEmployeeById } from '@/lib/erp/employees';
import EmployeeProfileForm from '@/components/erp/employee/EmployeeProfileForm';
import ChangePasswordCard from '@/components/erp/employee/ChangePasswordCard';
import ChangeOwnPasswordForm from '@/components/erp/ChangeOwnPasswordForm';
import { Card, PageHeader, ProgressRing } from '@/components/employee/ui';

export const metadata = { title: 'Profile' };

export default async function EmployeeProfilePage() {
  const session = await requireFullPortalAccess();
  const employee = await getEmployeeById(session.id);

  // What the employee can fill in themselves, for the completeness ring.
  const checks = employee
    ? [
        { label: 'Name', done: !!employee.name?.trim() },
        { label: 'Phone number', done: !!employee.phone?.trim() },
        { label: 'Date of birth', done: !!employee.date_of_birth },
      ]
    : [];
  const done = checks.filter((c) => c.done).length;

  return (
    <div className='mx-auto max-w-3xl'>
      <PageHeader eyebrow='Account' title='My profile' subtitle={`${session.employee_id} · ${session.role} · ${session.department}`} />

      <div className='space-y-4 lg:space-y-6'>
        {employee && (
          <Card className='flex items-center gap-5'>
            <ProgressRing value={done} max={checks.length} size={72} stroke={7} color={done === checks.length ? '#34d399' : '#a78bfa'}>
              <span className='text-sm font-semibold'>{Math.round((done / checks.length) * 100)}%</span>
            </ProgressRing>
            <div className='min-w-0'>
              <p className='font-medium text-white'>{done === checks.length ? 'Your profile is complete' : 'Finish your profile'}</p>
              <p className='mt-1 text-sm text-white/50'>
                {done === checks.length
                  ? 'Your birthday shows on the team calendar, so nobody misses it.'
                  : `Still missing: ${checks
                      .filter((c) => !c.done)
                      .map((c) => c.label.toLowerCase())
                      .join(', ')}.`}
              </p>
            </div>
          </Card>
        )}

        {employee ? (
          <EmployeeProfileForm employee={employee} />
        ) : (
          <p className='text-white/50'>Unable to load your profile. Please try again later.</p>
        )}

        {/* Signed in through the admin login (see getEmployeeSession): the
            password they log in with is their admin one, so that's the one
            changed here — same form as the admin panel's account menu. */}
        {session.viaAdminSession ? (
          <Card>
            <h2 className='mb-1 text-[15px] font-semibold text-white'>Change password</h2>
            <p className='mb-4 text-sm text-white/50'>
              You&apos;re signed in with your admin account, so this changes your admin login password.
            </p>
            <ChangeOwnPasswordForm />
          </Card>
        ) : (
          <ChangePasswordCard />
        )}
      </div>
    </div>
  );
}
