/**
 * Blog data access (server only, service-role client). Callers must have
 * checked access first (lib/blog/access.ts); this module trusts its inputs
 * to be validated and cleaned by actions/blog.ts.
 *
 * "Delete" is a soft delete (deleted_at): the article disappears from the
 * admin list and the website, but the row is kept.
 */

import { supabaseServer as supabase } from '@/lib/supabase-server';
import { slugify } from './text';
import { listProblems, publishProblems } from './publish';
import {
  BLOG_IMAGE_BUCKET,
  type BlogCategory,
  type BlogFaq,
  type BlogPost,
  type BlogPostSummary,
  type BlogStatus,
} from './types';

export class BlogError extends Error {}

type Row = Record<string, unknown>;

export function blogImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return supabase.storage.from(BLOG_IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const nameOf = (v: unknown): string | null => {
  const one = Array.isArray(v) ? v[0] : v;
  return one && typeof one === 'object' && 'name' in one ? String((one as { name: unknown }).name) : null;
};

// ─── Categories ──────────────────────────────────────────────────────────────

export async function listCategories(): Promise<BlogCategory[]> {
  const { data, error } = await supabase.from('blog_categories').select('id, name, slug').order('name');
  if (error) throw error;
  return (data ?? []).map((c) => ({ id: Number(c.id), name: c.name, slug: c.slug }));
}

export async function createCategory(name: string, employeeId: number): Promise<BlogCategory> {
  const clean = name.trim().replace(/\s+/g, ' ');
  const slug = slugify(clean);
  if (!clean || !slug) throw new BlogError('Enter a category name.');
  const { data, error } = await supabase
    .from('blog_categories')
    .insert({ name: clean, slug, created_by: employeeId })
    .select('id, name, slug')
    .single();
  if (error) {
    if (error.code === '23505') throw new BlogError('That category already exists.');
    throw error;
  }
  return { id: Number(data.id), name: data.name, slug: data.slug };
}

// ─── Articles list ───────────────────────────────────────────────────────────

export interface BlogListFilters {
  q?: string;
  status?: BlogStatus;
  categoryId?: number;
}

export async function listPosts(filters: BlogListFilters): Promise<BlogPostSummary[]> {
  let query = supabase
    .from('blog_posts')
    .select('id, title, slug, status, author_name, created_at, updated_at, published_at, blog_categories(name)')
    .is('deleted_at', null)
    .order('updated_at', { ascending: false })
    .limit(500);
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.categoryId) query = query.eq('category_id', filters.categoryId);
  if (filters.q) query = query.ilike('title', `%${filters.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map((r: Row) => ({
    id: Number(r.id),
    title: str(r.title),
    slug: str(r.slug),
    status: r.status as BlogStatus,
    categoryName: nameOf(r.blog_categories),
    authorName: str(r.author_name),
    createdAt: str(r.created_at),
    updatedAt: str(r.updated_at),
    publishedAt: (r.published_at as string | null) ?? null,
  }));
}

// ─── One article ─────────────────────────────────────────────────────────────

export async function getPost(id: number): Promise<BlogPost | null> {
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*, creator:employees!blog_posts_created_by_fkey(name), editor:employees!blog_posts_updated_by_fkey(name)')
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const r = data as Row;
  return {
    id: Number(r.id),
    status: r.status as BlogStatus,
    title: str(r.title),
    slug: str(r.slug),
    excerpt: str(r.excerpt),
    bodyHtml: str(r.body_html),
    bodyJson: r.body_json ?? null,
    faqs: Array.isArray(r.faqs) ? (r.faqs as BlogFaq[]) : [],
    categoryId: r.category_id == null ? null : Number(r.category_id),
    tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
    authorName: str(r.author_name),
    publishedAt: (r.published_at as string | null) ?? null,
    featuredImagePath: (r.featured_image_path as string | null) ?? null,
    featuredImageUrl: blogImageUrl(r.featured_image_path as string | null),
    featuredImageAlt: str(r.featured_image_alt),
    featuredImageCaption: str(r.featured_image_caption),
    seoTitle: str(r.seo_title),
    seoDescription: str(r.seo_description),
    ogImagePath: (r.og_image_path as string | null) ?? null,
    ogImageUrl: blogImageUrl(r.og_image_path as string | null),
    canonicalUrl: str(r.canonical_url),
    createdAt: str(r.created_at),
    updatedAt: str(r.updated_at),
    createdByName: nameOf(r.creator),
    updatedByName: nameOf(r.editor),
  };
}

/** Fields a save may change. Status changes (publish/unpublish) are separate. */
export interface BlogPostInput {
  title: string;
  slug: string;
  excerpt: string;
  bodyHtml: string;
  bodyJson: unknown | null;
  faqs: BlogFaq[];
  categoryId: number | null;
  tags: string[];
  authorName: string;
  publishedAt: string | null;
  featuredImagePath: string | null;
  featuredImageAlt: string;
  featuredImageCaption: string;
  seoTitle: string;
  seoDescription: string;
  ogImagePath: string | null;
  canonicalUrl: string;
}

const nullIfEmpty = (v: string) => (v.trim() ? v.trim() : null);

function toColumns(input: BlogPostInput) {
  return {
    title: input.title.trim(),
    slug: input.slug,
    excerpt: nullIfEmpty(input.excerpt),
    body_html: nullIfEmpty(input.bodyHtml),
    body_json: input.bodyJson,
    faqs: input.faqs,
    category_id: input.categoryId,
    tags: input.tags,
    author_name: input.authorName.trim(),
    published_at: input.publishedAt,
    featured_image_path: input.featuredImagePath,
    featured_image_alt: nullIfEmpty(input.featuredImageAlt),
    featured_image_caption: nullIfEmpty(input.featuredImageCaption),
    seo_title: nullIfEmpty(input.seoTitle),
    seo_description: nullIfEmpty(input.seoDescription),
    og_image_path: input.ogImagePath,
    canonical_url: nullIfEmpty(input.canonicalUrl),
  };
}

/** True when another article (deleted ones included, since slugs stay unique) already uses this slug. */
export async function isSlugTaken(slug: string, exceptId?: number): Promise<boolean> {
  let query = supabase.from('blog_posts').select('id').eq('slug', slug).limit(1);
  if (exceptId) query = query.neq('id', exceptId);
  const { data, error } = await query;
  if (error) throw error;
  if ((data ?? []).length > 0) return true;
  // An old address of another article is also taken (it redirects there).
  const { data: redirect, error: rErr } = await supabase
    .from('blog_slug_redirects')
    .select('post_id')
    .eq('old_slug', slug)
    .maybeSingle();
  if (rErr) throw rErr;
  return !!redirect && Number(redirect.post_id) !== exceptId;
}

export async function createPost(input: BlogPostInput, employeeId: number): Promise<number> {
  if (await isSlugTaken(input.slug)) throw new BlogError('Another article already uses this URL slug.');
  const { data, error } = await supabase
    .from('blog_posts')
    .insert({ ...toColumns(input), status: 'draft', created_by: employeeId, updated_by: employeeId })
    .select('id')
    .single();
  if (error) {
    if (error.code === '23505') throw new BlogError('Another article already uses this URL slug.');
    throw error;
  }
  return Number(data.id);
}

/** Saves the editor fields. Returns the status and the address before the save (for refreshing the website). */
export async function updatePost(id: number, input: BlogPostInput, employeeId: number): Promise<{ status: BlogStatus; oldSlug: string }> {
  const { data: current, error: readErr } = await supabase
    .from('blog_posts')
    .select('slug, status')
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle();
  if (readErr) throw readErr;
  if (!current) throw new BlogError('This article no longer exists.');
  if (current.slug !== input.slug && (await isSlugTaken(input.slug, id))) {
    throw new BlogError('Another article already uses this URL slug.');
  }

  const { error } = await supabase
    .from('blog_posts')
    .update({ ...toColumns(input), updated_by: employeeId })
    .eq('id', id)
    .is('deleted_at', null);
  if (error) {
    if (error.code === '23505') throw new BlogError('Another article already uses this URL slug.');
    if (error.code === '23514') throw new BlogError('A published article needs a title, excerpt, body, category and publish date, and alt text for its image.');
    throw error;
  }

  // A live article's old address keeps working: remember it, and drop any
  // redirect that now points at its own current address.
  if (current.slug !== input.slug && current.status === 'published') {
    await supabase.from('blog_slug_redirects').upsert({ old_slug: current.slug, post_id: id });
  }
  await supabase.from('blog_slug_redirects').delete().eq('old_slug', input.slug);
  return { status: current.status as BlogStatus, oldSlug: String(current.slug) };
}

/**
 * Make an article public. Checks the stored article (not what the browser
 * says) with publishProblems; the database CHECK backs this up. The publish
 * date stays as chosen in the editor, or becomes now when it was empty.
 */
export async function publishPost(id: number, employeeId: number): Promise<{ slug: string; publishedAt: string }> {
  const { data, error } = await supabase
    .from('blog_posts')
    .select('title, slug, excerpt, body_html, category_id, featured_image_path, featured_image_alt, published_at')
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new BlogError('This article no longer exists.');

  const problems = publishProblems({
    title: str(data.title),
    slug: str(data.slug),
    excerpt: str(data.excerpt),
    bodyHtml: str(data.body_html),
    categoryId: data.category_id == null ? null : Number(data.category_id),
    featuredImagePath: (data.featured_image_path as string | null) ?? null,
    featuredImageAlt: str(data.featured_image_alt),
  });
  if (problems.length) throw new BlogError(`Before publishing, add ${listProblems(problems)}.`);

  const publishedAt = (data.published_at as string | null) ?? new Date().toISOString();
  const { error: upErr } = await supabase
    .from('blog_posts')
    .update({ status: 'published', published_at: publishedAt, published_by: employeeId, updated_by: employeeId })
    .eq('id', id)
    .is('deleted_at', null);
  if (upErr) {
    if (upErr.code === '23514') throw new BlogError('This article is missing something it needs before it can be published.');
    throw upErr;
  }
  return { slug: str(data.slug), publishedAt };
}

/** Hide a published article again. It stays saved and can be published later. */
export async function unpublishPost(id: number, employeeId: number): Promise<{ slug: string }> {
  const { data, error } = await supabase
    .from('blog_posts')
    .update({ status: 'unpublished', updated_by: employeeId })
    .eq('id', id)
    .eq('status', 'published')
    .is('deleted_at', null)
    .select('slug')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new BlogError('Only a published article can be unpublished.');
  return { slug: str(data.slug) };
}

/** The current address of a live article (for "View on site"), or null. */
export async function getPostSlug(id: number): Promise<string | null> {
  const { data, error } = await supabase.from('blog_posts').select('slug').eq('id', id).is('deleted_at', null).maybeSingle();
  if (error) throw error;
  return data ? str(data.slug) : null;
}

/** Returns what the article was (status and address), so a live one can be removed from the website at once. */
export async function softDeletePost(id: number, employeeId: number): Promise<{ status: BlogStatus; slug: string } | null> {
  const { data, error } = await supabase
    .from('blog_posts')
    .update({ deleted_at: new Date().toISOString(), updated_by: employeeId })
    .eq('id', id)
    .is('deleted_at', null)
    .select('status, slug')
    .maybeSingle();
  if (error) throw error;
  return data ? { status: data.status as BlogStatus, slug: str(data.slug) } : null;
}

// ─── Images ──────────────────────────────────────────────────────────────────

/**
 * A one-time upload link: the browser sends the file straight to Supabase
 * Storage (no server body-size limit). The bucket itself enforces the 5 MB
 * limit and the image types.
 */
export async function createImageUpload(extension: string): Promise<{ path: string; uploadUrl: string; publicUrl: string }> {
  const now = new Date();
  const path = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}.${extension}`;
  const { data, error } = await supabase.storage.from(BLOG_IMAGE_BUCKET).createSignedUploadUrl(path);
  if (error || !data) throw new BlogError(`Could not start the upload: ${error?.message ?? 'unknown error'}`);
  return { path, uploadUrl: data.signedUrl, publicUrl: blogImageUrl(path)! };
}
