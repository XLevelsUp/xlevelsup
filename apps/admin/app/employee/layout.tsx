/**
 * Shared shell for the employee portal (app/employee/**).
 *
 * A signed-in employee gets the portal frame (EmployeeShell: sidebar on
 * desktop, bottom tabs on phones, Ctrl+K palette, Give-a-Star) around every
 * page, with today's celebration banners at the top of the content. Pages
 * render only their own content. The login page, the forced password change
 * and signed-out visitors get the bare page.
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import { getEmployeeSession } from '@/lib/erp/employee-portal-auth';
import { getEmployeeAvatarUrl } from '@/lib/erp/employee-avatars';
import { getBlogEditorForEmployee } from '@/lib/blog/access';
import { getTodaysBirthdays, getTodaysWorkAnniversaries } from '@/lib/erp/employees';
import { getTodaysFestival } from '@/lib/erp/holidays';
import { getTodayIST } from '@/lib/erp/utils';
import CelebrationBanners from '@/components/employee/CelebrationBanners';
import EmployeeShell from '@/components/employee/shell/EmployeeShell';

export const metadata: Metadata = {
  title: { default: 'Employee Portal', template: '%s | XLEVELSUP Employee Portal' },
  appleWebApp: { capable: true, title: 'XLEVELSUP', statusBarStyle: 'black-translucent' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#0a0a0f',
};

function AdminViewBanner() {
  return (
    <div className='relative z-40 border-b border-[var(--cyan)]/20 bg-[var(--cyan)]/10 px-4 py-2 text-center text-xs text-[var(--cyan)] lg:pl-64'>
      Viewing your employee profile via your admin login ·{' '}
      <Link href='/erp/dashboard' className='font-semibold hover:underline'>
        Back to Admin Dashboard
      </Link>
    </div>
  );
}

export default async function EmployeeLayout({ children }: { children: React.ReactNode }) {
  const session = await getEmployeeSession();

  // Signed out (login page) or mid-forced-password-change: no frame.
  if (!session || session.require_password_change) {
    return (
      <>
        {session?.viaAdminSession && <AdminViewBanner />}
        {children}
      </>
    );
  }

  const freelancer = session.employment_type === 'freelancer';
  const [avatarUrl, blogEditor] = await Promise.all([
    // Never fails: no photo just means initials (see lib/erp/employee-avatars).
    getEmployeeAvatarUrl(session.id),
    // Never fails: any error just hides the Blog link (see lib/blog/access).
    getBlogEditorForEmployee(session.id),
  ]);
  const user = {
    name: session.name,
    employeeCode: session.employee_id,
    role: session.role,
    freelancer,
    viaAdmin: !!session.viaAdminSession,
    avatarUrl,
    canManageBlog: blogEditor !== null,
  };

  // Freelancers (attendance-only portal) skip celebration banners.
  let banners: React.ReactNode = null;
  if (!freelancer) {
    const [festival, birthdays, anniversaries] = await Promise.all([
      getTodaysFestival(),
      getTodaysBirthdays(),
      getTodaysWorkAnniversaries(),
    ]);
    const { year, month, day } = getTodayIST();
    const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    banners = (
      <CelebrationBanners
        dateKey={dateKey}
        festival={festival ? { key: festival.festivalKey, name: festival.name } : null}
        birthdays={birthdays}
        anniversaries={anniversaries}
        currentEmployeeId={session.id}
      />
    );
  }

  return (
    <>
      {session.viaAdminSession && <AdminViewBanner />}
      <EmployeeShell user={user}>
        {banners}
        {children}
      </EmployeeShell>
    </>
  );
}
