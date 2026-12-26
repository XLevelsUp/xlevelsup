/**
 * Blog management (employee portal): the articles list. The portal frame comes
 * from app/employee/layout.tsx. Only people on blog_access (lib/blog/access.ts)
 * can open it; everyone else goes back to their dashboard.
 */

import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireFullPortalAccess } from '@/lib/erp/employee-portal-auth';
import { getBlogEditorForEmployee } from '@/lib/blog/access';
import { loadBlogList } from '@/lib/blog/pages';
import BlogListView from '@/components/blog/BlogListView';

export const metadata: Metadata = { title: 'Blog' };

export default async function EmployeeBlogPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; category?: string }> }) {
  const session = await requireFullPortalAccess();
  if (!(await getBlogEditorForEmployee(session.id))) redirect('/employee/dashboard');

  const data = await loadBlogList(await searchParams);
  return <BlogListView base='/employee/blog' {...data} />;
}
