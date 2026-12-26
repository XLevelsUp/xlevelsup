'use client';

/**
 * Write or edit one article. Two columns on a computer (content left, details
 * right), one column on a phone. Used by both /erp/blog and /employee/blog;
 * `base` is the list page to link back to.
 *
 * Top bar: View on site (when published), Preview (saves, then opens a
 * 1-hour private link), Save, Unpublish (when published) and Publish.
 */

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useTransition } from 'react';
import type { JSONContent } from '@tiptap/react';
import {
  createBlogCategoryAction,
  createBlogPreviewLinkAction,
  deleteBlogPostAction,
  publishBlogPostAction,
  saveBlogPostAction,
  unpublishBlogPostAction,
  type BlogPostForm,
} from '@/actions/blog';
import { isScheduled, listProblems, publishProblems } from '@/lib/blog/publish';
import { articleUrl } from '@/lib/blog/site';
import { confirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from '@/lib/toast';
import { formatBlogDate, istDay, isValidSlug, normaliseTags, publishMomentFor, readingMinutes, slugify, wordCount } from '@/lib/blog/text';
import { BLOG_STATUS_LABEL, DEFAULT_AUTHOR, type BlogCategory, type BlogFaq, type BlogPost } from '@/lib/blog/types';
import { pickImageFile, uploadBlogImage } from './uploadImage';
import SiteRefreshNotice from './SiteRefreshNotice';

// The editor is browser-only (it measures the page), so it never renders on the server.
const RichTextEditor = dynamic(() => import('./RichTextEditor'), {
  ssr: false,
  loading: () => <div className='h-[470px] animate-pulse rounded-xl border border-white/10 bg-white/[0.02]' />,
});

const STATUS_STYLE = {
  draft: 'bg-gray-500/15 text-gray-300 border-gray-500/30',
  published: 'bg-green-500/15 text-green-400 border-green-500/30',
  unpublished: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
} as const;

const input = 'w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-[var(--cyan)]/50 focus:outline-none';
const labelCls = 'mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-400';
const card = 'rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:p-5';

function Counter({ value, max }: { value: string; max: number }) {
  return <span className={`text-[11px] tabular-nums ${value.length > max ? 'text-red-400' : 'text-gray-500'}`}>{value.length}/{max}</span>;
}

interface ImageFieldValue { path: string | null; url: string | null }

function ImageField({ label, hint, value, onChange }: { label: string; hint: string; value: ImageFieldValue; onChange: (v: ImageFieldValue) => void }) {
  const [busy, setBusy] = useState(false);
  const choose = async () => {
    const file = await pickImageFile();
    if (!file) return;
    setBusy(true);
    try {
      const { path, url } = await uploadBlogImage(file);
      onChange({ path, url });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Image upload failed');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <span className={labelCls}>{label}</span>
      {value.url ? (
        <div className='space-y-2'>
          {/* eslint-disable-next-line @next/next/no-img-element -- Supabase public URL, shown as-is in the admin */}
          <img src={value.url} alt='' className='aspect-[3/2] w-full rounded-lg border border-white/10 object-cover' />
          <div className='flex gap-2'>
            <button type='button' onClick={choose} disabled={busy} className='rounded-lg border border-white/10 px-3 py-1.5 text-xs text-gray-200 hover:bg-white/10'>{busy ? 'Uploading…' : 'Replace'}</button>
            <button type='button' onClick={() => onChange({ path: null, url: null })} className='rounded-lg px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10'>Remove</button>
          </div>
        </div>
      ) : (
        <button type='button' onClick={choose} disabled={busy} className='flex aspect-[3/2] w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-white/15 text-sm text-gray-400 hover:border-[var(--cyan)]/40 hover:text-white'>
          <span>{busy ? 'Uploading…' : '+ Upload image'}</span>
          <span className='text-[11px] text-gray-500'>{hint}</span>
        </button>
      )}
    </div>
  );
}

export default function BlogEditorView({ base, post, categories: initialCategories }: {
  base: string;
  post: BlogPost | null;
  categories: BlogCategory[];
}) {
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const [categories, setCategories] = useState(initialCategories);
  const [dirty, setDirty] = useState(false);
  const [siteStale, setSiteStale] = useState(false); // the website couldn't be told about the last change

  // Content
  const [title, setTitle] = useState(post?.title ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  // New articles follow the title until the slug is edited by hand; existing ones never change on their own.
  const [slugTouched, setSlugTouched] = useState(!!post);
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? '');
  const [bodyHtml, setBodyHtml] = useState(post?.bodyHtml ?? '');
  const [bodyJson, setBodyJson] = useState<JSONContent | null>((post?.bodyJson as JSONContent | null) ?? null);
  const [words, setWords] = useState(() => wordCount(post?.bodyHtml ?? ''));
  const [faqs, setFaqs] = useState<BlogFaq[]>(post?.faqs ?? []);

  // Details
  const [categoryId, setCategoryId] = useState<number | null>(post?.categoryId ?? null);
  const [newCategory, setNewCategory] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>(post?.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');
  const [authorName, setAuthorName] = useState(post?.authorName ?? DEFAULT_AUTHOR);
  // Date only ("YYYY-MM-DD", India time); publishMomentFor turns it into the stored moment.
  const [publishAt, setPublishAt] = useState(istDay(post?.publishedAt ?? null));
  const [featured, setFeatured] = useState<ImageFieldValue>({ path: post?.featuredImagePath ?? null, url: post?.featuredImageUrl ?? null });
  const [featuredAlt, setFeaturedAlt] = useState(post?.featuredImageAlt ?? '');
  const [featuredCaption, setFeaturedCaption] = useState(post?.featuredImageCaption ?? '');

  // Search & sharing
  const [seoTitle, setSeoTitle] = useState(post?.seoTitle ?? '');
  const [seoDescription, setSeoDescription] = useState(post?.seoDescription ?? '');
  const [ogImage, setOgImage] = useState<ImageFieldValue>({ path: post?.ogImagePath ?? null, url: post?.ogImageUrl ?? null });
  const [canonicalUrl, setCanonicalUrl] = useState(post?.canonicalUrl ?? '');

  const touch = <T,>(set: (v: T) => void) => (v: T) => { set(v); setDirty(true); };
  const initialBody = useMemo<JSONContent | string>(() => (post?.bodyJson as JSONContent | null) ?? post?.bodyHtml ?? '', [post]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const onTitle = (v: string) => {
    setTitle(v);
    setDirty(true);
    if (!slugTouched) setSlug(slugify(v));
  };

  const addTag = (raw: string) => {
    const next = normaliseTags([...tags, ...raw.split(',')]);
    setTags(next);
    setTagDraft('');
    setDirty(true);
  };

  const addCategory = async () => {
    const name = newCategory?.trim();
    if (!name) return;
    const res = await createBlogCategoryAction(name);
    if (!res.success) return void toast.error(res.error);
    setCategories((list) => [...list, res.category].sort((a, b) => a.name.localeCompare(b.name)));
    setCategoryId(res.category.id);
    setNewCategory(null);
    setDirty(true);
    toast.success(`Category “${res.category.name}” added`);
  };

  /** The fields as the server wants them, or null (with a message) if the slug is unusable. */
  const buildForm = (): BlogPostForm | null => {
    const finalSlug = slug.replace(/-+$/, '') || slugify(title) || `draft-${Date.now().toString(36)}`;
    if (!isValidSlug(finalSlug)) {
      toast.error('The URL slug can only use lowercase letters, numbers and single hyphens.');
      return null;
    }
    return {
      title,
      slug: finalSlug,
      excerpt,
      bodyHtml,
      bodyJson,
      faqs,
      categoryId,
      tags: normaliseTags([...tags, ...tagDraft.split(',')]),
      authorName,
      publishedAt: publishMomentFor(publishAt, post?.publishedAt ?? null, post?.status === 'published'),
      featuredImagePath: featured.path,
      featuredImageAlt: featuredAlt,
      featuredImageCaption: featuredCaption,
      seoTitle,
      seoDescription,
      ogImagePath: ogImage.path,
      canonicalUrl,
    };
  };

  /** After the server stored the form: sync local state and the address bar. */
  const afterSaved = (form: BlogPostForm, savedId: number) => {
    setSlug(form.slug);
    setSlugTouched(true);
    setTagDraft('');
    setDirty(false);
    if (!post) router.replace(`${base}/${savedId}`);
    else router.refresh();
  };

  const save = () => {
    const form = buildForm();
    if (!form) return;
    startSave(async () => {
      const res = await saveBlogPostAction(post?.id ?? null, form);
      if (!res.success) return void toast.error(res.error);
      if (!res.siteRefreshed) setSiteStale(true);
      toast.success(post ? 'Saved' : 'Draft saved');
      afterSaved(form, res.id);
    });
  };

  const publish = async () => {
    const form = buildForm();
    if (!form) return;
    const problems = publishProblems({
      title: form.title,
      slug: form.slug,
      excerpt: form.excerpt,
      bodyHtml: form.bodyHtml,
      categoryId: form.categoryId,
      featuredImagePath: form.featuredImagePath,
      featuredImageAlt: form.featuredImageAlt,
    });
    if (problems.length) return void toast.error(`Before publishing, add ${listProblems(problems)}.`);
    const scheduled = form.publishedAt && new Date(form.publishedAt).getTime() > Date.now();
    const ok = await confirmDialog({
      title: status === 'published' ? 'Publish these changes?' : 'Publish this article?',
      message: scheduled
        ? `It will appear on xlevelsup.com/blog on ${formatBlogDate(form.publishedAt)}.`
        : 'Everyone will be able to see it on xlevelsup.com/blog.',
      confirmLabel: 'Publish',
    });
    if (!ok) return;
    startSave(async () => {
      const res = await publishBlogPostAction(post?.id ?? null, form);
      if (!res.success) return void toast.error(res.error);
      if (!res.siteRefreshed) setSiteStale(true);
      toast.success(scheduled ? 'Published. It will go live at the chosen date.' : 'Published');
      setPublishAt(istDay(res.publishedAt));
      afterSaved(form, res.id);
    });
  };

  const unpublish = async () => {
    if (!post) return;
    if (dirty && !(await confirmDialog({ title: 'Unpublish without saving?', message: 'Your unsaved changes will be lost. Save first if you want to keep them.', confirmLabel: 'Unpublish anyway', tone: 'danger' }))) return;
    if (!dirty && !(await confirmDialog({ title: 'Unpublish this article?', message: 'It will be hidden from the website but stay saved here. You can publish it again later.', confirmLabel: 'Unpublish', tone: 'danger' }))) return;
    startSave(async () => {
      const res = await unpublishBlogPostAction(post.id);
      if (!res.success) return void toast.error(res.error);
      if (!res.siteRefreshed) setSiteStale(true);
      setDirty(false);
      toast.success('Unpublished');
      router.refresh();
    });
  };

  /** Saves first (so the preview shows what's on screen), then opens the 1-hour preview link in a new tab. */
  const preview = () => {
    const form = buildForm();
    if (!form) return;
    // Open the tab now, inside the click, so pop-up blockers allow it; point it at the link once it exists.
    const tab = window.open('about:blank', '_blank');
    startSave(async () => {
      let id = post?.id ?? null;
      if (dirty || id === null) {
        const saved = await saveBlogPostAction(id, form);
        if (!saved.success) { tab?.close(); return void toast.error(saved.error); }
        id = saved.id;
        afterSaved(form, saved.id);
      }
      const link = await createBlogPreviewLinkAction(id);
      if (!link.success) { tab?.close(); return void toast.error(link.error); }
      if (tab) tab.location.href = link.url;
      else window.open(link.url, '_blank', 'noopener');
      toast.success('Preview opened in a new tab. The link works for 1 hour.');
    });
  };

  const remove = async () => {
    if (!post) return;
    const ok = await confirmDialog({
      title: 'Delete this article?',
      message: 'It disappears from the list and the website. The database keeps a copy, but there is no undo button.',
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    const res = await deleteBlogPostAction(post.id);
    if (!res.success) return void toast.error(res.error);
    setDirty(false);
    toast.success('Article deleted');
    router.push(base);
  };

  const status = post?.status ?? 'draft';
  const minutes = readingMinutes(words);

  return (
    <main className='mx-auto w-full max-w-7xl min-w-0 px-4 py-6 sm:px-6 sm:py-8 lg:px-8'>
      {/* Top bar */}
      <div className='mb-6 flex flex-wrap items-center justify-between gap-3'>
        <div className='flex min-w-0 flex-wrap items-center gap-3'>
          <Link href={base} className='text-sm text-gray-400 hover:text-white'>← All articles</Link>
          <h1 className='truncate text-xl font-bold text-white'>{post ? 'Edit article' : 'New article'}</h1>
          {isScheduled(status, post?.publishedAt ?? null) ? (
            <span className='rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-300' title='Goes live on its publish date'>Scheduled</span>
          ) : (
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status]}`}>{BLOG_STATUS_LABEL[status]}</span>
          )}
          {dirty && <span className='text-xs text-amber-300'>Unsaved changes</span>}
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          {status === 'published' && post && (
            <a href={articleUrl(post.slug)} target='_blank' rel='noopener noreferrer' className='rounded-lg px-3 py-2 text-sm text-gray-300 hover:bg-white/10 hover:text-white'>View on site ↗</a>
          )}
          <button type='button' onClick={preview} disabled={saving} className='rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-200 hover:bg-white/10 disabled:opacity-60'>Preview</button>
          <button type='button' onClick={save} disabled={saving} className='rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-60'>
            {saving ? 'Saving…' : status === 'published' ? 'Save changes' : 'Save draft'}
          </button>
          {status === 'published' && (
            <button type='button' onClick={unpublish} disabled={saving} className='rounded-lg border border-amber-500/30 px-4 py-2 text-sm font-semibold text-amber-300 hover:bg-amber-500/10 disabled:opacity-60'>Unpublish</button>
          )}
          <button
            type='button'
            onClick={publish}
            disabled={saving}
            className='rounded-lg bg-gradient-to-r from-[var(--cyan)] to-[var(--purple)] px-5 py-2 text-sm font-semibold text-white transition-shadow hover:shadow-lg hover:shadow-[var(--purple)]/40 disabled:opacity-60'
          >
            {status === 'published' ? (dirty ? 'Publish changes' : 'Published ✓') : 'Publish'}
          </button>
        </div>
      </div>
      {status === 'published' && dirty && (
        <p className='-mt-3 mb-5 text-xs text-amber-300'>This article is live. &ldquo;Save changes&rdquo; and &ldquo;Publish changes&rdquo; both update the live page.</p>
      )}

      <SiteRefreshNotice show={siteStale} onDone={() => setSiteStale(false)} />

      <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]'>
        {/* ── Left: content ── */}
        <div className='min-w-0 space-y-6'>
          <section className={`${card} space-y-4`}>
            <div>
              <label htmlFor='blog-title' className={labelCls}>Title</label>
              <input id='blog-title' value={title} onChange={(e) => onTitle(e.target.value)} maxLength={200} placeholder='The main heading of the article' className={`${input} text-lg font-semibold`} />
            </div>
            <div>
              <label htmlFor='blog-slug' className={labelCls}>URL slug</label>
              <div className='flex items-center rounded-lg border border-white/10 bg-black/30 focus-within:border-[var(--cyan)]/50'>
                <span className='pl-3 text-sm text-gray-500'>xlevelsup.com/blog/</span>
                <input
                  id='blog-slug'
                  value={slug}
                  // Lets a trailing hyphen through while typing; save() trims it.
                  onChange={(e) => { setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-').replace(/^-+/, '')); setSlugTouched(true); setDirty(true); }}
                  placeholder='made-from-the-title'
                  className='min-w-0 flex-1 bg-transparent py-2 pr-3 text-sm text-white focus:outline-none'
                />
              </div>
              {status === 'published' && <p className='mt-1 text-[11px] text-gray-500'>Changing this keeps the old link working: it opens the new address.</p>}
            </div>
            <div>
              <div className='flex items-center justify-between'>
                <label htmlFor='blog-excerpt' className={labelCls}>Excerpt</label>
                <Counter value={excerpt} max={400} />
              </div>
              <textarea id='blog-excerpt' value={excerpt} onChange={(e) => touch(setExcerpt)(e.target.value)} rows={3} placeholder='The short text on the blog card, also used by Google' className={input} />
            </div>
          </section>

          <section className='space-y-2'>
            <div className='flex items-center justify-between'>
              <span className={labelCls}>Article body</span>
              <span className='text-xs text-gray-500'>{words.toLocaleString()} words · {minutes} min read</span>
            </div>
            <RichTextEditor
              initialContent={initialBody}
              onChange={(html, json, count) => { setBodyHtml(html); setBodyJson(json); setWords(count); setDirty(true); }}
            />
          </section>

          <section className={`${card} space-y-3`}>
            <div className='flex items-center justify-between'>
              <h2 className='text-sm font-bold text-white'>FAQ</h2>
              <button type='button' onClick={() => { setFaqs((f) => [...f, { question: '', answer: '' }]); setDirty(true); }} className='rounded-lg border border-white/10 px-3 py-1.5 text-xs text-gray-200 hover:bg-white/10'>+ Add question</button>
            </div>
            {faqs.length === 0 && <p className='text-sm text-gray-500'>Questions and answers shown at the end of the article. Optional.</p>}
            {faqs.map((faq, i) => (
              <div key={i} className='space-y-2 rounded-lg border border-white/10 bg-black/20 p-3'>
                <div className='flex items-start gap-2'>
                  <input value={faq.question} onChange={(e) => { const v = e.target.value; setFaqs((f) => f.map((x, j) => (j === i ? { ...x, question: v } : x))); setDirty(true); }} maxLength={300} placeholder={`Question ${i + 1}`} aria-label={`Question ${i + 1}`} className={input} />
                  <button type='button' onClick={() => { setFaqs((f) => f.filter((_, j) => j !== i)); setDirty(true); }} aria-label={`Remove question ${i + 1}`} className='rounded-lg px-2 py-2 text-xs text-red-300 hover:bg-red-500/10'>✕</button>
                </div>
                <textarea value={faq.answer} onChange={(e) => { const v = e.target.value; setFaqs((f) => f.map((x, j) => (j === i ? { ...x, answer: v } : x))); setDirty(true); }} maxLength={2000} rows={3} placeholder='Answer' aria-label={`Answer ${i + 1}`} className={input} />
              </div>
            ))}
          </section>
        </div>

        {/* ── Right: details ── */}
        <aside className='min-w-0 space-y-6'>
          <section className={`${card} space-y-4`}>
            <h2 className='text-sm font-bold text-white'>Details</h2>
            <div>
              <label htmlFor='blog-category' className={labelCls}>Category</label>
              {newCategory === null ? (
                <div className='flex gap-2'>
                  <select id='blog-category' value={categoryId ?? ''} onChange={(e) => touch(setCategoryId)(e.target.value ? Number(e.target.value) : null)} className={input}>
                    <option value=''>Choose a category</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <button type='button' onClick={() => setNewCategory('')} className='shrink-0 rounded-lg border border-white/10 px-3 text-xs text-gray-200 hover:bg-white/10'>+ New</button>
                </div>
              ) : (
                <div className='flex gap-2'>
                  <input autoFocus value={newCategory} onChange={(e) => setNewCategory(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void addCategory(); } if (e.key === 'Escape') setNewCategory(null); }} maxLength={60} placeholder='New category name' aria-label='New category name' className={input} />
                  <button type='button' onClick={addCategory} className='shrink-0 rounded-lg bg-white/10 px-3 text-xs text-white hover:bg-white/20'>Add</button>
                  <button type='button' onClick={() => setNewCategory(null)} className='shrink-0 rounded-lg px-2 text-xs text-gray-400 hover:text-white'>Cancel</button>
                </div>
              )}
            </div>
            <div>
              <label htmlFor='blog-tags' className={labelCls}>Tags</label>
              {tags.length > 0 && (
                <div className='mb-2 flex flex-wrap gap-1.5'>
                  {tags.map((t) => (
                    <span key={t} className='inline-flex items-center gap-1 rounded-full bg-white/10 py-0.5 pl-2.5 pr-1 text-xs text-gray-200'>
                      {t}
                      <button type='button' onClick={() => { setTags((list) => list.filter((x) => x !== t)); setDirty(true); }} aria-label={`Remove tag ${t}`} className='grid h-4 w-4 place-items-center rounded-full hover:bg-white/20'>×</button>
                    </span>
                  ))}
                </div>
              )}
              <input id='blog-tags' value={tagDraft} onChange={(e) => setTagDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagDraft); } }} onBlur={() => tagDraft.trim() && addTag(tagDraft)} placeholder='Type a tag, press Enter' className={input} />
              <p className='mt-1 text-[11px] text-gray-500'>For search engines; not shown on the page.</p>
            </div>
            <div>
              <label htmlFor='blog-author' className={labelCls}>Author</label>
              <input id='blog-author' value={authorName} onChange={(e) => touch(setAuthorName)(e.target.value)} maxLength={80} className={input} />
            </div>
            <div>
              <label htmlFor='blog-date' className={labelCls}>Publish date</label>
              <input id='blog-date' type='date' value={publishAt} onChange={(e) => touch(setPublishAt)(e.target.value)} className={`${input} [color-scheme:dark]`} />
              <p className='mt-1 text-[11px] text-gray-500'>Leave empty (or today) to publish straight away. A future date goes live at the start of that day.</p>
            </div>
          </section>

          <section className={`${card} space-y-4`}>
            <h2 className='text-sm font-bold text-white'>Featured image</h2>
            <ImageField label='Image' hint='Up to 5 MB, ideally 1200×800' value={featured} onChange={touch(setFeatured)} />
            {featured.path && (
              <>
                <div>
                  <div className='flex items-center justify-between'>
                    <label htmlFor='blog-alt' className={labelCls}>Alt text</label>
                    <Counter value={featuredAlt} max={200} />
                  </div>
                  <input id='blog-alt' value={featuredAlt} onChange={(e) => touch(setFeaturedAlt)(e.target.value)} placeholder='Describe the image (needed to publish)' className={input} />
                </div>
                <div>
                  <label htmlFor='blog-caption' className={labelCls}>Caption</label>
                  <input id='blog-caption' value={featuredCaption} onChange={(e) => touch(setFeaturedCaption)(e.target.value)} maxLength={200} placeholder='Optional' className={input} />
                </div>
              </>
            )}
          </section>

          <section className={`${card} space-y-4`}>
            <h2 className='text-sm font-bold text-white'>Search &amp; sharing</h2>
            <div>
              <div className='flex items-center justify-between'>
                <label htmlFor='blog-seo-title' className={labelCls}>SEO title</label>
                <Counter value={seoTitle} max={60} />
              </div>
              <input id='blog-seo-title' value={seoTitle} onChange={(e) => touch(setSeoTitle)(e.target.value)} placeholder={title || 'Uses the title if empty'} className={input} />
            </div>
            <div>
              <div className='flex items-center justify-between'>
                <label htmlFor='blog-seo-desc' className={labelCls}>SEO description</label>
                <Counter value={seoDescription} max={250} />
              </div>
              <textarea id='blog-seo-desc' value={seoDescription} onChange={(e) => touch(setSeoDescription)(e.target.value)} rows={3} placeholder={excerpt || 'Uses the excerpt if empty'} className={input} />
            </div>
            <ImageField label='Social share image' hint='Uses the featured image if empty' value={ogImage} onChange={touch(setOgImage)} />
            <div>
              <label htmlFor='blog-canonical' className={labelCls}>Canonical URL</label>
              <input id='blog-canonical' value={canonicalUrl} onChange={(e) => touch(setCanonicalUrl)(e.target.value)} placeholder='Normally left empty' className={input} />
            </div>
            {post && (
              <div className='border-t border-white/10 pt-4'>
                <button type='button' onClick={remove} className='w-full rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/20'>Delete article</button>
              </div>
            )}
          </section>

          {post && (
            <p className='px-1 text-[11px] leading-relaxed text-gray-500'>
              Created {formatBlogDate(post.createdAt)}{post.createdByName ? ` by ${post.createdByName}` : ''}.
              <br />
              Last edited {formatBlogDate(post.updatedAt)}{post.updatedByName ? ` by ${post.updatedByName}` : ''}.
            </p>
          )}
        </aside>
      </div>
    </main>
  );
}
