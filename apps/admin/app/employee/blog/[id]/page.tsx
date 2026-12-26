/** Blog management (employee portal): edit one article. Blog team only. */

import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { requireFullPortalAccess } from '@/lib/erp/employee-portal-auth';
import { getBlogEditorForEmployee } from '@/lib/blog/access';
import { loadBlogEditor } from '@/lib/blog/pages';
import BlogEditorView from '@/components/blog/BlogEditorView';

export const metadata: Metadata = { title: 'Edit article' };

export default async function EmployeeEditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireFullPortalAccess();
  if (!(await getBlogEditorForEmployee(session.id))) redirect('/employee/dashboard');

  const data = await loadBlogEditor((await params).id);
  if (data === 'not-found') notFound();
  return <BlogEditorView key={data.post?.id} base='/employee/blog' {...data} />;
}
