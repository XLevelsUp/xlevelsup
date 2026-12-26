/**
 * What the public website may see. Used by the read-only /api/public/blog
 * endpoints, which the website calls from its server.
 *
 * "Live" = status published, not deleted, and publish date not in the future.
 * Only display fields leave here: no ids of who wrote or edited, no drafts,
 * no editor JSON. Article HTML is cleaned again on the way out (it was cleaned
 * on save too) and its h2/h3 get ids for the "on this page" side panel.
 *
 * Contract with apps/web/lib/blog.ts — change both together.
 */

import { supabaseServer as supabase } from '@/lib/supabase-server';
import { blogImageUrl } from './posts';
import { sanitizeBlogHtml } from './sanitize';
import { readingMinutes, slugify, wordCount } from './text';
import type { BlogFaq } from './types';

export interface PublicBlogCard {
  slug: string;
  title: string;
  excerpt: string;
  category: { name: string; slug: string } | null;
  authorName: string;
  publishedAt: string;
  updatedAt: string;
  readingMinutes: number;
  image: { url: string; alt: string } | null;
}

export interface PublicBlogHeading { id: string; text: string; level: 2 | 3 }

export interface PublicBlogPost extends PublicBlogCard {
  bodyHtml: string;
  headings: PublicBlogHeading[];
  faqs: BlogFaq[];
  tags: string[];
  imageCaption: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImageUrl: string | null;
  canonicalUrl: string | null;
  related: PublicBlogCard[];
}

type Row = Record<string, unknown>;
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const CARD_COLUMNS = 'slug, title, excerpt, author_name, published_at, updated_at, body_html, featured_image_path, featured_image_alt, category_id, blog_categories(name, slug)';

function liveQuery(columns: string) {
  return supabase
    .from('blog_posts')
    .select(columns)
    .eq('status', 'published')
    .is('deleted_at', null)
    .lte('published_at', new Date().toISOString());
}

function toCard(r: Row): PublicBlogCard {
  const cat = (Array.isArray(r.blog_categories) ? r.blog_categories[0] : r.blog_categories) as { name: string; slug: string } | null | undefined;
  const image = blogImageUrl(r.featured_image_path as string | null);
  return {
    slug: str(r.slug),
    title: str(r.title),
    excerpt: str(r.excerpt),
    category: cat ? { name: cat.name, slug: cat.slug } : null,
    authorName: str(r.author_name),
    publishedAt: str(r.published_at),
    updatedAt: str(r.updated_at),
    readingMinutes: readingMinutes(wordCount(str(r.body_html))),
    image: image ? { url: image, alt: str(r.featured_image_alt) } : null,
  };
}

/** Adds ids to h2/h3 (unique, from their text) and returns the outline. Input must already be sanitized (no attributes on headings). */
export function addHeadingIds(html: string): { html: string; headings: PublicBlogHeading[] } {
  const seen = new Map<string, number>();
  const headings: PublicBlogHeading[] = [];
  const out = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_m, level: string, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/gi, ' ').trim();
    const base = slugify(text) || 'section';
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    const id = n ? `${base}-${n + 1}` : base;
    headings.push({ id, text, level: Number(level) as 2 | 3 });
    return `<h${level} id="${id}">${inner}</h${level}>`;
  });
  return { html: out, headings };
}

/** Every live article, newest first (cards for /blog and the sitemap). */
export async function listLivePosts(): Promise<{ posts: PublicBlogCard[]; categories: { name: string; slug: string }[] }> {
  const { data, error } = await liveQuery(CARD_COLUMNS).order('published_at', { ascending: false }).limit(500);
  if (error) throw error;
  const posts = ((data ?? []) as unknown as Row[]).map(toCard);
  const categories = new Map<string, string>();
  for (const p of posts) if (p.category) categories.set(p.category.slug, p.category.name);
  return { posts, categories: [...categories].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name)) };
}

async function fullPost(r: Row): Promise<PublicBlogPost> {
  const card = toCard(r);
  const { html, headings } = addHeadingIds(sanitizeBlogHtml(str(r.body_html)));
  // "Keep reading": up to 3 other live articles, same category first, then the newest.
  const { data: others } = await liveQuery(CARD_COLUMNS).neq('slug', card.slug).order('published_at', { ascending: false }).limit(30);
  const pool = ((others ?? []) as unknown as Row[]).map((o) => ({ row: o, card: toCard(o) }));
  const sameCategory = pool.filter((o) => r.category_id != null && o.row.category_id === r.category_id);
  const related = [...sameCategory, ...pool.filter((o) => !sameCategory.includes(o))].slice(0, 3).map((o) => o.card);
  return {
    ...card,
    bodyHtml: html,
    headings,
    faqs: (Array.isArray(r.faqs) ? (r.faqs as BlogFaq[]) : []).filter((f) => f?.question && f?.answer),
    tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
    imageCaption: str(r.featured_image_caption) || null,
    seoTitle: str(r.seo_title) || null,
    seoDescription: str(r.seo_description) || null,
    ogImageUrl: blogImageUrl(r.og_image_path as string | null),
    canonicalUrl: str(r.canonical_url) || null,
    related,
  };
}

const FULL_COLUMNS = `${CARD_COLUMNS}, faqs, tags, featured_image_caption, seo_title, seo_description, og_image_path, canonical_url`;

/** One live article by its address. If the address is an old one, says where it moved. */
export async function getLivePost(slug: string): Promise<{ post: PublicBlogPost } | { redirectTo: string } | null> {
  const { data, error } = await liveQuery(FULL_COLUMNS).eq('slug', slug).maybeSingle();
  if (error) throw error;
  if (data) return { post: await fullPost(data as unknown as Row) };

  const { data: moved, error: mErr } = await supabase.from('blog_slug_redirects').select('post_id').eq('old_slug', slug).maybeSingle();
  if (mErr) throw mErr;
  if (!moved) return null;
  const { data: target, error: tErr } = await liveQuery('slug').eq('id', moved.post_id).maybeSingle();
  if (tErr) throw tErr;
  const to = target ? str((target as unknown as Row).slug) : '';
  return to && to !== slug ? { redirectTo: to } : null;
}

/** Any article that isn't deleted, whatever its status or date (for the private preview). */
export async function getPreviewPost(id: number): Promise<PublicBlogPost | null> {
  const { data, error } = await supabase.from('blog_posts').select(FULL_COLUMNS).eq('id', id).is('deleted_at', null).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const r = data as unknown as Row;
  // A draft may have no date yet; show "today" in the preview.
  return fullPost({ ...r, published_at: r.published_at ?? new Date().toISOString() });
}
