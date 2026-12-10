import type { Metadata } from 'next';
import { getSession } from '@/lib/auth';
import { isStarLogViewer } from '@/lib/erp/approver';
import { StarLogAccessProvider } from '@/components/erp/StarLogAccessContext';

export const metadata: Metadata = {
  title: 'ERP System | XLEVELSUP',
  description:
    'Internal ERP system for employee management, attendance, payroll, and expenses',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ERPLayout({ children }: { children: React.ReactNode }) {
  // Only decides whether the Star Log nav link shows; a failed lookup just
  // hides it. The page and export enforce access on their own.
  const session = await getSession();
  const canViewStarLog = await isStarLogViewer(session).catch(() => false);

  return (
    <StarLogAccessProvider canViewStarLog={canViewStarLog}>{children}</StarLogAccessProvider>
  );
}
