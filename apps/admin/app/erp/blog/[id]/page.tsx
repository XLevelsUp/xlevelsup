/** Blog management (ERP login): edit one article. Blog team only. */

import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { erpPageRedirect, getSession } from '@/lib/auth';
import { getBlogEditorForErp } from '@/lib/blog/access';
import { loadBlogEditor } from '@/lib/blog/pages';
import ERPLayoutWrapper from '@/components/erp/ERPLayoutWrapper';
import BlogEditorView from '@/components/blog/BlogEditorView';

export const metadata: Metadata = { title: 'Edit article | XLEVELSUP' };

export default async function ErpEditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) redirect('/erp/login');
  const denied = erpPageRedirect(session);
  if (denied) redirect(denied);
  if (!(await getBlogEditorForErp(session))) redirect('/erp/dashboard');

  const data = await loadBlogEditor((await params).id);
  if (data === 'not-found') notFound();
  return (
    <ERPLayoutWrapper userEmail={session.email} userRole={session.role}>
      <BlogEditorView key={data.post?.id} base='/erp/blog' {...data} />
    </ERPLayoutWrapper>
  );
}
