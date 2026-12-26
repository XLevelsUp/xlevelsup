/**
 * Blog data for xlevelsup.com/blog, read from the admin app's public,
 * read-only endpoints (apps/admin/app/api/public/blog). Same pattern as
 * lib/team.ts: this server holds no database credentials.
 *
 * Cached under the 'blog' tag for up to an hour. Publishing in the admin app
 * calls /api/revalidate/blog, which clears the tag so changes show at once;
 * if that call fails, the hour-long cache still picks changes up by itself.
 *
 * Contract with apps/admin/lib/blog/public.ts — change both together.
 */

export interface BlogCard {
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

export interface BlogHeading { id: string; text: string; level: 2 | 3 }

export interface BlogPost extends BlogCard {
  bodyHtml: string;
  headings: BlogHeading[];
  faqs: { question: string; answer: string }[];
  tags: string[];
  imageCaption: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImageUrl: string | null;
  canonicalUrl: string | null;
  related: BlogCard[];
}

export const BLOG_CACHE_TAG = 'blog';
const ADMIN_URL = (process.env.NEXT_PUBLIC_ADMIN_URL ?? 'https://admin.xlevelsup.com').replace(/\/+$/, '');
const CACHE = { revalidate: 3600, tags: [BLOG_CACHE_TAG] };

/**
 * Live articles and their categories. Never throws: an admin outage shows an
 * empty blog rather than an error page.
 */
export async function getBlogList(): Promise<{ posts: BlogCard[]; categories: { name: string; slug: string }[] }> {
  try {
    const res = await fetch(`${ADMIN_URL}/api/public/blog`, { next: CACHE });
    if (!res.ok) {
      // A warning, not an error: the page still works and just shows no articles.
      // 404 usually means NEXT_PUBLIC_ADMIN_URL points at an admin app without the blog yet (e.g. production before deploy).
      console.warn(`[blog] ${ADMIN_URL}/api/public/blog responded ${res.status}; showing no articles.`);
      return { posts: [], categories: [] };
    }
    const data = (await res.json()) as { posts?: BlogCard[]; categories?: { name: string; slug: string }[] };
    return { posts: data.posts ?? [], categories: data.categories ?? [] };
  } catch (error) {
    console.error('[blog] list fetch failed:', error);
    return { posts: [], categories: [] };
  }
}

export type BlogPostResult = { post: BlogPost } | { redirectTo: string } | null;

/** One live article. null = no such article (404); redirectTo = it moved. Throws only on a real outage. */
export async function getBlogPost(slug: string): Promise<BlogPostResult> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null;
  const res = await fetch(`${ADMIN_URL}/api/public/blog/${slug}`, { next: CACHE });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`[blog] admin responded ${res.status} for ${slug}`);
  return (await res.json()) as BlogPostResult;
}

/** The private preview (any status). Never cached. null = invalid/expired link or deleted article. */
export async function getBlogPreview(token: string): Promise<BlogPost | null> {
  if (!token || token.length > 2000) return null;
  try {
    const res = await fetch(`${ADMIN_URL}/api/public/blog/preview?token=${encodeURIComponent(token)}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return ((await res.json()) as { post?: BlogPost }).post ?? null;
  } catch {
    return null;
  }
}

export const formatBlogDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
