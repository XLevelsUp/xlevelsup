import type { Metadata } from 'next';
import { getSession } from '@/lib/auth';
import { isStarLogViewer } from '@/lib/erp/approver';
import { getBlogEditorForErp } from '@/lib/blog/access';
import { getLinkedEmployeeProfile } from '@/lib/erp/employee-avatars';
import { ErpViewerProvider } from '@/components/erp/ErpViewerContext';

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
  // Only decides what the nav and header show; a failed lookup just hides
  // the Star Log / Blog management links or falls back to initials. Pages
  // enforce access alone.
  const session = await getSession();
  const [canViewStarLog, blogEditor, profile] = session
    ? await Promise.all([
        isStarLogViewer(session).catch(() => false),
        getBlogEditorForErp(session), // never throws: no access on any error
        getLinkedEmployeeProfile(session.userId),
      ])
    : [false, null, null];

  return (
    <ErpViewerProvider
      viewer={{
        canViewStarLog,
        canManageBlog: blogEditor !== null,
        name: profile?.name ?? null,
        avatarUrl: profile?.avatarUrl ?? null,
      }}
    >
      {children}
    </ErpViewerProvider>
  );
}
