'use client';

/**
 * The articles list: search by title, filter by status and category, a New
 * article button, and a table with Edit and Delete on each row. Filters live
 * in the URL (?q=&status=&category=) so the server does the filtering.
 * Used by both /erp/blog and /employee/blog; `base` is this page's path.
 *
 * Each row's actions: edit, view on site (published only), preview,
 * publish or unpublish, and delete.
 */

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { createBlogPreviewLinkAction, deleteBlogPostAction, publishBlogPostAction, unpublishBlogPostAction } from '@/actions/blog';
import { isScheduled } from '@/lib/blog/publish';
import { formatBlogDate } from '@/lib/blog/text';
import { articleUrl } from '@/lib/blog/site';
import SiteRefreshNotice from './SiteRefreshNotice';
import { confirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from '@/lib/toast';
import { BLOG_STATUSES, BLOG_STATUS_LABEL, type BlogCategory, type BlogPostSummary } from '@/lib/blog/types';

const STATUS_STYLE = {
  draft: 'bg-gray-500/15 text-gray-300 border-gray-500/30',
  published: 'bg-green-500/15 text-green-400 border-green-500/30',
  unpublished: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
} as const;

const fmt = formatBlogDate; // "26 Dec 2026", date only

const control = 'rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-[var(--cyan)]/50 focus:outline-none';

export default function BlogListView({ base, posts, categories, loadError }: {
  base: string;
  posts: BlogPostSummary[];
  categories: BlogCategory[];
  /** Set when the blog tables can't be read (e.g. the migration hasn't run yet). */
  loadError?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [pending, startTransition] = useTransition();
  const [siteStale, setSiteStale] = useState(false); // the website couldn't be told about the last change

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ''}`));
  };

  const remove = async (post: BlogPostSummary) => {
    const ok = await confirmDialog({
      title: `Delete “${post.title || 'Untitled'}”?`,
      message: 'It disappears from this list and the website. The database keeps a copy, but there is no undo button.',
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    const res = await deleteBlogPostAction(post.id);
    if (!res.success) return void toast.error(res.error);
    if (!res.siteRefreshed) setSiteStale(true);
    toast.success('Article deleted');
    router.refresh();
  };

  const publish = async (post: BlogPostSummary) => {
    const ok = await confirmDialog({
      title: `Publish “${post.title || 'Untitled'}”?`,
      message: 'Everyone will be able to see it on xlevelsup.com/blog.',
      confirmLabel: 'Publish',
    });
    if (!ok) return;
    const res = await publishBlogPostAction(post.id);
    if (!res.success) return void toast.error(res.error);
    if (!res.siteRefreshed) setSiteStale(true);
    toast.success('Published');
    router.refresh();
  };

  const unpublish = async (post: BlogPostSummary) => {
    const ok = await confirmDialog({
      title: `Unpublish “${post.title || 'Untitled'}”?`,
      message: 'It will be hidden from the website but stay saved here. You can publish it again later.',
      confirmLabel: 'Unpublish',
      tone: 'danger',
    });
    if (!ok) return;
    const res = await unpublishBlogPostAction(post.id);
    if (!res.success) return void toast.error(res.error);
    if (!res.siteRefreshed) setSiteStale(true);
    toast.success('Unpublished');
    router.refresh();
  };

  const preview = async (post: BlogPostSummary) => {
    const tab = window.open('about:blank', '_blank'); // inside the click, so pop-up blockers allow it
    const res = await createBlogPreviewLinkAction(post.id);
    if (!res.success) { tab?.close(); return void toast.error(res.error); }
    if (tab) tab.location.href = res.url;
    else window.open(res.url, '_blank', 'noopener');
  };

  const filtered = params.has('q') || params.has('status') || params.has('category');

  return (
    <main className='mx-auto w-full max-w-7xl min-w-0 space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8'>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div>
          <h1 className='text-2xl font-bold text-white'>Blog management</h1>
          <p className='mt-1 text-sm text-gray-400'>Articles for xlevelsup.com/blog. Only the blog team can see this page.</p>
        </div>
        <Link href={`${base}/new`} className='rounded-lg bg-gradient-to-r from-[var(--cyan)] to-[var(--purple)] px-5 py-2 text-sm font-semibold text-white transition-shadow hover:shadow-lg hover:shadow-[var(--purple)]/40'>
          + New article
        </Link>
      </div>

      <SiteRefreshNotice show={siteStale} onDone={() => setSiteStale(false)} />

      {loadError && (
        <p role='alert' className='rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200'>{loadError}</p>
      )}

      <section className='space-y-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:p-5'>
        <form
          className='flex flex-wrap gap-3'
          role='search'
          onSubmit={(e) => { e.preventDefault(); setFilter('q', q.trim()); }}
        >
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder='Search by title' aria-label='Search by title' className={`${control} min-w-[200px] flex-1`} />
          <select value={params.get('status') ?? ''} onChange={(e) => setFilter('status', e.target.value)} aria-label='Filter by status' className={control}>
            <option value=''>All status</option>
            {BLOG_STATUSES.map((s) => <option key={s} value={s}>{BLOG_STATUS_LABEL[s]}</option>)}
          </select>
          <select value={params.get('category') ?? ''} onChange={(e) => setFilter('category', e.target.value)} aria-label='Filter by category' className={control}>
            <option value=''>All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button type='submit' className='rounded-lg bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/20'>Search</button>
          {filtered && (
            <button type='button' onClick={() => { setQ(''); startTransition(() => router.replace(pathname)); }} className='rounded-lg px-3 py-2 text-sm text-gray-400 hover:text-white'>Clear</button>
          )}
        </form>

        <p className='text-xs text-gray-500' aria-live='polite'>
          {pending ? 'Loading…' : `${posts.length} article${posts.length === 1 ? '' : 's'}`}
        </p>

        {posts.length === 0 ? (
          <div className='py-10 text-center text-sm text-gray-400'>
            {filtered ? 'No articles match these filters.' : 'No articles yet. Click “New article” to write the first one.'}
          </div>
        ) : (
          <div className='overflow-x-auto'>
            <table className='w-full min-w-[1040px] text-sm'>
              <thead>
                <tr className='border-b border-white/10 text-left text-gray-400'>
                  <th scope='col' className='py-2 pr-4 font-medium'>Title</th>
                  <th scope='col' className='py-2 pr-4 font-medium'>Status</th>
                  <th scope='col' className='py-2 pr-4 font-medium'>Category</th>
                  <th scope='col' className='py-2 pr-4 font-medium'>Author</th>
                  <th scope='col' className='py-2 pr-4 font-medium'>Created</th>
                  <th scope='col' className='py-2 pr-4 font-medium'>Updated</th>
                  <th scope='col' className='py-2 pr-4 font-medium'>Published</th>
                  <th scope='col' className='py-2 font-medium'><span className='sr-only'>Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {posts.map((p) => (
                  <tr key={p.id} className='border-b border-white/5 align-middle'>
                    <td className='max-w-[320px] py-3 pr-4'>
                      <Link href={`${base}/${p.id}`} className='font-medium text-white hover:text-[var(--cyan)]'>{p.title || 'Untitled'}</Link>
                      <span className='block truncate text-xs text-gray-500'>/blog/{p.slug}</span>
                    </td>
                    <td className='py-3 pr-4'>
                      {isScheduled(p.status, p.publishedAt) ? (
                        <span className='rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-300' title='Goes live on its publish date'>Scheduled</span>
                      ) : (
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[p.status]}`}>{BLOG_STATUS_LABEL[p.status]}</span>
                      )}
                    </td>
                    <td className='py-3 pr-4 text-gray-300'>{p.categoryName ?? '—'}</td>
                    <td className='py-3 pr-4 text-gray-300'>{p.authorName}</td>
                    <td className='whitespace-nowrap py-3 pr-4 text-gray-400'>{fmt(p.createdAt)}</td>
                    <td className='whitespace-nowrap py-3 pr-4 text-gray-400'>{fmt(p.updatedAt)}</td>
                    <td className='whitespace-nowrap py-3 pr-4 text-gray-400'>{p.status === 'published' ? fmt(p.publishedAt) : '—'}</td>
                    <td className='py-3'>
                      {/* Inline, not a dropdown: a dropdown would be clipped by the table's sideways scroll. */}
                      <div className='flex flex-wrap justify-end gap-1' role='group' aria-label={`Actions for ${p.title || 'Untitled'}`}>
                        <Link href={`${base}/${p.id}`} className='rounded-md px-2 py-1 text-xs text-gray-200 hover:bg-white/10'>Edit</Link>
                        {p.status === 'published' && (
                          <a href={articleUrl(p.slug)} target='_blank' rel='noopener noreferrer' className='rounded-md px-2 py-1 text-xs text-gray-200 hover:bg-white/10'>View ↗</a>
                        )}
                        <button type='button' onClick={() => preview(p)} className='rounded-md px-2 py-1 text-xs text-gray-200 hover:bg-white/10'>Preview</button>
                        {p.status === 'published' ? (
                          <button type='button' onClick={() => unpublish(p)} className='rounded-md px-2 py-1 text-xs text-amber-300 hover:bg-amber-500/10'>Unpublish</button>
                        ) : (
                          <button type='button' onClick={() => publish(p)} className='rounded-md px-2 py-1 text-xs text-[var(--cyan)] hover:bg-white/10'>Publish</button>
                        )}
                        <button type='button' onClick={() => remove(p)} className='rounded-md px-2 py-1 text-xs text-red-300 hover:bg-red-500/10'>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
