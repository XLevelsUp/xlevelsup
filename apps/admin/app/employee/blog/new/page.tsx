/** Blog management (employee portal): write a new article. Blog team only. */

import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { requireFullPortalAccess } from '@/lib/erp/employee-portal-auth';
import { getBlogEditorForEmployee } from '@/lib/blog/access';
import { loadBlogEditor } from '@/lib/blog/pages';
import BlogEditorView from '@/components/blog/BlogEditorView';

export const metadata: Metadata = { title: 'New article' };

export default async function EmployeeNewBlogPostPage() {
  const session = await requireFullPortalAccess();
  if (!(await getBlogEditorForEmployee(session.id))) redirect('/employee/dashboard');

  const data = await loadBlogEditor(null);
  if (data === 'not-found') notFound();
  return <BlogEditorView base='/employee/blog' {...data} />;
}
