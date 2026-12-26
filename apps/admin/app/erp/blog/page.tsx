/**
 * Blog management (ERP login): the articles list. Only people on blog_access
 * (lib/blog/access.ts) can open it; everyone else goes back to the dashboard.
 */

import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { erpPageRedirect, getSession } from '@/lib/auth';
import { getBlogEditorForErp } from '@/lib/blog/access';
import { loadBlogList } from '@/lib/blog/pages';
import ERPLayoutWrapper from '@/components/erp/ERPLayoutWrapper';
import BlogListView from '@/components/blog/BlogListView';

export const metadata: Metadata = { title: 'Blog management | XLEVELSUP' };

export default async function ErpBlogPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; category?: string }> }) {
  const session = await getSession();
  if (!session) redirect('/erp/login');
  const denied = erpPageRedirect(session);
  if (denied) redirect(denied);
  if (!(await getBlogEditorForErp(session))) redirect('/erp/dashboard');

  const data = await loadBlogList(await searchParams);
  return (
    <ERPLayoutWrapper userEmail={session.email} userRole={session.role}>
      <BlogListView base='/erp/blog' {...data} />
    </ERPLayoutWrapper>
  );
}
